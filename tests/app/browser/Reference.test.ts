import derived from '../../fixtures/styles/one-half.json'
import styles from '../../../dist/src/styles/index.css?raw'
import * as browser from '@src/browser'
import {
	COPIER_EVENTS,
	createAutocompletePlugin,
	createComboboxPlugin,
	createCopierPlugin,
	createFollowPlugin,
	createFullscreenPlugin,
	createTime,
	createVeneer,
	createWake,
	createWakePlugin,
	createFullscreen,
	LISTBOX_SETTLE,
	SPLITTER_EVENTS,
	Veneer,
} from '@src/browser'
import { HIGHLIGHT_NAMES, TOKEN_NAMES } from '@src/core'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	MEDIA_STAGE,
	clickAccessible,
	describeFocus,
	describeTree,
	fillAccessible,
	matchesColor,
	pressKeys,
	readName,
	readPerception,
	readRootToken,
	readStyle,
	readToken,
	releaseMedia,
	render,
	resolveRendered,
	stageMedia,
	traverseAccessibleWithin,
	typeAccessible,
	mount,
	waitForFrame,
} from '@orkestrel/test/browser'
import { isObject, isString } from '@orkestrel/contract'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	BREAKPOINTS,
	EVENT_ROWS,
	FRAGMENTS,
	PACK_STORAGE,
	SECTIONS,
} from '../../../app/browser/constants.js'
import { createShell } from '../../../app/browser/factories.js'
import { collectNames } from '../../../app/browser/helpers.js'
import { Reference } from '../../../app/browser/Reference.js'
import {
	BODY_BACKGROUNDS,
	COMPONENT_WAIT,
	PACK_BACKGROUNDS,
	applyPack,
	applyTheme,
	buildShowcase,
	clickContents,
	destroyShowcase,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	enterShowcaseRegion,
	readHighlightText,
	readListboxOptions,
	readMarkContrast,
	readScrollspySelection,
	readTheme,
} from '../../setupBrowser.js'
import { adoptSheet } from '../../setupStyles.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

afterEach(() => {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
})

describe('reference design', () => {
	it.each(SECTIONS)(
		'D10 keeps $title frames at content height and fills a final row',
		async (section) => {
			await page.viewport(1280, 800)
			await buildShowcase()
			await enterShowcaseRegion(section.title)
			const root = requireValue(document.getElementById(section.id))
			const gaps: string[] = []
			const singles: string[] = []
			for (const figure of root.querySelectorAll<HTMLElement>('figure.card')) {
				if (figure.closest('.card-body') !== null || figure.getClientRects().length === 0) continue
				const body = figure.querySelector(':scope > .card-body')
				const footer = figure.querySelector(':scope > figcaption')
				if (body === null || footer === null) continue
				const ends = [...body.children]
					.filter(
						(child) =>
							child.getClientRects().length > 0 && getComputedStyle(child).position !== 'fixed',
					)
					.map((child) => child.getBoundingClientRect().bottom)
				if (ends.length > 0 && footer.getBoundingClientRect().top - Math.max(...ends) > 48)
					gaps.push(figure.id)
				const column = figure.parentElement
				const row = column?.parentElement
				if (
					column === null ||
					row === null ||
					row === undefined ||
					!row.classList.contains('row') ||
					column !== row.lastElementChild
				)
					continue
				const top = column.getBoundingClientRect().top
				const partners = [...row.children].filter(
					(child) => Math.abs(child.getBoundingClientRect().top - top) < 1,
				)
				if (
					partners.length === 1 &&
					column.getBoundingClientRect().width < row.getBoundingClientRect().width - 1
				)
					singles.push(figure.id)
			}
			expect(gaps).toEqual([])
			expect(singles).toEqual([])
		},
	)

	it('D11 composes native controls with adjacent readouts and document scrolling', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Clipboard copy')
		expect(document.querySelectorAll('#clipboard-copy [command="--copy"]')).toHaveLength(3)
		for (const button of document.querySelectorAll('#clipboard-copy [command="--copy"]')) {
			expect.soft(button.nextElementSibling?.tagName).toBe('OUTPUT')
			expect.soft(button.querySelector('.bi-clipboard')).not.toBeNull()
		}
		expect
			.soft(
				document
					.querySelector('#clipboard-copy-consignment')
					?.parentElement?.classList.contains('input-group'),
			)
			.toBe(true)
		expect
			.soft(
				document.querySelector(
					'#live-components .ratio, #live-components .overflow-y-auto, #live-components [data-bs-spy]',
				),
			)
			.toBeNull()
		expect.soft(document.querySelector('#example-navigation')).toBeNull()
		for (const button of document.querySelectorAll('#column-sort [data-table-sort]')) {
			expect
				.soft(
					button.classList.contains(
						button.getAttribute('data-table-sort') === 'parcels' ? 'text-end' : 'text-start',
					),
				)
				.toBe(true)
		}
		expect(document.querySelectorAll('#column-sort [data-table-sort]')).toHaveLength(4)
		expect(document.querySelectorAll('#range input')).toHaveLength(3)
		for (const input of document.querySelectorAll('#range input'))
			expect.soft(input.nextElementSibling?.tagName).toBe('OUTPUT')
	})

	it('D1 gives each live trigger row one primary action', async () => {
		await buildShowcase()
		for (const id of ['modal', 'offcanvas', 'popovers', 'tooltips']) {
			const row = requireValue(document.querySelector(`#${id} figure .card-body`))
			expect.soft(row.querySelectorAll(':scope > .btn-primary').length, id).toBe(1)
			expect.soft(row.querySelectorAll(':scope > .btn-secondary').length, id).toBe(0)
		}
	})

	it('D10 detects stretched cards and an isolated half-width final frame', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const figure = requireValue(document.getElementById('modal-fullscreen'))
		const cell = requireValue(figure.parentElement)
		const row = requireValue(cell.parentElement)
		expect(cell.getBoundingClientRect().width).toBeGreaterThanOrEqual(
			row.getBoundingClientRect().width - 1,
		)
		cell.classList.remove('col-xl-12')
		expect(cell.getBoundingClientRect().width).toBeLessThan(row.getBoundingClientRect().width - 1)
		cell.classList.add('col-xl-12')
		await enterShowcaseRegion('Range')
		const short = requireValue(document.querySelector('#range-default > .card-body'))
		const footer = requireValue(document.querySelector('#range-default > figcaption'))
		const pair = requireValue(short.closest('.row'))
		const specimen = requireValue(short.lastElementChild)
		expect(
			footer.getBoundingClientRect().top - specimen.getBoundingClientRect().bottom,
		).toBeLessThanOrEqual(48)
		pair.classList.remove('align-items-start')
		expect(
			footer.getBoundingClientRect().top - specimen.getBoundingClientRect().bottom,
		).toBeGreaterThan(48)
		pair.classList.add('align-items-start')
	})

	it('D11 updates range readouts through keyboard input', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Range')
		const input = requireValue(document.getElementById('range-pallets'))
		const output = requireValue(input.nextElementSibling)
		expect(output.textContent).toBe('18')
		await page.getByRole('slider', { name: 'Pallet count', exact: true }).click()
		await pressKeys('{Home}')
		expect(output.textContent).toBe('0')
		await pressKeys('{ArrowRight}')
		expect(output.textContent).toBe('1')
	})

	it('D10 shows every fullscreen breakpoint preview inside its frame', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Modal')
		const dialogs = [...document.querySelectorAll('#modal-fullscreen .modal-dialog')]
		expect(dialogs).toHaveLength(6)
		for (const dialog of dialogs) {
			const frame = requireValue(dialog.closest('.overflow-hidden'))
			expect
				.soft(dialog.getBoundingClientRect().bottom)
				.toBeLessThanOrEqual(frame.getBoundingClientRect().bottom + 1)
		}
	})
})

