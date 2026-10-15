import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	clickAccessible,
	hoverAccessible,
	pressKeys,
	readStyle,
	traverseAccessible,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { ENGINE_ROWS } from '../../../../app/browser/constants.js'
import {
	COMPONENT_WAIT,
	buildShowcase,
	destroyShowcase,
	enterShowcaseRegion,
	parkShowcasePointer,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOK = Object.freeze([
	'color',
	'background-color',
	'font-weight',
	'border-bottom-color',
	'border-top-color',
])

/** Reads an element of the mounted showcase by id. */
function readElement(id: string): HTMLElement {
	return requireValue(document.getElementById(id))
}

/** Reads the first button inside a scope whose text is the given name. */
function readButton(scope: HTMLElement, name: string): HTMLElement {
	return requireValue(
		[...scope.querySelectorAll<HTMLElement>('button')].find(
			(button) => button.textContent.trim() === name,
		),
	)
}

/** Reads the menu that sits beside a dropdown toggle. */
function readMenu(toggle: HTMLElement): HTMLElement {
	return requireValue(
		toggle.parentElement?.querySelector<HTMLElement>('.dropdown-menu') ?? undefined,
	)
}

/** Reports whether an overlay is open and has finished sliding or fading in. */
function readShown(element: HTMLElement): boolean {
	return (
		element.classList.contains('show') &&
		!element.classList.contains('showing') &&
		!element.classList.contains('hiding')
	)
}

/** Reads the backdrop the engine inserted; a static preview draws its own with `position-absolute`. */
function readBackdrop(): HTMLElement | undefined {
	return (
		document.querySelector<HTMLElement>(
			'.modal-backdrop:not(.position-absolute), .offcanvas-backdrop:not(.position-absolute)',
		) ?? undefined
	)
}

/** Reports whether the page body is locked against scrolling. */
function readLocked(): boolean {
	return document.body.style.overflow === 'hidden'
}

/** Reads the tip or popover panel that a trigger names as its description. */
function readPanel(trigger: HTMLElement): HTMLElement | undefined {
	const id = trigger.getAttribute('aria-describedby')
	return id === null ? undefined : (document.getElementById(id) ?? undefined)
}

/** Reads the text of the active slide of a carousel. */
function readSlide(carousel: HTMLElement): string {
	return requireValue(carousel.querySelector('.carousel-item.active')).textContent.trim()
}

/** Joins the resolved properties that tell a current mark from its siblings. */
function readLook(element: Element): string {
	return LOOK.map((property) => readStyle(element, property)).join('|')
}

/** Reads the siblings of a mark that share its selector and carry no `aria-current`. */
function readOthers(mark: HTMLElement, selector: string): readonly Element[] {
	const group = requireValue(mark.parentElement?.parentElement ?? undefined)
	return [...group.querySelectorAll(selector)].filter(
		(other) => other !== mark && !other.hasAttribute('aria-current'),
	)
}

/** Opens a dropdown through its toggle and waits for the engine to mark it expanded. */
async function openMenu(name: string, toggle: HTMLElement): Promise<void> {
	await clickAccessible('button', name)
	await waitForCondition(
		`${name} opens`,
		() => toggle.getAttribute('aria-expanded') === 'true',
		COMPONENT_WAIT,
	)
}

/** Closes the open dropdown with Escape from its toggle and waits for the engine to collapse it. */
async function closeMenu(toggle: HTMLElement): Promise<void> {
	toggle.focus()
	await pressKeys('{Escape}')
	await waitForCondition(
		'the menu closes',
		() => toggle.getAttribute('aria-expanded') === 'false',
		COMPONENT_WAIT,
	)
}

/** Clicks the center of an element with the pointer. */
async function clickElement(element: HTMLElement): Promise<void> {
	await page.elementLocator(element).click({ timeout: COMPONENT_WAIT.budget })
}

/** Waits for an overlay to finish opening and, when it takes focus, to hold it. */
async function waitForOpen(element: HTMLElement, focused: boolean): Promise<void> {
	await waitForCondition(
		`${element.id} opens`,
		() => readShown(element) && (!focused || element.contains(document.activeElement)),
		COMPONENT_WAIT,
	)
	await waitForAnimations(document.body, COMPONENT_WAIT)
}

/** Waits for an overlay to lose `show` and for its backdrop to leave. */
async function waitForClosed(element: HTMLElement): Promise<void> {
	await waitForCondition(
		`${element.id} closes`,
		() => !element.classList.contains('show') && readBackdrop() === undefined,
		COMPONENT_WAIT,
	)
}

/** Waits for a hovered or clicked trigger to name a shown panel and returns it. */
async function waitForPanel(trigger: HTMLElement): Promise<HTMLElement> {
	await waitForCondition(
		`the panel of ${trigger.textContent.trim()} shows`,
		() => readPanel(trigger)?.classList.contains('show') === true,
		{ budget: 5000 },
	)
	return requireValue(readPanel(trigger))
}

/** Waits for a trigger to drop its panel. */
async function waitForNoPanel(trigger: HTMLElement): Promise<void> {
	await waitForCondition(
		`the panel of ${trigger.textContent.trim()} goes`,
		() => readPanel(trigger) === undefined,
		{ budget: 5000 },
	)
}

beforeEach(async () => {
	await page.viewport(1280, 800)
})

afterEach(async () => {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
	await page.viewport(VIEWPORT.width, VIEWPORT.height)
})

describe('component Options figures', () => {
	it('applies each Dropdown option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Dropdowns')
		const heading = readElement('dropdowns-options-title')
		const outside = readElement('dropdowns-options-outside')
		await openMenu('Close outside', outside)
		// The engine writes the side the menu resolved to.
		expect(readMenu(outside).getAttribute('data-popper-placement')).toMatch(/^bottom/u)
		await clickAccessible('button', 'Pin column')
		await waitForDelay(150)
		expect(outside.getAttribute('aria-expanded')).toBe('true')
		await clickElement(heading)
		await waitForCondition(
			'a click elsewhere closes the menu',
			() => outside.getAttribute('aria-expanded') === 'false',
			COMPONENT_WAIT,
		)

		const inside = readElement('dropdowns-options-inside')
		await openMenu('Close inside', inside)
		await clickElement(heading)
		await waitForDelay(150)
		expect(inside.getAttribute('aria-expanded')).toBe('true')
		await clickAccessible('button', 'Sort ascending')
		await waitForCondition(
			'an item closes the menu',
			() => inside.getAttribute('aria-expanded') === 'false',
			COMPONENT_WAIT,
		)

		const manual = readElement('dropdowns-options-manual')
		await openMenu('Close manually', manual)
		await clickAccessible('button', 'Compact rows')
		await clickElement(heading)
		await waitForDelay(150)
		expect(manual.getAttribute('aria-expanded')).toBe('true')
		await closeMenu(manual)

		const fixed = readElement('dropdowns-options-static')
		await openMenu('Static display', fixed)
		expect(readMenu(fixed).getAttribute('data-bs-popper')).toBe('static')
		await closeMenu(fixed)

		const offset = readElement('dropdowns-options-offset')
		await openMenu('Offset 24', offset)
		const gap = readMenu(offset).getBoundingClientRect().top - offset.getBoundingClientRect().bottom
		expect(Math.abs(gap - 24)).toBeLessThanOrEqual(1)
		await closeMenu(offset)

		const reference = readElement('dropdowns-options-reference')
		await openMenu('Menu aligned to the group', reference)
		const group = requireValue(reference.parentElement)
		const menu = readMenu(reference).getBoundingClientRect()
		expect(Math.abs(menu.left - group.getBoundingClientRect().left)).toBeLessThanOrEqual(1)
		expect(
			reference.getBoundingClientRect().left - group.getBoundingClientRect().left,
		).toBeGreaterThan(20)
		await closeMenu(reference)

		const boundary = readElement('dropdowns-options-boundary')
		await openMenu('Figure boundary', boundary)
		expect(readMenu(boundary).getBoundingClientRect().right).toBeLessThanOrEqual(
			readElement('dropdowns-options-body').getBoundingClientRect().right + 1,
		)
		await closeMenu(boundary)

		const popper = readElement('dropdowns-options-popper')
		await openMenu('Popper placement', popper)
		expect(readMenu(popper).getBoundingClientRect().bottom).toBeLessThanOrEqual(
			popper.getBoundingClientRect().top + 1,
		)
		await closeMenu(popper)
	}, 60_000)

	it('applies each Offcanvas option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Offcanvas')

		const scrolling = readElement('offcanvas-options-scroll')
		await clickAccessible('button', 'Scrolling page')
		await waitForOpen(scrolling, false)
		expect(readLocked()).toBe(false)
		expect(readBackdrop()).toBeDefined()
		await clickElement(requireValue(scrolling.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(scrolling)

		const bare = readElement('offcanvas-options-none')
		await clickAccessible('button', 'No backdrop')
		await waitForOpen(bare, false)
		expect(readBackdrop()).toBeUndefined()
		await clickElement(requireValue(bare.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(bare)

		const fixed = readElement('offcanvas-options-static')
		await clickAccessible('button', 'Static backdrop')
		await waitForOpen(fixed, false)
		await clickElement(requireValue(readBackdrop()))
		await waitForDelay(400)
		expect(readShown(fixed)).toBe(true)
		await clickElement(requireValue(fixed.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(fixed)

		const silent = readElement('offcanvas-options-keyboard')
		await clickAccessible('button', 'Escape ignored')
		await waitForOpen(silent, true)
		await pressKeys('{Escape}')
		await waitForDelay(400)
		expect(readShown(silent)).toBe(true)
		await clickElement(requireValue(silent.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(silent)
	}, 60_000)

	it('applies each Carousel option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Carousel')
		const ride = readElement('carousel-options-ride')
		expect(readSlide(ride)).toBe('Stage 1 of 3')
		await waitForDelay(1800)
		// A carousel that rides on interaction moves nothing before one.
		expect(readSlide(ride)).toBe('Stage 1 of 3')
		await clickAccessible('button', 'Next stage')
		await waitForCondition(
			'the carousel reaches its last stage by itself',
			() => readSlide(ride) === 'Stage 3 of 3',
			{ budget: 8000 },
		)
		await waitForDelay(2400)
		// Without wrapping, cycling stops at the last stage.
		expect(readSlide(ride)).toBe('Stage 3 of 3')

		// A carousel answers its keys once an interaction has constructed it.
		const plain = readElement('carousel-slides')
		await clickAccessible('button', 'Next route')
		await waitForCondition(
			'the control moves the default carousel',
			() => readSlide(plain).startsWith('Valley route'),
			COMPONENT_WAIT,
		)
		requireValue(plain.querySelector<HTMLElement>('.carousel-control-next')).focus()
		await pressKeys('{ArrowRight}')
		await waitForCondition(
			'the arrow key moves the default carousel',
			() => readSlide(plain).startsWith('Lakeside route'),
			COMPONENT_WAIT,
		)

		const inert = readElement('carousel-options-inert')
		await clickAccessible('button', 'Next gate')
		await waitForCondition(
			'the control moves the keyless carousel',
			() => readSlide(inert) === 'Gate B',
			COMPONENT_WAIT,
		)
		requireValue(inert.querySelector<HTMLElement>('.carousel-control-next')).focus()
		await pressKeys('{ArrowLeft}')
		await waitForDelay(900)
		expect(readSlide(inert)).toBe('Gate B')
	}, 60_000)

	it('opens the Modal without moving focus when its Options figure turns focus off', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const opener = readElement('modal-options-opener')
		const modal = readElement('modal-options-focus')
		await clickAccessible('button', 'Open without moving focus')
		await waitForOpen(modal, false)
		expect(document.activeElement).toBe(opener)
		await clickElement(requireValue(modal.querySelector<HTMLElement>('.btn-close')))
		await waitForClosed(modal)
	}, 60_000)

	it('applies each Tooltip option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Tooltips')
		const body = readElement('tooltips-options-body')

		const html = readButton(body, 'HTML content')
		await hoverAccessible('button', 'HTML content')
		expect((await waitForPanel(html)).querySelector('strong')?.textContent).toBe('first')
		await parkShowcasePointer()
		await waitForNoPanel(html)

		const sanitized = readButton(body, 'Sanitized HTML')
		await hoverAccessible('button', 'Sanitized HTML')
		const clean = await waitForPanel(sanitized)
		expect(clean.querySelector('em')?.textContent).toBe('text')
		expect(clean.querySelector('button')).toBeNull()
		expect(clean.textContent).not.toContain('Removed control')
		await parkShowcasePointer()
		await waitForNoPanel(sanitized)

		const container = readButton(body, 'Container')
		await hoverAccessible('button', 'Container')
		expect((await waitForPanel(container)).parentElement).toBe(body)
		await parkShowcasePointer()
		await waitForNoPanel(container)

		const delay = readButton(body, 'Delay')
		await hoverAccessible('button', 'Delay')
		await waitForDelay(200)
		expect(readPanel(delay)).toBeUndefined()
		await waitForPanel(delay)
		await parkShowcasePointer()
		await waitForNoPanel(delay)

		const click = readButton(body, 'Click trigger')
		await hoverAccessible('button', 'Click trigger')
		await waitForDelay(500)
		expect(readPanel(click)).toBeUndefined()
		await clickAccessible('button', 'Click trigger')
		await waitForPanel(click)
		await clickAccessible('button', 'Click trigger')
		await parkShowcasePointer()
		await waitForNoPanel(click)

		const custom = readButton(body, 'Custom class')
		await hoverAccessible('button', 'Custom class')
		const bold = await waitForPanel(custom)
		expect(bold.classList.contains('fw-bold')).toBe(true)
		expect(Number(readStyle(bold, 'font-weight'))).toBeGreaterThanOrEqual(700)
		await parkShowcasePointer()
		await waitForNoPanel(custom)

		const first = readButton(body, 'Delegated first')
		await hoverAccessible('button', 'Delegated first')
		expect((await waitForPanel(first)).textContent).toContain('Opened for the first child')
		await parkShowcasePointer()
		await waitForNoPanel(first)
	}, 60_000)

	it('applies each Popover option its Options figure sets', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Popovers')
		const body = readElement('popovers-options-body')

		const html = readButton(body, 'HTML content')
		await clickAccessible('button', 'HTML content')
		const rich = await waitForPanel(html)
		expect(rich.querySelector('.popover-header em')?.textContent).toBe('freight')
		expect(rich.querySelector('.popover-body strong')?.textContent).toBe('first')
		await clickAccessible('button', 'HTML content')
		await waitForNoPanel(html)

		const sanitized = readButton(body, 'Sanitized HTML')
		await clickAccessible('button', 'Sanitized HTML')
		const clean = await waitForPanel(sanitized)
		expect(clean.querySelector('.popover-body em')?.textContent).toBe('text')
		expect(clean.querySelector('button')).toBeNull()
		await clickAccessible('button', 'Sanitized HTML')
		await waitForNoPanel(sanitized)

		const container = readButton(body, 'Container')
		await clickAccessible('button', 'Container')
		expect((await waitForPanel(container)).parentElement).toBe(body)
		await clickAccessible('button', 'Container')
		await waitForNoPanel(container)

		// The hover and focus trigger replaces the click trigger and waits out its delay.
		const hover = readButton(body, 'Hover trigger and delay')
		await hoverAccessible('button', 'Hover trigger and delay')
		await waitForDelay(200)
		expect(readPanel(hover)).toBeUndefined()
		await waitForPanel(hover)
		await parkShowcasePointer()
		await waitForNoPanel(hover)

		const custom = readButton(body, 'Custom class')
		await clickAccessible('button', 'Custom class')
		expect((await waitForPanel(custom)).classList.contains('fw-bold')).toBe(true)
		await clickAccessible('button', 'Custom class')
		await waitForNoPanel(custom)

		const first = readButton(body, 'Delegated first')
		await clickAccessible('button', 'Delegated first')
		expect((await waitForPanel(first)).textContent).toContain('Opened for the first child.')
		await clickAccessible('button', 'Delegated first')
		await waitForNoPanel(first)
	}, 60_000)
})

