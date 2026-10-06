import type {
	CollapseInterface,
	CollapseOptions,
	ComponentContext,
	VisibilityPhase,
} from './types.js'
import { parseInput } from './parsers.js'
import { CLASS_NAMES } from '../core/constants.js'
import { COLLAPSE_EVENTS } from './constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitEvent,
	reflow,
	resolveCollapseOptions,
	resolveTargets,
} from './helpers.js'
import { isBrowserElement } from './validators.js'
import { Hold } from './Hold.js'

/** Owns a measured disclosure and its accordion interactions within an engine scope. */
export class Collapse implements CollapseInterface {
	#element: HTMLElement
	#context: ComponentContext<Collapse>
	#options: CollapseOptions
	#triggers: readonly HTMLElement[]
	#controller = new AbortController()
	#unbind: () => void
	#hold = new Hold()
	#transition = new Hold()

	/** Initializes trigger attributes and optionally toggles the panel.
	 * @param element - Panel driven by this lifetime.
	 * @param options - Resolved markup and typed options.
	 * @param context - Context for lookup and ownership of this kind.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<Collapse>,
		options: CollapseOptions = {},
	) {
		this.#element = element
		this.#context = context
		options = resolveCollapseOptions(parseInput(element), options, element.ownerDocument)
		this.#options = options
		context.own(this)
		this.#unbind = bindEventMap(element, COLLAPSE_EVENTS, options.on)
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
			.filter(isBrowserElement)
			.filter((trigger) => resolveTargets(trigger).includes(element))
		for (const trigger of [...this.#triggers, ...this.#children('[data-bs-toggle="collapse"]')]) {
			this.#hold.classes.acquire(trigger, CLASS_NAMES.bootstrap.composables.collapsed)
			this.#hold.attributes.acquire(trigger, 'aria-expanded')
		}
		if (options.parent) {
			for (const trigger of this.#children('[data-bs-toggle="collapse"]')) {
				const target = resolveTargets(trigger)[0]
				if (target)
					this.#writeTriggers(
						[trigger],
						target.classList.contains(CLASS_NAMES.bootstrap.composables.show),
					)
			}
		} else this.#writeTriggers(this.#triggers, this.visible)
		if (options.toggle) this.toggle()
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
		if (
			this.destroyed ||
			this.#element.classList.contains(CLASS_NAMES.bootstrap.composables.collapsing) ||
			this.visible
		)
			return
		const siblings = this.#children(
			`.${CLASS_NAMES.bootstrap.components.collapse.base}.${CLASS_NAMES.bootstrap.composables.show}, .${CLASS_NAMES.bootstrap.components.collapse.base}.${CLASS_NAMES.bootstrap.composables.collapsing}`,
		)
			.filter((element) => element !== this.#element)
			.map((element) => {
				const existing = this.#context.component(element)
				return existing !== undefined
					? existing
					: new Collapse(element, this.#context, {
							toggle: false,
							intrinsic: this.#options.intrinsic ?? false,
						})
			})
		if (siblings[0]?.element.classList.contains(CLASS_NAMES.bootstrap.composables.collapsing))
			return
		if (emitEvent(this.#element, COLLAPSE_EVENTS.show).defaultPrevented || this.destroyed) return
		for (const sibling of siblings) sibling.hide()
		if (this.destroyed) return
		const dimension = this.#dimension()
		const intrinsic = dimension === 'height' && this.#options.intrinsic
		this.#element.classList.remove(CLASS_NAMES.bootstrap.components.collapse.base)
		this.#element.classList.add(CLASS_NAMES.bootstrap.composables.collapsing)
		if (intrinsic) {
			this.#transition.styles.acquire(this.#element, 'interpolate-size')
			this.#element.style.setProperty('interpolate-size', 'allow-keywords')
		}
		this.#element.style[dimension] = '0px'
		this.#writeTriggers(this.#triggers, true)
		if (intrinsic) {
			reflow(this.#element)
			this.#element.style[dimension] = 'auto'
		} else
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
		if (emitEvent(this.#element, COLLAPSE_EVENTS.hide).defaultPrevented || this.destroyed) return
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
		this.#transition.release()
		this.#hold.release()
		this.#context.release(this)
	}

	#dimension(): 'width' | 'height' {
		return this.#element.classList.contains(CLASS_NAMES.bootstrap.components.collapse.horizontal)
			? 'width'
			: 'height'
	}
	#children(selector: string): readonly HTMLElement[] {
		const parent = this.#options.parent
		if (!parent) return []
		const nested = Array.from(
			parent.querySelectorAll(
				`:scope .${CLASS_NAMES.bootstrap.components.collapse.base} .${CLASS_NAMES.bootstrap.components.collapse.base}`,
			),
		)
		return Array.from(parent.querySelectorAll(selector))
			.filter(isBrowserElement)
			.filter((element) => !nested.includes(element))
	}
	#writeTriggers(triggers: readonly HTMLElement[], expanded: boolean): void {
		for (const trigger of triggers) {
			this.#hold.classes.acquire(trigger, CLASS_NAMES.bootstrap.composables.collapsed)
			this.#hold.attributes.acquire(trigger, 'aria-expanded')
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
		this.#transition.release()
		emitEvent(this.#element, COLLAPSE_EVENTS.open)
	}
	async #completeHide(): Promise<void> {
		await awaitTransition(this.#element, true, this.#controller.signal)
		if (this.destroyed) return
		this.#element.classList.remove(CLASS_NAMES.bootstrap.composables.collapsing)
		this.#element.classList.add(CLASS_NAMES.bootstrap.components.collapse.base)
		emitEvent(this.#element, COLLAPSE_EVENTS.close)
	}
}
