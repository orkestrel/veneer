import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/surfaces/_splitter.scss?inline'
import controlSheet from '../../../../src/styles/elements/_controls.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, readToken, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	adoptSheet,
	readAtPlacement,
	readControlStyles,
	readPlacement,
} from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('splitter surfaces', () => {
	it('keeps natural pane heights in an unconstrained vertical host and ratios in a constrained host', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div data-vn-splitter data-vn-splitter-vertical class="svh-lg-75"><div data-vn-pane="primary"><div class="py-5">Primary content</div></div><div data-vn-separator></div><div data-vn-pane="secondary"><div class="py-3">Secondary content</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-splitter]'))
		const primary = requireValue(host.querySelector<HTMLElement>('[data-vn-pane="primary"]'))
		const secondary = requireValue(host.querySelector<HTMLElement>('[data-vn-pane="secondary"]'))
		host.style.setProperty('--vn-splitter-size', '25')
		for (const width of [390, 991, 992, 1280]) {
			await page.viewport(width, 844)
			const available = host.getBoundingClientRect().height - 24
			for (const pane of [primary, secondary])
				expect(pane.getBoundingClientRect().height).toBeCloseTo(
					width < 992
						? requireValue(pane.firstElementChild).getBoundingClientRect().height
						: available * (pane === primary ? 0.25 : 0.75),
					1,
				)
			expect(host.scrollHeight).toBe(host.clientHeight)
		}
	})

	it('places operating geometry and component tokens in surfaces', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toEqual([
			{ keyword: '@layer', name: 'surfaces', layer: undefined },
		])
		expect(readPlacement(adopted.sheet).every(({ layer }) => layer === 'surfaces')).toBe(true)
	})

	it('resolves pane shares excluding the handle and gaps across axes, widths, and themes', async () => {
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section class="bg-body text-body"><div data-vn-splitter><div data-vn-pane="primary"><div class="p-3 text-nowrap">Primary attachment with a deliberately long name</div></div><div data-vn-separator tabindex="0" role="separator" aria-label="Attachment details"></div><div data-vn-pane="secondary"><div class="p-3 text-nowrap">Secondary attachment with a deliberately long name</div></div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const host = fixture.querySelector('[data-vn-splitter]')
		if (!(host instanceof HTMLElement)) throw new Error('Missing splitter')
		const primary = requireValue(host.querySelector('[data-vn-pane="primary"]'))
		const separator = requireValue(host.querySelector('[data-vn-separator]'))
		const secondary = requireValue(host.querySelector('[data-vn-pane="secondary"]'))
		expect(readToken(host, '--vn-splitter-size')).toBe('50')
		expect(readToken(host, '--vn-splitter-handle')).toBe('1.5rem')
		host.style.height = '240px'
		host.style.gap = '12px'
		for (const target of [320, 390, 1200]) {
			await page.viewport(target, 640)
			host.style.width = `${target - 32}px`
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				for (const vertical of [false, true]) {
					host.toggleAttribute('data-vn-splitter-vertical', vertical)
					expect(readStyle(host, 'flex-direction')).toBe(vertical ? 'column' : 'row')
					for (const size of [25, 50, 80]) {
						host.style.setProperty('--vn-splitter-size', String(size))
						const bounds = host.getBoundingClientRect()
						const first = primary.getBoundingClientRect()
						const handle = separator.getBoundingClientRect()
						const last = secondary.getBoundingClientRect()
						const available = (vertical ? bounds.height : bounds.width) - 24 - 24
						expect(vertical ? handle.height : handle.width).toBe(24)
						expect(vertical ? first.height : first.width).toBeCloseTo((available * size) / 100, 1)
						expect(vertical ? last.height : last.width).toBeCloseTo(
							(available * (100 - size)) / 100,
							1,
						)
						expect(vertical ? handle.width : handle.height).toBe(
							vertical ? bounds.width : bounds.height,
						)
					}
				}
			}
		}
		for (const pane of [primary, secondary])
			expect(
				[
					'flex-basis',
					'flex-shrink',
					'min-inline-size',
					'min-block-size',
					'padding',
					'border-width',
				].map((property) => readStyle(pane, property)),
			).toEqual(['0%', '1', '0px', '0px', '0px', '0px'])
		expect(readStyle(separator, 'touch-action')).toBe('none')
		expect(readStyle(requireValue(primary.firstElementChild), 'padding')).toBe('16px')
	})

	it('keeps a hidden primary hidden and leaves the separator no footprint, so the secondary takes the host in either axis', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div data-vn-splitter><div data-vn-pane="primary" hidden>Primary</div><div data-vn-separator tabindex="0" role="separator" aria-label="Details"></div><div data-vn-pane="secondary">Secondary</div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = fixture.firstElementChild
		if (!(host instanceof HTMLElement)) throw new Error('Missing splitter')
		host.style.width = '400px'
		host.style.height = '240px'
		const primary = requireValue(host.firstElementChild)
		const separator = requireValue(host.querySelector('[data-vn-separator]'))
		const secondary = requireValue(host.lastElementChild)
		for (const vertical of [false, true]) {
			host.toggleAttribute('data-vn-splitter-vertical', vertical)
			expect(readStyle(primary, 'display')).toBe('none')
			expect(primary.getBoundingClientRect().width).toBe(0)
			expect(primary.getBoundingClientRect().height).toBe(0)
			// The separator holds the host's cross extent and none of its main extent, so the secondary
			// starts at the host's own edge, where the toolbar and the card's content begin.
			const hostBox = host.getBoundingClientRect()
			const handle = separator.getBoundingClientRect()
			expect(vertical ? handle.height : handle.width).toBe(0)
			expect(vertical ? handle.width : handle.height).toBe(vertical ? 400 : 240)
			const bounds = secondary.getBoundingClientRect()
			expect(vertical ? bounds.height : bounds.width).toBe(vertical ? 240 : 400)
			expect(vertical ? bounds.top : bounds.left).toBe(vertical ? hostBox.top : hostBox.left)
			// The separator stays rendered, so it takes keyboard focus and the engine reads it visible.
			expect(separator.getClientRects()).toHaveLength(1)
			// Showing the primary again gives the separator its handle.
			primary.removeAttribute('hidden')
			const shown = separator.getBoundingClientRect()
			expect(vertical ? shown.height : shown.width).toBe(24)
			primary.setAttribute('hidden', '')
			host.hidden = true
			expect(readStyle(host, 'display')).toBe('none')
			expect(host.getBoundingClientRect().width).toBe(0)
			expect(host.getBoundingClientRect().height).toBe(0)
			host.hidden = false
		}
	})

	it('detects a content minimum that breaks distributable shares', () => {
		const dependency = adoptSheet(bootstrap)
		teardown.add(() => dependency.release())
		const control = styles.replaceAll('min-inline-size: 0', 'min-inline-size: auto')
		expect(control).not.toBe(styles)
		const changed = adoptSheet(control)
		teardown.add(() => changed.release())
		const fixture = render(
			'<div data-vn-splitter><div data-vn-pane="primary"><span class="text-nowrap">An attachment name that is wider than its entire available pane</span></div><div data-vn-separator></div><div data-vn-pane="secondary">Details</div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = fixture.firstElementChild
		if (!(host instanceof HTMLElement)) throw new Error('Missing splitter')
		host.style.width = '300px'
		const pane = requireValue(host.firstElementChild)
		expect(pane.getBoundingClientRect().width).toBeGreaterThan(138)
		changed.release()
		const correct = adoptSheet(styles)
		teardown.add(() => correct.release())
		expect(pane.getBoundingClientRect().width).toBe(138)
	})

	it('leaves unrelated bare form, table, and button elements unchanged by the engine partials', () => {
		for (const text of [bootstrap, controlSheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<form data-vn-over data-vn-resizing><input type="file"></form><table data-vn-pane="primary"><tbody><tr><td>Attachment</td></tr></tbody></table><button data-vn-separator>Action</button>',
		)
		teardown.add(() => fixture.remove())
		const controls = Array.from(fixture.querySelectorAll('form, input, table, td, button'))
		const before = controls.map((control) => readControlStyles(control))
		const extra = adoptSheet(styles)
		teardown.add(() => extra.release())
		expect(controls.map((control) => readControlStyles(control))).toEqual(before)
		expect(readStyle(requireValue(fixture.querySelector('table')), 'flex-grow')).toBe('0')
		expect(readStyle(requireValue(fixture.querySelector('button')), 'cursor')).toBe('pointer')
	})
})
