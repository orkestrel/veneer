import type { VeneerInterface } from '@src/browser'
import type { WakeRefusal } from '../../../app/browser/types.js'
import { auditSchema, evaluateField, Form } from '@orkestrel/form'
import { createGrid } from '@orkestrel/table'
import { captureError, createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { render, waitForFrame } from '@orkestrel/test/browser'
import {
	TRUSTED_MARKUP_POLICY,
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createVeneerToaster,
	createVeneerDragPlugin,
	createVeneerTimerPlugin,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	BREAKPOINTS,
	FRAGMENTS,
	PLAYGROUND_CLASSES,
	PLAYGROUND_GRAMMARS,
	PLAYGROUND_MODULES,
	PRICE_CATEGORIES,
	PRICE_MESSAGES,
	PRICE_ROWS,
	PRICE_SCHEMA,
	RECORD_ROWS,
	RECORD_TONES,
	SECTIONS,
} from '../../../app/browser/constants.js'
import {
	bindSubmission,
	buildElement,
	buildStageDocument,
	buildPricePatches,
	buildPriceSchema,
	buildPriceValues,
	describePriceChanges,
	extractPriceCell,
	renderPriceRow,
	collectFamilies,
	collectIdleCommands,
	collectMatrix,
	collectNames,
	createTreeRows,
	describeColor,
	describeConsignments,
	describeDate,
	describeFileSize,
	describeFileRefusal,
	describeFound,
	describeMatches,
	describeScriptError,
	describeScriptSyntax,
	describeSections,
	describeState,
	describeWakeRefusal,
	holdButton,
	inferModifier,
	inferSection,
	scanFragments,
	resolveFigureId,
	resolvePack,
	resolveUntitledName,
	matchOwner,
	parseUtility,
	renderPattern,
	renderRecordDetail,
	renderRecordRow,
	renderWakeRefusal,
	selectSettingsPane,
	selectSurface,
	syncCommands,
	delayAnswer,
	readClock,
	widenStrayCells,
	writeState,
	writeTreeStatus,
	expandSource,
	executeScript,
	extractScriptImports,
	inspectScript,
	inspectSource,
	matchesText,
	matchesToken,
	readSource,
	tokenizeSource,
	tokenizeText,
	collectScript,
	collectSymbols,
	collectClasses,
	findStrayClass,
	findStrayId,
	findStrayStyle,
	findStrayTag,
	matchesMarkup,
	nameFactory,
	renderComment,
	renderIcons,
	indentText,
	joinParts,
	orderParts,
	trimSpecimen,
	findSpecimens,
	findExample,
	clearStacks,
	renderNames,
	renderScript,
} from '../../../app/browser/helpers.js'
import { createRemotePlugin } from '../../../app/browser/sections/plugins.js'
import { collectLeaves } from '../../setup.js'
import {
	buildCommandRow,
	isBlobRevoked,
	observeScriptBlobs,
	readLabelledButton,
} from '../../setupBrowser.js'

describe('selectSettingsPane', () => {
	it.each([
		['invalid', 'recovery'],
		['conflict', 'conflict'],
		['unavailable', 'unavailable'],
	] as const)(
		'holds the %s alert over a listed refusal, because Save cannot stand in for its action',
		(state, pane) => {
			expect(selectSettingsPane(state, true, 'rest')).toBe(pane)
			expect(selectSettingsPane(state, true, 'summary')).toBe(pane)
			expect(selectSettingsPane(state, false, 'summary')).toBe(pane)
		},
	)

	it('shows the summary over the failure alert and over the rest text while it lists a refusal', () => {
		expect(selectSettingsPane('failed', true, 'failure')).toBe('summary')
		expect(selectSettingsPane('ready', true, 'rest')).toBe('summary')
		expect(selectSettingsPane('saved', true, 'rest')).toBe('summary')
		expect(selectSettingsPane('failed', false, 'summary')).toBe('failure')
	})

	it.each(['ready', 'submitted', 'saved', 'canceled'] as const)(
		'shows the rest text for the %s state without a refusal',
		(state) => {
			expect(selectSettingsPane(state, false, 'failure')).toBe('rest')
			expect(selectSettingsPane(state, false, 'conflict')).toBe('rest')
		},
	)

	it('keeps the alert a load found, and drops a summary that no longer lists a refusal', () => {
		expect(
			(['rest', 'failure', 'unavailable', 'conflict', 'recovery'] as const).map((current) =>
				selectSettingsPane('initial', false, current),
			),
		).toStrictEqual(['rest', 'failure', 'unavailable', 'conflict', 'recovery'])
		expect(selectSettingsPane('initial', false, 'summary')).toBe('rest')
	})
})

describe('describeColor', () => {
	it.each([
		['rgb(222, 226, 230)', '#dee2e6'],
		['rgb(222 226 230)', '#dee2e6'],
		['rgb(100% 0% 0%)', '#ff0000'],
		['rgba(13, 110, 253, 0.5)', '#0d6efd80'],
		['rgb(13 110 253 / 50%)', '#0d6efd80'],
		['rgba(13, 110, 253, 1)', '#0d6efd'],
		['color(srgb 0.0098 0.0863 0.198)', '#021632'],
		['color(srgb 0.0098 0.0863 0.198 / 0.5)', '#02163280'],
		['color(srgb 0.5 none 1)', '#8000ff'],
		['color(srgb 1.2 -0.1 0.5)', '#ff0080'],
		['#DEE2E6', '#dee2e6'],
		['#0bf', '#00bbff'],
		['#0bf8', '#00bbff88'],
		['#dee2e6ff', '#dee2e6'],
		['#dee2e680', '#dee2e680'],
		['  rgb(0, 0, 0)  ', '#000000'],
	])('prints the color %s as %s', (value, hex) => {
		expect(describeColor(value)).toBe(hex)
	})

	it.each([
		'1.25rem',
		'150ms',
		'cubic-bezier(0.4, 0, 0.2, 1)',
		'solid',
		'Not resolved on this page',
		'var(--bs-border-color)',
		'rebeccapurple',
		'color(display-p3 1 0 0)',
		'oklch(0.5 0.1 200)',
		'rgb(1, 2)',
		'rgb(a, b, c)',
		'#12345',
		'0 0 0 1px rgb(0, 0, 0)',
		'',
	])('leaves the value %s as it came', (value) => {
		expect(describeColor(value)).toBe(value)
	})
})

describe('file metadata descriptions', () => {
	it.each([
		[0, '0 bytes'],
		[1, '1 byte'],
		[4, '4 bytes'],
		[1024, '1 KiB'],
		[23_962, '23.4 KiB'],
		[5 * 1024 * 1024, '5 MiB'],
	])('formats %i native bytes as %s', (size, text) => {
		expect(describeFileSize(Number(size))).toBe(text)
	})
	it('translates every issue including an absent file and an unreadable drop payload', () => {
		const file = new File(['text'], 'plan.txt')
		expect(describeFileRefusal({ reason: 'format', index: 0, file })).toBe(
			'plan.txt must be PDF, PNG, JPEG, or plain text.',
		)
		expect(describeFileRefusal({ reason: 'size', index: 0, file })).toBe('plan.txt exceeds 5 MiB.')
		expect(describeFileRefusal({ reason: 'size' })).toBe('A file exceeds 5 MiB.')
		expect(describeFileRefusal({ reason: 'count' })).toBe('Choose up to 5 files per batch.')
		expect(describeFileRefusal({ reason: 'unreadable' })).toBe(
			'A dropped entry could not be read as a file. Choose files with Add files instead.',
		)
	})
	it('names the file that the issue carries whatever its index, and an unnamed subject without one', () => {
		expect(describeFileRefusal({ reason: 'format', index: 1 })).toBe(
			'A file must be PDF, PNG, JPEG, or plain text.',
		)
		expect(describeFileRefusal({ reason: 'size', index: 3 })).toBe('A file exceeds 5 MiB.')
		const bad = new File(['bad'], 'bad.exe')
		expect(describeFileRefusal({ reason: 'format', index: 1, file: bad })).toBe(
			'bad.exe must be PDF, PNG, JPEG, or plain text.',
		)
	})
})

describe('describeDate', () => {
	it.each([
		['2026-10-09', 'Oct 9, 2026'],
		['2026-12-31', 'Dec 31, 2026'],
		[Date.UTC(2023, 10, 14, 22, 13, 20), 'Nov 14, 2023'],
		[new Date('2026-10-12T10:00:00Z'), 'Oct 12, 2026'],
	])('reads %s as the one English date %s in UTC', (value, text) => {
		expect(describeDate(value)).toBe(text)
	})
	it.each([
		['2026-10-12T10:00:00Z', 'Oct 12, 2026, 10:00 UTC'],
		['2026-10-12T00:05:00Z', 'Oct 12, 2026, 00:05 UTC'],
		[Date.UTC(2023, 10, 14, 22, 13, 20), 'Nov 14, 2023, 22:13 UTC'],
	])('reads %s with its time on a 24-hour clock that names UTC', (value, text) => {
		expect(describeDate(value, true)).toBe(text)
	})
	it('hands back text that names no date, so a bad value shows rather than reading Invalid Date', () => {
		expect(describeDate('soon')).toBe('soon')
		expect(describeDate('', true)).toBe('')
		// Control: a valid date never takes this path.
		expect(describeDate('2026-10-09')).not.toBe('2026-10-09')
	})
})

describe('renderRecordRow', () => {
	it('projects stable visible identity and status while retaining controls across updates', () => {
		const row = document.createElement('tr')
		renderRecordRow(row, { id: 'WK-101', title: 'Navigation labels', status: 'Open' })
		const checkbox = row.querySelector('input')
		const detail = row.querySelector('button')
		const status = requireValue(row.querySelector('[data-record-cell=status]'))
		expect(row.querySelector('[data-record-cell=id]')?.textContent).toBe('WK-101')
		expect(row.querySelector('[data-record-cell=title]')?.textContent).toBe('Navigation labels')
		// Each status draws one badge: a fill, the text on it, and a border, in one tone.
		expect(
			['badge', 'rounded-pill', 'border'].every((name) => status.classList.contains(name)),
		).toBe(true)
		expect(RECORD_TONES.Open?.every((name) => status.classList.contains(name))).toBe(true)
		renderRecordRow(row, { id: 'WK-101', title: 'Navigation labels', status: 'Reviewed' })
		expect(row.querySelector('input')).toBe(checkbox)
		expect(row.querySelector('button')).toBe(detail)
		expect(status.textContent).toBe('Reviewed')
		expect(RECORD_TONES.Reviewed?.every((name) => status.classList.contains(name))).toBe(true)
		// The previous tone leaves no class behind, and an unknown status falls back to the Open tone.
		expect(RECORD_TONES.Open?.some((name) => status.classList.contains(name))).toBe(false)
		renderRecordRow(row, { id: 'WK-101', title: 'Navigation labels', status: 'Archived' })
		expect(RECORD_TONES.Open?.every((name) => status.classList.contains(name))).toBe(true)
		expect(RECORD_TONES.Reviewed?.some((name) => status.classList.contains(name))).toBe(false)
	})

	it('reads the Updated cell in the one date form and an absent date as empty text', () => {
		const row = document.createElement('tr')
		renderRecordRow(row, { id: 'WK-101', title: 'Navigation labels', status: 'Open' })
		const cell = requireValue(row.querySelector('[data-record-cell=updated]'))
		expect(cell.textContent).toBe('')
		renderRecordRow(row, { id: 'WK-101', status: 'Open', updated: '2026-10-09' })
		expect(cell.textContent).toBe('Oct 9, 2026')
		// Control: the other cells keep the document value as written.
		expect(row.querySelector('[data-record-cell=id]')?.textContent).toBe('WK-101')
	})

	it('draws each rule on the row top edge, so the last row leaves the region border as the only bottom edge', () => {
		const row = document.createElement('tr')
		renderRecordRow(row, { id: 'WK-101', title: 'Navigation labels', status: 'Open' })
		expect(row.cells).toHaveLength(7)
		for (const cell of row.cells) {
			expect(cell.classList.contains('border-top')).toBe(true)
			expect(cell.classList.contains('border-bottom-0')).toBe(true)
		}
		// A second render keeps one pair of classes and the same cells.
		const cells = Array.from(row.cells)
		renderRecordRow(row, { id: 'WK-101', title: 'Navigation labels', status: 'Reviewed' })
		expect(Array.from(row.cells)).toEqual(cells)
		expect(row.cells[0]?.className).toBe('border-top border-bottom-0')
	})
})

describe('renderRecordDetail', () => {
	it('splits the spanning cell so the note starts under the titles, and keeps its panel and box across updates', () => {
		const row = document.createElement('tr')
		row.insertCell().colSpan = 7
		renderRecordDetail(row, { id: 'WK-101', notes: 'Review destination names.' })
		const [lead, note] = Array.from(row.cells)
		expect([row.cells.length, lead?.colSpan, note?.colSpan]).toEqual([2, 1, 6])
		// The cells give up their block padding, so the row grows from the panel's height alone.
		expect([lead?.className, note?.className]).toEqual([
			'bg-body-tertiary border-0 py-0',
			'bg-body-tertiary border-0 py-0 ps-0',
		])
		const panel = requireValue(note?.firstElementChild)
		expect(panel.className).toBe('collapse')
		const box = requireValue(panel.firstElementChild)
		expect(box.textContent).toBe('WK-101 · Review destination names.')
		expect(
			['position-sticky', 'start-0', 'col-4', 'col-xl-6', 'ps-2', 'py-2'].every((name) =>
				box.classList.contains(name),
			),
		).toBe(true)
		// Collapse owns the panel's classes once it opens, so a later draw leaves them alone.
		panel.classList.add('show')
		renderRecordDetail(row, { id: 'WK-101', notes: 'Notes changed.' })
		expect(Array.from(row.cells)).toEqual([lead, note])
		expect(note?.firstElementChild).toBe(panel)
		expect(panel.className).toBe('collapse show')
		expect(panel.firstElementChild).toBe(box)
		expect(box.textContent).toBe('WK-101 · Notes changed.')
		expect([note?.children.length, panel.children.length]).toEqual([1, 1])
	})

	it('leaves a row with no cell untouched', () => {
		const row = document.createElement('tr')
		expect(() => renderRecordDetail(row, { id: 'WK-101', notes: 'Unseen.' })).not.toThrow()
		expect(row.cells).toHaveLength(0)
	})
})

describe('collectNames', () => {
	it('reads every registry leaf in the order a second walk reads them', () => {
		const names = collectNames(CLASS_NAMES.bootstrap)
		expect(names).toHaveLength(2025)
		expect(names).toStrictEqual(collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name))
		expect(
			collectNames({ ...CLASS_NAMES.bootstrap, planted: { base: 'veneer-extra' } }),
		).toHaveLength(2026)
	})

	it('reads a lone name, an empty group, and nested groups in key order', () => {
		expect(collectNames('btn')).toStrictEqual(['btn'])
		expect(collectNames({})).toStrictEqual([])
		expect(collectNames({ b: { base: 'b', x: 'b-x' }, a: 'a' })).toStrictEqual(['b', 'b-x', 'a'])
	})

	it('refuses a node that is neither a name nor a group', () => {
		expect(() => collectNames({ count: 3 })).toThrow(
			'A registry node is neither a class name nor a group',
		)
		expect(() => collectNames(null)).toThrow('A registry node is neither a class name nor a group')
	})
})

