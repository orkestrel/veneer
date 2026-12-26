import type { FieldValue, FormSchema, FormSubmission, FormValues } from '@orkestrel/form'
import type {
	BootstrapModalInterface,
	VeneerFormInterface,
	VeneerTimerInterface,
} from '@src/browser'
import type { AccessAccount, AccessField, AccessForm, AccessView, StatusTone } from './types.js'
import { Form } from '@orkestrel/form'
import {
	BOOTSTRAP_BUTTON_EVENTS,
	VeneerRegistry,
	createBootstrapButtonPlugin,
	createBootstrapModal,
	createBootstrapTabPlugin,
	createVeneerForm,
	createVeneerTimer,
} from '@src/browser'
import {
	ACCESS_ACCOUNT,
	ACCESS_DAYS,
	ACCESS_FORMS,
	ACCESS_PARAMETERS,
	ACCESS_RESEND,
} from './constants.js'
import { ACCESS_TEMPLATES } from './templates.js'

/**
 * Checks the Sign in page's sample account and the accounts created on it with Web Crypto.
 *
 * @remarks
 * One form document backs each form. Each field reserves its feedback
 * line, and a form's summary waits for a refused submission, so leaving a field moves nothing. The
 * status always holds a sentence, which reads in a tint, a glyph, and words. A sign-in derives the
 * entered password with the pinned PBKDF2 parameters and compares it with the stored digest in
 * constant time while the form is busy. A created account joins a directory that lasts for the page
 * session. Leaving the page while a check runs discards its result, and no password is written to
 * a URL, storage, the console, or the status sentence.
 *
 * The Sign in tab shows one view at a time: the entry form, a form for each other way in, the note
 * that a link went out, a locked session, or the signed-in page. Opening one moves the focus to its
 * heading and states what it asks for, and Back returns the focus to the button that opened it. A
 * session that ends asks for the password in a dialog, so the page under it stays as it was.
 *
 * @example
 * ```ts
 * const stage = document.getElementById('sign-in')
 * if (stage !== null) new Access(document, stage).destroy()
 * ```
 */
export class Access {
	readonly #document: Document
	readonly #stage: HTMLElement
	readonly #entry: HTMLFormElement
	readonly #enrollment: HTMLFormElement
	readonly #password: HTMLInputElement
	readonly #reveal: HTMLButtonElement
	readonly #sample: HTMLButtonElement
	readonly #submit: HTMLButtonElement
	readonly #register: HTMLButtonElement
	readonly #status: HTMLOutputElement
	readonly #strip: HTMLElement
	readonly #refused: HTMLElement
	readonly #outcome: HTMLElement
	readonly #accepted: HTMLElement
	readonly #keep: HTMLInputElement
	readonly #resend: HTMLButtonElement
	readonly #dialog: BootstrapModalInterface
	readonly #timer: VeneerTimerInterface
	readonly #elements = new Map<AccessForm, HTMLFormElement>()
	readonly #forms = new Map<AccessForm, VeneerFormInterface>()
	// Holds each form whose last submission was refused, until its summary has nothing left to list.
	readonly #listing = new Set<HTMLFormElement>()
	readonly #lifetime = new AbortController()
	readonly #observer: MutationObserver
	readonly #directory = new Map<string, AccessAccount>()
	#create: VeneerFormInterface | undefined
	#checking: AbortController | undefined
	#creating: AbortController | undefined
	#asking: AbortController | undefined
	#view: AccessView = 'sign-in'
	// The account signed in, locked, or asked for its password again.
	#account: AccessAccount | undefined
	// Holds from the end of a session until its password or a sign-out settles it.
	#ended = false
	// The address the steps, the link, and the read-only email fields hold.
	#address = ''
	// The button that left the entry form, which Back returns the focus to.
	#opener: HTMLElement | undefined
	#destroyed = false

