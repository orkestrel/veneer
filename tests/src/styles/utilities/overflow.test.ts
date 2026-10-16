import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown } from '@orkestrel/test'
import { readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { adoptSheet } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const BREAKPOINTS = { sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400 }
const VALUES = ['auto', 'hidden', 'scroll', 'visible']

describe('overflow utilities', () => {
	it('emits each breakpoint form of overflow, overflow-x, and overflow-y with every value, none of them in the Bootstrap sheet', () => {
		const classes = Object.values(CLASS_NAMES.veneer.utilities.overflow).flatMap((group) => [
			group.auto,
			group.hidden,
			group.scroll,
			group.visible,
			...Object.values(group.x),
			...Object.values(group.y),
		])
		expect(classes).toHaveLength(Object.keys(BREAKPOINTS).length * VALUES.length * 3)
		for (const name of classes) {
			expect(styles).toContain(`.${name}`)
			expect(bootstrap).not.toContain(`.${name}{`)
			expect(bootstrap).not.toContain(`.${name} {`)
		}
	})

	it('scrolls a region from lg only and leaves its natural overflow below, at 390 and 1280', async () => {
		const original = { width: innerWidth, height: innerHeight }
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		try {
			for (const [width, height, overflow, bounded] of [
				[1280, 800, 'auto', true],
				[390, 844, 'visible', false],
			] as const) {
				await page.viewport(width, height)
				const fixture = render(
					'<div class="overflow-y-lg-auto svh-lg-25"><div style="height: 2000px"></div></div>',
				)
				try {
					const region = fixture.firstElementChild
					if (!(region instanceof HTMLElement)) throw new Error('The region did not render')
					expect(readStyle(region, 'overflow-y')).toBe(overflow)
					expect(region.scrollHeight > region.clientHeight).toBe(bounded)
					expect(region.clientHeight < 1000).toBe(bounded)
				} finally {
					fixture.remove()
				}
			}
		} finally {
			await page.viewport(original.width, original.height)
		}
	})
})
