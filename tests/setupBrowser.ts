import type {
	ComponentInterface,
	EngineAdapter,
	EngineInteraction,
	EngineScopeInterface,
	FloatingPlacement,
	PlacementOptions,
} from '../src/browser/types.js'
import type { JourneyVariant } from '@orkestrel/test'
import type { EngineDeparture } from './setup.js'
import { isObject } from '@orkestrel/contract'
import {
	createRecorder,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import { build, createPointerEvent, waitForFrame } from '@orkestrel/test/browser'
import { userEvent } from 'vitest/browser'
import bundleURL from 'bootstrap/dist/js/bootstrap.bundle.js?url'
import sheetURL from 'bootstrap/dist/css/bootstrap.css?url'
import { readInput, resolveDropdownOptions, resolveTipOptions } from '../src/browser/helpers.js'
import { Placement } from '../src/browser/Placement.js'

/** Records update requests while executing the real placement lifetime. */
export class PlacementRecorder extends Placement {
	readonly requests = createRecorder<readonly []>()
	/** Records each trigger, including callbacks reaching an already destroyed lifetime. */
	override update(): void {
		// The base constructor requests its first frame before this recorder initializes.
		this.requests?.handler()
		super.update()
	}
}

declare module 'vitest' {
	interface ProvidedContext {
		readonly variant: string
		readonly variants: readonly JourneyVariant[]
		readonly capture: boolean
	}
}

/** Configures an isolated Bootstrap realm and its plugin driver. */
export interface OracleOptions {
	readonly markup: string
	readonly plugin: string
	/** Sets the child viewport; omitted dimensions use the test viewport. Default: 800 by 600. */
	readonly frame?: {
		readonly width?: number
		readonly height?: number
		readonly direction?: 'ltr' | 'rtl'
	}
}

/** Creates a same-origin Bootstrap document with a private registry and listeners.
 * @param options - Fixture markup and the Bootstrap constructor name.
 * @returns The realm and its method driver; destroy releases the entire realm.
 */
export async function createOracle(options: OracleOptions) {
	const frame = document.createElement('iframe')
	frame.width = String(options.frame ? (options.frame.width ?? innerWidth) : 800)
	frame.height = String(options.frame ? (options.frame.height ?? innerHeight) : 600)
	frame.srcdoc = `<!doctype html><html dir="${options.frame?.direction ?? 'ltr'}"><head><link rel="stylesheet" href="${new URL(sheetURL, location.href).href}"><script defer src="${new URL(bundleURL, location.href).href}"></script></head><body>${options.markup}</body></html>`
	document.body.append(frame)
	try {
		await waitForCondition(
			'Bootstrap bundle in oracle frame',
			() => {
				const realm = frame.contentWindow
				return (
					realm !== null && 'bootstrap' in realm && frame.contentDocument?.readyState === 'complete'
				)
			},
			{ budget: 5000 },
		)
		const realm = requireValue(frame.contentWindow)
		const root = requireValue(frame.contentDocument)
		return {
			frame,
			document: root,
			window: realm,
			root: root.body,
			destroy() {
				frame.remove()
			},
			async resize(width: number, height: number): Promise<void> {
				frame.width = String(width)
				frame.height = String(height)
				await waitForCondition(
					'Oracle frame resize',
					() => realm.innerWidth === width && realm.innerHeight === height,
				)
			},
			call(element: Element, method: string, args: readonly unknown[] = []): unknown {
				const bootstrap: unknown = Reflect.get(realm, 'bootstrap')
				if (!isObject(bootstrap)) throw new Error('Missing Bootstrap registry')
				const plugin: unknown = Reflect.get(bootstrap, options.plugin)
				if (typeof plugin !== 'function')
					throw new Error(`Unknown Bootstrap plugin ${options.plugin}`)
				const factory: unknown = Reflect.get(plugin, 'getOrCreateInstance')
				if (typeof factory !== 'function') throw new Error('Missing Bootstrap factory')
				const instance: unknown = Reflect.apply(factory, plugin, [element])
				if (!isObject(instance)) throw new Error('Missing Bootstrap instance')
				const operation: unknown = Reflect.get(instance, method)
				if (typeof operation !== 'function') throw new Error(`Unknown Bootstrap method ${method}`)
				return Reflect.apply(operation, instance, args)
			},
		}
	} catch (error) {
		frame.remove()
		throw error
	}
}

/** Describes a driver shared by Bootstrap and a family implementation. */
export interface StepTarget {
	readonly root: HTMLElement
	call(element: Element, method: string, args: readonly unknown[]): unknown
	/** Changes the driver's own viewport; a resize step requires it. */
	resize?(width: number, height: number): Promise<void>
}

/** Describes an input, a viewport change, or a driver call and its completion event. */
export interface OracleStep {
	readonly action: 'click' | 'key' | 'hover' | 'focus' | 'tab' | 'scroll' | 'call' | 'resize'
	readonly selector?: string
	/** Names the element that receives the completion when it is dispatched on a node removed from the root. */
	readonly host?: string
	readonly key?: string
	readonly method?: string
	readonly arguments?: readonly unknown[]
	readonly until?: string
}

/** Carries a canonical observation at one node and property. */
export interface TranscriptReading {
	readonly path: string
	readonly property: string
	readonly value: string | undefined
}

/** Carries ordered writes, events, state, and focus for one checkpoint. */
export interface TranscriptCheckpoint {
	readonly label: string
	readonly readings: readonly TranscriptReading[]
}

/** Carries an unmatched observation or a departure with no witness. */
export interface TranscriptDifference {
	readonly checkpoint: string
	readonly path: string
	readonly property: string
	readonly expected: string | undefined
	readonly actual: string | undefined
}

/** Configures fixture text, identity, and optional transition classes. */
export interface BootstrapFixtureOptions {
	readonly id?: string
	readonly text?: string
	readonly fade?: boolean
}

/** Lists Bootstrap lifecycle wire events and the button extension event. */
export const ORACLE_EVENTS: readonly string[] = Object.freeze([
	'close.bs.alert',
	'closed.bs.alert',
	'slide.bs.carousel',
	'slid.bs.carousel',
	'show.bs.collapse',
	'shown.bs.collapse',
	'hide.bs.collapse',
	'hidden.bs.collapse',
	'show.bs.dropdown',
	'shown.bs.dropdown',
	'hide.bs.dropdown',
	'hidden.bs.dropdown',
	'show.bs.modal',
	'shown.bs.modal',
	'hide.bs.modal',
	'hidden.bs.modal',
	'hidePrevented.bs.modal',
	'show.bs.offcanvas',
	'shown.bs.offcanvas',
	'hide.bs.offcanvas',
	'hidden.bs.offcanvas',
	'hidePrevented.bs.offcanvas',
	'show.bs.tooltip',
	'shown.bs.tooltip',
	'hide.bs.tooltip',
	'hidden.bs.tooltip',
	'inserted.bs.tooltip',
	'show.bs.popover',
	'shown.bs.popover',
	'hide.bs.popover',
	'hidden.bs.popover',
	'inserted.bs.popover',
	'show.bs.tab',
	'shown.bs.tab',
	'hide.bs.tab',
	'hidden.bs.tab',
	'show.bs.toast',
	'shown.bs.toast',
	'hide.bs.toast',
	'hidden.bs.toast',
	'activate.bs.scrollspy',
	'toggle.vn.button',
	'click.bs.button.data-api',
	'click.bs.carousel.data-api',
	'click.bs.collapse.data-api',
	'click.bs.dropdown.data-api',
	'click.bs.modal.data-api',
	'click.bs.offcanvas.data-api',
	'click.bs.scrollspy',
	'click.bs.tab',
	'click.dismiss.bs.alert',
	'click.dismiss.bs.modal',
	'click.dismiss.bs.offcanvas',
	'click.dismiss.bs.toast',
	'focusin.bs.focustrap',
	'focusin.bs.toast',
	'focusout.bs.toast',
	'keydown.bs.carousel',
	'keydown.bs.dropdown.data-api',
	'keydown.bs.tab',
	'keydown.dismiss.bs.modal',
	'keydown.dismiss.bs.offcanvas',
	'keydown.tab.bs.focustrap',
	'keyup.bs.dropdown.data-api',
	'load.bs.carousel.data-api',
	'load.bs.offcanvas.data-api',
	'load.bs.scrollspy.data-api',
	'load.bs.tab',
	'mousedown.bs.backdrop',
	'mousedown.dismiss.bs.modal',
	'mouseout.bs.toast',
	'mouseover.bs.toast',
	'resize.bs.modal',
	'resize.bs.offcanvas',
])

/** Builds an alert element and the identical serialized iframe fixture.
 * @param options - Identity, message, and fade switch; fade defaults to false.
 * @returns Detached markup in both DOM and string form.
 */
export function buildAlert(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: `alert alert-warning alert-dismissible show${options.fade ? ' fade' : ''}`,
		attributes: { id: options.id ?? 'alert', role: 'alert' },
		text: options.text ?? 'Alert message',
	})
	element.append(
		build('button', {
			classes: 'btn-close',
			attributes: { type: 'button', 'data-bs-dismiss': 'alert', 'aria-label': 'Close' },
		}),
	)
	return { element, markup: element.outerHTML }
}