describe('focus management figures', () => {
	it('returns focus from a menu only where the attribute asks for it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const plain = readElement('overlay-focus-plain')
		await openMenu('Default menu', plain)
		await clickAccessible('button', 'Choose Rotterdam')
		await waitForCondition(
			'the default menu closes',
			() => plain.getAttribute('aria-expanded') === 'false',
			COMPONENT_WAIT,
		)
		expect(document.activeElement).not.toBe(plain)
		const returning = readElement('overlay-focus-returning')
		await openMenu('Returning menu', returning)
		await clickAccessible('button', 'Choose Hamburg')
		await waitForCondition(
			'focus returns to the toggle',
			() => document.activeElement === returning,
			COMPONENT_WAIT,
		)
	}, 60_000)

	it('returns focus to the opener of a dialog and a panel that name it', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const dialog = readElement('overlay-focus-dialog')
		const dialogOpener = readElement('overlay-focus-dialog-opener')
		await clickAccessible('button', 'Open a returning dialog')
		await waitForOpen(dialog, true)
		await pressKeys('{Escape}')
		await waitForClosed(dialog)
		expect(document.activeElement).toBe(dialogOpener)
		const panel = readElement('overlay-focus-panel')
		const panelOpener = readElement('overlay-focus-panel-opener')
		await clickAccessible('button', 'Open a returning panel')
		await waitForOpen(panel, true)
		await pressKeys('{Escape}')
		await waitForClosed(panel)
		expect(document.activeElement).toBe(panelOpener)
	}, 60_000)

	it('keeps Tab inside an open dialog in both directions', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const dialog = readElement('overlay-focus-trap-dialog')
		await clickAccessible('button', 'Open a trapping dialog')
		await waitForOpen(dialog, true)
		const seen = new Set<Element>()
		for (let step = 0; step < 6; step += 1) {
			await pressKeys('{Tab}')
			expect(dialog.contains(document.activeElement)).toBe(true)
			if (document.activeElement !== null) seen.add(document.activeElement)
		}
		// The close button, the field, Cancel, and Save take focus before the trap wraps.
		expect(seen.size).toBe(4)
		await pressKeys('{Shift>}{Tab}{/Shift}')
		expect(dialog.contains(document.activeElement)).toBe(true)
		await pressKeys('{Escape}')
		await waitForClosed(dialog)
	}, 60_000)

	it('holds a popover open while the pointer is over it and dismisses it with Escape', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Focus management')
		const trigger = readElement('overlay-focus-popover-trigger')
		await hoverAccessible('button', 'Draft storage details')
		const panel = await waitForPanel(trigger)
		await page.elementLocator(panel).hover()
		await waitForDelay(500)
		expect(readPanel(trigger)).toBe(panel)
		await pressKeys('{Escape}')
		await waitForNoPanel(trigger)
		await traverseAccessible('Draft storage details')
		expect(document.activeElement).toBe(trigger)
	}, 60_000)
})

