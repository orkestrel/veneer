import {
	appendMatrixConflict,
	buildMatrixSubjects,
	dropMatrixRow,
	filterMatrixRows,
	replaceMatrixWhy,
	scanMatrix,
	scanMatrixIdle,
	scanMatrixSilent,
	scanMatrixSpoken,
	scanMatrixTransitions,
	scanMatrixUnlisted,
} from '@orkestrel/test'
import type { TLACase } from '@orkestrel/test'
import * as tla from 'tla'
import { renderTLAFindings } from '@orkestrel/test'
import {
	listTLASpecs,
	readMatrix,
	readTLASpec,
	scanTLA,
	scanTLACitations,
} from '@orkestrel/test/server'
import { describe, expect, it } from 'vitest'
import {
	MATRIX_ROOT,
	MATRIX_SCOPES,
	TLA_CASES,
	TLA_DIRECTORY,
	WORKSPACE_ROOT,
} from './setupServer.js'

describe('TLA-ts concurrency models', () => {
	it('lists every tracked TLA-ts specification 1:1 with TLA_CASES', () => {
		const names = TLA_CASES.map((entry: TLACase) => entry.name)
		expect(listTLASpecs(TLA_DIRECTORY)).toStrictEqual(
			names.toSorted((left, right) => left.localeCompare(right, 'en')),
		)
	})

	it.for(TLA_CASES)(
		'verifies $name TLA-ts model and negative controls',
		{ timeout: 60_000 },
		async (entry) => {
			const source = readTLASpec(TLA_DIRECTORY, entry.name)
			expect(renderTLAFindings(scanTLACitations(WORKSPACE_ROOT, entry, source))).toBe('')
			const result = await scanTLA(tla, entry, source)
			expect(renderTLAFindings(result.findings)).toBe('')
			expect(result.distinct).toBeGreaterThan(0)
		},
	)
})