describe('matchOwner', () => {
	const owners = [
		{ prefix: 'btn-check', section: 'checks-radios' },
		{ prefix: 'btn', section: 'buttons' },
		{ prefix: 'nav', section: 'navs-tabs' },
	]

	it('lets a narrower prefix listed first win over the broader one', () => {
		expect(matchOwner('btn-check', owners)?.section).toBe('checks-radios')
		expect(matchOwner('btn', owners)?.section).toBe('buttons')
		expect(matchOwner('btn-primary', owners)?.section).toBe('buttons')
		expect(matchOwner('btn-check', [...owners].reverse())?.section).toBe('buttons')
	})

	it('matches the prefix itself or the prefix before a hyphen, and nothing else', () => {
		expect(matchOwner('nav-link', owners)?.section).toBe('navs-tabs')
		expect(matchOwner('navbar', owners)).toBeUndefined()
		expect(matchOwner('btnx', owners)).toBeUndefined()
		expect(matchOwner('', owners)).toBeUndefined()
		expect(matchOwner('btn', [])).toBeUndefined()
	})

	it('lets a row with values own only those values, at any infix', () => {
		const widths = { prefix: 'border', section: 'borders', values: ['1', '2'] }
		const sides = { prefix: 'border', section: 'borders', values: ['', 'top', 'top-0'] }
		const colors = { prefix: 'border', section: 'utilities' }
		const rows = [widths, sides, colors]
		expect(
			['border-1', 'border-2', 'border', 'border-top', 'border-top-0', 'border-primary'].map(
				(name) => matchOwner(name, rows),
			),
		).toStrictEqual([widths, widths, sides, sides, sides, colors])
		const alignment = { prefix: 'text', section: 'text', values: ['center'] }
		expect(matchOwner('text-md-center', [alignment])).toBe(alignment)
		expect(matchOwner('text-center', [alignment])).toBe(alignment)
		expect(matchOwner('text-centered', [alignment])).toBeUndefined()
		expect(matchOwner('text-md-end', [alignment])).toBeUndefined()
		expect(matchOwner('border-3', [widths])).toBeUndefined()
	})
})

describe('selectSurface', () => {
	it('puts a fixed white or light token on a dark surface and a black or dark one on a light surface', () => {
		expect(
			['text-white', 'text-white-50', 'text-light', 'border-white', 'link-underline-light'].map(
				selectSurface,
			),
		).toStrictEqual(['dark', 'dark', 'dark', 'dark', 'dark'])
		expect(
			['text-black', 'text-black-50', 'text-dark', 'border-black', 'link-underline-dark'].map(
				selectSurface,
			),
		).toStrictEqual(['light', 'light', 'light', 'light', 'light'])
	})

	it('leaves adaptive and colored tokens on the page surface', () => {
		expect(
			[
				'text-light-emphasis',
				'border-dark-subtle',
				'text-primary',
				'text-body',
				'border',
				'text-bg-dark',
				'lightbox',
			].map(selectSurface),
		).toStrictEqual([undefined, undefined, undefined, undefined, undefined, undefined, undefined])
	})
})

describe('parseUtility', () => {
	it('reads an infix that another segment follows as the column', () => {
		expect(parseUtility('d-md-none', 'd', [])).toStrictEqual({ breakpoint: 'md', value: 'none' })
		expect(parseUtility('d-print-none', 'd', [])).toStrictEqual({
			breakpoint: 'print',
			value: 'none',
		})
		expect(parseUtility('flex-lg-wrap-reverse', 'flex', [])).toStrictEqual({
			breakpoint: 'lg',
			value: 'wrap-reverse',
		})
	})

	it('reads a trailing infix as a value unless the family names that infix with a value', () => {
		expect(parseUtility('shadow-sm', 'shadow', ['shadow', 'shadow-sm', 'shadow-lg'])).toStrictEqual(
			{ breakpoint: undefined, value: 'sm' },
		)
		expect(parseUtility('col-sm', 'col', ['col', 'col-sm', 'col-sm-6'])).toStrictEqual({
			breakpoint: 'sm',
			value: '',
		})
		expect(parseUtility('col-sm', 'col', ['col', 'col-sm', 'col-md-6'])).toStrictEqual({
			breakpoint: undefined,
			value: 'sm',
		})
	})

	it('reads the prefix itself as the empty base value and refuses a name outside the family', () => {
		expect(parseUtility('row', 'row', [])).toStrictEqual({ breakpoint: undefined, value: '' })
		expect(parseUtility('bg-body-tertiary', 'bg', [])).toStrictEqual({
			breakpoint: undefined,
			value: 'body-tertiary',
		})
		expect(parseUtility('btn-check', 'btn-close', [])).toBeUndefined()
		expect(parseUtility('dropdown', 'd', [])).toBeUndefined()
	})
})

describe('resolvePack', () => {
	it('names One Half and High contrast for their values alone and no pack for every other stored value', () => {
		expect(resolvePack('onehalf')).toBe('onehalf')
		expect(resolvePack('highcontrast')).toBe('highcontrast')
		for (const value of [
			null,
			'',
			'One Half',
			'High contrast',
			'onehalf-light',
			'onehalf-dark',
			'highcontrast-light',
			'bootstrap',
		])
			expect(resolvePack(value)).toBeUndefined()
	})
})

describe('describeState', () => {
	it('names the color mode by its button label and adds the theme only when a pack applies', () => {
		expect(describeState('light')).toBe('Light color mode')
		expect(describeState('dark')).toBe('Dark color mode')
		expect(describeState('light', 'onehalf')).toBe('Light color mode with the One Half theme')
		expect(describeState('dark', 'onehalf')).toBe('Dark color mode with the One Half theme')
		expect(describeState('light', 'highcontrast')).toBe(
			'Light color mode with the High contrast theme',
		)
		expect(describeState('dark', 'highcontrast')).toBe(
			'Dark color mode with the High contrast theme',
		)
		expect(describeState('dark', undefined)).toBe('Dark color mode')
	})
})

describe('describeSections', () => {
	it('stays silent for a blank query and counts matching sections otherwise', () => {
		expect(describeSections(97, '')).toBe('')
		expect(describeSections(97, '   ')).toBe('')
		expect(describeSections(0, 'harbor zzz')).toBe('No matching sections')
		expect(describeSections(1, 'panes')).toBe('1 matching section')
		expect(describeSections(2, 'board')).toBe('2 matching sections')
	})
})

describe('collectFamilies', () => {
	it('keeps every row in order, gives each name to its first match, and drops unmatched names', () => {
		const broad = { prefix: 'btn', section: 'buttons' }
		const narrow = { prefix: 'btn-check', section: 'checks-radios' }
		const dead = { prefix: 'card', section: 'card' }
		const families = collectFamilies(
			['btn', 'btn-check', 'btn-sm', 'veneer'],
			[narrow, broad, dead],
		)
		expect([...families.keys()]).toStrictEqual([narrow, broad, dead])
		expect([...families.values()]).toStrictEqual([['btn-check'], ['btn', 'btn-sm'], []])
		expect(collectFamilies([], [broad]).get(broad)).toStrictEqual([])
		expect(collectFamilies(['btn'], []).size).toBe(0)
	})
})

describe('collectMatrix', () => {
	it('lays the display family out as value rows against the base, breakpoint, and print columns', () => {
		const names = collectNames(CLASS_NAMES.bootstrap.utilities.d)
		const matrix = collectMatrix(names, 'd')
		expect(matrix.columns).toStrictEqual([undefined, ...BREAKPOINTS])
		expect(matrix.rows.map((row) => row.value)).toStrictEqual([
			'block',
			'flex',
			'grid',
			'inline',
			'inline-block',
			'inline-flex',
			'inline-grid',
			'none',
			'table',
			'table-cell',
			'table-row',
		])
		expect(matrix.rows.find((row) => row.value === 'none')?.names).toStrictEqual([
			'd-none',
			'd-sm-none',
			'd-md-none',
			'd-lg-none',
			'd-xl-none',
			'd-xxl-none',
			'd-print-none',
		])
		expect(
			matrix.rows.flatMap((row) => row.names).filter((name) => name !== undefined),
		).toHaveLength(names.length)
	})

	it('places bare infix columns of the grid and leaves absent cells empty', () => {
		const matrix = collectMatrix(['col', 'col-6', 'col-md', 'col-md-6', 'offset-1'], 'col')
		expect(matrix.columns).toStrictEqual([undefined, 'md'])
		expect(matrix.rows).toStrictEqual([
			{ value: '', names: ['col', 'col-md'] },
			{ value: '6', names: ['col-6', 'col-md-6'] },
		])
		expect(collectMatrix(['text-md-center'], 'text')).toStrictEqual({
			columns: ['md'],
			rows: [{ value: 'center', names: ['text-md-center'] }],
		})
		expect(collectMatrix([], 'text')).toStrictEqual({ columns: [], rows: [] })
	})
})

describe('renderPattern', () => {
	it('names the prefix, its values, and its infixes as the family uses them', () => {
		expect(renderPattern('d', collectMatrix(['d-none', 'd-md-none'], 'd'))).toBe(
			'd-{breakpoint}-{value}',
		)
		expect(renderPattern('shadow', collectMatrix(['shadow', 'shadow-sm'], 'shadow'))).toBe(
			'shadow-{value}',
		)
		expect(renderPattern('row', collectMatrix(['row'], 'row'))).toBe('row')
		expect(renderPattern('col', collectMatrix(['col', 'col-md', 'col-md-6'], 'col'))).toBe(
			'col-{breakpoint}-{value}',
		)
		expect(renderPattern('lh', collectMatrix(['lh-1', 'lh-sm', 'lh-lg'], 'lh'))).toBe('lh-{value}')
		expect(renderPattern('col', collectMatrix(['col-md', 'col-md-6'], 'col'))).toBe(
			'col-{breakpoint}-{value}',
		)
		expect(renderPattern('col', collectMatrix(['col', 'col-md'], 'col'))).toBe('col-{value}')
	})
})

