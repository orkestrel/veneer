import type {
	FloatingPlacement,
	BootstrapOffsetInput,
	BootstrapPlacementInterface,
	BootstrapPlacementOptions,
	BootstrapPlacementOverflowOptions,
	BootstrapPlacementResolvedOptions,
	BootstrapPlacementSnapshot,
} from '../types.js'
import { BOOTSTRAP_PLACEMENT_NAMES, BOOTSTRAP_PLACEMENT_PROPERTIES } from '../constants.js'
import {
	computeArrowCoordinate,
	computePlacementArea,
	computePlacementBox,
	computePlacementMargin,
	readPlacement,
	buildPlacementFallback,
	resolveOffset,
	resolvePlacementOptions,
	collectAncestors,
} from '../helpers.js'
import { isHTMLElement, isRealmElement } from '../validators.js'

/**
 * Positions an ordinary-layer floating element through anchors and bounded overflow correction.
 * @example
 * const placement = new BootstrapPlacement({ reference: trigger, element: menu, placement: 'bottom-start' })
 * placement.update()
 * placement.dispose()
 */
export class BootstrapPlacement implements BootstrapPlacementInterface {
	static #sequence = 0
	static #sheets = new WeakMap<
		Document,
		{ readonly sheet: CSSStyleSheet; readonly owners: Map<BootstrapPlacement, readonly string[]> }
	>()
	#options: BootstrapPlacementOptions
	#settings: BootstrapPlacementResolvedOptions
	#window: Window
	#lifetime = new AbortController()
	#observer: ResizeObserver
	#frame: number | undefined
	#task: number | undefined
	#name: string
	#snapshots: BootstrapPlacementSnapshot[] = []
	#attribute: string | undefined
	#clippers: Element[] = []
	// Popper hands an offset function the boxes it read before any placement moved the element.
	#boxes: Omit<BootstrapOffsetInput, 'placement'> | undefined

