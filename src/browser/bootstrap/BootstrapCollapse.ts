import type {
	VeneerHoldInterface,
	BootstrapCollapseInterface,
	BootstrapCollapseOptions,
	ComponentContext,
	VisibilityPhase,
} from '../types.js'
import { parseInput } from '../parsers.js'
import { CLASS_NAMES } from '@src/core'
import { BOOTSTRAP_COLLAPSE_EVENTS } from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitEvent,
	reflow,
	resolveCollapseOptions,
	resolveTargets,
} from '../helpers.js'
import { isBrowserElement, isRealmElement } from '../validators.js'
import { VeneerHold } from '../VeneerHold.js'

/** Owns a measured disclosure and its accordion interactions within an engine scope. */
export class BootstrapCollapse implements BootstrapCollapseInterface {
	#element: HTMLElement
	#context: ComponentContext<BootstrapCollapseInterface>
	#options: BootstrapCollapseOptions
	#triggers: readonly Element[]
	#controller = new AbortController()
	#unbind: () => void
	#hold: VeneerHoldInterface = new VeneerHold()

	/** Initializes trigger attributes and optionally toggles the panel.
	 * @param element - Panel driven by this lifetime.
	 * @param options - Typed leaves overriding markup.
	 * @param context - Context for lookup and ownership of this kind.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapCollapseInterface>,
		options: BootstrapCollapseOptions = {},
	) {
		this.#element = element
		this.#context = context
		const resolved = resolveCollapseOptions(parseInput(element), options, element.ownerDocument)
		this.#options = resolved
		context.own(this)
		this.#unbind = bindEventMap(element, BOOTSTRAP_COLLAPSE_EVENTS, resolved.on)
		for (const name of [
			CLASS_NAMES.bootstrap.components.collapse.base,
			CLASS_NAMES.bootstrap.composables.collapsing,
			CLASS_NAMES.bootstrap.composables.show,
		])
			this.#hold.classes.acquire(element, name)
		this.#hold.styles.acquire(element, 'height')
		this.#hold.styles.acquire(element, 'width')
		this.#triggers = Array.from(
			element.ownerDocument.querySelectorAll('[data-bs-toggle="collapse"]'),
		)
			.filter(isRealmElement)
			.filter((trigger) => resolveTargets(trigger).includes(element))
		for (const trigger of [...this.#triggers, ...this.#children('[data-bs-toggle="collapse"]')]) {
			if (isBrowserElement(trigger)) {
				this.#hold.classes.acquire(trigger, CLASS_NAMES.bootstrap.composables.collapsed)
				this.#hold.attributes.acquire(trigger, 'aria-expanded')
			}
		}
		if (resolved.parent) {
			for (const trigger of this.#children('[data-bs-toggle="collapse"]')) {
				const target = resolveTargets(trigger)[0]
				if (target)
					this.#writeTriggers(
						[trigger],
						target.classList.contains(CLASS_NAMES.bootstrap.composables.show),
					)
			}
		} else this.#writeTriggers(this.#triggers, this.visible)
		if (resolved.searchable) {
			this.#hold.attributes.acquire(element, 'hidden')
			element.addEventListener('beforematch', (event) => this.#match(event), {
				signal: this.#controller.signal,
			})
			this.#seal()
		}
		if (resolved.toggle) this.toggle()
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Returns the panel host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether teardown has aborted this lifetime. */
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}
	/** Reports the accepted expanded state from the panel's classes and dimension. */
	get visible(): boolean {
		return this.phase === 'shown' || this.phase === 'showing'
	}
	/** Derives the transition phase from Bootstrap's authoritative DOM writes. */
	get phase(): VisibilityPhase {
		if (this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.collapsing))
			return this.#element.style[this.#dimension()] ? 'showing' : 'hiding'
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.show)
			? 'shown'
			: 'hidden'
	}

	/** Expands the panel after its show veto and the accordion sibling checks. */
	show(): void {
		if (!this.#admit()) return
		const dimension = this.#dimension()
		this.#element.classList.remove(CLASS_NAMES.bootstrap.components.collapse.base)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.collapsing)
		this.#element.style[dimension] = '0px'
		this.#seal()
		this.#writeTriggers(this.#triggers, true)
		this.#element.style[dimension] =
			`${dimension === 'width' ? this.#element.scrollWidth : this.#element.scrollHeight}px`
		void this.#completeShow(dimension)
	}

	/** Collapses the panel after its hide veto, preserving Bootstrap's measured write order. */
	hide(): void {
		if (
			this.destroyed ||
			this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.collapsing) ||
			!this.visible
		)
			return
		if (emitEvent(this.#element, BOOTSTRAP_COLLAPSE_EVENTS.hide).defaultPrevented || this.destroyed)
			return
		const dimension = this.#dimension()
		this.#element.style[dimension] = `${this.#element.getBoundingClientRect()[dimension]}px`
		reflow(this.#element)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.collapsing)
		this.#element.classList.remove(
			CLASS_NAMES.bootstrap.components.collapse.base,
			CLASS_NAMES.bootstrap.composables.show,
		)
		for (const trigger of this.#triggers) {
			const target = resolveTargets(trigger)[0]
			if (target && !target.classList.contains(CLASS_NAMES.bootstrap.composables.show))
				this.#writeTriggers([trigger], false)
		}
		this.#element.style[dimension] = ''
		void this.#completeHide()
	}

	/** Selects the opposite settled state and leaves a transition in flight alone. */
	toggle(): void {
		if (this.visible) this.hide()
		else this.show()
	}

	/** Aborts completion, releases hooks and registry ownership, and restores owned writes. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#unbind()
		this.#hold.release()
		this.#context.release(this)
	}

	#admit(): boolean {
		if (
			this.destroyed ||
			this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.collapsing) ||
			this.visible
		)
			return false
		const siblings = this.#children(
			`.${CLASS_NAMES.bootstrap.components.collapse.base}.${CLASS_NAMES.bootstrap.composables.show}, .${CLASS_NAMES.bootstrap.components.collapse.base}.${CLASS_NAMES.bootstrap.composables.collapsing}`,
		)
			.filter(isBrowserElement)
			.filter((element) => element !== this.#element)
			.map((element) => {
				const existing = this.#context.component(element)
				return existing !== undefined
					? existing
					: new BootstrapCollapse(element, this.#context, { toggle: false })
			})
		if (siblings[0]?.element.classList.contains(CLASS_NAMES.bootstrap.composables.collapsing))
			return false
		if (emitEvent(this.#element, BOOTSTRAP_COLLAPSE_EVENTS.show).defaultPrevented || this.destroyed)
			return false
		for (const sibling of siblings) sibling.hide()
		return !this.destroyed
	}
	#match(event: Event): void {
		if (event.target !== this.#element) return
		const admitted = this.#admit()
		if (admitted) {
			this.#element.classList.add(CLASS_NAMES.bootstrap.composables.show)
			this.#writeTriggers(this.#triggers, true)
		}
		// The browser drops the attribute after this event, and a drop before that ends its walk to the outer panels.
		setTimeout(() => {
			this.#seal()
			if (admitted && !this.destroyed) emitEvent(this.#element, BOOTSTRAP_COLLAPSE_EVENTS.open)
		}, 0)
	}
	#seal(): void {
		if (this.destroyed || !this.#options.searchable) return
		if (this.phase === 'hidden') this.#element.setAttribute('hidden', 'until-found')
		else this.#element.removeAttribute('hidden')
	}
	#dimension(): 'width' | 'height' {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.components.collapse.horizontal)
			? 'width'
			: 'height'
	}
	#children(selector: string): readonly Element[] {
		const parent = this.#options.parent
		if (!parent) return []
		const nested = Array.from(
			parent.querySelectorAll(
				`:scope :is(.${CLASS_NAMES.bootstrap.components.collapse.base}, .${CLASS_NAMES.bootstrap.composables.collapsing}) .${CLASS_NAMES.bootstrap.components.collapse.base}`,
			),
		)
		return Array.from(parent.querySelectorAll(selector))
			.filter(isRealmElement)
			.filter((element) => !nested.includes(element))
	}
	#writeTriggers(triggers: readonly Element[], expanded: boolean): void {
		for (const trigger of triggers) {
			if (isBrowserElement(trigger)) {
				this.#hold.classes.acquire(trigger, CLASS_NAMES.bootstrap.composables.collapsed)
				this.#hold.attributes.acquire(trigger, 'aria-expanded')
			}
			trigger.classList.toggle(CLASS_NAMES.bootstrap.composables.collapsed, !expanded)
			trigger.setAttribute('aria-expanded', String(expanded))
		}
	}
	async #completeShow(dimension: 'width' | 'height'): Promise<void> {
		await awaitTransition(this.#element, true, this.#controller.signal)
		if (this.destroyed) return
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.collapsing)
		this.#element.classList.add(
			CLASS_NAMES.bootstrap.components.collapse.base,
			CLASS_NAMES.bootstrap.composables.show,
		)
		this.#element.style[dimension] = ''
		emitEvent(this.#element, BOOTSTRAP_COLLAPSE_EVENTS.open)
	}
	async #completeHide(): Promise<void> {
		await awaitTransition(this.#element, true, this.#controller.signal)
		if (this.destroyed) return
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.collapsing)
		this.#element.classList.add(CLASS_NAMES.bootstrap.components.collapse.base)
		this.#seal()
		emitEvent(this.#element, BOOTSTRAP_COLLAPSE_EVENTS.close)
	}
}
