import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import themes from '../../../dist/src/styles/themes/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	blendColor,
	captureFrame,
	matchesColor,
	measureContrast,
	parseCSSColor,
	pressKeys,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../setupBrowser.js'
import { THEME_KEYS, adoptSheet, buildSortTable, readSortMark } from '../../setupStyles.js'

const teardown = createTeardown()
beforeEach(async () => {
	for (const text of [bootstrap, styles, themes]) {
		const adopted = adoptSheet(text)
		teardown.add(() => adopted.release())
	}
	await stageMedia({ motion: false })
	teardown.add(() => releaseMedia())
})
afterEach(() => teardown.destroy())

describe('design library integration', () => {
	it.each(CONTRAST_LOOKS)('lifts every showcased outline pairing in $name', async (look) => {
		for (const variant of THEME_KEYS.filter((key) =>
			['secondary', 'primary', 'danger'].includes(key),
		)) {
			for (const surface of [
				'bg-body',
				'bg-body-tertiary',
				...THEME_KEYS.map((key) => `alert alert-${key}`),
			]) {
				const fixture = render(
					`<section data-bs-theme="${look.mode}" data-vn-theme="${look.pack ? 'one-half' : 'default'}" class="bg-body text-body"><span tabindex="0">Park pointer</span><div class="${surface} contrast-outline"><button class="btn btn-outline-${variant}">Enabled</button><button class="btn btn-outline-${variant}" disabled>Disabled</button></div></section>`,
				)
				try {
					const button = requireValue(fixture.querySelector('button'))
					const disabled = requireValue(fixture.querySelector('button:disabled'))
					const backdrop = requireValue(
						parseCSSColor(readStyle(requireValue(button.parentElement), 'background-color')),
					)
					const label = `${look.name} ${variant} ${surface}`
					expect.soft(readContrast(button), `${label} rest`).toBeGreaterThanOrEqual(4.5)
					expect
						.soft(
							measureContrast(
								requireValue(parseCSSColor(readStyle(button, 'border-top-color'))),
								backdrop,
							),
							`${label} boundary`,
						)
						.toBeGreaterThanOrEqual(3)
					const rest = readStyle(button, 'background-color')
					await page.getByRole('button', { name: 'Enabled', exact: true }).hover()
					const hover = readStyle(button, 'background-color')
					expect.soft(hover, `${label} hover fill`).not.toBe(rest)
					expect.soft(matchesColor(hover, backdrop), `${label} visible hover`).toBe(false)
					expect.soft(readContrast(button), `${label} hover`).toBeGreaterThanOrEqual(4.5)
					button.classList.add('active')
					expect.soft(readStyle(button, 'background-color'), `${label} active fill`).not.toBe(hover)
					expect.soft(readContrast(button), `${label} active`).toBeGreaterThanOrEqual(4.5)
					button.classList.remove('active')
					await page.getByText('Park pointer', { exact: true }).hover()
					requireValue(fixture.querySelector<HTMLElement>('span')).focus()
					await pressKeys('Tab')
					button.focus()
					expect.soft(readContrast(button), `${label} focus`).toBeGreaterThanOrEqual(4.5)
					expect.soft(readStyle(button, 'outline-style'), `${label} focus ring`).toBe('solid')
					expect
						.soft(
							measureContrast(
								requireValue(parseCSSColor(readStyle(button, 'outline-color'))),
								backdrop,
							),
							`${label} focus boundary`,
						)
						.toBeGreaterThanOrEqual(3)
					expect
						.soft(readStyle(disabled, 'color'), `${label} disabled ink`)
						.not.toBe(readStyle(button, 'color'))
					expect
						.soft(Number(readStyle(disabled, 'opacity')), `${label} disabled opacity`)
						.toBeLessThan(1)
					button.blur()
				} finally {
					fixture.remove()
				}
			}
		}
	})

	it('lifts scoped outline ink and borders in every look and distinguishes interactive and disabled states', async () => {
		const fixture = render(
			'<section class="bg-body text-body"><span>Park pointer</span><div class="contrast-outline"><button class="btn btn-outline-secondary">Enabled</button><button class="btn btn-outline-secondary" disabled>Disabled</button></div><button class="btn btn-outline-secondary">Stock</button></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const [enabled, disabled, stock] = Array.from(fixture.querySelectorAll('button'))
		const button = requireValue(enabled)
		for (const pack of ['default', 'one-half']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				const ink = readContrast(button)
				const border = measureContrast(
					requireValue(parseCSSColor(readStyle(button, 'border-top-color'))),
					requireValue(parseCSSColor(readStyle(surface, 'background-color'))),
				)
				expect(ink, `${pack} ${mode} ink`).toBeGreaterThanOrEqual(4.5)
				expect(border, `${pack} ${mode} border`).toBeGreaterThanOrEqual(4.5)
				expect(readStyle(requireValue(disabled), 'color')).not.toBe(readStyle(button, 'color'))
				expect(Number(readStyle(requireValue(disabled), 'opacity'))).toBeLessThan(1)
				expect(
					matchesColor(
						readStyle(requireValue(stock), 'color'),
						readToken(requireValue(stock), '--vn-btn-outline-secondary-ink'),
					),
				).toBe(true)
				const rest = readStyle(button, 'background-color')
				await page.getByRole('button', { name: 'Enabled', exact: true }).hover()
				const hover = readStyle(button, 'background-color')
				expect(hover).not.toBe(rest)
				const hoverRatio = readContrast(button)
				expect(hoverRatio).toBeGreaterThanOrEqual(4.5)
				button.classList.add('active')
				expect(readStyle(button, 'background-color')).not.toBe(hover)
				const activeRatio = readContrast(button)
				expect(activeRatio).toBeGreaterThanOrEqual(4.5)
				button.classList.remove('active')
				await page.getByText('Park pointer', { exact: true }).hover()
				button.focus()
				expect(readStyle(button, 'outline-style')).toBe('solid')
				expect(Number.parseFloat(readStyle(button, 'outline-width'))).toBeGreaterThan(0)
				const [red, green, blue, alpha] = requireValue(
					parseCSSColor(readStyle(requireValue(disabled), 'color')),
				)
				const backdrop = requireValue(parseCSSColor(readStyle(surface, 'background-color')))
				const disabledRatio = measureContrast(
					blendColor(
						[red, green, blue, alpha * Number(readStyle(requireValue(disabled), 'opacity'))],
						backdrop,
					),
					backdrop,
				)
				console.info(
					'Outline ratios',
					JSON.stringify({
						pack,
						mode,
						ink,
						border,
						hover: hoverRatio,
						active: activeRatio,
						focus: readContrast(button),
						disabled: disabledRatio,
						stock: readContrast(requireValue(stock)),
					}),
				)
				button.blur()
			}
		}
	})

	it('paints scoped list, nav, pressed, and listbox selections subtly with a primary start edge and visible focus', () => {
		const rows =
			'<div class="list-group"><button class="list-group-item active">List</button></div><nav class="nav nav-pills"><button class="nav-link active">Nav</button></nav><div><button class="btn btn-outline-secondary" aria-pressed="true">Pressed</button></div><div data-vn-combobox><div class="dropdown-menu d-block position-static"><button class="dropdown-item" role="option" data-vn-active>Active</button><button class="dropdown-item" role="option" aria-selected="true">Selected</button></div></div>'
		const fixture = render(
			`<section class="bg-body text-body contrast-outline"><div class="select-subtle">${rows}</div><div>${rows}</div></section>`,
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const scope = requireValue(fixture.querySelector('.select-subtle'))
		const options = Array.from(scope.querySelectorAll('button'))
		expect(options).toHaveLength(5)
		for (const pack of ['default', 'one-half']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				for (const option of options) {
					expect(
						matchesColor(
							readStyle(option, 'color'),
							readToken(option, '--bs-primary-text-emphasis'),
						),
					).toBe(true)
					expect(
						matchesColor(
							readStyle(option, 'background-color'),
							readToken(option, '--bs-primary-bg-subtle'),
						),
					).toBe(true)
					expect(
						matchesColor(
							readStyle(option, 'border-inline-start-color'),
							readToken(option, '--bs-primary'),
						),
					).toBe(true)
					expect(readStyle(option, 'border-inline-start-width')).toBe('3px')
					expect(readContrast(option)).toBeGreaterThanOrEqual(4.5)
					option.focus()
					expect(readStyle(option, 'outline-style')).toBe('solid')
				}
				const stock = requireValue(
					surface.querySelector(':scope > div:not(.select-subtle) .list-group-item'),
				)
				expect(
					matchesColor(readStyle(stock, 'background-color'), readToken(stock, '--bs-primary')),
				).toBe(true)
				console.info('Selection ratio', pack, mode, readContrast(requireValue(options[0])))
			}
		}
		scope.setAttribute('dir', 'rtl')
		expect(readStyle(requireValue(options[0]), 'border-right-width')).toBe('3px')
		const host = requireValue(scope.querySelector('[data-vn-combobox]'))
		scope.classList.remove('select-subtle')
		host.classList.add('select-subtle')
		const active = requireValue(host.querySelector('[data-vn-active]'))
		expect(
			matchesColor(
				readStyle(active, 'background-color'),
				readToken(active, '--bs-primary-bg-subtle'),
			),
		).toBe(true)
	})

	it('applies responsive svh scales only from each Bootstrap breakpoint', async () => {
		teardown.add(() => page.viewport(1280, 720))
		for (const [breakpoint, width] of [
			['sm', 576],
			['md', 768],
			['lg', 992],
			['xl', 1200],
			['xxl', 1400],
		] as const) {
			const fixture = render(
				[25, 50, 75, 100]
					.map(
						(height) =>
							`<div class="svh-${breakpoint}-${height}"><div class="p-2">Natural</div></div>`,
					)
					.join('') + '<div><div class="p-2">Natural</div></div>',
			)
			try {
				for (const viewport of [width - 1, width, width + 1]) {
					await page.viewport(viewport, 800)
					const natural = requireValue(fixture.lastElementChild).getBoundingClientRect().height
					for (const [index, height] of [25, 50, 75, 100].entries()) {
						const actual = requireValue(fixture.children[index]).getBoundingClientRect().height
						expect(actual, `${breakpoint} ${viewport} ${height}`).toBe(
							viewport < width ? natural : height * 8,
						)
					}
				}
			} finally {
				fixture.remove()
			}
		}
	})

	it('lets flex children shrink only with the zero minimum utilities', () => {
		const fixture = render(
			'<div class="d-flex" style="width: 80px"><div class="min-w-0"><span class="text-nowrap">Long unbroken content</span></div></div><div class="d-flex flex-column" style="height: 20px"><div class="min-h-0"><div class="p-5">Tall</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		for (const [name, property] of [
			['min-w-0', 'min-width'],
			['min-h-0', 'min-height'],
		]) {
			const child = requireValue(fixture.querySelector(`.${name}`))
			expect(readStyle(child, requireValue(property))).toBe('0px')
			const held =
				name === 'min-w-0'
					? child.getBoundingClientRect().width
					: child.getBoundingClientRect().height
			expect(held).toBe(name === 'min-w-0' ? 80 : 20)
			child.classList.remove(requireValue(name))
			expect(readStyle(child, requireValue(property))).toBe('auto')
			expect(
				name === 'min-w-0'
					? child.getBoundingClientRect().width
					: child.getBoundingClientRect().height,
			).toBeGreaterThan(held)
		}
	})

	it('skins native progress with Bootstrap track geometry and mode tokens with a native forced-colors fallback', async () => {
		const fixture = render(
			'<section><progress value="35" max="100" aria-label="Route"></progress><div class="progress"><div class="progress-bar"></div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const progress = requireValue(fixture.querySelector('progress'))
		const stock = requireValue(fixture.querySelector('.progress'))
		for (const pack of ['default', 'one-half']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				for (const property of ['height', 'border-radius', 'background-color'])
					expect(readStyle(progress, property), `${pack} ${mode} ${property}`).toBe(
						readStyle(stock, property),
					)
				expect(readStyle(progress, 'appearance')).toBe('none')
				expect(progress.position).toBe(0.35)
				await captureFrame({
					path: `../../../tmp/captures/lib/progress-${pack}-${mode}.png`,
					width: 390,
					height: 844,
					element: surface,
				})
			}
		}
		await stageMedia({ forced: true })
		expect(readStyle(progress, 'appearance')).toBe('none')
		expect(readStyle(progress, 'forced-color-adjust')).toBe('none')
		expect(readStyle(progress, 'border-top-style')).toBe('solid')
		expect(readStyle(progress, 'border-top-width')).toBe('1px')
		expect(
			matchesColor(
				readStyle(progress, 'border-top-color'),
				requireValue(parseCSSColor('CanvasText')),
			),
		).toBe(true)
		await captureFrame({
			path: '../../../tmp/captures/lib/progress-forced.png',
			width: 390,
			height: 844,
			element: surface,
		})
	})

	it('keeps a quiet both-ways sort cue at rest and a stable header width across sort states', async () => {
		const fixture = render(buildSortTable('light'))
		teardown.add(() => fixture.remove())
		const header = requireValue(fixture.querySelector('th'))
		const button = requireValue(header.querySelector('button'))
		const width = button.getBoundingClientRect().width
		expect(readSortMark(button).content).toBe('""')
		expect(readStyle(button, 'border-top-width', '::after')).not.toBe('0px')
		expect(readStyle(button, 'border-bottom-width', '::after')).not.toBe('0px')
		await captureFrame({
			path: '../../../tmp/captures/lib/sort-rest.png',
			width: 390,
			height: 844,
			element: fixture,
		})
		for (const value of ['ascending', 'descending', 'none']) {
			header.setAttribute('aria-sort', value)
			expect(button.getBoundingClientRect().width).toBe(width)
			expect(readSortMark(button).vertex).toBe(
				value === 'ascending' ? 'up' : value === 'descending' ? 'down' : undefined,
			)
		}
		requireValue(fixture.querySelector('table')).removeAttribute('data-vn-table')
		expect(readSortMark(button).content).toBe('none')
	})

	it('keeps match highlights at rest and removes their fill on semibold active options', () => {
		const fixture = render(
			'<div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item">Rest</div><div role="option" class="dropdown-item" aria-selected="true">Active</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const [rest, active] = Array.from(fixture.querySelectorAll('[role="option"]'))
		expect(readStyle(requireValue(active), 'background-color', '::highlight(vn-match)')).toBe(
			'rgba(0, 0, 0, 0)',
		)
		expect(readStyle(requireValue(active), 'font-weight')).toBe('600')
		expect(
			matchesColor(
				readStyle(requireValue(rest), 'background-color', '::highlight(vn-match)'),
				readToken(requireValue(rest), '--bs-highlight-bg'),
			),
		).toBe(true)
	})

	it('sets dashed borders only on an opted-in border', () => {
		const fixture = render('<div class="border border-dashed"></div><div class="border"></div>')
		teardown.add(() => fixture.remove())
		expect(readStyle(requireValue(fixture.firstElementChild), 'border-top-style')).toBe('dashed')
		expect(readStyle(requireValue(fixture.lastElementChild), 'border-top-style')).toBe('solid')
	})
})