describe('buildElement', () => {
	it('creates a detached element with its classes added once and its text', () => {
		const element = buildElement(document, 'p', 'small  mb-0 small', 'Ready')
		expect(element).toBeInstanceOf(HTMLParagraphElement)
		expect(element.isConnected).toBe(false)
		expect([...element.classList]).toStrictEqual(['small', 'mb-0'])
		expect(element.textContent).toBe('Ready')
		expect(buildElement(document, 'div').outerHTML).toBe('<div></div>')
		expect(buildElement(document, 'span', '', '').outerHTML).toBe('<span></span>')
	})
})

describe('createTreeRows', () => {
	it('builds one detached treeitem row per label at the given level, in order', () => {
		const rows = createTreeRows(document, 2, ['Baltic sailings', 'North Sea sailings'])
		expect(rows.map((row) => row.textContent)).toStrictEqual([
			'Baltic sailings',
			'North Sea sailings',
		])
		expect(rows.map((row) => row.getAttribute('role'))).toStrictEqual(['treeitem', 'treeitem'])
		expect(rows.map((row) => row.getAttribute('aria-level'))).toStrictEqual(['2', '2'])
		expect(rows.every((row) => row.isConnected === false)).toBe(true)
		expect([...requireValue(rows[0]).classList]).toStrictEqual([
			'list-group-item',
			'list-group-item-action',
		])
		// Control: no label builds no row.
		expect(createTreeRows(document, 1, [])).toStrictEqual([])
	})
})

describe('writeTreeStatus', () => {
	it('writes the sentence into the state line of the figure that holds the row, and of the page for a row that stands alone', () => {
		const figure = render(
			'<figure><div id="held" role="treeitem">Archive</div><div data-vn-tone="secondary"><span class="status-dot"></span><output>No folder opened</output></div></figure>',
		)
		const held = requireValue(figure.querySelector<HTMLElement>('#held'))
		writeTreeStatus(held, '2 folders opened', 'secondary')
		expect(requireValue(figure.querySelector('output')).value).toBe('2 folders opened')
		const loose = render('<div role="treeitem">Loose</div>')
		writeTreeStatus(loose, '3 folders opened', 'secondary')
		expect(requireValue(figure.querySelector('output')).value).toBe('3 folders opened')
	})

	it('writes the tone attribute and keeps the bare status dot when the tone changes', () => {
		const figure = render(
			'<figure><div id="held" role="treeitem">Archive</div><div data-vn-tone="secondary"><span class="status-dot"></span><output>No folder opened</output></div></figure>',
		)
		const held = requireValue(figure.querySelector<HTMLElement>('#held'))
		const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
		const output = requireValue(line.querySelector('output'))
		const dot = requireValue(line.querySelector('.status-dot'))
		for (const [text, tone] of [
			['The archive is offline', 'danger'],
			['2 folders opened', 'secondary'],
		] as const) {
			writeTreeStatus(held, text, tone)
			expect(output.value).toBe(text)
			expect(line.dataset.vnTone).toBe(tone)
			expect([...line.classList]).toStrictEqual([])
			expect([...dot.classList]).toStrictEqual(['status-dot'])
			expect([...line.children]).toStrictEqual([dot, output])
		}
	})

	it('empties the output and writes equal words again in the next frame, keeps the tone, and leaves a sentence that arrives before that frame', async () => {
		const figure = render(
			'<figure><div id="held" role="treeitem">Archive</div><div data-vn-tone="secondary"><span class="status-dot"></span><output>No folder opened</output></div></figure>',
		)
		const held = requireValue(figure.querySelector<HTMLElement>('#held'))
		const line = requireValue(figure.querySelector<HTMLElement>('[data-vn-tone]'))
		const output = requireValue(line.querySelector('output'))
		writeTreeStatus(held, 'The archive is offline', 'danger')
		writeTreeStatus(held, 'The archive is offline', 'danger')
		expect([output.value, line.dataset.vnTone]).toStrictEqual(['', 'danger'])
		await waitForFrame()
		expect([output.value, line.dataset.vnTone]).toStrictEqual(['The archive is offline', 'danger'])
		writeTreeStatus(held, 'The archive is offline', 'danger')
		writeTreeStatus(held, '2 folders opened', 'secondary')
		await waitForFrame()
		expect([output.value, line.dataset.vnTone]).toStrictEqual(['2 folders opened', 'secondary'])
		figure.remove()
	})
})

describe('describeConsignments', () => {
	it('words a page range and an empty view', () => {
		expect(describeConsignments({ first: 1, last: 3, count: 5, page: 1, pages: 2, limit: 3 })).toBe(
			'1–3 of 5 · Page 1',
		)
		expect(describeConsignments({ first: 0, last: 0, count: 0, page: 1, pages: 0, limit: 3 })).toBe(
			'No matching consignments',
		)
	})
})

describe('describeWakeRefusal', () => {
	const reading: WakeRefusal = {
		error: new DOMException('Wake Lock permission request denied', 'NotAllowedError'),
		protocol: 'https:',
		secure: true,
		unsupported: false,
		framed: false,
		allowed: true,
		visibility: 'visible',
		agent: 'Mozilla/5.0 (Linux; Android 14; Dispatch Tablet) Chrome/141.0.0.0 Safari/537.36',
		permission: undefined,
	}
	const unsupported = new DOMException(
		'This browser does not support the screen wake lock',
		'NotSupportedError',
	)

	it('names an insecure context ahead of every other reason', () => {
		expect(describeWakeRefusal({ ...reading, secure: false })).toBe(
			"Screen lock refused: this page isn't in a secure context",
		)
		expect(
			describeWakeRefusal({
				...reading,
				error: unsupported,
				secure: false,
				unsupported: true,
				framed: true,
				allowed: false,
				visibility: 'hidden',
			}),
		).toBe("Screen lock refused: this page isn't in a secure context")
	})

	it('names a missing screen lock from a NotSupportedError exception or an undefined API', () => {
		const message = 'Screen lock unavailable: this browser has no screen lock'
		expect(describeWakeRefusal({ ...reading, error: unsupported })).toBe(message)
		expect(describeWakeRefusal({ ...reading, unsupported: true })).toBe(message)
		expect(
			describeWakeRefusal({
				...reading,
				error: Object.assign(new Error('No screen lock in this kiosk'), {
					name: 'NotSupportedError',
				}),
			}),
		).toBe(message)
		expect(
			describeWakeRefusal({
				...reading,
				unsupported: true,
				framed: true,
				allowed: false,
				visibility: 'hidden',
			}),
		).toBe(message)
		expect(describeWakeRefusal({ ...reading, error: { name: 'NotSupportedError' } })).toBe(
			'Screen lock refused',
		)
	})

	it('names the framing app or the page itself when the permissions policy blocks the lock', () => {
		expect(describeWakeRefusal({ ...reading, framed: true, allowed: false })).toBe(
			'Screen lock refused: the app showing this page withholds it',
		)
		expect(describeWakeRefusal({ ...reading, allowed: false })).toBe(
			"Screen lock refused: this page's own policy blocks it",
		)
		expect(
			describeWakeRefusal({ ...reading, framed: true, allowed: false, visibility: 'hidden' }),
		).toBe('Screen lock refused: the app showing this page withholds it')
		expect(describeWakeRefusal({ ...reading, allowed: false, visibility: 'hidden' })).toBe(
			"Screen lock refused: this page's own policy blocks it",
		)
	})

	it('names a hidden page when the policy allows the lock or gives no answer', () => {
		expect(describeWakeRefusal({ ...reading, visibility: 'hidden' })).toBe(
			'Screen lock refused: the page was hidden',
		)
		expect(
			describeWakeRefusal({ ...reading, framed: true, allowed: undefined, visibility: 'hidden' }),
		).toBe('Screen lock refused: the page was hidden')
	})

	it('reads a plain refusal when no fact explains it and never reads an unknown policy as a refusal', () => {
		expect(describeWakeRefusal(reading)).toBe('Screen lock refused')
		expect(describeWakeRefusal({ ...reading, framed: true })).toBe('Screen lock refused')
		expect(describeWakeRefusal({ ...reading, framed: true, allowed: undefined })).toBe(
			'Screen lock refused',
		)
		expect(describeWakeRefusal({ ...reading, allowed: undefined })).toBe('Screen lock refused')
		expect(describeWakeRefusal({ ...reading, error: 'Screen lock busy' })).toBe(
			'Screen lock refused',
		)
	})
})

describe('renderWakeRefusal', () => {
	const reading: WakeRefusal = {
		error: new DOMException('Wake Lock permission request denied', 'NotAllowedError'),
		protocol: 'https:',
		secure: true,
		unsupported: false,
		framed: true,
		allowed: false,
		visibility: 'hidden',
		agent: 'Mozilla/5.0 (Linux; Android 14; Dispatch Tablet) Chrome/141.0.0.0 Safari/537.36',
		permission: undefined,
	}

	it('prints the error, the context, the API, the frame, the policy, the visibility, and the user agent in order', () => {
		expect(renderWakeRefusal(reading)).toStrictEqual([
			'error name: NotAllowedError',
			'location.protocol: https:',
			'isSecureContext: true',
			'navigator.wakeLock === undefined: false',
			'self === top: false',
			'featurePolicy screen-wake-lock: false',
			'visibilityState at request: hidden',
			'navigator.userAgent: Mozilla/5.0 (Linux; Android 14; Dispatch Tablet) Chrome/141.0.0.0 Safari/537.36',
		])
		expect(
			renderWakeRefusal({
				...reading,
				error: new DOMException(
					'This browser does not support the screen wake lock',
					'NotSupportedError',
				),
				protocol: 'file:',
				secure: false,
				unsupported: true,
				framed: false,
				allowed: true,
				visibility: 'visible',
			}).slice(0, 7),
		).toStrictEqual([
			'error name: NotSupportedError',
			'location.protocol: file:',
			'isSecureContext: false',
			'navigator.wakeLock === undefined: true',
			'self === top: true',
			'featurePolicy screen-wake-lock: true',
			'visibilityState at request: visible',
		])
	})

	it('prints a value that is not an Error as an unknown name and a missing policy answer as unknown', () => {
		const lines = renderWakeRefusal({ ...reading, error: 'Screen lock busy', allowed: undefined })
		expect(lines[0]).toBe('error name: unknown')
		expect(lines[5]).toBe('featurePolicy screen-wake-lock: unknown')
		expect(renderWakeRefusal({ ...reading, error: undefined })[0]).toBe('error name: unknown')
		expect(renderWakeRefusal({ ...reading, error: { name: 'NotAllowedError' } })[0]).toBe(
			'error name: unknown',
		)
	})

	it('appends the permission state after the permission query answers', () => {
		expect(renderWakeRefusal(reading)).toHaveLength(8)
		const lines = renderWakeRefusal({ ...reading, permission: 'denied' })
		expect(lines).toHaveLength(9)
		expect(lines.slice(0, 8)).toStrictEqual(renderWakeRefusal(reading))
		expect(lines[8]).toBe('permission screen-wake-lock: denied')
		expect(renderWakeRefusal({ ...reading, permission: 'granted' })[8]).toBe(
			'permission screen-wake-lock: granted',
		)
	})
})

describe('holdButton', () => {
	it('disables a button after handing focus to its heir, and moves nothing for a button that does not hold focus', () => {
		const root = render(
			'<button id="save" type="button">Save</button><button id="other" type="button">Other</button><input id="field" aria-label="Field">',
		)
		try {
			const save = requireValue(root.querySelector<HTMLButtonElement>('#save'))
			const other = requireValue(root.querySelector<HTMLButtonElement>('#other'))
			const field = requireValue(root.querySelector<HTMLInputElement>('#field'))
			save.focus()
			holdButton(save, true, field)
			expect([save.disabled, document.activeElement]).toStrictEqual([true, field])
			// Enabling moves nothing, and holding a button that lacks focus leaves focus where it is.
			holdButton(save, false, other)
			expect([save.disabled, document.activeElement]).toStrictEqual([false, field])
			holdButton(other, true, save)
			expect([other.disabled, document.activeElement]).toStrictEqual([true, field])
			// Control: with no heir, nothing takes focus from the button that held it.
			holdButton(save, false)
			save.focus()
			holdButton(save, true)
			expect(save.disabled).toBe(true)
			expect(document.activeElement).not.toBe(field)
		} finally {
			root.remove()
		}
	})
})

