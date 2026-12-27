import type {
	BootstrapOffsetHandler,
	BootstrapPlacementInterface,
	BootstrapPopoverOptions,
	BootstrapTooltipInterface,
	BootstrapTooltipOptions,
	ComponentContext,
	ComponentKey,
	FloatingPlacement,
	PopperInput,
	VeneerHoldInterface,
	VisibilityPhase,
} from '../types.js'
import { isBoolean, isInstance } from '@orkestrel/contract'
import { ATTRIBUTE_NAMES, CLASS_NAMES, VeneerError } from '@src/core'
import {
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_POPOVER_DEFAULTS,
	BOOTSTRAP_POPOVER_EVENTS,
	BOOTSTRAP_TOOLTIP_DEFAULTS,
	BOOTSTRAP_TOOLTIP_EVENTS,
	BOOTSTRAP_TIP_SLOTS,
	BOOTSTRAP_TIP_CLASSES,
	BOOTSTRAP_TIP_ARROWS,
	BOOTSTRAP_TIP_HIDE_DELAY,
} from '../constants.js'
import {
	awaitTransition,
	bindEventMap,
	bindTouch,
	cloneTipTemplate,
	emitBootstrapEvent,
	collectFocusable,
	generateId,
	matchesDisabledElement,
	renderTip,
	renderTipSlot,
	resolveTipOptions,
	resolveTipDelegate,
	readTipLabel,
	computeTipPlacement,
	returnFocus,
} from '../helpers.js'
import { isFloatingPlacement, isHTMLElement, isRealmElement } from '../validators.js'
import { VeneerHold } from '../VeneerHold.js'
import { VeneerRegistry } from '../VeneerRegistry.js'
import { BootstrapPlacement } from './BootstrapPlacement.js'
import { parsePopper, parseTipInput } from '../parsers.js'

