import type {
	BootstrapPlacementInterface,
	ComponentContext,
	FloatingPlacement,
	BootstrapPopoverContent,
	BootstrapTipInterface,
	BootstrapTipProfileMap,
	BootstrapPopoverOptions,
	VisibilityPhase,
	BootstrapTipProfile,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_TIP_EVENTS,
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_TIP_TEMPLATES,
	BOOTSTRAP_TIP_SLOTS,
	BOOTSTRAP_TIP_CLASSES,
	BOOTSTRAP_TIP_ARROWS,
	BOOTSTRAP_TIP_HOVER_DELAY,
} from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	bindTouch,
	emitEvent,
	renderTip,
	resolveTipOptions,
	resolveTipDelegate,
} from '../helpers.js'
import { isBrowserElement, isRealmElement } from '../validators.js'
import { BootstrapPlacement } from './BootstrapPlacement.js'
import { parseTipInput } from '../parsers.js'

/** Owns shared tip rendering, triggers, delays, placement, and disposal for a Bootstrap tip profile. */
export class BootstrapTip<
	P extends BootstrapTipProfile = BootstrapTipProfile,
> implements BootstrapTipInterface<P> {
	static #sequence = 0
	static #hosts = new WeakMap<HTMLElement, Set<BootstrapTipInterface>>()
	static #dismissals = new WeakSet<Event>()
	#element: HTMLElement
	#context: ComponentContext<BootstrapTipInterface<P>>
	#profile: P
	#options: BootstrapPopoverOptions
	#offset: boolean
	#controller = new AbortController()
	#unbind: () => void
	// Retains Bootstrap's enabled switch; neither the DOM nor the platform records this permission to show.
	#enabled = true
	#panel: HTMLElement | undefined
	// A refused write releases the panel before its description token is replaced.
	#description: string | undefined
	#position: BootstrapPlacementInterface | undefined
	#timer: number | undefined
	#hovered: boolean | undefined
	// A re-entry during the hide fade withholds the close event until the tip shows again or the entry ends.
	#withheld = false
	#active = { click: false, hover: false, focus: false, panel: false }
	#panelListeners: AbortController | undefined
	#touch: AbortController | undefined
	#pending = new Map<AbortController, boolean>()
	#content: BootstrapPopoverContent | undefined
	#rendered: BootstrapPopoverContent | undefined

	/** Resolves a tip profile and binds its trigger and modal listeners.
	 * @param element - Trigger hosting the tip lifetime.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Typed leaves overriding markup.
	 * @param profile - Bootstrap profile supplying defaults, slots, and wire names.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapTipInterface<NoInfer<P>>>,
		options: BootstrapTipProfileMap[NoInfer<P>]['options'],
		profile: P,
	) {
		this.#element = element
		this.#context = context
		this.#profile = profile
		const input = parseTipInput(element)
		this.#offset = input.offset !== undefined || options.position?.offset !== undefined
		this.#options = resolveTipOptions(input, options, profile, element.ownerDocument)
		context.own(this)
		const tips = BootstrapTip.#hosts.get(element) ?? new Set<BootstrapTipInterface>()
		tips.add(this)
		BootstrapTip.#hosts.set(element, tips)
		this.#unbind = bindEventMap(element, BOOTSTRAP_TIP_EVENTS[profile], options.on)
		const signal = this.#controller.signal
		if (this.#options.persistent && !this.#options.selector)
			element.ownerDocument.addEventListener(
				'keydown',
				(event) => {
					if (
						(event.defaultPrevented && !BootstrapTip.#dismissals.has(event)) ||
						event.isComposing ||
						event.key !== 'Escape' ||
						!this.visible
					)
						return
					BootstrapTip.#dismissals.add(event)
					event.preventDefault()
					event.stopPropagation()
					this.hide()
				},
				{ capture: true, signal },
			)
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
			?.addEventListener(BOOTSTRAP_MODAL_EVENTS.hide, () => this.hide(), { signal })
		if (!this.#options.selector) {
			const title = element.getAttribute('title')
			if (title) {
				if (!element.getAttribute('aria-label') && !element.textContent?.trim())
					element.setAttribute('aria-label', title)
				element.setAttribute('data-bs-original-title', title)
				element.removeAttribute('title')
			}
		}
	}

	/** Returns the placement controller, absent before creation and after panel cleanup. The parent owns its lifetime and replaces it when rendering another panel; destruction clears it. */
	get position(): BootstrapPlacementInterface | undefined {
		return this.#position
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
		const showing = [...this.#pending.values()].at(-1)
		return showing !== undefined
			? showing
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
			throw new VeneerError('Use show on visible elements', { code: 'TIP_HIDDEN' })
		const title =
			this.#options.content?.title || this.#element.getAttribute('data-bs-original-title') || ''
		const configured = { title, body: this.#options.content?.body ?? '' }
		if (!this.#enabled || !BOOTSTRAP_TIP_SLOTS[this.#profile].some((slot) => configured[slot.key]))
			return
		const content = this.#content ?? configured
		if (
			emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].show).defaultPrevented ||
			this.destroyed ||
			!this.#element.isConnected
		)
			return
		const previous = this.#description
		this.#disposePanel(false)
		this.#rendered = { ...this.#rendered, ...content }
		try {
			this.#panel = renderTip(this.#element.ownerDocument, {
				...this.#options.content,
				template: this.#options.content?.template ?? BOOTSTRAP_TIP_TEMPLATES[this.#profile],
				content: Object.fromEntries(
					BOOTSTRAP_TIP_SLOTS[this.#profile]
						.filter((slot) => this.#rendered && Object.hasOwn(this.#rendered, slot.key))
						.map((slot) => [slot.selector, this.#rendered?.[slot.key]]),
				),
				...(this.#options.sanitize ? { sanitize: this.#options.sanitize } : {}),
			})
		} finally {
			if (!this.#panel) this.#removeDescription(previous)
		}
		const panel = this.#panel
		if (!panel) return
		if (this.#options.persistent) {
			this.#panelListeners = new AbortController()
			for (const name of ['mouseover', 'mouseout'] as const)
				panel.addEventListener(
					name,
					(event) => {
						const related = event.relatedTarget
						if (isRealmElement(related) && panel.contains(related)) return
						this.#active.panel = event.type === 'mouseover'
						if (this.#active.panel) this.#enter()
						else {
							if (isRealmElement(related) && this.#element.contains(related))
								this.#active.hover = true
							this.#leave()
						}
					},
					{ signal: this.#panelListeners.signal },
				)
		}
		panel.classList.remove(
			CLASS_NAMES.bootstrap.composables.fade,
			CLASS_NAMES.bootstrap.composables.show,
		)
		panel.classList.add(BOOTSTRAP_TIP_CLASSES[this.#profile])
		const id = this.#identify()
		panel.setAttribute('id', id)
		this.#description = id
		if (this.#options.animation) panel.classList.add(CLASS_NAMES.bootstrap.composables.fade)
		const descriptions = new Set(
			this.#element
				.getAttribute('aria-describedby')
				?.split(/\s+/u)
				.filter((token) => token && token !== previous),
		)
		descriptions.add(id)
		this.#element.setAttribute('aria-describedby', [...descriptions].join(' '))
		;(this.#options.container ?? this.#element.ownerDocument.body).append(panel)
		emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].insert)
		if (this.destroyed) return
		const position = this.#options.position
		const rtl = this.#element.ownerDocument.documentElement.dir === 'rtl'
		const side = position?.side ?? 'top'
		const arrow = panel.querySelector<HTMLElement>(BOOTSTRAP_TIP_ARROWS[this.#profile])
		this.#position = new BootstrapPlacement({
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
			bindTouch(this.#element.ownerDocument, this.#touch.signal)
		}
		this.#complete(true, panel)
	}

	/** Removes the show class after the hide veto and releases the panel after completion. */
	hide(): void {
		if (this.destroyed || !this.visible || !this.#panel) return
		if (
			emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].hide).defaultPrevented ||
			this.destroyed
		)
			return
		this.#panel.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#touch?.abort()
		this.#touch = undefined
		if (this.#options.persistent) this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		this.#active = { click: false, focus: false, hover: false, panel: false }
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
	/** Stores the next render's map and repeats the show sequence when the panel is visible.
	 * @param content - Title and optional body slots supplied from this call onward.
	 */
	write(content: BootstrapTipProfileMap[P]['content']): void {
		if (this.destroyed) return
		this.#content = { ...content }
		if (this.visible) {
			this.#disposePanel(false)
			this.show()
		}
	}
	/** Releases timers, placement, listeners, hooks, and registration; the last tip on a host restores a nonempty live data-bs-original-title value to title and retains the saved attribute. */
	destroy(): void {
		if (this.destroyed) return
		this.#controller.abort()
		this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		this.#touch?.abort()
		const tips = BootstrapTip.#hosts.get(this.#element)
		tips?.delete(this)
		if (!tips?.size) {
			BootstrapTip.#hosts.delete(this.#element)
			const title = this.#element.getAttribute('data-bs-original-title')
			if (title) this.#element.setAttribute('title', title)
		}
		this.#disposePanel()
		this.#unbind()
		this.#context.release(this)
	}

	#identify(): string {
		while (true) {
			const id = `${this.#profile}${++BootstrapTip.#sequence}`
			if (!this.#element.ownerDocument.getElementById(id)) return id
		}
	}
	#disposePanel(describe = true): void {
		this.#panelListeners?.abort()
		this.#panelListeners = undefined
		this.#active.panel = false
		for (const controller of this.#pending.keys()) controller.abort()
		this.#pending.clear()
		this.#position?.destroy()
		this.#position = undefined
		this.#withheld = false
		this.#panel?.remove()
		if (describe) this.#removeDescription(this.#description)
		this.#panel = undefined
	}
	#removeDescription(id: string | undefined): void {
		if (!id) return
		if (this.#description === id) this.#description = undefined
		const descriptions = this.#element.getAttribute('aria-describedby')?.split(/\s+/u) ?? []
		if (!descriptions.includes(id)) return
		const retained = descriptions.filter((token) => token && token !== id)
		if (retained.length) this.#element.setAttribute('aria-describedby', retained.join(' '))
		else this.#element.removeAttribute('aria-describedby')
	}
	#complete(showing: boolean, panel: HTMLElement): void {
		const controller = new AbortController()
		this.#pending.set(controller, showing)
		if (this.#options.animation || panel.classList.contains(CLASS_NAMES.bootstrap.composables.fade))
			void awaitTransition(panel, true, controller.signal).then(() => {
				if (!controller.signal.aborted && !this.destroyed) this.#finish(showing, controller)
			})
		else this.#finish(showing, controller)
	}
	#finish(showing: boolean, controller: AbortController): void {
		this.#pending.delete(controller)
		if (showing) {
			emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].open)
			if (!this.visible) return
			if (this.#hovered === false) this.#leave()
			this.#hovered = false
		} else {
			if (Object.values(this.#active).some(Boolean)) {
				this.#withheld = true
				this.#removeDescription(this.#panel?.id)
				return
			}
			if (!this.#hovered) this.#disposePanel()
			this.#removeDescription(this.#panel?.id)
			emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].close)
		}
	}
	#enter(): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		// The completed show resets the hover record, so a hide delay left armed would hide the tip.
		if (this.visible) realm.clearTimeout(this.#timer)
		if (this.visible || this.#hovered) {
			this.#hovered = true
			return
		}
		this.#hovered = true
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
		this.#timer = realm.setTimeout(
			() => {
				if (this.destroyed || this.#hovered) return
				if (this.visible) {
					this.hide()
					return
				}
				if (this.#pending.size > 0) return
				const withheld = this.#withheld
				this.#disposePanel()
				if (withheld) emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].close)
			},
			Math.max(
				this.#options.delay?.hide ?? 0,
				this.#options.persistent ? BOOTSTRAP_TIP_HOVER_DELAY : 0,
			),
		)
	}
	#resolveContext(event: Event): BootstrapTipInterface<P> | undefined {
		const selector = this.#options.selector
		if (selector) {
			const element = isRealmElement(event.target) ? event.target.closest(selector) : undefined
			if (
				!isBrowserElement(element) ||
				element === this.#element ||
				!this.#element.contains(element)
			)
				return
			const existing = this.#context.component(element)
			return existing !== undefined
				? existing
				: new BootstrapTip(
						element,
						this.#context,
						resolveTipDelegate(this.#options, this.#profile, this.#offset),
						this.#profile,
					)
		}
		return this
	}
	#handleTrigger(event: Event): void {
		const context = this.#resolveContext(event)
		if (!isInstance(context, BootstrapTip)) return
		if (event.type === 'click') {
			context.#active.click = !(context.visible && context.#active.click)
			context.toggle()
			return
		}
		const related =
			'relatedTarget' in event && isRealmElement(event.relatedTarget)
				? event.relatedTarget
				: undefined
		if (event.type.startsWith('mouse') && related && context.element.contains(related)) return
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		if (
			context.#options.persistent &&
			event.type === 'mouseout' &&
			related &&
			context.#panel?.contains(related)
		)
			context.#active.panel = true
		context.#active[event.type.startsWith('focus') ? 'focus' : 'hover'] =
			entering || Boolean(related && context.element.contains(related))
		if (entering) context.#enter()
		else context.#leave()
	}
}