describe('state class figures', () => {
	it('lists the engine modules that write inline values and draws the three unstyled classes', async () => {
		await buildShowcase()
		await enterShowcaseRegion('State classes')
		const modules = [...document.querySelectorAll('[aria-label="Engine modules"] tbody th')].map(
			(cell) => cell.textContent,
		)
		expect(modules).toStrictEqual(ENGINE_ROWS.map((row) => row.module))
		expect(modules.slice(-3)).toStrictEqual(['Lock', 'Placement', 'Hold'])
		const region = readElement('engine-states')
		const body = requireValue(region.querySelector('.modal-open'))
		expect(getComputedStyle(body).display).toBe('block')
		const toast = requireValue(region.querySelector('.toast.hide'))
		expect(getComputedStyle(toast).display).toBe('none')
		const carousel = requireValue(region.querySelector('.carousel.slide'))
		expect(carousel.hasAttribute('data-bs-ride')).toBe(false)
	}, 60_000)

	it('writes scroll compensation while a dialog shows and restores it after', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const dialog = readElement('modal-live-archive')
		await clickAccessible('button', 'Open the archive dialog')
		await waitForOpen(dialog, true)
		expect(document.body.classList.contains('modal-open')).toBe(true)
		expect(readLocked()).toBe(true)
		await pressKeys('{Escape}')
		await waitForClosed(dialog)
		expect(document.body.classList.contains('modal-open')).toBe(false)
		expect(readLocked()).toBe(false)
	}, 60_000)
})

describe('current mark figures', () => {
	it.each([
		['Navs and tabs', 'navs-tabs-current', '.nav-link'],
		['Pagination', 'pagination-current', '.page-link'],
		['Navbar', 'navbar-current', '.nav-link'],
		['List group', 'list-group-current', '.list-group-item'],
	])(
		'paints the current mark of %s from aria-current alone',
		async (title, id, selector) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const figure = readElement(id)
			expect(figure.querySelectorAll('.active')).toHaveLength(0)
			const marks = [...figure.querySelectorAll<HTMLElement>(`${selector}[aria-current]`)]
			expect(marks.length).toBeGreaterThan(0)
			for (const mark of marks) {
				const others = readOthers(mark, selector)
				expect(others.length).toBeGreaterThan(0)
				expect(others.map(readLook)).not.toContain(readLook(mark))
			}
		},
		60_000,
	)
})