describe('Customize', () => {
	// The pack is remembered apart from the color mode, so a case that ends under One Half would open
	// the next case under it.
	afterEach(() => localStorage.removeItem(PACK_STORAGE))

	it('catalogs every Veneer token with its rule, default, and resolved value, and follows the pack', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Tokens')
		const readRows = (): ReadonlyMap<string, readonly string[]> =>
			new Map(
				[...document.querySelectorAll('#tokens .card-body > table:last-child > tbody > tr')].map(
					(row) => [
						row.querySelector('th > code')?.textContent ?? '',
						[...row.querySelectorAll('th > span > code, td > code')].map(
							(cell) => cell.textContent,
						),
					],
				),
			)
		const rows = readRows()
		const registry = collectNames(TOKEN_NAMES.veneer)
		expect([...rows.keys()].sort()).toStrictEqual([...registry].sort())
		expect(rows.size).toBe(registry.length)
		// The built styles sheet is a second witness: every token it declares has a row.
		const declared = new Set(styles.match(/--vn-[a-z0-9-]+(?=\s*:)/gu) ?? [])
		expect(declared.size).toBeGreaterThan(0)
		expect([...declared].filter((name) => !rows.has(name))).toStrictEqual([])
		expect(rows.get('--vn-btn-primary-hover-bg')).toStrictEqual([
			':where(:root)',
			'#0b5ed7',
			'#0b5ed7',
		])
		expect(rows.get('--vn-tree-indent')).toStrictEqual(['[data-vn-tree]', '1.25rem', '1.25rem'])
		expect(rows.get('--vn-details-marker')?.[2]).toBe('polygon(25% 0, 85% 50%, 25% 100%)')
		expect([...rows.values()].filter((cells) => cells.some((cell) => cell === ''))).toStrictEqual(
			[],
		)
		// The pack retunes the resolved value and leaves the styles sheet's default in place.
		await applyPack(true)
		const theme = readTheme()
		const packed = requireValue(readRows().get('--vn-btn-primary-hover-bg'))
		expect(packed[1]).toBe('#0b5ed7')
		expect(matchesColor(requireValue(packed[2]), derived[theme]['--vn-btn-primary-hover-bg'])).toBe(
			true,
		)
		// Control: a removed row is a reported absence.
		document.querySelector('#tokens-tree .card-body > table:last-child > tbody > tr')?.remove()
		expect(registry.filter((name) => !readRows().has(name))).toStrictEqual(['--vn-tree-indent'])
	})

	it.each([false, true])(
		'frames each Themes specimen in both packs and both modes on a page with the pack %s',
		async (packed) => {
			await buildShowcase()
			await applyPack(packed)
			await enterShowcaseRegion('Themes')
			const theme = readTheme()
			const figures = [...document.querySelectorAll('#themes figure')].filter(
				(figure) => figure.id !== 'themes-packs',
			)
			expect(figures.map((figure) => figure.id)).toStrictEqual([
				'themes-buttons',
				'themes-tables',
				'themes-checks',
				'themes-validation',
				'themes-navs',
				'themes-list-group',
				'themes-status',
			])
			for (const figure of figures) {
				const frames = [...figure.querySelectorAll<HTMLElement>('[data-vn-theme][data-bs-theme]')]
				expect(
					frames.map((frame) => `${frame.dataset.vnTheme ?? ''} ${frame.dataset.bsTheme ?? ''}`),
				).toStrictEqual(['default light', 'default dark', 'one-half light', 'one-half dark'])
				const backgrounds = [
					BODY_BACKGROUNDS.light,
					BODY_BACKGROUNDS.dark,
					PACK_BACKGROUNDS.light,
					PACK_BACKGROUNDS.dark,
				]
				expect(
					frames.map((frame, index) =>
						matchesColor(readStyle(frame, 'background-color'), requireValue(backgrounds[index])),
					),
				).toStrictEqual([true, true, true, true])
			}
			// The Default pack declares no token, so its frame keeps the page's paint token: Bootstrap's
			// on a Bootstrap page, and One Half's inside a One Half page (library gap 56).
			const frame = requireValue(
				document.querySelector('#themes-buttons [data-vn-theme="default"][data-bs-theme="dark"]'),
			)
			const hover = getComputedStyle(frame).getPropertyValue('--vn-btn-primary-hover-bg').trim()
			expect(
				matchesColor(hover, packed ? derived[theme]['--vn-btn-primary-hover-bg'] : '#0b5ed7'),
			).toBe(true)
		},
	)

	it('reads the color mode of the page and of each frame, and rereads the page after a mode change', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Color modes')
		const theme = readTheme()
		const other = theme === 'light' ? 'dark' : 'light'
		const read = (selector: string): string =>
			requireValue(document.querySelector(selector)).textContent
		const root = '#color-modes-page [data-workbench-read="--bs-body-bg"]'
		expect(matchesColor(read(root), BODY_BACKGROUNDS[theme])).toBe(true)
		const cells = [
			...document.querySelectorAll(
				'#color-modes-packs tbody tr:first-child code[data-workbench-read]',
			),
		].map((cell) => cell.textContent)
		expect(
			cells.map((cell, index) =>
				matchesColor(
					cell,
					requireValue(
						[
							BODY_BACKGROUNDS.light,
							BODY_BACKGROUNDS.dark,
							PACK_BACKGROUNDS.light,
							PACK_BACKGROUNDS.dark,
						][index],
					),
				),
			),
		).toStrictEqual([true, true, true, true])
		await applyTheme(other)
		expect(matchesColor(read(root), BODY_BACKGROUNDS[other])).toBe(true)
		// A subtree keeps its own mode whatever the page's.
		expect(
			matchesColor(read('#color-modes-subtree-dark [data-workbench-read]'), BODY_BACKGROUNDS.dark),
		).toBe(true)
		expect(
			matchesColor(
				read('#color-modes-subtree-light [data-workbench-read]'),
				BODY_BACKGROUNDS.light,
			),
		).toBe(true)
	})

	it("reads each contrast scope beside the Bootstrap value it replaces, and shows Bootstrap's ring beside the scope's ring", async () => {
		await buildShowcase()
		await enterShowcaseRegion('Contrast')
		const read = (selector: string): string =>
			requireValue(document.querySelector(selector)).textContent
		const hold = requireValue(document.getElementById('contrast-boundary-hold'))
		const boundary = read('[data-workbench-read="border-top-color"]')
		expect(boundary).toBe(readStyle(hold, 'border-top-color'))
		expect(matchesColor(boundary, read('[data-workbench-read="--bs-border-color"]'))).toBe(false)
		expect(readMarkContrast(hold)).toBeGreaterThanOrEqual(3)
		const cancel = requireValue(document.getElementById('contrast-lift-secondary'))
		const ink = read(
			'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="color"]',
		)
		expect(ink).toBe(readStyle(cancel, 'color'))
		expect(
			matchesColor(
				ink,
				read(
					'[data-workbench-probe="#contrast-lift-secondary"][data-workbench-read="--bs-btn-color"]',
				),
			),
		).toBe(false)
		// The Bootstrap readings name the ring the stock specimen draws.
		const stock = '[data-workbench-probe="#contrast-ring-stock"]'
		const pier = requireValue(document.getElementById('contrast-ring-pier'))
		expect(read(`${stock}[data-workbench-read="--bs-focus-ring-color"]`)).toBe(
			readToken(pier, '--bs-focus-ring-color'),
		)
		expect(read(`${stock}[data-workbench-read="--bs-focus-ring-width"]`)).toBe('0.25rem')
		const ring = '[data-workbench-read="outline"]'
		expect(read(ring)).toBe('Tab to a control to read its ring.')
		// The stock field draws Bootstrap's ring: no outline, the ring shadow, and the focus border.
		// Bootstrap transitions the shadow in, so the field is read once it settles.
		await clickAccessible('textbox', 'Pier')
		expect(pier.matches(':focus-visible')).toBe(true)
		const shadow = `${readToken(pier, '--bs-focus-ring-color')} 0px 0px 0px 4px`
		await waitForCondition(
			'the stock field settles on the ring shadow',
			() => readStyle(pier, 'box-shadow') === shadow,
			COMPONENT_WAIT,
		)
		expect(readStyle(pier, 'outline-style')).toBe('none')
		expect(
			matchesColor(readStyle(pier, 'border-top-color'), readToken(pier, '--vn-form-focus-border')),
		).toBe(true)
		expect(read(ring)).toBe('Tab to a control to read its ring.')
		await clickAccessible('textbox', 'Berth')
		const berth = requireValue(document.getElementById('contrast-ring-berth'))
		await waitForCondition(
			'the ring reading follows the focused field',
			() => read(ring) !== 'Tab to a control to read its ring.',
			COMPONENT_WAIT,
		)
		expect(read(ring)).toContain('solid')
		expect(read(ring)).toContain(readStyle(berth, 'outline-color'))
		expect(readStyle(berth, 'box-shadow')).toBe('none')
		await pressKeys('{Tab}')
		expect(read(ring)).toBe('Tab to a control to read its ring.')
		// The shell keeps Bootstrap's focus, so only the scoped ring specimen opts in to contrast-focus.
		expect(document.getElementById('contrast-ring-stock')?.closest('.contrast-focus')).toBeNull()
		// No class takes a subtree out of a scope, so every specimen sits inside the shell's check and
		// outline scopes and no other (gap 55).
		for (const id of [
			'contrast-ring-stock',
			'contrast-ring-specimen',
			'contrast-boundary-specimen',
			'contrast-lift-specimen',
		]) {
			const shell = document.getElementById(id)?.parentElement?.closest('.contrast-check')
			expect(shell?.classList.contains('contrast-outline'), `${id}`).toBe(true)
			expect(shell?.classList.contains('contrast-focus'), `${id}`).toBe(false)
		}
	})
})