	/**
	 * Binds the Sign in fragment before shared engine discovery.
	 *
	 * @param document - The owning document.
	 * @param stage - The mounted page stage that holds the Sign in fragment.
	 * @throws An `Error` when the stage lacks a part of the Sign in fragment.
	 */
	constructor(document: Document, stage: HTMLElement) {
		this.#document = document
		this.#stage = stage
		this.#extend()
		const entry = stage.querySelector('[data-sign-in-form]')
		const enrollment = stage.querySelector('[data-sign-in-create]')
		const password = stage.querySelector('[data-sign-in-password]')
		const reveal = stage.querySelector('[data-sign-in-reveal]')
		const sample = stage.querySelector('[data-sign-in-fill]')
		const submit = stage.querySelector('[data-sign-in-submit]')
		const register = stage.querySelector('[data-sign-in-create-submit]')
		const spinner = stage.querySelector('[data-sign-in-spinner]')
		const status = stage.querySelector('[data-sign-in-status]')
		const strip = stage.querySelector('[data-sign-in-strip]')
		const refused = stage.querySelector('[data-sign-in-refused]')
		const outcome = stage.querySelector('[data-sign-in-outcome]')
		const accepted = stage.querySelector('[data-sign-in-accepted]')
		const keep = stage.querySelector('[data-sign-in-keep]')
		const resend = stage.querySelector('[data-sign-in-way="resend"]')
		const wait = stage.querySelector('[data-sign-in-timer]')
		const dialog = stage.querySelector('[data-sign-in-expired]')
		const email = stage.querySelector('#sign-in-email')
		if (
			!(entry instanceof HTMLFormElement) ||
			!(enrollment instanceof HTMLFormElement) ||
			!(password instanceof HTMLInputElement) ||
			!(reveal instanceof HTMLButtonElement) ||
			!(sample instanceof HTMLButtonElement) ||
			!(submit instanceof HTMLButtonElement) ||
			!(register instanceof HTMLButtonElement) ||
			!(spinner instanceof HTMLElement) ||
			!(status instanceof HTMLOutputElement) ||
			!(strip instanceof HTMLElement) ||
			!(refused instanceof HTMLElement) ||
			!(outcome instanceof HTMLElement) ||
			!(accepted instanceof HTMLElement) ||
			!(keep instanceof HTMLInputElement) ||
			!(resend instanceof HTMLButtonElement) ||
			!(wait instanceof HTMLElement) ||
			!(dialog instanceof HTMLElement) ||
			!(email instanceof HTMLInputElement)
		)
			throw new Error('Sign in fragment is incomplete')
		this.#entry = entry
		this.#enrollment = enrollment
		this.#password = password
		this.#reveal = reveal
		this.#sample = sample
		this.#submit = submit
		this.#register = register
		this.#status = status
		this.#strip = strip
		this.#refused = refused
		this.#outcome = outcome
		this.#accepted = accepted
		this.#keep = keep
		this.#resend = resend
		// The session has ended, so no press outside the dialog and no Escape closes it. A sign-out
		// hides the button that opened it, and the entry form's email takes the focus instead.
		this.#dialog = createBootstrapModal(dialog, {
			dismiss: { backdrop: 'static', escape: false },
			returnFocus: { fallback: [email] },
		})
		this.#timer = createVeneerTimer(wait, {
			duration: ACCESS_RESEND,
			on: { end: () => this.#reopen() },
		})
		this.#directory.set(ACCESS_ACCOUNT.email, ACCESS_ACCOUNT)
		const signal = this.#lifetime.signal
		const media = (document.defaultView ?? window).matchMedia('(min-width: 992px)')
		this.#layout(media)
		media.addEventListener('change', () => this.#layout(media), { signal })
		// The label stays Show password and aria-pressed carries the state, so the name a person
		// meets never flips under them.
		reveal.addEventListener(
			BOOTSTRAP_BUTTON_EVENTS.toggle,
			() => {
				const shown = reveal.getAttribute('aria-pressed') === 'true'
				password.type = shown ? 'text' : 'password'
				reveal.querySelector('[data-sign-in-eye]')?.classList.toggle('d-none', shown)
				reveal.querySelector('[data-sign-in-conceal]')?.classList.toggle('d-none', !shown)
			},
			{ signal },
		)
		stage.addEventListener('click', (event) => this.#act(event), { signal })
		// Preventing the click cancels the submission it would start, Enter in a field included.
		register.addEventListener(
			'click',
			(event) => {
				if (this.#creating !== undefined) event.preventDefault()
			},
			{ signal },
		)
		sample.addEventListener('click', () => this.fill(), { signal })
		// The binding settles a submission on the form itself, so this ancestor reads the outcome.
		stage.addEventListener('submit', (event) => this.#refuse(event), { signal })
		this.#elements.set('sign-in', entry)
		for (const kind of [
			'steps',
			'password',
			'phone',
			'link',
			'reset',
			'locked',
			'expired',
		] as const) {
			const element = stage.querySelector(`[data-sign-in-view="${kind}"]`)
			if (!(element instanceof HTMLFormElement)) throw new Error('Sign in fragment is incomplete')
			this.#elements.set(kind, element)
		}
		for (const kind of this.#elements.keys()) this.#forms.set(kind, this.#compose(kind))
		this.#create = this.#compose('create')
		this.#enable(true)
		this.#observer = new MutationObserver(() => {
			if (stage.closest('[hidden]') !== null) this.#depart()
		})
		this.#observer.observe(stage.closest('[data-workbench-screen]') ?? stage, {
			attributes: true,
			attributeFilter: ['hidden'],
		})
	}

	/** Accepts the shell's arrival call; the Sign in page keeps no state to refresh on arrival. */
	reveal(): void {}

	/**
	 * Writes the sample account's email and password into the Sign in form and focuses Sign in.
	 *
	 * @remarks
	 * Reads both values from the sample alert and fills the form document, so the binding paints
	 * both fields and the draft turns dirty. Does nothing after
	 * teardown, while a check runs, or while the form is hidden behind a signed-in welcome.
	 */
	fill(): void {
		const form = this.#forms.get('sign-in')?.document
		if (
			this.#destroyed ||
			this.#checking !== undefined ||
			this.#entry.hidden ||
			form?.status !== 'editing'
		)
			return
		const alert = this.#sample.closest('[data-sign-in-sample]')
		const email = alert?.querySelector('[data-sign-in-sample-email]')?.textContent.trim() ?? ''
		const password =
			alert?.querySelector('[data-sign-in-sample-password]')?.textContent.trim() ?? ''
		form.fill('email', email === '' ? undefined : email)
		form.fill('password', password === '' ? undefined : password)
		this.#submit.focus()
	}

	/**
	 * Discards any running check, releases each form document and its binding, and disables the
	 * controls this controller enabled.
	 *
	 * @remarks
	 * Destroying twice does nothing the second time.
	 */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#observer.disconnect()
		this.#checking?.abort()
		this.#creating?.abort()
		this.#asking?.abort()
		this.#lifetime.abort()
		this.#dialog.destroy()
		this.#timer.destroy()
		for (const adapter of [...this.#forms.values(), this.#create]) {
			adapter?.destroy()
			adapter?.document.destroy()
		}
		this.#forms.clear()
		this.#create = undefined
		for (const element of this.#elements.values()) this.#blank(element)
		this.#password.type = 'password'
		this.#reveal.setAttribute('aria-pressed', 'false')
		this.#reveal.classList.remove('active')
		this.#reveal.querySelector('[data-sign-in-eye]')?.classList.remove('d-none')
		this.#reveal.querySelector('[data-sign-in-conceal]')?.classList.add('d-none')
		this.#enable(false)
	}

	// Adds the other ways in to the fragment, which holds the entry form, Register, and the welcome.
	#extend(): void {
		if (this.#stage.querySelector('[data-sign-in-ways]') !== null) return
		const forgot = this.#stage.querySelector('[data-bs-target="#sign-in-forgot"]')
		this.#stage.querySelector('#sign-in-forgot')?.remove()
		forgot?.insertAdjacentHTML('afterend', ACCESS_TEMPLATES.forgot)
		forgot?.remove()
		const sizer = this.#stage.querySelector('[data-sign-in-sizer]')
		sizer?.querySelector('.card-body > .btn')?.remove()
		for (const [place, markup] of [
			[this.#stage.querySelector('[data-sign-in-form] .card-footer'), ACCESS_TEMPLATES.ways],
			[this.#stage.querySelector('[data-sign-in-create] .card-footer'), ACCESS_TEMPLATES.register],
			[this.#stage.querySelector('#sign-in-pane'), ACCESS_TEMPLATES.views],
			[this.#stage.querySelector('[data-sign-in-accepted]'), ACCESS_TEMPLATES.session],
			[sizer?.querySelector('.card-body'), ACCESS_TEMPLATES.sizerBody],
			[sizer?.querySelector('.card-footer'), ACCESS_TEMPLATES.sizerFooter],
			[this.#stage, ACCESS_TEMPLATES.dialog],
		] as const)
			place?.insertAdjacentHTML('beforeend', markup)
	}

	#enable(enabled: boolean): void {
		for (const button of [
			this.#reveal,
			this.#sample,
			this.#submit,
			this.#register,
			...this.#stage.querySelectorAll<HTMLButtonElement>(
				'[data-sign-in-way], [data-sign-in-view] [type="submit"]',
			),
		])
			button.disabled = !enabled
	}

	// Empties a form's password fields, because a binding leaves an unanswered control as it stands.
	#blank(form: HTMLElement): void {
		for (const input of form.querySelectorAll<HTMLInputElement>('[name="password"]'))
			input.value = ''
	}

	// Runs the button a press lands on: a way in, an act on the session, or a held submission.
	#act(event: MouseEvent): void {
		const button =
			event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null
		if (button === null) return
		if (button.type === 'submit') {
			// Preventing the click cancels the submission it would start, Enter in a field included.
			if (this.#checking !== undefined && button !== this.#register) event.preventDefault()
			return
		}
		if (button.hasAttribute('data-sign-in-signout')) {
			this.#leave()
			return
		}
		const way = button.dataset.signInWay
		switch (way) {
			case 'steps':
			case 'phone':
			case 'link':
			case 'reset':
				if (this.#view === 'sign-in') {
					this.#opener = button
					this.#address = this.#text(this.#forms.get('sign-in')?.document.values.email).trim()
				}
				this.#open(way)
				return
			case 'back':
				this.#show('sign-in')
				this.#address = ''
				this.#announce(ACCESS_FORMS['sign-in'].lead)
				this.#opener?.focus()
				return
			case 'passkey':
				void this.#ask(button)
				return
			case 'provider':
				this.#announce(
					`This sample has no provider, so ${button.textContent.trim()} stops here. Use the sample account.`,
				)
				return
			case 'resend':
				if (button.getAttribute('aria-disabled') === 'true')
					this.#announce(`Resend opens in ${Math.ceil(this.#timer.reading / 1000)} s.`)
				else this.#send(' again')
				return
			case 'locked':
				if (this.#account === undefined) return
				this.#address = this.#account.email
				this.#open('locked')
				return
			case 'expired':
				if (this.#account === undefined) return
				this.#address = this.#account.email
				this.#ended = true
				this.#prepare('expired')
				this.#dialog.show(button)
				this.#announce(ACCESS_FORMS.expired.lead, 'warning')
				return
		}
	}

	// Opens a form's view fresh, at its heading, and states what it asks for.
	#open(kind: Exclude<AccessForm, 'sign-in' | 'expired'>): void {
		this.#show(kind)
		this.#prepare(kind)
		this.#announce(ACCESS_FORMS[kind].lead.replace('{email}', this.#address))
		this.#elements.get(kind)?.querySelector('h3')?.focus()
	}

	// Gives a form a fresh document with the address it stands on, and names the account it asks for.
	#prepare(kind: AccessForm): void {
		const element = this.#elements.get(kind)
		this.#renew(
			kind,
			ACCESS_FORMS[kind].fields.includes('email') && this.#address !== ''
				? { email: this.#address }
				: {},
		)
		for (const input of element?.querySelectorAll<HTMLInputElement>('[data-sign-in-address]') ?? [])
			input.value = this.#address
		const person = element?.querySelector('[data-sign-in-person]')
		if (person) person.textContent = this.#account?.name ?? ''
	}

	#renew(kind: AccessForm, values: FormValues = {}): void {
		const element = this.#elements.get(kind)
		if (element === undefined) return
		const adapter = this.#forms.get(kind)
		adapter?.destroy()
		adapter?.document.destroy()
		this.#blank(element)
		this.#forms.set(kind, this.#compose(kind, values))
	}

	// Shows one view of the Sign in tab, drops what still runs for the last one, and empties its
	// password. A session that runs or is locked takes the two tabs away.
	#show(view: AccessView): void {
		this.#checking?.abort()
		this.#checking = undefined
		this.#asking?.abort()
		const last = this.#view
		this.#view = view
		if (last !== view && (last === 'password' || last === 'phone' || last === 'locked'))
			this.#renew(last)
		this.#outcome.hidden = view !== 'accepted'
		this.#entry.hidden = view !== 'sign-in'
		this.#refused.hidden = true
		for (const element of this.#stage.querySelectorAll<HTMLElement>(
			'#sign-in-pane > [data-sign-in-view]',
		))
			element.hidden = element.dataset.signInView !== view
		const tabs = this.#stage.querySelector('[data-sign-in-tabs]')
		for (const name of ['invisible', 'd-none', 'd-lg-flex'])
			tabs?.classList.toggle(name, view === 'accepted' || view === 'locked')
	}

	// Routes an accepted submission: an address moves on, and a password is checked.
	#receive(kind: AccessForm, receipt: FormSubmission): void {
		const form = this.#forms.get(kind)?.document
		if (kind !== 'steps' && kind !== 'link' && kind !== 'reset') {
			void this.#check(kind, receipt)
			return
		}
		if (this.#destroyed || form === undefined || form.pending !== receipt) return
		form.accept(receipt)
		this.#address = this.#text(receipt.values.email).trim()
		if (kind === 'steps') this.#open('password')
		else if (kind === 'link') this.#send()
		// One sentence answers a known and an unknown address, so it tells nobody who has an account.
		else this.#announce('If an account uses that address, a reset link goes to it.')
	}

	// States where the link went and holds Resend until the wait ends.
	#send(suffix = ''): void {
		const sentence = `The link went to ${this.#address}${suffix}.`
		const sent = this.#stage.querySelector('[data-sign-in-sent]')
		if (sent !== null) sent.textContent = sentence
		if (this.#view !== 'sent') this.#show('sent')
		this.#resend.setAttribute('aria-disabled', 'true')
		this.#timer.element.classList.remove('invisible')
		this.#timer.clear()
		this.#timer.start()
		this.#announce(sentence, 'success')
		if (suffix === '')
			this.#stage.querySelector<HTMLElement>('[data-sign-in-view="sent"] h3')?.focus()
	}

	#reopen(): void {
		this.#resend.removeAttribute('aria-disabled')
		this.#timer.element.classList.add('invisible')
		if (this.#view === 'sent') this.#announce('You can send the link again.')
	}

	// Asks the platform for a passkey where it holds an authenticator, and says what came back. The
	// button keeps the focus, so it is marked disabled while the platform's own dialog is open.
	async #ask(button: HTMLButtonElement): Promise<void> {
		if (this.#asking !== undefined) return
		const call = new AbortController()
		this.#asking = call
		call.signal.addEventListener(
			'abort',
			() => {
				this.#asking = undefined
				button.removeAttribute('aria-disabled')
			},
			{ once: true },
		)
		button.setAttribute('aria-disabled', 'true')
		this.#announce('Asking this device for a passkey…')
		const realm = this.#document.defaultView
		// The interface exists only in a secure context, so its absence is reachable.
		const offered =
			realm !== null &&
			'PublicKeyCredential' in realm &&
			(await realm.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(
				() => false,
			))
		if (call.signal.aborted) return
		const credential = offered
			? await realm.navigator.credentials
					.get({
						signal: call.signal,
						publicKey: {
							challenge: realm.crypto.getRandomValues(new Uint8Array(32)),
							timeout: 60_000,
							userVerification: 'required',
						},
					})
					.catch(() => null)
			: null
		if (call.signal.aborted) return
		call.abort()
		this.#announce(
			offered
				? credential === null
					? 'No passkey was used, so nothing changed.'
					: 'Your passkey answered. This sample holds no passkey to check it against, so you are not signed in.'
				: 'This device offers no passkey here. Use the sample account.',
		)
	}

	#layout(media: MediaQueryList): void {
		this.#stage.querySelector('[data-sign-in-content]')?.classList.toggle('level', media.matches)
	}

	#field(name: AccessField): FormSchema['fields'][number] {
		if (name === 'email')
			return { control: 'text', name, label: 'Email', rule: { email: true, required: true } }
		if (name === 'password')
			return { control: 'password', name, label: 'Password', rule: { required: true } }
		return {
			control: 'text',
			name,
			label: 'Phone',
			rule: {
				required: true,
				custom: (value) =>
					value === undefined || /^\+\d{8,15}$/u.test(this.#digits(this.#text(value)))
						? true
						: 'Enter a phone number with its country code.',
			},
		}
	}

	#schema(kind: AccessForm | 'create'): FormSchema {
		if (kind !== 'create')
			return {
				label: 'Sign in',
				fields: ACCESS_FORMS[kind].fields.map((name) => this.#field(name)),
			}
		return {
			label: 'Register',
			fields: [
				{
					control: 'text',
					name: 'name',
					label: 'Name',
					rule: {
						maximum: 80,
						required: true,
					},
				},
				{
					control: 'text',
					name: 'email',
					label: 'Work email',
					rule: {
						email: true,
						maximum: 254,
						required: true,
					},
				},
				{
					control: 'password',
					name: 'password',
					label: 'Password',
					rule: {
						minimum: 12,
						required: true,
					},
				},
				{
					control: 'password',
					name: 'confirm',
					label: 'Confirm password',
					rule: {
						required: true,
						custom: (value, values) =>
							value === undefined || value === values.password
								? true
								: 'Enter the same password again.',
					},
				},
			],
		}
	}

	// A fresh document per composition drops every captured password along with the old one.
	#compose(kind: AccessForm | 'create', values: FormValues = {}): VeneerFormInterface {
		const element = kind === 'create' ? this.#enrollment : (this.#elements.get(kind) ?? this.#entry)
		const hook = kind === 'create' ? 'data-sign-in-create-feedback' : 'data-sign-in-feedback'
		const document = new Form(this.#schema(kind), {
			values,
			messages: {
				required: 'Enter a value for this field.',
				email: 'Enter a valid email address.',
				minimum: 'Use at least {limit} characters.',
				maximum: 'Use at most {limit} characters.',
			},
		})
		const feedback = new Map<string, HTMLElement>()
		for (const destination of element.querySelectorAll<HTMLElement>(`[${hook}]`)) {
			const name = destination.getAttribute(hook)
			if (name !== null) feedback.set(name, destination)
		}
		const summary = element.querySelector<HTMLElement>(
			kind === 'create' ? '[data-sign-in-create-summary]' : '[data-sign-in-summary]',
		)
		try {
			return createVeneerForm(element, document, {
				guard: false,
				reserve: true,
				binding: {
					defer: true,
					feedback,
					...(summary === null ? {} : { summary }),
					on: {
						render: () => this.#summarize(element),
						submit: (receipt) =>
							kind === 'create' ? void this.#enroll(receipt) : this.#receive(kind, receipt),
					},
				},
			})
		} catch (error) {
			document.destroy()
			throw error
		}
	}

	// Marks a refused submission's form, so its summary lists what the submission refused.
	#refuse(event: SubmitEvent): void {
		const form = event.target
		if (!(form instanceof HTMLFormElement)) return
		if (form !== this.#entry && form !== this.#enrollment) return
		const adapter = form === this.#entry ? this.#forms.get('sign-in') : this.#create
		if (adapter === undefined || adapter.document.pending !== undefined) return
		this.#listing.add(form)
		this.#summarize(form)
	}

	// Shows a form's summary while a refused submission still lists an error. A blur lists its error
	// at once, so until then the summary stays hidden and the fields keep their places.
	#summarize(form: HTMLFormElement): void {
		const summary = form.querySelector<HTMLElement>('[role="region"]')
		if (summary === null) return
		const listed = summary.querySelector('[data-form-summary] > li') !== null
		if (!listed) this.#listing.delete(form)
		const shown = listed && this.#listing.has(form)
		summary.hidden = !shown
		if (shown && form === this.#entry) this.#refused.hidden = true
	}

	// Finds the account a form asks for: by address, by the digits of its phone, or the session's own.
	#find(kind: AccessForm, values: FormValues): AccessAccount | undefined {
		if (kind === 'locked' || kind === 'expired') return this.#account
		if (kind === 'phone') {
			const digits = this.#digits(this.#text(values.phone))
			return [...this.#directory.values()].find(
				({ phone }) => phone !== undefined && this.#digits(phone) === digits,
			)
		}
		const address = kind === 'password' ? this.#address : this.#text(values.email).trim()
		return this.#directory.get(address.toLocaleLowerCase('en'))
	}

	async #check(kind: AccessForm, receipt: FormSubmission): Promise<void> {
		const form = this.#forms.get(kind)?.document
		const element = this.#elements.get(kind)
		const button = element?.querySelector<HTMLButtonElement>('[type="submit"]')
		const field = element?.querySelector<HTMLInputElement>('[name="password"]')
		if (this.#destroyed || form === undefined || form.pending !== receipt || !button) return
		const entry = ACCESS_FORMS[kind]
		this.#asking?.abort()
		this.#refused.hidden = true
		const subtle = this.#subtle()
		if (subtle === undefined) {
			form.abort(receipt)
			this.#announce('This browser cannot check the sample password here.', 'danger')
			return
		}
		const check = new AbortController()
		this.#checking = check
		check.signal.addEventListener(
			'abort',
			() => {
				if (form.pending === receipt) form.abort(receipt)
				this.#busy(button, false)
				if (!this.#destroyed)
					this.#announce(
						'You left before the check finished, so it was canceled. Sign in again to continue.',
						'warning',
					)
			},
			{ once: true },
		)
		this.#busy(button, true)
		this.#announce('Checking your password…')
		const account = this.#find(kind, receipt.values)
		const digest = await this.#derive(subtle, this.#text(receipt.values.password)).catch(
			() => undefined,
		)
		if (digest === undefined) {
			if (check.signal.aborted) return
			this.#checking = undefined
			this.#busy(button, false)
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('This browser could not check the password. Try again.', 'danger')
			return
		}
		if (check.signal.aborted || this.#checking !== check) return
		this.#checking = undefined
		this.#busy(button, false)
		// An unknown account still pays for a full derivation and comparison, so timing tells nothing.
		const matches = this.#match(digest, account?.digest ?? ACCESS_ACCOUNT.digest)
		if (account === undefined || !matches || form.pending !== receipt) {
			if (form.pending === receipt) form.abort(receipt)
			this.#announce(entry.refused ?? 'Not signed in.')
			if (entry.refusal === undefined) this.#refused.hidden = false
			else {
				// The refusal stands until the password changes, so an empty field lets the same one in
				// again beside a corrected phone number.
				form.fill('password', undefined)
				form.invalidate('password', entry.refusal)
			}
			field?.focus()
			field?.select()
			return
		}
		form.accept(receipt)
		this.#conceal()
		const sentence = entry.accepted ?? 'Signed in.'
		if (kind === 'expired') {
			this.#ended = false
			this.#renew(kind)
			this.#announce(sentence, 'success')
			this.#dialog.hide()
			return
		}
		if (kind !== 'locked') {
			// The email stays for the next sign-in, so a person who signs out is not met with an empty
			// required field whose blur feedback would shift the controls under the pointer.
			this.#renew('sign-in', {
				email: kind === 'sign-in' ? this.#text(receipt.values.email).trim() : account.email,
			})
			this.#account = account
			const last = new Date(Date.now() + ACCESS_DAYS * 86_400_000).toISOString().slice(0, 10)
			const welcome = this.#accepted.querySelector('[data-sign-in-welcome]')
			if (welcome !== null)
				welcome.textContent = this.#keep.checked
					? `Signed in as ${account.name} until ${last}. This sample ends the session sooner, when the page closes.`
					: `Signed in as ${account.name} for this page session.`
			this.#keep.checked = false
		}
		this.#show('accepted')
		this.#announce(sentence, 'success')
		this.#accepted.tabIndex = -1
		this.#accepted.focus()
	}

	async #enroll(receipt: FormSubmission): Promise<void> {
		const form = this.#create?.document
		if (this.#destroyed || form === undefined || form.pending !== receipt) return
		this.#announce('Not signed in.')
		const name = this.#text(receipt.values.name).trim()
		const address = this.#text(receipt.values.email).trim()
		const email = address.toLocaleLowerCase('en')
		if (this.#directory.has(email)) {
			form.abort(receipt)
			form.invalidate(
				'email',
				'An account with this email already exists on this page. Sign in with it instead.',
			)
			this.#enrollment.querySelector<HTMLInputElement>('[name="email"]')?.focus()
			return
		}
		const subtle = this.#subtle()
		if (subtle === undefined) {
			form.abort(receipt)
			this.#announce(
				'This browser cannot protect a new password here, so no account was created.',
				'danger',
			)
			return
		}
		const enrollment = new AbortController()
		this.#creating = enrollment
		enrollment.signal.addEventListener(
			'abort',
			() => {
				if (form.pending === receipt) form.abort(receipt)
				this.#busy(this.#register, false)
				if (!this.#destroyed)
					this.#announce(
						'You left before the account was created, so nothing was added. Register again to continue.',
						'warning',
					)
			},
			{ once: true },
		)
		this.#busy(this.#register, true)
		this.#announce('Creating your account…')
		const digest = await this.#derive(subtle, this.#text(receipt.values.password)).catch(
			() => undefined,
		)
		if (digest === undefined) {
			if (enrollment.signal.aborted) return
			this.#creating = undefined
			this.#busy(this.#register, false)
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('This browser could not protect the password. Try again.', 'danger')
			return
		}
		if (enrollment.signal.aborted || this.#creating !== enrollment) return
		this.#creating = undefined
		this.#busy(this.#register, false)
		if (form.pending !== receipt || !form.accept(receipt)) return
		this.#directory.set(email, { name, email: address, digest })
		this.#create?.destroy()
		form.destroy()
		this.#create = this.#compose('create')
		if (this.#checking === undefined) this.#idle()
		this.#forms.get('sign-in')?.document.fill('email', address)
		const tab = this.#stage.querySelector<HTMLElement>('#sign-in-tab')
		if (tab !== null)
			new VeneerRegistry(this.#document).component(createBootstrapTabPlugin(), tab)?.show()
		this.#announce('Account created for this session. Sign in to continue.', 'success')
		this.#password.focus()
	}

	#leave(): void {
		this.#idle()
		this.#announce('Signed out. Sign in again to continue.')
		if (this.#ended) {
			this.#ended = false
			this.#renew('expired')
			this.#dialog.hide()
		} else this.#entry.querySelector<HTMLInputElement>('[name="email"]')?.focus()
	}

	// Idle shows an empty, editable Sign in form with no outcome on screen.
	#idle(): void {
		this.#account = undefined
		this.#address = ''
		this.#show('sign-in')
	}

	#depart(): void {
		this.#checking?.abort()
		this.#checking = undefined
		this.#creating?.abort()
		this.#creating = undefined
		if (this.#asking !== undefined) {
			this.#asking.abort()
			this.#announce(ACCESS_FORMS['sign-in'].lead)
		}
		this.#conceal()
		// The shell closes a dialog with its page, so leaving signs an ended session out.
		if (this.#ended) this.#leave()
	}

	// Hides a revealed password through the Button engine, so its pressed state stays truthful.
	#conceal(): void {
		const button = new VeneerRegistry(this.#document).component(
			createBootstrapButtonPlugin(),
			this.#reveal,
		)
		if (button?.active === true) button.toggle()
		this.#password.type = 'password'
	}

	// A busy button keeps the focus a person gave it, so it is marked disabled rather than made
	// `:disabled`, and its click listener refuses the activation instead.
	#busy(button: HTMLButtonElement, busy: boolean): void {
		button.classList.toggle('disabled', busy)
		if (busy) button.setAttribute('aria-disabled', 'true')
		else button.removeAttribute('aria-disabled')
		const spinner = button.querySelector<HTMLElement>('[data-sign-in-spinner]')
		if (spinner !== null) spinner.hidden = !busy
	}

	// Writes the status sentence and gives the strip the tone's tint and glyph.
	#announce(message: string, tone: StatusTone = 'secondary'): void {
		this.#status.value = message
		for (const glyph of this.#strip.querySelectorAll<HTMLElement>('[data-sign-in-tone]')) {
			const name = glyph.dataset.signInTone
			glyph.hidden = name !== tone
			this.#strip.classList.toggle(`bg-${name}-subtle`, name === tone)
			this.#strip.classList.toggle(`text-${name}-emphasis`, name === tone)
		}
	}

	#subtle(): SubtleCrypto | undefined {
		const realm = this.#document.defaultView
		// Web Crypto exposes its subtle interface only in a secure context, so its absence is reachable.
		return realm?.isSecureContext === true && 'subtle' in realm.crypto
			? realm.crypto.subtle
			: undefined
	}

	async #derive(subtle: SubtleCrypto, password: string): Promise<string> {
		const encoder = new TextEncoder()
		const key = await subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
			'deriveBits',
		])
		const bits = await subtle.deriveBits(
			{
				name: 'PBKDF2',
				salt: encoder.encode(ACCESS_PARAMETERS.salt),
				iterations: ACCESS_PARAMETERS.iterations,
				hash: ACCESS_PARAMETERS.hash,
			},
			key,
			ACCESS_PARAMETERS.length,
		)
		return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('')
	}

	// Every character is compared whatever the first difference, so the time spent reveals nothing.
	#match(actual: string, expected: string): boolean {
		const difference = Array.from(
			{ length: expected.length },
			(_, index) => (actual.charCodeAt(index) || 0) ^ expected.charCodeAt(index),
		).reduce((total, code) => total | code, actual.length ^ expected.length)
		return difference === 0
	}

	// Drops the spaces and marks a person writes a phone number with.
	#digits(phone: string): string {
		return phone.replaceAll(/[\s().-]/gu, '')
	}

	#text(value: FieldValue | undefined): string {
		return typeof value === 'string' ? value : ''
	}
}
