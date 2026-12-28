import type {
	VeneerComponentInterface,
	VeneerToasterInput,
	VeneerToasterInterface,
} from '@src/browser'
import {
	BOOTSTRAP_TOAST_EVENTS,
	createBootstrapToast,
	createVeneerToaster,
	returnFocus,
	showPane,
	writeStatus,
} from '@src/browser'
import { clearStacks, delayAnswer, findExample, readClock } from '../helpers.js'

/** Runs the toast specimens from their own controls, each in the stack of its example; nothing starts on load. */
export class Toasts implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #toasters = new Map<HTMLElement, VeneerToasterInterface>()
	// The export in progress, which a second press starts again.
	#work: AbortController | undefined
	// The toast whose departure commits the archive; Undo lets go of it.
	#receipt: HTMLElement | undefined

	/** Binds every toast specimen inside the host.
	 * @param element - The element that holds the toast specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#reset()
		this.#look()
		this.#archive()
		this.#export()
	}

	/** Returns the element that holds the toast specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and the stack. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Empties the stack, brings every dismissed toast back, and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const toaster of this.#toasters.values()) toaster.destroy()
		this.#write('INV-2048 is open.', 0)
		for (const button of this.#element.querySelectorAll<HTMLButtonElement>('[data-toasts-reset]')) {
			for (const toast of findExample(button).querySelectorAll<HTMLElement>('.toast:not(.show)'))
				createBootstrapToast(toast).show()
			button.disabled = true
		}
	}

	// Each Reset rests while every toast of its card stands.
	#reset(): void {
		const { signal } = this.#lifetime
		for (const button of this.#element.querySelectorAll<HTMLButtonElement>('[data-toasts-reset]')) {
			const card = findExample(button)
			card.addEventListener(
				BOOTSTRAP_TOAST_EVENTS.hidden,
				() => {
					button.disabled = false
				},
				{ signal },
			)
			button.addEventListener(
				'click',
				() => {
					for (const toast of card.querySelectorAll<HTMLElement>('.toast:not(.show)'))
						createBootstrapToast(toast).show()
					const heir = card.querySelector<HTMLElement>('.btn-close')
					if (heir !== null) returnFocus(button, undefined, { fallback: [heir] })
					button.disabled = true
				},
				{ signal },
			)
		}
	}

	#look(): void {
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-toasts-push]'))
			button.addEventListener(
				'click',
				() => {
					const toast = this.#push(button, {
						template: button.dataset.toastsPush ?? '',
						text: button.dataset.toastsText ?? '',
					})
					const time = toast?.querySelector('time')
					if (!time) return
					time.dateTime = readClock()
					time.textContent = time.dateTime
				},
				{ signal: this.#lifetime.signal },
			)
	}

	#archive(): void {
		const { signal } = this.#lifetime
		const button = this.#element.querySelector<HTMLElement>('[data-toasts-archive]')
		button?.addEventListener(
			'click',
			() => {
				if (button.dataset.toastsArchive === 'done') {
					this.#write('INV-2048 is open.', 0)
					return
				}
				this.#receipt = this.#push(button, {
					template: 'undo',
					key: 'archive',
					text: 'Invoice INV-2048 is archived.',
				})
				this.#write('INV-2048 waits for Undo.', 0)
			},
			{ signal },
		)
		this.#element.addEventListener(
			'click',
			(event) => {
				if (!(event.target instanceof Element) || !event.target.closest('[data-toasts-undo]'))
					return
				this.#receipt = undefined
				this.#write('INV-2048 is open.', 0)
			},
			{ signal },
		)
	}

	#export(): void {
		const { signal } = this.#lifetime
		const button = this.#element.querySelector<HTMLElement>('[data-toasts-export]')
		button?.addEventListener(
			'click',
			() => {
				this.#work?.abort()
				this.#work = new AbortController()
				this.#push(button, { template: 'work', key: 'export', text: 'Exporting 24 manifests.' })
				delayAnswer(AbortSignal.any([signal, this.#work.signal]), () => {
					this.#push(button, { template: 'result', key: 'export', text: '24 manifests exported.' })
				})
			},
			{ signal },
		)
	}

	// Writes the archive line. The button names its next press: Archive in pane 0 and Reset in pane 1.
	#write(text: string, pane: number): void {
		const button = this.#element.querySelector<HTMLElement>('[data-toasts-archive]')
		const line = this.#element.querySelector<HTMLElement>('[data-toasts-line]')
		if (!button || !line) return
		button.dataset.toastsArchive = pane === 1 ? 'done' : ''
		showPane(button.firstElementChild, pane)
		writeStatus(line, text, 'secondary')
	}

	// The live toast stands in the same corner as the stacks, so the two close each other.
	#push(button: HTMLElement, input: VeneerToasterInput): HTMLElement | undefined {
		const stack = findExample(button).querySelector<HTMLElement>('[data-vn-toaster]')
		if (stack === null) return undefined
		return (this.#toasters.get(stack) ?? this.#open(stack)).push(input)
	}

	#open(stack: HTMLElement): VeneerToasterInterface {
		const live = this.#element.querySelector<HTMLElement>('#toasts-live-toast')
		const toaster = createVeneerToaster(stack, {
			on: {
				admit: () => {
					clearStacks(this.#toasters, stack)
					if (live?.matches('.show') === true) createBootstrapToast(live).hide()
				},
				release: ({ detail }) => {
					if (detail.toast !== this.#receipt) return
					this.#receipt = undefined
					this.#write(`INV-2048 is archived (${detail.reason}).`, 1)
				},
			},
		})
		live?.addEventListener(BOOTSTRAP_TOAST_EVENTS.show, () => toaster.clear(), {
			signal: this.#lifetime.signal,
		})
		this.#toasters.set(stack, toaster)
		return toaster
	}
}