/**
 * Builds a button or anchor toggle with a nested click target.
 * @param options - Identity and text.
 * @param anchor - If true, builds an anchor; if false, builds a button.
 * @returns The host and its serialized markup.
 */
export function buildButton(options: BootstrapFixtureOptions = {}, anchor = false) {
	const element = build(anchor ? 'a' : 'button', {
		classes: 'btn btn-primary',
		attributes: {
			id: options.id ?? 'button',
			'data-bs-toggle': 'button',
			'aria-pressed': 'false',
			...(anchor ? { href: '#button', role: 'button' } : { type: 'button' }),
		},
	})
	element.append(build('span', { text: options.text ?? 'Toggle' }))
	return { element, markup: element.outerHTML }
}

/**
 * Builds a toast with dismiss and focus controls and a short real autohide delay.
 * @param options - Identity, text, and animation switch.
 * @param automatic - If true, enables autohide; if false, leaves dismissal to the caller.
 * @returns The host and its serialized markup.
 */
export function buildToast(options: BootstrapFixtureOptions = {}, automatic = false) {
	const element = build('div', {
		classes: 'toast hide',
		attributes: {
			id: options.id ?? 'toast',
			role: 'status',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-autohide': String(automatic),
			'data-bs-delay': '30',
		},
	})
	element.append(
		build('div', { classes: 'toast-body', text: options.text ?? 'Saved' }),
		build('button', {
			attributes: { type: 'button', 'data-bs-dismiss': 'toast' },
			text: 'Dismiss',
		}),
		build('input', { attributes: { id: 'first', 'aria-label': 'First' } }),
		build('input', { attributes: { id: 'second', 'aria-label': 'Second' } }),
	)
	return { element, markup: element.outerHTML }
}

/** Builds modal dialog/content markup with a dismiss control.
 * @param options - Identity, message, and fade switch; fade defaults to false.
 * @returns Detached markup in both DOM and string form.
 */