describe('collectIdleCommands', () => {
	const markup = [
		`<ul id="solo" data-vn-drag>${['a', 'b'].map((name) => buildCommandRow('solo', name, ['--previous', '--next', '--first', '--last', '--backward', '--forward'])).join('')}</ul>`,
		`<ul id="left" data-vn-drag="parcels">${buildCommandRow('left', 'c', ['--previous', '--next', '--backward', '--forward'])}</ul>`,
		`<ul id="right" data-vn-drag="parcels">${buildCommandRow('right', 'd', ['--previous', '--next', '--backward', '--forward'])}${buildCommandRow('right', 'e', ['--backward', '--forward'])}</ul>`,
	].join('')

	it('names the commands with nowhere to go at each end of a list and of a group, beside a list outside every group', () => {
		const root = render(markup)
		try {
			const idle = collectIdleCommands(root).map((button) => button.getAttribute('aria-label'))
			expect(idle).toStrictEqual([
				// A list outside every group keeps no crossing command.
				'a --previous',
				'a --first',
				'a --backward',
				'a --forward',
				'b --next',
				'b --last',
				'b --backward',
				'b --forward',
				// A one-row list is first and last, and its group's first list holds no way back.
				'c --previous',
				'c --next',
				'c --backward',
				// The group's last list holds no way forward.
				'd --previous',
				'd --forward',
				'e --forward',
			])
			// Control: a command that moves its row is not idle, so the reading can come up short.
			expect(idle).not.toContain('a --next')
			expect(idle).not.toContain('d --next')
			expect(idle).not.toContain('c --forward')
		} finally {
			root.remove()
		}
	})

	it('disables the idle commands, enables the rest, and hands focus to the row grip when a focused command goes idle', () => {
		const root = render(markup)
		try {
			syncCommands(root)
			expect(readLabelledButton(root, 'a --previous').disabled).toBe(true)
			expect(readLabelledButton(root, 'a --next').disabled).toBe(false)
			// The second row of the first list takes the first row's place.
			const solo = requireValue(root.querySelector('#solo'))
			solo.append(requireValue(solo.firstElementChild))
			readLabelledButton(root, 'a --next').focus()
			syncCommands(root)
			expect(readLabelledButton(root, 'a --next').disabled).toBe(true)
			expect(readLabelledButton(root, 'a --previous').disabled).toBe(false)
			expect(document.activeElement).toBe(readLabelledButton(root, 'Move a'))
		} finally {
			root.remove()
		}
	})
})

describe('price helpers', () => {
	const schema = buildPriceSchema(PRICE_ROWS)
	const values = buildPriceValues(PRICE_ROWS)

	it('builds one field per editable cell, named and located by its SKU and column', () => {
		expect(schema.fields).toHaveLength(40)
		expect(auditSchema(schema)).toStrictEqual([])
		expect(schema.fields.slice(0, 5).map((field) => [field.name, field.label])).toStrictEqual([
			['PL-101.name', 'Product for PL-101'],
			['PL-101.category', 'Category for PL-101'],
			['PL-101.price', 'Price for PL-101'],
			['PL-101.pack', 'Pack size for PL-101'],
			['PL-101.effective', 'Effective for PL-101'],
		])
		expect(
			schema.fields.filter((field) => {
				const cell = extractPriceCell(field)
				return cell === undefined || field.name !== `${cell.row}.${cell.column}`
			}),
		).toStrictEqual([])
		expect(
			schema.fields.filter((field) => field.rule?.required === true).map((field) => field.name),
		).toHaveLength(32)
		const category = requireValue(schema.fields.find((field) => field.name === 'PL-108.category'))
		expect(
			category.control === 'select' ? category.choices.map((choice) => choice.value) : [],
		).toStrictEqual([...PRICE_CATEGORIES])
		// The sample opens valid.
		const form = new Form(schema, { values, messages: PRICE_MESSAGES })
		try {
			expect(form.errors).toStrictEqual([])
		} finally {
			form.destroy()
		}
	})

	it.each([
		['PL-101.price', '', ['Enter a value.']],
		['PL-101.price', 12.505, ['Use cents, as in 12.50.']],
		['PL-101.price', 0, ['Use 0.01 or more.']],
		['PL-101.price', 0.005, ['Use 0.01 or more.']],
		['PL-101.price', 0.01, []],
		['PL-101.price', 12.5, []],
		['PL-101.price', 99999.99, []],
		['PL-101.price', 100000, ['Use 99999.99 or less.']],
		['PL-101.pack', 0, ['Use 1 or more.']],
		['PL-101.pack', 2.5, ['Use a whole number.']],
		['PL-101.pack', 1, []],
		['PL-101.name', 'x'.repeat(61), ['Use 60 characters or fewer.']],
		['PL-101.name', 'x'.repeat(60), []],
		['PL-101.effective', '', ['Enter a value.']],
	] as const)('words the refusal of %s holding %j', (name, value, messages) => {
		const field = requireValue(schema.fields.find((entry) => entry.name === name))
		const held = value === '' ? undefined : value
		expect(
			evaluateField(field, held, { ...values, [name]: held ?? '' }, PRICE_MESSAGES).map(
				(error) => error.message,
			),
		).toStrictEqual([...messages])
	})

	it('builds the values the table holds, with each price as a number', () => {
		expect(Object.keys(values)).toHaveLength(40)
		expect(Object.isFrozen(values)).toBe(true)
		expect(values['PL-104.price']).toBe(18.5)
		expect(values['PL-107.price']).toBe(24)
		expect(values['PL-101.price']).toBe(0.85)
		expect(values['PL-101.pack']).toBe(100)
		expect(values['PL-108.category']).toBe('Protection')
		expect(values['PL-104.effective']).toBe('2026-12-01')
		expect(buildPriceValues([])).toStrictEqual({})
	})

	it('extracts a cell only from a field whose meta names a string row and column', () => {
		expect(
			extractPriceCell({ control: 'text', name: 'a', meta: { row: 'PL-101', column: 'name' } }),
		).toStrictEqual({ row: 'PL-101', column: 'name' })
		expect(extractPriceCell({ control: 'text', name: 'a' })).toBeUndefined()
		expect(
			extractPriceCell({ control: 'text', name: 'a', meta: { row: 'PL-101' } }),
		).toBeUndefined()
		expect(
			extractPriceCell({ control: 'text', name: 'a', meta: { row: 101, column: 'name' } }),
		).toBeUndefined()
		expect(extractPriceCell(undefined)).toBeUndefined()
	})

	it('builds one partial row per changed product that the table admits', () => {
		const edited = {
			...values,
			'PL-107.price': 25.1,
			'PL-101.name': 'Small mailer',
			'PL-107.effective': '2026-12-15',
			'PL-101.pack': 120,
		}
		const patches = buildPricePatches(
			edited,
			new Set(['PL-107.price', 'PL-101.name', 'PL-107.effective', 'PL-101.pack', 'PL-999.price']),
			schema,
		)
		expect(patches).toStrictEqual([
			{ sku: 'PL-107', price: 25.1, effective: '2026-12-15' },
			{ sku: 'PL-101', name: 'Small mailer', pack: 120 },
		])
		expect(Object.isFrozen(patches)).toBe(true)
		expect(Object.isFrozen(patches[0])).toBe(true)
		// A changed field the values leave out writes nothing.
		expect(buildPricePatches({}, new Set(['PL-101.name']), schema)).toStrictEqual([])
		expect(buildPricePatches(values, new Set(), schema)).toStrictEqual([])
		const table = createGrid(PRICE_SCHEMA, { rows: PRICE_ROWS })
		try {
			expect(table.rows.update(patches)).toBe(true)
			expect(table.rows.row('PL-107')).toMatchObject({ price: 25.1, effective: '2026-12-15' })
			expect(table.rows.row('PL-101')).toMatchObject({ name: 'Small mailer', pack: 120 })
		} finally {
			table.destroy()
		}
	})

	it.each([
		[[], [], 0, 'No unsaved changes.'],
		[[], [], 1, 'No unsaved changes. 1 cell needs a fix.'],
		[[['PL-101', 'price']], ['PL-101'], 0, '1 unsaved change in 1 product.'],
		[
			[
				['PL-101', 'price'],
				['PL-101', 'pack'],
				['PL-107', 'pack'],
			],
			['PL-101'],
			0,
			'3 unsaved changes in 2 products. 1 product is out of view.',
		],
		[
			[
				['PL-106', 'price'],
				['PL-107', 'pack'],
			],
			['PL-101'],
			2,
			'2 unsaved changes in 2 products. 2 products are out of view. 2 cells need a fix.',
		],
	] as const)('describes %j in view %j with %i refused', (cells, view, invalid, sentence) => {
		expect(
			describePriceChanges(
				cells.map(([row, column]) => ({ row, column })),
				new Set(view),
				invalid,
			),
		).toBe(sentence)
	})

	it('draws a price row once, names its controls by SKU, and leaves their values to the form', () => {
		const table = document.createElement('table')
		const row = table.createTBody().insertRow()
		const sample = requireValue(PRICE_ROWS[3])
		renderPriceRow(row, sample)
		expect(row.cells).toHaveLength(7)
		expect([...row.cells].every((cell) => cell.classList.contains('border-top'))).toBe(true)
		expect(row.querySelector('[data-price-sku]')?.id).toBe('prices-sku-PL-104')
		expect(row.cells[0]?.textContent).toBe('PL-104')
		expect(row.cells[6]?.textContent).toBe('140')
		const controls = [
			...row.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
		]
		expect(
			controls.map((control) => [control.name, control.getAttribute('aria-labelledby')]),
		).toStrictEqual([
			['PL-104.name', 'prices-column-name prices-required-name prices-sku-PL-104'],
			['PL-104.category', 'prices-column-category prices-sku-PL-104'],
			['PL-104.price', 'prices-column-price prices-required-price prices-sku-PL-104'],
			['PL-104.pack', 'prices-column-pack prices-required-pack prices-sku-PL-104'],
			['PL-104.effective', 'prices-column-effective prices-required-effective prices-sku-PL-104'],
		])
		expect(
			[...requireValue(row.querySelector('select')).options].map((option) => option.value),
		).toStrictEqual([...PRICE_CATEGORIES])
		expect(controls.map((control) => control.value)).toStrictEqual(['', 'Mailers', '', '', ''])
		// A later call keeps the drawn controls and their typed values, and writes the read-only text.
		const name = requireValue(controls[0])
		name.value = 'Typed name'
		renderPriceRow(row, { ...sample, stock: 141 })
		expect(row.querySelector('input')).toBe(name)
		expect(name.value).toBe('Typed name')
		expect(name.getAttribute('aria-labelledby')).toBe(
			'prices-column-name prices-required-name prices-sku-PL-104',
		)
		expect(row.cells[6]?.textContent).toBe('141')
	})
})

describe('widenStrayCells', () => {
	it('widens each display-heading cell and the unpaired last cell of every run between them', () => {
		const root = render(
			'<div class="row"><div id="a"></div><div id="b"></div><div id="c"></div><div id="d"><h1 class="display-1"></h1></div><div id="e"></div></div>',
		)
		try {
			widenStrayCells([...requireValue(root.querySelector('.row')).children])
			expect(
				['a', 'b', 'c', 'd', 'e'].map(
					(id) =>
						root.querySelector(`#${id}`)?.classList.contains('col-12') === true &&
						root.querySelector(`#${id}`)?.classList.contains('col-lg-12') === true,
				),
			).toStrictEqual([false, false, true, true, true])
		} finally {
			root.remove()
		}
	})

	it('leaves a run of an even number of cells paired and widens none of it', () => {
		const root = render('<div class="row"><div id="a"></div><div id="b"></div></div>')
		try {
			widenStrayCells([...requireValue(root.querySelector('.row')).children])
			expect(root.querySelectorAll('.col-12, .col-lg-12')).toHaveLength(0)
		} finally {
			root.remove()
		}
	})
})

describe('resolveFigureId', () => {
	it('answers the id itself while the root holds no element with it', () => {
		const root = render('<section><i id="other"></i></section>')
		try {
			expect(resolveFigureId(root, 'tokens')).toBe('tokens')
		} finally {
			root.remove()
		}
	})

	it('appends -figure once for each element of the root that already holds the id', () => {
		const root = render('<section><i id="tokens"></i><i id="tokens-figure"></i></section>')
		try {
			expect(resolveFigureId(root, 'tokens')).toBe('tokens-figure-figure')
		} finally {
			root.remove()
		}
	})
})

describe('scanFragments', () => {
	it('maps each authored id to its section, past other attributes, and leaves the words of a text out', () => {
		const index = scanFragments({
			badge: '<span class="badge" id="badge-count">4</span><p>id="badge-text"</p>',
			tree: '<ul\n\tdata-tree-id="tree-data"\n\tid="tree-list"\n></ul>',
			empty: '',
		})
		expect([...index].toSorted()).toStrictEqual([
			['badge-count', 'badge'],
			['tree-list', 'tree'],
		])
	})

	it('gives an id that two fragments hold to the first one', () => {
		expect(
			scanFragments({ badge: '<i id="shared"></i>', tree: '<i id="shared"></i>' }).get('shared'),
		).toBe('badge')
	})
})

