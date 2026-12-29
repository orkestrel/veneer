import insets from '../../../src/styles/components/_insets.scss?inline'
import composable from '../../../src/styles/composables/_sticky.scss?inline'
import modifiers from '../../../src/styles/modifiers/_sticky.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, render, waitForFrame } from '@orkestrel/test/browser'
import {
	VeneerRegistry,
	VeneerSticky,
	createVeneer,
	createVeneerSticky,
	createVeneerStickyPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'

const teardown = createTeardown()
const NAME = TOKEN_NAMES.veneer.sticky.size

describe('sticky size', () => {
	// Each case leaves the root's inline style as it found it.
	beforeEach(() => {
		const prior = document.documentElement.getAttribute('style')
		teardown.add(() => {
			if (prior === null) document.documentElement.removeAttribute('style')
			else document.documentElement.setAttribute('style', prior)
		})
	})
	afterEach(() => teardown.destroy())

	it('writes the part height on the root in its own task, before it observes, and follows each size change', async () => {
		const root = document.documentElement
		root.style.removeProperty(NAME)
		const fixture = render(
			`<div ${ATTRIBUTE_NAMES.veneer.sticky.host} style="position: fixed; top: 0; left: 0; right: 0; height: 40px"></div>`,
		)
		teardown.add(() => fixture.remove())
		const part = requireValue(fixture.querySelector<HTMLElement>('[data-vn-sticky]'))
		const sticky = createVeneerSticky(part)
		teardown.add(() => sticky.destroy())
		// No observer callback has run yet, so this reading is the construction measure.
		const measured = [root.style.getPropertyValue(NAME), sticky.size]
		expect(measured).toEqual(['40px', 40])
		expect(createVeneerSticky(part)).toBe(sticky)
		const readings = [measured]
		for (const height of [79, 118, 157, 40]) {
			part.style.height = `${height}px`
			await waitForCondition(`the root carries ${height}px`, () => sticky.size === height)
			readings.push([root.style.getPropertyValue(NAME), sticky.size])
		}
		expect(readings).toEqual([
			['40px', 40],
			['79px', 79],
			['118px', 118],
			['157px', 157],
			['40px', 40],
		])
		sticky.destroy()
		expect(root.style.getPropertyValue(NAME)).toBe('')
		expect(sticky.destroyed).toBe(true)
		expect(sticky.size).toBe(40)
		// Control: a size change after teardown writes nothing.
		part.style.height = '90px'
		await waitForFrame()
		await waitForFrame()
		expect([root.style.getPropertyValue(NAME), sticky.size]).toEqual(['', 40])
	})

	it('starts the content at the foot of the host, sticks a part there, from lg up for the lg class, and lands a link target clear of it', async () => {
		const original = { width: innerWidth, height: innerHeight, address: location.href }
		const sheets = [composable, modifiers].map((text) => adoptSheet(text))
		const fixture = render(
			'<header data-vn-sticky style="position: fixed; top: 0; left: 0; right: 0; height: 43px"></header>' +
				'<main class="sticky-offset"><a href="#sticky-docks">Docks</a>' +
				'<p class="sticky-below">Gate</p><p class="sticky-lg-below">Yard</p>' +
				'<div style="height: 1200px"></div><h2 class="sticky-target" id="sticky-docks">Docks</h2>' +
				'<div style="height: 3000px"></div></main>',
		)
		document.body.prepend(fixture)
		teardown.add(async () => {
			fixture.remove()
			for (const adopted of sheets) adopted.release()
			history.replaceState(history.state, '', original.address)
			scrollTo({ top: 0, behavior: 'instant' })
			await page.viewport(original.width, original.height)
		})
		const sticky = createVeneerSticky(requireValue(fixture.querySelector('header')))
		teardown.add(() => sticky.destroy())
		const [content, link, below, wide, target] = [
			'main',
			'a',
			'.sticky-below',
			'.sticky-lg-below',
			'#sticky-docks',
		].map((selector) => requireValue(fixture.querySelector<HTMLElement>(selector)))
		const readings: unknown[] = []
		for (const width of [1280, 390]) {
			await page.viewport(width, 800)
			scrollTo({ top: 0, behavior: 'instant' })
			const start = content?.getBoundingClientRect().top
			await userEvent.click(requireValue(link))
			await waitForCondition('the page scrolls to the target', () => scrollY > 0)
			readings.push([
				start,
				below?.getBoundingClientRect().top,
				wide?.getBoundingClientRect().top === 43,
				requireValue(target).getBoundingClientRect().top > 43,
			])
			history.replaceState(history.state, '', original.address)
		}
		expect(readings).toStrictEqual([
			[43, 43, true, true],
			[43, 43, false, true],
		])
	})

	it("restores the root's authored size on destroy and leaves the hold to its parent", () => {
		const root = document.documentElement
		root.style.setProperty(NAME, '7px')
		const fixture = render('<header style="height: 52px"></header>')
		teardown.add(() => fixture.remove())
		const part = requireValue(fixture.querySelector<HTMLElement>('header'))
		const sticky = createVeneerSticky(part)
		const hold = sticky.hold
		expect(root.style.getPropertyValue(NAME)).toBe('52px')
		sticky.destroy()
		sticky.destroy()
		expect(sticky.hold).toBe(hold)
		expect(root.style.getPropertyValue(NAME)).toBe('7px')
		expect(new VeneerRegistry(document).component(createVeneerStickyPlugin(), part)).toBe(undefined)
	})

	it('adopts a marked part when a scope boots its plugin and leaves an unmarked part alone', () => {
		const fixture = render(
			`<div data-marked ${ATTRIBUTE_NAMES.veneer.sticky.host} style="height: 31px"></div><div data-unmarked style="height: 12px"></div>`,
		)
		teardown.add(() => fixture.remove())
		const scope = createVeneer(fixture, { plugins: [createVeneerStickyPlugin()] })
		teardown.add(() => scope.destroy())
		const registry = new VeneerRegistry(document)
		const marked = registry.component(
			createVeneerStickyPlugin(),
			requireValue(fixture.querySelector<HTMLElement>('[data-marked]')),
		)
		expect(marked).toBeInstanceOf(VeneerSticky)
		expect(marked?.size).toBe(31)
		expect(document.documentElement.style.getPropertyValue(NAME)).toBe('31px')
		expect(
			registry.component(
				createVeneerStickyPlugin(),
				requireValue(fixture.querySelector<HTMLElement>('[data-unmarked]')),
			),
		).toBe(undefined)
		requireValue(marked).hold.release()
		expect(document.documentElement.style.getPropertyValue(NAME)).toBe('')
		scope.destroy()
		expect(marked?.destroyed).toBe(true)
	})

	it('includes the computed top of a fixed or sticky part in the sticky size, clears a fixed-top banner under an inset, and keeps height alone on an unset top, a bottom-edge part, and an in-flow part', async () => {
		const root = document.documentElement
		root.style.removeProperty(NAME)
		const sheets = [insets, composable, modifiers].map((text) => adoptSheet(text))
		teardown.add(() => {
			for (const adopted of sheets) adopted.release()
		})
		root.style.setProperty(TOKEN_NAMES.veneer.inset.top, '24px')
		const banner = render(
			`<header ${ATTRIBUTE_NAMES.veneer.sticky.host} class="fixed-top" style="position: fixed; height: 40px"></header>` +
				'<main class="sticky-offset"><p>Berth</p></main>',
		)
		document.body.prepend(banner)
		teardown.add(() => banner.remove())
		const header = requireValue(banner.querySelector<HTMLElement>('header'))
		const content = requireValue(banner.querySelector<HTMLElement>('main'))
		const sticky = createVeneerSticky(header)
		teardown.add(() => sticky.destroy())
		expect([sticky.size, root.style.getPropertyValue(NAME)]).toEqual([64, '64px'])
		expect([header.getBoundingClientRect().bottom, content.getBoundingClientRect().top]).toEqual([
			64, 64,
		])
		header.style.height = '72px'
		await waitForCondition('the root carries 96px', () => sticky.size === 96)
		expect([root.style.getPropertyValue(NAME), content.getBoundingClientRect().top]).toEqual([
			'96px',
			96,
		])
		header.hidden = true
		await waitForCondition('the root carries 0px', () => sticky.size === 0)
		expect(root.style.getPropertyValue(NAME)).toBe('0px')
		sticky.destroy()
		banner.remove()

		const parts = render(
			'<div data-part="sticky-top" style="position: sticky; top: 24px; height: 40px"></div>' +
				'<div data-part="sticky-auto" style="position: sticky; height: 40px"></div>' +
				'<div style="height: 80px"></div>' +
				'<div data-part="fixed-auto" style="position: fixed; height: 40px"></div>' +
				'<div data-part="fixed-bottom" class="fixed-bottom" style="position: fixed; height: 40px"></div>' +
				'<div data-part="fixed-zero" style="position: fixed; top: 0; height: 40px"></div>' +
				'<div data-part="static-top" style="position: static; top: 24px; height: 40px"></div>' +
				'<div data-part="relative-top" style="position: relative; top: 24px; height: 40px"></div>',
		)
		teardown.add(() => parts.remove())
		const cases = [
			['sticky-top', 64],
			['sticky-auto', 40],
			['fixed-auto', 40],
			['fixed-bottom', 40],
			['fixed-zero', 40],
			['static-top', 40],
			['relative-top', 40],
		] as const
		const readings = cases.map(([name]) => {
			const part = requireValue(parts.querySelector<HTMLElement>(`[data-part="${name}"]`))
			const measured = createVeneerSticky(part)
			const value = [name, measured.size, root.style.getPropertyValue(NAME)] as const
			measured.destroy()
			return value
		})
		expect(readings).toStrictEqual(cases.map(([name, size]) => [name, size, `${size}px`]))
	})

	it('excludes its own written sticky size from sticky-below top and counts a pre-start root size across height changes', async () => {
		const root = document.documentElement
		root.style.removeProperty(NAME)
		const sheets = [composable, modifiers].map((text) => adoptSheet(text))
		teardown.add(() => {
			for (const adopted of sheets) adopted.release()
		})
		const fixture = render(
			`<div ${ATTRIBUTE_NAMES.veneer.sticky.host} class="sticky-below" style="height: 40px"></div>`,
		)
		teardown.add(() => fixture.remove())
		const part = requireValue(fixture.querySelector<HTMLElement>('[data-vn-sticky]'))
		const first = createVeneerSticky(part)
		teardown.add(() => first.destroy())
		const bare: Array<readonly [number, string]> = [[first.size, root.style.getPropertyValue(NAME)]]
		for (const height of [60, 80, 40]) {
			const prior = requireValue(bare.at(-1))[0]
			part.style.height = `${height}px`
			await waitForCondition(`sticky-below reacts to ${height}px`, () => first.size !== prior)
			bare.push([first.size, root.style.getPropertyValue(NAME)])
		}
		expect(bare).toStrictEqual([
			[40, '40px'],
			[60, '60px'],
			[80, '80px'],
			[40, '40px'],
		])
		first.destroy()
		expect(root.style.getPropertyValue(NAME)).toBe('')

		// A value the page wrote on the root before the engine started counts on every measure.
		root.style.setProperty(NAME, '12px')
		part.style.height = '40px'
		const second = createVeneerSticky(part)
		teardown.add(() => second.destroy())
		const offset: Array<readonly [number, string]> = [
			[second.size, root.style.getPropertyValue(NAME)],
		]
		for (const height of [60, 80, 40]) {
			const prior = requireValue(offset.at(-1))[0]
			part.style.height = `${height}px`
			await waitForCondition(
				`sticky-below with pre-start value reacts to ${height}px`,
				() => second.size !== prior,
			)
			offset.push([second.size, root.style.getPropertyValue(NAME)])
		}
		expect(offset).toStrictEqual([
			[52, '52px'],
			[72, '72px'],
			[92, '92px'],
			[52, '52px'],
		])
		second.destroy()
		expect(root.style.getPropertyValue(NAME)).toBe('12px')
	})
})