export function buildModal(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: `modal${options.fade ? ' fade' : ''}`,
		attributes: { id: options.id ?? 'modal', tabindex: '-1', 'aria-hidden': 'true' },
	})
	const dialog = build('div', { classes: 'modal-dialog' })
	const content = build('div', { classes: 'modal-content', text: options.text ?? 'Modal message' })
	content.append(
		build('button', {
			classes: 'btn-close',
			attributes: { type: 'button', 'data-bs-dismiss': 'modal', 'aria-label': 'Close' },
		}),
	)
	dialog.append(content)
	element.append(dialog)
	return { element, markup: element.outerHTML }
}

/** Builds a fixed-geometry disclosure fixture.
 * @param horizontal - If true, measures width; if false, measures height.
 * @param parent - Inline declarations constraining the parent.
 * @returns Detached fixture element and serialized markup.
 */
export function buildCollapse(horizontal = false, parent = '') {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.cssText = 'width:600px'
	element.innerHTML = `<a href="#panel" data-bs-toggle="collapse">Toggle</a><div style="${parent}"><div id="panel" class="collapse${horizontal ? ' collapse-horizontal' : ''}" data-bs-toggle="false"><div style="width:240px;height:48px">Disclosure content</div></div></div>`
	return { element, markup: element.outerHTML }
}

/** Builds an accordion with an expanded nested panel.
 * @returns Detached fixture element and serialized markup.
 */
export function buildAccordion() {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML =
		'<div id="accordion"><button data-bs-toggle="collapse" data-bs-target="#first">First</button><div id="first" class="collapse show" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">First content</div><div id="nested" class="collapse show" data-bs-parent="#first"><div style="height:24px">Nested content</div></div></div><button data-bs-toggle="collapse" data-bs-target="#second">Second</button><div id="second" class="collapse" data-bs-parent="#accordion" data-bs-toggle="false"><div style="height:48px">Second content</div></div></div>'
	return { element, markup: element.outerHTML }
}

/** Builds tabs with absent roles, a disabled neighbour, and optional pane fades or a dropdown.
 * @param active - If true, seeds the first tab active; if false, leaves selection empty.
 * @param fade - If true, gives the panes Bootstrap fade classes; if false, uses immediate panes.
 * @param dropdown - If true, nests the last tab in a dropdown; if false, uses a plain nav item.
 * @returns Detached fixture element and serialized markup.
 */
export function buildTabs(active = false, fade = false, dropdown = false) {
	const element = build('div', { attributes: { id: 'fixture', tabindex: '-1' } })
	element.style.width = '600px'
	element.innerHTML = `<ul class="nav"><li class="nav-item"><a id="first" class="nav-link${active ? ' active' : ''}" href="#first-pane" data-bs-toggle="tab">First</a></li><li class="nav-item"><button id="disabled" class="nav-link" data-bs-toggle="tab" data-bs-target="#disabled-pane" disabled>Unavailable</button></li><li class="nav-item${dropdown ? ' dropdown' : ''}">${dropdown ? '<button class="nav-link dropdown-toggle">More</button><div class="dropdown-menu">' : ''}<button id="last" class="${dropdown ? 'dropdown-item' : 'nav-link'}" data-bs-toggle="tab" data-bs-target="#last-pane">Last</button>${dropdown ? '</div>' : ''}</li></ul><div class="tab-content"><div id="first-pane" class="tab-pane${fade ? ' fade' : ''}${active ? ' active show' : ''}">First pane</div><div id="disabled-pane" class="tab-pane${fade ? ' fade' : ''}">Unavailable pane</div><div id="last-pane" class="tab-pane${fade ? ' fade' : ''}">Last pane</div></div>`
	return { element, markup: element.outerHTML }
}

/** Builds fixed section geometry and navigation for real observer proofs.
 * @param viewport - If true, scrolls the document; if false, scrolls the section container.
 * @returns Detached fixture, navigation, section container, and identical serialized markup.
 */
export function buildScrollspy(viewport = false) {
	const element = build('div', { attributes: { id: 'fixture' } })
	element.style.cssText = `position:${viewport ? 'absolute' : 'fixed'};top:0;left:0;width:600px`
	const navigation = build('nav', { classes: 'nav flex-column', attributes: { id: 'chapters' } })
	navigation.style.cssText = 'position:fixed;top:0;left:0;width:180px'
	navigation.innerHTML =
		'<a id="first-link" class="nav-link" href="#first">First</a><a id="second-link" class="nav-link" href="#second">Second</a><a id="last-link" class="nav-link" href="#caf%C3%A9">Last</a><a id="hashless" class="nav-link" href="">Hashless</a><a id="disabled" class="nav-link disabled" href="#unavailable">Disabled</a><a id="hidden-link" class="nav-link" href="#hidden">Hidden</a>'
	const spy = build('div', { attributes: { id: 'spy', 'data-bs-target': '#chapters' } })
	spy.style.cssText = `position:relative;left:200px;width:380px;${viewport ? 'overflow:visible' : 'height:200px;overflow:auto'}`
	const height = viewport ? 1200 : 400
	spy.innerHTML = `<section id="first" style="height:${height}px">First section</section><section id="second" style="height:${height}px">Second section</section><section id="café" style="height:${height}px">Encoded section</section><section id="unavailable" style="height:${height}px">Disabled section</section><section id="hidden" style="display:none;height:${height}px">Hidden section</section><div style="height:${height}px"></div>`
	element.append(navigation, spy)
	return { element, navigation, spy, markup: element.outerHTML }
}

/** Builds dropdown markup shared by the native placement and Bootstrap oracle.
 * @param options - Identity and menu text.
 * @returns Detached parent, toggle, menu, and serialized markup.
 */
