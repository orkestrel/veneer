import type {
	FieldValue,
	FormInterface,
	FormSchema,
	FormSubmission,
	FormValues,
} from '@orkestrel/form'
import type { VeneerFormInterface } from '@src/browser'
import type { AccessAccount } from './types.js'
import { Form } from '@orkestrel/form'
import {
	BUTTON_EVENTS,
	Registry,
	createButtonPlugin,
	createTabPlugin,
	createVeneerForm,
} from '@src/browser'
import { ACCESS_ACCOUNT, ACCESS_PARAMETERS } from './constants.js'

/**
 * Checks the Sign in page's sample account and the accounts created on it with Web Crypto.
 *
 * @remarks
 * Two form documents back the Sign in and Create account forms. A sign-in derives the entered
 * password with the pinned PBKDF2 parameters and compares it with the stored digest in constant
 * time while the form is busy. A created account joins a directory that lasts for the page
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
	readonly #refused: HTMLElement
	readonly #accepted: HTMLElement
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
		const refused = stage.querySelector('[data-sign-in-refused]')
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
			!(refused instanceof HTMLElement) ||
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
		this.#refused = refused
		this.#accepted = accepted
		this.#directory.set(ACCESS_ACCOUNT.email, ACCESS_ACCOUNT)
		const signal = this.#lifetime.signal
		// The password control carries no name, so the native binding never discovers it: the binding
		// refuses a password field whose control turns into a text input, and Show does that.
		password.addEventListener('input', () => this.#mirror(), { signal })
		password.addEventListener('change', () => this.#mirror(), { signal })
		password.addEventListener(
			'focusout',
			() => {
				const form = this.#signIn?.document
				if (form?.status !== 'editing') return
				form.touch('password')
				this.#mark()
			},
			{ signal },
		)
		// The label stays Show password and aria-pressed carries the state, so the name a person
		// meets never flips under them.
		reveal.addEventListener(
			BUTTON_EVENTS.toggle,
			() => {
				password.type = reveal.getAttribute('aria-pressed') === 'true' ? 'text' : 'password'
			},
			{ signal },
		)
		// The unnamed password control has no summary link from the binding, so its entry links here.
		entry.addEventListener(
			'click',
			(event) => {
				if (
					event.target instanceof Element &&
					event.target.closest('a[data-sign-in-field]') !== null
				) {
					event.preventDefault()
					password.focus()
				}
			},
			{ signal },
		)
		// The binding listens on the form itself, so by the time a submit bubbles to the stage it has
		// focused the first bound field it could; only a password-only refusal is left to this one.
		stage.addEventListener(
			'submit',
			(event) => {
				const form = this.#signIn?.document
				if (event.target !== entry || form === undefined || form.pending !== undefined) return
				if (
					form.errors.some((error) => error.field === 'password') &&
					!form.errors.some((error) => error.field === 'email')
				)
					password.focus()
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
		// Pressing a submit button must not blur the field being edited: the blur shows its feedback,
		// the form grows, and the press would end beside the button instead of on it.
		for (const button of [submit, register])
			button.addEventListener('mousedown', (event) => event.preventDefault(), { signal })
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
		this.#signIn = this.#compose('sign-in')
		this.#create = this.#compose('create')
		this.#mark()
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
	 * Reads both values from the sample alert, so the password lives only in the fragment. The email
	 * goes through the form document, so the binding paints the field and the draft turns dirty; the
	 * unnamed password control is written and mirrored into the same document. Does nothing after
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
		this.#password.value = password
		this.#mirror()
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
		this.#reveal.disabled = true
		this.#sample.disabled = true
		this.#submit.disabled = true
		this.#register.disabled = true
	}

	#schema(kind: 'sign-in' | 'create'): FormSchema {
		// Presence is a custom rule because the binding writes the native `required` attribute for a
		// `required` rule and then reports the browser's own valueMissing sentence beside this one.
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
							custom: (value) => (value === undefined ? 'Enter your email address.' : true),
						},
					},
					{
						control: 'password',
						name: 'password',
						label: 'Password',
						rule: { custom: (value) => (value === undefined ? 'Enter your password.' : true) },
					},
				],
			}
		return {
			label: 'Create account',
			fields: [
				{
					control: 'text',
					name: 'name',
					label: 'Name',
					rule: {
						maximum: 80,
						custom: (value) => (value === undefined ? 'Enter your name.' : true),
					},
				},
				{
					control: 'text',
					name: 'email',
					label: 'Work email',
					rule: {
						email: true,
						maximum: 254,
						custom: (value) => (value === undefined ? 'Enter your work email address.' : true),
					},
				},
				{
					control: 'password',
					name: 'password',
					label: 'Password',
					rule: {
						minimum: 12,
						custom: (value) => (value === undefined ? 'Enter a password.' : true),
					},
				},
				{
					control: 'password',
					name: 'confirm',
					label: 'Confirm password',
					rule: {
						custom: (value, values) =>
							value === undefined
								? 'Enter the password again.'
								: value === values.password
									? true
									: 'Enter the same password in both fields.',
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
				email: 'Enter an email address, like name@example.com.',
				minimum: 'Use at least {limit} characters.',
				maximum: 'Use at most {limit} characters.',
			},
			// Only the Sign in password needs this, and repainting it from the Create form costs nothing.
			on: {
				validate: () => this.#mark(),
				touch: () => this.#mark(),
				clear: () => this.#mark(),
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
				binding: {
					feedback,
					...(summary === null ? {} : { summary }),
					on: {
						submit: (receipt) =>
							void (kind === 'sign-in' ? this.#check(receipt) : this.#enroll(receipt)),
						// Runs before the adapter projects the summary, so the link made here takes its alert-link.
						render: () => {
							if (kind === 'sign-in') this.#link(document)
						},
					},
				},
			})
		} catch (error) {
			document.destroy()
			throw error
		}
	}

	// The binding links a summary entry only to a control it discovered, and the unnamed password
	// control is not one, so that entry becomes a link to the control here.
	#link(form: FormInterface): void {
		const label = form.field('password')?.label
		if (label === undefined) return
		for (const entry of this.#entry.querySelectorAll(
			'[data-sign-in-summary] [data-form-summary] > li',
		)) {
			const text = entry.textContent
			if (entry.querySelector('a') !== null || !text.startsWith(`${label}: `)) continue
			const link = this.#document.createElement('a')
			link.href = `#${this.#password.id}`
			link.dataset.signInField = 'password'
			link.textContent = text
			entry.replaceChildren(link)
		}
	}

	#mirror(): void {
		const form = this.#signIn?.document
		if (form?.status !== 'editing') return
		const value = this.#password.value
		form.fill('password', value === '' ? undefined : value)
		this.#mark()
	}

	// The binding paints its own controls; the unnamed password control mirrors that presentation.
	#mark(): void {
		const form = this.#signIn?.document
		if (form === undefined) return
		const invalid =
			form.touched.has('password') && form.errors.some((error) => error.field === 'password')
		this.#password.classList.toggle('is-invalid', invalid)
		if (invalid) this.#password.setAttribute('aria-invalid', 'true')
		else this.#password.removeAttribute('aria-invalid')
		const message = this.#entry.querySelector(
			'[data-sign-in-feedback="password"] [data-form-feedback]',
		)
		if (invalid && message !== null && message.id !== '')
			this.#password.setAttribute('aria-describedby', message.id)
		else this.#password.removeAttribute('aria-describedby')
	}

	async #check(receipt: FormSubmission): Promise<void> {
		const form = this.#signIn?.document
		if (this.#destroyed || form === undefined || form.pending !== receipt) return
		this.#refused.hidden = true
		const subtle = this.#subtle()
		if (subtle === undefined) {
			form.abort(receipt)
			this.#announce('This browser cannot check the sample password here.')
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
					)
			},
			{ once: true },
		)
		this.#busy(this.#submit, true)
		this.#announce('Checking your password…')
		const email = this.#text(receipt.values.email).trim().toLocaleLowerCase('en')
		const account = this.#directory.get(email)
		let digest: string
		try {
			digest = await this.#derive(subtle, this.#text(receipt.values.password))
		} catch {
			if (check.signal.aborted) return
			this.#checking = undefined
			this.#busy(this.#submit, false)
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('This browser could not check the password. Try again.')
			return
		}
		if (check.signal.aborted || this.#checking !== check) return
		this.#checking = undefined
		this.#busy(this.#submit, false)
		// An unknown email still pays for a full derivation and comparison, so timing tells nothing.
		const matches = this.#match(digest, account?.digest ?? ACCESS_ACCOUNT.digest)
		if (account === undefined || !matches || form.pending !== receipt) {
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('')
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
		this.#mark()
		this.#entry.hidden = true
		this.#stage.querySelector('[data-sign-in-tabs]')?.classList.add('invisible')
		const welcome = this.#accepted.querySelector('[data-sign-in-welcome]')
		if (welcome !== null)
			welcome.textContent = `Signed in as ${account.name} for this page session.`
		this.#announce('')
		this.#accepted.hidden = false
		this.#accepted.tabIndex = -1
		this.#accepted.focus()
	}

	async #enroll(receipt: FormSubmission): Promise<void> {
		const form = this.#create?.document
		if (this.#destroyed || form === undefined || form.pending !== receipt) return
		this.#announce('')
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
			this.#announce('This browser cannot protect a new password here, so no account was created.')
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
						'You left before the account was created, so nothing was added. Create it again to continue.',
					)
			},
			{ once: true },
		)
		this.#busy(this.#register, true)
		this.#announce('Creating your account…')
		let digest: string
		try {
			digest = await this.#derive(subtle, this.#text(receipt.values.password))
		} catch {
			if (enrollment.signal.aborted) return
			this.#creating = undefined
			this.#busy(this.#register, false)
			if (form.pending === receipt) form.abort(receipt)
			this.#announce('This browser could not protect the password. Try again.')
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
		if (tab !== null) new Registry(this.#document).component(createTabPlugin(), tab)?.show()
		this.#announce('Account created for this page session. Sign in to continue.')
		this.#status.classList.add('alert', 'alert-success', 'mb-0', 'py-2')
		this.#password.focus()
	}

	#leave(): void {
		this.#idle()
		this.#announce('Signed out. Sign in again to continue.')
		this.#entry.querySelector<HTMLInputElement>('[name="email"]')?.focus()
	}

	// Idle shows an empty, editable Sign in form with no outcome on screen.
	#idle(): void {
		this.#accepted.hidden = true
		this.#refused.hidden = true
		this.#entry.hidden = false
		this.#stage.querySelector('[data-sign-in-tabs]')?.classList.remove('invisible')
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
		const button = new Registry(this.#document).component(createButtonPlugin(), this.#reveal)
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

	#announce(message: string): void {
		this.#status.classList.remove('alert', 'alert-success', 'mb-0', 'py-2')
		this.#status.value = message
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
		let difference = actual.length ^ expected.length
		for (let index = 0; index < expected.length; index += 1)
			difference |= (actual.charCodeAt(index) || 0) ^ expected.charCodeAt(index)
		return difference === 0
	}

	#text(value: FieldValue | undefined): string {
		return typeof value === 'string' ? value : ''
	}
}