describe('Reference', () => {
	it('owns one root scope and releases acquired wake and fullscreen on destroy', async () => {
		const root = mount(createShell(document, 'light'))
		const reference = new Reference(root)
		const scope = createVeneer(root)
		try {
			for (const id of ['keep-screen-on', 'fullscreen-toggle']) {
				const section = requireValue(root.querySelector<HTMLElement>(`#${id}`))
				requireValue(section.closest<HTMLElement>('[data-workbench-screen]')).hidden = false
			}
			expect(createVeneer(root)).toBe(scope)
			expect(() => new Veneer(root)).toThrow('The root has a live scope')
			const wake = createWake(requireValue(root.querySelector<HTMLElement>('#dispatch-checklist')))
			const host = requireValue(root.querySelector<HTMLElement>('#fullscreen-preview'))
			const fullscreen = createFullscreen(host)
			// Control: the unacquired engines hold no platform resource.
			expect(wake.pressed).toBe(false)
			expect(fullscreen.active).toBe(false)
			await wake.acquire()
			expect(wake.pressed).toBe(true)
			await page
				.getByRole('region', { name: 'Dispatch preview', exact: true })
				.getByRole('button', { name: 'Fullscreen', exact: true })
				.click()
			await waitForCondition(
				'the reference preview enters native fullscreen',
				() => document.fullscreenElement === host,
				COMPONENT_WAIT,
			)
			expect(fullscreen.active).toBe(true)
			reference.destroy()
			await waitForCondition(
				'destroy releases fullscreen',
				() => document.fullscreenElement === null,
				COMPONENT_WAIT,
			)
			expect(wake.pressed).toBe(false)
			expect(wake.active).toBe(false)
			expect(scope.destroyed).toBe(true)
			expect(fullscreen.destroyed).toBe(true)
			reference.destroy()
		} finally {
			reference.destroy()
			if (document.fullscreenElement !== null) await document.exitFullscreen()
			root.remove()
		}
	})

	it('uses the same reference lifetime for a test mount and production departure', async () => {
		await buildShowcase()
		const time = createTime(
			requireValue(document.querySelector<HTMLElement>('#relative-time time')),
		)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
		expect(time.destroyed).toBe(false)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
		expect(time.destroyed).toBe(true)
		expect(document.querySelector('main')).toBeNull()
	})

	it('shows an example in the empty Autocomplete and Combobox port fields and the Mail To field, and leaves each name to its label', async () => {
		await buildShowcase()
		const autocomplete = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
		await clickContents(autocomplete.title)
		const suggested = resolveRendered('combobox', 'Destination port')
		expect(suggested).toHaveProperty('value', '')
		expect(suggested.getAttribute('placeholder')).toBe('e.g. Gdańsk')
		expect(suggested.matches(':placeholder-shown')).toBe(true)
		const combobox = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(combobox.title)
		const searchable = resolveRendered('combobox', 'Destination port (required)')
		expect(searchable).toHaveProperty('value', '')
		expect(searchable.getAttribute('placeholder')).toBe('e.g. Gdańsk')
		expect(searchable.matches(':placeholder-shown')).toBe(true)
		const recipient = requireValue(document.getElementById('mail-compose-to'))
		expect(recipient.getAttribute('placeholder')).toBe('e.g. marta@balticbroker.test')
		// Control: the placeholder never joins a name, so a label-less field reads no name.
		const bare = document.createElement('input')
		bare.placeholder = 'e.g. Gdańsk'
		expect(readName(bare)).toBe('')
	})

	it('suggests ports for folded spellings, reports a pick, and keeps free text', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
		await clickContents(section.title)
		const host = requireValue(
			document.querySelector<HTMLElement>('#autocomplete [data-vn-autocomplete]'),
		)
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#autocomplete .card-body > output'),
		)
		expect(readListboxOptions(listbox)).toHaveLength(16)
		expect(output.value).toBe('')
		// The plain spelling reaches the accented port, and the painted range keeps its accent.
		await typeAccessible('Destination port', 'arh')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Århus'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Årh'])
		await pressKeys('{ArrowDown}{Enter}')
		expect(input.value).toBe('Århus')
		expect(output.value).toBe('Picked: Århus')
		expect(frame.matches(':popover-open')).toBe(false)
		// A pointer pick writes the port's name, accent kept, and names the port.
		await typeAccessible('Destination port', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		await page.getByRole('option', { name: 'Gdańsk', exact: true }).click()
		expect(input.value).toBe('Gdańsk')
		expect(output.value).toBe('Picked: Gdańsk')
		expect(document.activeElement).toBe(input)
		// Control: text that matches no port stays as typed, closes the list, and clears the pick.
		await typeAccessible('Destination port', 'Dover')
		await waitForCondition('the pick readout clears', () => output.value === '', COMPONENT_WAIT)
		expect(input.value).toBe('Dover')
		expect(frame.matches(':popover-open')).toBe(false)
		await pressKeys('{Enter}')
		expect(input.value).toBe('Dover')
		expect(output.value).toBe('')
	})

	it.each([
		[1280, 32],
		[390, 44],
	])(
		'opens the port suggestions under the field at its width at %s with options %s px tall',
		async (width, height) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				const section = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
				await clickContents(section.title)
				const host = requireValue(
					document.querySelector<HTMLElement>('#autocomplete [data-vn-autocomplete]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
				await typeAccessible('Destination port', 'g')
				await waitForCondition(
					'the suggestions open',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
				const first = requireValue(options[0]).getBoundingClientRect()
				console.info(
					'Autocomplete suggestions geometry',
					JSON.stringify({
						width,
						field: field.toJSON(),
						frame: box.toJSON(),
						count: options.length,
						first: first.toJSON(),
					}),
				)
				expect(box.width).toBe(field.width)
				expect(box.left).toBe(field.left)
				expect(box.top - field.bottom).toBeGreaterThan(0)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.height).toBeLessThanOrEqual(256)
				expect(first.height).toBe(height)
				expect(document.activeElement).toBe(host.querySelector('input'))
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('picks a port through the keyboard and Check reports it, where a bare Check reports the required message', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		// Control: a bare Check refuses the empty required select and reports no port.
		await clickAccessible('button', 'Check')
		expect(select.validity.valueMissing).toBe(true)
		expect(output.value).toBe(select.validationMessage)
		expect(output.value).not.toBe('')
		expect(output.value.startsWith('Port:')).toBe(false)
		await waitForCondition(
			'the refusal marks the field',
			() => input.classList.contains('is-invalid') && input.getAttribute('aria-invalid') === 'true',
			COMPONENT_WAIT,
		)
		// Typing replaces the refusal, so no readout or mark outlives the text it described.
		await typeAccessible('Destination port (required)', 'gdan')
		expect(output.value).toBe('')
		await waitForCondition(
			'the mark leaves the field',
			() => !input.classList.contains('is-invalid') && !input.hasAttribute('aria-invalid'),
			COMPONENT_WAIT,
		)
		expect(
			readListboxOptions(requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))),
		).toStrictEqual(['Gdańsk'])
		await pressKeys('{Enter}')
		expect([select.value, input.value]).toStrictEqual(['gdansk', 'Gdańsk'])
		expect(document.activeElement).toBe(input)
		expect(output.value).toBe('')
		await clickAccessible('button', 'Check')
		expect(output.value).toBe('Port: Gdańsk')
		expect(select.validity.valid).toBe(true)
		expect(select.classList.contains('is-invalid')).toBe(false)
		expect(input.classList.contains('is-invalid')).toBe(false)
	})

	it('keeps text that matches no port on Tab, marks the field invalid, and Check reports the message without a port', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		const check = resolveRendered('button', 'Check')
		// A port is chosen first, so the select holds a value that the refused text must not borrow.
		await typeAccessible('Destination port (required)', 'gdan')
		await pressKeys('{Enter}')
		expect(select.value).toBe('gdansk')
		await typeAccessible('Destination port (required)', 'Paris')
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(check)
		expect(input.value).toBe('Paris')
		expect(select.value).toBe('gdansk')
		for (const field of [input, select])
			expect([field.validity.customError, field.validationMessage]).toStrictEqual([
				true,
				'Choose an option from the list.',
			])
		expect(input.matches(':invalid')).toBe(true)
		// Check reports the message and no port, and the field wears the mark Bootstrap draws.
		await pressKeys('{Enter}')
		expect(output.value).toBe('Choose an option from the list.')
		expect(output.value.startsWith('Port:')).toBe(false)
		expect([input.value, select.value]).toStrictEqual(['Paris', 'gdansk'])
		await waitForCondition(
			'the refusal marks the field',
			() => input.classList.contains('is-invalid') && input.getAttribute('aria-invalid') === 'true',
			COMPONENT_WAIT,
		)
		// Control: a name from the list ends the refusal, and Check then reports the port.
		await typeAccessible('Destination port (required)', 'Gdynia')
		expect(output.value).toBe('')
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.valid]).toStrictEqual([
			'gdynia',
			'Gdynia',
			true,
		])
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Gdynia')
		expect(input.classList.contains('is-invalid')).toBe(false)
	})

	it('commits a folded exact match on Tab and refuses a partial one that the list was not asked to complete', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		const check = resolveRendered('button', 'Check')
		// Control: a partial name with the list dismissed is no exact match, so it stays and is refused.
		await typeAccessible('Destination port (required)', 'arh')
		await pressKeys('{Escape}{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.customError]).toStrictEqual(['', 'arh', true])
		// The plain spelling of the accented port, with the list dismissed, commits on leaving.
		await typeAccessible('Destination port (required)', 'arhus')
		await pressKeys('{Escape}{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.valid]).toStrictEqual([
			'arhus',
			'Århus',
			true,
		])
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Århus')
		// With the list open the same spelling commits the active match on Tab.
		await typeAccessible('Destination port (required)', 'GOTEBORG')
		await pressKeys('{Tab}')
		expect([select.value, input.value]).toStrictEqual(['goteborg', 'Göteborg'])
		expect(document.activeElement).toBe(check)
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Göteborg')
	})

	it('opens the whole list on a press with the chosen port active, and narrows it for typed text', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(section.title)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		expect(readListboxOptions(listbox)).toHaveLength(17)
		await typeAccessible('Destination port (required)', 'kiel')
		await pressKeys('{Enter}')
		expect(input.value).toBe('Kiel')
		expect(frame.matches(':popover-open')).toBe(false)
		// A press lists every port, not the matches of the label, and marks the chosen one active.
		await clickAccessible('combobox', 'Destination port (required)')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toHaveLength(17)
		expect(listbox.querySelector('[data-vn-active]')?.textContent).toBe('Kiel')
		expect(listbox.querySelector('[data-vn-active]')?.getAttribute('aria-selected')).toBe('true')
		expect(input.value).toBe('Kiel')
		// A second press closes the list and keeps the choice.
		await clickAccessible('combobox', 'Destination port (required)')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(input.value).toBe('Kiel')
		// Control: typed text lists its matches only.
		await typeAccessible('Destination port (required)', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		expect(listbox.querySelector('[data-vn-active]')?.textContent).toBe('Gdańsk')
	})

	it.each([
		[1280, 32],
		[390, 44],
	])(
		'opens the whole port list under the field at its width at %s with options %s px tall',
		async (width, height) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
				await clickContents(section.title)
				const host = requireValue(
					document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
				expect(frame.matches(':popover-open')).toBe(false)
				await clickAccessible('combobox', 'Destination port (required)')
				await waitForCondition(
					'the list opens',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
				const first = requireValue(options[0]).getBoundingClientRect()
				console.info(
					'Combobox list geometry',
					JSON.stringify({
						width,
						field: field.toJSON(),
						frame: box.toJSON(),
						count: options.length,
						first: first.toJSON(),
						scroll: [frame.scrollHeight, frame.clientHeight],
					}),
				)
				expect(options).toHaveLength(17)
				expect(box.width).toBe(field.width)
				expect(box.left).toBe(field.left)
				expect(box.top - field.bottom).toBeGreaterThan(0)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.height).toBeLessThanOrEqual(256)
				expect(box.bottom).toBeLessThanOrEqual(innerHeight)
				expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
				expect(first.height).toBe(height)
				expect(
					document.elementFromPoint(first.left + first.width / 2, first.top + first.height / 2),
				).toBe(options[0])
				expect(document.activeElement).toBe(host.querySelector('input'))
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)
})

