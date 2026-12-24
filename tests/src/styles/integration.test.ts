import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import themes from '../../../dist/src/styles/themes/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	adoptSheet,
	blendColor,
	captureFrame,
	matchesColor,
	measureContrast,
	paintImage,
	parkPointer,
	parseCSSColor,
	pressKeys,
	readAccessibilityNode,
	readBackdrop,
	readContrast,
	readName,
	readStyle,
	readText,
	readToken,
	releaseMedia,
	render,
	stageMedia,
	waitForAnimations,
	waitForFrame,
} from '@orkestrel/test/browser'
import {
	createVeneerAutocomplete,
	createVeneerCombobox,
	createVeneerPalette,
	createVeneerTagger,
	hasListboxPopover,
	readListboxAnatomy,
} from '@src/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	CONTRAST_LOOKS,
	matchesTokenColor,
	readInlineShortfall,
	renderComboboxFixture,
	renderContrastLook,
	renderListboxFixture,
	renderPaletteFixture,
	renderSurfaceLook,
	renderTagsFixture,
} from '../../setupBrowser.js'
import { THEME_KEYS, buildSortTable, readSequences, readSortMark } from '../../setupStyles.js'

const teardown = createTeardown()
describe('design library integration', () => {
	afterEach(() => teardown.destroy())

	beforeEach(async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
	})

	it.each(CONTRAST_LOOKS)('lifts every showcased outline pairing in $name', async (look) => {
		for (const variant of THEME_KEYS.filter((key) =>
			['secondary', 'primary', 'success', 'danger'].includes(key),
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
				// The scope lifts ink and borders only; focus keeps Bootstrap's own button shadow.
				expect(readStyle(button, 'outline-style')).toBe('none')
				expect(readStyle(button, 'box-shadow')).not.toBe('none')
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

	it("paints a list row, a nav pill, a listbox option, and a current tree row with Bootstrap's solid active fill at the weight of their rest neighbours", () => {
		const fixture = render(
			'<section class="bg-body text-body contrast-outline"><div class="list-group"><button class="list-group-item active" aria-current="true">Inbox</button><button class="list-group-item">Archive</button></div><nav class="nav nav-pills"><button class="nav-link active" aria-current="page">Overview</button><button class="nav-link">Shipments</button></nav><div data-vn-combobox><div class="dropdown-menu d-block position-static"><button class="dropdown-item" role="option" aria-selected="true">Gdańsk</button><button class="dropdown-item" role="option" aria-selected="false">Gdynia</button></div></div><div class="list-group" role="tree" aria-label="Folders" data-vn-tree><div class="list-group-item" role="treeitem" aria-level="1" aria-current="location">Projects</div><div class="list-group-item" role="treeitem" aria-level="1">Archive</div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		// Each selected item, its unselected neighbour, and the Bootstrap tokens its active paint reads.
		const pairs = [
			['.list-group:not([role]) > :first-child', '--bs-list-group-active'],
			['.nav-pills > :first-child', '--bs-nav-pills-link-active'],
			['[role="option"]:first-child', '--bs-dropdown-link-active'],
			['[role="tree"] > :first-child', '--bs-list-group-active'],
		].map(([selector, prefix]) => {
			const selected = requireValue(surface.querySelector<HTMLElement>(`${selector}`))
			return { selected, rest: requireValue(selected.nextElementSibling), prefix }
		})
		const readings: unknown[] = []
		for (const pack of ['default', 'one-half']) {
			surface.setAttribute('data-vn-theme', pack)
			for (const mode of ['light', 'dark']) {
				surface.setAttribute('data-bs-theme', mode)
				for (const { selected, rest, prefix } of pairs) {
					readings.push([
						pack,
						mode,
						selected.textContent,
						matchesColor(
							readStyle(selected, 'background-color'),
							readToken(selected, `${prefix}-bg`),
						),
						matchesColor(readStyle(selected, 'color'), readToken(selected, `${prefix}-color`)),
						readContrast(selected) >= 4.5,
						readStyle(selected, 'font-weight') === readStyle(rest, 'font-weight'),
						// No start edge: the fill alone carries the selection, as Bootstrap draws it.
						readStyle(selected, 'border-inline-start-width') ===
							readStyle(rest, 'border-inline-start-width'),
					])
				}
				console.info('Selection ratio', pack, mode, readContrast(requireValue(pairs[0]).selected))
			}
		}
		expect(readings).toEqual(
			['default', 'one-half'].flatMap((pack) =>
				['light', 'dark'].flatMap((mode) =>
					['Inbox', 'Overview', 'Gdańsk', 'Projects'].map((name) => [
						pack,
						mode,
						name,
						true,
						true,
						true,
						true,
						true,
					]),
				),
			),
		)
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

	it('floors a table-cell select at its widest option only with min-w-max and moves no cell of a table without one', () => {
		const options = ['Hardware', 'Software', 'Services', 'Protection', 'Other']
		const head = '<thead><tr><th class="w-100">Product</th><th>Type</th></tr></thead>'
		const fixture = render(
			`<table class="table" style="width: 600px">${head}<tbody><tr><td>Anvil</td><td><select class="form-select form-select-sm min-w-max">${options.map((option) => `<option>${option}</option>`).join('')}</select></td></tr></tbody></table>` +
				`<table class="table" style="width: 600px">${head}<tbody><tr><td>Anvil</td><td>Tools</td></tr></tbody></table>`,
		)
		teardown.add(() => fixture.remove())
		const select = requireValue(fixture.querySelector('select'))
		const cells = Array.from(
			requireValue(fixture.querySelectorAll('table')[1]).querySelectorAll('th, td'),
		)
		// The class floors the select at its widest option, whichever option is selected.
		const floored = options.map((option) => {
			select.value = option
			return select.getBoundingClientRect().width
		})
		expect(Math.min(...floored)).toBe(Math.max(...floored))
		expect(readInlineShortfall(select)).toBeLessThanOrEqual(0.5)
		const held = cells.map((cell) => cell.getBoundingClientRect().width)
		// Control: a sheet that neutralizes the rule leaves the select cut and moves no cell of the
		// table without a control.
		const neutral = adoptSheet('.min-w-max { min-width: auto }')
		try {
			expect(readInlineShortfall(select)).toBeGreaterThan(0.5)
			expect(cells.map((cell) => cell.getBoundingClientRect().width)).toEqual(held)
		} finally {
			neutral.release()
		}
		// Control: without the class the select falls to the header's width and cuts its widest option.
		select.classList.remove('min-w-max')
		expect(readInlineShortfall(select)).toBeGreaterThan(0.5)
		const cut = options.map((option) => {
			select.value = option
			return select.getBoundingClientRect().width
		})
		expect(Math.max(...cut)).toBeLessThan(requireValue(floored[0]))
		expect(cells.map((cell) => cell.getBoundingClientRect().width)).toEqual(held)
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

	it('keeps match highlights at rest and removes their fill on active options at the rest weight', () => {
		const fixture = render(
			'<div data-vn-combobox><div class="dropdown-menu d-block position-static"><div role="option" class="dropdown-item">Rest</div><div role="option" class="dropdown-item" aria-selected="true">Active</div></div></div>',
		)
		teardown.add(() => fixture.remove())
		const [rest, active] = Array.from(fixture.querySelectorAll('[role="option"]'))
		expect(readStyle(requireValue(active), 'background-color', '::highlight(vn-match)')).toBe(
			'rgba(0, 0, 0, 0)',
		)
		expect(readStyle(requireValue(active), 'font-weight')).toBe(
			readStyle(requireValue(rest), 'font-weight'),
		)
		expect(
			matchesColor(
				readStyle(requireValue(rest), 'background-color', '::highlight(vn-match)'),
				readToken(requireValue(rest), '--bs-highlight-bg'),
			),
		).toBe(true)
	})

	it('presents every listbox kind by its anatomy: a popup under its field at its width that takes the larger side below 36rem, and the palette list in flow', async () => {
		// The presenting kinds are the engines whose code, outside comments, constructs the listbox.
		const sources = import.meta.glob<string>('../../../src/browser/Veneer*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const kinds = Object.entries(sources)
			.filter(([, source]) =>
				source.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//gu, '').includes('new VeneerListbox('),
			)
			.map(([path]) => path.slice(path.lastIndexOf('/Veneer') + 7, -3).toLowerCase())
			.sort()
		expect(kinds).toStrictEqual(['autocomplete', 'combobox', 'palette', 'tagger'])
		// Control: the engine's own example constructs it inside a comment, which the census skips.
		expect(sources['../../../src/browser/VeneerListbox.ts']).toContain('new VeneerListbox(')
		const width = innerWidth
		const height = innerHeight
		teardown.add(() => page.viewport(width, height))
		const readings: string[] = []
		// At 844 the field sits 380 px down, with the list's room below it. At 580 and at 574 the
		// field sits 2 px below the middle, so the room below holds every list at 390 px, whose touch
		// rows are 44 px, and the room above is larger. Only the short-viewport rule, under 36rem
		// (576 px), takes the larger side over a side that holds the list; 580 is its control.
		for (const room of [844, 580, 574]) {
			await page.viewport(390, room)
			// Control: a planted host the sheet does not name holds an anatomy the contract accepts.
			for (const kind of [...kinds, 'planted']) {
				const fixture =
					kind === 'combobox'
						? renderComboboxFixture()
						: kind === 'tagger'
							? renderTagsFixture()
							: kind === 'palette'
								? renderPaletteFixture()
								: renderListboxFixture(kind === 'planted' ? { marker: 'data-vn-planted' } : {})
				fixture.root.setAttribute('style', 'position:absolute;top:0;left:16px;width:358px')
				const engine =
					kind === 'combobox'
						? createVeneerCombobox(fixture.host)
						: kind === 'tagger'
							? createVeneerTagger(fixture.host)
							: kind === 'palette'
								? createVeneerPalette(fixture.host)
								: kind === 'autocomplete'
									? createVeneerAutocomplete(fixture.host)
									: undefined
				try {
					const offset = fixture.host.getBoundingClientRect()
					fixture.root.style.top = `${room === 844 ? 380 : Math.ceil((room - offset.height) / 2) + 2 - offset.top}px`
					const anatomy = readListboxAnatomy(fixture.host)
					const unhosted = engine === undefined ? fixture.frame : undefined
					unhosted?.showPopover()
					const shown = engine !== undefined && 'show' in engine ? engine : undefined
					shown?.show()
					await waitForFrame()
					await waitForFrame()
					const field = fixture.host.getBoundingClientRect()
					const box = fixture.frame.getBoundingClientRect()
					const bounded = box.height > 0 && box.height <= 256
					const aligned = box.left === field.left && box.width === field.width
					const side = !fixture.frame.matches(':popover-open')
						? 'closed'
						: aligned && bounded && box.top === field.bottom + 2
							? 'below'
							: aligned && bounded && box.bottom === field.top - 2
								? 'above'
								: 'detached'
					readings.push(
						`${room} ${kind} ${hasListboxPopover(anatomy) ? 'popover' : 'list'} ${anatomy.frame === fixture.frame} ${readStyle(fixture.frame, 'position')} ${side}`,
					)
				} finally {
					engine?.destroy()
					fixture.root.remove()
				}
			}
		}
		expect(readings).toStrictEqual([
			'844 autocomplete popover true fixed below',
			'844 combobox popover true fixed below',
			'844 palette list true static closed',
			'844 tagger popover true fixed below',
			'844 planted popover true absolute detached',
			'580 autocomplete popover true fixed below',
			'580 combobox popover true fixed below',
			'580 palette list true static closed',
			'580 tagger popover true fixed below',
			'580 planted popover true absolute detached',
			'574 autocomplete popover true fixed above',
			'574 combobox popover true fixed above',
			'574 palette list true static closed',
			'574 tagger popover true fixed above',
			'574 planted popover true absolute detached',
		])
	})

	it('sets dashed borders only on an opted-in border', () => {
		const fixture = render('<div class="border border-dashed"></div><div class="border"></div>')
		teardown.add(() => fixture.remove())
		expect(readStyle(requireValue(fixture.firstElementChild), 'border-top-style')).toBe('dashed')
		expect(readStyle(requireValue(fixture.lastElementChild), 'border-top-style')).toBe('solid')
	})
})

describe('style additions in the published cascade', () => {
	afterEach(() => teardown.destroy())

	beforeEach(() => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
	})

	// S15
	it('keeps flush geometry, a contrasting rest edge, focus paint, text states, and a dashed changed edge that yields to focus, read-only, and disabled', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				'<input class="form-control form-control-flush" aria-label="Route" value="North pier"><input class="form-control" aria-label="Stock" value="North pier">',
			)
			teardown.add(() => fixture.remove())
			const input = requireValue(fixture.querySelector('input'))
			const stock = requireValue(fixture.querySelectorAll('input')[1])
			const surface = requireValue(parseCSSColor(readToken(input, '--bs-body-bg')))
			const edge = requireValue(parseCSSColor(readStyle(input, 'border-bottom-color')))
			expect(
				measureContrast(blendColor(edge, surface), surface),
				`${look.name}`,
			).toBeGreaterThanOrEqual(3)
			expect(readStyle(input, 'padding')).toBe(readStyle(stock, 'padding'))
			const height = input.getBoundingClientRect().height
			expect(readStyle(input, 'border-top-left-radius'), `${look.name} rest radius`).toBe('0px')
			await page.elementLocator(input).hover()
			expect(readStyle(input, 'border-top-left-radius'), `${look.name} hover radius`).toBe(
				readStyle(stock, 'border-top-left-radius'),
			)
			expect(
				matchesColor(readStyle(input, 'border-top-color'), readToken(input, '--bs-border-color')),
				`${look.name} hover box`,
			).toBe(true)
			input.focus()
			expect(readStyle(input, 'border-top-left-radius'), `${look.name} focus radius`).toBe(
				readStyle(stock, 'border-top-left-radius'),
			)
			expect(
				matchesColor(
					readStyle(input, 'border-top-color'),
					readToken(input, '--vn-form-focus-border'),
				),
				`${look.name} focus box`,
			).toBe(true)
			expect(
				matchesColor(
					readStyle(input, 'border-bottom-color'),
					readToken(input, '--vn-form-focus-border'),
				),
			).toBe(true)
			expect(readStyle(input, 'box-shadow')).not.toBe('none')
			input.blur()
			for (const attribute of ['readonly', 'disabled']) {
				input.setAttribute(attribute, '')
				expect(input.getBoundingClientRect().height).toBe(height)
				expect(readStyle(input, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				expect(readStyle(input, 'border-bottom-color')).toBe('rgba(0, 0, 0, 0)')
				input.removeAttribute(attribute)
			}
		}
		// The changed mark is set by hand on fixtures that carry no form engine and no `data-vn-form`
		// host, so the rule must key on the marked control itself. A plain field carrying the attribute
		// paints as stock.
		await parkPointer()
		const changed =
			'<input class="form-control form-control-flush" data-state="changed" data-vn-changed value="NP-16" aria-label="Changed berth"><input class="form-control form-control-flush" data-state="saved" value="NP-14" aria-label="Saved berth"><table class="table"><tbody><tr><td><input class="form-control form-control-flush" data-state="cell" data-vn-changed value="0.95" aria-label="Changed price"></td></tr></tbody></table><input class="form-control" data-state="plain" data-vn-changed value="NP-16" aria-label="Plain changed berth"><input class="form-control" data-state="stock" value="NP-14" aria-label="Plain saved berth">'
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderSurfaceLook(look, '', changed)
			teardown.add(() => fixture.remove())
			for (const surface of fixture.querySelectorAll<HTMLElement>('[data-surface]')) {
				const saved = requireValue(surface.querySelector('[data-state="saved"]'))
				for (const input of surface.querySelectorAll<HTMLElement>(
					'.form-control-flush[data-vn-changed]',
				)) {
					const label = `${look.name} ${surface.dataset.surface} ${input.dataset.state}`
					expect
						.soft(
							matchesColor(
								readStyle(input, 'border-bottom-color'),
								readToken(input, '--bs-warning-text-emphasis'),
							),
							`${label} changed edge color`,
						)
						.toBe(true)
					expect
						.soft(readStyle(input, 'border-bottom-style'), `${label} changed edge style`)
						.toBe('dashed')
					const backdrop = readBackdrop(input, CANVAS_COLOR)
					const edge = requireValue(parseCSSColor(readStyle(input, 'border-bottom-color')))
					expect
						.soft(
							measureContrast(blendColor(edge, backdrop), backdrop),
							`${label} changed edge contrast`,
						)
						.toBeGreaterThanOrEqual(3)
					for (const property of ['padding', 'border-bottom-width', 'box-shadow'])
						expect
							.soft(readStyle(input, property), `${label} ${property}`)
							.toBe(readStyle(saved, property))
					expect
						.soft(input.getBoundingClientRect().height, `${label} height`)
						.toBe(saved.getBoundingClientRect().height)
				}
				const plain = requireValue(surface.querySelector('[data-state="plain"]'))
				const stock = requireValue(surface.querySelector('[data-state="stock"]'))
				for (const property of ['border-bottom-color', 'border-bottom-style', 'border-top-color'])
					expect
						.soft(
							readStyle(plain, property),
							`${look.name} ${surface.dataset.surface} plain ${property}`,
						)
						.toBe(readStyle(stock, property))
			}
			const input = requireValue(
				fixture.querySelector<HTMLInputElement>('[data-surface="body"] [data-state="changed"]'),
			)
			try {
				await page.elementLocator(input).hover()
				expect
					.soft(readStyle(input, 'border-bottom-style'), `${look.name} hover edge style`)
					.toBe('dashed')
				expect
					.soft(
						matchesColor(
							readStyle(input, 'border-bottom-color'),
							readToken(input, '--bs-warning-text-emphasis'),
						),
						`${look.name} hover edge color`,
					)
					.toBe(true)
				expect
					.soft(
						matchesColor(
							readStyle(input, 'border-top-color'),
							readToken(input, '--bs-border-color'),
						),
						`${look.name} hover box`,
					)
					.toBe(true)
			} finally {
				await parkPointer()
			}
			input.focus()
			expect
				.soft(readStyle(input, 'border-bottom-style'), `${look.name} focus edge style`)
				.toBe('solid')
			for (const side of ['top', 'right', 'bottom', 'left'])
				expect
					.soft(
						matchesColor(
							readStyle(input, `border-${side}-color`),
							readToken(input, '--vn-form-focus-border'),
						),
						`${look.name} focus ${side}`,
					)
					.toBe(true)
			expect.soft(readStyle(input, 'box-shadow'), `${look.name} focus ring`).not.toBe('none')
			input.blur()
			expect
				.soft(readStyle(input, 'border-bottom-style'), `${look.name} blur edge style`)
				.toBe('dashed')
			for (const attribute of ['readonly', 'disabled']) {
				input.setAttribute(attribute, '')
				expect
					.soft(readStyle(input, 'border-bottom-color'), `${look.name} ${attribute} edge`)
					.toBe('rgba(0, 0, 0, 0)')
				input.removeAttribute(attribute)
			}
			// A control inside a disabled fieldset is disabled without carrying the attribute itself.
			const held = renderContrastLook(
				look,
				'',
				'<fieldset disabled><input class="form-control form-control-flush" data-vn-changed value="NP-16" aria-label="Held changed berth"></fieldset>',
			)
			teardown.add(() => held.remove())
			const fieldset = requireValue(held.querySelector('input'))
			expect([fieldset.matches(':disabled'), fieldset.hasAttribute('disabled')]).toEqual([
				true,
				false,
			])
			expect
				.soft(readStyle(fieldset, 'border-bottom-color'), `${look.name} disabled fieldset edge`)
				.toBe('rgba(0, 0, 0, 0)')
		}
		// Forced colors replace every color, so the dashed style alone tells a changed field apart.
		await stageMedia({ forced: true })
		const forced = render(changed)
		teardown.add(() => forced.remove())
		expect
			.soft(
				readStyle(
					requireValue(forced.querySelector('[data-state="changed"]')),
					'border-bottom-style',
				),
				'forced changed edge style',
			)
			.toBe('dashed')
		expect
			.soft(
				readStyle(
					requireValue(forced.querySelector('[data-state="saved"]')),
					'border-bottom-style',
				),
				'forced rest edge style',
			)
			.toBe('solid')
	})

	// S6
	it('turns the summary chevron and opens exclusive native disclosures by keyboard with reduced motion', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<details name="route"><summary>Departure</summary><p>North pier</p></details><details name="route"><summary>Arrival</summary><p>South pier</p></details>',
		)
		teardown.add(() => fixture.remove())
		const first = requireValue(fixture.querySelector('details'))
		const second = requireValue(fixture.querySelectorAll('details')[1])
		const summary = requireValue(first.querySelector('summary'))
		expect(readStyle(summary, 'border-right-width', '::before')).toBe('2px')
		expect(readStyle(summary, 'list-style-type')).toBe('none')
		summary.focus()
		await pressKeys('{Enter}')
		expect(first.open).toBe(true)
		expect(getComputedStyle(summary, '::before').transform).not.toBe('none')
		expect(getComputedStyle(summary, '::before').transitionDuration).toBe('0s')
		expect(getComputedStyle(first, '::details-content').transitionDuration).toBe('0s')
		await pressKeys('{Tab}{Enter}')
		expect(second.open).toBe(true)
		expect(first.open).toBe(false)
		expect(readStyle(first, 'interpolate-size')).toBe('allow-keywords')
	})

	// S6
	it('draws one chevron for a summary, a tree row, and a table detail toggle, turning over 0.2s and not at all under reduced motion', async () => {
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<details><summary>Departure</summary><p>North pier</p></details><div class="list-group" role="tree" aria-label="Folders" data-vn-tree><div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false">Projects</div></div><table data-vn-table><tbody><tr data-table-key="a"><td><button type="button" data-table-expand aria-expanded="false">Details</button></td></tr></tbody></table>',
		)
		teardown.add(() => fixture.remove())
		const details = requireValue(fixture.querySelector('details'))
		const row = requireValue(fixture.querySelector<HTMLElement>('[role="treeitem"]'))
		const toggle = requireValue(fixture.querySelector<HTMLElement>('button[data-table-expand]'))
		const marks = [
			[requireValue(details.querySelector('summary')), '::before'],
			[row, '::before'],
			[toggle, '::after'],
		] as const
		const geometry = [
			'inline-size',
			'block-size',
			'border-top-width',
			'border-right-width',
			'border-bottom-width',
			'border-left-width',
			'border-right-style',
			'border-bottom-style',
		]
		for (const [element, pseudo] of marks) {
			expect(geometry.map((property) => readStyle(element, property, pseudo))).toEqual([
				'7px',
				'7px',
				'0px',
				'2px',
				'2px',
				'0px',
				'solid',
				'solid',
			])
			// The stroke takes the text color of the control it marks.
			expect(
				matchesColor(readStyle(element, 'border-right-color', pseudo), readStyle(element, 'color')),
			).toBe(true)
		}
		await stageMedia({ motion: true })
		for (const [element, pseudo] of marks)
			expect(
				['transition-property', 'transition-duration', 'transition-timing-function'].map(
					(property) => readStyle(element, property, pseudo),
				),
			).toEqual(['transform', '0.2s', 'ease-in-out'])
		const content = getComputedStyle(details, '::details-content')
		expect([content.transitionDuration, content.transitionTimingFunction]).toEqual([
			'0.35s, 0.35s',
			'ease, ease',
		])
		await stageMedia({ motion: false })
		for (const [element, pseudo] of marks)
			expect(readStyle(element, 'transition-duration', pseudo)).toBe('0s')
		expect(getComputedStyle(details, '::details-content').transitionDuration).toBe('0s')
		// Control: opening turns each chevron away from its closed transform, at once without motion.
		const closed = marks.map(([element, pseudo]) => readStyle(element, 'transform', pseudo))
		details.open = true
		row.setAttribute('aria-expanded', 'true')
		toggle.setAttribute('aria-expanded', 'true')
		for (const [index, [element, pseudo]] of marks.entries())
			expect(readStyle(element, 'transform', pseudo)).not.toBe(closed[index])
		await stageMedia({ forced: true })
		// Forced colors keep the border stroke, which the system text color paints.
		for (const [element, pseudo] of marks) {
			expect(readStyle(element, 'border-right-style', pseudo)).toBe('solid')
			expect(readStyle(element, 'border-right-width', pseudo)).toBe('2px')
		}
	})

	// S7
	it('gives native meters progress tokens and semantic emphasis paints in every look', async () => {
		const sheet = adoptSheet(styles)
		teardown.add(() => sheet.release())
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				'<meter min="0" max="100" low="30" high="70" optimum="90" value="80" aria-label="Capacity">80%</meter>',
			)
			teardown.add(() => fixture.remove())
			const meter = requireValue(fixture.querySelector('meter'))
			expect(readStyle(meter, 'appearance')).toBe('none')
			expect(readToken(meter, '--bs-progress-height')).toBe('1rem')
			expect((await readAccessibilityNode(meter)).role).toBe('meter')
			const surface = requireValue(parseCSSColor(readToken(meter, '--bs-secondary-bg')))
			for (const [state, key] of Object.entries({
				optimum: 'success',
				suboptimum: 'warning',
				'even-less-good': 'danger',
			})) {
				const declared = readSequences(sheet.sheet).normal.filter(
					({ selector, property }) =>
						selector.includes(`::-webkit-meter-${state}-value`) && property === 'background-color',
				)
				const own =
					look.mode === 'light'
						? declared.filter(({ selector }) => !selector.includes('dark'))
						: declared.filter(
								({ selector }) => selector.includes('dark') && !selector.includes('light'),
							)
				const fill = requireValue(own.at(-1)).value
				const token = requireValue(/var\((--[a-z-]+)\)/u.exec(fill)?.at(1))
				const color = requireValue(parseCSSColor(readToken(meter, token)))
				expect(
					measureContrast(color, surface),
					`${look.name} ${key} ${token}`,
				).toBeGreaterThanOrEqual(3)
				const solid = look.mode === 'light' ? ['success', 'danger'] : ['warning']
				expect(token, `${look.name} ${key}`).toBe(
					solid.includes(key) ? `--bs-${key}` : `--bs-${key}-text-emphasis`,
				)
			}
			expect(getComputedStyle(meter).boxShadow, `${look.name} track`).toBe('none')
			expect(getComputedStyle(meter, '::-webkit-meter-bar').boxShadow, `${look.name} bar`).toBe(
				'none',
			)
		}
		for (const state of ['optimum', 'suboptimum', 'even-less-good']) {
			expect(
				readSequences(sheet.sheet).normal.some(
					({ selector, property, value }) =>
						selector.includes(`::-webkit-meter-${state}-value`) &&
						property === 'background-image' &&
						value === 'none',
				),
			).toBe(true)
		}
		expect(
			readSequences(sheet.sheet).normal.some(
				({ selector, property }) =>
					selector.includes('meter') &&
					(property === 'box-shadow' || property === '--bs-progress-box-shadow'),
			),
		).toBe(false)
	})

	// S7
	it('paints each native meter fill down the full height of its track in light and dark at native scale', async () => {
		for (const look of CONTRAST_LOOKS.filter(({ pack }) => !pack)) {
			const fixture = renderContrastLook(
				look,
				'',
				'<meter min="0" max="100" low="30" high="70" optimum="90" value="80" aria-label="Capacity">80%</meter>',
			)
			teardown.add(() => fixture.remove())
			const meter = requireValue(fixture.querySelector('meter'))
			// Chromium exposes no geometry for a meter pseudo-element, so the shot's pixels are read.
			const shot = requireValue(
				await paintImage(await page.screenshot({ element: meter, save: false })),
			)
			const { width, height } = shot.canvas
			// Native scale: the shot holds the meter's box at one device pixel per CSS pixel.
			expect(height, `${look.name} scale`).toBe(
				meter.getBoundingClientRect().height * devicePixelRatio,
			)
			// The value of 80 paints the fill across the left four fifths; the track shows past it. Each
			// height counts the rows of one column that paint its color.
			const fill = readToken(
				meter,
				look.mode === 'light' ? '--bs-success' : '--bs-success-text-emphasis',
			)
			const track = readStyle(meter, 'background-color')
			const filled = shot.getImageData(Math.floor(width * 0.4), 0, 1, height).data
			const bare = shot.getImageData(Math.floor(width * 0.95), 0, 1, height).data
			const rows = Array.from({ length: height }, (_, row) => row * 4)
			expect(
				{
					track: rows.filter((index) =>
						matchesColor(`rgb(${Array.from(bare.subarray(index, index + 3)).join(', ')})`, track),
					).length,
					fill: rows.filter((index) =>
						matchesColor(`rgb(${Array.from(filled.subarray(index, index + 3)).join(', ')})`, fill),
					).length,
				},
				`${look.name} heights`,
			).toStrictEqual({ track: height, fill: height })
		}
	})

	// N4
	it('paints current navigation, pages, and list items like active while false and empty stay at rest', () => {
		for (const [parent, child, tag] of [
			['nav nav-pills', 'nav-link', 'a'],
			['nav nav-tabs', 'nav-link', 'a'],
			['nav nav-underline', 'nav-link', 'a'],
			['pagination', 'page-link', 'a'],
			['list-group', 'list-group-item', 'li'],
		]) {
			const fixture = render(
				`<div class="${parent}"><${tag} class="${child}" aria-current="step">Current</${tag}><${tag} class="${child} active">Active</${tag}><${tag} class="${child}" aria-current="false">False</${tag}><${tag} class="${child}" aria-current="">Empty</${tag}><${tag} class="${child}">Rest</${tag}></div>`,
			)
			teardown.add(() => fixture.remove())
			const [current, active, falseItem, empty, rest] = Array.from(
				requireValue(fixture.firstElementChild).children,
			).map((element) =>
				['color', 'background-color', 'border-bottom-color', 'font-weight'].map((property) =>
					readStyle(element, property),
				),
			)
			expect(current, `${parent}`).toEqual(active)
			expect(falseItem, `${parent}`).toEqual(rest)
			expect(empty, `${parent}`).toEqual(rest)
			expect(current, `${parent}`).not.toEqual(rest)
		}
	})

	// S5
	it('derives completed steps from the current step and keeps authored state text', async () => {
		const fixture = render(
			'<ol class="list-group list-group-numbered list-group-horizontal-sm steps"><li class="list-group-item">Booked<span class="visually-hidden"> Completed</span></li><li class="list-group-item" aria-current="step">Loading</li><li class="list-group-item">Delivered</li></ol>',
		)
		teardown.add(() => fixture.remove())
		const [done, current, future] = Array.from(fixture.querySelectorAll('li'))
		const doneItem = requireValue(done)
		const currentItem = requireValue(current)
		const futureItem = requireValue(future)
		// The current step takes the solid current paint Bootstrap's `.active` draws, at the rest weight.
		expect(matchesTokenColor(currentItem, 'color', '--bs-list-group-active-color')).toBe(true)
		expect(matchesTokenColor(currentItem, 'background-color', '--bs-list-group-active-bg')).toBe(
			true,
		)
		expect(
			matchesTokenColor(currentItem, 'border-top-color', '--bs-list-group-active-border-color'),
		).toBe(true)
		expect(readStyle(currentItem, 'font-weight')).toBe(readStyle(doneItem, 'font-weight'))
		// A completed step keeps body ink, no fill, and a success check mask beside its hidden word.
		expect(matchesTokenColor(doneItem, 'color', '--bs-body-color')).toBe(true)
		expect(readStyle(doneItem, 'background-color')).toBe(readStyle(futureItem, 'background-color'))
		const check = getComputedStyle(doneItem, '::after')
		expect(check.content).toBe('""')
		expect(check.maskImage).toContain('data:image/svg+xml')
		expect(
			matchesColor(check.backgroundColor, readToken(doneItem, '--bs-success-text-emphasis')),
		).toBe(true)
		expect(check.width).toBe(readStyle(doneItem, 'font-size'))
		expect(readText(doneItem)).toContain('Completed')
		// A later step reads in the secondary color and draws no check.
		expect(matchesTokenColor(futureItem, 'color', '--bs-secondary-color')).toBe(true)
		expect(getComputedStyle(futureItem, '::after').content).toBe('none')
		// Invalid keeps the danger triad.
		futureItem.setAttribute('aria-invalid', 'true')
		expect(matchesTokenColor(futureItem, 'color', '--bs-danger-text-emphasis')).toBe(true)
		expect(matchesTokenColor(futureItem, 'background-color', '--bs-danger-bg-subtle')).toBe(true)
		currentItem.removeAttribute('aria-current')
		expect(getComputedStyle(doneItem, '::after').content).toBe('none')
		expect(readStyle(doneItem, 'font-weight')).toBe(readStyle(currentItem, 'font-weight'))
	})

	// S2
	it('gives each status a distinct glyph, theme token, 1em box, and accessible name', async () => {
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				THEME_KEYS.map(
					(key) =>
						`<span class="status-dot status-dot-${key}" role="img" aria-label="${key}"></span>`,
				).join(''),
			)
			teardown.add(() => fixture.remove())
			const shapes = new Set<string>()
			for (const mark of fixture.querySelectorAll('[role="img"]')) {
				const key = requireValue(mark.getAttribute('aria-label'))
				shapes.add(readStyle(mark, 'mask-image'))
				expect(readStyle(mark, 'mask-image')).toContain('data:image/svg+xml')
				expect(readStyle(mark, 'clip-path')).toBe('none')
				expect(
					matchesColor(
						readStyle(mark, 'background-color'),
						readToken(mark, `--bs-${key}-text-emphasis`),
					),
				).toBe(true)
				expect(readStyle(mark, 'width')).toBe(readStyle(mark, 'font-size'))
				expect(readStyle(mark, 'height')).toBe(readStyle(mark, 'font-size'))
				expect((await readAccessibilityNode(mark)).name).toBe(mark.getAttribute('aria-label'))
				for (const token of ['--bs-body-bg', '--bs-secondary-bg']) {
					const surface = requireValue(parseCSSColor(readToken(mark, token)))
					expect(
						measureContrast(
							requireValue(parseCSSColor(readStyle(mark, 'background-color'))),
							surface,
						),
						`${look.name} ${key} on ${token}`,
					).toBeGreaterThanOrEqual(3)
				}
			}
			expect(shapes.size).toBe(THEME_KEYS.length)
		}
	})

	// S4
	it('composes timeline markers with active, disabled, and flush list groups', () => {
		const fixture = render(
			'<ol class="list-group list-group-flush timeline"><li class="list-group-item">Booked</li><li class="list-group-item active">Loading</li><li class="list-group-item disabled">Delivered</li></ol>',
		)
		teardown.add(() => fixture.remove())
		expect(
			getComputedStyle(requireValue(fixture.querySelector('li:last-child')), '::after').content,
		).toBe('""')
		const secondary = readToken(requireValue(fixture.querySelector('li')), '--bs-secondary-color')
		const border = readToken(requireValue(fixture.querySelector('li')), '--bs-border-color')
		for (const item of fixture.querySelectorAll('li')) {
			const marker = getComputedStyle(item, '::before')
			expect(marker.content).toBe('""')
			expect(marker.borderTopWidth).toBe('1px')
			expect(matchesColor(marker.borderTopColor, secondary)).toBe(true)
			expect(parseFloat(marker.width)).toBeGreaterThan(0)
			expect(readStyle(item, 'border-left-width')).toBe('0px')
			// Only the active row fills its marker, in its own ink.
			expect(marker.backgroundColor === readStyle(item, 'color')).toBe(
				item.classList.contains('active'),
			)
		}
		const connector = getComputedStyle(requireValue(fixture.querySelector('li')), '::after')
		expect(matchesColor(connector.borderInlineStartColor, border)).toBe(true)
	})

	// S12
	it('styles opt-in keycaps and nested combinations without changing plain kbd', () => {
		const fixture = render(
			'<kbd>Plain</kbd><kbd class="keycap"><kbd>Ctrl</kbd> + <kbd>K</kbd></kbd>',
		)
		teardown.add(() => fixture.remove())
		const plain = requireValue(fixture.querySelector('kbd'))
		const keycap = requireValue(fixture.querySelector('.keycap'))
		const widths: Record<string, string> = {}
		const inked: Record<string, boolean> = {}
		const expectedWidths: Record<string, string> = {}
		const expectedInked: Record<string, boolean> = {}
		for (const side of ['top', 'right', 'bottom', 'left']) {
			widths[side] = readStyle(keycap, `border-${side}-width`)
			expectedWidths[side] = readStyle(keycap, 'border-top-width')
			inked[side] = matchesColor(
				readStyle(keycap, `border-${side}-color`),
				readToken(keycap, '--bs-border-color'),
			)
			expectedInked[side] = true
		}
		expect(widths).toEqual(expectedWidths)
		expect(inked).toEqual(expectedInked)
		expect(readStyle(keycap, 'border-top-width')).toBe(readToken(keycap, '--bs-border-width'))
		expect(readStyle(keycap, 'font-weight')).toBe('500')
		expect(readStyle(plain, 'border-bottom-width')).toBe('0px')
		expect(matchesColor(readStyle(keycap, 'color'), readToken(keycap, '--bs-body-color'))).toBe(
			true,
		)
		for (const key of keycap.children)
			expect(readStyle(key, 'background-color')).toBe('rgba(0, 0, 0, 0)')
	})

	// S8
	it('stops glow and wave motion and removes the wave mask only for reduced motion', async () => {
		teardown.add(() => releaseMedia())
		const fixture = render(
			'<span class="placeholder-glow"><span class="placeholder col-6"></span></span><span class="placeholder-wave"><span class="placeholder col-6"></span></span>',
		)
		teardown.add(() => fixture.remove())
		const glow = requireValue(fixture.querySelector('.placeholder'))
		const wave = requireValue(fixture.querySelector('.placeholder-wave'))
		await stageMedia({ motion: true })
		expect(readStyle(glow, 'animation-name')).not.toBe('none')
		expect(readStyle(wave, 'mask-image')).not.toBe('none')
		await stageMedia({ motion: false })
		expect(readStyle(glow, 'animation-name')).toBe('none')
		expect(readStyle(wave, 'animation-name')).toBe('none')
		expect(readStyle(wave, 'mask-image')).toBe('none')
	})

	// I9
	it('paints aria-disabled and busy buttons from disabled variables while retaining pointer, width, and focus', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		const fixture = render('<button class="btn btn-primary">Save route</button>')
		teardown.add(() => fixture.remove())
		const button = page.getByRole('button', { name: 'Save route' }).element()
		button.focus()
		const width = button.getBoundingClientRect().width
		for (const attribute of ['aria-disabled', 'aria-busy']) {
			button.setAttribute(attribute, 'true')
			expect(readStyle(button, 'opacity')).toBe(readToken(button, '--bs-btn-disabled-opacity'))
			expect(
				matchesColor(
					readStyle(button, 'background-color'),
					readToken(button, '--bs-btn-disabled-bg'),
				),
			).toBe(true)
			expect(readStyle(button, 'pointer-events')).toBe('auto')
			expect(button.getBoundingClientRect().width).toBe(width)
			expect(document.activeElement).toBe(button)
			button.removeAttribute(attribute)
		}
		// Bootstrap's disabled color, background, and border equal the resting ones on a solid
		// button, so distinct disabled values show which variables each state paints from.
		const planted = [
			['color', '--bs-btn-disabled-color', 'rgb(1, 2, 3)'],
			['background-color', '--bs-btn-disabled-bg', 'rgb(4, 5, 6)'],
			['border-top-color', '--bs-btn-disabled-border-color', 'rgb(7, 8, 9)'],
		] as const
		for (const [, variable, value] of planted) button.style.setProperty(variable, value)
		for (const attribute of [undefined, 'aria-disabled', 'aria-busy']) {
			button.ariaDisabled = attribute === 'aria-disabled' ? 'true' : null
			button.ariaBusy = attribute === 'aria-busy' ? 'true' : null
			// Control: the resting button paints none of the disabled values.
			expect(
				planted.map(([property, , value]) => matchesColor(readStyle(button, property), value)),
				`${attribute ?? 'rest'} paint`,
			).toStrictEqual(planted.map(() => attribute !== undefined))
		}
	})

	// U10
	it('draws a busy button with the disabled paint, its label, and a small spinner that grows it and slows under reduced motion', async () => {
		const fixture = render(
			'<button type="button" class="btn btn-primary" aria-busy="true"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Save route</button><button type="button" class="btn btn-primary" aria-disabled="true">Save route</button><button type="button" class="btn btn-primary">Save route</button>',
		)
		teardown.add(() => fixture.remove())
		const [busy, unavailable, rest] = Array.from(fixture.querySelectorAll('button'))
		const spinner = requireValue(busy?.querySelector('.spinner-border'))
		expect(page.getByRole('button', { name: 'Save route' }).elements()).toHaveLength(3)
		expect(readName(requireValue(busy))).toBe('Save route')
		expect(unavailable?.querySelector('.spinner-border')).toBeNull()
		expect(readStyle(requireValue(busy), 'opacity')).toBe(
			readToken(requireValue(busy), '--bs-btn-disabled-opacity'),
		)
		expect(readStyle(spinner, 'width')).toBe('16px')
		const grown = requireValue(busy).getBoundingClientRect().width
		const resting = requireValue(rest).getBoundingClientRect().width
		// The busy button grows by the 16px spinner and the space beside it.
		expect(grown).toBeGreaterThan(resting + 16)
		expect(grown).toBeLessThan(resting + 16 + 8)
		await stageMedia({ motion: false })
		expect(readStyle(spinner, 'animation-duration')).toBe('1.5s')
		expect(readStyle(spinner, 'animation-name')).toBe('spinner-border')
		await stageMedia({ motion: true })
		expect(readStyle(spinner, 'animation-duration')).toBe('0.75s')
		expect(readStyle(spinner, 'animation-name')).toBe('spinner-border')
		// Control: Bootstrap's other spinner turns on its own keyframes, so the reading tells them apart.
		const grow = render('<span class="spinner-grow spinner-grow-sm" aria-hidden="true"></span>')
		teardown.add(() => grow.remove())
		expect(readStyle(requireValue(grow.firstElementChild), 'animation-name')).toBe('spinner-grow')
	})

	// S6, S2
	it('animates intrinsic disclosure height and preserves shapes in forced colors', async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: true })
		const fixture = render(
			'<details><summary>Route notes</summary><p>Collect at North pier.</p></details><span class="status-dot status-dot-warning" role="img" aria-label="At risk"></span><meter value="0.6" aria-label="Capacity"></meter>',
		)
		teardown.add(() => fixture.remove())
		const details = requireValue(fixture.querySelector('details'))
		const summary = requireValue(fixture.querySelector('summary'))
		const mark = requireValue(fixture.querySelector('[role="img"]'))
		const closed = details.getBoundingClientRect().height
		expect(getComputedStyle(details, '::details-content').transitionProperty).toContain(
			'block-size',
		)
		expect(getComputedStyle(summary, '::before').transitionDuration).toBe('0.2s')
		summary.focus()
		await pressKeys('{Enter}')
		await waitForAnimations(details)
		expect(details.getBoundingClientRect().height).toBeGreaterThan(closed)
		await pressKeys('{Enter}')
		// The content runs Bootstrap's 0.35s collapse, longer than the chevron's 0.2s turn, so the height
		// is read until it settles.
		await expect.poll(() => details.getBoundingClientRect().height).toBe(closed)
		const shape = readStyle(mark, 'clip-path')
		await stageMedia({ forced: true })
		expect(readStyle(mark, 'clip-path')).toBe(shape)
		expect(matchesColor(readStyle(mark, 'background-color'), 'CanvasText')).toBe(true)
		expect(matchesColor(getComputedStyle(summary, '::before').borderRightColor, 'CanvasText')).toBe(
			true,
		)
		expect(readStyle(requireValue(fixture.querySelector('meter')), 'appearance')).toBe('auto')
	})

	// S15, N4
	it('retains validation paint over the changed mark and leaves disabled current controls at rest', async () => {
		await stageMedia({ motion: false })
		teardown.add(() => releaseMedia())
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(
				look,
				'',
				'<input class="form-control form-control-flush is-invalid" aria-label="Invalid flush"><input class="form-control is-invalid" aria-label="Invalid stock"><div class="nav nav-pills"><a class="nav-link disabled" aria-current="page">Unavailable current</a><a class="nav-link disabled">Unavailable stock</a></div><div class="list-group"><button class="list-group-item" disabled aria-current="step">Unavailable step</button><button class="list-group-item" disabled>Unavailable stock step</button></div>',
			)
			teardown.add(() => fixture.remove())
			const inputs = Array.from(fixture.querySelectorAll('input'))
			for (const input of inputs) {
				input.focus()
				expect(
					matchesColor(
						readStyle(input, 'border-bottom-color'),
						readToken(input, '--bs-form-invalid-border-color'),
					),
				).toBe(true)
			}
			for (const selector of ['a.nav-link', 'button.list-group-item']) {
				const [current, stock] = Array.from(fixture.querySelectorAll(selector)).map((element) =>
					['color', 'background-color'].map((property) => readStyle(element, property)),
				)
				expect(current).toEqual(stock)
			}
			// A changed field that is also valid or invalid keeps Bootstrap's validation edge at rest.
			const marked = renderContrastLook(
				look,
				'',
				'<input class="form-control form-control-flush is-invalid" data-vn-changed aria-label="Changed invalid flush"><input class="form-control is-invalid" aria-label="Invalid stock field"><input class="form-control form-control-flush is-valid" data-vn-changed aria-label="Changed valid flush"><input class="form-control is-valid" aria-label="Valid stock field">',
			)
			teardown.add(() => marked.remove())
			for (const state of ['is-invalid', 'is-valid']) {
				const changed = requireValue(marked.querySelector(`.form-control-flush.${state}`))
				const stock = requireValue(
					marked.querySelector(`.form-control:not(.form-control-flush).${state}`),
				)
				for (const property of ['border-bottom-color', 'border-bottom-style'])
					expect(readStyle(changed, property), `${look.name} changed ${state} ${property}`).toBe(
						readStyle(stock, property),
					)
			}
		}
	})
})
