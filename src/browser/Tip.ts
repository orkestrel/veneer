import type {
	ComponentContext,
	FloatingPlacement,
	PopoverContent,
	TipInterface,
	TipProfileMap,
	PopoverOptions,
	VisibilityPhase,
	TipProfile,
} from './types.js'
import { CLASS_NAMES } from '../core/constants.js'
import { VeneerError } from '@src/core'
import { TIP_EVENTS, MODAL_EVENTS, TIP_TEMPLATES } from './constants.js'
import {
	awaitTransition,
	bindEventMap,
	emitEvent,
	renderTip,
	resolveTipOptions,
} from './helpers.js'
import { isBrowserElement } from './validators.js'
import { Placement } from './Placement.js'
import { parseTipInput } from './parsers.js'

/** Owns shared tip rendering, triggers, delays, placement, and disposal for a Bootstrap tip profile. */
export class Tip<P extends TipProfile = TipProfile> implements TipInterface<P> {
	static #sequence = 0
	#element: HTMLElement
	#context: ComponentContext<Tip<P>>
	#profile: P
	#options: PopoverOptions
	#controller = new AbortController()
	#unbind: () => void
	#enabled = true
	#panel: HTMLElement | undefined
	#position: Placement | undefined
	#timer: number | undefined
	#hovered: boolean | undefined
	#active = { click: false, hover: false, focus: false }
	#touch: AbortController | undefined
	#pending: { readonly showing: boolean; readonly controller: AbortController } | undefined
	#content: PopoverContent | undefined

	/** Resolves a tip profile and binds its trigger and modal listeners.
	 * @param element - Trigger hosting the tip lifetime.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Typed leaves overriding markup.
	 * @param profile - Bootstrap profile supplying defaults, slots, and wire names.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<Tip<NoInfer<P>>>,
		options: TipProfileMap[NoInfer<P>]['options'],
		profile: P,
	) {
		this.#element = element
		this.#context = context
		this.#profile = profile
		this.#options = resolveTipOptions(
			parseTipInput(element),
			options,
			profile,
			element.ownerDocument,
		)
		this.#unbind = bindEventMap(element, TIP_EVENTS[profile], options.on)
		const signal = this.#controller.signal
		const trigger = this.#options.trigger
		if (trigger?.click)
			element.addEventListener('click', (event) => this.#handleTrigger(event), {
				signal,
				capture: Boolean(this.#options.selector),
			})
		for (const [enabled, names] of [
			[trigger?.hover, ['mouseover', 'mouseout']],
			[trigger?.focus, ['focusin', 'focusout']],
		] as const)
			if (enabled)
				for (const name of names)
					element.addEventListener(name, (event) => this.#handleTrigger(event), {
						signal,
						capture: Boolean(this.#options.selector),
					})
		element
			.closest(`.${CLASS_NAMES.bootstrap.components.modal.base}`)
			?.addEventListener(MODAL_EVENTS.hide, () => this.hide(), { signal })
		if (!this.#options.selector) {
			const title = element.getAttribute('title')
			if (title) {
				if (!element.getAttribute('aria-label') && !element.textContent?.trim())
					element.setAttribute('aria-label', title)
				element.setAttribute('data-bs-original-title', title)
				element.removeAttribute('title')
			}
		}
		context.own(this)
	}

	/** Returns the Bootstrap profile supplying this tip's content and behavior. */
	get profile(): P {
		return this.#profile
	}
	/** Returns the trigger host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether the lifetime has been released. */
	get destroyed(): boolean {
		return this.#controller.signal.aborted
	}
	/** Reads the generated tip's show class. */
	get visible(): boolean {
		return this.#panel?.classList.contains(CLASS_NAMES.bootstrap.composables.show) ?? false
	}
	/** Reads the pending completion or the generated tip's visibility. */
	get phase(): VisibilityPhase {
		return this.#pending
			? this.#pending.showing
				? 'showing'
				: 'hiding'
			: this.visible
				? 'shown'
				: 'hidden'
	}
	/** Reports whether showing is enabled. */
	get enabled(): boolean {
		return this.#enabled
	}
	/** Returns the generated panel while it exists. */
	get panel(): HTMLElement | undefined {
		return this.#panel
	}
	/** Reads the panel's resolved physical placement. */
	get placement(): FloatingPlacement | undefined {
		return this.#position?.placement
	}