describe('reference specimen names', () => {
	it.each([
		[
			'Navs and tabs',
			[
				'Tabs with panes',
				'Pills with panes',
				'Level panes',
				'Disabled tab selection',
				'Disabled pill selection',
			],
		],
		['List group', ['Warehouse', 'Disabled list selection']],
	])(
		'names every tablist in %s, after the title its figure shows where it has one, and in no engine vocabulary',
		async (title, names) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const readTablists = (): readonly string[] =>
				describeTree(region)
					.split('\n')
					.map((line) => line.trim())
					.filter((line) => line === 'tablist' || line.startsWith('tablist '))
			expect(readTablists()).toStrictEqual(names.map((name) => `tablist "${name}"`))
			expect(readTablists().filter((line) => /refusal/iu.test(line))).toStrictEqual([])
			const labelled = [...region.querySelectorAll('[role="tablist"][aria-labelledby]')]
			expect(labelled.length).toBeGreaterThan(0)
			for (const tablist of labelled)
				expect(readName(tablist)).toBe(
					requireValue(
						document.getElementById(requireValue(tablist.getAttribute('aria-labelledby'))),
					).textContent.trim(),
				)
			// Control: a tablist without a name reads as a bare line, so a missing name shows.
			const planted = region.appendChild(document.createElement('div'))
			planted.setAttribute('role', 'tablist')
			try {
				expect(readTablists()).toContain('tablist')
			} finally {
				planted.remove()
			}
		},
	)

	it.each([
		[
			'Popovers',
			[
				'Customs status',
				'Delivery status',
				'Billing status',
				'HTML content',
				'Sanitized HTML',
				'Container',
				'Hover trigger and delay',
				'Custom class',
				'Delegated first',
				'Delegated second',
			],
		],
		[
			'Tooltips',
			[
				'Hint above',
				'Hint to the right',
				'Hint below',
				'Hint to the left',
				'HTML content',
				'Sanitized HTML',
				'Container',
				'Delay',
				'Click trigger',
				'Custom class',
				'Delegated first',
				'Delegated second',
			],
		],
	])(
		'leaves the %s previews out of the tab order and the accessibility tree and keeps their live triggers',
		async (title, live) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const readTree = (): readonly string[] =>
				describeTree(region)
					.split('\n')
					.map((line) => line.trim())
			const readStops = (): readonly string[] =>
				describeFocus(region)
					.split('\n')
					.flatMap((line) => /^\d+\. (button ".*")$/u.exec(line)?.slice(1) ?? [])
			const triggers = live.map((name) => `button "${name}"`)
			// The five previews are aria-hidden; the delegated children of the Options figure are live
			// buttons that carry no toggle of their own.
			const previews = [
				...region.querySelectorAll('figure button:not([data-bs-toggle], [data-tip])'),
			]
			expect(previews).toHaveLength(5)
			expect(readTree().filter((line) => line.startsWith('button '))).toStrictEqual(triggers)
			expect(readStops()).toStrictEqual(triggers)
			// The panels the previews draw stay in the tree.
			expect(readTree().filter((line) => line === 'tooltip')).toHaveLength(5)
			// Control: a preview trigger left as a plain button joins both readings.
			const trigger = requireValue(previews[0])
			const kept = ['aria-hidden', 'tabindex'].map(
				(name) => [name, trigger.getAttribute(name)] as const,
			)
			for (const [name] of kept) trigger.removeAttribute(name)
			try {
				const plain = `button "${trigger.textContent.trim()}"`
				expect(readTree()).toContain(plain)
				expect(readStops()).toContain(plain)
			} finally {
				for (const [name, value] of kept) if (value !== null) trigger.setAttribute(name, value)
			}
		},
	)

	it.each(['State classes', 'Alerts'])(
		'AF hides static controls in %s from the tree and tab order',
		async (title) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const previews = [
				...region.querySelectorAll(
					title === 'State classes' ? 'button, a[href="#"]' : '#alerts-frozen .btn-close',
				),
			]
			expect(previews).toHaveLength(title === 'State classes' ? 7 : 1)
			for (const preview of previews) {
				expect(preview.getAttribute('tabindex')).toBe('-1')
				expect(preview.getAttribute('aria-hidden')).toBe('true')
			}
			const trigger = requireValue(previews[0])
			const containers = [
				...region.querySelectorAll(
					'ul[aria-label="Report period"], [role="group"][aria-label="Layout"], h4.accordion-header',
				),
			]
			expect(containers).toHaveLength(title === 'State classes' ? 4 : 0)
			for (const container of containers) {
				expect(describeTree(container)).toBe('')
				container.removeAttribute('aria-hidden')
				expect(describeTree(container)).not.toBe('')
				container.setAttribute('aria-hidden', 'true')
			}
			const hidden = describeTree(region)
			const stops = describeFocus(region)
			trigger
				.closest('ul[aria-hidden], [role="group"][aria-hidden]')
				?.removeAttribute('aria-hidden')
			trigger.removeAttribute('aria-hidden')
			trigger.removeAttribute('tabindex')
			expect(describeTree(region)).not.toBe(hidden)
			expect(describeFocus(region)).not.toBe(stops)
		},
	)

	it('AF names the action field by its visible prompt and keeps the dialog named', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Command palette')
		await page.getByRole('button', { name: 'Actions', exact: true }).click()
		const dialog = page.getByRole('dialog', { name: 'Actions', exact: true })
		await expect.element(dialog).toBeVisible()
		const field = requireValue(dialog.element().querySelector('input'))
		expect(readName(field)).toBe('Find an action')
		expect(field.placeholder).toBe('Find an action')
	})

	it('names every Navbar landmark but the text example that Bootstrap writes without a name', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Navbar')
		const region = page.getByRole('region', { name: 'Navbar', exact: true }).element()
		const readTree = (): readonly string[] =>
			describeTree(region)
				.split('\n')
				.map((line) => line.trim())
		const readBare = (): readonly number[] =>
			readTree().flatMap((line, index) => (line === 'navigation' ? [index] : []))
		expect(readTree().filter((line) => line.startsWith('navigation "')).length).toBeGreaterThan(5)
		expect(readBare()).toHaveLength(1)
		expect(readTree()[requireValue(readBare()[0]) + 1]).toBe('link "Ines Duarte"')
		// Control: a landmark planted without a name joins the bare readings.
		const planted = region.appendChild(document.createElement('nav'))
		try {
			expect(readBare()).toHaveLength(2)
		} finally {
			planted.remove()
		}
	})

	it('names the retained notification status of the Toasts section', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Toasts')
		const region = page.getByRole('region', { name: 'Toasts', exact: true }).element()
		const readStatus = (): readonly string[] =>
			describeTree(region)
				.split('\n')
				.map((line) => line.trim())
				.filter((line) => line.startsWith('status'))
		expect(readStatus()).toStrictEqual(['status "Retained notification" [live=polite]'])
		// Control: the same status without its label reads as a bare line.
		const toast = requireValue(document.getElementById('toasts-refusal-toast'))
		const label = toast.getAttribute('aria-labelledby')
		toast.removeAttribute('aria-labelledby')
		try {
			expect(readStatus()).toStrictEqual(['status [live=polite]'])
		} finally {
			if (label !== null) toast.setAttribute('aria-labelledby', label)
		}
	})

	it.each([
		['Alerts', ['Close the unsaved changes alert', 'Close the notice']],
		[
			'Toasts',
			[
				'Close the build pipeline toast',
				'Close the invoice toast',
				'Close the Mira Patel toast',
				'Close the calendar toast',
				'Close the upload toast',
				'Close the retained notification toast',
			],
		],
	])(
		'names every dismiss control in %s for its action and never for its state',
		async (title, names) => {
			await buildShowcase()
			await enterShowcaseRegion(title)
			const region = page.getByRole('region', { name: title, exact: true }).element()
			const readControls = (): readonly string[] =>
				[...region.querySelectorAll('.btn-close:not([aria-hidden="true"])')].map((control) =>
					readName(control),
				)
			const readStates = (): readonly string[] =>
				readControls().filter((name) => /frozen|disabled|preview|dismissal/iu.test(name))
			expect(readControls()).toStrictEqual(names)
			expect(readStates()).toStrictEqual([])
			// Control: a control named for its state is caught by the same reading.
			const planted = region.appendChild(document.createElement('button'))
			planted.className = 'btn-close'
			planted.setAttribute('aria-label', 'Disabled alert dismissal')
			try {
				expect(readStates()).toStrictEqual(['Disabled alert dismissal'])
			} finally {
				planted.remove()
			}
		},
	)

	it('draws each alert status with an icon of its own and keeps every icon out of the accessibility tree', async () => {
		await buildShowcase()
		await enterShowcaseRegion('Alerts')
		const region = page.getByRole('region', { name: 'Alerts', exact: true }).element()
		const figure = requireValue(
			region.querySelector('figure[aria-labelledby="alerts-icons-title"]'),
		)
		const icons = [...figure.querySelectorAll('.alert')].map((alert) => [
			[...alert.classList].find((token) =>
				/^alert-(?:primary|success|warning|danger)$/u.test(token),
			),
			[...requireValue(alert.querySelector('svg')).classList].find((token) =>
				token.startsWith('bi-'),
			),
		])
		expect(icons).toStrictEqual([
			['alert-primary', 'bi-info-circle-fill'],
			['alert-success', 'bi-check-circle-fill'],
			['alert-warning', 'bi-exclamation-triangle-fill'],
			['alert-danger', 'bi-exclamation-octagon-fill'],
		])
		expect(new Set(icons.map(([, icon]) => icon)).size).toBe(icons.length)
		const readExposed = (): readonly Element[] =>
			[...region.querySelectorAll('svg')].filter(
				(svg) => svg.closest('[aria-hidden="true"]') === null,
			)
		expect(region.querySelectorAll('svg').length).toBeGreaterThanOrEqual(icons.length)
		expect(readExposed()).toStrictEqual([])
		// Control: an icon planted without aria-hidden is exposed to the same reading.
		const planted = region.appendChild(
			document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
		)
		try {
			expect(readExposed()).toStrictEqual([planted])
		} finally {
			planted.remove()
		}
	})

	it("keeps the six display headings of Bootstrap's own markup in their documented figure, beside the section title as the only other h1", async () => {
		await buildShowcase()
		await enterShowcaseRegion('Typography')
		const region = page.getByRole('region', { name: 'Typography', exact: true }).element()
		const documented = requireValue(
			region.querySelector('figure[aria-labelledby="typography-documented-display-title"]'),
		)
		const headings = [...region.querySelectorAll('h1')]
		expect(
			headings
				.filter((heading) => !documented.contains(heading))
				.map((heading) => heading.textContent),
		).toStrictEqual(['Typography'])
		expect(
			headings
				.filter((heading) => documented.contains(heading))
				.map((heading) => heading.textContent),
		).toStrictEqual(['Display 1', 'Display 2', 'Display 3', 'Display 4', 'Display 5', 'Display 6'])
	})
})