/** Owns a tooltip's rendering, triggers, delays, placement, and disposal, and those a popover shares. */
export class BootstrapTooltip implements BootstrapTooltipInterface {
	static #key: ComponentKey<BootstrapTooltipInterface> = Object.freeze({
		name: 'tooltip',
		is: (value: unknown): value is BootstrapTooltip =>
			isInstance(value, BootstrapTooltip) && value.#name === 'tooltip',
	})
	static #hosts = new WeakMap<HTMLElement, Set<BootstrapTooltipInterface>>()
	static #dismissals = new WeakSet<Event>()
	#element: HTMLElement
	#context: ComponentContext<BootstrapTooltipInterface>
	#name: 'tooltip' | 'popover'
	// A delegating component builds its descendants' tips from its own class.
	#kind: typeof BootstrapTooltip
	#options: ReturnType<typeof resolveTipOptions>
	#triggers: readonly string[]
	// Bootstrap evaluates the class function one time, with the first panel.
	#classes: string | undefined
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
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
	readonly #pending = new Map<AbortController, boolean>()
	#content: Parameters<BootstrapTooltipInterface['setContent']>[0] | undefined
	#rendered: Parameters<BootstrapTooltipInterface['setContent']>[0] | undefined

	/** Resolves the plugin's options and binds the trigger and modal listeners.
	 * @param element - Trigger hosting the tip lifetime.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Explicit options overriding markup.
	 * @param plugin - Plugin supplying defaults, slots, and wire names. Default: `'tooltip'`.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapTooltipInterface>,
		options: BootstrapPopoverOptions = {},
		plugin: 'tooltip' | 'popover' = 'tooltip',
	) {
		this.#element = element
		this.#context = context
		this.#name = plugin
		this.#kind = new.target
		this.#named = plugin === 'popover' && options.template === undefined
		this.#options = resolveTipOptions(
			parseTipInput(element),
			options,
			plugin,
			element.ownerDocument,
		)
		this.#triggers = this.#options.trigger.split(' ')
		context.own(this)
		const tips = BootstrapTooltip.#hosts.get(element) ?? new Set<BootstrapTooltipInterface>()
		tips.add(this)
		BootstrapTooltip.#hosts.set(element, tips)
		this.#unbind = bindEventMap(element, this.#events, options.on)
		const signal = this.#lifetime.signal
		if (this.#options.persistent && !this.#options.selector)
			element.ownerDocument.addEventListener(
				'keydown',
				(event) => {
					if (
						(event.defaultPrevented && !BootstrapTooltip.#dismissals.has(event)) ||
						event.isComposing ||
						event.key !== 'Escape' ||
						!this.isShown()
					)
						return
					BootstrapTooltip.#dismissals.add(event)
					event.preventDefault()
					event.stopPropagation()
					this.hide()
				},
				{ capture: true, signal },
			)
		if (this.#options.autoClose === 'outside' && !this.#options.selector) {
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
				this.#events.inserted,
				({ target }) => {
					if (isHTMLElement(target) && !this.#covers(target) && context.admits(target)) this.hide()
				},
				settings,
			)
		}
		if (this.#triggers.includes('click'))
			element.addEventListener('click', (event) => this.#receive(event), {
				signal,
				capture: Boolean(this.#options.selector),
			})
		for (const [trigger, names] of [
			['hover', ['mouseover', 'mouseout']],
			['focus', ['focusin', 'focusout']],
		] as const)
			if (this.#triggers.includes(trigger))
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
			this.#entitle()
			if (this.#dialog) {
				for (const name of ['aria-haspopup', 'aria-expanded', 'aria-controls'])
					this.#hold.attributes.acquire(element, name)
				element.setAttribute('aria-haspopup', 'dialog')
				this.#control()
			}
		}
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static getInstance(element: string | Element): BootstrapTooltipInterface | null {
		return VeneerRegistry.find(BootstrapTooltip.#key, element) ?? null
	}

	/**
	 * Returns the live component of a host, and creates it when the host has none.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a created component; a live component keeps its own.
	 * @returns The live component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static getOrCreateInstance(
		element: string | Element,
		config: BootstrapTooltipOptions = {},
	): BootstrapTooltipInterface {
		return VeneerRegistry.resolve(
			BootstrapTooltip.#key,
			element,
			config,
			(host, context) => new BootstrapTooltip(host, context, config),
		)
	}

	/** Returns the placement controller, absent before creation and after panel cleanup. The parent owns its lifetime and replaces it when rendering another panel; destruction clears it. */
	get position(): BootstrapPlacementInterface | undefined {
		return this.#position
	}

	/** Returns the hold of the host's attributes this component writes. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}
	/** Returns the trigger host. */
	get element(): HTMLElement {
		return this.#element
	}
	/** Reports whether the lifetime has been released. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}
	/** Reads the generated tip's show class. */
	isShown(): boolean {
		return this.#panel?.classList.contains(CLASS_NAMES.bootstrap.composables.show) ?? false
	}
	/** Reads the pending completion or the generated tip's visibility. */
	get phase(): VisibilityPhase {
		const showing = [...this.#pending.values()].at(-1)
		return showing !== undefined
			? showing
				? 'showing'
				: 'hiding'
			: this.isShown()
				? 'shown'
				: 'hidden'
	}
	/** Reports whether showing is enabled. */
	isEnabled(): boolean {
		return this.#enabled
	}
	/** Returns the generated panel while it exists. */
	get tip(): HTMLElement | undefined {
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
		if (this.isDisposed()) return
		if (this.#element.style.display === 'none')
			throw new VeneerError('Use show on visible elements', { code: 'TIP_HIDDEN' })
		const template = this.#template
		const clone = this.#clone()
		if (template !== undefined && !clone)
			throw new VeneerError(`No template of the document names the popover ${template}`, {
				code: 'TIP_OPTIONS',
				context: { template },
			})
		if (
			(!clone && !BOOTSTRAP_TIP_SLOTS[this.#name].some(({ key }) => this.#read(key))) ||
			!this.#enabled
		)
			return
		if (
			emitBootstrapEvent(this.#element, this.#events.show).defaultPrevented ||
			this.isDisposed() ||
			!this.#element.isConnected
		)
			return
		const slots = clone ? [] : BOOTSTRAP_TIP_SLOTS[this.#name]
		const content =
			this.#content ??
			Object.fromEntries(slots.map(({ selector, key }) => [selector, this.#read(key)]))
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
		panel.classList.add(BOOTSTRAP_TIP_CLASSES[this.#name])
		const id = generateId(this.#element.ownerDocument, this.#name)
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
		this.#options.container.append(panel)
		emitBootstrapEvent(this.#element, this.#events.inserted)
		if (this.isDisposed()) return
		const { boundary, fallbackPlacements, padding, popperConfig } = this.#options
		const placement = this.#request(panel)
		const offset = this.#offset
		const config = parsePopper(
			typeof popperConfig === 'function' ? popperConfig(this.#describe(placement)) : popperConfig,
		)
		// A page's function can end the component.
		if (this.isDisposed()) return
		const arrow = panel.querySelector<HTMLElement>(BOOTSTRAP_TIP_ARROWS[this.#name])
		this.#position = new BootstrapPlacement({
			reference: this.#element,
			element: panel,
			...(arrow ? { arrow } : {}),
			placement,
			fallback: fallbackPlacements,
			boundary,
			padding,
			offset,
			...(config ? { config } : {}),
		})
		panel.classList.add(CLASS_NAMES.bootstrap.composables.show)
		this.#watch()
		if ('ontouchstart' in this.#element.ownerDocument.documentElement) {
			this.#touch?.abort()
			this.#touch = new AbortController()
			bindTouch(this.#element.ownerDocument, this.#touch.signal)
		}
		if (this.#dialog) {
			const first = collectFocusable(panel).find((control) => control.matches('[autofocus]'))
			;(first ?? panel).focus({ preventScroll: true })
			// A page's focus listener can close or replace the panel.
			if (this.isDisposed() || !this.isShown() || this.#panel !== panel) return
		}
		this.#complete(true, panel)
	}

	/** Removes the show class after the hide veto and releases the panel after completion. */
	hide(): void {
		if (this.isDisposed() || !this.isShown() || !this.#panel) return
		if (emitBootstrapEvent(this.#element, this.#events.hide).defaultPrevented || this.isDisposed())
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
			if (this.isDisposed() || this.#panel !== panel) return
		}
		if (this.#options.persistent) this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		this.#active = { click: false, focus: false, hover: false, panel: false, within: false }
		this.#hovered = undefined
		this.#control()
		this.#complete(false, panel)
	}
	/** Applies the configured trigger delay when toggling an enabled tip. */
	toggle(): void {
		if (this.isDisposed() || !this.#enabled) return
		if (this.isShown()) this.#leave()
		else this.#enter()
	}
	/** Enables showing for this live tip. */
	enable(): void {
		if (!this.isDisposed()) this.#enabled = true
	}
	/** Disables showing without dismissing an open tip. */
	disable(): void {
		if (!this.isDisposed()) this.#enabled = false
	}
	/** Disables an enabled tip and enables a disabled one. */
	toggleEnabled(): void {
		if (!this.isDisposed()) this.#enabled = !this.#enabled
	}
	/** Requests placement correction while a panel exists. */
	update(): void {
		if (!this.isDisposed() && this.#panel) this.#position?.update()
	}
	/** Fills the named slots of a shown panel in place, and stores the map used by subsequent renders.
	 * @param content - Values by selector supplied from this call onward.
	 */
	setContent(content: Parameters<BootstrapTooltipInterface['setContent']>[0]): void {
		if (this.isDisposed()) return
		const written = { ...content }
		this.#content = written
		const panel = this.#panel
		if (!panel || !this.isShown()) return
		this.#rendered = { ...this.#rendered, ...written }
		for (const [selector, source] of Object.entries(written)) {
			const value = this.#resolve(source)
			const slot = panel.querySelector(selector) ?? (value ? this.#restore(panel, selector) : null)
			if (slot) renderTipSlot(slot, value, this.#options)
		}
		this.#label(panel)
		this.update()
	}
	/** Releases timers, placement, listeners, hooks, and registration; the last tip on a host restores a nonempty live data-bs-original-title value to title and retains the saved attribute. */
	dispose(): void {
		if (this.isDisposed()) return
		this.#lifetime.abort()
		this.#element.ownerDocument.defaultView?.clearTimeout(this.#timer)
		this.#touch?.abort()
		const tips = BootstrapTooltip.#hosts.get(this.#element)
		tips?.delete(this)
		if (!tips?.size) {
			BootstrapTooltip.#hosts.delete(this.#element)
			const title = this.#element.getAttribute('data-bs-original-title')
			if (title) this.#element.setAttribute('title', title)
		}
		this.#destroyPanel()
		this.#hold.release()
		// A tip that stays on the host names the trigger in place of this one.
		for (const tip of tips ?? []) if (isInstance(tip, BootstrapTooltip)) tip.#entitle()
		this.#unbind?.()
		this.#context.release(this)
	}

	get #events(): typeof BOOTSTRAP_TOOLTIP_EVENTS {
		return this.#name === 'popover' ? BOOTSTRAP_POPOVER_EVENTS : BOOTSTRAP_TOOLTIP_EVENTS
	}
	get #defaults(): typeof BOOTSTRAP_TOOLTIP_DEFAULTS | typeof BOOTSTRAP_POPOVER_DEFAULTS {
		return this.#name === 'popover' ? BOOTSTRAP_POPOVER_DEFAULTS : BOOTSTRAP_TOOLTIP_DEFAULTS
	}
	get #dialog(): boolean {
		return this.#options.role === 'dialog'
	}
	// Popper calls an offset function with its state alone, and Bootstrap adds the trigger.
	get #offset(): readonly [number, number] | BootstrapOffsetHandler {
		const { offset } = this.#options
		if (typeof offset !== 'function') return offset
		return (state) => offset(state, this.#element)
	}
	#request(panel: HTMLElement): FloatingPlacement {
		const { placement } = this.#options
		const requested =
			typeof placement === 'function' ? placement.call(this, panel, this.#element) : placement
		return computeTipPlacement(
			isFloatingPlacement(requested) ? requested : this.#defaults.placement,
			this.#element.ownerDocument.documentElement.dir === 'rtl',
		)
	}
	#describe(placement: FloatingPlacement): PopperInput {
		const { boundary, fallbackPlacements, padding } = this.#options
		return {
			placement,
			modifiers: [
				{ name: 'flip', options: { fallbackPlacements, padding } },
				{ name: 'offset', options: { offset: this.#offset } },
				{ name: 'preventOverflow', options: { boundary, padding } },
				{ name: 'arrow', options: { element: BOOTSTRAP_TIP_ARROWS[this.#name] } },
			],
		}
	}
	#resolve(
		source: Parameters<BootstrapTooltipInterface['setContent']>[0][string],
	): string | Element | null {
		return typeof source === 'function' ? source.call(this.#element, this.#element) : source
	}
	#read(key: 'title' | 'content'): string | Element | null {
		const value = this.#resolve(this.#options[key])
		return key === 'title'
			? value || this.#element.getAttribute('data-bs-original-title') || ''
			: value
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
		content: Parameters<BootstrapTooltipInterface['setContent']>[0],
	): HTMLElement | undefined {
		const { customClass } = this.#options
		this.#classes ??=
			typeof customClass === 'function'
				? customClass.call(this.#element, this.#element)
				: customClass
		const slots = Object.entries(content).map(
			([selector, source]) => [selector, this.#resolve(source)] as const,
		)
		if (!clone)
			return renderTip(this.#element.ownerDocument, {
				...this.#options,
				content: Object.fromEntries(slots),
				customClass: this.#classes,
			})
		for (const [selector, value] of slots) {
			const slot = clone.querySelector(selector)
			if (slot) renderTipSlot(slot, value, this.#options)
		}
		clone.classList.add(...this.#classes.split(/\s+/u).filter(Boolean))
		if (!clone.hasAttribute('role')) clone.setAttribute('role', 'tooltip')
		return clone
	}
	#restore(panel: HTMLElement, selector: string): Element | null {
		const template = this.#render(this.#clone(), {})
		const slot = template?.querySelector(selector)
		if (!slot) return null
		const marks = [
			BOOTSTRAP_TIP_ARROWS[this.#name],
			...BOOTSTRAP_TIP_SLOTS[this.#name].map((entry) => entry.selector),
			...Object.keys(this.#rendered ?? {}),
		]
			.map((entry) => ({
				origin: template?.querySelector(entry),
				kept: panel.querySelector(entry),
			}))
			.flatMap(({ origin, kept }) =>
				origin && kept ? [{ kept, order: slot.compareDocumentPosition(origin), origin }] : [],
			)
			.toSorted((left, right) =>
				left.origin.compareDocumentPosition(right.origin) & Node.DOCUMENT_POSITION_FOLLOWING
					? -1
					: 1,
			)
		// An exact match leaves out the parts that hold the slot or stand in it.
		const next = marks.find(({ order }) => order === Node.DOCUMENT_POSITION_FOLLOWING)?.kept
		const previous = marks.findLast(({ order }) => order === Node.DOCUMENT_POSITION_PRECEDING)?.kept
		if (next) next.before(slot)
		else if (previous) previous.after(slot)
		else panel.append(slot)
		return slot
	}
	#listen(panel: HTMLElement): void {
		this.#panelListeners = new AbortController()
		const settings = { signal: this.#panelListeners.signal }
		if (this.#name === 'popover')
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
								this.#triggers.includes('hover') &&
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
							this.#triggers.includes('hover') ||
							this.#triggers.includes('focus')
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
		if (!matchesDisabledElement(control, true)) this.hide()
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
	#entitle(): void {
		if (this.#options.selector || this.#options.html) return
		const label = readTipLabel(this.#element)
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
		this.#position?.dispose()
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
				if (!controller.signal.aborted && !this.isDisposed()) this.#finish(showing, controller)
			})
		else this.#finish(showing, controller)
	}
	#finish(showing: boolean, controller: AbortController): void {
		this.#pending.delete(controller)
		if (showing) {
			emitBootstrapEvent(this.#element, this.#events.shown)
			if (!this.isShown()) return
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
			emitBootstrapEvent(this.#element, this.#events.hidden)
		}
	}
	#enter(): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		// The completed show resets the hover record, so a hide delay left armed would hide the tip.
		if (this.isShown()) realm.clearTimeout(this.#timer)
		if (this.isShown() || this.#hovered) {
			this.#hovered = true
			return
		}
		this.#hovered = true
		realm.clearTimeout(this.#timer)
		this.#timer = realm.setTimeout(() => {
			if (!this.isDisposed() && this.#hovered) this.show()
		}, this.#options.delay.show)
	}
	#leave(): void {
		if (Object.values(this.#active).some(Boolean)) return
		this.#hovered = false
		const realm = this.#element.ownerDocument.defaultView ?? window
		realm.clearTimeout(this.#timer)
		this.#timer = realm.setTimeout(
			() => {
				if (this.isDisposed() || this.#hovered) return
				if (this.isShown()) {
					this.hide()
					return
				}
				if (this.#pending.size > 0) return
				const withheld = this.#withheld
				this.#destroyPanel()
				if (withheld) emitBootstrapEvent(this.#element, this.#events.hidden)
			},
			Math.max(this.#options.delay.hide, this.#options.persistent ? BOOTSTRAP_TIP_HIDE_DELAY : 0),
		)
	}
	#resolveTip(event: Event): BootstrapTooltipInterface | undefined {
		const selector = this.#options.selector
		if (selector) {
			const element = isRealmElement(event.target) ? event.target.closest(selector) : undefined
			if (!isHTMLElement(element) || element === this.#element || !this.#element.contains(element))
				return
			const existing = this.#context.component(element)
			return existing !== undefined
				? existing
				: new this.#kind(element, this.#context, resolveTipDelegate(this.#options, this.#defaults))
		}
		return this
	}
	#receive(event: Event): void {
		const tip = this.#resolveTip(event)
		if (!isInstance(tip, BootstrapTooltip)) return
		if (event.type === 'click') {
			tip.#active.click = !(tip.isShown() && tip.#active.click)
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
