import type {
	BootstrapPopoverInterface,
	VeneerComponentInterface,
	VeneerFormInterface,
} from '@src/browser'
import type { SpecimenTone } from '../types.js'

import {
	BOOTSTRAP_POPOVER_EVENTS,
	createBootstrapPopover,
	createVeneerForm,
	showPane,
	writeStatus,
} from '@src/browser'
import { delayAnswer, findExample } from '../helpers.js'

/** Runs the popover specimens from their own controls: the confirmation, the form, the late quote, and the tour. Nothing opens on load. */
export class Popovers implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	// The popovers a specimen drives by script; the shared scope owns every other one.
	readonly #popovers = new Map<HTMLElement, BootstrapPopoverInterface>()
	// Holds the steps that return each specimen to its authored state.
	readonly #resets: Array<() => void> = []
	// The quote in progress, which closing its popover stops.
	#work: AbortController | undefined
	// The form bound inside the open rename popover.
	#form: VeneerFormInterface | undefined
	// The name the last save gave the berth.
	#name: string | undefined

	/** Binds every popover specimen inside the host.
	 * @param element - The element that holds the triggers, their templates, and their state lines.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#lines()
		this.#delete()
		this.#rename()
		this.#quote()
		this.#tour()
	}

	/** Returns the element that holds the popover specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their popovers. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Closes and releases every popover the specimens drive, drops the quote in progress, and returns each specimen to its authored state. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#form?.destroy()
		this.#form = undefined
		for (const popover of this.#popovers.values()) popover.dispose()
		for (const reset of this.#resets) reset()
		this.#popovers.clear()
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#trigger(name: string): HTMLElement | null {
		return this.#element.querySelector<HTMLElement>(`[data-popovers-trigger="${name}"]`)
	}

	// Returns the live popover of a trigger, which the shared scope creates before this class runs.
	#popover(trigger: HTMLElement): BootstrapPopoverInterface {
		const popover = createBootstrapPopover(trigger)
		this.#popovers.set(trigger, popover)
		return popover
	}

	// Writes the state line of the specimen that holds the element.
	#say(within: Element, text: string, tone: SpecimenTone = 'secondary'): void {
		const line = findExample(within).querySelector<HTMLElement>('[data-popovers-line]')
		if (line) writeStatus(line, text, tone)
	}

	#lines(): void {
		for (const line of this.#element.querySelectorAll<HTMLElement>('[data-popovers-line]')) {
			const text = line.children[1]?.textContent ?? ''
			this.#resets.push(() => writeStatus(line, text, 'secondary'))
		}
	}

	// The popover's own Delete is the second press. A deleted draft leaves its trigger as Restore, whose
	// popover is disabled, so that the next press brings the draft back and asks nothing.
	#delete(): void {
		const trigger = this.#trigger('delete')
		if (!trigger) return
		this.#listen(this.#element, 'click', (event) => {
			if (!(event.target instanceof Element) || !event.target.closest('[data-popovers-delete]'))
				return
			this.#popover(trigger).disable()
			trigger.setAttribute('aria-haspopup', 'false')
			showPane(trigger.querySelector('.level'), 1)
			this.#say(trigger, 'INV-2048 is deleted.')
		})
		this.#listen(trigger, BOOTSTRAP_POPOVER_EVENTS.hidden, () => {
			if (this.#popover(trigger).isEnabled()) this.#say(trigger, 'INV-2048 is kept as a draft.')
		})
		this.#listen(trigger, 'click', () => {
			const popover = this.#popovers.get(trigger)
			if (!popover || popover.isEnabled()) return
			popover.enable()
			trigger.setAttribute('aria-haspopup', 'dialog')
			showPane(trigger.querySelector('.level'), 0)
			this.#say(trigger, 'INV-2048 is a draft.')
		})
		this.#resets.push(() => showPane(trigger.querySelector('.level'), 0))
	}

	#rename(): void {
		const trigger = this.#trigger('rename')
		if (!trigger) return
		this.#listen(trigger, BOOTSTRAP_POPOVER_EVENTS.inserted, () => {
			const popover = this.#popover(trigger)
			const form = popover.tip?.querySelector<HTMLFormElement>('form[data-popovers-form]')
			const field = form?.querySelector('input')
			if (!form || !field) return
			if (this.#name !== undefined) field.value = this.#name
			this.#form?.destroy()
			const adapter = createVeneerForm(form, {
				guarded: false,
				on: {
					render: () => popover.update(),
					submit: ({ detail: { submission } }) => {
						const name = String(submission.values.name ?? '').trim()
						adapter.document.accept(submission)
						this.#name = name
						popover.hide()
						this.#say(trigger, `The berth is named ${name}.`, 'success')
					},
				},
			})
			this.#form = adapter
		})
		this.#listen(trigger, BOOTSTRAP_POPOVER_EVENTS.hidden, () => {
			this.#form?.destroy()
			this.#form = undefined
		})
	}

	// The panel opens on its template, which says that the work runs, and the answer fills it in place.
	#quote(): void {
		const trigger = this.#trigger('quote')
		const name = trigger?.getAttribute('data-vn-popover')
		const authored = this.#element
			.querySelector<HTMLTemplateElement>(`template[data-vn-popover="${name}"]`)
			?.content.querySelector('.popover-body')?.innerHTML
		if (!trigger || authored === undefined) return
		this.#listen(trigger, BOOTSTRAP_POPOVER_EVENTS.inserted, () => {
			this.#work = new AbortController()
			delayAnswer(AbortSignal.any([this.#lifetime.signal, this.#work.signal]), () =>
				this.#popover(trigger).setContent({
					'.popover-body': trigger.dataset.popoversAnswer ?? '',
				}),
			)
		})
		this.#listen(trigger, BOOTSTRAP_POPOVER_EVENTS.hide, () => this.#work?.abort())
		this.#listen(trigger, BOOTSTRAP_POPOVER_EVENTS.hidden, () =>
			this.#popover(trigger).setContent({ '.popover-body': authored }),
		)
	}

	// Each step lives from its opening to its close, so a control outside the tour opens no dialog.
	#tour(): void {
		const steps = [...this.#element.querySelectorAll<HTMLElement>('[data-popovers-step]')]
		const start = this.#element.querySelector('[data-popovers-tour]')
		const [first] = steps
		if (!start || !first) return
		this.#listen(start, 'click', () => this.#popover(first).show())
		for (const [index, step] of steps.entries()) {
			this.#listen(step, 'click', () => this.#say(step, step.dataset.popoversSay ?? ''))
			this.#listen(step, BOOTSTRAP_POPOVER_EVENTS.inserted, () => {
				const next = steps[index + 1]
				const button = this.#popover(step).tip?.querySelector('[data-popovers-next]')
				if (next && button) this.#listen(button, 'click', () => this.#popover(next).show())
			})
			this.#listen(step, BOOTSTRAP_POPOVER_EVENTS.hidden, () => {
				this.#popovers.get(step)?.dispose()
				this.#popovers.delete(step)
			})
		}
	}
}