describe('getting started sections', () => {
	it('lists the layer order every loaded sheet declares and lets a later layer win over a more specific earlier rule', async () => {
		await buildShowcase()
		await clickContents('Stylesheets')
		const section = requireValue(document.getElementById('stylesheets'))
		const listed = [...section.querySelectorAll('#stylesheets-layers ol > li > code')].map(
			(code) => code.textContent,
		)
		expect(listed).toStrictEqual([
			'reset',
			'bootstrap',
			'theme',
			'elements',
			'components',
			'surfaces',
			'composables',
			'modifiers',
			'utilities',
		])
		const statements = [...document.styleSheets]
			.filter(
				(sheet) =>
					sheet.ownerNode instanceof HTMLStyleElement &&
					['veneer-bootstrap', 'veneer-styles', 'veneer-themes'].includes(sheet.ownerNode.id),
			)
			.map((sheet) =>
				[...sheet.cssRules].flatMap((rule) =>
					rule instanceof CSSLayerStatementRule ? [[...rule.nameList]] : [],
				),
			)
		expect(statements).toStrictEqual([[listed], [listed], [listed]])
		const bare = requireValue(document.getElementById('stylesheets-bare'))
		expect(readStyle(bare, 'border-top-left-radius')).toBe('6px')
		// An id rule in the earlier bootstrap layer loses to the element default's selector of no
		// specificity, because the elements layer comes later.
		const layered = adoptSheet('@layer bootstrap { #stylesheets-bare { border-radius: 0 } }')
		try {
			expect(readStyle(bare, 'border-top-left-radius')).toBe('6px')
		} finally {
			layered.release()
		}
		// Control: the same rule outside every layer wins, so the reading tells the cascades apart.
		const unlayered = adoptSheet('#stylesheets-bare { border-radius: 0 }')
		try {
			expect(readStyle(bare, 'border-top-left-radius')).toBe('0px')
		} finally {
			unlayered.release()
		}
	})

	it('mirrors the Environments disclosure marker, closed chevron, and link order inside the right-to-left frame', async () => {
		await buildShowcase()
		await clickContents('Environments')
		const frame = requireValue(document.querySelector<HTMLElement>('#environments-rtl [dir="rtl"]'))
		const summary = requireValue(frame.querySelector('summary'))
		const branch = requireValue(frame.querySelector('[role="treeitem"][aria-expanded="false"]'))
		const links = [...frame.querySelectorAll('.nav-link')]
		const readFrame = (): readonly unknown[] => [
			readStyle(summary, 'transform', '::before'),
			readStyle(branch, 'transform', '::before'),
			requireValue(links[0]).getBoundingClientRect().left >
				requireValue(links.at(-1)).getBoundingClientRect().left,
		]
		const mirrored = readFrame()
		expect(mirrored[0]).not.toBe('none')
		expect(mirrored[2]).toBe(true)
		// Control: a copy of the frame read left to right draws the unturned marks and the reverse order.
		const copy = frame.cloneNode(true)
		if (!(copy instanceof HTMLElement)) throw new TypeError('The frame copy is no element')
		requireValue(frame.parentElement).append(copy)
		try {
			copy.dir = 'ltr'
			const plain = [
				readStyle(requireValue(copy.querySelector('summary')), 'transform', '::before'),
				readStyle(
					requireValue(copy.querySelector('[role="treeitem"][aria-expanded="false"]')),
					'transform',
					'::before',
				),
				requireValue(copy.querySelector('.nav-link')).getBoundingClientRect().left >
					requireValue([...copy.querySelectorAll('.nav-link')].at(-1)).getBoundingClientRect().left,
			]
			expect(plain[0]).toBe('none')
			expect(plain[1]).not.toBe(mirrored[1])
			expect(plain[2]).toBe(false)
		} finally {
			copy.remove()
		}
	})

	it('closes each Options menu by the source that set its behavior last, the script over the markup it shares', async () => {
		await buildShowcase()
		await clickContents('Options')
		const heading = requireValue(document.getElementById('options-title'))
		const readings: Array<readonly [string, boolean, boolean]> = []
		for (const name of ['Defaults menu', 'Configuration menu', 'Attribute menu', 'Script menu']) {
			const toggle = resolveRendered('button', name)
			const menu = requireValue(toggle.nextElementSibling)
			await clickAccessible('button', name)
			await waitForCondition(`${name} opens`, () => menu.classList.contains('show'), COMPONENT_WAIT)
			await page.elementLocator(menu).getByRole('button', { name: 'Hold shipment' }).click()
			await waitForFrame()
			const item = !menu.classList.contains('show')
			if (item) await clickAccessible('button', name)
			await waitForCondition(
				`${name} is open`,
				() => menu.classList.contains('show'),
				COMPONENT_WAIT,
			)
			await page.elementLocator(heading).click()
			await waitForFrame()
			const outside = !menu.classList.contains('show')
			if (!outside) await clickAccessible('button', name)
			await waitForCondition(
				`${name} closes`,
				() => !menu.classList.contains('show'),
				COMPONENT_WAIT,
			)
			readings.push([name, item, outside])
		}
		// The Attribute and Script menus carry the same markup, so only the script source separates them.
		expect(readings).toStrictEqual([
			['Defaults menu', true, true],
			['Configuration menu', false, true],
			['Attribute menu', true, false],
			['Script menu', false, false],
		])
	})

	it('generates one Events row for every published wire event and cancels a show while the switch is on', async () => {
		await buildShowcase()
		await clickContents('Events')
		const table = requireValue(document.getElementById('events-table'))
		const rendered = [...table.querySelectorAll('tbody tr')].map(
			(row) => row.querySelector('td:nth-child(3)')?.textContent ?? '',
		)
		// The published maps are read from the entry, apart from the rows the table renders.
		const published = Object.entries(browser)
			.filter(([key]) => key.endsWith('_EVENTS'))
			.flatMap(([, map]) => (isObject(map) ? Object.values(map) : []))
			.flatMap((value) =>
				isString(value) ? [value] : isObject(value) ? Object.values(value).filter(isString) : [],
			)
		expect(published).toContain('hidePrevented.bs.modal')
		expect(published).toContain('inserted.bs.popover')
		expect([...rendered].sort()).toStrictEqual([...published].sort())
		for (const row of EVENT_ROWS) {
			expect(Object.keys(row.payload).sort()).toStrictEqual(Object.keys(row.events).sort())
			expect(row.cancelable.filter((hook) => !Object.hasOwn(row.events, hook))).toStrictEqual([])
		}
		const log = requireValue(document.getElementById('events-entries'))
		const dialog = requireValue(document.getElementById('events-modal'))
		await clickAccessible('switch', 'Cancel show events')
		await clickAccessible('button', 'Open dialog')
		await waitForCondition(
			'the canceled show is logged',
			() => log.textContent.includes('show.bs.modal canceled'),
			COMPONENT_WAIT,
		)
		expect(dialog.classList.contains('show')).toBe(false)
		expect([...log.children].map((entry) => entry.textContent)).toStrictEqual([
			'show.bs.modal canceled',
		])
		// Control: with the switch off, the same press opens the dialog and logs an uncanceled show.
		await clickAccessible('switch', 'Cancel show events')
		await clickAccessible('button', 'Open dialog')
		await waitForCondition(
			'the dialog opens',
			() => log.lastElementChild?.textContent === 'shown.bs.modal',
			COMPONENT_WAIT,
		)
		await clickAccessible('button', 'Done')
		await waitForCondition(
			'the dialog closes',
			() => log.lastElementChild?.textContent === 'hidden.bs.modal',
			COMPONENT_WAIT,
		)
		expect([...log.children].map((entry) => entry.textContent).slice(0, 2)).toStrictEqual([
			'show.bs.modal canceled',
			'show.bs.modal',
		])
		await clickAccessible('button', 'Clear log')
		expect(log.childElementCount).toBe(0)
		const region = page.getByRole('log', { name: 'Event log', exact: true }).element()
		expect(region instanceof HTMLElement ? region.innerText.trim() : '').toBe('No events yet.')
	})

	it('reports the refused close of the locked Events dialog through its prevent hook', async () => {
		await buildShowcase()
		await clickContents('Events')
		const locked = requireValue(document.getElementById('events-locked'))
		const status = requireValue(
			document.querySelector<HTMLOutputElement>('output[aria-label="Locked dialog status"]'),
		)
		await clickAccessible('button', 'Open locked dialog')
		await waitForCondition(
			'the locked dialog opens',
			() => locked.classList.contains('show') && locked.contains(document.activeElement),
			COMPONENT_WAIT,
		)
		expect(status.value).toBe('')
		await pressKeys('{Escape}')
		await waitForCondition(
			'the refusal bounces the dialog',
			() => locked.classList.contains('modal-static'),
			COMPONENT_WAIT,
		)
		expect(status.value).toBe('The dialog stayed open.')
		expect(locked.classList.contains('show')).toBe(true)
		await clickAccessible('button', 'Release')
		await waitForCondition(
			'the release closes the dialog',
			() => status.value === 'Released.',
			COMPONENT_WAIT,
		)
		expect(locked.classList.contains('show')).toBe(false)
		// The close returns focus to the opener, outside the dialog, where the status now reads.
		expect(readPerception('Locked dialog status')).toBe('Released.')
	})

	it('copies through a command with its target, runs nothing for a command whose target is missing, and lists every routed command', async () => {
		await buildShowcase()
		await clickContents('Commands')
		const section = requireValue(document.getElementById('commands'))
		const listed = [...section.querySelectorAll('#commands-table tbody th code')].map(
			(code) => code.textContent,
		)
		expect(listed).toStrictEqual([
			'--copy',
			'--fullscreen',
			'--wake',
			'--clear',
			'--follow',
			'--first',
			'--previous',
			'--next',
			'--last',
			'--backward',
			'--forward',
		])
		// Every command a plugin route names in its selector has a row.
		const routed = [
			createCopierPlugin(),
			createFullscreenPlugin(),
			createWakePlugin(),
			createAutocompletePlugin(),
			createComboboxPlugin(),
			createFollowPlugin(),
		].flatMap((plugin) =>
			plugin.routes.flatMap(
				(route) => /command="(--[a-z]+)"/u.exec(route.selector)?.slice(1) ?? [],
			),
		)
		expect(new Set(routed)).toStrictEqual(
			new Set(['--copy', '--fullscreen', '--wake', '--clear', '--follow']),
		)
		expect(routed.filter((command) => !listed.includes(command))).toStrictEqual([])
		const copies: string[] = []
		const recording = new AbortController()
		document.addEventListener(
			COPIER_EVENTS.copy,
			(event) => {
				const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
				const text: unknown = isObject(detail) ? Reflect.get(detail, 'text') : undefined
				if (isString(text)) copies.push(text)
			},
			{ signal: recording.signal },
		)
		const [working, refused] = ['Reference copy status', 'Archived reference copy status'].map(
			(label) =>
				requireValue(section.querySelector<HTMLOutputElement>(`output[aria-label="${label}"]`)),
		)
		try {
			await clickAccessible('button', 'Copy archived reference')
			await waitForFrame()
			expect(copies).toStrictEqual([])
			expect(requireValue(refused).value).toBe('')
			// Control: the button whose target exists copies that target's text and writes a result.
			await clickAccessible('button', 'Copy reference')
			await waitForCondition(
				'the copy writes a result',
				() => requireValue(working).value !== '',
				COMPONENT_WAIT,
			)
			expect(copies).toStrictEqual(['NWF-55120-RT'])
			expect(requireValue(refused).value).toBe('')
		} finally {
			recording.abort()
		}
	})
})