export function buildDropdown(options: BootstrapFixtureOptions = {}) {
	const element = build('div', {
		classes: 'dropdown',
		attributes: { id: options.id ?? 'dropdown' },
	})
	const toggle = build('button', {
		classes: 'btn btn-secondary dropdown-toggle',
		attributes: { type: 'button', 'data-bs-toggle': 'dropdown' },
		text: 'Actions',
	})
	const menu = build('ul', { classes: 'dropdown-menu' })
	const row = build('li')
	row.append(build('button', { classes: 'dropdown-item', text: options.text ?? 'First action' }))
	menu.append(row)
	element.append(toggle, menu)
	return { element, toggle, menu, markup: element.outerHTML }
}

/** Builds a tooltip trigger carrying Bootstrap's declarative content and animation switch.
 * @param options - Identity and content; fade defaults to false.
 * @returns The detached trigger and identical serialized markup.
 */
export function buildTooltip(options: BootstrapFixtureOptions = {}) {
	const element = build('button', {
		classes: 'btn btn-secondary',
		attributes: {
			id: options.id ?? 'tooltip',
			type: 'button',
			'data-bs-toggle': 'tooltip',
			'data-bs-title': options.text ?? 'Placement message',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-trigger': 'manual',
		},
		text: 'Anchor',
	})
	return { element, markup: element.outerHTML }
}

/** Builds a popover trigger carrying Bootstrap's title and body content.
 * @param options - Identity and body content; fade defaults to false.
 * @returns The detached trigger and identical serialized markup.
 */
export function buildPopover(options: BootstrapFixtureOptions = {}) {
	const element = build('button', {
		classes: 'btn btn-secondary',
		attributes: {
			id: options.id ?? 'popover',
			type: 'button',
			'data-bs-toggle': 'popover',
			'data-bs-title': 'Placement',
			'data-bs-content': options.text ?? 'Placement message',
			'data-bs-animation': String(options.fade ?? false),
			'data-bs-trigger': 'manual',
		},
		text: 'Anchor',
	})
	return { element, markup: element.outerHTML }
}

/** Reads a floating border box and arrow in their own document's viewport coordinates.
 * @param element - The visible floating element.
 * @param arrow - Its optional arrow.
 * @returns Physical boxes and the placement attribute.
 */
export function readPlacementGeometry(element: HTMLElement, arrow?: HTMLElement) {
	const box = element.getBoundingClientRect()
	const pointer = arrow?.getBoundingClientRect()
	return {
		box: {
			x: box.x,
			y: box.y,
			width: box.width,
			height: box.height,
			right: box.right,
			bottom: box.bottom,
		},
		arrow: pointer
			? {
					x: pointer.x,
					y: pointer.y,
					width: pointer.width,
					height: pointer.height,
					right: pointer.right,
					bottom: pointer.bottom,
				}
			: undefined,
		placement: element.getAttribute('data-popper-placement'),
	}
}

/** Describes one Bootstrap-expressible geometry scenario. */
export interface PlacementScenario {
	readonly name: string
	readonly plugin: 'Dropdown' | 'Tooltip' | 'Popover'
	readonly placement: FloatingPlacement
	readonly parent?: string
	readonly alignment?: string
	readonly direction?: 'ltr' | 'rtl'
	readonly width?: number
	readonly edge?: 'top' | 'right' | 'bottom' | 'left'
	readonly attributes?: Readonly<Record<string, string>>
	readonly reference?: 'parent' | 'element'
	readonly boundary?: boolean
	readonly scroll?: boolean
	readonly transformed?: boolean
	readonly transform?: string
}

/** Builds matched native and Bootstrap floating fixtures with explicit owner-side placement.
 * @param scenario - Geometry, Bootstrap markup, and the requested physical placement.
 * @returns The oracle, connected native nodes, placement options, and teardown.
 */
