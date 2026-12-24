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
import { readMatrix } from '@orkestrel/test/server'
import { describe, expect, it } from 'vitest'
import { MATRIX_ROOT, MATRIX_SCOPES } from './setupServer.js'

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
			[/\bcopy\b/iu, ['target']],
			[/\bvetoed\b/iu, ['verdict']],
			[/\bcomposition\b/iu, ['fault']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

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