	/** Renders and inserts a tip after the show veto and connected-host check. */
	show(): void {
		if (this.destroyed) return
		if (this.#element.style.display === 'none')
			throw new VeneerError('TIP_HIDDEN', 'Use show on visible elements')
		const title =
			this.#options.content?.title || this.#element.getAttribute('data-bs-original-title') || ''
		if (!this.#enabled || !(title || (this.#profile === 'popover' && this.#options.content?.body)))
			return
		if (
			emitEvent(this.#element, TIP_EVENTS[this.#profile].show).defaultPrevented ||
			this.destroyed ||
			!this.#element.isConnected
		)
			return
		this.#disposePanel()
		const classes = CLASS_NAMES.bootstrap.components
		const content = this.#content ?? { title, body: this.#options.content?.body }
		const panel = renderTip(this.#element.ownerDocument, {
			...this.#options.content,
			template: this.#options.content?.template ?? TIP_TEMPLATES[this.#profile],
			content:
				this.#profile === 'tooltip'
					? { [`.${classes.tooltip.inner}`]: content.title }
					: {
							[`.${classes.popover.header}`]: content.title,
							[`.${classes.popover.body}`]: content.body,
						},
			...(this.#options.sanitize ? { sanitize: this.#options.sanitize } : {}),
		})
		if (!panel) return
		this.#panel = panel
		panel.classList.remove(
			CLASS_NAMES.bootstrap.composables.fade,
			CLASS_NAMES.bootstrap.composables.show,
		)
		panel.classList.add(
			this.#profile === 'tooltip' ? classes.bs.tooltip.auto : classes.bs.popover.auto,
		)
		let id: string
		do {
			id = `${this.#profile}${++Tip.#sequence}`
		} while (this.#element.ownerDocument.getElementById(id))
		panel.setAttribute('id', id)
		if (this.#options.animation) panel.classList.add(CLASS_NAMES.bootstrap.composables.fade)
		this.#element.setAttribute('aria-describedby', id)
		;(this.#options.container ?? this.#element.ownerDocument.body).append(panel)
		emitEvent(this.#element, TIP_EVENTS[this.#profile].insert)
		if (this.destroyed) return
		const position = this.#options.position
		const rtl = this.#element.ownerDocument.documentElement.dir === 'rtl'
		const side = position?.side ?? 'top'
		const arrow = panel.querySelector<HTMLElement>(
			`.${this.#profile === 'tooltip' ? classes.tooltip.arrow : classes.popover.arrow}`,
		)
		this.#position = new Placement({
			...position,
			reference: this.#element,
			element: panel,
			...(arrow ? { arrow } : {}),
			placement: rtl && side === 'left' ? 'right' : rtl && side === 'right' ? 'left' : side,
		})
		panel.classList.add(CLASS_NAMES.bootstrap.composables.show)
		if ('ontouchstart' in this.#element.ownerDocument.documentElement) {
			this.#touch?.abort()
			this.#touch = new AbortController()
			for (const child of this.#element.ownerDocument.body.children)
				child.addEventListener('mouseover', () => {}, { signal: this.#touch.signal })
		}
		this.#complete(true, panel)
	}

	/** Removes the show class after the hide veto and releases the panel after completion. */
	hide(): void {
		if (this.destroyed || !this.visible || !this.#panel) return
		if (emitEvent(this.#element, TIP_EVENTS[this.#profile].hide).defaultPrevented || this.destroyed)
			return
		this.#panel.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#touch?.abort()
		this.#touch = undefined
		this.#active = { click: false, focus: false, hover: false }
		this.#hovered = undefined
		this.#complete(false, this.#panel)
	}
	/** Applies the configured trigger delay when toggling an enabled tip. */
	toggle(): void {
		if (this.destroyed || !this.#enabled) return
		if (this.visible) this.#leave()
		else this.#enter()
	}
	/** Enables showing for this live tip. */
	enable(): void {
		if (!this.destroyed) this.#enabled = true
	}
	/** Disables showing without dismissing an open tip. */
	disable(): void {
		if (!this.destroyed) this.#enabled = false
	}
	/** Requests placement correction while a panel exists. */
	update(): void {
		if (!this.destroyed && this.#panel) this.#position?.update()
	}
	/** Replaces supplied slots and repeats the show sequence when the panel is visible.
	 * @param content - Title and optional body slots supplied from this call onward.
	 */
	write(content: TipProfileMap[P]['content']): void {
		if (this.destroyed) return
		this.#content = {
			...(this.#content ?? {
				title:
					this.#options.content?.title ||
					this.#element.getAttribute('data-bs-original-title') ||
					'',
				body: this.#options.content?.body ?? '',
			}),
			...content,
		}
		if (this.visible) {
			this.#disposePanel()
			this.show()
		}
	}
	/** Restores the original title and releases timers, placement, listeners, hooks, and registration. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		this.#touch?.abort()
		const title = this.#element.getAttribute('data-bs-original-title')
		if (title) this.#element.setAttribute('title', title)
		this.#disposePanel()
		this.#unbind()
		this.#context.release(this)
	}

	#disposePanel(): void {
		this.#pending?.controller.abort()
		this.#pending = undefined
		this.#position?.destroy()
		this.#position = undefined
		this.#panel?.remove()
		this.#panel = undefined
	}
	#complete(showing: boolean, panel: HTMLElement): void {
		this.#pending?.controller.abort()
		const pending = { showing, controller: new AbortController() }
		this.#pending = pending
		if (this.#options.animation || panel.classList.contains(CLASS_NAMES.bootstrap.composables.fade))
			void awaitTransition(panel, true, pending.controller.signal).then(() => {
				if (!pending.controller.signal.aborted && !this.destroyed) this.#finish(showing)
			})
		else this.#finish(showing)
	}
	#finish(showing: boolean): void {
		this.#pending = undefined
		if (showing) {
			emitEvent(this.#element, TIP_EVENTS[this.#profile].open)
			if (this.#hovered === false) this.#leave()
			this.#hovered = false
		} else {
			if (Object.values(this.#active).some(Boolean)) return
			if (!this.#hovered) this.#disposePanel()
			this.#element.removeAttribute('aria-describedby')
			emitEvent(this.#element, TIP_EVENTS[this.#profile].close)
		}
	}
	#enter(): void {
		if (this.visible || this.#hovered) {
			this.#hovered = true
			return
		}
		this.#hovered = true
		const realm = this.#element.ownerDocument.defaultView ?? window
		realm.clearTimeout(this.#timer)
		this.#timer = realm.setTimeout(() => {
			if (!this.destroyed && this.#hovered) this.show()
		}, this.#options.delay?.show ?? 0)
	}
	#leave(): void {
		if (Object.values(this.#active).some(Boolean)) return
		this.#hovered = false
		const realm = this.#element.ownerDocument.defaultView ?? window
		realm.clearTimeout(this.#timer)
		this.#timer = realm.setTimeout(() => {
			if (!this.destroyed && !this.#hovered) this.hide()
		}, this.#options.delay?.hide ?? 0)
	}
	#resolveContext(event: Event): Tip<P> | undefined {
		const selector = this.#options.selector
		if (selector) {
			const element = isBrowserElement(event.target) ? event.target.closest(selector) : undefined
			if (
				!isBrowserElement(element) ||
				element === this.#element ||
				!this.#element.contains(element)
			)
				return
			const existing = this.#context.component(element)
			const { selector: _selector, ...options } = this.#options
			return existing !== undefined
				? existing
				: new Tip(
						element,
						this.#context,
						{ ...options, trigger: { click: false, focus: false, hover: false } },
						this.#profile,
					)
		}
		return this
	}
	#handleTrigger(event: Event): void {
		const context = this.#resolveContext(event)
		if (!context) return
		if (event.type === 'click') {
			context.#active.click = !(context.visible && context.#active.click)
			context.toggle()
			return
		}
		const related =
			'relatedTarget' in event && isBrowserElement(event.relatedTarget)
				? event.relatedTarget
				: undefined
		if (event.type.startsWith('mouse') && related && context.element.contains(related)) return
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		context.#active[event.type.startsWith('focus') ? 'focus' : 'hover'] =
			entering || Boolean(related && context.element.contains(related))
		if (entering) context.#enter()
		else context.#leave()
	}
}