describe('decision matrices under tests/fixtures/matrices', () => {
	it.for(MATRIX_SCOPES)(
		'parses %s with zero structural or inter-row conflict findings',
		(scope) => {
			const matrix = readMatrix(MATRIX_ROOT, scope)
			expect(matrix.rows.length).toBeGreaterThan(0)
			expect(scanMatrix(matrix)).toStrictEqual([])
		},
	)

	it('proves listbox.md transitions, key guards, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'listbox')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const guards = filterMatrixRows(matrix, (row) => row.section === 'Key guards')
		const states = ['closed', 'armed', 'open', 'active', 'destroyed']
		const events = [
			...['expand', 'collapse', 'activate', 'clear', 'next', 'previous', 'match', 'miss'],
			...['down', 'up', 'lower', 'raise', 'home', 'end', 'enter', 'tab', 'escape'],
			...['press', 'leave', 'withhold', 'disable', 'replace', 'destroy'],
		]
		const axes = { popup: [true, false], automatic: [true, false] }
		const chart = {
			states,
			events,
			initial: ['closed'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])

		const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Tab', 'Escape']
		const held = ['nothing', 'shift', 'alt', 'control', 'meta', 'composing']
		const presses = buildMatrixSubjects({
			from: ['closed', 'armed', 'open', 'active'],
			key: keys,
			held,
			popup: [true, false],
		})
		expect(scanMatrixUnlisted(guards, 'key', keys)).toStrictEqual([])
		expect(scanMatrixUnlisted(guards, 'held', held)).toStrictEqual([])
		for (const key of ['default', 'commit'])
			expect(scanMatrixSilent(guards, presses, key)).toStrictEqual([])
		expect(scanMatrixIdle(guards, presses)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bclosed list\b/iu, ['from']],
			[/\bshown (?:list|one|popup)\b/iu, ['from']],
			[/\bautomatic\b/iu, ['automatic']],
			[/\bin-flow\b/iu, ['popup']],
			[/\bAlt\b/u, ['held', 'event']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'listbox-40'), chart).map(
				({ detail }) => detail,
			),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(
			scanMatrix(appendMatrixConflict(lifecycle, 'listbox-5', 'to', 'open')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixSilent(dropMatrixRow(guards, 'listbox-53'), presses, 'commit').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrixUnlisted(guards, 'key', [...keys, 'PageDown']).map(({ id }) => id),
		).toStrictEqual(['PageDown'])
		expect(
			scanMatrixIdle(
				guards,
				presses.filter(({ held: modifier }) => modifier !== 'alt'),
			).map(({ id }) => id),
		).toContain('listbox-46')
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'listbox-41', 'An in-flow list is torn down too.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['listbox-41'])
	})

	it('proves autocomplete.md doors, remote responses, reentrant calls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'autocomplete')
		const opening = filterMatrixRows(matrix, (row) => row.section === 'Opening')
		const responses = filterMatrixRows(matrix, (row) => row.section === 'Remote responses')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Reentrant calls')
		const doors = ['type', 'show', 'down', 'up', 'lower']
		const text = ['blank', 'match', 'miss']
		const interim = ['nothing', 'hide', 'leave', 'escape']
		const during = ['idle', 'select', 'input', 'change', 'settled']
		const openings = buildMatrixSubjects({ door: doors, text })
		const arrivals = buildMatrixSubjects({
			interim,
			loading: [true, false],
			results: [true, false],
		})
		const nested = buildMatrixSubjects({ during, call: ['select', 'show', 'hide'] })
		expect(scanMatrixUnlisted(opening, 'door', doors)).toStrictEqual([])
		expect(scanMatrixUnlisted(opening, 'text', text)).toStrictEqual([])
		expect(scanMatrixUnlisted(responses, 'interim', interim)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'during', during)).toStrictEqual([])
		for (const key of ['popup', 'active'])
			expect(scanMatrixSilent(opening, openings, key)).toStrictEqual([])
		for (const key of ['late', 'request'])
			expect(scanMatrixSilent(responses, arrivals, key)).toStrictEqual([])
		expect(scanMatrixSilent(calls, nested, 'answer')).toStrictEqual([])
		expect(scanMatrixIdle(opening, openings)).toStrictEqual([])
		expect(scanMatrixIdle(responses, arrivals)).toStrictEqual([])
		expect(scanMatrixIdle(calls, nested)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bblank text\b/iu, ['text']],
			[/\bloading row\b/iu, ['loading']],
			[/\bresults\b/iu, ['results']],
			[/\bcommit\b/iu, ['during']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixSilent(dropMatrixRow(opening, 'autocomplete-2'), openings, 'popup').length,
		).toBe(1)
		expect(
			scanMatrix(appendMatrixConflict(responses, 'autocomplete-9', 'late', 'open')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(calls, 'during', [...during, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				responses,
				arrivals.filter(({ interim: step }) => step !== 'escape'),
			).map(({ id }) => id),
		).toStrictEqual(['autocomplete-10', 'autocomplete-11', 'autocomplete-12'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'autocomplete-5', 'ArrowDown waits for the loading row.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['autocomplete-5'])
	})

	it('proves combobox.md settlement, doors, reentrant calls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'combobox')
		const settlement = filterMatrixRows(matrix, (row) => row.section === 'Settlement')
		const opening = filterMatrixRows(matrix, (row) => row.section === 'Opening')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Reentrant calls')
		const text = ['kept', 'blank', 'label', 'ambiguous', 'disabled', 'unmatched']
		const empty = ['offered', 'disabled', 'absent']
		const doors = ['press', 'show', 'down', 'up', 'lower', 'type']
		const during = ['idle', 'select', 'input', 'change', 'settled']
		const call = ['select', 'clear', 'refresh', 'show', 'hide']
		const settlements = buildMatrixSubjects({
			text,
			empty,
			prior: [true, false],
			vetoed: [true, false],
			by: ['leave', 'enter'],
		})
		const openings = buildMatrixSubjects({
			door: doors,
			text: ['kept', 'typed', 'blank'],
			chosen: [true, false],
		}).filter(({ door, text: field, chosen }) =>
			field === 'kept' ? door !== 'type' : field === 'typed' || chosen === true,
		)
		const nested = buildMatrixSubjects({ during, call })
		expect(scanMatrixUnlisted(settlement, 'text', text)).toStrictEqual([])
		expect(scanMatrixUnlisted(settlement, 'empty', empty)).toStrictEqual([])
		expect(scanMatrixUnlisted(opening, 'door', doors)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'during', during)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'call', call)).toStrictEqual([])
		for (const key of ['value', 'field', 'validity'])
			expect(scanMatrixSilent(settlement, settlements, key)).toStrictEqual([])
		for (const key of ['listed', 'active'])
			expect(scanMatrixSilent(opening, openings, key)).toStrictEqual([])
		expect(scanMatrixSilent(calls, nested, 'answer')).toStrictEqual([])
		expect(scanMatrixIdle(settlement, settlements)).toStrictEqual([])
		expect(scanMatrixIdle(opening, openings)).toStrictEqual([])
		expect(scanMatrixIdle(calls, nested)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bvetoed\b/iu, ['vetoed']],
			[/\bempty option\b/iu, ['empty']],
			[/\bblank text\b/iu, ['text']],
			[/\bArrow(?:Down|Up)\b/u, ['door']],
			[/\bcommit in progress\b/iu, ['during']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixSilent(dropMatrixRow(settlement, 'combobox-1'), settlements, 'validity').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrix(appendMatrixConflict(settlement, 'combobox-6', 'validity', 'valid')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(settlement, 'text', [...text, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				settlement,
				settlements.filter(({ empty: option }) => option !== 'offered'),
			).map(({ id }) => id),
		).toStrictEqual(['combobox-2', 'combobox-3'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'combobox-7', 'A vetoed commit keeps the typed text.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['combobox-7'])
	})

	it('proves palette.md shortcut guards, activation, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'palette')
		const shortcut = filterMatrixRows(matrix, (row) => row.section === 'Shortcut')
		const activation = filterMatrixRows(matrix, (row) => row.section === 'Activation')
		const held = ['control', 'meta', 'nothing', 'alt', 'shift']
		const faults = ['nothing', 'repeat', 'composing', 'prevented']
		const targets = ['source', 'copy', 'stale', 'disabled', 'foreign']
		const verdicts = ['allowed', 'vetoed', 'blocked']
		const doors = ['select', 'press', 'script']
		const presses = buildMatrixSubjects({
			held,
			key: ['text', 'code', 'other'],
			fault: faults,
			other: [true, false],
			phase: ['hidden', 'shown'],
		})
		const choices = [
			...buildMatrixSubjects({
				phase: ['shown'],
				target: targets,
				verdict: verdicts,
				by: doors,
			}).filter((subject) => subject.target !== 'foreign' || subject.by === 'select'),
			...buildMatrixSubjects({
				phase: ['hiding', 'showing'],
				target: ['source'],
				verdict: ['allowed'],
				by: doors,
			}),
			{ phase: 'hidden', target: 'source', verdict: 'allowed', by: 'select' },
		]
		expect(scanMatrixUnlisted(shortcut, 'held', held)).toStrictEqual([])
		expect(scanMatrixUnlisted(shortcut, 'fault', faults)).toStrictEqual([])
		expect(scanMatrixUnlisted(activation, 'target', targets)).toStrictEqual([])
		expect(scanMatrixUnlisted(activation, 'verdict', verdicts)).toStrictEqual([])
		expect(scanMatrixUnlisted(activation, 'by', doors)).toStrictEqual([])
		expect(
			scanMatrixUnlisted(activation, 'phase', ['shown', 'hiding', 'showing', 'hidden']),
		).toStrictEqual([])
		for (const key of ['act', 'default'])
			expect(scanMatrixSilent(shortcut, presses, key)).toStrictEqual([])
		for (const key of ['runs', 'shown'])
			expect(scanMatrixSilent(activation, choices, key)).toStrictEqual([])
		expect(scanMatrixIdle(shortcut, presses)).toStrictEqual([])
		expect(scanMatrixIdle(activation, choices)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bdialog or drawer\b/iu, ['other']],
			[/\b(?:hidden|shown) palette\b/iu, ['phase']],
			[/\bcopy\b/iu, ['target', 'source']],
			[/\bvetoed\b/iu, ['verdict']],
			[/\bcomposition\b/iu, ['fault']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])
		const copies = filterMatrixRows(matrix, (row) => row.section === 'Recent copies')
		const writes = buildMatrixSubjects({
			source: ['kept', 'hidden', 'disabled'],
			moment: ['closed', 'shown'],
		})
		expect(scanMatrixUnlisted(copies, 'source', ['kept', 'hidden', 'disabled'])).toStrictEqual([])
		expect(scanMatrixUnlisted(copies, 'moment', ['closed', 'shown'])).toStrictEqual([])
		expect(scanMatrixSilent(copies, writes, 'copy')).toStrictEqual([])
		expect(scanMatrixIdle(copies, writes)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(copies, 'palette-16'), writes, 'copy')).toHaveLength(2)

		expect(scanMatrixSilent(dropMatrixRow(activation, 'palette-12'), choices, 'runs')).toHaveLength(
			doors.length,
		)
		expect(
			scanMatrix(appendMatrixConflict(shortcut, 'palette-3', 'act', 'closes')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(activation, 'target', [...targets, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				activation,
				choices.filter(({ phase }) => phase !== 'showing'),
			).map(({ id }) => id),
		).toStrictEqual(['palette-13'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'palette-14', 'A vetoed choice runs nothing.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['palette-14'])
	})

	it('proves drag.md transitions, grabs, drops, interference, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'drag')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const grabs = filterMatrixRows(matrix, (row) => row.section === 'Grab admission')
		const drops = filterMatrixRows(matrix, (row) => row.section === 'Drops')
		const interference = filterMatrixRows(matrix, (row) => row.section === 'Interference')
		const states = ['idle', 'armed', 'native', 'touch', 'destroyed']
		const events = [
			...['dragstart', 'press', 'slide', 'lift', 'drop', 'dragend'],
			...['abort', 'escape', 'key', 'command', 'end', 'destroy'],
		]
		const chart = { states, events, initial: ['idle'], terminal: ['destroyed'] }
		const cells = buildMatrixSubjects({ from: states, event: events })
		const common = ['nothing', 'disabled', 'vetoed', 'unresolved']
		const guards = ['bare', 'shift', 'control', 'meta', 'composing', 'prevented']
		const asks = [
			...buildMatrixSubjects({ by: ['drag', 'touch'], fault: [...common, 'handle', 'button'] }),
			...buildMatrixSubjects({ by: ['key'], fault: [...common, 'button', ...guards] }),
			...buildMatrixSubjects({ by: ['command'], fault: common }),
		]
		const targets = ['own', 'group', 'foreign', 'page']
		const landings = buildMatrixSubjects({ target: targets, slot: ['same', 'other'] })
		const acts = ['nothing', 'veto', 'end', 'destroy', 'reorder']
		const steps = buildMatrixSubjects({ during: ['start', 'move'], act: acts })
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(
			scanMatrixUnlisted(grabs, 'fault', [...common, 'handle', 'button', ...guards]),
		).toStrictEqual([])
		expect(scanMatrixUnlisted(drops, 'target', targets)).toStrictEqual([])
		expect(scanMatrixUnlisted(interference, 'act', acts)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(grabs, asks, 'answer')).toStrictEqual([])
		expect(
			scanMatrixSilent(
				grabs,
				asks.filter(({ by }) => by === 'drag' || by === 'key'),
				'default',
			),
		).toStrictEqual([])
		expect(scanMatrixSilent(drops, landings, 'result')).toStrictEqual([])
		expect(scanMatrixSilent(interference, steps, 'ended')).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(grabs, asks)).toStrictEqual([])
		expect(scanMatrixIdle(drops, landings)).toStrictEqual([])
		expect(scanMatrixIdle(interference, steps)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bfinger\b/iu, ['from', 'event']],
			[/\bdisabled item\b/iu, ['fault']],
			[/\bin the \w+ event\b/iu, ['during']],
			[/\bgroup\b/iu, ['target']],
			[/\blistener prevented\b/iu, ['fault']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'drag-4'), chart).map(({ detail }) => detail),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(scanMatrixSilent(dropMatrixRow(grabs, 'drag-16'), asks, 'answer')).toHaveLength(4)
		expect(
			scanMatrix(appendMatrixConflict(grabs, 'drag-21', 'default', 'kept')).map(({ rule }) => rule),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(drops, 'target', [...targets, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				interference,
				steps.filter(({ act }) => act !== 'reorder'),
			).map(({ id }) => id),
		).toStrictEqual(['drag-30'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'drag-14', 'A step in the start event starts a gesture.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['drag-14'])
	})

	it('proves dropdown.md transitions, dismissal, focus, reentrant calls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'dropdown')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const dismissal = filterMatrixRows(matrix, (row) => row.section === 'Dismissal')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Focus after a close')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Calls inside events')
		const flags = [true, false]
		const states = ['closed', 'open', 'destroyed']
		const events = ['show', 'hide', 'toggle', 'click', 'tab', 'destroy']
		const axes = { disabled: flags, vetoed: flags }
		const chart = {
			states,
			events,
			initial: ['closed'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const releases = ['click', 'secondary', 'tab', 'enter']
		const targets = ['toggle', 'item', 'content', 'field', 'page']
		const dismissals = buildMatrixSubjects({
			inside: flags,
			outside: flags,
			release: releases,
			target: targets,
		})
		const closes = buildMatrixSubjects({
			returnFocus: flags,
			by: ['item', 'content', 'page', 'hide'],
			focus: ['menu', 'body', 'elsewhere'],
		})
		const during = ['show', 'open', 'hide', 'close']
		const nested = buildMatrixSubjects({ during, call: ['show', 'hide', 'toggle', 'destroy'] })
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(dismissal, 'release', releases)).toStrictEqual([])
		expect(scanMatrixUnlisted(dismissal, 'target', targets)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'during', during)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(dismissal, dismissals, 'menu')).toStrictEqual([])
		expect(scanMatrixSilent(focus, closes, 'lands')).toStrictEqual([])
		for (const key of ['leaves', 'completes'])
			expect(scanMatrixSilent(calls, nested, key)).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(dismissal, dismissals)).toStrictEqual([])
		expect(scanMatrixIdle(focus, closes)).toStrictEqual([])
		expect(scanMatrixIdle(calls, nested)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bdisabled toggle\b/iu, ['disabled']],
			[/\bvetoed\b/iu, ['vetoed']],
			[/\binside option\b/iu, ['inside']],
			[/\boutside option\b/iu, ['outside']],
			[/\breturnFocus option\b/u, ['returnFocus']],
			[/\bin the \w+ event\b/iu, ['during']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'dropdown-7'), chart).map(
				({ detail }) => detail,
			),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(
			scanMatrixSilent(dropMatrixRow(dismissal, 'dropdown-13'), dismissals, 'menu').length,
		).toBe(8)
		expect(
			scanMatrix(appendMatrixConflict(lifecycle, 'dropdown-7', 'to', 'open')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(dismissal, 'release', [...releases, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				focus,
				closes.filter(({ focus: seat }) => seat !== 'elsewhere'),
			).map(({ id }) => id),
		).toStrictEqual(['dropdown-23'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'dropdown-4', 'A disabled toggle closes nothing.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['dropdown-4'])
	})

	it('proves splitter.md transitions, gesture endings, requests, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'splitter')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const finishes = filterMatrixRows(matrix, (row) => row.section === 'Gesture endings')
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Requests')
		const travel = filterMatrixRows(matrix, (row) => row.section === 'Gesture travel')
		const states = ['expanded', 'collapsed', 'grabbed', 'destroyed']
		const events = [
			...['resize', 'collapse', 'expand', 'arrow', 'home', 'enter', 'press', 'drag'],
			...['release', 'escape', 'cancel', 'lost', 'blur', 'disable', 'destroy'],
		]
		const axes = { collapsible: [true, false], origin: ['expanded', 'collapsed'] }
		const chart = {
			states,
			events,
			initial: ['expanded'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const endings = [
			...['release', 'escape', 'cancel', 'lost', 'blur'],
			...['disable', 'disconnect', 'geometry', 'destroy'],
		]
		const gestures = buildMatrixSubjects({
			origin: axes.origin,
			moved: [true, false],
			ending: endings,
		})
		const paths = buildMatrixSubjects({
			origin: axes.origin,
			travel: ['larger', 'smaller', 'across'],
		})
		expect(scanMatrixSilent(travel, paths, 'pane')).toStrictEqual([])
		expect(scanMatrixIdle(travel, paths)).toStrictEqual([])
		const keys = ['arrow', 'home', 'enter']
		const faults = ['nothing', 'host', 'separator', 'hidden', 'vetoed', 'reentrant', 'same']
		const guards = ['shift', 'control', 'meta', 'alt', 'composing', 'prevented']
		const doors = ['resize', 'collapse', 'expand', ...keys, 'press']
		const presses = buildMatrixSubjects({ door: keys, fault: [...faults, ...guards] })
		const asks = [
			...buildMatrixSubjects({ door: ['resize', 'collapse', 'expand'], fault: faults }),
			...presses,
			...buildMatrixSubjects({
				door: ['press'],
				fault: ['nothing', 'host', 'separator', 'vetoed'],
			}),
		]
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(finishes, 'ending', endings)).toStrictEqual([])
		expect(scanMatrixUnlisted(requests, 'fault', [...faults, ...guards])).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		for (const key of ['size', 'restore', 'end'])
			expect(scanMatrixSilent(finishes, gestures, key)).toStrictEqual([])
		expect(scanMatrixSilent(requests, asks, 'answer')).toStrictEqual([])
		expect(
			scanMatrixSilent(
				requests,
				asks.filter(({ door }) => doors.indexOf(String(door)) > 2),
				'default',
			),
		).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(finishes, gestures)).toStrictEqual([])
		expect(scanMatrixIdle(requests, asks)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bcollapsible\b/iu, ['collapsible']],
			[/\bstarted on\b/iu, ['origin']],
			[/\bgesture in progress\b/iu, ['from']],
			[/\bafter a move\b/iu, ['moved']],
			[/\bcomposition\b/iu, ['fault']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'splitter-26'), chart).map(
				({ detail }) => detail,
			),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(scanMatrixSilent(dropMatrixRow(finishes, 'splitter-17'), gestures, 'end').length).toBe(4)
		expect(
			scanMatrix(appendMatrixConflict(requests, 'splitter-22', 'default', 'kept')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(finishes, 'ending', [...endings, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				requests,
				asks.filter(({ fault }) => fault !== 'prevented'),
			).map(({ id }) => id),
		).toStrictEqual(['splitter-21'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'splitter-14', 'A release after a move keeps the size.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['splitter-14'])
	})

	it('proves tip.md transitions, trigger holds, requests, Escape, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'tip')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const holds = filterMatrixRows(matrix, (row) => row.section === 'Trigger holds')
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Requests')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Escape')
		const flags = [true, false]
		const states = ['hidden', 'crossed', 'waiting', 'held', 'shown', 'leaving', 'destroyed']
		const events = ['enter', 'exit', 'elapse', 'show', 'hide', 'toggle', 'destroy']
		const chart = { states, events, initial: ['hidden'], terminal: ['destroyed'] }
		const cells = buildMatrixSubjects({ from: states, event: events })
		const exits = ['mouseout', 'focusout', 'click']
		const held = buildMatrixSubjects({ hover: flags, focus: flags, click: flags, exit: exits })
		const faults = ['nothing', 'empty', 'vetoed', 'detached', 'destroyed']
		const asks = buildMatrixSubjects({
			door: ['show', 'toggle'],
			displayed: flags,
			enabled: flags,
			fault: faults,
		})
		const guards = ['nothing', 'composing', 'prevented']
		const presses = buildMatrixSubjects({ persistent: flags, visible: flags, guard: guards })
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(holds, 'exit', exits)).toStrictEqual([])
		expect(scanMatrixUnlisted(requests, 'fault', faults)).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'guard', guards)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(holds, held, 'tip')).toStrictEqual([])
		expect(scanMatrixSilent(requests, asks, 'answer')).toStrictEqual([])
		for (const key of ['escape', 'default'])
			expect(scanMatrixSilent(keys, presses, key)).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(holds, held)).toStrictEqual([])
		expect(scanMatrixIdle(requests, asks)).toStrictEqual([])
		expect(scanMatrixIdle(keys, presses)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bpersistent\b/iu, ['persistent']],
			[/\bcomposition\b/iu, ['guard']],
			[/\bdisabled tip\b/iu, ['enabled']],
			[/\bnot displayed\b/iu, ['displayed']],
			[/\bno trigger active\b/iu, ['exit']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'tip-6'), chart).map(({ detail }) => detail),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(lifecycle, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(scanMatrixSilent(dropMatrixRow(requests, 'tip-32'), asks, 'answer')).toHaveLength(4)
		expect(
			scanMatrix(appendMatrixConflict(holds, 'tip-19', 'tip', 'hides')).map(({ rule }) => rule),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(requests, 'fault', [...faults, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				keys,
				presses.filter(({ guard }) => guard !== 'composing'),
			).map(({ id }) => id),
		).toStrictEqual(['tip-42', 'tip-43'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'tip-29', 'A disabled tip answers nothing.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['tip-29'])
	})

	it('proves toaster.md admission, timers, holds, focus, Escape, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'toaster')
		const admission = filterMatrixRows(matrix, (row) => row.section === 'Admission')
		const persistence = filterMatrixRows(matrix, (row) => row.section === 'Persistence')
		const holds = filterMatrixRows(matrix, (row) => row.section === 'Timer holds')
		const finishes = filterMatrixRows(matrix, (row) => row.section === 'Hold endings')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Focus hand-off')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Escape')
		const flags = [true, false]
		const verdicts = ['allowed', 'refused', 'blocked']
		const guards = ['nothing', 'composing', 'prevented', 'vetoed']
		const admissions = buildMatrixSubjects({
			by: ['push', 'adopt'],
			place: ['free', 'full'],
			modal: flags,
			verdict: verdicts,
		})
		const stays = buildMatrixSubjects({
			severity: ['status', 'alert'],
			interactive: flags,
			autohide: ['absent', 'on', 'off'],
		})
		const pauses = buildMatrixSubjects({ hover: flags, focus: flags, modal: flags })
		const endings = [
			...buildMatrixSubjects({ holder: ['pointer'], ended: ['moved', 'hidden', 'removed'] }),
			...buildMatrixSubjects({ holder: ['focus'], ended: ['moved', 'removed'] }),
		]
		const handoffs = buildMatrixSubjects({
			focused: flags,
			next: flags,
			previous: flags,
			origin: flags,
		})
		const presses = buildMatrixSubjects({ seat: ['shown', 'waiting', 'host'], guard: guards })
		expect(scanMatrixUnlisted(admission, 'verdict', verdicts)).toStrictEqual([])
		expect(scanMatrixUnlisted(persistence, 'autohide', ['absent', 'on', 'off'])).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'guard', guards)).toStrictEqual([])
		for (const key of ['toast', 'asked'])
			expect(scanMatrixSilent(admission, admissions, key)).toStrictEqual([])
		expect(scanMatrixSilent(persistence, stays, 'leaves')).toStrictEqual([])
		expect(scanMatrixSilent(holds, pauses, 'timers')).toStrictEqual([])
		expect(scanMatrixSilent(finishes, endings, 'resumes')).toStrictEqual([])
		expect(scanMatrixSilent(focus, handoffs, 'lands')).toStrictEqual([])
		for (const key of ['escape', 'default'])
			expect(scanMatrixSilent(keys, presses, key)).toStrictEqual([])
		expect(scanMatrixIdle(admission, admissions)).toStrictEqual([])
		expect(scanMatrixIdle(persistence, stays)).toStrictEqual([])
		expect(scanMatrixIdle(holds, pauses)).toStrictEqual([])
		expect(scanMatrixIdle(finishes, endings)).toStrictEqual([])
		expect(scanMatrixIdle(focus, handoffs)).toStrictEqual([])
		expect(scanMatrixIdle(keys, presses)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bopen modal\b/iu, ['modal']],
			[/\bautohide\b/iu, ['autohide']],
			[/\balert\b/iu, ['severity']],
			[/\bpointer\b/iu, ['hover', 'holder']],
			[/\bcomposition\b/iu, ['guard']],
			[/\bvetoed\b/iu, ['guard']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(scanMatrixSilent(dropMatrixRow(persistence, 'toaster-9'), stays, 'leaves').length).toBe(
			1,
		)
		expect(
			scanMatrix(appendMatrixConflict(admission, 'toaster-1', 'asked', 'yes')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(admission, 'verdict', [...verdicts, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				keys,
				presses.filter(({ guard }) => guard !== 'vetoed'),
			).map(({ id }) => id),
		).toStrictEqual(['toaster-23'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'toaster-17', 'An alert that holds no focus moves none.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['toaster-17'])
	})

	it('proves tagger.md admission, field keys, reentrant calls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'tagger')
		const admission = filterMatrixRows(matrix, (row) => row.section === 'Admission')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Field keys')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Reentrant calls')
		const tokens = ['blank', 'free', 'value', 'label', 'withheld', 'disabled']
		const guards = ['nothing', 'shift', 'control', 'meta', 'alt', 'composing', 'prevented']
		const during = ['idle', 'input', 'change', 'settled']
		const call = ['add', 'remove', 'refresh', 'show', 'hide']
		const flags = [true, false]
		const admissions = buildMatrixSubjects({
			available: flags,
			token: tokens,
			held: flags,
			strict: flags,
			full: flags,
		})
		const presses = buildMatrixSubjects({
			key: ['Enter', 'Backspace', 'ArrowLeft'],
			guard: guards,
			draft: flags,
			active: flags,
			tokens: flags,
		})
		const nested = buildMatrixSubjects({ during, call })
		expect(scanMatrixUnlisted(admission, 'token', tokens)).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'guard', guards)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'during', during)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'call', call)).toStrictEqual([])
		for (const key of ['outcome', 'popup', 'text'])
			expect(scanMatrixSilent(admission, admissions, key)).toStrictEqual([])
		for (const key of ['act', 'default'])
			expect(scanMatrixSilent(keys, presses, key)).toStrictEqual([])
		expect(scanMatrixSilent(calls, nested, 'answer')).toStrictEqual([])
		expect(scanMatrixIdle(admission, admissions)).toStrictEqual([])
		expect(scanMatrixIdle(keys, presses)).toStrictEqual([])
		expect(scanMatrixIdle(calls, nested)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bunavailable\b/iu, ['available']],
			[/\bstrict\b/iu, ['strict']],
			[/\bheld value\b/iu, ['held']],
			[/\bactive suggestion\b/iu, ['active']],
			[/\bcomposition\b/iu, ['guard']],
			[/\bcommit in progress\b/iu, ['during']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixSilent(dropMatrixRow(admission, 'tagger-4'), admissions, 'outcome').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrix(appendMatrixConflict(admission, 'tagger-3', 'outcome', 'maximum')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(keys, 'guard', [...guards, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				calls,
				nested.filter(({ during: phase }) => phase !== 'settled'),
			).map(({ id }) => id),
		).toStrictEqual(['tagger-21'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'tagger-16', 'ArrowLeft leaves the active suggestion.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['tagger-16'])
	})
})
