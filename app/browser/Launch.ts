import type { FormInterface, FormSubmission } from '@orkestrel/form'
import type { ModalInterface, VeneerFormInterface } from '@src/browser'
import type { PageInterface } from './types.js'
import { Form } from '@orkestrel/form'
import {
	COLLAPSE_EVENTS,
	createCollapsePlugin,
	createModal,
	createVeneerForm,
	MODAL_EVENTS,
	Registry,
} from '@src/browser'
import { LAUNCH_PLANS } from './constants.js'
import { replaceRequired } from './helpers.js'

/** Composes the product page: derived annual prices, plan terms, and a validated contact request. */
export class Launch implements PageInterface {
	readonly #document: Document
	readonly #stage: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #modal: ModalInterface
	readonly #form: HTMLFormElement
	readonly #fields: HTMLElement
	readonly #sent: HTMLElement
	readonly #cancel: HTMLElement
	readonly #send: HTMLElement
	readonly #annual: HTMLInputElement
	readonly #billing: HTMLElement
	#contact: FormInterface | undefined
	#adapter: VeneerFormInterface | undefined
	#opener: HTMLElement | undefined
	#thanked = false
	#destroyed = false

	/**
	 * Binds the page controls inside the mounted stage.
	 * @param document - The owning document.
	 * @param stage - The mounted page stage that holds the Launch fragment.
	 * @throws Thrown when the fragment lacks a control this controller drives.
	 */
	constructor(document: Document, stage: HTMLElement) {
		this.#document = document
		this.#stage = stage
		const host = stage.querySelector('[data-launch-modal]')
		const form = stage.querySelector('[data-launch-form]')
		const fields = stage.querySelector('[data-launch-fields]')
		const sent = stage.querySelector('[data-launch-sent]')
		const cancel = stage.querySelector('[data-launch-cancel]')
		const send = stage.querySelector('[data-launch-send]')
		const annual = stage.querySelector('[data-launch-annual]')
		const billing = stage.querySelector('[data-launch-billing]')
		if (
			!(host instanceof HTMLElement) ||
			!(form instanceof HTMLFormElement) ||
			!(fields instanceof HTMLElement) ||
			!(sent instanceof HTMLElement) ||
			!(cancel instanceof HTMLElement) ||
			!(send instanceof HTMLElement) ||
			!(annual instanceof HTMLInputElement) ||
			!(billing instanceof HTMLElement)
		)
			throw new Error('Launch template is incomplete')
		this.#form = form
		this.#fields = fields
		this.#sent = sent
		this.#cancel = cancel
		this.#send = send
		this.#annual = annual
		this.#billing = billing
		this.#modal = createModal(host)
		const signal = this.#lifetime.signal
		host.addEventListener(
			MODAL_EVENTS.open,
			() => {
				if (!this.#thanked) host.querySelector<HTMLElement>('input')?.focus()
			},
			{ signal },
		)
		host.addEventListener(
			MODAL_EVENTS.close,
			() => {
				if (this.#thanked) this.#show(false)
				if (this.#opener?.isConnected && this.#opener.checkVisibility()) this.#opener.focus()
				this.#opener = undefined
			},
			{ signal },
		)
		// Pressing Send or Cancel must not blur the field being edited: the blur shows its error, the
		// dialog grows, the footer moves, and the press would end on the form instead of the button.
		for (const button of [send, cancel])
			button.addEventListener('mousedown', (event) => event.preventDefault(), { signal })
		stage.addEventListener('click', (event) => this.#act(event), { signal })
		annual.addEventListener('change', () => this.#price(), { signal })
		for (const button of stage.querySelectorAll<HTMLButtonElement>('[data-launch-contact]'))
			button.disabled = false
		annual.disabled = false
		this.#compose()
		this.#price()
	}

	/** Re-reads the billing switch, which the browser may have restored while the page was hidden. */
	reveal(): void {
		if (!this.#destroyed) this.#price()
	}

	/** Releases the dialog, the contact form binding and document, and every listener. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		this.#lifetime.abort()
		this.#adapter?.destroy()
		this.#contact?.destroy()
		this.#adapter = undefined
		this.#contact = undefined
		this.#modal.destroy()
		this.#opener = undefined
	}

	// Opens the dialog from a Contact sales button and folds the open navbar menu after a link. A
	// link followed while the menu is still opening folds it once the opening finishes, because the
	// engine refuses a hide during the transition and the person's choice must not be dropped.
	#act(event: MouseEvent): void {
		if (this.#destroyed || !(event.target instanceof Element)) return
		const opener = event.target.closest('[data-launch-contact]')
		if (opener instanceof HTMLButtonElement && !opener.disabled) {
			this.#opener = opener
			this.#modal.show(opener)
			return
		}
		const link = event.target.closest('[data-launch-menu] a')
		if (link === null) return
		const menu = this.#stage.querySelector<HTMLElement>('[data-launch-menu]')
		if (menu === null) return
		const collapse = new Registry(this.#document).component(createCollapsePlugin(), menu)
		if (collapse === undefined) return
		if (collapse.phase === 'shown') collapse.hide()
		else if (collapse.phase === 'showing')
			menu.addEventListener(
				COLLAPSE_EVENTS.open,
				() => {
					if (collapse.phase === 'shown') collapse.hide()
				},
				{ once: true, signal: this.#lifetime.signal },
			)
	}

	// Writes every monthly figure from LAUNCH_PLANS and the sentence that names the billing period.
	#price(): void {
		const annual = this.#annual.checked
		const priced = LAUNCH_PLANS.filter((plan) => plan.monthly !== undefined)
		for (const plan of priced) {
			const price = this.#stage.querySelector(`[data-launch-price="${plan.id}"]`)
			if (price !== null && plan.monthly !== undefined)
				price.textContent = `$${annual ? Math.round((plan.monthly * 10) / 12) : plan.monthly}`
		}
		this.#billing.textContent = annual
			? `Prices rounded to the nearest dollar per month, billed annually: ${priced
					.map((plan) => `${plan.title} $${(plan.monthly ?? 0) * 10} a year`)
					.join(' and ')}.`
			: 'Prices shown per month, billed monthly.'
	}

	// Rebuilds the contact document and its binding over a native form reset to its authored state.
	#compose(): void {
		this.#adapter?.destroy()
		this.#contact?.destroy()
		this.#adapter = undefined
		this.#contact = undefined
		this.#form.reset()
		// The binding would report the browser's own sentence beside a `required` rule's, so presence
		// is a custom rule and each blank field names itself once in the summary.
		const contact = new Form(
			replaceRequired(
				{
					label: 'Contact sales',
					fields: [
						{
							control: 'text',
							name: 'name',
							label: 'Name',
							rule: { required: true, maximum: 80 },
						},
						{
							control: 'text',
							name: 'email',
							label: 'Work email',
							rule: { required: true, email: true, maximum: 254 },
						},
						{ control: 'text', name: 'company', label: 'Company', rule: { maximum: 80 } },
						{
							control: 'select',
							name: 'fleet',
							label: 'Fleet size',
							default: 'small',
							choices: [
								{ value: 'small', label: 'Up to 20 vehicles' },
								{ value: 'medium', label: '21 to 200 vehicles' },
								{ value: 'large', label: 'More than 200 vehicles' },
							],
						},
						{ control: 'editor', name: 'message', label: 'Message', rule: { maximum: 800 } },
					],
				},
				'Enter a value for this field.',
			),
			{
				messages: {
					email: 'Enter a valid email address.',
					maximum: 'Use {limit} characters or fewer.',
				},
			},
		)
		this.#contact = contact
		const feedback = new Map<string, HTMLElement>()
		for (const destination of this.#stage.querySelectorAll<HTMLElement>('[data-launch-feedback]')) {
			const name = destination.dataset.launchFeedback
			if (name !== undefined) feedback.set(name, destination)
		}
		const summary = this.#stage.querySelector<HTMLElement>('[data-launch-summary]')
		try {
			this.#adapter = createVeneerForm(this.#form, contact, {
				binding: {
					feedback,
					...(summary === null ? {} : { summary }),
					on: { submit: (receipt) => this.#accept(receipt) },
				},
			})
		} catch (error) {
			contact.destroy()
			this.#contact = undefined
			throw error
		}
	}

	// Thanks the sender only after the contact document accepts the request, then starts a fresh form.
	#accept(receipt: FormSubmission): void {
		const contact = this.#contact
		if (
			this.#destroyed ||
			contact === undefined ||
			contact.pending !== receipt ||
			receipt.signal.aborted
		)
			return
		const given = receipt.values.name
		const name = typeof given === 'string' ? given.trim() : ''
		if (!contact.accept(receipt)) {
			contact.abort(receipt)
			return
		}
		const thanks = this.#sent.querySelector('[data-launch-thanks]')
		if (thanks !== null)
			thanks.textContent = `Thanks, ${name}. This sample keeps your request on this page; nobody will contact you.`
		this.#show(true)
		this.#sent.focus()
		// The binding that reported this request is still on the stack, so the next form waits for it.
		queueMicrotask(() => {
			if (!this.#destroyed) this.#compose()
		})
	}

	// Switches the dialog between its fields and its confirmation.
	#show(thanked: boolean): void {
		this.#thanked = thanked
		this.#sent.hidden = !thanked
		this.#sent.classList.toggle('d-none', !thanked)
		this.#fields.hidden = thanked
		this.#send.hidden = thanked
		this.#cancel.textContent = thanked ? 'Close' : 'Cancel'
	}
}