export async function createPlacementFixture(scenario: PlacementScenario) {
	const dropdown = scenario.plugin === 'Dropdown'
	const fixture = dropdown
		? buildDropdown()
		: scenario.plugin === 'Tooltip'
			? buildTooltip()
			: buildPopover()
	const host = fixture.element
	const toggle = dropdown ? requireValue(host.querySelector<HTMLElement>('button')) : host
	if (dropdown) {
		host.className = scenario.parent ?? 'dropdown'
		if (scenario.alignment)
			requireValue(host.querySelector('.dropdown-menu')).classList.add(scenario.alignment)
	} else toggle.setAttribute('data-bs-placement', scenario.placement)
	for (const [key, value] of Object.entries(scenario.attributes ?? {}))
		toggle.setAttribute(key, value)
	if (scenario.reference === 'parent') toggle.setAttribute('data-bs-reference', 'parent')
	const wrapper = document.createElement('div')
	wrapper.id = 'placement-boundary'
	wrapper.style.cssText = 'position:fixed;left:20px;top:100px;width:360px;height:600px'
	if (scenario.scroll) wrapper.style.overflow = 'auto'
	if (scenario.transformed) wrapper.style.transform = 'translate(12px, 18px)'
	if (scenario.transform) wrapper.style.transform = scenario.transform
	host.style.cssText = 'position:fixed;left:150px;top:300px'
	if (scenario.edge === 'top') host.style.top = '2px'
	if (scenario.edge === 'bottom') host.style.top = `${innerHeight - 40}px`
	if (scenario.edge === 'left') host.style.left = '2px'
	if (scenario.edge === 'right') host.style.left = `${innerWidth - 90}px`
	if (scenario.scroll) {
		host.style.position = 'absolute'
		host.style.top = '500px'
		const spacer = document.createElement('div')
		spacer.style.height = '1200px'
		wrapper.append(spacer)
	}
	wrapper.append(host)
	const oracle = await createOracle({
		plugin: scenario.plugin,
		markup: wrapper.outerHTML,
		frame: { direction: scenario.direction ?? 'ltr' },
	})
	// Keep the oracle frame out of native document overflow calculations.
	oracle.frame.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;border:0'
	document.body.append(wrapper)
	const originalDirection = document.documentElement.getAttribute('dir')
	document.documentElement.setAttribute('dir', scenario.direction ?? 'ltr')
	let panel: HTMLElement | undefined
	try {
		const oracleHost = requireValue(oracle.document.getElementById(host.id))
		const oracleToggle = dropdown
			? requireValue(oracleHost.querySelector<HTMLElement>('button'))
			: oracleHost
		const boundary = requireValue(oracle.document.getElementById('placement-boundary'))
		if (scenario.boundary || scenario.reference === 'element') {
			const registry: unknown = Reflect.get(oracle.window, 'bootstrap')
			if (!isObject(registry)) throw new Error('Missing Bootstrap registry')
			const constructor: unknown = Reflect.get(registry, scenario.plugin)
			if (typeof constructor !== 'function') throw new Error('Missing Bootstrap constructor')
			Reflect.construct(constructor, [
				oracleToggle,
				{
					...(scenario.boundary ? { boundary } : {}),
					...(scenario.reference === 'element' ? { reference: boundary } : {}),
				},
			])
		}
		oracle.call(oracleToggle, 'show')
		await waitForFrame()
		await waitForFrame()
		const expected = requireValue(
			oracle.document.querySelector<HTMLElement>(
				dropdown ? '.dropdown-menu' : `.${scenario.plugin.toLowerCase()}`,
			),
		)
		const input = readInput(
			toggle,
			dropdown ? 'dropdown' : scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover',
		)
		const position = dropdown
			? resolveDropdownOptions(input).position
			: resolveTipOptions(input, {}, scenario.plugin === 'Tooltip' ? 'tooltip' : 'popover').position
		if (dropdown) {
			panel = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			panel.classList.add('show')
		} else {
			panel = document.createElement('div')
			panel.className = `${scenario.plugin.toLowerCase()} bs-${scenario.plugin.toLowerCase()}-auto show`
			panel.innerHTML =
				scenario.plugin === 'Tooltip'
					? '<div class="tooltip-arrow"></div><div class="tooltip-inner">Placement message</div>'
					: '<div class="popover-arrow"></div><h3 class="popover-header">Placement</h3><div class="popover-body">Placement message</div>'
			document.body.append(panel)
		}
		const arrow =
			panel.querySelector<HTMLElement>(`.${scenario.plugin.toLowerCase()}-arrow`) ?? undefined
		const expectedArrow =
			expected.querySelector<HTMLElement>(`.${scenario.plugin.toLowerCase()}-arrow`) ?? undefined
		const requested =
			!dropdown && scenario.direction === 'rtl'
				? scenario.placement === 'left'
					? 'right'
					: scenario.placement === 'right'
						? 'left'
						: scenario.placement
				: scenario.placement
		const fallback = dropdown ? undefined : resolveTipOptions(input).position?.fallback
		const options: PlacementOptions = {
			reference:
				scenario.reference === 'parent'
					? host
					: scenario.reference === 'element'
						? wrapper
						: toggle,
			element: panel,
			placement: requested,
			...(arrow ? { arrow } : {}),
			...(fallback ? { fallback } : {}),
			...(position?.offset ? { offset: position.offset } : {}),
			...(position?.config ? { config: position.config } : {}),
			...(scenario.boundary ? { boundary: wrapper } : {}),
		}
		const initial = readPlacementGeometry(expected, expectedArrow)
		if (options.config?.modifiers) {
			oracle.call(oracleToggle, 'update')
			await waitForFrame()
			await waitForFrame()
		}
		return {
			initial,
			oracleToggle,
			oracle,
			host,
			toggle,
			panel,
			arrow,
			expected,
			expectedArrow,
			options,
			wrapper,
			destroy() {
				panel?.remove()
				wrapper.remove()
				oracle.destroy()
				if (originalDirection === null) document.documentElement.removeAttribute('dir')
				else document.documentElement.setAttribute('dir', originalDirection)
			},
		}
	} catch (error) {
		panel?.remove()
		wrapper.remove()
		oracle.destroy()
		if (originalDirection === null) document.documentElement.removeAttribute('dir')
		else document.documentElement.setAttribute('dir', originalDirection)
		throw error
	}
}

/** Creates a bubbling cancelable keyboard event for synthetic boundary proofs.
 * @param name - DOM event name.
 * @param options - Keyboard fields, overriding the bubbling and cancellation defaults.
 * @returns A real browser KeyboardEvent.
 */
export function createKeyboardEvent(name: string, options: KeyboardEventInit = {}): KeyboardEvent {
	return new KeyboardEvent(name, { bubbles: true, cancelable: true, ...options })
}

/** Records DOM changes while retaining detached hosts and final event cancellation. */
export class TranscriptRecorder {
	#root: HTMLElement
	#observer: MutationObserver
	#mutations: MutationRecord[] = []
	#events: Array<{ readonly event: Event; readonly path: string }> = []
	#seen = new WeakSet<Event>()
	#paths = new WeakMap<Node, string>()
	#nodes = new Set<Element>()
	#tokens = new Map<string, string>()
	#checkpoints: TranscriptCheckpoint[] = []