describe('reference actions with nothing to do', () => {
	it('streams a new dispatch entry and releases its timer on teardown', async () => {
		await buildShowcase()
		await clickContents('Log tail')
		const log = page.getByRole('log', { name: 'Dispatch activity', exact: true }).element()
		await clickAccessible('button', 'Stream dispatch update')
		await waitForCondition('streaming begins', () => log.getAttribute('aria-busy') === 'true')
		await waitForCondition(
			'streamed text arrives',
			() => log.querySelector('article:last-of-type')?.textContent.includes('The loading') === true,
		)
		const count = log.querySelectorAll('article').length
		expect(count).toBe(6)
		destroyShowcase()
		const text = log.textContent
		await waitForDelay(160)
		expect(log.textContent).toBe(text)
		expect(log.hasAttribute('aria-busy')).toBe(false)
	})

	it('pushes reference receipts into the bounded stack', async () => {
		await buildShowcase()
		await clickContents('Toast queue')
		const stack = page.getByRole('group', { name: 'Receipts', exact: true }).element()
		await clickAccessible('button', 'Push receipt')
		await waitForCondition(
			'the receipt queues',
			() => stack.getAttribute('data-vn-hidden-count') === '1',
		)
		expect(stack.textContent).toContain('1 more')
		await clickAccessible('button', 'Close silent receipt')
		await expect
			.element(page.getByRole('button', { name: 'Close receipt', exact: true }))
			.toBeVisible()
		expect(stack.textContent).toContain('Receipt saved.')
	})

	it('holds Save and Reset disabled while the Form changes specimen is clean, and returns focus to the edited field when a press ends the edit', async () => {
		await buildShowcase()
		await clickContents('Form state')
		const section = requireValue(document.getElementById('unsaved-changes'))
		const read = (name: string): HTMLButtonElement =>
			requireValue(
				[...section.querySelectorAll('button')].find(
					(button) => button.textContent.trim() === name,
				),
			)
		const readActions = (): readonly boolean[] =>
			['Save dispatch preferences', 'Reset dispatch preferences'].map((name) => read(name).disabled)
		expect(readActions()).toStrictEqual([true, true])
		expect(readPerception('Save status')).toBe('All changes saved')
		const field = resolveRendered('textbox', 'Dispatch reference')
		await typeAccessible('Dispatch reference', 'Southbound parcels')
		expect(readPerception('Save status')).toBe('Unsaved changes')
		expect(readActions()).toStrictEqual([false, false])
		await clickAccessible('button', 'Save dispatch preferences')
		await waitForCondition(
			'the save is acknowledged',
			() => readPerception('Save status') === 'All changes saved',
			COMPONENT_WAIT,
		)
		expect(readActions()).toStrictEqual([true, true])
		expect(document.activeElement).toBe(field)
		// Reset after another edit returns the baseline and ends in the same place.
		await typeAccessible('Dispatch reference', 'Eastbound parcels')
		expect(readActions()).toStrictEqual([false, false])
		// Reset drops the edit, so its first press arms it and the save status names the loss.
		await clickAccessible('button', 'Reset dispatch preferences')
		expect(field).toHaveProperty('value', 'Eastbound parcels')
		expect(readPerception('Save status')).toBe(
			'Reset returns the dispatch preferences to their last saved values. Choose Confirm to reset.',
		)
		await pressKeys('{Escape}')
		expect(readPerception('Save status')).toBe('Unsaved changes')
		await clickAccessible('button', 'Reset dispatch preferences')
		await clickAccessible('button', 'Confirm')
		expect(readActions()).toStrictEqual([true, true])
		expect(field).toHaveProperty('value', 'Southbound parcels')
		expect(document.activeElement).toBe(field)
		// Control: the same markup with no controller keeps both actions live under a clean status.
		const bare = render(requireValue(FRAGMENTS['unsaved-changes']))
		try {
			expect([...bare.querySelectorAll('button')].map((button) => button.disabled)).toStrictEqual([
				false,
				false,
			])
		} finally {
			bare.remove()
		}
	})

	it('arms Reset recipients while the recipients differ from the authored ones and restores them on the second press', async () => {
		await buildShowcase()
		await clickContents('Input tags')
		const reset = page.getByRole('button', { name: 'Reset recipients', exact: true }).element()
		// Unchanged recipients have nothing to lose, so the first press resets without arming.
		await clickAccessible('button', 'Reset recipients')
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
		await page
			.getByRole('combobox', { name: 'Recipients (required)', exact: true })
			.fill('crew@harborexpress.test')
		await pressKeys('{Enter}')
		await expect
			.element(page.getByRole('button', { name: 'Remove crew@harborexpress.test', exact: true }))
			.toBeVisible()
		await clickAccessible('button', 'Reset recipients')
		expect(reset.hasAttribute('data-vn-armed')).toBe(true)
		expect(document.activeElement).toBe(reset)
		expect(readPerception('Recipients status')).toBe(
			'Reset returns the recipients to Harbor desk. Choose Confirm to reset.',
		)
		expect(
			page.getByRole('button', { name: 'Remove crew@harborexpress.test', exact: true }).elements(),
		).toHaveLength(1)
		await clickAccessible('button', 'Confirm')
		await waitForCondition(
			'Reset removes the added recipient',
			() =>
				page.getByRole('button', { name: 'Remove crew@harborexpress.test', exact: true }).elements()
					.length === 0,
		)
		await expect
			.element(page.getByRole('button', { name: 'Remove Harbor desk', exact: true }))
			.toBeVisible()
		expect(reset.hasAttribute('data-vn-armed')).toBe(false)
	})

	it('disables each sortable move that has nowhere to go and hands focus to its grip, in the lists and across the parcel board', async () => {
		await buildShowcase()
		await clickContents('Sortable list')
		const section = requireValue(document.getElementById('sortable-list'))
		const read = (label: string): HTMLButtonElement =>
			requireValue(section.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`))
		const readEdges = (items: readonly string[]): ReadonlyArray<readonly boolean[]> =>
			items.map((item) =>
				[`Move ${item} up`, `Move ${item} down`].map((label) => read(label).disabled),
			)
		const priorities = [
			'Review orders',
			'Prepare labels',
			'Pack parcels',
			'Book collection',
			'Confirm dispatch',
		]
		expect(readEdges(priorities)).toStrictEqual([
			[true, false],
			[false, false],
			[false, false],
			[false, false],
			[false, true],
		])
		await clickAccessible('button', 'Move Review orders down')
		expect(readEdges(['Prepare labels', 'Review orders'])).toStrictEqual([
			[true, false],
			[false, false],
		])
		// The press that returns the row to the top leaves its Up with nowhere to go, so focus moves to the grip.
		await clickAccessible('button', 'Move Review orders up')
		expect(readEdges(['Review orders'])).toStrictEqual([[true, false]])
		expect(document.activeElement).toBe(read('Move Review orders'))
		// The parcel board holds each list's outer edge: nothing moves before the first list or after the last.
		expect(
			['Desk lamp', 'Garden hose'].map((item) => [
				read(`Move ${item} to the previous list`).disabled,
				read(`Move ${item} to the next list`).disabled,
			]),
		).toStrictEqual([
			[true, false],
			[false, true],
		])
		await clickAccessible('button', 'Move Desk lamp to the next list')
		expect([
			read('Move Desk lamp to the previous list').disabled,
			read('Move Desk lamp to the next list').disabled,
		]).toStrictEqual([false, true])
		expect(document.activeElement).toBe(read('Move Desk lamp'))
		// Control: the same markup with no controller keeps every move live.
		const bare = render(requireValue(FRAGMENTS['sortable-list']))
		try {
			expect(
				[...bare.querySelectorAll<HTMLButtonElement>('button[command]')].filter(
					(button) => button.disabled,
				),
			).toStrictEqual([])
			expect(bare.querySelectorAll('button[command]').length).toBeGreaterThan(10)
		} finally {
			bare.remove()
		}
	})
})

describe('Suggestion lists, Status dots, Scrollspy, and Quiet selection', () => {
	it('filters the tall port list by folded words, paints each match, writes the count sentence after the settle, and bounds the open list at its height token', async () => {
		await buildShowcase()
		await clickContents('Suggestion lists')
		const section = requireValue(document.getElementById('suggestion-lists'))
		const host = requireValue(
			section.querySelector<HTMLElement>('[data-vn-autocomplete]:not([data-vn-filter])'),
		)
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const status = requireValue(host.querySelector<HTMLOutputElement>(':scope > output'))
		expect(readListboxOptions(listbox)).toHaveLength(24)
		expect(readToken(host, '--vn-listbox-height')).toBe('16rem')
		await typeAccessible('Port of call', 'hav')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Bremerhaven', 'Cuxhaven', 'Le Havre'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Hav', 'hav', 'hav'])
		// The sentence waits out the settle, so it is still empty right after the last keystroke.
		expect(status.textContent).toBe('')
		await waitForDelay(LISTBOX_SETTLE)
		await waitForCondition(
			'the count sentence settles',
			() => status.textContent === '3 results',
			COMPONENT_WAIT,
		)
		// A plain spelling reaches the accented port, and the painted range keeps the accent.
		await typeAccessible('Port of call', 'riga')
		expect(readListboxOptions(listbox)).toStrictEqual(['Rīga'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Rīga'])
		await pressKeys('{Escape}')
		expect(frame.matches(':popover-open')).toBe(false)
		// ArrowDown on blank text opens every port, and the frame stops at the token and scrolls.
		await fillAccessible('Port of call', '')
		await pressKeys('{ArrowDown}')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toHaveLength(24)
		expect(frame.getBoundingClientRect().height).toBeLessThanOrEqual(256)
		expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
		await pressKeys('{Escape}')
	})

	it('keeps the source order under the none filter and completes the busy search when the source clears aria-busy', async () => {
		await buildShowcase()
		await clickContents('Suggestion lists')
		const section = requireValue(document.getElementById('suggestion-lists'))
		const host = requireValue(section.querySelector<HTMLElement>('[data-vn-filter="none"]'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const loading = requireValue(host.querySelector<HTMLElement>('[data-vn-loading]'))
		expect(readListboxOptions(listbox, '')).toStrictEqual([])
		await typeAccessible('Port directory', 'ro')
		expect(host.getAttribute('aria-busy')).toBe('true')
		await waitForCondition('the loading row shows', () => !loading.hidden, COMPONENT_WAIT)
		await waitForCondition(
			'the source completes the search',
			() => host.getAttribute('aria-busy') === 'false',
			COMPONENT_WAIT,
		)
		expect(loading.hidden).toBe(true)
		// The directory ranks Rotterdam first, so the list reads in the source's order; the
		// alphabetical reading is the control it departs from.
		const shown = readListboxOptions(listbox)
		expect(shown).toStrictEqual(['Rotterdam', 'Rostock', 'Rosyth'])
		expect([...shown].sort((left, right) => left.localeCompare(right))).not.toStrictEqual(shown)
		expect(readPerception('Port directory status')).toBe('3 ports found.')
		await pressKeys('{Escape}')
	})

	it('flips the open list above its field when only the room above holds it', async () => {
		await page.viewport(1280, 800)
		try {
			await buildShowcase()
			await clickContents('Suggestion lists')
			const field = resolveRendered('combobox', 'Vessel')
			const host = requireValue(field.closest<HTMLElement>('[data-vn-autocomplete]'))
			const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
			// The field lands at the foot of the viewport the way a Tab to it lands there.
			field.scrollIntoView({ block: 'end', behavior: 'instant' })
			await clickAccessible('combobox', 'Vessel')
			await pressKeys('{ArrowDown}')
			await waitForCondition('the list opens', () => frame.matches(':popover-open'), COMPONENT_WAIT)
			const box = frame.getBoundingClientRect()
			const anchor = field.getBoundingClientRect()
			expect(innerHeight - anchor.bottom).toBeLessThan(box.height)
			expect(box.bottom).toBeLessThanOrEqual(anchor.top)
			expect(box.width).toBe(anchor.width)
			// Control: with the field at the top, the same list opens under it.
			await pressKeys('{Escape}')
			field.scrollIntoView({ block: 'center', behavior: 'instant' })
			await pressKeys('{ArrowDown}')
			await waitForCondition(
				'the list reopens',
				() => frame.matches(':popover-open'),
				COMPONENT_WAIT,
			)
			expect(frame.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				field.getBoundingClientRect().bottom,
			)
			await pressKeys('{Escape}')
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('draws each status key in a glyph of its own beside its word, names each mark that stands alone, and leaves Sequences its steps and timeline', async () => {
		await buildShowcase()
		await clickContents('Status dots')
		const section = requireValue(document.getElementById('status-dots'))
		const keys = ['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark']
		const worded = [...section.querySelectorAll<HTMLElement>('.status-dot[aria-hidden="true"]')]
		expect(
			worded.map((mark) => [...mark.classList].find((name) => name.startsWith('status-dot-'))),
		).toStrictEqual(keys.map((key) => `status-dot-${key}`))
		expect(worded.map((mark) => mark.parentElement?.textContent.trim())).toStrictEqual([
			'Scheduled',
			'Queued',
			'Complete',
			'Update',
			'At risk',
			'Failed',
			'Draft',
			'Paused',
		])
		expect(new Set(worded.map((mark) => readStyle(mark, 'mask-image'))).size).toBe(keys.length)
		const named = [...section.querySelectorAll<HTMLElement>('.status-dot[role="img"]')]
		expect(named.map(readName)).toStrictEqual(['Delivered', 'Delayed', 'Held at customs'])
		// Control: Sequences keeps its steps and timeline and no status mark.
		const sequences = render(requireValue(FRAGMENTS['sequence-marks']))
		try {
			expect(sequences.querySelectorAll('.status-dot')).toHaveLength(0)
			expect(sequences.querySelector('.steps')).not.toBeNull()
			expect(sequences.querySelector('.timeline')).not.toBeNull()
		} finally {
			sequences.remove()
		}
	})

	it('marks the voyage stage in view, holds the last stage at the region end, follows a stage link, and reports each mark', async () => {
		await page.viewport(1280, 800)
		try {
			await buildShowcase()
			await clickContents('Scrollspy')
			const region = resolveRendered('region', 'Voyage log')
			const stages = { navigation: 'Voyage stages' }
			await waitForCondition(
				'the first stage is marked',
				() => readScrollspySelection(stages) === 'Booked',
				COMPONENT_WAIT,
			)
			expect(readPerception('Marked stage')).toBe('Booked')
			region.scrollTo({ top: region.scrollHeight, behavior: 'instant' })
			await waitForCondition(
				'the region end marks the last stage',
				() => readScrollspySelection(stages) === 'Berthed',
				COMPONENT_WAIT,
			)
			expect(readPerception('Marked stage')).toBe('Berthed')
			region.scrollTo({ top: 0, behavior: 'instant' })
			await waitForCondition(
				'the region start marks the first stage',
				() => readScrollspySelection(stages) === 'Booked',
				COMPONENT_WAIT,
			)
			await clickAccessible('link', 'At sea')
			await waitForCondition(
				'the stage link scrolls its section into the band',
				() => readScrollspySelection(stages) === 'At sea' && region.scrollTop > 0,
				COMPONENT_WAIT,
			)
			expect(readPerception('Marked stage')).toBe('At sea')
			// The pills follow their own region from markup alone.
			await waitForCondition(
				'the pills mark their first hold',
				() => readScrollspySelection({ navigation: 'Cargo holds' }) === 'Forward hold',
				COMPONENT_WAIT,
			)
		} finally {
			await page.viewport(VIEWPORT.width, VIEWPORT.height)
		}
	})

	it('widens and narrows the Data tables reference columns from a header separator by keyboard and restores the authored widths', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Data tables')
		const table = requireValue(
			document.querySelector<HTMLTableElement>('#column-sort table[data-vn-resizer]'),
		)
		const head = requireValue(table.tHead?.rows[0])
		const widths = (): readonly number[] =>
			Array.from(head.cells, (cell) => cell.getBoundingClientRect().width)
		const authored = widths()
		const names = page
			.getByRole('separator')
			.elements()
			.filter((element) => table.contains(element))
			.map((element) => readName(element))
		expect(names).toEqual([
			'Reference column width',
			'Service column width',
			'Parcels column width',
			'Updated column width',
		])
		const separator = page.getByRole('separator', { name: 'Reference column width', exact: true })
		// The separator is the Tab stop after the Reference sort button.
		page.getByRole('button', { name: 'Reference', exact: true }).element().focus()
		await userEvent.keyboard('{Tab}')
		expect(document.activeElement).toBe(separator.element())
		await userEvent.keyboard('{ArrowLeft}')
		const narrowed = widths()
		expect(requireValue(narrowed[0])).toBeLessThan(requireValue(authored[0]))
		// Reference gives Service exactly what it loses.
		expect(requireValue(narrowed[1]) - requireValue(authored[1])).toBeCloseTo(
			requireValue(authored[0]) - requireValue(narrowed[0]),
			0,
		)
		await userEvent.keyboard('{ArrowRight}{ArrowRight}')
		expect(requireValue(widths()[0])).toBeGreaterThan(requireValue(authored[0]))
		await userEvent.keyboard('{Enter}')
		expect(widths().map(Math.round)).toEqual(authored.map(Math.round))
		// Control: the selection table beside it carries no marker and no separator.
		const plain = requireValue(
			document.querySelector('#column-sort table[data-vn-table]:not([data-vn-resizer])'),
		)
		expect(plain.querySelector('[data-vn-separator]')).toBeNull()
	})

	it('keeps the Level panes figure at its longest pane, where the same panes without level change the height', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Navs and tabs')
		const short = requireValue(document.getElementById('navs-tabs-level-parcels'))
		const long = requireValue(document.getElementById('navs-tabs-level-remarks'))
		const content = requireValue(short.parentElement)
		expect(content.classList.contains('level')).toBe(true)
		requireValue(document.getElementById('navs-tabs-level-remarks-tab')).scrollIntoView({
			block: 'center',
			behavior: 'instant',
		})
		const reach = content.getBoundingClientRect().height
		expect(reach).toBeGreaterThan(long.getBoundingClientRect().height)
		expect(readStyle(short, 'visibility')).toBe('visible')
		expect(readStyle(long, 'visibility')).toBe('hidden')
		await page.getByRole('tab', { name: 'Remarks', exact: true }).click()
		await waitForCondition(
			'the Remarks pane takes the content',
			() =>
				readStyle(long, 'visibility') === 'visible' && readStyle(short, 'visibility') === 'hidden',
			COMPONENT_WAIT,
		)
		expect(content.getBoundingClientRect().height).toBeCloseTo(reach, 0)
		// Control: without level, the short pane stacks above the hidden long one and the height follows the active pane.
		await page.getByRole('tab', { name: 'Parcels', exact: true }).click()
		await waitForCondition(
			'the Parcels pane takes the content',
			() => readStyle(short, 'visibility') === 'visible',
			COMPONENT_WAIT,
		)
		content.classList.remove('level')
		try {
			expect(content.getBoundingClientRect().height).toBeLessThan(reach)
		} finally {
			content.classList.add('level')
		}
	})

	it('shows the zero minimums as the Minimum size matrix and truncates the flex child only with min-w-0', async () => {
		await page.viewport(1280, 800)
		await buildShowcase()
		await enterShowcaseRegion('Sizing')
		const matrix = requireValue(document.getElementById('sizing-minimum-size'))
		expect([...matrix.querySelectorAll('code')].map((code) => code.textContent)).toEqual(
			expect.arrayContaining(['w-0', 'h-0']),
		)
		// Control: the zero minimums leave the Minimum viewport size matrix.
		const viewport = requireValue(document.getElementById('sizing-minimum-viewport-size'))
		expect([...viewport.querySelectorAll('code')].map((code) => code.textContent)).not.toContain(
			'w-0',
		)
		await enterShowcaseRegion('Text truncation')
		const [without, shrinking] = [
			...document.querySelectorAll<HTMLElement>('#text-truncation-shrink .overflow-hidden'),
		].map((frame) => requireValue(frame.querySelector<HTMLElement>('.text-truncate')))
		const frames = [without, shrinking].map(
			(child) => requireValue(child).scrollWidth > requireValue(child).clientWidth,
		)
		expect(frames).toEqual([false, true])
		expect(requireValue(shrinking).parentElement?.classList.contains('min-w-0')).toBe(true)
	})

	it('paints the scoped active row, current pill, pressed toggle, and active suggestions with the subtle fill beside the solid stock fill', async () => {
		await buildShowcase()
		await clickContents('Quiet selection')
		const section = requireValue(document.getElementById('quiet-selection'))
		const probe = section.appendChild(document.createElement('span'))
		probe.className = 'bg-primary-subtle text-primary-emphasis'
		const subtle = readStyle(probe, 'background-color')
		const edge = readStyle(probe, 'color')
		probe.remove()
		const readFill = (element: Element): readonly string[] => [
			readStyle(element, 'background-color'),
			readStyle(element, 'border-inline-start-color'),
		]
		for (const selector of [
			'.list-group-item.active',
			'.nav-link.active',
			'button[aria-pressed="true"]',
		]) {
			const stock = [...section.querySelectorAll(selector)].filter(
				(element) => element.closest('.select-subtle') === null,
			)
			const quiet = [...section.querySelectorAll(selector)].filter(
				(element) => element.closest('.select-subtle') !== null,
			)
			expect([selector, stock.length, quiet.length]).toStrictEqual([selector, 1, 1])
			expect(readFill(requireValue(quiet[0]))).toStrictEqual([subtle, edge])
			expect(readStyle(requireValue(stock[0]), 'background-color')).not.toBe(subtle)
		}
		for (const name of ['Port of loading', 'Carrier']) {
			await clickAccessible('combobox', name)
			await pressKeys('{ArrowDown}')
			const field = resolveRendered('combobox', name)
			const option = requireValue(
				document.getElementById(requireValue(field.getAttribute('aria-activedescendant'))),
			)
			expect([name, option.closest('.select-subtle') !== null]).toStrictEqual([name, true])
			expect(readStyle(option, 'background-color')).toBe(subtle)
			await pressKeys('{Escape}')
		}
	})
})

describe('reference foundations', () => {
	afterEach(async () => {
		if (document.documentElement.hasAttribute(MEDIA_STAGE)) await releaseMedia()
		await page.viewport(VIEWPORT.width, VIEWPORT.height)
	})

	it('names the active breakpoint from display classes alone at each minimum width and on the printed page', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await clickContents('Breakpoints')
		const strip = requireValue(document.getElementById('breakpoints-active'))
		const readActive = (): readonly string[] =>
			[...strip.children]
				.filter((mark) => mark.getClientRects().length > 0)
				.map((mark) => mark.textContent.trim())
		for (const [width, mark] of [
			[390, 'Base, under 576 px'],
			[575, 'Base, under 576 px'],
			[576, 'sm, 576 px and up'],
			[767, 'sm, 576 px and up'],
			[768, 'md, 768 px and up'],
			[991, 'md, 768 px and up'],
			[992, 'lg, 992 px and up'],
			[1199, 'lg, 992 px and up'],
			[1200, 'xl, 1200 px and up'],
			[1399, 'xl, 1200 px and up'],
			[1400, 'xxl, 1400 px and up'],
		] as const) {
			await page.viewport(width, 844)
			expect(readActive(), `at ${width} px`).toStrictEqual([mark])
		}
		await stageMedia({ print: true })
		expect(readActive()).toStrictEqual(['print, the printed page'])
		await releaseMedia()
		// Control: a mark that loses its upper bound shows beside the next one.
		const small = requireValue(strip.children[1])
		small.classList.remove('d-md-none')
		await page.viewport(768, 844)
		expect(readActive()).toStrictEqual(['sm, 576 px and up', 'md, 768 px and up'])
	})

	it('lists each breakpoint at the minimum width and the container width the Bootstrap sheet resolves', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await clickContents('Breakpoints')
		const rows = [...document.querySelectorAll('#breakpoints-widths tbody tr')].map((row) =>
			[...row.children].map((cell) => cell.textContent.trim()),
		)
		expect(rows.map((row) => row[1])).toStrictEqual(['None', ...BREAKPOINTS])
		const container = mount(document.createElement('div'))
		container.className = 'container'
		try {
			expect(readRootToken('--bs-breakpoint-xs')).toBe('0')
			expect(readStyle(container, 'max-width')).toBe('none')
			const sized = rows.filter((row) => row[1] !== 'None' && row[1] !== 'print')
			expect(sized.map((row) => row[1])).toStrictEqual(BREAKPOINTS.filter((key) => key !== 'print'))
			for (const [, infix, minimum, width] of sized) {
				expect(readRootToken(`--bs-breakpoint-${infix}`)).toBe(minimum?.replace(' px', 'px'))
				await page.viewport(Number.parseInt(minimum ?? '', 10), 844)
				expect(readStyle(container, 'max-width'), `${infix}`).toBe(width?.replace(' px', 'px'))
			}
			// Control: one pixel under the small minimum the container keeps the base width.
			await page.viewport(575, 844)
			expect(readStyle(container, 'max-width')).toBe('none')
		} finally {
			container.remove()
		}
	})

	it('resizes the side-by-side panes by keyboard, reports each change, and collapses and restores them on Enter', async () => {
		await buildShowcase()
		await clickContents('Splitter')
		const separator = resolveRendered('separator', 'Shipment list size')
		const host = requireValue(separator.parentElement)
		const primary = requireValue(document.getElementById('splitter-horizontal-primary'))
		const output = requireValue(host.parentElement?.querySelector(':scope > output'))
		const readRange = (): ReadonlyArray<string | null> =>
			['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'].map((name) =>
				separator.getAttribute(name),
			)
		expect(readRange()).toStrictEqual(['50', '0', '90', 'vertical'])
		expect(output.textContent).toBe('No event yet.')
		const recorder = createRecorder<readonly [string, boolean]>()
		for (const name of Object.values(SPLITTER_EVENTS))
			host.addEventListener(name, (event) => recorder.handler(event.type, event.cancelable))
		await traverseAccessibleWithin('Splitter', 'separator', 'Shipment list size')
		await pressKeys('{ArrowRight}')
		expect(readRange()[0]).toBe('55')
		expect(readToken(host, '--vn-splitter-size')).toBe('55')
		// The State and tokens table states the handle thickness the sheet resolves on the host.
		const handle = [...document.querySelectorAll('#splitter-state tbody tr')].find(
			(row) => row.children[0]?.textContent.trim() === '--vn-splitter-handle',
		)
		expect(readToken(host, '--vn-splitter-handle')).toBe('1.5rem')
		expect(handle?.children[1]?.textContent).toContain(readToken(host, '--vn-splitter-handle'))
		expect(output.textContent).toBe('change.vn.splitter {"from":50,"to":55,"by":"keyboard"}')
		// The Events table states the cancelable flag each key event carries.
		const table = new Map(
			[...document.querySelectorAll('#splitter-events tbody tr')].map((row) => [
				row.children[0]?.textContent.trim(),
				row.children[2]?.textContent.trim() === 'Yes',
			]),
		)
		expect(recorder.calls).toStrictEqual([
			[SPLITTER_EVENTS.resize, table.get(SPLITTER_EVENTS.resize)],
			[SPLITTER_EVENTS.change, table.get(SPLITTER_EVENTS.change)],
		])
		expect(recorder.calls.map(([, cancelable]) => cancelable)).toStrictEqual([true, false])
		await pressKeys('{Home}')
		expect(readRange()[0]).toBe('10')
		await pressKeys('{End}')
		expect(readRange()[0]).toBe('90')
		await pressKeys('{Enter}')
		expect([readRange()[0], separator.getAttribute('aria-valuetext')]).toStrictEqual([
			'0',
			'Collapsed',
		])
		expect([primary.hidden, primary.inert]).toStrictEqual([true, true])
		expect(document.activeElement).toBe(separator)
		await pressKeys('{Enter}')
		expect(readRange()[0]).toBe('90')
		expect(primary.hidden).toBe(false)
		expect(output.textContent).toBe('change.vn.splitter {"from":0,"to":90,"by":"keyboard"}')
	})

	it('stacks the route panes within their own bounds and step, and refuses every key on the disabled separator', async () => {
		await buildShowcase()
		await clickContents('Splitter')
		const separator = resolveRendered('separator', 'Route map size')
		const host = requireValue(separator.parentElement)
		const readRange = (): ReadonlyArray<string | null> =>
			['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-orientation'].map((name) =>
				separator.getAttribute(name),
			)
		expect(readRange()).toStrictEqual(['40', '25', '75', 'horizontal'])
		expect(readStyle(host, 'flex-direction')).toBe('column')
		const primary = requireValue(document.getElementById('splitter-vertical-primary'))
		const secondary = requireValue(host.lastElementChild)
		expect(primary.getBoundingClientRect().height).toBeLessThan(
			secondary.getBoundingClientRect().height,
		)
		await traverseAccessibleWithin('Splitter', 'separator', 'Route map size')
		await pressKeys('{ArrowDown}')
		expect(readRange()[0]).toBe('50')
		await pressKeys('{Home}')
		expect(readRange()[0]).toBe('25')
		await pressKeys('{End}')
		expect(readRange()[0]).toBe('75')
		// The vertical pair does not collapse, so Enter leaves it where it stands.
		await pressKeys('{Enter}')
		expect(readRange()[0]).toBe('75')
		const disabled = requireValue(
			document.querySelector<HTMLElement>('#splitter [aria-label="Archive list size"]'),
		)
		expect([disabled.getAttribute('role'), disabled.getAttribute('aria-valuenow')]).toStrictEqual([
			'separator',
			'50',
		])
		disabled.focus()
		await pressKeys('{ArrowRight}{End}{Enter}')
		expect(disabled.getAttribute('aria-valuenow')).toBe('50')
		expect(
			matchesColor(
				readStyle(disabled, 'border-left-color', '::after'),
				readToken(disabled, '--bs-tertiary-color'),
			),
		).toBe(true)
		// Control: the enabled grip at rest does not take the tertiary color.
		expect(
			matchesColor(
				readStyle(separator, 'border-top-color', '::after'),
				readToken(separator, '--bs-tertiary-color'),
			),
		).toBe(false)
	})

	it('leaves every bare control neutral until Check the controls validates its form, then marks each invalid and focuses the first', async () => {
		await buildShowcase()
		await clickContents('Reboot')
		const figure = requireValue(document.getElementById('reboot-controls'))
		const fields = [...figure.querySelectorAll<HTMLElement>('input, select, textarea')]
		const first = requireValue(fields[0])
		const invalid = readToken(first, '--bs-form-invalid-color')
		const readMarked = (): readonly HTMLElement[] =>
			fields.filter(
				(field) =>
					field.matches(':user-invalid') &&
					matchesColor(readStyle(field, 'border-top-color'), invalid),
			)
		expect(fields.length).toBeGreaterThan(0)
		expect(readMarked()).toStrictEqual([])
		await clickAccessible('button', 'Check the controls')
		expect(readMarked()).toStrictEqual(fields)
		expect(document.activeElement).toBe(first)
		// The focused field draws Bootstrap's ring, no outline, and keeps its invalid border.
		expect(readStyle(first, 'outline-style')).toBe('none')
		expect(readStyle(first, 'box-shadow')).toBe(
			`${readToken(first, '--bs-focus-ring-color')} 0px 0px 0px 4px`,
		)
		// Control: a field given a valid value leaves the marked set.
		await typeAccessible('Port name (required)', 'Gdańsk')
		expect(readMarked()).toStrictEqual(fields.slice(1))
	})

	it('paints the disabled bare controls on the secondary surface and the read-only fields on the tertiary surface', async () => {
		await buildShowcase()
		await clickContents('Reboot')
		const read = (id: string): readonly HTMLElement[] => [
			...requireValue(document.getElementById(id)).querySelectorAll<HTMLElement>(
				'input, select, textarea, button',
			),
		]
		const disabled = read('reboot-disabled')
		const readonly = read('reboot-readonly')
		const rest = read('reboot-controls')
		const readOff = (controls: readonly HTMLElement[], token: string): readonly HTMLElement[] =>
			controls.filter(
				(control) =>
					!matchesColor(readStyle(control, 'background-color'), readToken(control, token)),
			)
		expect(disabled.length).toBeGreaterThan(0)
		expect(readonly.length).toBeGreaterThan(0)
		expect(readOff(disabled, '--bs-secondary-bg')).toStrictEqual([])
		expect(readOff(readonly, '--bs-tertiary-bg')).toStrictEqual([])
		// Each disabled control keeps the height of its counterpart at rest.
		expect(disabled.map((control) => control.getBoundingClientRect().height)).toStrictEqual(
			rest.map((control) => control.getBoundingClientRect().height),
		)
		// Control: a field at rest stands on neither surface.
		const field = requireValue(rest[0])
		expect(readOff([field], '--bs-secondary-bg')).toStrictEqual([field])
		expect(readOff([field], '--bs-tertiary-bg')).toStrictEqual([field])
	})

	it('lists an accepted batch, refuses a mixed batch with a reason for each file, and refuses a batch over the count', async () => {
		await buildShowcase()
		await clickContents('File drop')
		const input = requireValue(document.getElementById('file-drop-input'))
		if (!(input instanceof HTMLInputElement)) throw new Error('Missing native input')
		const host = requireValue(input.closest<HTMLElement>('[data-vn-intake]'))
		const readList = (id: string): readonly string[] =>
			[...requireValue(document.getElementById(id)).children].map((item) =>
				item.textContent.replaceAll(/\s+/gu, ' ').trim(),
			)
		expect(readPerception('Intake status')).toBe('No files accepted.')
		expect(readList('file-drop-accepted')).toStrictEqual(['None yet'])
		const manifest = new File(['manifest'], 'manifest.txt', { type: 'text/plain' })
		const label = new File([new Uint8Array(2048)], 'label.pdf', { type: 'application/pdf' })
		dispatchIntakeSelection(input, [manifest, label])
		expect(readPerception('Intake status')).toBe('2 files accepted from the file picker.')
		expect(readList('file-drop-accepted')).toStrictEqual([
			'manifest.txt Text · 8 bytes',
			'label.pdf PDF · 2048 bytes (2 KiB)',
		])
		expect(readList('file-drop-refused')).toStrictEqual(['None yet'])
		const invalid = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'unaccepted.exe', {
			type: 'application/octet-stream',
		})
		dispatchIntakeSelection(input, [manifest, invalid])
		expect(readPerception('Intake status')).toBe('No files accepted from the file picker.')
		expect(readList('file-drop-refused')).toStrictEqual([
			'unaccepted.exe must be PDF, PNG, JPEG, or plain text.',
			'unaccepted.exe exceeds 5 MiB.',
		])
		expect(readList('file-drop-accepted')).toStrictEqual(['None yet'])
		dispatchIntakeSelection(
			input,
			Array.from({ length: 6 }, () => manifest),
		)
		expect(readList('file-drop-refused')).toStrictEqual(['Choose up to 5 files per batch.'])
		dispatchFilesDrop(host, [manifest])
		expect(readPerception('Intake status')).toBe('1 file accepted from the drop.')
		expect(readList('file-drop-accepted')).toStrictEqual(['manifest.txt Text · 8 bytes'])
		expect(readList('file-drop-refused')).toStrictEqual(['None yet'])
		// Control: the same markup with no engine leaves its lists as authored after a selection.
		const bare = render(requireValue(FRAGMENTS['file-drop']))
		try {
			const field = requireValue(bare.querySelector('input'))
			if (!(field instanceof HTMLInputElement)) throw new Error('Missing native input')
			dispatchIntakeSelection(field, [manifest])
			expect([...bare.querySelectorAll('ul')].map((list) => list.textContent.trim())).toStrictEqual(
				['None yet', 'None yet'],
			)
		} finally {
			bare.remove()
		}
	})
})