describe('inferSection', () => {
	const sections = SECTIONS.filter(({ id }) => ['grid', 'grid-lists', 'badge', 'tree'].includes(id))
	const index = new Map([
		['native-board', 'tree'],
		['sequence-steps-title', 'badge'],
		['grid-extra', 'tree'],
	])

	it.each([
		['badge', 'badge'],
		['native-board', 'tree'],
		['badge-tab-top', 'badge'],
		['native-board-title', 'tree'],
		['sequence-steps', 'badge'],
		['sequence-steps-figure', 'badge'],
		['grid-extra-title', 'tree'],
		['grid-other', 'grid'],
	])(
		'names the section of the longest part of %s that a section or a fragment owns',
		(id, owner) => {
			expect(inferSection(id, index, sections)?.id).toBe(owner)
		},
	)

	it.each(['', '-', 'nowhere', 'badges', 'native', 'sequence'])(
		'returns undefined for %s, which no section owns',
		(id) => {
			expect(inferSection(id, index, sections)).toBeUndefined()
		},
	)
})

describe('resolveUntitledName', () => {
	it('starts at the first number and answers the first name the workspace does not hold', () => {
		expect(resolveUntitledName(() => false)).toBe('untitled-1.txt')
		expect(resolveUntitledName((name) => ['untitled-1.txt', 'untitled-2.txt'].includes(name))).toBe(
			'untitled-3.txt',
		)
	})

	it('starts at a given number', () => {
		expect(resolveUntitledName((name) => name === 'untitled-4.txt', 4)).toBe('untitled-5.txt')
	})
})

describe('writeState', () => {
	it('writes the words and tone attribute, swaps the glyph without color classes, and leaves equal words unwritten', () => {
		const root = render(
			'<p class="small" data-vn-tone="secondary"><i class="status-dot"></i><span>Not started</span></p>',
		)
		try {
			const line = requireValue(root.querySelector('p'))
			const glyph = requireValue(root.querySelector('i'))
			const words = requireValue(root.querySelector('span'))
			writeState(line, 'Not started', 'danger')
			expect(line.dataset.vnTone).toBe('secondary')
			for (const [text, tone, busy, attr, dot] of [
				['Saving', 'primary', true, 'primary', 'spinner-border spinner-border-sm'],
				['Idle', 'secondary', false, 'secondary', 'status-dot'],
				['', undefined, false, undefined, 'status-dot invisible'],
				['Failed', 'danger', false, 'danger', 'status-dot'],
			] as const) {
				writeState(line, text, tone, busy)
				expect([
					words.textContent,
					line.dataset.vnTone,
					line.className,
					glyph.className,
				]).toStrictEqual([text, attr, 'small', dot])
			}
			const node = words.firstChild
			writeState(line, 'Failed', 'success')
			expect(words.firstChild).toBe(node)
			expect(line.dataset.vnTone).toBe('danger')
		} finally {
			root.remove()
		}
	})

	it('changes nothing in a line that lacks its glyph or its words', () => {
		const root = render('<p data-vn-tone="secondary"><i></i></p>')
		try {
			const before = root.innerHTML
			writeState(requireValue(root.querySelector('p')), 'Failed', 'danger')
			expect(root.innerHTML).toBe(before)
		} finally {
			root.remove()
		}
	})
})

describe('readClock', () => {
	it('reads the hour and the minute of the local time', () => {
		const before = new Date()
		const clock = readClock()
		const after = new Date()
		expect(
			[before, after].map((date) =>
				date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
			),
		).toContain(clock)
	})
})

describe('delayAnswer', () => {
	it('runs the work after the delay and drops it when the signal aborts first', async () => {
		const kept = new AbortController()
		const dropped = new AbortController()
		const answers: string[] = []
		delayAnswer(dropped.signal, () => answers.push('dropped'))
		delayAnswer(kept.signal, () => answers.push('kept'))
		expect(answers).toStrictEqual([])
		dropped.abort()
		await waitForCondition('the kept work runs', () => answers.length > 0, { budget: 5000 })
		// The dropped work was due first, so its absence here is final.
		expect(answers).toStrictEqual(['kept'])
	})
})

describe('describeMatches', () => {
	it.each([
		[2, 'gd', 0, '2 berths'],
		[1, 'gd', 3, '1 berth'],
		[0, 'gd', 0, 'No berths'],
		[0, 'gd', 1, '1 berth, not available'],
		[0, 'gd', 2, '2 berths, not available'],
		[4, ' ', 0, ''],
	])('words %i matches of "%s" with %i barred as "%s"', (count, query, barred, words) => {
		expect(describeMatches('berth,berths', count, query, barred)).toBe(words)
	})
})

describe('describeFound', () => {
	it.each([
		[0, 'gd', 0, false, 'No berth has those words.'],
		[0, 'gd', 1, false, '1 result, not available'],
		[1, 'gd', 0, false, '1 result'],
		[7, 'gd', 0, true, '7 results, and more'],
		[0, ' ', 0, false, ''],
	])(
		'words %i matches of "%s" with %i barred and more %s as "%s"',
		(count, query, barred, more, words) => {
			expect(describeFound('\n\tNo berth has\n\tthose words.\n', count, query, barred, more)).toBe(
				words,
			)
		},
	)
})

describe('inferModifier', () => {
	it.each([
		['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', '⌘'],
		['Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15', '⌘'],
		['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Ctrl'],
		['Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36', 'Ctrl'],
	])('names the key of %s as %s', (agent, name) => {
		expect(inferModifier(agent)).toBe(name)
	})
})

describe('bindSubmission', () => {
	it.each([
		['holds submissions back', 'allow-scripts allow-same-origin'],
		['takes submissions', 'allow-scripts allow-same-origin allow-forms'],
	])('sends one submit event for a press in a frame that %s', async (_, sandbox) => {
		const frame = document.createElement('iframe')
		frame.setAttribute('sandbox', sandbox)
		frame.srcdoc =
			'<form><input name="lane" value="north" required><button>Book</button></form><form novalidate><input required><button name="answer">Save</button></form>'
		const loaded = new Promise((resolve) => {
			frame.addEventListener('load', resolve, { once: true })
		})
		document.body.append(frame)
		const lifetime = new AbortController()
		try {
			await loaded
			const page = requireValue(frame.contentDocument)
			const [book, save] = page.querySelectorAll('button')
			const lane = requireValue(page.querySelector('input'))
			const heard = createRecorder<readonly [SubmitEvent]>()
			page.addEventListener('submit', (event) => {
				event.preventDefault()
				heard.handler(event)
			})
			bindSubmission(page.body, lifetime.signal)
			expect([heard.count, page.forms.length]).toStrictEqual([0, 2])
			book?.click()
			save?.click()
			expect(heard.calls.map(([{ submitter }]) => submitter)).toStrictEqual([book, save])
			// The form keeps its own check, and a listener that prevents the press keeps its answer.
			lane.value = ''
			book?.click()
			lane.value = 'south'
			book?.addEventListener('click', (event) => event.preventDefault(), { once: true })
			book?.click()
			expect(heard.count).toBe(2)
			book?.click()
			expect(heard.count).toBe(3)
		} finally {
			lifetime.abort()
			frame.remove()
		}
	})

	it('reads the authored code of an example, folds each long path, and expands the same markup back', () => {
		const path = `M0 0${'h1v1'.repeat(40)}`
		const template = document.createElement('template')
		template.innerHTML = `<div>\n\t\t\t<button\n\t\t\t\ttype="button"\n\t\t\t\tdisabled\n\t\t\t>\n\t\t\t\t<svg>\n\t\t\t\t\t<path d="${path}" />\n\t\t\t\t</svg>Save\n\t\t\t</button>\n\t\t</div>`
		const { text, folds } = readSource(requireValue(template.content.firstElementChild), false)
		expect(text).toBe(
			'<button type="button" disabled>\n  <svg><path d="[path 1]"/></svg>Save\n</button>',
		)
		expect(folds).toStrictEqual([path])
		expect(expandSource(text, folds)).toContain(`<path d="${path}"/>`)
		expect(expandSource('[path 2]', folds)).toBe('[path 2]')
	})

	it('leaves no example with an icon that its own code lacks, beside one read without the icons', () => {
		const readings = Object.values(FRAGMENTS).flatMap((markup) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return Array.from(
				template.content.querySelectorAll('figure[aria-labelledby] > :first-child:not(figcaption)'),
				(element) =>
					[collectSymbols(element, template.content, ''), []].map((symbols) => {
						const page = document.createElement('template')
						page.innerHTML = readSource(element, true, symbols).text
						return [...page.content.querySelectorAll('use')]
							.map((use) => use.getAttribute('href') ?? '')
							.filter((href) => page.content.querySelector(`[id="${href.slice(1)}"]`) === null)
					}),
			)
		})
		expect(readings.flatMap(([whole]) => whole ?? [])).toStrictEqual([])
		// Control: read without the icons, the same examples draw blanks.
		expect(readings.filter(([, bare]) => (bare ?? []).length > 0).length).toBeGreaterThan(50)
	})

	it('brings the icons that an example refers to, and every icon of its section where its script changes one', () => {
		const template = document.createElement('template')
		template.innerHTML =
			'<svg class="d-none">\n<symbol id="pier-lock" viewBox="0 0 16 16">\n<path d="M0"/>\n</symbol><symbol id="pier-key" viewBox="0 0 16 16"><path d="M1"/></symbol></svg><p><svg><use href="#pier-lock" /></svg>Pier</p><p>Quay</p>'
		const [named, plain] = template.content.querySelectorAll('p')
		const subjects = [
			[named, ''],
			[named, "glyph.querySelector('use')"],
			[plain, "glyph.querySelector('use')"],
			[plain, ''],
		] as const
		const texts = subjects.map(
			([element, script]) =>
				readSource(
					requireValue(element),
					true,
					collectSymbols(requireValue(element), template.content, script),
				).text,
		)
		const lock = '  <symbol id="pier-lock" viewBox="0 0 16 16"><path d="M0"/></symbol>'
		const key = '  <symbol id="pier-key" viewBox="0 0 16 16"><path d="M1"/></symbol>'
		const open =
			'<p><svg><use href="#pier-lock"/></svg>Pier</p>\n<svg class="d-none" aria-hidden="true" focusable="false">'
		expect(texts).toStrictEqual([
			[open, lock, '</svg>'].join('\n'),
			[open, lock, key, '</svg>'].join('\n'),
			'<p>Quay</p>',
			'<p>Quay</p>',
		])
	})

	it.each([
		['<p>One</p>\n<br><input value="a > b">', undefined],
		['<!-- <p> -->\n<svg><path d="M0"/></svg>', undefined],
		['<div>\n<p>One', 'Line 1: div has no closing tag.'],
		['<div>\n<p>One</div>', 'Line 2: p has no closing tag.'],
		['One\n</p>', 'Line 2: p closes and never opened.'],
		['<div>\n<p class="a', 'Line 2: p has no end of its tag.'],
	])('finds the first tag that does not stand complete in %j', (text, expected) => {
		expect(inspectSource(text)).toBe(expected)
	})
})

describe('tokenizeSource', () => {
	it.each([
		[
			'<p class="a">One</p>',
			'<~punctuation p~tag class~attribute =~punctuation "a"~string >~punctuation </~punctuation p~tag >~punctuation',
		],
		[
			'<input disabled value=a />',
			'<~punctuation input~tag disabled~attribute value~attribute =~punctuation a~string />~punctuation',
		],
		['<!doctype html><!-- a -->', '<!doctype html>~comment <!-- a -->~comment'],
		['Oslo &rarr; &#38; &', '&rarr;~escape &#38;~escape'],
		[
			'<path d="[path 1]"/>[data 2]',
			'<~punctuation path~tag d~attribute =~punctuation "[path 1]"~escape />~punctuation [data 2]~escape',
		],
		[
			'<b title="a > b">',
			'<~punctuation b~tag title~attribute =~punctuation "a > b"~string >~punctuation',
		],
		[
			'<img srcset="a 1x,\n b 2x" alt>',
			'<~punctuation img~tag srcset~attribute =~punctuation "a 1x,\n b 2x"~string alt~attribute >~punctuation',
		],
		[
			'<div class="a\n<p>',
			'<~punctuation div~tag class~attribute =~punctuation "a~string <~punctuation p~tag >~punctuation',
		],
		["<div class='a", "<~punctuation div~tag class~attribute =~punctuation 'a~string"],
		['<div', '<~punctuation div~tag'],
		['</', ''],
		['<!-- open\n<p>', '<!-- open\n<p>~comment'],
		['a < b', ''],
		['', ''],
	])('names the family of each token of %j and joins to it', (text, expected) => {
		const tokens = tokenizeSource(text)
		expect(
			tokens
				.flatMap((token) => (token.family === undefined ? [] : [`${token.text}~${token.family}`]))
				.join(' '),
		).toBe(expected)
		expect(tokens.map((token) => token.text).join('')).toBe(text)
	})

	it('joins to every example source with no empty token and names a syntax class for each family', () => {
		const sources = Object.values(FRAGMENTS).flatMap((markup) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return Array.from(
				template.content.querySelectorAll('figure[aria-labelledby] > :not(figcaption)'),
				(element) => readSource(element, element.classList.contains('card')).text,
			)
		})
		const tokens = sources.map((text) => tokenizeSource(text))
		expect(sources.length).toBeGreaterThan(100)
		expect(tokens.map((list) => list.map(({ text }) => text).join(''))).toStrictEqual(sources)
		expect(tokens.flat().filter(({ text }) => text === '')).toStrictEqual([])
		const families = [
			...new Set(tokens.flat().flatMap(({ family }) => (family === undefined ? [] : [family]))),
		]
		expect(families.toSorted()).toStrictEqual([
			'attribute',
			'escape',
			'punctuation',
			'string',
			'tag',
		])
		expect(families.map((family) => CLASS_NAMES.veneer.components.syntax[family])).toStrictEqual(
			families.map((family) => `syntax-${family}`),
		)
	})
})