	constructor(root: HTMLElement) {
		this.#root = root
		this.#paths.set(root, '$')
		this.#watch(root)
		this.#observer = new MutationObserver((records) => this.#collect(records))
		this.#observer.observe(root, {
			attributes: true,
			attributeOldValue: true,
			childList: true,
			subtree: true,
			characterData: false,
		})
	}

	/** Returns checkpoint snapshots in recording order. */
	get checkpoints(): readonly TranscriptCheckpoint[] {
		return [...this.#checkpoints]
	}

	/** Captures final cancellation even when propagation stopped after root capture.
	 * @param event - The wire event delivered by the DOM.
	 */
	handleEvent(event: Event): void {
		if (this.#seen.has(event)) return
		this.#seen.add(event)
		this.#events.push({ event, path: this.#path(event.target) })
	}

	/** Drains pending writes and snapshots the entire observed subtree.
	 * @param label - Scenario/checkpoint identity used by departure rows.
	 */
	checkpoint(label: string, extra: readonly TranscriptReading[] = []): void {
		this.#collect(this.#observer.takeRecords())
		this.#relationships()
		const readings: TranscriptReading[] = []
		for (const [index, record] of this.#mutations.entries()) {
			const path = this.#path(record.target)
			const prefix = `writes[${index}]`
			if (record.type === 'attributes' && record.target.nodeType === Node.ELEMENT_NODE) {
				const name = requireValue(record.attributeName)
				const next = this.#mutations
					.slice(index + 1)
					.find(
						(candidate) => candidate.target === record.target && candidate.attributeName === name,
					)
				const element = this.#element(record.target)
				const value = next ? next.oldValue : element.getAttribute(name)
				readings.push(
					{
						path,
						property: `${prefix}.${name}.before`,
						value: this.#attribute(name, record.oldValue),
					},
					{ path, property: `${prefix}.${name}.after`, value: this.#attribute(name, value) },
				)
			} else if (record.type === 'childList') {
				for (const [operation, nodes] of [
					['added', record.addedNodes],
					['removed', record.removedNodes],
				] as const) {
					for (const [position, node] of Array.from(nodes).entries()) {
						readings.push({
							path: this.#path(node),
							property: `${prefix}.${operation}[${position}]`,
							value: JSON.stringify({
								parent: path,
								tag: node.nodeName.toLowerCase(),
								classes:
									node.nodeType === Node.ELEMENT_NODE
										? Array.from(this.#element(node).classList).sort()
										: [],
							}),
						})
					}
				}
			}
		}
		for (const [index, captured] of this.#events.entries()) {
			const event = captured.event
			const fields: Readonly<Record<string, string | undefined>> = {
				name: event.type,
				cancelable: String(event.cancelable),
				defaultPrevented: String(event.defaultPrevented),
				relatedTarget: 'relatedTarget' in event ? this.#path(event.relatedTarget) : undefined,
				clickEvent: String('clickEvent' in event && event.clickEvent !== undefined),
				direction: 'direction' in event ? String(event.direction) : undefined,
				from: 'from' in event ? String(event.from) : undefined,
				to: 'to' in event ? String(event.to) : undefined,
			}
			for (const [property, value] of Object.entries(fields))
				readings.push({ path: captured.path, property: `events[${index}].${property}`, value })
		}
		for (const element of [this.#root, ...this.#root.querySelectorAll('*')]) {
			const path = this.#path(element)
			readings.push(
				{ path, property: 'tag', value: element.localName },
				{ path, property: 'class', value: this.#attribute('class', element.getAttribute('class')) },
			)
			for (const attribute of Array.from(element.attributes).sort((left, right) =>
				left.name.localeCompare(right.name),
			)) {
				if (attribute.name !== 'class')
					readings.push({
						path,
						property: attribute.name,
						value: this.#attribute(attribute.name, attribute.value),
					})
			}
			if (element.scrollTop || element.scrollLeft)
				readings.push({
					path,
					property: 'scroll',
					value: `${element.scrollTop},${element.scrollLeft}`,
				})
		}
		// Chromium clears focus from an element that stopped rendering in a later task, so the reading settles it.
		const active = this.#root.ownerDocument.activeElement
		readings.push({
			path: '$',
			property: 'focus',
			value: this.#path(
				active && active.getClientRects().length === 0 ? this.#root.ownerDocument.body : active,
			),
		})
		readings.push(...extra)
		this.#checkpoints.push({ label, readings })
		this.#mutations = []
		this.#events = []
	}

	/** Disconnects observation and releases listeners, including detached hosts. */
	destroy(): void {
		this.#observer.disconnect()
		for (const node of this.#nodes)
			for (const name of ORACLE_EVENTS) node.removeEventListener(name, this, true)
		this.#nodes.clear()
	}

	#element(node: Node): Element {
		const realm = requireValue(node.ownerDocument?.defaultView)
		if (!(node instanceof realm.Element)) throw new Error('Expected an element')
		return node
	}

	#path(value: unknown): string {
		const realm = requireValue(this.#root.ownerDocument.defaultView)
		if (!(value instanceof realm.Node)) return '<absent>'
		const known = this.#paths.get(value)
		if (known !== undefined) return known
		const parent = value.parentNode
		const peers = parent
			? Array.from(parent.childNodes).filter((node) => node.nodeName === value.nodeName)
			: []
		const path = `${parent ? this.#path(parent) : '<detached>'}/${value.nodeName.toLowerCase()}[${peers.findIndex((node) => node === value) + 1}]`
		this.#paths.set(value, path)
		return path
	}

	#watch(element: Element): void {
		for (const node of [element, ...element.querySelectorAll('*')]) {
			if (this.#nodes.has(node)) continue
			this.#path(node)
			this.#nodes.add(node)
			for (const name of ORACLE_EVENTS) node.addEventListener(name, this, true)
		}
	}

	#collect(records: readonly MutationRecord[]): void {
		this.#mutations.push(...records)
		for (const record of records) {
			for (const node of [...record.addedNodes, ...record.removedNodes]) {
				if (!this.#paths.has(node)) {
					const siblings = Array.from(record.target.childNodes).filter(
						(sibling) => sibling.nodeName === node.nodeName,
					)
					this.#paths.set(
						node,
						`${this.#path(record.target)}/${node.nodeName.toLowerCase()}[${
							Math.max(
								0,
								siblings.findIndex((sibling) => sibling === node),
							) + 1
						}]`,
					)
				}
				if (node.nodeType === Node.ELEMENT_NODE) this.#watch(this.#element(node))
			}
		}
	}

	#relationships(): void {
		for (const node of this.#nodes) {
			for (const name of ['aria-describedby', 'aria-labelledby', 'aria-controls', 'for']) {
				const values = node.getAttribute(name)?.split(/\s+/u) ?? []
				for (const [index, id] of values.entries()) {
					if (Array.from(this.#nodes).some((candidate) => candidate.id === id))
						this.#tokens.set(id, `@${this.#path(node)}:${name}[${index}]`)
				}
			}
		}
	}

	#attribute(name: string, value: string | null): string | undefined {
		if (value === null) return undefined
		if (name === 'class') return JSON.stringify(value.split(/\s+/u).filter(Boolean).sort())
		if (name === 'style') {
			const style = this.#root.ownerDocument.createElement('div').style
			style.cssText = value
			return JSON.stringify(
				Array.from(style)
					.sort()
					.map((property) => [
						property,
						style.getPropertyValue(property),
						style.getPropertyPriority(property),
					]),
			)
		}
		if (
			[
				'id',
				'for',
				'aria-activedescendant',
				'aria-controls',
				'aria-describedby',
				'aria-details',
				'aria-errormessage',
				'aria-flowto',
				'aria-labelledby',
				'aria-owns',
			].includes(name)
		)
			return value
				.split(/\s+/u)
				.map((part) => this.#tokens.get(part) ?? part)
				.join(' ')
		return value
	}
}

/** Records a scenario and always disconnects its observers and listeners.
 * @param root - The subtree owning fixture markup and DOM writes.
 * @param run - Scenario receiving a synchronous checkpoint callback.
 * @returns Checkpoints in their recorded order.
 */
export async function recordTranscript(
	root: HTMLElement,
	run: (
		checkpoint: (label: string, extra?: readonly TranscriptReading[]) => void,
	) => void | Promise<void>,
): Promise<readonly TranscriptCheckpoint[]> {
	const recorder = new TranscriptRecorder(root)
	try {
		await run((label, extra) => recorder.checkpoint(label, extra))
		return recorder.checkpoints
	} finally {
		recorder.destroy()
	}
}

/** Checks whether a value is a positive integer viewport dimension.
 * @param value - Candidate step argument.
 * @returns `true` for a positive integer.
 */
export function isDimension(value: unknown): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value > 0
}

/** Drives matching synthetic input, real Tab traversal, viewport changes, and calls against either implementation.
 * @param target - Observed root and family method driver.
 * @param steps - Actions; until subscribes before input and names the completion wire event.
 * @returns Transcript labeled by one-based step index and action.
 */
export async function runSteps(
	target: StepTarget,
	steps: readonly OracleStep[],
): Promise<readonly TranscriptCheckpoint[]> {
	return recordTranscript(target.root, async (checkpoint) => {
		for (const [index, step] of steps.entries()) {
			const element = step.selector
				? requireValue(
						target.root.querySelector<HTMLElement>(step.selector),
						`Missing step target ${step.selector}`,
					)
				: target.root
			const controller = new AbortController()
			const completion = step.until
				? waitForEvent<readonly [Event]>(
						(listener) => {
							const name = requireValue(step.until)
							target.root.addEventListener(name, listener, true)
							// A completion dispatched on a removed host no longer bubbles to root.
							const host = step.host
								? requireValue(
										target.root.querySelector<HTMLElement>(step.host),
										`Missing step host ${step.host}`,
									)
								: element.closest('.alert')
							host?.addEventListener(name, listener, true)
							return () => {
								target.root.removeEventListener(name, listener, true)
								host?.removeEventListener(name, listener, true)
							}
						},
						step.until,
						{ signal: controller.signal },
					)
				: undefined
			const extra: TranscriptReading[] = []
			try {
				switch (step.action) {
					case 'click':
						for (const name of ['pointerdown', 'mousedown'])
							element.dispatchEvent(createPointerEvent(name))
						element.focus()
						for (const name of ['pointerup', 'mouseup'])
							element.dispatchEvent(createPointerEvent(name))
						extra.push({
							path: '$',
							property: 'prevented',
							value: String(!element.dispatchEvent(createPointerEvent('click'))),
						})
						break
					case 'hover':
						for (const name of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter'])
							element.dispatchEvent(createPointerEvent(name, { bubbles: name.endsWith('over') }))
						break
					case 'focus':
						element.focus()
						break
					case 'tab':
						element.ownerDocument.defaultView?.focus()
						if (step.selector) element.focus()
						await userEvent.tab({ shift: step.key === 'Shift' })
						break
					case 'key':
						element.focus()
						for (const name of ['keydown', 'keyup'])
							element.dispatchEvent(createKeyboardEvent(name, { key: requireValue(step.key) }))
						break
					case 'scroll': {
						const [top = 0, left = 0] = step.arguments ?? []
						if (typeof top !== 'number' || typeof left !== 'number')
							throw new Error('Scroll arguments must be numbers')
						element.scrollTo({ top, left, behavior: 'instant' })
						break
					}
					case 'call':
						await target.call(element, requireValue(step.method), step.arguments ?? [])
						break
					case 'resize': {
						const [width, height] = step.arguments ?? []
						if (!isDimension(width) || !isDimension(height))
							throw new Error('Resize arguments must be positive integer dimensions')
						if (!target.resize) throw new Error('Missing viewport resize driver')
						await target.resize(width, height)
						break
					}
				}
				if (completion) await completion
				else await waitForDelay(0)
				checkpoint(`${index + 1}:${step.action}`, extra)
			} finally {
				controller.abort()
				await completion?.catch(() => undefined)
			}
		}
	})
}

/** Compares observations and requires every departure to witness both declared values.
 * @param expected - Bootstrap checkpoints.
 * @param actual - Engine checkpoints.
 * @param departures - Rows whose scenario is the checkpoint label and path is node::property.
 * @returns Ordered differences, including orphan rows, and the unused departure rows.
 */
export function compareTranscripts(
	expected: readonly TranscriptCheckpoint[],
	actual: readonly TranscriptCheckpoint[],
	departures: readonly EngineDeparture[],
) {
	const differences: TranscriptDifference[] = []
	const matched = new Set<EngineDeparture>()
	for (let index = 0; index < Math.max(expected.length, actual.length); index++) {
		const left = expected[index]
		const right = actual[index]
		const checkpoint = left?.label ?? requireValue(right).label
		if (left?.label !== right?.label)
			differences.push({
				checkpoint,
				path: '$',
				property: 'checkpoint',
				expected: left?.label,
				actual: right?.label,
			})
		const keys = new Set(
			[...(left?.readings ?? []), ...(right?.readings ?? [])].map((reading) =>
				JSON.stringify([reading.path, reading.property]),
			),
		)
		for (const key of keys) {
			const before = left?.readings.find(
				(reading) => JSON.stringify([reading.path, reading.property]) === key,
			)
			const after = right?.readings.find(
				(reading) => JSON.stringify([reading.path, reading.property]) === key,
			)
			if (before?.value === after?.value && Boolean(before) === Boolean(after)) continue
			const reading = requireValue(before ?? after)
			const row = departures.find(
				(departure) =>
					!matched.has(departure) &&
					departure.scenario === checkpoint &&
					departure.path === `${reading.path}::${reading.property}` &&
					departure.bootstrap === (before?.value ?? '<absent>') &&
					departure.engine === (after?.value ?? '<absent>'),
			)
			if (row) matched.add(row)
			else
				differences.push({
					checkpoint,
					path: reading.path,
					property: reading.property,
					expected: before?.value,
					actual: after?.value,
				})
		}
	}
	const unused = departures.filter((row) => !matched.has(row))
	for (const row of unused)
		differences.push({
			checkpoint: row.scenario,
			path: row.path,
			property: 'departure',
			expected: row.bootstrap,
			actual: undefined,
		})
	return { differences: Object.freeze(differences), unused: Object.freeze(unused) }
}

/** Builds a real abortable DOM lifetime at the plugin factory boundary.
 * @param element - Host whose listeners the lifetime owns.
 * @returns A component contract that releases its native event listener on destroy.
 */
export function buildComponentLifetime(element: HTMLElement): ComponentInterface {
	const controller = new AbortController()
	element.addEventListener('mechanics-lifetime', (event) => event.preventDefault(), {
		signal: controller.signal,
	})
	return {
		element,
		get destroyed() {
			return controller.signal.aborted
		},
		destroy() {
			controller.abort()
		},
	}
}

/** Builds a factory-boundary recorder without implementing plugin behavior.
 * @returns The adapter and records of creation, dispatch, and dropdown clearing.
 */
export function buildEngineAdapter() {
	const creations = createRecorder<readonly [HTMLElement, EngineScopeInterface]>()
	const dispatches = createRecorder<readonly [ComponentInterface, EngineInteraction]>()
	const clears = createRecorder<readonly [Event, EngineScopeInterface]>()
	const adapter = Object.freeze<EngineAdapter>({
		create(element, owner) {
			creations.handler(element, owner)
			return buildComponentLifetime(element)
		},
		dispatch: dispatches.handler,
		clear: clears.handler,
	})
	return { adapter, creations, dispatches, clears }
}

/** Builds identical carousel markup with controls, indicators, and visible item content. */
export function buildCarousel(animated = true, count = 3) {
	const element = build('div', { attributes: { id: 'fixture' } })
	const host = build('div', {
		classes: animated ? 'carousel slide' : 'carousel',
		attributes: { id: 'carousel', tabindex: '0' },
	})
	const indicators = build('div', { classes: 'carousel-indicators' })
	const inner = build('div', { classes: 'carousel-inner' })
	for (let index = 0; index < count; index++) {
		indicators.append(
			build('button', {
				classes: index === 0 ? 'active' : '',
				attributes: {
					'data-bs-target': '#carousel',
					'data-bs-slide-to': String(index),
					...(index === 0 ? { 'aria-current': 'true' } : {}),
				},
				text: String(index),
			}),
		)
		inner.append(
			build('div', {
				classes: index === 0 ? 'carousel-item active' : 'carousel-item',
				attributes: { style: 'height:80px' },
				text: `Panel ${index}`,
			}),
		)
	}
	if (count) host.append(indicators)
	host.append(inner, build('input'), build('textarea'))
	element.append(
		host,
		build('a', {
			attributes: { href: '#carousel', 'data-bs-slide': 'next', id: 'next' },
			text: 'Next',
		}),
		build('a', {
			attributes: { href: '#carousel', 'data-bs-slide': 'prev', id: 'previous' },
			text: 'Previous',
		}),
	)
	return { element, host, markup: element.outerHTML }
}