	/**
	 * Opens an anchor lifetime and schedules its first correction.
	 * @param options - Connected reference, visible floating element, arrow, and positioning options.
	 */
	constructor(options: BootstrapPlacementOptions) {
		this.#options = {
			...options,
			...(options.fallback ? { fallback: [...options.fallback] } : {}),
		}
		this.#settings = resolvePlacementOptions(options)
		this.#window = options.element.ownerDocument.defaultView ?? window
		const anchors = new Set(
			Array.from(
				// Escaped CSS property names also require the browser's declaration parser.
				options.element.ownerDocument.querySelectorAll<HTMLElement>(
					'[style*="anchor-name" i], [style*="\\\\"]',
				),
				(element) => {
					const value = element.style?.getPropertyValue('anchor-name') ?? ''
					// A substitution function such as var() or attr() resolves only in the computed value.
					return (
						value.includes('(')
							? this.#window.getComputedStyle(element).getPropertyValue('anchor-name')
							: value
					).split(/,\s*/u)
				},
			).flat(),
		)
		do {
			this.#name = `--vn-placement-${++BootstrapPlacement.#sequence}`
		} while (anchors.has(this.#name))
		this.#attribute = options.element.getAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute) ?? undefined
		for (const [element, properties] of [
			[options.element, BOOTSTRAP_PLACEMENT_PROPERTIES.element],
			[options.arrow, BOOTSTRAP_PLACEMENT_PROPERTIES.arrow],
		] as const) {
			if (!element) continue
			for (const property of properties)
				this.#snapshots.push({
					element,
					property,
					value: element.style.getPropertyValue(property),
					priority: element.style.getPropertyPriority(property),
				})
		}
		// Capture clipping ancestry before fixed anchoring changes the offset parent.
		const parent = options.element.offsetParent
		this.#clippers = collectAncestors(
			options.element.parentElement,
			options.element.ownerDocument.body,
		).filter((ancestor) => {
			const style = getComputedStyle(ancestor)
			return (
				parent !== null &&
				ancestor.contains(parent) &&
				/auto|scroll|overlay|hidden/u.test(style.overflow + style.overflowX + style.overflowY)
			)
		})
		options.element.ownerDocument.addEventListener(
			'scroll',
			(event) => {
				if (this.#moves(event.target)) this.update()
			},
			{ capture: true, passive: true, signal: this.#lifetime.signal },
		)
		this.#window.addEventListener('resize', () => this.update(), {
			passive: true,
			signal: this.#lifetime.signal,
		})
		this.#observer = new ResizeObserver(() => this.update())
		for (const element of new Set([
			options.reference,
			options.element,
			options.arrow,
			options.boundary,
			...this.#clippers,
		]))
			if (isRealmElement(element)) this.#observer.observe(element)
		this.#apply()
		this.update()
	}

	/** Returns the resolved physical side after forced layout, or absence after teardown. */
	get placement(): FloatingPlacement | undefined {
		if (this.#lifetime.signal.aborted) return undefined
		const resolved = readPlacement(this.#options.element)
		if (
			resolved &&
			this.#options.element.getAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute) !== resolved
		)
			this.#options.element.setAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute, resolved)
		return resolved
	}

	/** Coalesces trigger bursts into one requested frame and its correction task without an idle loop. */
	update(): void {
		if (this.#lifetime.signal.aborted || this.#frame !== undefined || this.#task !== undefined)
			return
		this.#frame = this.#window.requestAnimationFrame(() => {
			this.#frame = undefined
			// Anchor scroll snapshots advance after animation callbacks, before the next task.
			this.#task = this.#window.setTimeout(() => {
				this.#task = undefined
				this.#apply()
			}, 0)
		})
	}

	/** Restores original declarations and attributes and releases the frame, task, observers, and listeners. */
	dispose(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#observer.disconnect()
		if (this.#frame !== undefined) this.#window.cancelAnimationFrame(this.#frame)
		if (this.#task !== undefined) this.#window.clearTimeout(this.#task)
		this.#frame = undefined
		this.#task = undefined
		const reference = this.#options.reference
		const names = reference.style
			.getPropertyValue('anchor-name')
			.split(/,\s*/u)
			.filter((name) => name && name !== this.#name)
		if (names.length)
			reference.style.setProperty(
				'anchor-name',
				names.join(', '),
				reference.style.getPropertyPriority('anchor-name'),
			)
		else reference.style.removeProperty('anchor-name')
		for (const snapshot of this.#snapshots) {
			if (snapshot.value)
				snapshot.element.style.setProperty(snapshot.property, snapshot.value, snapshot.priority)
			else snapshot.element.style.removeProperty(snapshot.property)
		}
		if (this.#attribute === undefined)
			this.#options.element.removeAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute)
		else this.#options.element.setAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute, this.#attribute)
		const root = this.#options.element.ownerDocument
		const context = BootstrapPlacement.#sheets.get(root)
		if (context) {
			context.owners.delete(this)
			if (context.owners.size)
				context.sheet.replaceSync([...context.owners.values()].flat().join('\n'))
			else {
				root.adoptedStyleSheets = root.adoptedStyleSheets.filter((sheet) => sheet !== context.sheet)
				BootstrapPlacement.#sheets.delete(root)
			}
		}
	}

	// Reports whether a scroller holds a part of the pair. Containment stops at a shadow root, so a part inside one answers every scroll.
	#moves(scroller: EventTarget | null): boolean {
		const { reference, element, boundary } = this.#options
		return [reference, element, boundary].some(
			(part) =>
				isRealmElement(part) &&
				(!isRealmElement(scroller) ||
					scroller.contains(part) ||
					part.getRootNode() !== part.ownerDocument),
		)
	}

	#apply(): void {
		const { reference, element } = this.#options
		if (!reference.isConnected || !element.isConnected) return
		const settings = this.#settings
		const rtl = getComputedStyle(element).direction === 'rtl'
		const names = new Set(
			reference.style
				.getPropertyValue('anchor-name')
				.split(/,\s*/u)
				.filter((name) => name && name !== 'none'),
		)
		names.add(this.#name)
		reference.style.setProperty(
			'anchor-name',
			[...names].join(', '),
			reference.style.getPropertyPriority('anchor-name'),
		)
		// An arrow in flow adds its own height to the first measure of the element.
		if (settings.arrow && this.#options.arrow) this.#options.arrow.style.position = 'absolute'
		element.style.setProperty('position-anchor', this.#name)
		element.style.position = 'absolute'
		element.style.translate = 'none'
		// Measure the ordinary containing block before an anchor area can shrink-wrap its content.
		element.style.setProperty('position-area', 'none')
		element.style.setProperty('position-try-fallbacks', 'none')
		element.style.inset = '0px auto auto 0px'
		const width = this.#snapshots.find(
			(snapshot) => snapshot.element === element && snapshot.property === 'width',
		)
		if (width?.value) element.style.setProperty('width', width.value, width.priority)
		else element.style.removeProperty('width')
		element.style.width = getComputedStyle(element).width
		this.#boxes = this.#measure()
		element.style.position = 'fixed'
		element.style.inset = 'auto'
		const requested =
			settings.placement === 'auto' ? (this.#automatic()[0] ?? 'bottom') : settings.placement
		const candidates = settings.fallback.flatMap((candidate) =>
			candidate === 'auto' ? this.#automatic() : [candidate],
		)
		const fallback = buildPlacementFallback(
			requested,
			settings.flip.enabled ? candidates : [],
			(candidate) => this.#offset(candidate),
			rtl,
			this.#name,
		)
		this.#rules(fallback.rules)
		element.style.setProperty('position-area', computePlacementArea(requested, rtl))
		element.style.setProperty('position-try-fallbacks', fallback.value)
		this.#margin(requested)
		const initial = readPlacement(element)
		if (initial && element.getAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute) !== initial)
			element.setAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute, initial)
		// CSS fallback fitting cannot rank partially fitting candidates by Popper's axis checks.
		const selected = settings.flip.enabled ? this.#select([requested, ...candidates]) : requested
		if (selected !== initial) {
			element.style.setProperty('position-area', computePlacementArea(selected, rtl))
			element.style.setProperty('position-try-fallbacks', 'none')
			this.#margin(selected)
		}
		const resolved = readPlacement(element)
		if (!resolved) return
		if (element.getAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute) !== resolved)
			element.setAttribute(BOOTSTRAP_PLACEMENT_NAMES.attribute, resolved)
		const box = element.getBoundingClientRect()
		const target = this.#correct(
			computePlacementBox(
				reference.getBoundingClientRect(),
				box.width,
				box.height,
				resolved,
				this.#offset(resolved),
			),
			resolved,
		)
		const ratio = this.#window.devicePixelRatio || 1
		const parent = element.offsetParent
		const bounds = isHTMLElement(parent) ? parent.getBoundingClientRect() : undefined
		const horizontal =
			isHTMLElement(parent) && parent.offsetWidth && bounds ? bounds.width / parent.offsetWidth : 1
		const vertical =
			isHTMLElement(parent) && parent.offsetHeight && bounds
				? bounds.height / parent.offsetHeight
				: 1
		// The arrow reads layout, so it precedes the write that invalidates it.
		this.#arrow(resolved, target)
		// Popper rounds the target and arrow independently, preserving their unrounded geometry.
		element.style.translate = `${(Math.round(target.x * ratio) / ratio - box.x) / (horizontal || 1)}px ${(Math.round(target.y * ratio) / ratio - box.y) / (vertical || 1)}px`
	}

	// Reads the reference from the element's offset parent, as Popper does, while the element stands at its origin.
	#measure(): Omit<BootstrapOffsetInput, 'placement'> {
		const { reference, element } = this.#options
		const box = reference.getBoundingClientRect()
		const { width, height } = element.getBoundingClientRect()
		const parent = element.offsetParent
		const origin =
			parent && !(parent.matches('html, body') && getComputedStyle(parent).position === 'static')
				? parent.getBoundingClientRect()
				: undefined
		return {
			reference: {
				x:
					box.x -
					(parent && origin
						? origin.x + parent.clientLeft - parent.scrollLeft
						: -this.#window.scrollX),
				y:
					box.y -
					(parent && origin
						? origin.y + parent.clientTop - parent.scrollTop
						: -this.#window.scrollY),
				width: box.width,
				height: box.height,
			},
			popper: { x: 0, y: 0, width, height },
		}
	}

	#offset(placement: FloatingPlacement): readonly [number, number] {
		const { offset } = this.#settings
		if (typeof offset !== 'function') return offset
		return resolveOffset(
			offset({ placement, ...(this.#boxes ?? this.#measure()) }, this.#options.reference),
			[0, 0],
		)
	}

	#margin(placement: FloatingPlacement): void {
		const margins = computePlacementMargin(placement, this.#offset(placement))
		for (const side of BOOTSTRAP_PLACEMENT_NAMES.sides)
			this.#options.element.style.setProperty(`margin-${side}`, `${margins[side]}px`)
	}

	#rules(rules: readonly string[]): void {
		const root = this.#options.element.ownerDocument
		const existing = BootstrapPlacement.#sheets.get(root)
		const realm = root.defaultView ?? window
		const context =
			existing ??
			(rules.length
				? {
						sheet: new realm.CSSStyleSheet(),
						owners: new Map<BootstrapPlacement, readonly string[]>(),
					}
				: undefined)
		// Replacing the text of an adopted sheet restyles the document, even with the same text.
		if (!context || context.owners.get(this)?.join('\n') === rules.join('\n')) return
		if (!existing) {
			BootstrapPlacement.#sheets.set(root, context)
			root.adoptedStyleSheets = [...root.adoptedStyleSheets, context.sheet]
		}
		context.owners.set(this, rules)
		context.sheet.replaceSync([...context.owners.values()].flat().join('\n'))
	}

	#boundary(options: BootstrapPlacementOverflowOptions): DOMRect {
		const root = this.#options.element.ownerDocument
		const html = root.documentElement
		const documentBoundary = options.root === 'document' || options.boundary === 'document'
		const left = documentBoundary ? -this.#window.scrollX : 0
		const top = documentBoundary ? -this.#window.scrollY : 0
		const right =
			left +
			(documentBoundary
				? Math.max(html.scrollWidth, root.body.scrollWidth, html.clientWidth)
				: html.clientWidth)
		const bottom =
			top +
			(documentBoundary
				? Math.max(html.scrollHeight, root.body.scrollHeight, html.clientHeight)
				: html.clientHeight)
		const clippers = [
			...(isRealmElement(options.boundary)
				? [options.boundary]
				: options.boundary === 'clippingParents'
					? this.#clippers
					: []),
			...(options.reference
				? collectAncestors(this.#options.reference.parentElement, root.body).filter((ancestor) => {
						const style = getComputedStyle(ancestor)
						return /auto|scroll|overlay|hidden/u.test(
							style.overflow + style.overflowX + style.overflowY,
						)
					})
				: []),
		]
		const bounds = clippers.reduce(
			(area, clipper) => {
				const box = clipper.getBoundingClientRect()
				return {
					left: Math.max(area.left, box.left + clipper.clientLeft),
					top: Math.max(area.top, box.top + clipper.clientTop),
					right: Math.min(area.right, box.left + clipper.clientLeft + clipper.clientWidth),
					bottom: Math.min(area.bottom, box.top + clipper.clientTop + clipper.clientHeight),
				}
			},
			{ left, top, right, bottom },
		)
		const x = bounds.left + options.padding.left
		const y = bounds.top + options.padding.top
		return new DOMRect(
			x,
			y,
			bounds.right - options.padding.right - x,
			bounds.bottom - options.padding.bottom - y,
		)
	}

	#automatic(): readonly FloatingPlacement[] {
		const reference = this.#options.reference.getBoundingClientRect()
		const box = this.#options.element.getBoundingClientRect()
		const boundary = this.#boundary(this.#settings.flip)
		const ranked = BOOTSTRAP_PLACEMENT_NAMES.sides
			.filter((side) => this.#settings.allowed.includes(side))
			.map((side) => {
				const candidate = computePlacementBox(
					reference,
					box.width,
					box.height,
					side,
					this.#offset(side),
				)
				return {
					side,
					overflow:
						side === 'top'
							? boundary.top - candidate.top
							: side === 'bottom'
								? candidate.bottom - boundary.bottom
								: side === 'left'
									? boundary.left - candidate.left
									: candidate.right - boundary.right,
				}
			})
		return ranked.sort((left, right) => left.overflow - right.overflow).map((entry) => entry.side)
	}

	#select(candidates: readonly FloatingPlacement[]): FloatingPlacement {
		const reference = this.#options.reference.getBoundingClientRect()
		const box = this.#options.element.getBoundingClientRect()
		const boundary = this.#boundary(this.#settings.flip)
		const checks = candidates.map((placement) => {
			const candidate = computePlacementBox(
				reference,
				box.width,
				box.height,
				placement,
				this.#offset(placement),
			)
			const overflow = {
				top: boundary.top - candidate.top,
				bottom: candidate.bottom - boundary.bottom,
				left: boundary.left - candidate.left,
				right: candidate.right - boundary.right,
			}
			const vertical = placement.startsWith('top') || placement.startsWith('bottom')
			const start = placement.endsWith('-start')
			const reverse = vertical ? reference.width > box.width : reference.height > box.height
			const cross = vertical
				? start !== reverse
					? 'right'
					: 'left'
				: start !== reverse
					? 'bottom'
					: 'top'
			const other =
				cross === 'right'
					? 'left'
					: cross === 'left'
						? 'right'
						: cross === 'bottom'
							? 'top'
							: 'bottom'
			const side =
				BOOTSTRAP_PLACEMENT_NAMES.sides.find((entry) => placement.startsWith(entry)) ?? 'bottom'
			return {
				placement,
				values: [
					...(this.#settings.flip.main ? [overflow[side] <= 0] : []),
					...(this.#settings.flip.alternate ? [overflow[cross] <= 0, overflow[other] <= 0] : []),
				],
			}
		})
		const fitting = checks.find((entry) => entry.values.every(Boolean))
		if (fitting) return fitting.placement
		for (const length of this.#settings.variations ? [3, 2, 1] : [1]) {
			const partial = checks.find((entry) => entry.values.slice(0, length).every(Boolean))
			if (partial) return partial.placement
		}
		return candidates[0] ?? 'bottom'
	}

	#correct(target: DOMRect, placement: FloatingPlacement): DOMRect {
		const settings = this.#settings
		if (!settings.overflow.enabled) return target
		const [skid, separation] = this.#offset(placement)
		const box = DOMRect.fromRect(target)
		const boundary = this.#boundary(settings.overflow)
		const reference = this.#options.reference.getBoundingClientRect()
		const vertical = placement.startsWith('top') || placement.startsWith('bottom')
		const axis = vertical ? 'x' : 'y'
		const alternate = vertical ? 'y' : 'x'
		const length = vertical ? 'width' : 'height'
		const otherLength = vertical ? 'height' : 'width'
		if (settings.overflow.main) {
			const min = boundary[axis]
			const max = boundary[axis] + boundary[length] - target[length]
			const arrow = settings.arrow ? this.#options.arrow : undefined
			const arrowLength = Math.max(
				0,
				Math.min(reference[length], arrow?.getBoundingClientRect()[length] ?? 0),
			)
			const variation = placement.includes('-')
			const start = placement.endsWith('-start')
			const additive = settings.tether ? -target[length] / 2 : 0
			const minimum = variation
				? (start ? reference[length] : target[length]) - arrowLength - settings.shift.main
				: reference[length] / 2 - additive - arrowLength - settings.shift.main
			const maximum = variation
				? (start ? -target[length] : -reference[length]) + arrowLength + settings.shift.main
				: -reference[length] / 2 + additive + arrowLength + settings.shift.main
			const border = arrow
				? vertical
					? this.#options.element.clientLeft
					: this.#options.element.clientTop
				: 0
			const tetherMin = target[axis] + minimum - skid - border
			const tetherMax = target[axis] + maximum - skid
			box[axis] = Math.max(
				settings.tether ? Math.min(min, tetherMin) : min,
				Math.min(target[axis], settings.tether ? Math.max(max, tetherMax) : max),
			)
		}
		if (settings.overflow.alternate) {
			const origin = placement.startsWith('top') || placement.startsWith('left')
			const min = boundary[alternate]
			const max = boundary[alternate] + boundary[otherLength] - target[otherLength]
			const distance = separation * (origin ? -1 : 1)
			const tetherMin = origin
				? min
				: target[alternate] -
					reference[otherLength] -
					target[otherLength] -
					distance +
					settings.shift.alternate
			const tetherMax = origin
				? target[alternate] +
					reference[otherLength] +
					target[otherLength] -
					distance -
					settings.shift.alternate
				: max
			const corrected = Math.max(
				settings.tether ? tetherMin : min,
				Math.min(target[alternate], settings.tether ? tetherMax : max),
			)
			box[alternate] = settings.tether && origin ? Math.min(corrected, tetherMax) : corrected
		}
		return box
	}

	#arrow(placement: FloatingPlacement, box: DOMRect): void {
		const arrow = this.#options.arrow
		if (!arrow || !this.#settings.arrow) return
		const element = this.#options.element
		const reference = this.#options.reference.getBoundingClientRect()
		const vertical = placement.startsWith('top') || placement.startsWith('bottom')
		const coordinate = computeArrowCoordinate(
			{
				start: vertical ? reference.x : reference.y,
				length: vertical ? reference.width : reference.height,
			},
			{
				start: vertical ? box.x : box.y,
				length: vertical ? box.width : box.height,
				client: vertical ? element.clientWidth : element.clientHeight,
			},
			vertical ? arrow.offsetWidth : arrow.offsetHeight,
		)
		const ratio = this.#window.devicePixelRatio || 1
		arrow.style.setProperty(
			vertical ? 'left' : 'top',
			`${Math.round(coordinate * ratio) / ratio}px`,
		)
		arrow.style.removeProperty(vertical ? 'top' : 'left')
	}
}