describe('tokenizeText', () => {
	it('gives each match the family of its first group, and no family outside every group', () => {
		const grammar = { pattern: /(\d+)|([a-z]+)|[\s\S]/gu, families: ['string', 'tag'] } as const
		expect(tokenizeText('7 ab', grammar)).toStrictEqual([
			{ text: '7', family: 'string' },
			{ text: ' ', family: undefined },
			{ text: 'ab', family: 'tag' },
		])
	})
})

describe('the script grammar', () => {
	it.each([
		[
			"import { createForm } from '@orkestrel/form'",
			"import~keyword {~punctuation }~punctuation from~keyword '@orkestrel/form'~string",
		],
		[
			'const mode = pick(frame) // One frame',
			'const~keyword =~punctuation pick~function (~punctuation )~punctuation // One frame~comment',
		],
		[
			'for (const field of fields)',
			'for~keyword (~punctuation const~keyword of~keyword )~punctuation',
		],
		["// it's a note\n'open", "// it's a note~comment"],
		[
			'class Lane {\n  #rail() {\n    return this.#rail()\n  }\n}',
			'class~keyword {~punctuation #rail~function (~punctuation )~punctuation {~punctuation return~keyword this~keyword .~punctuation #rail~function (~punctuation )~punctuation }~punctuation }~punctuation',
		],
		[
			"map.get('it\\'s') // key",
			".~punctuation get~function (~punctuation 'it\\'s'~string )~punctuation // key~comment",
		],
		["`https://${port}\n'a'`", "`https://${port}\n'a'`~string"],
		['"double" /* block\ncomment */', '"double"~string /* block\ncomment */~comment'],
		[
			'get lane() {}',
			'get~keyword lane~function (~punctuation )~punctuation {~punctuation }~punctuation',
		],
		['', ''],
	])('names the family of each token of %j and joins to it', (text, expected) => {
		const tokens = tokenizeText(text, PLAYGROUND_GRAMMARS.script)
		expect(
			tokens
				.flatMap((token) => (token.family === undefined ? [] : [`${token.text}~${token.family}`]))
				.join(' '),
		).toBe(expected)
		expect(tokens.map((token) => token.text).join('')).toBe(text)
	})
})

describe('collectScript', () => {
	it.each([
		['<button data-bs-toggle="collapse"></button>', ['Badge'], 'collapse', '', ''],
		['<div data-bs-toggle="tooltip"></div>', [], 'tooltip', '', ''],
		['<template><div data-vn-timer></div></template>', [], 'timer', '', ''],
		[
			'<div data-remote-suggestions="port,ports"></div>',
			[],
			'remote',
			'',
			'Remote,createRemotePlugin',
		],
		['<button command="--clear" commandfor="port"></button>', [], '', '', ''],
		['<ul class="dropdown-menu"></ul>', [], '', '', ''],
		['<nav data-navbar-links></nav>', ['Badge', 'Navbar'], '', 'Navbar', 'findExample,Navbar'],
		['<nav data-navbar-links></nav>', [], '', '', ''],
	])(
		'collects from %j and the classes %j the plugins %j, the classes %j, and the parts %j',
		(markup, names, plugins, classes, parts) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			const script = collectScript(
				template.content,
				[
					...createBootstrapPlugins(),
					createBootstrapTooltipPlugin({ boot: true }),
					createVeneerTimerPlugin(),
					createVeneerDragPlugin(),
					createRemotePlugin(),
				],
				names,
			)
			expect([
				script.plugins.map(({ name }) => name).join(),
				script.classes.join(),
				[...script.parts.keys()].slice(-2).join(),
			]).toStrictEqual([plugins, classes, parts])
		},
	)
})

describe('findSpecimens', () => {
	it('names the class whose element holds the example or stands in it, and none without one', () => {
		const host = document.createElement('div')
		host.innerHTML =
			'<div data-navbar><figure></figure></div><figure><i data-badge></i></figure><figure></figure>'
		expect(
			[...host.querySelectorAll('figure')].map((figure) => findSpecimens(figure)),
		).toStrictEqual([['Navbar'], ['Badge'], []])
	})
})

