import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_toaster.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	measureContrast,
	parseCSSColor,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS, renderContrastLook } from '../../../setupBrowser.js'
import { flattenRules, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const TOASTS =
	'<div data-vn-toaster><div class="toast show" data-vn-severity="alert"><div class="toast-body">Dock 4 closes in ten minutes.</div></div><div class="toast show" data-vn-severity="status"><div class="toast-body">Receipt saved.</div></div></div>'

describe('toaster composables', () => {
	afterEach(() => teardown.destroy())

	beforeEach(() => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
	})

	it('places the stack rules in composables and scopes them to the toaster host, beside the root room', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))).toStrictEqual(
			new Set(['composables']),
		)
		// The runner's own page resets the root's padding outside every layer, so the sheet is read here.
		expect(
			flattenRules(adopted.sheet).flatMap(({ selector, declarations }) =>
				selector.startsWith('[data-vn-toaster]')
					? []
					: declarations.map(({ property, value }) => `${selector} ${property}: ${value}`),
			),
		).toStrictEqual([
			':root --vn-toaster-size: 0px',
			':root padding-block-end: var(--vn-toaster-size)',
			':root scroll-padding-bottom: var(--vn-toaster-size)',
		])
	})

	it('wraps a long word and keeps the close button whole in a narrow view', async () => {
		await page.viewport(320, 640)
		teardown.add(() => page.viewport(1280, 720))
		const word = 'MANIFEST'.repeat(12)
		const fixture = render(
			`<div class="toast-container position-fixed bottom-0 end-0" data-vn-toaster><div class="toast show"><div class="toast-header"><strong class="me-auto">${word}</strong><button type="button" class="btn-close" aria-label="Close"></button></div><div class="d-flex"><div class="toast-body">${word}</div><button type="button" class="btn-close" aria-label="Close"></button></div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const toast = requireValue(fixture.querySelector('.toast'))
		const frame = toast.getBoundingClientRect()
		expect(toast.scrollWidth).toBe(toast.clientWidth)
		for (const close of fixture.querySelectorAll('.btn-close')) {
			const box = close.getBoundingClientRect()
			expect(box.width).toBeGreaterThanOrEqual(parseFloat(readStyle(close, 'font-size')))
			expect(box.right).toBeLessThanOrEqual(frame.right)
		}
	})

	it('stops the text of a toast at its lines and scrolls past them, with its buttons in view', () => {
		const text = 'Dock 4 closes. '.repeat(60)
		const fixture = render(
			`<div data-vn-toaster><div class="toast show"><div class="toast-body">${text}</div></div><div class="toast show"><div class="toast-body"><p class="mb-0" data-vn-toast-text>${text}</p><button type="button">Undo</button></div></div><div class="toast show" style="--vn-toast-lines: 2"><div class="toast-body">${text}</div></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const [body, actions, own] = Array.from(fixture.querySelectorAll<HTMLElement>('.toast-body'))
		const slot = requireValue(fixture.querySelector<HTMLElement>('[data-vn-toast-text]'))
		const line = parseFloat(readStyle(slot, 'line-height'))
		const padding = 2 * parseFloat(readStyle(requireValue(body), 'padding-top'))
		expect(requireValue(body).clientHeight).toBeCloseTo(5 * line + padding, 0)
		expect(slot.clientHeight).toBeCloseTo(5 * line, 0)
		expect(requireValue(own).clientHeight).toBeCloseTo(2 * line + padding, 0)
		for (const scroller of [requireValue(body), slot])
			expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
		expect(requireValue(actions).scrollHeight).toBe(requireValue(actions).clientHeight)
	})

	it.each([
		{ width: 390, narrow: true },
		{ width: 800, narrow: false },
	])(
		'keeps a fixed stack inside the view with 1rem at each edge at $width px',
		async ({ width, narrow }) => {
			await page.viewport(width, 420)
			teardown.add(() => page.viewport(1280, 720))
			const fixture = render(
				`<div class="toast-container position-fixed bottom-0 end-0" data-vn-toaster>${'<div class="toast show"><div class="toast-body">Receipt saved.</div></div>'.repeat(9)}</div>`,
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-toaster]'))
			const box = host.getBoundingClientRect()
			const toast = requireValue(host.querySelector('.toast')).getBoundingClientRect()
			expect(box.top).toBeGreaterThanOrEqual(0)
			expect(host.scrollHeight).toBeGreaterThan(host.clientHeight)
			for (const edge of ['top', 'right', 'bottom', 'left'])
				expect(readStyle(host, `padding-${edge}`)).toBe('16px')
			expect(toast.left - box.left).toBe(16)
			expect(box.left === 0).toBe(narrow)
		},
	)

	it('spaces the toasts alike with and without a waiting count, and lets a toast narrow to its text', () => {
		const body = '<div class="toast-body">Saved.</div></div>'
		const fixture = render(
			['', '2 more']
				.map(
					(text) =>
						`<div class="toast-container" data-vn-toaster><div class="toast show w-auto">${body}<div class="toast show">${body}<p data-vn-toaster-more>${text}</p></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const gaps = Array.from(fixture.querySelectorAll('[data-vn-toaster]'), (host) => {
			const boxes = Array.from(host.querySelectorAll('.toast'), (node) =>
				node.getBoundingClientRect(),
			)
			return requireValue(boxes[1]).top - requireValue(boxes[0]).bottom
		})
		expect(gaps).toStrictEqual([24, 24])
		expect(
			requireValue(fixture.querySelector('.toast')).getBoundingClientRect().width,
		).toBeLessThan(200)
		expect(
			requireValue(fixture.querySelector('[data-vn-toaster]')).getBoundingClientRect().bottom,
		).toBe(requireValue(fixture.querySelectorAll('.toast')[1]).getBoundingClientRect().bottom)
	})

	it('leaves a vertical pan to the page on a toast, its body, and its text in a stack that takes swipes, and on no other', () => {
		const toast =
			'<div class="toast show"><div class="toast-body"><span data-vn-toast-text>Saved</span></div></div>'
		const fixture = render(
			`<div data-vn-toaster data-vn-swipeable>${toast}</div><div data-vn-toaster>${toast}</div>`,
		)
		teardown.add(() => fixture.remove())
		expect(
			Array.from(fixture.querySelectorAll('.toast, .toast-body, [data-vn-toast-text]'), (node) =>
				readStyle(node, 'touch-action'),
			),
		).toStrictEqual(['pan-y', 'pan-y', 'pan-y', 'auto', 'auto', 'auto'])
	})

	it('clears the header of an alert and inks it as the alert', () => {
		const fixture = render(
			'<div data-vn-toaster><div class="toast show" data-vn-severity="alert"><div class="toast-header">Dock 4</div></div><div class="toast show"><div class="toast-header">Dock 5</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const [alert, status] = Array.from(fixture.querySelectorAll('.toast-header'))
		const header = requireValue(alert)
		expect(readStyle(header, 'background-color')).toBe('rgba(0, 0, 0, 0)')
		expect(
			matchesColor(readStyle(header, 'color'), readToken(header, '--bs-danger-text-emphasis')),
		).toBe(true)
		expect(readStyle(requireValue(status), 'background-color')).not.toBe('rgba(0, 0, 0, 0)')
	})

	it('draws the time left on a toast with a delay alone, and stops it under a held stack', async () => {
		const fixture = render(
			`<div data-vn-toaster>${['', '--vn-toast-delay: 60000ms']
				.map((style) => `<div class="toast show" style="${style}"><i data-vn-toast-time></i></div>`)
				.join(
					'',
				)}</div><div data-vn-toaster data-vn-paused><div class="toast show" style="--vn-toast-delay: 60000ms"><i data-vn-toast-time></i></div></div>`,
		)
		teardown.add(() => fixture.remove())
		await waitForFrame()
		await waitForFrame()
		expect(
			Array.from(fixture.querySelectorAll('[data-vn-toast-time]'), (slot) => [
				slot.getAnimations()[0]?.playState,
				slot.getBoundingClientRect().width > 100,
			]),
		).toStrictEqual([
			['finished', false],
			['running', true],
			['paused', true],
		])
	})

	it('keeps the line of the time left whole under reduced motion', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<div data-vn-toaster><div class="toast show" style="--vn-toast-delay: 1000ms"><div data-vn-toast-time></div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const slot = requireValue(fixture.querySelector('[data-vn-toast-time]'))
		const [line] = slot.getAnimations()
		const { width } = requireValue(slot.parentElement).getBoundingClientRect()
		requireValue(line).currentTime = 900
		expect(slot.getBoundingClientRect().width).toBeCloseTo(width - 2, 0)
		requireValue(line).currentTime = 1000
		expect(slot.getBoundingClientRect().width).toBe(0)
	})

	it('leaves the stack out of a print and leaves the root without room at rest', async () => {
		const fixture = render('<div data-vn-toaster><div class="toast show">Saved</div></div>')
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector('[data-vn-toaster]'))
		const root = document.documentElement
		expect(readStyle(host, 'display')).toBe('flex')
		expect(readStyle(root, 'scroll-padding-bottom')).toBe('0px')
		root.style.setProperty('--vn-toaster-size', '80px')
		teardown.add(() => {
			root.style.removeProperty('--vn-toaster-size')
		})
		expect(readStyle(root, 'scroll-padding-bottom')).toBe('80px')
		await stageMedia({ print: true })
		teardown.add(() => releaseMedia())
		expect(readStyle(host, 'display')).toBe('none')
	})

	it.each(CONTRAST_LOOKS)(
		'paints an alert toast with the danger subtle triad and leaves a status toast on Bootstrap values in $name',
		(look) => {
			const fixture = renderContrastLook(look, '', TOASTS)
			teardown.add(() => fixture.remove())
			const alert = requireValue(fixture.querySelector('[data-vn-severity="alert"]'))
			const status = requireValue(fixture.querySelector('[data-vn-severity="status"]'))
			expect(
				matchesColor(readStyle(alert, 'color'), readToken(alert, '--bs-danger-text-emphasis')),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(alert, 'background-color'),
					readToken(alert, '--bs-danger-bg-subtle'),
				),
			).toBe(true)
			expect(
				matchesColor(
					readStyle(alert, 'border-top-color'),
					readToken(alert, '--bs-danger-border-subtle'),
				),
			).toBe(true)
			expect(readStyle(status, 'color')).not.toBe(readStyle(alert, 'color'))
			expect(readStyle(status, 'background-color')).not.toBe(readStyle(alert, 'background-color'))
			expect(matchesColor(readStyle(status, 'color'), readToken(status, '--bs-body-color'))).toBe(
				true,
			)
			expect(
				measureContrast(
					requireValue(parseCSSColor(readStyle(alert, 'color'))),
					requireValue(parseCSSColor(readStyle(alert, 'background-color'))),
				),
			).toBeGreaterThanOrEqual(4.5)
		},
	)
})
