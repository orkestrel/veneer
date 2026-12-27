import type {
	BootstrapPlacementInterface,
	ComponentContext,
	FloatingPlacement,
	BootstrapPopoverContent,
	BootstrapTipInterface,
	BootstrapTipProfileMap,
	BootstrapTipRenderOptions,
	BootstrapPopoverOptions,
	VeneerHoldInterface,
	VisibilityPhase,
	BootstrapTipProfile,
} from '../types.js'
import { isBoolean, isInstance } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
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
	cloneTipTemplate,
	emitEvent,
	findFocusable,
	isDisabled,
	renderTip,
	renderTipSlot,
	resolveTipOptions,
	resolveTipDelegate,
	resolveTipLabel,
	resolveTipPlacement,
	returnFocus,
} from '../helpers.js'
import { isBrowserElement, isRealmElement } from '../validators.js'
import { VeneerHold } from '../VeneerHold.js'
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
	#supplied: boolean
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
	#active = { click: false, hover: false, focus: false, panel: false, within: false }
	#hold: VeneerHoldInterface = new VeneerHold()
	// An explicit template option outranks the trigger's named template, as an option outranks markup.
	#named: boolean
	// The focus a closing popover returns must not open a tip whose trigger opens on focus.
	#returning = false
	#pressed = false
	#resizes: ResizeObserver | undefined
	#sights: IntersectionObserver | undefined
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
		this.#supplied = input.offset !== undefined || options.position?.offset !== undefined
		this.#named = profile === 'popover' && options.content?.template === undefined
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
		if (this.#options.dismiss?.outside && !this.#options.selector) {
			const settings = { capture: true, signal }
			element.ownerDocument.addEventListener(
				'pointerdown',
				(event) => {
					this.#pressed = this.#covers(event.target)
				},
				settings,
			)
			element.ownerDocument.addEventListener(
				'click',
				(event) => {
					// A click with no detail comes from the keyboard or a script, so no earlier press began it.
					const pressed = event.detail > 0 && this.#pressed
					this.#pressed = false
					if (!pressed && !this.#covers(event.target)) this.hide()
				},
				settings,
			)
			element.ownerDocument.addEventListener(
				BOOTSTRAP_TIP_EVENTS[profile].insert,
				({ target }) => {
					if (isBrowserElement(target) && !this.#covers(target) && context.admits(target))
						this.hide()
				},
				settings,
			)
		}
		const trigger = this.#options.trigger
		if (trigger?.click)
			element.addEventListener('click', (event) => this.#receive(event), {
				signal,
				capture: Boolean(this.#options.selector),
			})
		for (const [enabled, names] of [
			[trigger?.hover, ['mouseover', 'mouseout']],
			[trigger?.focus, ['focusin', 'focusout']],
		] as const)
			if (enabled)
				for (const name of names)
					element.addEventListener(name, (event) => this.#receive(event), {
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
			this.#name()
			if (this.#dialog) {
				for (const name of ['aria-haspopup', 'aria-expanded', 'aria-controls'])
					this.#hold.attributes.acquire(element, name)
				element.setAttribute('aria-haspopup', 'dialog')
				this.#control()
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

	/** Renders and inserts a tip after the show veto and connected-host check.
	 * @throws Thrown when the trigger has inline `display: none`: VeneerError with code TIP_HIDDEN.
	 * @throws Thrown when no template of the document gives the popover's `data-vn-popover` name an element: VeneerError with code TIP_OPTIONS.
	 */
	show(): void {
		if (this.destroyed) return
		if (this.#element.style.display === 'none')
			throw new VeneerError('Use show on visible elements', { code: 'TIP_HIDDEN' })
		const title =
			this.#options.content?.title || this.#element.getAttribute('data-bs-original-title') || ''
		const configured = { title, body: this.#options.content?.body ?? '' }
		const template = this.#template
		const clone = this.#clone()
		if (template !== undefined && !clone)
			throw new VeneerError(`No template of the document names the popover ${template}`, {
				code: 'TIP_OPTIONS',
				context: { template },
			})
		if (
			!this.#enabled ||
			(!clone && !BOOTSTRAP_TIP_SLOTS[this.#profile].some((slot) => configured[slot.key]))
		)
			return
		const content = this.#content ?? (clone ? {} : configured)
		if (
			emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].show).defaultPrevented ||
			this.destroyed ||
			!this.#element.isConnected
		)
			return
		const previous = this.#description
		this.#destroyPanel(false)
		this.#rendered = { ...this.#rendered, ...content }
		try {
			this.#panel = this.#render(clone, this.#rendered)
		} finally {
			if (!this.#panel) this.#removeDescription(previous)
		}
		const panel = this.#panel
		if (!panel) return
		this.#listen(panel)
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
		if (this.#dialog) {
			panel.setAttribute('role', 'dialog')
			if (!panel.hasAttribute('tabindex')) panel.tabIndex = -1
			this.#label(panel)
			this.#control(id)
		} else descriptions.add(id)
		if (descriptions.size)
			this.#element.setAttribute('aria-describedby', [...descriptions].join(' '))
		;(this.#options.container ?? this.#element.ownerDocument.body).append(panel)
		emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].insert)
		if (this.destroyed) return
		const position = this.#options.position
		const rtl = this.#element.ownerDocument.documentElement.dir === 'rtl'
		const arrow = panel.querySelector<HTMLElement>(BOOTSTRAP_TIP_ARROWS[this.#profile])
		this.#position = new BootstrapPlacement({
			...position,
			reference: this.#element,
			element: panel,
			...(arrow ? { arrow } : {}),
			placement: resolveTipPlacement(position?.side ?? 'top', rtl),
		})
		panel.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#watch()
		if ('ontouchstart' in this.#element.ownerDocument.documentElement) {
			this.#touch?.abort()
			this.#touch = new AbortController()
			bindTouch(this.#element.ownerDocument, this.#touch.signal)
		}
		if (this.#dialog) {
			const first = findFocusable(panel).find((control) => control.matches('[autofocus]'))
			;(first ?? panel).focus({ preventScroll: true })
			// A page's focus listener can close or replace the panel.
			if (this.destroyed || !this.visible || this.#panel !== panel) return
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
		const panel = this.#panel
		panel.classList.remove(CLASS_NAMES.bootstrap.composables.show)
		this.#touch?.abort()
		this.#touch = undefined
		if (this.#options.returnFocus && panel.contains(this.#element.ownerDocument.activeElement)) {
			this.#returning = true
			returnFocus(
				panel,
				this.#element,
				isBoolean(this.#options.returnFocus) ? {} : this.#options.returnFocus,
			)
			this.#returning = false
			if (this.destroyed || this.#panel !== panel) return
		}
		if (this.#options.persistent) this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		this.#active = { click: false, focus: false, hover: false, panel: false, within: false }
		this.#hovered = undefined
		this.#control()
		this.#complete(false, panel)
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
	/** Fills the written slots of a shown panel in place, and stores the map used by subsequent renders.
	 * @param content - Title and optional body slots supplied from this call onward.
	 */
	write(content: BootstrapTipProfileMap[P]['content']): void {
		if (this.destroyed) return
		const written: BootstrapPopoverContent = { ...content }
		this.#content = written
		const panel = this.#panel
		if (!panel || !this.visible) return
		this.#rendered = { ...this.#rendered, ...written }
		for (const { selector, key } of BOOTSTRAP_TIP_SLOTS[this.#profile]) {
			if (!Object.hasOwn(written, key)) continue
			const value = written[key]
			const slot = panel.querySelector(selector) ?? (value ? this.#restore(panel, selector) : null)
			if (slot) renderTipSlot(slot, value, this.#insertion)
		}
		this.#label(panel)
		this.update()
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
		this.#destroyPanel()
		this.#hold.release()
		// A tip that stays on the host names the trigger in place of this one.
		for (const tip of tips ?? []) if (isInstance(tip, BootstrapTip)) tip.#name()
		this.#unbind()
		this.#context.release(this)
	}

	get #dialog(): boolean {
		return this.#profile === 'popover' && this.#options.role === 'dialog'
	}
	get #insertion(): Pick<BootstrapTipRenderOptions, 'html' | 'sanitize'> {
		return {
			html: this.#options.content?.html ?? false,
			...(this.#options.sanitize ? { sanitize: this.#options.sanitize } : {}),
		}
	}
	get #template(): string | undefined {
		return this.#named
			? (this.#element.getAttribute(ATTRIBUTE_NAMES.veneer.popover.template) ?? undefined)
			: undefined
	}
	#clone(): HTMLElement | undefined {
		const name = this.#template
		return name === undefined ? undefined : cloneTipTemplate(this.#element.ownerDocument, name)
	}
	#render(
		clone: HTMLElement | undefined,
		content: BootstrapPopoverContent,
	): HTMLElement | undefined {
		const slots = BOOTSTRAP_TIP_SLOTS[this.#profile].filter(({ key }) =>
			Object.hasOwn(content, key),
		)
		if (!clone)
			return renderTip(this.#element.ownerDocument, {
				...this.#options.content,
				template: this.#options.content?.template ?? BOOTSTRAP_TIP_TEMPLATES[this.#profile],
				content: Object.fromEntries(slots.map(({ selector, key }) => [selector, content[key]])),
				...(this.#options.sanitize ? { sanitize: this.#options.sanitize } : {}),
			})
		for (const { selector, key } of slots) {
			const slot = clone.querySelector(selector)
			if (slot) renderTipSlot(slot, content[key], this.#insertion)
		}
		clone.classList.add(...(this.#options.content?.class?.split(/\s+/u).filter(Boolean) ?? []))
		if (!clone.hasAttribute('role')) clone.setAttribute('role', 'tooltip')
		return clone
	}
	#restore(panel: HTMLElement, selector: string): Element | null {
		const slot = this.#render(this.#clone(), {})?.querySelector(selector)
		if (!slot) return null
		const selectors: readonly string[] = BOOTSTRAP_TIP_SLOTS[this.#profile].map(
			(entry) => entry.selector,
		)
		const index = selectors.indexOf(selector)
		const next = selectors
			.slice(index + 1)
			.map((entry) => panel.querySelector(entry))
			.find((entry) => entry !== null)
		const previous = [BOOTSTRAP_TIP_ARROWS[this.#profile], ...selectors.slice(0, index)]
			.map((entry) => panel.querySelector(entry))
			.findLast((entry) => entry !== null)
		if (next) next.before(slot)
		else if (previous) previous.after(slot)
		else panel.append(slot)
		return slot
	}
	#listen(panel: HTMLElement): void {
		this.#panelListeners = new AbortController()
		const settings = { signal: this.#panelListeners.signal }
		if (this.#profile === 'popover')
			panel.addEventListener('click', (event) => this.#dismiss(event, panel), settings)
		if (this.#options.persistent)
			for (const name of ['mouseover', 'mouseout'] as const)
				panel.addEventListener(
					name,
					(event) => {
						const related = event.relatedTarget
						if (isRealmElement(related) && panel.contains(related)) return
						this.#active.panel = event.type === 'mouseover'
						if (this.#active.panel) this.#enter()
						else {
							if (
								this.#options.trigger?.hover &&
								isRealmElement(related) &&
								this.#element.contains(related)
							)
								this.#active.hover = true
							this.#leave()
						}
					},
					settings,
				)
		if (this.#options.persistent || this.#dialog)
			for (const name of ['focusin', 'focusout'] as const)
				panel.addEventListener(
					name,
					(event) => {
						const related = event.relatedTarget
						if (this.#returning || (isRealmElement(related) && panel.contains(related))) return
						this.#active.within = event.type === 'focusin'
						if (this.#active.within) this.#enter()
						// A dialog that a call opened has no trigger to hold it, so the focus leaving it closes nothing.
						else if (
							this.#options.persistent ||
							this.#options.trigger?.hover ||
							this.#options.trigger?.focus
						)
							this.#leave()
					},
					settings,
				)
	}
	#dismiss(event: Event, panel: HTMLElement): void {
		const control = isRealmElement(event.target)
			? event.target.closest('[data-bs-dismiss="popover"]')
			: undefined
		if (!control) return
		const nearest = control.closest(`.${CLASS_NAMES.bootstrap.components.popover.base}`)
		if (nearest && nearest !== panel) return
		if (control.matches('a, area')) event.preventDefault()
		if (!isDisabled(control, true)) this.hide()
	}
	#covers(target: EventTarget | null): boolean {
		if (!isRealmElement(target)) return false
		if (this.#element.contains(target) || this.#panel?.contains(target)) return true
		// A tip whose trigger stands in this panel belongs to it, wherever its own panel is appended.
		const nested = target.closest(
			Object.values(BOOTSTRAP_TIP_CLASSES)
				.map((name) => `.${name}`)
				.join(', '),
		)
		if (!nested?.id) return false
		const id = CSS.escape(nested.id)
		return this.#covers(
			nested.ownerDocument.querySelector(`[aria-describedby~="${id}"], [aria-controls~="${id}"]`),
		)
	}
	#name(): void {
		if (this.#options.selector || this.#options.content?.html) return
		const label = resolveTipLabel(this.#element)
		if (!label) return
		this.#hold.attributes.acquire(this.#element, 'aria-label')
		this.#element.setAttribute('aria-label', label)
	}
	#label(panel: HTMLElement): void {
		const header = panel.querySelector(`.${CLASS_NAMES.bootstrap.components.popover.header}`)
		if (!this.#dialog || !header || panel.hasAttribute('aria-label')) return
		if (!header.id) header.id = `${panel.id}-header`
		if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', header.id)
	}
	#control(id?: string): void {
		if (!this.#dialog) return
		this.#element.setAttribute('aria-expanded', String(id !== undefined))
		if (id === undefined) this.#element.removeAttribute('aria-controls')
		else this.#element.setAttribute('aria-controls', id)
	}
	#watch(): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		this.#resizes = new realm.ResizeObserver(() => this.#check())
		this.#resizes.observe(this.#element)
		// An inline trigger has no size to observe. The margins reach past every scroll, so a trigger out
		// of view still intersects, and losing its box is the change the observer reports.
		this.#sights = new realm.IntersectionObserver(() => this.#check(), {
			root: this.#element.ownerDocument,
			rootMargin: '1000000px',
			scrollMargin: '1000000px',
		})
		this.#sights.observe(this.#element)
	}
	#check(): void {
		if (!this.#element.checkVisibility()) this.hide()
	}

	#identify(): string {
		while (true) {
			const id = `${this.#profile}${++BootstrapTip.#sequence}`
			if (!this.#element.ownerDocument.getElementById(id)) return id
		}
	}
	#destroyPanel(describe = true): void {
		this.#panelListeners?.abort()
		this.#panelListeners = undefined
		this.#active.panel = false
		this.#active.within = false
		this.#resizes?.disconnect()
		this.#sights?.disconnect()
		this.#control()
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
			if (!this.#hovered) this.#destroyPanel()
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
				this.#destroyPanel()
				if (withheld) emitEvent(this.#element, BOOTSTRAP_TIP_EVENTS[this.#profile].close)
			},
			Math.max(
				this.#options.delay?.hide ?? 0,
				this.#options.persistent ? BOOTSTRAP_TIP_HOVER_DELAY : 0,
			),
		)
	}
	#resolveTip(event: Event): BootstrapTipInterface<P> | undefined {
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
						resolveTipDelegate(this.#options, this.#profile, this.#supplied),
						this.#profile,
					)
		}
		return this
	}
	#receive(event: Event): void {
		const tip = this.#resolveTip(event)
		if (!isInstance(tip, BootstrapTip)) return
		if (event.type === 'click') {
			tip.#active.click = !(tip.visible && tip.#active.click)
			tip.toggle()
			return
		}
		const related =
			'relatedTarget' in event && isRealmElement(event.relatedTarget)
				? event.relatedTarget
				: undefined
		if (event.type.startsWith('mouse') && related && tip.element.contains(related)) return
		const entering = event.type === 'mouseover' || event.type === 'focusin'
		if (event.type === 'focusin' && tip.#returning) return
		if (related && tip.#panel?.contains(related)) {
			if (event.type === 'mouseout' && tip.#options.persistent) tip.#active.panel = true
			if (event.type === 'focusout' && (tip.#options.persistent || tip.#dialog))
				tip.#active.within = true
		}
		tip.#active[event.type.startsWith('focus') ? 'focus' : 'hover'] =
			entering || Boolean(related && tip.element.contains(related))
		if (entering) tip.#enter()
		else tip.#leave()
	}
}