describe('trimSpecimen', () => {
	const specimen = {
		fields: {
			'#lane': { text: '#lane = 1', uses: [] },
			'#berth': { text: '#berth = new Map()', uses: [] },
			'#crane': { text: '#crane = 3', uses: [] },
		},
		head: { text: 'constructor(element) {', uses: ['readClock'] },
		statements: [
			{ text: 'const port = 1', uses: [], binds: ['port'] },
			{ text: 'this.#one(port)', uses: ['#one', 'port'], selectors: ['[data-one]'] },
			{
				text: '\n// Fills.\nthis.#berth.set(1, 2)',
				uses: ['#berth'],
				selectors: ['b'],
				hooks: ['[data-two]'],
				fills: ['#berth'],
			},
			{ text: 'this.#two()', uses: ['#two'], selectors: ['[data-two]'] },
		],
		members: {
			'#one': { text: '\n#one(port) {\n\tshow(port)\n}', uses: ['show', '#lane'] },
			'#two': { text: '\n#two() {\n\tthis.#berth.get(this.#crane)\n}', uses: ['#berth', '#crane'] },
		},
		destroy: [
			{ text: 'this.#lane = 0', uses: ['#lane'] },
			{ text: 'this.#crane = 0', uses: ['#crane'] },
		],
	}

	it('keeps the statements that a markup needs, what they reach, and the end of what stays', () => {
		const template = document.createElement('template')
		template.innerHTML = '<b data-one></b>'
		const part = trimSpecimen('Lane', specimen, template.content)
		expect(part?.text).toBe(
			[
				'class Lane {',
				'  #lane = 1',
				'',
				'  constructor(element) {',
				'    const port = 1',
				'    this.#one(port)',
				'  }',
				'',
				'  destroy() {',
				'    this.#lane = 0',
				'  }',
				'',
				'  #one(port) {',
				'    show(port)',
				'  }',
				'}',
			].join('\n'),
		)
		expect(part?.uses).toStrictEqual(['readClock', 'show'])
	})

	it('keeps a statement without its hook where it fills what a kept part reads, and every statement without a markup', () => {
		const template = document.createElement('template')
		template.innerHTML = '<b></b><i data-two></i>'
		const kept = [template.content, undefined].map(
			(root) =>
				trimSpecimen('Lane', specimen, root)
					?.text.match(/(?<=^ {4})this\.#\w+/gmu)
					?.join() ?? '',
		)
		expect(kept).toStrictEqual([
			'this.#berth,this.#two,this.#crane,this.#berth',
			'this.#one,this.#berth,this.#two,this.#lane,this.#crane,this.#berth',
		])
	})

	it('returns undefined for a markup that no statement needs, with the state line alone too', () => {
		const template = document.createElement('template')
		template.innerHTML = '<b></b><p data-vn-tone="light"></p>'
		expect(trimSpecimen('Lane', specimen, template.content)).toBeUndefined()
	})
})

describe('joinParts', () => {
	it('joins the lines between two lines and drops a blank line at the start alone', () => {
		const parts = ['\nopen()', '\nclose()'].map((text) => ({ text, uses: [] }))
		expect(joinParts('run() {', parts, '}')).toBe('run() {\n  open()\n\n  close()\n}')
	})
})

describe('indentText', () => {
	it.each([
		['run() {\n\tstop()\n\n\t\tend()\n}', 0, 'run() {\n  stop()\n\n    end()\n}'],
		['run() {\n\tstop()\n}', 1, '  run() {\n    stop()\n  }'],
		['run() {\n  stop()\n}', 1, '  run() {\n    stop()\n  }'],
	])('sets %j in by %i steps', (text, depth, expected) => {
		expect(indentText(text, depth)).toBe(expected)
	})
})

describe('orderParts', () => {
	it('lists each part after the ones it reads, one time, and prefers the cut text of a class', () => {
		const badge = { text: 'class Badge {}', uses: ['writeTreeStatus'] }
		const order = orderParts(
			['writeTreeStatus', 'Badge', 'createVeneer'],
			new Map([['Badge', badge]]),
		)
		expect([...order.keys()]).toStrictEqual([
			'findExample',
			'writeState',
			'writeTreeStatus',
			'Badge',
		])
		expect(order.get('Badge')).toBe(badge)
	})

	it('ends the walk of names that read each other, with each listed one time', () => {
		const classes = new Map([
			['Badge', { text: 'class Badge {}', uses: ['Cart'] }],
			['Cart', { text: 'class Cart {}', uses: ['Badge'] }],
		])
		expect([...orderParts(['Badge', 'Cart'], classes).keys()]).toStrictEqual(['Cart', 'Badge'])
	})
})

describe('renderIcons', () => {
	it('renders the icons whose names stand in the other parts, and an empty record without one', () => {
		const parts = new Map([
			['ICONS', { text: "'x-lg'", uses: [] }],
			['draw', { text: "createIcon('house')\ncreateIcon('chevron-up')", uses: [] }],
		])
		const text = renderIcons(parts)
		expect([...text.matchAll(/^ {2}(\S+): `<svg/gmu)].map(([, name]) => name)).toStrictEqual([
			"'chevron-up'",
			'house',
		])
		expect(renderIcons(new Map())).toBe('const ICONS = {}')
	})
})

describe('matchesMarkup', () => {
	it('finds an element in the markup, in a template, and in a template inside it', () => {
		const template = document.createElement('template')
		template.innerHTML = '<p></p><template><b></b><template><i></i></template></template>'
		expect(
			['p', 'b', 'i', 'u'].map((selector) => matchesMarkup(template.content, selector)),
		).toStrictEqual([true, true, true, false])
	})
})

describe('nameFactory', () => {
	it.each([
		['collapse', 'createBootstrapCollapsePlugin'],
		['copier', 'createVeneerCopierPlugin'],
		['remote', 'createRemotePlugin'],
	])('names the factory of %s', (name, expected) => {
		expect(nameFactory(name)).toBe(expected)
	})
})

describe('renderNames', () => {
	it.each([
		[['one', 'two', 'three'], '', '{ one, two, three }'],
		[['a'.repeat(96)], '', `{ ${'a'.repeat(96)} }`],
		[['a'.repeat(95), 'b'], '', `{\n  ${'a'.repeat(95)},\n  b,\n}`],
		[['a'.repeat(95)], '  ', `  {\n    ${'a'.repeat(95)},\n  }`],
	])('renders %j set in by %j as %j', (names, indent, expected) => {
		expect(renderNames(names, '{ ', ' }', indent)).toBe(expected)
	})
})

describe('renderComment', () => {
	it.each([
		['Port:', 'one word', ['//   Port: one word']],
		['Port:', `${'a'.repeat(61)} b`, [`//   Port: ${'a'.repeat(61)}`, '//     b']],
		['Port:', `${'a'.repeat(59)} b c`, [`//   Port: ${'a'.repeat(59)} b`, '//     c']],
		['Port:', 'a'.repeat(62), ['//   Port:', `//     ${'a'.repeat(62)}`]],
		[`[${'a'.repeat(80)}]:`, 'b c', [`//   [${'a'.repeat(80)}]:`, '//     b c']],
	])('breaks %j and %j at a word into %j', (lead, text, expected) => {
		expect(renderComment(lead, text)).toBe(expected.join('\n'))
	})
})

describe('renderScript', () => {
	it('renders the packages, the stylesheets, the imports, the scope, and the events of an example without a class', () => {
		const text = renderScript({
			plugins: [createBootstrapTooltipPlugin({ boot: true })],
			classes: [],
			parts: new Map(),
		})
		expect(text).toBe(
			[
				'// npm install @orkestrel/veneer',
				'// In your stylesheet:',
				"//   @import '@orkestrel/veneer/bootstrap';",
				"//   @import '@orkestrel/veneer/styles';",
				"import { createBootstrapTooltipPlugin, createVeneer } from '@orkestrel/veneer/browser'",
				'',
				'createVeneer(document, { plugins: [createBootstrapTooltipPlugin({ boot: true })] })',
				'',
				'// Events:',
				'//   Tooltip: show.bs.tooltip, shown.bs.tooltip, hide.bs.tooltip,',
				'//     hidden.bs.tooltip, inserted.bs.tooltip',
			].join('\n'),
		)
	})

	it('renders the parts and the start of a class without events, with the parts of an own plugin before the scope', () => {
		const text = renderScript({
			plugins: [createRemotePlugin()],
			classes: ['Lane'],
			parts: new Map([
				['createRemotePlugin', { text: 'function createRemotePlugin() {}', uses: ['buildPlugin'] }],
				['Lane', { text: 'class Lane {}', uses: ['createGrid', 'CLASS_NAMES'] }],
			]),
		})
		expect(text.slice(text.indexOf('import {'))).toBe(
			[
				"import { createGrid } from '@orkestrel/table'",
				"import { CLASS_NAMES } from '@orkestrel/veneer'",
				"import { buildPlugin, createVeneer } from '@orkestrel/veneer/browser'",
				'',
				'function createRemotePlugin() {}',
				'',
				'createVeneer(document, { plugins: [createRemotePlugin()] })',
				'',
				'class Lane {}',
				'',
				'new Lane(document.body)',
			].join('\n'),
		)
		expect(text).toContain('// npm install @orkestrel/veneer @orkestrel/table\n')
	})

	it('breaks a scope that is wider than a line, and renders no text where nothing needs a script', () => {
		const plugins = createBootstrapPlugins().slice(1, 3)
		expect(renderScript({ plugins, classes: [], parts: new Map() })).toContain(
			[
				'createVeneer(document, {',
				`  plugins: [${plugins.map(({ name }) => `${nameFactory(name)}()`).join(', ')}],`,
				'})',
			].join('\n'),
		)
		expect(renderScript({ plugins: [], classes: [], parts: new Map() })).toBe('')
	})
})

describe('matchesToken', () => {
	it('matches a node with the text and the ink of a token, and no other node', () => {
		const text = document.createTextNode('Oslo')
		const span = buildElement(document, 'span', 'syntax-tag', 'Oslo')
		const tag = { text: 'Oslo', family: 'tag' } as const
		expect([
			matchesToken(text, { text: 'Oslo', family: undefined }),
			matchesToken(span, tag),
			matchesToken(text, tag),
			matchesToken(span, { text: 'Oslo', family: undefined }),
			matchesToken(span, { text: 'Oslo', family: 'string' }),
			matchesToken(span, { text: 'Kiel', family: 'tag' }),
			matchesToken(undefined, { text: '', family: undefined }),
		]).toStrictEqual([true, true, false, false, false, false, false])
	})
})

describe('matchesText', () => {
	it('finds text in any letter case, and refuses a cell that is no text and another operator', () => {
		const contains = { column: 'title', operator: 'contains', text: 'nAv' } as const
		expect(matchesText('Main Navigation', contains)).toBe(true)
		expect(matchesText('Footer', contains)).toBe(false)
		expect(matchesText(undefined, contains)).toBe(false)
		expect(matchesText('nav', { column: 'title', operator: 'equals', value: 'nav' })).toBe(false)
	})
})

describe('findExample', () => {
	it('returns the figure around a part, and the body for a part that stands alone', () => {
		const host = document.createElement('div')
		host.innerHTML = '<figure><p><b></b></p></figure><i></i>'
		expect(
			[...host.querySelectorAll('b, i')].map((part) => findExample(part).localName),
		).toStrictEqual(['figure', 'body'])
	})
})

describe('clearStacks', () => {
	it('empties every stack but the one that takes the corner', () => {
		const stacks = [1, 2].map(() => {
			const stack = document.createElement('div')
			stack.innerHTML =
				'<template data-vn-toast><div class="toast" data-bs-animation="false"><div data-vn-toast-text></div></div></template>'
			document.body.append(stack)
			return stack
		})
		const toasters = new Map(stacks.map((stack) => [stack, createVeneerToaster(stack)]))
		for (const toaster of toasters.values()) toaster.push({ text: 'Port saved' })
		clearStacks(toasters, requireValue(stacks[1]))
		expect([...toasters.values()].map(({ toasts }) => toasts.size)).toStrictEqual([0, 1])
		for (const toaster of toasters.values()) toaster.destroy()
		for (const stack of stacks) stack.remove()
	})
})

describe('collectClasses', () => {
	it('collects every class on descendants, SVG elements, and nested templates, and matches PLAYGROUND_CLASSES to CLASS_NAMES', () => {
		const template = document.createElement('template')
		template.innerHTML =
			'<div class="btn btn-primary"><svg class="bi"><path class="mark"/></svg><template><span class="inner"><template><i class="deep"></i></template></span></template></div>'
		expect([...collectClasses(template.content)].toSorted()).toStrictEqual([
			'bi',
			'btn',
			'btn-primary',
			'deep',
			'inner',
			'mark',
		])
		expect([...PLAYGROUND_CLASSES].toSorted()).toStrictEqual(
			[...new Set(collectNames(CLASS_NAMES))].toSorted(),
		)
	})
})

describe('findStrayTag', () => {
	it.each([
		['valid table', '<table><tr><td>One</td></tr></table>', undefined],
		[
			'table with loose block',
			'<table><div>One</div></table>',
			'Line 1: div has no place in table, so the browser moves it.',
		],
		[
			'row inside div',
			'<div>\n<tr><td>One</td></tr></div>',
			'Line 2: tr has no place in div, so the browser drops it.',
		],
		[
			'top-level row',
			'<tr><td>One</td></tr>',
			'Line 1: tr has no place here, so the browser drops it.',
		],
		['list with paragraph', '<ul><li>One</li><p>Two</p></ul>', undefined],
		[
			'nested list items',
			'<ul><li>One<li>Two</li></li></ul>',
			'Line 1: li has no place in li, so the browser moves it.',
		],
		[
			'nested links',
			'<a href="#">One<a href="#">Two</a></a>',
			'Line 1: a has no place in a, so the browser moves it.',
		],
		[
			'nested buttons',
			'<button>One<button>Two</button></button>',
			'Line 1: button has no place in button, so the browser moves it.',
		],
		[
			'nested forms',
			'<form><form><input></form></form>',
			'Line 1: form has no place in form, so the browser drops it.',
		],
		[
			'customizable select',
			'<select><button><selectedcontent></selectedcontent></button><option>One</option></select>',
			undefined,
		],
		[
			'SVG with self-closing path',
			'<svg viewBox="0 0 1 1"><path d="M0 0"/></svg><p>One</p>',
			undefined,
		],
		[
			'nested template',
			'<template><template><tr><td>One</td></tr></template></template>',
			undefined,
		],
		[
			'dropped element inside template',
			'<template><div>\n<tr><td>One</td></tr></div></template>',
			'Line 2: tr has no place in div, so the browser drops it.',
		],
		[
			'commented fault before clean markup',
			'<!-- <tr><td>One</td></tr> -->\n<div class="row"><p>One</p></div>',
			undefined,
		],
		[
			'commented fault preserving later line number',
			'<!-- <div>\n<tr><td>One</td></tr>\n</div> -->\n<div>\n<tr><td>Two</td></tr>\n</div>',
			'Line 5: tr has no place in div, so the browser drops it.',
		],
		[
			'text with more than one fault',
			'<div>\n<tr><td>One</td></tr>\n<p>One<div>Two</div></p></div>',
			'Line 2: tr has no place in div, so the browser drops it.',
		],
	])('checks %s (%j) as %j', (_label, text, expected) => {
		expect(findStrayTag(text)).toBe(expected)
	})
})

describe('findStrayClass', () => {
	it.each([
		[
			'valid table',
			'<table class="table"><tr><td class="text-end">One</td></tr></table>',
			[],
			undefined,
		],
		[
			'table with stray class',
			'<table class="table"><tr><td class="cell-typo">One</td></tr></table>',
			[],
			'cell-typo is no class of Bootstrap or Veneer.',
		],
		[
			'list with valid classes',
			'<ul class="list-group"><li class="list-group-item">One</li><p class="mb-0">Two</p></ul>',
			[],
			undefined,
		],
		[
			'nested links, buttons, and forms with typo',
			'<form class="vstack"><a class="btn btn-primary" href="#">One</a><button class="btn-primry">Two</button></form>',
			[],
			'btn-primry is no class of Bootstrap or Veneer.',
		],
		[
			'customizable select',
			'<select class="form-select"><button class="btn"><selectedcontent class="d-inline"></selectedcontent></button><option>One</option></select>',
			[],
			undefined,
		],
		[
			'SVG with stray class',
			'<svg class="bi" viewBox="0 0 1 1"><path class="path-typo" d="M0 0"/></svg>',
			['bi'],
			'path-typo is no class of Bootstrap or Veneer.',
		],
		[
			'SVG with known authored class',
			'<svg class="bi" viewBox="0 0 1 1"><path d="M0 0"/></svg>',
			['bi'],
			undefined,
		],
		[
			'nested template with stray class',
			'<template><template><div class="tpl-typo">One</div></template></template>',
			[],
			'tpl-typo is no class of Bootstrap or Veneer.',
		],
		[
			'commented stray class',
			'<!-- <div class="comment-typo"></div> --><div class="btn btn-primary">One</div>',
			[],
			undefined,
		],
		[
			'text with more than one fault',
			'<p class="first-typo second-typo"><span class="third-typo">One</span></p>',
			[],
			'first-typo is no class of Bootstrap or Veneer.',
		],
	])('checks %s (%j) as %j', (_label, markup, known, expected) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		expect(findStrayClass(template.content, new Set(known))).toBe(expected)
	})

	it('names the authored classes outside CLASS_NAMES when every authored example runs with an empty known', () => {
		const found = Object.entries(FRAGMENTS).flatMap(([, markup]) => {
			const template = document.createElement('template')
			template.innerHTML = markup
			return [
				...template.content.querySelectorAll(
					'figure[aria-labelledby] > :first-child:not(figcaption)',
				),
			]
				.filter((authored) => authored.querySelector('tbody:empty') === null)
				.flatMap((authored) => {
					const whole =
						authored.classList.contains('card') ||
						authored.getAttributeNames().some((attribute) => attribute !== 'class')
					const source = readSource(authored, whole)
					const parsed = document.createElement('template')
					parsed.innerHTML = expandSource(source.text, source.folds)
					const hit = findStrayClass(parsed.content, new Set())
					return hit === undefined ? [] : [hit.slice(0, hit.indexOf(' '))]
				})
		})
		expect([...new Set(found)].toSorted()).toStrictEqual([
			'bi-arrow-left-right',
			'bi-arrow-right',
			'bi-arrow-up',
			'bi-arrows-fullscreen',
			'bi-arrows-move',
			'bi-bell',
			'bi-box-arrow-in-right',
			'bi-box-seam',
			'bi-check-circle-fill',
			'bi-check-lg',
			'bi-chevron-down',
			'bi-chevron-left',
			'bi-chevron-right',
			'bi-copy',
			'bi-download',
			'bi-envelope',
			'bi-exclamation-octagon-fill',
			'bi-exclamation-triangle-fill',
			'bi-file-earmark-image',
			'bi-file-earmark-plus',
			'bi-file-earmark-text',
			'bi-funnel',
			'bi-gear',
			'bi-grip-vertical',
			'bi-house',
			'bi-inbox',
			'bi-info-circle',
			'bi-info-circle-fill',
			'bi-lightbulb',
			'bi-lock',
			'bi-patch-check-fill',
			'bi-pencil',
			'bi-person-circle',
			'bi-plus-lg',
			'bi-printer',
			'bi-search',
			'bi-share',
			'bi-star-fill',
			'bi-three-dots',
			'bi-trash',
			'bi-x-lg',
			'bi-zoom-out',
			'hide',
			'language-ts',
			'modal-open',
			'slide',
		])
	})
})

describe('findStrayId', () => {
	it('names an icon that repeats inside the example and not one that the sheet of the section holds too', () => {
		const page = render(
			'<svg><symbol id="icon-lock"></symbol></svg><p id="port"></p><div><svg><symbol id="icon-lock"></symbol></svg></div>',
		)
		const example = requireValue(page.querySelector('div'))
		expect(findStrayId(example)).toBeUndefined()
		requireValue(example.querySelector('svg')).insertAdjacentHTML(
			'beforeend',
			'<symbol id="icon-lock"></symbol>',
		)
		expect(findStrayId(example)).toBe('Two elements have the id icon-lock.')
		example.innerHTML = '<p id="port"></p>'
		expect(findStrayId(example)).toBe('Two elements have the id port.')
	})
})

describe('findStrayStyle', () => {
	it.each([
		[
			'table with refused color',
			'<table style="border-collapse: collapse"><tr><td style="color: redd">One</td></tr></table>',
			'The browser refuses the style color: redd.',
		],
		[
			'list with valid styles',
			'<ul style="list-style: none"><li style="margin: 0; padding: 0;">One</li></ul>',
			undefined,
		],
		[
			'nested links, buttons, and forms with important and typo',
			'<form style="display: block"><a style="color: red !important" href="#">One</a><button style="colr: red">Two</button></form>',
			'The browser refuses the style colr: red.',
		],
		[
			'customizable select with custom property',
			'<select style="--accent: not-a-color; display: inline-block"><button><selectedcontent></selectedcontent></button><option>One</option></select>',
			undefined,
		],
		[
			'SVG with refused stroke',
			'<svg style="fill: currentColor" viewBox="0 0 1 1"><path style="stroke: badcolor" d="M0 0"/></svg>',
			'The browser refuses the style stroke: badcolor.',
		],
		[
			'nested template with refused width',
			'<template><template><div style="width: 10pxx">One</div></template></template>',
			'The browser refuses the style width: 10pxx.',
		],
		[
			'HTML and CSS comments hiding refused styles',
			'<!-- <div style="color: redd"></div> --><div style="/* color: redd; */ color: red">One</div>',
			undefined,
		],
		[
			'semicolons inside quotes and parentheses',
			'<div style="content: \'a; b\'; background-image: url(&quot;data:image/svg+xml;utf8,<svg></svg>&quot;); border-image: url(data:image/svg+xml;utf8,x)">One</div>',
			undefined,
		],
		[
			'declaration without a colon',
			'<div style="bold">One</div>',
			'The browser refuses the style bold.',
		],
		[
			'text with more than one fault',
			'<div style="color: redd; width: 10pxx"><span style="display: bogus">One</span></div>',
			'The browser refuses the style color: redd.',
		],
	])('checks %s (%j) as %j', (_label, markup, expected) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		expect(findStrayStyle(template.content)).toBe(expected)
	})
})

describe('describeScriptSyntax', () => {
	it('formats a browser syntax error event without its lead and with its line', () => {
		expect(
			describeScriptSyntax(
				new ErrorEvent('error', {
					lineno: 3,
					message: "Uncaught SyntaxError: Identifier 'a' has already been declared",
				}),
			),
		).toBe("Line 3 of the JavaScript: Identifier 'a' has already been declared.")
		expect(
			describeScriptSyntax(
				new ErrorEvent('error', {
					lineno: 1,
					error: new SyntaxError('Unexpected end of input'),
					message: 'Uncaught SyntaxError: Unexpected end of input',
				}),
			),
		).toBe('Line 1 of the JavaScript: Unexpected end of input.')
		expect(
			describeScriptSyntax(
				new ErrorEvent('error', {
					lineno: 0,
					message: 'Uncaught SyntaxError: Bad token.',
				}),
			),
		).toBe('The JavaScript has a syntax error: Bad token.')
	})
})

describe('describeScriptError', () => {
	it('formats thrown errors and non-error values into one status sentence', () => {
		expect(describeScriptError(new ReferenceError('port is not defined'))).toBe(
			'The JavaScript stopped: port is not defined.',
		)
		expect(describeScriptError(new Error('Already closed.'))).toBe(
			'The JavaScript stopped: Already closed.',
		)
		expect(describeScriptError('Timed out')).toBe('The JavaScript stopped: Timed out.')
		expect(describeScriptError('')).toBe('The JavaScript stopped: Unknown error.')
	})
})

describe('inspectScript', () => {
	it('accepts complete modules, reports syntax errors with exact line numbers, and revokes every blob URL', async () => {
		const watch = observeScriptBlobs(document.head)
		try {
			expect(
				await inspectScript(
					document,
					"import { createVeneer } from '@orkestrel/veneer/browser'\nconst port = 1",
				),
			).toBeUndefined()
			const duplicate = await inspectScript(document, 'const a = 1\n\nconst a = 2')
			expect(duplicate).toBe("Line 3 of the JavaScript: Identifier 'a' has already been declared.")
			const incomplete = await inspectScript(document, 'const port = (')
			expect(incomplete).toMatch(/^Line 1 of the JavaScript: /u)
			expect(watch.urls).toHaveLength(3)
			expect(await Promise.all(watch.urls.map((url) => isBlobRevoked(url)))).toStrictEqual([
				true,
				true,
				true,
			])
		} finally {
			watch.destroy()
		}
	})

	it('aborts an in-flight check, removes its script element, and revokes its blob URL', async () => {
		const watch = observeScriptBlobs(document.head)
		const controller = new AbortController()
		try {
			const pending = inspectScript(document, 'const port = 1', controller.signal)
			controller.abort()
			expect(await pending).toBeUndefined()
			expect(watch.urls).toHaveLength(1)
			expect(await isBlobRevoked(requireValue(watch.urls[0]))).toBe(true)
			expect(document.head.querySelector(`script[src="${watch.urls[0]}"]`)).toBeNull()
		} finally {
			watch.destroy()
		}
	})
})

describe('extractScriptImports', () => {
	it('strips top-level imports, preserves strings and comments, and resolves aliases and namespaces', () => {
		const source = [
			"// import { ghost } from '@orkestrel/veneer'",
			"import { CLASS_NAMES as classes } from '@orkestrel/veneer'",
			"import * as contract from '@orkestrel/contract'",
			'const note = "import { fake } from \'@orkestrel/veneer\'"',
			'const ready = classes.bootstrap.components.btn.base',
		].join('\n')
		const result = extractScriptImports(source, PLAYGROUND_MODULES)
		expect('fault' in result).toBe(false)
		expect('names' in result ? result.names : []).toStrictEqual(['classes', 'contract'])
		expect('values' in result ? result.values : []).toStrictEqual([
			CLASS_NAMES,
			PLAYGROUND_MODULES['@orkestrel/contract'],
		])
		expect('body' in result ? result.body : '').toContain(
			"// import { ghost } from '@orkestrel/veneer'",
		)
		expect('body' in result ? result.body : '').toContain(
			'const note = "import { fake } from \'@orkestrel/veneer\'"',
		)
		expect('body' in result ? result.body : '').not.toContain('CLASS_NAMES as classes')
	})

	it('names a missing export or unavailable module', () => {
		const modules = PLAYGROUND_MODULES
		expect(
			extractScriptImports("import { createVener } from '@orkestrel/veneer'", modules),
		).toStrictEqual({ fault: 'The module @orkestrel/veneer has no createVener.' })
		expect(extractScriptImports("import veneer from '@orkestrel/veneer'", modules)).toStrictEqual({
			fault: 'The module @orkestrel/veneer has no default.',
		})
		expect(extractScriptImports("import { sample } from 'absent-package'", modules)).toStrictEqual({
			fault: 'The playground has no module absent-package.',
		})
	})
})

describe('buildStageDocument', () => {
	it('scopes body, queries, and listeners to the stage while forwarding document creation', () => {
		const outside = render('<p id="stage-outside" class="probe">Outside</p>')
		const stage = render('<p id="stage-inside" class="probe" name="berth">Inside</p>')
		const seen = createRecorder<readonly [string]>()
		try {
			const view = buildStageDocument(stage)
			expect(view.body).toBe(stage)
			expect(view.getElementById('stage-inside')?.textContent).toBe('Inside')
			expect(view.getElementById('stage-outside')).toBeNull()
			expect(view.getElementById('')).toBeNull()
			expect(view.querySelectorAll('.probe')).toHaveLength(1)
			expect(view.getElementsByName('berth')).toHaveLength(1)
			expect(view.createElement('span').localName).toBe('span')
			view.addEventListener('click', () => seen.handler('stage'))
			outside.dispatchEvent(new MouseEvent('click', { bubbles: true }))
			expect(seen.count).toBe(0)
			stage.dispatchEvent(new MouseEvent('click', { bubbles: true }))
			expect(seen.count).toBe(1)
		} finally {
			stage.remove()
			outside.remove()
		}
	})
})

describe('executeScript', () => {
	it('runs complete scripts on the stage, tracks created scopes, and reports missing imports or throws', async () => {
		const modules = PLAYGROUND_MODULES
		const stage = render(
			'<button type="button" data-bs-toggle="collapse" data-bs-target="#exec-panel">Open</button><div id="exec-panel" class="collapse">North</div>',
		)
		const scopes: VeneerInterface[] = []
		try {
			const clean = executeScript(
				stage,
				[
					"import { createBootstrapCollapsePlugin, createVeneer } from '@orkestrel/veneer/browser'",
					'createVeneer(document, { plugins: [createBootstrapCollapsePlugin()] })',
					"document.body.dataset.ran = 'yes'",
				].join('\n'),
				modules,
				scopes,
			)
			expect(clean).toBeUndefined()
			expect(stage.dataset.ran).toBe('yes')
			expect(scopes).toHaveLength(1)
			expect(scopes[0]?.root).toBe(stage)
			expect(
				executeScript(stage, "import { createVener } from '@orkestrel/veneer'", modules, scopes),
			).toBe('The module @orkestrel/veneer has no createVener.')
			expect(executeScript(stage, "throw new Error('Berth occupied')", modules, scopes)).toBe(
				'The JavaScript stopped: Berth occupied.',
			)
		} finally {
			for (const scope of scopes) scope.destroy()
			stage.remove()
		}
	})
})

describe('markup policy', () => {
	it('writes record and price row markup through VeneerMarkupPolicy under require-trusted-types-for script', async () => {
		const root = render(
			`<iframe title="Trusted" srcdoc="<meta http-equiv='Content-Security-Policy' content=&quot;require-trusted-types-for 'script'; trusted-types ${TRUSTED_MARKUP_POLICY}&quot;><main><table><tbody><tr data-record></tr><tr data-price></tr></tbody></table></main>"></iframe>`,
		)
		const frame = requireValue(root.querySelector('iframe'))
		try {
			await waitForCondition('the strict page loads', () =>
				Boolean(frame.contentDocument?.querySelector('tr[data-price]')),
			)
			const strictDoc = requireValue(frame.contentDocument)
			const probe = strictDoc.createElement('div')
			const refused = captureError(() => {
				probe.innerHTML = '<span>raw</span>'
			})
			expect(String(refused)).toContain('TrustedHTML')
			const recordRow = requireValue(
				strictDoc.querySelector<HTMLTableRowElement>('tr[data-record]'),
			)
			const priceRow = requireValue(strictDoc.querySelector<HTMLTableRowElement>('tr[data-price]'))
			renderRecordRow(recordRow, requireValue(RECORD_ROWS[0]))
			renderPriceRow(priceRow, requireValue(PRICE_ROWS[0]))
			expect(recordRow.cells.length).toBeGreaterThan(0)
			expect(recordRow.querySelector('[data-record-cell="title"]')?.textContent).toBe(
				requireValue(RECORD_ROWS[0]).title,
			)
			expect(priceRow.cells.length).toBeGreaterThan(0)
			expect(priceRow.querySelector('[data-price-sku]')?.textContent).toBe(
				requireValue(PRICE_ROWS[0]).sku,
			)
		} finally {
			root.remove()
		}
	})

	it('passes every innerHTML and insertAdjacentHTML write in the owned app browser files through VeneerMarkupPolicy', () => {
		const files = Object.entries(
			import.meta.glob<string>(
				[
					'../../../app/browser/Board.ts',
					'../../../app/browser/Documents.ts',
					'../../../app/browser/Files.ts',
					'../../../app/browser/Prices.ts',
					'../../../app/browser/Records.ts',
					'../../../app/browser/Settings.ts',
					'../../../app/browser/Playground.ts',
					'../../../app/browser/factories.ts',
					'../../../app/browser/helpers.ts',
					'../../../app/browser/sections/Questionnaire.ts',
				],
				{ query: '?raw', import: 'default', eager: true },
			),
		)
		expect(files).toHaveLength(10)
		const writePattern = /\.(?:innerHTML\s*=|insertAdjacentHTML\s*\()[\s\S]{0,200}/gu
		const trustedPattern = /new VeneerMarkupPolicy\([^)]*\)\.trust\(/u
		const matches = files.flatMap(([file, source]) =>
			Array.from(
				source.replaceAll(/\/\*[\s\S]*?\*\/|\/\/.*$/gmu, '').matchAll(writePattern),
				([snippet]) => ({
					file,
					trusted: trustedPattern.test(snippet),
				}),
			),
		)
		expect(matches).toHaveLength(16)
		expect(matches.filter(({ trusted }) => !trusted)).toStrictEqual([])
		// Control: an untrusted write fails the same pattern.
		const planted = Array.from('host.innerHTML = rawMarkup'.matchAll(writePattern), ([snippet]) =>
			trustedPattern.test(snippet),
		)
		expect(planted).toStrictEqual([false])
	})
})
