import type { FieldValue, FormSchema, FormSubmission, FormValues } from '@orkestrel/form'
import type { VeneerFormInterface } from '@src/browser'
import type { AccessAccount, StatusTone } from './types.js'
import { Form } from '@orkestrel/form'
import {
	BOOTSTRAP_BUTTON_EVENTS,
	VeneerRegistry,
	createBootstrapButtonPlugin,
	createBootstrapTabPlugin,
	createVeneerForm,
} from '@src/browser'
import { ACCESS_ACCOUNT, ACCESS_PARAMETERS } from './constants.js'

/**
 * Checks the Sign in page's sample account and the accounts created on it with Web Crypto.
 *
 * @remarks
 * Two form documents back the Sign in and Register forms. Each field reserves its feedback
 * line, and a form's summary waits for a refused submission, so leaving a field moves nothing. The
 * status always holds a sentence, which reads in a tint, a glyph, and words. A sign-in derives the
 * entered password with the pinned PBKDF2 parameters and compares it with the stored digest in
 * constant time while the form is busy. A created account joins a directory that lasts for the page
 * session. Leaving the page while a check runs discards its result, and no password is written to
 * a URL, storage, the console, or the status sentence.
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
	readonly #spinner: HTMLElement
	readonly #status: HTMLOutputElement
	readonly #strip: HTMLElement
	readonly #refused: HTMLElement
	readonly #outcome: HTMLElement
	readonly #accepted: HTMLElement
	// Holds each form whose last submission was refused, until its summary has nothing left to list.
	readonly #listing = new Set<HTMLFormElement>()
	readonly #lifetime = new AbortController()
	readonly #observer: MutationObserver
	readonly #directory = new Map<string, AccessAccount>()
	#signIn: VeneerFormInterface | undefined
	#create: VeneerFormInterface | undefined
	#checking: AbortController | undefined
	#creating: AbortController | undefined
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
			!(accepted instanceof HTMLElement)
		)
			throw new Error('Sign in fragment is incomplete')
		this.#entry = entry
		this.#enrollment = enrollment
		this.#password = password
		this.#reveal = reveal
		this.#sample = sample
		this.#submit = submit
		this.#register = register
		this.#spinner = spinner
		this.#status = status
		this.#strip = strip
		this.#refused = refused
		this.#outcome = outcome
		this.#accepted = accepted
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
		accepted.addEventListener(
			'click',
			(event) => {
				if (event.target instanceof Element && event.target.closest('[data-sign-in-signout]'))
					this.#leave()
			},
			{ signal },
		)
		// Preventing the click cancels the submission it would start, Enter in a field included.
		submit.addEventListener(
			'click',
			(event) => {
				if (this.#checking !== undefined) event.preventDefault()
			},
			{ signal },
		)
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
		this.#signIn = this.#compose('sign-in')
		this.#create = this.#compose('create')
		reveal.disabled = false
		sample.disabled = false
		submit.disabled = false
		register.disabled = false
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
		const form = this.#signIn?.document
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
	 * Discards any running check, releases both form documents and their bindings, and disables the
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
		this.#lifetime.abort()
		for (const adapter of [this.#signIn, this.#create]) {
			adapter?.destroy()
			adapter?.document.destroy()
		}
		this.#signIn = undefined
		this.#create = undefined
		this.#password.value = ''
		this.#password.type = 'password'
		this.#reveal.setAttribute('aria-pressed', 'false')
		this.#reveal.classList.remove('active')
		this.#reveal.querySelector('[data-sign-in-eye]')?.classList.remove('d-none')
		this.#reveal.querySelector('[data-sign-in-conceal]')?.classList.add('d-none')
		this.#reveal.disabled = true
		this.#sample.disabled = true
		this.#submit.disabled = true
		this.#register.disabled = true
	}

	#layout(media: MediaQueryList): void {
		this.#stage.querySelector('[data-sign-in-content]')?.classList.toggle('level', media.matches)
	}

	#schema(kind: 'sign-in' | 'create'): FormSchema {
		if (kind === 'sign-in')
			return {
				label: 'Sign in',
				fields: [
					{
						control: 'text',
						name: 'email',
						label: 'Email',
						rule: {
							email: true,
							required: true,
						},
					},
					{
						control: 'password',
						name: 'password',
						label: 'Password',
						rule: { required: true },
					},
				],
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
	#compose(kind: 'sign-in' | 'create', values: FormValues = {}): VeneerFormInterface {
		const element = kind === 'sign-in' ? this.#entry : this.#enrollment
		const hook = kind === 'sign-in' ? 'data-sign-in-feedback' : 'data-sign-in-create-feedback'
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
			kind === 'sign-in' ? '[data-sign-in-summary]' : '[data-sign-in-create-summary]',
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
							void (kind === 'sign-in' ? this.#check(receipt) : this.#enroll(receipt)),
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
		const adapter = form === this.#entry ? this.#signIn : this.#create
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

	async #check(receipt: FormSubmission): Promise<void> {
		const form = this.#signIn?.document
		if (this.#destroyed || form === undefined || form.pending !== receipt) return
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
				this.#busy(this.#submit, false)
				if (!this.#destroyed)
					this.#announce(
						'You left before the check finished, so it was canceled. Sign in again to continue.',
						'warning',
					)
			},
			{ once: true },
		)
		this.#busy(this.#submit, true)
		this.#announce('Checking your password…')
		const email = this.#text(receipt.values.email).trim().toLocaleLowerCase('en')
		const account = this.#directory.get(email)
		const digest = await this.#derive(subtle, this.#text(receipt.values.password)).catch(
			() => undefined,
		)
		if (digest === undefined) {
			if (check.signal.aborted) return
			this.#checking = undefined
			this.#busy(this.#submit, false)
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('This browser could not check the password. Try again.', 'danger')
			return
		}
		if (check.signal.aborted || this.#checking !== check) return
		this.#checking = undefined
		this.#busy(this.#submit, false)
		// An unknown email still pays for a full derivation and comparison, so timing tells nothing.
		const matches = this.#match(digest, account?.digest ?? ACCESS_ACCOUNT.digest)
		if (account === undefined || !matches || form.pending !== receipt) {
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('Not signed in.')
			this.#refused.hidden = false
			this.#password.focus()
			this.#password.select()
			return
		}
		form.accept(receipt)
		this.#conceal()
		this.#signIn?.destroy()
		form.destroy()
		this.#password.value = ''
		// The email stays for the next sign-in, so a person who signs out is not met with an empty
		// required field whose blur feedback would shift the controls under the pointer.
		this.#signIn = this.#compose('sign-in', {
			email: this.#text(receipt.values.email).trim(),
		})
		this.#entry.hidden = true
		this.#stage
			.querySelector('[data-sign-in-tabs]')
			?.classList.add('invisible', 'd-none', 'd-lg-flex')
		const welcome = this.#accepted.querySelector('[data-sign-in-welcome]')
		if (welcome !== null)
			welcome.textContent = `Signed in as ${account.name} for this page session.`
		this.#announce('Signed in.', 'success')
		this.#outcome.hidden = false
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
		this.#signIn?.document.fill('email', address)
		const tab = this.#stage.querySelector<HTMLElement>('#sign-in-tab')
		if (tab !== null)
			new VeneerRegistry(this.#document).component(createBootstrapTabPlugin(), tab)?.show()
		this.#announce('Account created for this session. Sign in to continue.', 'success')
		this.#password.focus()
	}

	#leave(): void {
		this.#idle()
		this.#announce('Signed out. Sign in again to continue.')
		this.#entry.querySelector<HTMLInputElement>('[name="email"]')?.focus()
	}

	// Idle shows an empty, editable Sign in form with no outcome on screen.
	#idle(): void {
		this.#outcome.hidden = true
		this.#refused.hidden = true
		this.#entry.hidden = false
		this.#stage
			.querySelector('[data-sign-in-tabs]')
			?.classList.remove('invisible', 'd-none', 'd-lg-flex')
	}

	#depart(): void {
		this.#checking?.abort()
		this.#checking = undefined
		this.#creating?.abort()
		this.#creating = undefined
		this.#conceal()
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
		if (button === this.#submit) this.#spinner.hidden = !busy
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

	#text(value: FieldValue | undefined): string {
		return typeof value === 'string' ? value : ''
	}
}
