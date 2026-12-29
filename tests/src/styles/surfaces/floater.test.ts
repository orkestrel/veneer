import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/surfaces/_floater.scss?inline'
import controlSheet from '../../../../src/styles/elements/_controls.scss?inline'
import floaterMatrix from '../../../fixtures/matrices/floater.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	buildMatrixSubjects,
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
} from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readControlStyles, readPlacement } from '../../../setupStyles.js'

const PLACE_CASES: ReadonlyArray<
	readonly [label: string, place: string | undefined, inline: number, block: number]
> = Object.freeze([
	['top-start', 'top-start', 0, 0],
	['top', 'top', 0.5, 0],
	['top-end', 'top-end', 1, 0],
	['start', 'start', 0, 0.5],
	['center', 'center', 0.5, 0.5],
	['end', 'end', 1, 0.5],
	['bottom-start', 'bottom-start', 0, 1],
	['bottom', 'bottom', 0.5, 1],
	['bottom-end', 'bottom-end', 1, 1],
	['point-25-75', undefined, 0.25, 0.75],
	['point-75-25', undefined, 0.75, 0.25],
])

const teardown = createTeardown()

describe('floater surfaces', () => {
	afterEach(async () => {
		await teardown.destroy()
		await releaseMedia()
	})

	it('places every floater rule and token in surfaces', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toEqual([
			{ keyword: '@layer', name: 'surfaces', layer: undefined },
		])
		expect(readPlacement(adopted.sheet).every(({ layer }) => layer === 'surfaces')).toBe(true)
	})

	it('places all nine grid places and two free points within 0.6 px across LTR, RTL, absolute, fixed, and two widths', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" data-box style="width: 600px; height: 400px"><div class="position-absolute d-flex" data-vn-floater style="width: 120px; height: 48px"><button type="button" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const box = requireValue(fixture.querySelector<HTMLElement>('[data-box]'))
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		expect(readToken(host, '--vn-floater-gap')).toBe('1rem')
		expect(readToken(host, '--vn-floater-top')).toBe('0px')
		expect(readToken(host, '--vn-floater-bottom')).toBe('0px')
		expect(readToken(host, '--vn-floater-start')).toBe('0px')
		expect(readToken(host, '--vn-floater-end')).toBe('0px')
		const gap = 16
		const readings: number[] = []
		for (const width of [600, 320]) {
			await page.viewport(width, 400)
			box.style.width = `${width}px`
			for (const dir of ['ltr', 'rtl'] as const) {
				document.documentElement.dir = dir
				teardown.add(() => {
					document.documentElement.dir = ''
				})
				for (const fixed of [false, true]) {
					host.classList.toggle('position-fixed', fixed)
					host.classList.toggle('position-absolute', !fixed)
					const bounds = fixed
						? { left: 0, top: 0, width: innerWidth, height: innerHeight }
						: box.getBoundingClientRect()
					for (const [, place, inline, block] of PLACE_CASES) {
						host.removeAttribute('data-vn-place')
						host.removeAttribute('data-vn-inline')
						host.removeAttribute('data-vn-block')
						for (const attr of place === undefined ? [] : [['data-vn-place', place] as const])
							host.setAttribute(attr[0], attr[1])
						for (const attr of place === undefined
							? [
									['data-vn-inline', String(inline)] as const,
									['data-vn-block', String(block)] as const,
								]
							: [])
							host.setAttribute(attr[0], attr[1])
						const rect = host.getBoundingClientRect()
						const freeInline = bounds.width - 2 * gap - rect.width
						const freeBlock = bounds.height - 2 * gap - rect.height
						const expectedLeft =
							dir === 'rtl'
								? bounds.left + bounds.width - gap - rect.width - inline * freeInline
								: bounds.left + gap + inline * freeInline
						const expectedTop = bounds.top + gap + block * freeBlock
						expect(Math.abs(rect.left - expectedLeft)).toBeLessThanOrEqual(0.6)
						expect(Math.abs(rect.top - expectedTop)).toBeLessThanOrEqual(0.6)
						readings.push(rect.left)
					}
				}
			}
		}
		expect(readings).toHaveLength(88)
	})

	it.each(['ltr', 'rtl'])('keeps one size of its content at every point in %s', async (dir) => {
		await stageMedia({ motion: false })
		for (const text of [bootstrap, partial]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="position-relative" dir="${dir}" style="width: 420px; height: 360px"><div class="position-absolute d-flex" data-vn-floater data-vn-free><div class="btn-toolbar" role="toolbar" aria-label="Tools"><button type="button" class="btn">Smaller</button><button type="button" class="btn">Larger</button></div><button type="button" class="btn" data-vn-grip>Move</button></div></div>`,
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		const sizes = ['0', '0.5', '1'].map((point) => {
			host.setAttribute('data-vn-inline', point)
			host.setAttribute('data-vn-block', point)
			return `${host.offsetWidth} by ${host.offsetHeight}`
		})
		expect(new Set(sizes).size).toBe(1)
	})

	it('keeps a resting edge across container resizes with no script', async () => {
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" data-box style="width: 600px; height: 400px"><div class="position-absolute" data-vn-floater data-vn-place="bottom-end" style="width: 100px; height: 40px"><button type="button" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const box = requireValue(fixture.querySelector<HTMLElement>('[data-box]'))
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		for (const [width, height] of [
			[600, 400],
			[360, 280],
			[480, 220],
		] as const) {
			box.style.width = `${width}px`
			box.style.height = `${height}px`
			const bounds = box.getBoundingClientRect()
			const rect = host.getBoundingClientRect()
			expect(bounds.right - rect.right).toBeCloseTo(16, 0)
			expect(bounds.bottom - rect.bottom).toBeCloseTo(16, 0)
		}
	})

	it('applies author edge tokens, fixed z-index, and safe-area plus keyboard insets on fixed hosts alone', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await stageMedia({ motion: false })
		await page.viewport(500, 400)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" data-box style="width: 500px; height: 400px"><div class="position-fixed" data-vn-floater data-vn-place="bottom-end" style="width: 100px; height: 40px; --vn-floater-gap: 10px; --vn-floater-top: 20px; --vn-floater-bottom: 12px; --vn-floater-start: 8px; --vn-floater-end: 14px"><button type="button" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		const rootStyle = document.documentElement.style
		teardown.add(() => {
			for (const name of [
				'--vn-inset-top',
				'--vn-inset-right',
				'--vn-inset-bottom',
				'--vn-inset-left',
				'--vn-inset-keyboard',
			])
				rootStyle.removeProperty(name)
			document.documentElement.dir = ''
		})
		rootStyle.setProperty('--vn-inset-top', '6px')
		rootStyle.setProperty('--vn-inset-right', '18px')
		rootStyle.setProperty('--vn-inset-bottom', '10px')
		rootStyle.setProperty('--vn-inset-left', '4px')
		rootStyle.setProperty('--vn-inset-keyboard', '50px')
		expect(readStyle(host, 'z-index')).toBe('1030')
		// Bottom-end uses gap (10) + bottom (12) + max(inset-bottom 10, keyboard 50) = 72; right = 10 + 14 + 18 = 42.
		const fixedBottom = host.getBoundingClientRect()
		expect(innerHeight - fixedBottom.bottom).toBeCloseTo(72, 0)
		expect(innerWidth - fixedBottom.right).toBeCloseTo(42, 0)
		// When inset-bottom exceeds keyboard, inset-bottom wins.
		rootStyle.setProperty('--vn-inset-keyboard', '0px')
		expect(innerHeight - host.getBoundingClientRect().bottom).toBeCloseTo(32, 0)
		// Top-start in LTR uses gap (10) + top (20) + inset-top (6) = 36; left = 10 + 8 + 4 = 22.
		host.setAttribute('data-vn-place', 'top-start')
		const fixedTopLtr = host.getBoundingClientRect()
		expect(fixedTopLtr.top).toBeCloseTo(36, 0)
		expect(fixedTopLtr.left).toBeCloseTo(22, 0)
		// In RTL, start uses --vn-inset-right (18): right edge = 10 + 8 + 18 = 36 from viewport right.
		document.documentElement.dir = 'rtl'
		const fixedTopRtl = host.getBoundingClientRect()
		expect(innerWidth - fixedTopRtl.right).toBeCloseTo(36, 0)
		document.documentElement.dir = 'ltr'
		// Absolute hosts ignore --vn-inset-* and use gap + author edge token alone.
		host.classList.remove('position-fixed')
		host.classList.add('position-absolute')
		host.setAttribute('data-vn-place', 'bottom-end')
		const box = requireValue(
			fixture.querySelector<HTMLElement>('[data-box]'),
		).getBoundingClientRect()
		const absoluteRect = host.getBoundingClientRect()
		expect(box.right - absoluteRect.right).toBeCloseTo(24, 0)
		expect(box.bottom - absoluteRect.bottom).toBeCloseTo(22, 0)
	})

	it('caps inline and block size at the free room so a wide toolbar wraps inside 320 px', async () => {
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" style="width: 320px; height: 240px"><div class="position-absolute d-flex flex-wrap gap-1 p-1 border" data-vn-floater data-vn-place="bottom-end"><div class="btn-toolbar flex-wrap gap-1" role="toolbar" aria-label="Tools"><div class="btn-group"><button type="button" class="btn btn-body">Smaller</button><button type="button" class="btn btn-body">Larger</button><button type="button" class="btn btn-body">Reset zoom</button><button type="button" class="btn btn-body">Rotate left</button><button type="button" class="btn btn-body">Rotate right</button></div></div><button type="button" class="btn btn-body" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(320 - 32 + 0.6)
		expect(host.getBoundingClientRect().height).toBeLessThanOrEqual(240 - 32 + 0.6)
	})

	it('turns flex direction to column at start and end when a direct child is a toolbar, and never without one', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" style="width: 500px; height: 400px"><div class="position-absolute d-flex" data-vn-floater data-vn-place="bottom-end" data-with-bar><div class="btn-toolbar" role="toolbar" aria-label="Tools"><button type="button">A</button></div><button type="button" data-vn-grip aria-label="Move">Move</button></div><div class="position-absolute d-flex" data-vn-floater data-vn-place="start" data-without-bar><div>Note</div><button type="button" data-vn-grip aria-label="Move note">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const withBar = requireValue(fixture.querySelector<HTMLElement>('[data-with-bar]'))
		const bar = requireValue(withBar.querySelector<HTMLElement>('[role="toolbar"]'))
		const withoutBar = requireValue(fixture.querySelector<HTMLElement>('[data-without-bar]'))
		expect([readStyle(withBar, 'flex-direction'), readStyle(bar, 'flex-direction')]).toEqual([
			'row',
			'row',
		])
		for (const side of ['start', 'end']) {
			withBar.setAttribute('data-vn-place', side)
			expect([readStyle(withBar, 'flex-direction'), readStyle(bar, 'flex-direction')]).toEqual([
				'column',
				'column',
			])
		}
		withBar.setAttribute('data-vn-place', 'top')
		expect([readStyle(withBar, 'flex-direction'), readStyle(bar, 'flex-direction')]).toEqual([
			'row',
			'row',
		])
		expect(readStyle(withoutBar, 'flex-direction')).toBe('row')
	})

	it('glides on insets and translate with motion on, and stops under reduced motion or capture', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" style="width: 400px; height: 300px"><div class="position-absolute" data-vn-floater data-vn-place="bottom-end"><button type="button" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		await stageMedia({ motion: true })
		expect(readStyle(host, 'transition-property')).toBe(
			'inset-block-start, inset-inline-start, translate',
		)
		expect(readStyle(host, 'transition-duration')).toBe('0.2s, 0.2s, 0.2s')
		host.setAttribute('data-vn-captured', '')
		expect(readStyle(host, 'transition-property')).toBe('none')
		host.removeAttribute('data-vn-captured')
		await stageMedia({ motion: false })
		expect(readStyle(host, 'transition-property')).toBe('none')
	})

	it('styles grip touch-action, hover grab cursor, coarse 44 px target, and captured grabbing lock', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" style="width: 400px; height: 300px"><div class="position-absolute" data-vn-floater data-vn-place="bottom-end"><button type="button" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		const grip = requireValue(host.querySelector<HTMLElement>('[data-vn-grip]'))
		expect(readStyle(grip, 'touch-action')).toBe('none')
		expect(readStyle(grip, 'cursor')).toBe('grab')
		host.setAttribute('data-vn-captured', '')
		expect(readStyle(document.documentElement, 'cursor')).toBe('grabbing')
		expect(readStyle(document.documentElement, 'user-select')).toBe('none')
		expect(readStyle(grip, 'cursor')).toBe('grabbing')
		expect(readStyle(grip, 'user-select')).toBe('none')
		const coarseRule = adoptSheet(partial)
		teardown.add(() => coarseRule.release())
		expect(partial).toContain('@media (pointer: coarse)')
		expect(partial).toContain('min-inline-size: 44px')
		expect(partial).toContain('min-block-size: 44px')
	})

	it('leaves unrelated bare form, table, and button elements unchanged by the floater partial', () => {
		for (const text of [bootstrap, controlSheet]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<form data-vn-place="bottom-end" data-vn-captured><input type="text"></form><table data-vn-inline="0.5" data-vn-block="0.5"><tbody><tr><td>Note</td></tr></tbody></table><button data-vn-grip>Action</button>',
		)
		teardown.add(() => fixture.remove())
		const controls = Array.from(fixture.querySelectorAll('form, input, table, td, button'))
		const before = controls.map((control) => readControlStyles(control))
		const extra = adoptSheet(styles)
		teardown.add(() => extra.release())
		expect(controls.map((control) => readControlStyles(control))).toEqual(before)
	})

	it('keeps a visible solid border under forced colors when the host carries border, while shadow-sm drops', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ forced: true })
		const fixture = render(
			['light', 'dark']
				.map(
					(mode) =>
						`<div data-bs-theme="${mode}" class="position-relative bg-body text-body" style="width: 360px; height: 240px"><div class="position-absolute d-flex gap-1 p-1 bg-body border rounded-3 shadow-sm" data-vn-floater data-vn-place="bottom-end"><button type="button" class="btn btn-body" data-vn-grip aria-label="Move">Move</button></div></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		for (const root of fixture.children) {
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-floater]'))
			const canvas = requireValue(parseCSSColor('Canvas', root))
			const borderColor = requireValue(parseColor(readStyle(host, 'border-top-color')))
			expect(Number.parseFloat(readStyle(host, 'border-top-width'))).toBeGreaterThanOrEqual(1)
			expect(readStyle(host, 'border-top-style')).toBe('solid')
			expect(borderColor[3]).toBe(1)
			expect(matchesColor(borderColor, canvas)).toBe(false)
			expect(readColorContrast(root, readStyle(host, 'border-top-color'))).toBeGreaterThanOrEqual(3)
			expect(readStyle(host, 'box-shadow')).toBe('none')
		}
	})

	it('lays out the grip at 44 px or more under a coarse pointer, where a fine pointer keeps the smaller button size', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" style="width: 360px; height: 240px"><div class="position-absolute d-flex p-1 bg-body border rounded-3" data-vn-floater data-vn-place="bottom-end"><button type="button" class="btn btn-sm btn-body" data-vn-grip aria-label="Move">M</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const grip = requireValue(fixture.querySelector<HTMLElement>('[data-vn-grip]'))
		await stageMedia({ pointer: 'fine' })
		const fine = grip.getBoundingClientRect()
		expect(Math.min(fine.width, fine.height)).toBeLessThan(44)
		await stageMedia({ pointer: 'coarse' })
		const coarse = grip.getBoundingClientRect()
		expect(coarse.width).toBeGreaterThanOrEqual(44)
		expect(coarse.height).toBeGreaterThanOrEqual(44)
	})

	it('wraps a multi-group toolbar onto multiple rows inside the 320 px cap with no horizontal overflow', async () => {
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="position-relative" style="width: 320px; height: 240px"><div class="position-absolute d-flex flex-wrap gap-1 p-1 border" data-vn-floater data-vn-place="bottom-end"><div class="btn-toolbar flex-wrap gap-1" role="toolbar" aria-label="Tools"><div class="btn-group"><button type="button" class="btn btn-body">Smaller</button><button type="button" class="btn btn-body">Larger</button></div><div class="btn-group"><button type="button" class="btn btn-body">Reset</button><button type="button" class="btn btn-body">Rotate</button></div><div class="btn-group"><button type="button" class="btn btn-body">Fit</button></div></div><button type="button" class="btn btn-body" data-vn-grip aria-label="Move">Move</button></div></div>',
		)
		teardown.add(() => fixture.remove())
		const host = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
		const hostBox = host.getBoundingClientRect()
		const groups = Array.from(host.querySelectorAll<HTMLElement>('.btn-group'))
		const groupBoxes = groups.map((group) => group.getBoundingClientRect())
		const buttonBoxes = Array.from(host.querySelectorAll<HTMLElement>('button')).map((button) =>
			button.getBoundingClientRect(),
		)
		expect(hostBox.width).toBeLessThanOrEqual(320 - 32 + 0.6)
		expect(hostBox.height).toBeLessThanOrEqual(240 - 32 + 0.6)
		expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth + 1)
		expect(new Set(groupBoxes.map((box) => Math.round(box.top))).size).toBeGreaterThanOrEqual(2)
		expect(Math.max(...buttonBoxes.map((box) => box.right))).toBeLessThanOrEqual(
			hostBox.right + 0.6,
		)
	})

	it('places and caps a floater as floater.md rules for each position, with and without a page banner', () => {
		const matrix = filterMatrixRows(
			parseMatrix('floater', floaterMatrix),
			(row) => row.section === 'Fixed top',
		)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cases = buildMatrixSubjects({
			position: ['fixed', 'absolute'],
			sticky: ['set', 'unset'],
		}).map((subject): MatrixCase => {
			const [host, twin] = [subject.sticky === 'set' ? '--vn-sticky-size: 60px' : '', ''].map(
				(style) => {
					const fixture = render(
						`<div class="position-relative" style="height: 300px; ${style}"><div class="position-${subject.position}" data-vn-floater data-vn-place="top-start" style="width: 100px; height: 900px; --vn-floater-gap: 10px"></div></div>`,
					)
					teardown.add(() => fixture.remove())
					const element = requireValue(fixture.querySelector<HTMLElement>('[data-vn-floater]'))
					return { top: element.offsetTop, cap: element.offsetHeight }
				},
			)
			const { top, cap } = requireValue(host)
			const rest = requireValue(twin)
			return {
				subject,
				observed: {
					top: { 0: 'base', 60: 'offset' }[top - rest.top] ?? top,
					cap: { 0: 'base', 60: 'reduced' }[rest.cap - cap] ?? cap,
				},
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'floater-65', 'top', 'offset'), cases),
		).toHaveLength(2)
	})

	it('adds --vn-sticky-size to the top inset and subtracts it from max-block-size on fixed floaters alone', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await stageMedia({ motion: false })
		await page.viewport(500, 400)
		for (const text of [bootstrap, styles, partial]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const rootStyle = document.documentElement.style
		teardown.add(() => {
			rootStyle.removeProperty('--vn-sticky-size')
			rootStyle.removeProperty('--vn-inset-top')
		})
		const fixture = render(
			'<div class="position-relative" data-box style="width: 500px; height: 400px">' +
				'<div class="position-fixed" data-vn-floater data-vn-place="top-start" style="width: 100px; height: 40px; --vn-floater-gap: 10px; --vn-floater-top: 20px; --vn-floater-bottom: 12px"><button type="button" data-vn-grip aria-label="Move">Move</button></div>' +
				'<div class="position-fixed" data-vn-floater data-cap data-vn-place="top-start" style="width: 100px; height: 500px; --vn-floater-gap: 10px; --vn-floater-top: 20px; --vn-floater-bottom: 12px"><button type="button" data-vn-grip aria-label="Move">Move</button></div>' +
				'</div>',
		)
		teardown.add(() => fixture.remove())
		const box = requireValue(fixture.querySelector<HTMLElement>('[data-box]'))
		const host = requireValue(
			fixture.querySelector<HTMLElement>('[data-vn-floater]:not([data-cap])'),
		)
		const tall = requireValue(fixture.querySelector<HTMLElement>('[data-cap]'))
		rootStyle.setProperty('--vn-inset-top', '6px')
		// Without --vn-sticky-size: top = 10 + 20 + 6 = 36, bottom = 10 + 12 = 22, max-block-size = 400 - 36 - 22 = 342.
		expect(host.getBoundingClientRect().top).toBeCloseTo(36, 0)
		expect(tall.getBoundingClientRect().height).toBeCloseTo(342, 0)
		// With --vn-sticky-size: 60px: top = 96, max-block-size = 282.
		rootStyle.setProperty('--vn-sticky-size', '60px')
		expect(host.getBoundingClientRect().top).toBeCloseTo(96, 0)
		expect(tall.getBoundingClientRect().height).toBeCloseTo(282, 0)
		// At bottom-end, bottom stays at 22px from viewport bottom while max-block-size still accounts for sticky-size.
		host.setAttribute('data-vn-place', 'bottom-end')
		tall.setAttribute('data-vn-place', 'bottom-end')
		expect(innerHeight - host.getBoundingClientRect().bottom).toBeCloseTo(22, 0)
		expect(tall.getBoundingClientRect().height).toBeCloseTo(282, 0)
		// An absolute host ignores --vn-sticky-size: top = 10 + 20 = 30, max-block-size = 400 - 30 - 22 = 348.
		for (const item of [host, tall]) {
			item.classList.remove('position-fixed')
			item.classList.add('position-absolute')
			item.setAttribute('data-vn-place', 'top-start')
		}
		expect(host.getBoundingClientRect().top - box.getBoundingClientRect().top).toBeCloseTo(30, 0)
		expect(tall.getBoundingClientRect().height).toBeCloseTo(348, 0)
	})
})
