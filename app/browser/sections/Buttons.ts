import type { ComponentInterface, VeneerHoldInterface } from '@src/browser'
import type { SpecimenTone } from '../types.js'
import { createVeneerCopier, VeneerHold } from '@src/browser'
import { delayAnswer, showPane, writeState } from '../helpers.js'

/** Runs the button, toolbar, and close button specimens from their own controls; nothing starts on load. */
export class Buttons implements ComponentInterface {
	static readonly #quarters: readonly string[] = Object.freeze([
		'col-3',
		'col-6',
		'col-9',
		'col-12',
	])
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #runs = new Map<HTMLElement, AbortController>()

	/** Binds every specimen control inside the host.
	 * @param element - The element that holds the button specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#say()
		this.#mark()
		this.#roam()
		this.#count()
		this.#upload()
		this.#save()
		this.#share()
		this.#remove()
		this.#close()
	}

	/** Returns the element that holds the button specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and dropped their running work. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Drops the running work, returns its buttons to rest, and releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
		for (const run of [...this.#runs.values()]) run.abort()
	}

	#find(selector: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(selector)]
	}

	// Each figure holds one state line, which speaks for every control of the figure.
	#line(control: HTMLElement): HTMLElement | undefined {
		return control.closest('figure')?.querySelector<HTMLElement>('[data-tone]') ?? undefined
	}

	#tone(control: HTMLElement): SpecimenTone {
		return (
			(['success', 'warning'] as const).find((name) => name === control.dataset.buttonsTone) ??
			'secondary'
		)
	}

	#say(): void {
		for (const button of this.#find('[data-buttons-say]')) {
			const line = this.#line(button)
			if (!line) continue
			button.addEventListener(
				'click',
				() => writeState(line, button.dataset.buttonsSay ?? '', this.#tone(button)),
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#mark(): void {
		for (const button of this.#find('[data-buttons-mark]')) {
			const line = this.#line(button)
			if (!line) continue
			button.addEventListener(
				'click',
				() => {
					const on = button.dataset.buttonsMark !== 'on'
					const peers = button.closest('[data-buttons-one]')
					// One button of an exclusive group is always on, so a press on that one changes nothing.
					if (peers && !on) return
					for (const peer of peers?.querySelectorAll<HTMLElement>('[data-buttons-mark="on"]') ?? [])
						this.#paint(peer, false)
					this.#paint(button, on)
					const words = on ? button.dataset.buttonsOn : button.dataset.buttonsOff
					writeState(line, words ?? '', on ? this.#tone(button) : 'secondary')
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#paint(button: HTMLElement, on: boolean): void {
		button.dataset.buttonsMark = on ? 'on' : 'off'
		for (const level of button.querySelectorAll('.level')) showPane(level, on ? 1 : 0)
		if (button.hasAttribute('aria-pressed')) {
			button.setAttribute('aria-pressed', String(on))
			button.classList.toggle('active', on)
		}
		const style = button.dataset.buttonsStyle
		if (style !== undefined)
			button.closest('figure')?.querySelector('[data-buttons-text]')?.classList.toggle(style, on)
	}

	// Keeps one Tab stop on the last focused button of a toolbar, for a page that cannot use `focusgroup`.
	#roam(): void {
		for (const toolbar of this.#find('[data-buttons-roving]')) {
			const buttons = [...toolbar.querySelectorAll('button')]
			toolbar.addEventListener(
				'focusin',
				(event) => {
					for (const button of buttons) button.tabIndex = button === event.target ? 0 : -1
				},
				{ signal: this.#lifetime.signal },
			)
			toolbar.addEventListener(
				'keydown',
				(event) => {
					if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
					const index = buttons.findIndex((button) => button === event.target)
					const target = new Map([
						['ArrowRight', buttons[(index + 1) % buttons.length]],
						['ArrowLeft', buttons.at(index - 1)],
						['Home', buttons[0]],
						['End', buttons.at(-1)],
					]).get(event.key)
					if (index === -1 || !target) return
					event.preventDefault()
					target.focus()
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#count(): void {
		for (const form of this.#element.querySelectorAll<HTMLFormElement>(
			'form[data-buttons-count]',
		)) {
			const field = form.querySelector<HTMLInputElement>('input[type="number"]')
			const fill = form.querySelector<HTMLInputElement>('input[type="button"]')
			const line = this.#line(form)
			if (!field || !fill || !line) continue
			form.addEventListener(
				'submit',
				(event) => {
					event.preventDefault()
					const refused = !field.checkValidity()
					this.#refuse(field, refused)
					if (refused) {
						field.focus()
						writeState(line, `Enter ${field.min} to ${field.max} pallets.`, 'danger')
						return
					}
					const amount = this.#amount(field.value)
					if (event.submitter?.getAttribute('type') === 'image') {
						writeState(line, `Label sent for ${amount}.`, 'success')
						return
					}
					field.defaultValue = field.value
					writeState(line, `Saved ${amount}.`, 'success')
				},
				{ signal: this.#lifetime.signal },
			)
			form.addEventListener(
				'reset',
				() => {
					this.#refuse(field, false)
					writeState(line, `Reset to ${this.#amount(field.defaultValue)}.`, 'secondary')
				},
				{ signal: this.#lifetime.signal },
			)
			fill.addEventListener(
				'click',
				() => {
					field.value = field.max
					this.#refuse(field, false)
					writeState(line, `Filled to ${this.#amount(field.max)}.`, 'secondary')
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#refuse(field: HTMLInputElement, refused: boolean): void {
		field.classList.toggle('is-invalid', refused)
		field.setAttribute('aria-invalid', String(refused))
	}

	#amount(value: string): string {
		return Number(value) === 1 ? '1 pallet' : `${Number(value)} pallets`
	}

	// A run is the work one press starts; its abort returns the button to rest.
	#start(button: HTMLElement, hold: VeneerHoldInterface): AbortController {
		const run = new AbortController()
		this.#runs.set(button, run)
		run.signal.addEventListener(
			'abort',
			() => {
				this.#runs.delete(button)
				hold.release()
				showPane(button.querySelector('.level'), 0)
			},
			{ once: true },
		)
		return run
	}

	#fill(bar: HTMLElement, hold: VeneerHoldInterface, quarters: number): void {
		for (const [index, name] of Buttons.#quarters.entries()) {
			hold.classes.acquire(bar, name)
			bar.classList.toggle(name, index + 1 === quarters)
		}
	}

	#upload(): void {
		for (const button of this.#find('[data-buttons-upload]')) {
			const bar = button.querySelector<HTMLElement>('.progress-bar')
			const line = this.#line(button)
			if (!bar || !line) continue
			button.addEventListener(
				'click',
				() => {
					const running = this.#runs.get(button)
					if (running) {
						const quarters = Buttons.#quarters.findIndex((name) => bar.classList.contains(name)) + 1
						running.abort()
						writeState(line, `Stopped at ${quarters * 25}%.`, 'warning')
						return
					}
					const hold = new VeneerHold()
					const run = this.#start(button, hold)
					hold.attributes.acquire(button, 'aria-busy')
					button.setAttribute('aria-busy', 'true')
					showPane(button.querySelector('.level'), 1)
					this.#advance(run, hold, bar, line, 0)
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#advance(
		run: AbortController,
		hold: VeneerHoldInterface,
		bar: HTMLElement,
		line: HTMLElement,
		quarters: number,
	): void {
		if (quarters > Buttons.#quarters.length) {
			run.abort()
			writeState(line, 'Manifest uploaded.', 'success')
			return
		}
		this.#fill(bar, hold, quarters)
		writeState(line, `${quarters * 25}% uploaded.`, 'primary')
		delayAnswer(run.signal, () => this.#advance(run, hold, bar, line, quarters + 1))
	}

	#save(): void {
		for (const button of this.#find('[data-buttons-save]')) {
			const line = this.#line(button)
			if (!line) continue
			button.addEventListener(
				'click',
				() => {
					if (this.#runs.has(button)) return
					const hold = new VeneerHold()
					const run = this.#start(button, hold)
					for (const name of ['aria-busy', 'aria-disabled']) {
						hold.attributes.acquire(button, name)
						button.setAttribute(name, 'true')
					}
					showPane(button.querySelector('.level'), 1)
					delayAnswer(run.signal, () => {
						run.abort()
						writeState(line, 'Manifest saved.', 'success')
					})
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	#share(): void {
		for (const button of this.#find('[data-buttons-share]')) {
			const link = button.closest('figure')?.querySelector<HTMLElement>('[data-buttons-link]')
			const line = this.#line(button)
			if (!link || !line) continue
			// The state line reports the copy, so the button keeps its own word.
			const copier = createVeneerCopier(link, {
				duration: 0,
				on: {
					result: ({ detail: { error } }) =>
						writeState(
							line,
							error ? 'The link is not copied.' : 'Link copied.',
							error ? 'danger' : 'success',
						),
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => copier.destroy(), { once: true })
			button.addEventListener(
				'click',
				() => {
					if (!('share' in navigator)) {
						void copier.copy()
						return
					}
					navigator.share({ url: link.textContent.trim() }).then(
						() => this.#answer(line, 'Link shared.', 'success'),
						// The share sheet rejects when the reader dismisses it.
						() => this.#answer(line, 'Nothing shared.', 'secondary'),
					)
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Writes the answer of a promise the platform owns, which can settle after the teardown.
	#answer(line: HTMLElement, text: string, tone: SpecimenTone): void {
		if (!this.destroyed) writeState(line, text, tone)
	}

	#remove(): void {
		for (const button of this.#find('[data-buttons-remove]')) {
			const figure = button.closest('figure')
			const bar = button.querySelector<HTMLElement>('.progress-bar')
			const undo = figure?.querySelector<HTMLElement>('[data-buttons-undo]')
			const record = figure?.querySelector<HTMLElement>('[data-buttons-record]')
			const line = this.#line(button)
			if (!bar || !undo || !record || !line) continue
			const { signal } = this.#lifetime
			button.addEventListener(
				'pointerdown',
				(event) => {
					if (event.button === 0) this.#press(button, bar, undo, record, line)
				},
				{ signal },
			)
			for (const name of ['pointerup', 'pointerleave', 'pointercancel', 'blur'])
				button.addEventListener(name, () => this.#lift(button, line), { signal })
			button.addEventListener(
				'keydown',
				(event) => {
					if (event.key !== 'Enter' && event.key !== ' ') return
					// The hold stands for the click that these keys send.
					event.preventDefault()
					if (!event.repeat) this.#press(button, bar, undo, record, line)
				},
				{ signal },
			)
			button.addEventListener(
				'keyup',
				(event) => {
					if (event.key !== 'Enter' && event.key !== ' ') return
					event.preventDefault()
					this.#lift(button, line)
				},
				{ signal },
			)
			// A long touch opens the context menu, which would cancel the hold.
			button.addEventListener(
				'contextmenu',
				(event) => {
					if (this.#runs.has(button)) event.preventDefault()
				},
				{ signal },
			)
			// Assistive technology sends a click with no pointer and no key, and cannot hold. Undo recovers it.
			button.addEventListener(
				'click',
				(event) => {
					if (event.detail === 0) this.#take(button, undo, record, line)
				},
				{ signal },
			)
			undo.addEventListener(
				'click',
				() => {
					button.setAttribute('aria-disabled', 'false')
					button.focus()
					undo.classList.add('invisible')
					showPane(record, 0)
					writeState(line, `${button.dataset.buttonsRemove} is back.`, 'secondary')
				},
				{ signal },
			)
		}
	}

	#press(
		button: HTMLElement,
		bar: HTMLElement,
		undo: HTMLElement,
		record: HTMLElement,
		line: HTMLElement,
	): void {
		if (this.#runs.has(button) || button.getAttribute('aria-disabled') === 'true') return
		const hold = new VeneerHold()
		const run = this.#start(button, hold)
		this.#fill(bar, hold, 1)
		// Reading the box commits the first width, so the bar grows from it instead of jumping.
		bar.getBoundingClientRect()
		this.#fill(bar, hold, 2)
		delayAnswer(run.signal, () => {
			this.#fill(bar, hold, 4)
			delayAnswer(run.signal, () => {
				run.abort()
				this.#take(button, undo, record, line)
			})
		})
	}

	#lift(button: HTMLElement, line: HTMLElement): void {
		const run = this.#runs.get(button)
		if (!run) return
		run.abort()
		writeState(line, 'Hold until the button fills.', 'secondary')
	}

	// The focus stays on the spent button, so a key that is still down cannot press Undo.
	#take(button: HTMLElement, undo: HTMLElement, record: HTMLElement, line: HTMLElement): void {
		if (button.getAttribute('aria-disabled') === 'true') return
		button.setAttribute('aria-disabled', 'true')
		undo.classList.remove('invisible')
		showPane(record, 1)
		writeState(line, `${button.dataset.buttonsRemove} is deleted.`, 'danger')
	}

	#close(): void {
		for (const button of this.#find('[data-buttons-close]')) {
			const panel = button.closest<HTMLElement>('.card')
			const open = panel?.querySelector<HTMLElement>('[data-buttons-open]')
			const line = this.#line(button)
			if (!panel || !open || !line) continue
			const { signal } = this.#lifetime
			const level = panel.querySelector('.level')
			button.addEventListener('click', () => this.#swap(button, open, level, line), { signal })
			if (button.getAttribute('aria-keyshortcuts') === 'Escape')
				panel.addEventListener(
					'keydown',
					(event) => {
						if (event.key === 'Escape' && event.target !== open)
							this.#swap(button, open, level, line)
					},
					{ signal },
				)
			open.addEventListener(
				'click',
				() => {
					showPane(level, 0)
					button.focus()
					writeState(line, `The ${button.dataset.buttonsClose} is open.`, 'secondary')
				},
				{ signal },
			)
		}
	}

	#swap(button: HTMLElement, open: HTMLElement, level: Element | null, line: HTMLElement): void {
		showPane(level, 1)
		open.focus()
		writeState(line, `The ${button.dataset.buttonsClose} is closed.`, 'secondary')
	}
}
