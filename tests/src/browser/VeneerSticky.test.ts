import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { render, waitForFrame } from '@orkestrel/test/browser'
import {
	VeneerRegistry,
	VeneerSticky,
	createVeneer,
	createVeneerSticky,
	createVeneerStickyPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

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
		scope.destroy()
		expect(marked?.destroyed).toBe(true)
	})
})
