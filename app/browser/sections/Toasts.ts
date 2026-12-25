import type { ComponentInterface, VeneerToasterInput, VeneerToasterInterface } from '@src/browser'
import { BOOTSTRAP_TOAST_EVENTS, createBootstrapToast, createVeneerToaster } from '@src/browser'
import { delayAnswer, holdButton, readClock, showPane, writeState } from '../helpers.js'

/** Runs the toast specimens from their own controls, in one stack; nothing starts on load. */
export class Toasts implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	#toaster: VeneerToasterInterface | undefined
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
		this.#element
			.querySelector('#toasts-live-toast')
			?.addEventListener(BOOTSTRAP_TOAST_EVENTS.show, () => this.#toaster?.clear(), {
				signal: this.#lifetime.signal,
			})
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
		this.#toaster?.destroy()
		this.#write('INV-2048 is open.', 0)
		for (const button of this.#element.querySelectorAll<HTMLButtonElement>('[data-toasts-reset]')) {
			for (const toast of button.closest('.card')?.querySelectorAll('.toast') ?? []) {
				toast.classList.remove('hide')
				toast.classList.add('show')
			}
			holdButton(button, true)
		}
	}

	// Each Reset rests while every toast of its card stands.
	#reset(): void {
		const { signal } = this.#lifetime
		for (const button of this.#element.querySelectorAll<HTMLButtonElement>('[data-toasts-reset]')) {
			const card = button.closest('.card')
			card?.addEventListener(BOOTSTRAP_TOAST_EVENTS.close, () => holdButton(button, false), {
				signal,
			})
			button.addEventListener(
				'click',
				() => {
					for (const toast of card?.querySelectorAll<HTMLElement>('.toast:not(.show)') ?? [])
						createBootstrapToast(toast).show()
					holdButton(button, true, card?.querySelector<HTMLElement>('.btn-close'))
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
					const toast = this.#push({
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
				this.#receipt = this.#push({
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
		this.#element.querySelector('[data-toasts-export]')?.addEventListener(
			'click',
			() => {
				this.#work?.abort()
				this.#work = new AbortController()
				this.#push({ template: 'work', key: 'export', text: 'Exporting 24 manifests.' })
				delayAnswer(AbortSignal.any([signal, this.#work.signal]), () => {
					this.#push({ template: 'result', key: 'export', text: '24 manifests exported.' })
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
		writeState(line, text, 'secondary')
	}

	// The live toast stands in the same corner, so an admission closes it.
	#push(input: VeneerToasterInput): HTMLElement | undefined {
		const stack = this.#element.querySelector<HTMLElement>('[data-vn-toaster]')
		if (stack === null) return undefined
		this.#toaster ??= createVeneerToaster(stack, {
			on: {
				admit: () => {
					const live = this.#element.querySelector<HTMLElement>('#toasts-live-toast.show')
					if (live !== null) createBootstrapToast(live).hide()
				},
				release: ({ detail }) => {
					if (detail.toast !== this.#receipt) return
					this.#receipt = undefined
					this.#write(`INV-2048 is archived (${detail.reason}).`, 1)
				},
			},
		})
		return this.#toaster.push(input)
	}
}
