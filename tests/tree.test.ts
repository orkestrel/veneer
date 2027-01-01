import {
	appendMatrixConflict,
	buildMatrixSubjects,
	dropMatrixRow,
	filterMatrixRows,
	requireValue,
	replaceMatrixOutcome,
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
	listMatrices,
	listTLASpecs,
	readInventory,
	readMatrix,
	readTLASpec,
	scanTLA,
	scanTLACitations,
} from '@orkestrel/test/server'
import { existsSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseSync } from 'vite'
import { describe, expect, it } from 'vitest'
import {
	buildSkillNames,
	buildSkillAssertions,
	collectSkillCells,
	countSkillCells,
	readSkillCards,
	readSkillSpans,
	scanSkillArguments,
	SCOPE_ACTS,
	SCOPE_CALLS,
	SKILL_SPANS,
	CLAIM_MATRICES,
	readCaseRegistrations,
	readSkillFences,
	readSkillHeadings,
	readSkillStatements,
	readSkillTables,
} from './setup.js'
import {
	collectMethodParameters,
	computeClaimDigest,
	inferClaimScope,
	matchesClaimHome,
	readCaseTitles,
	readMatrixProofs,
	readEngineHelpers,
	readEngineMatrices,
	scanClaimEvidence,
	scanClaimGrounds,
	scanClaimProofs,
	scanClaimRows,
	scanClaimRoles,
	scanClaimStatements,
	collectPartHomes,
	collectUndrivenRows,
	collectUnprovenRows,
	findStaleExamples,
	inspectSkillAssertions,
	listDocumentedExamples,
	MATRIX_ROOT,
	MATRIX_SCOPES,
	PART_SCOPES,
	PROGRESSIVE_TOKENS,
	PROGRESSIVE_WORDS,
	readPartSubjects,
	readSkill,
	scanProgressiveNames,
	TLA_CASES,
	TLA_DIRECTORY,
	WORKSPACE_ROOT,
	BOOTSTRAP_MATRIX_ROOT,
	BOOTSTRAP_RESOLVE_SCRIPT,
	VENEER_MATRIX_PAIRS,
	VENEER_MATRIX_ROOT,
	buildChainedSubjects,
	collectBaseOutcomes,
	collectChainedTasks,
	executeResolveScript,
	indexRowFacts,
	readMatrixDefaults,
	readSelectionTasks,
	scanChainedTasks,
	scanRecipeReport,
	scanSelectionTasks,
} from './setupServer.js'

// Registered locally because tests/setupServer.ts is shared report-only for this unit.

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

describe('part reconciliation matrices', () => {
	it.for(PART_SCOPES)(
		'rules on every %s catalog part and names a home the tree holds for each held part, beside a planted part',
		{ timeout: 60_000 },
		(scope) => {
			const matrix = readMatrix(MATRIX_ROOT, scope)
			const subjects = readPartSubjects(scope)
			expect(subjects.length).toBeGreaterThan(0)
			expect(scanMatrix(matrix)).toStrictEqual([])
			expect(
				scanMatrixSilent(matrix, subjects, 'ruling', 'ruled').map(({ detail }) => detail),
			).toStrictEqual([])
			expect(scanMatrixIdle(matrix, subjects).map(({ id }) => id)).toStrictEqual([])
			const homes = new Set(collectPartHomes())
			const cells = matrix.rows.map(({ id, state, outcomes }) => ({
				id,
				state,
				ruling: outcomes.find(({ key }) => key === 'ruling')?.value,
				home: outcomes.find(({ key }) => key === 'home')?.value,
			}))
			expect(
				cells.filter(({ ruling }) => !['held', 'refused', 'foreign'].includes(String(ruling))),
			).toStrictEqual([])
			// A held row that holds names a home of the tree. The parser gives an owed row one outcome,
			// so an owed row names no home until its unit lands and the row holds.
			expect(
				cells.filter(
					({ state, ruling, home }) =>
						ruling === 'held' && (state === 'owed' ? home !== undefined : !homes.has(String(home))),
				),
			).toStrictEqual([])
			expect(
				cells.filter(
					({ state, ruling, home }) =>
						ruling !== 'held' && (home !== undefined || state === 'owed'),
				),
			).toStrictEqual([])
			const planted = {
				family: 'planted',
				source: 'planted',
				kind: 'planted',
				floor: 'at',
				domain: 'css',
				group: 'planted',
				used: 'no',
				part: 'planted-part',
			}
			expect(scanMatrixSilent(matrix, [planted], 'ruling', 'ruled')).toHaveLength(1)
			expect(homes.has('planted-home')).toBe(false)
		},
	)
})

describe('built showcase pages', () => {
	it.each(['browser', 'vue'])('holds one script that parses in showcase/%s.html', (name) => {
		const page = readFileSync(join(WORKSPACE_ROOT, 'showcase', `${name}.html`), 'utf8')
		const body = page.slice(
			page.indexOf('>', page.indexOf('<script')) + 1,
			page.lastIndexOf('</script'),
		)
		expect(body.length).toBeGreaterThan(100_000)
		expect(parseSync('page.js', body).errors.map(({ message }) => message)).toStrictEqual([])
		expect(parseSync('page.js', `${body}\nvoid 0a1`).errors).toHaveLength(1)
	})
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

	it(
		'finds a case that reads each row that holds, beside a planted row that none reads',
		{ timeout: 60_000 },
		() => {
			const matrices = MATRIX_SCOPES.map((scope) => readMatrix(MATRIX_ROOT, scope))
			expect(collectUndrivenRows(matrices).join(' ')).toBe('')
			const table = requireValue(matrices.find(({ scope }) => scope === 'table'))
			const planted = { ...requireValue(table.rows[0]), id: 'table-999', section: 'Planted rows' }
			expect(collectUndrivenRows([{ ...table, rows: [...table.rows, planted] }])).toStrictEqual([
				'table-999',
			])
		},
	)

	it('names a test that runs beside each row of a table of proving tests, beside a planted title that no test has', () => {
		const titles = new Set(readCaseTitles().titles.map(({ title }) => title))
		const proofs = MATRIX_SCOPES.flatMap((scope) => {
			const rows = new Set(readMatrix(MATRIX_ROOT, scope).rows.map(({ id }) => id))
			return readMatrixProofs(scope).map((proof) => ({ ...proof, held: rows.has(proof.row) }))
		})
		expect(proofs.length).toBeGreaterThan(0)
		expect(proofs.filter(({ test, held }) => !held || !titles.has(test))).toStrictEqual([])
		expect(titles.has('lifts a crate that no test lifts')).toBe(false)
	})

	it('proves listbox.md transitions, key guards, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'listbox')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const guards = filterMatrixRows(matrix, (row) => row.section === 'Key guards')
		const states = ['closed', 'armed', 'open', 'active', 'destroyed']
		const events = [
			...['expand', 'collapse', 'activate', 'clear', 'next', 'previous', 'match', 'miss'],
			...['down', 'up', 'lower', 'raise', 'home', 'end', 'enter', 'tab', 'escape'],
			...['pagedown', 'pageup', 'vanish'],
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

		const keys = [
			...['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'],
			...['Enter', 'Tab', 'Escape'],
		]
		const held = [
			...['nothing', 'shift', 'alt', 'control', 'meta'],
			...['composing', 'coded', 'repeat', 'prevented'],
		]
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
		const prevention = filterMatrixRows(matrix, (row) => row.section === 'Prevented keys')
		const prevented = presses.filter(({ held: guard }) => guard === 'prevented')
		expect(scanMatrixUnlisted(prevention, 'held', ['prevented'])).toStrictEqual([])
		expect(scanMatrixSilent(prevention, prevented, 'list')).toStrictEqual([])
		expect(scanMatrixIdle(prevention, prevented)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\blistener prevented\b/iu, ['held']],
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
			scanMatrixSilent(dropMatrixRow(prevention, 'listbox-61'), prevented, 'list'),
		).toHaveLength(prevented.length)
		expect(
			scanMatrixUnlisted(guards, 'key', [...keys, 'Delete']).map(({ id }) => id),
		).toStrictEqual(['Delete'])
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

	it.for([
		{
			section: 'Row rules',
			axes: {
				row: ['plain', 'pinned'],
				text: ['match', 'keywords', 'aside', 'miss'],
				source: ['local', 'remote', 'busy', 'kept'],
				bar: ['nothing', 'disabled'],
			},
			outcomes: ['display', 'paint', 'tally', 'candidate'],
			dropped: 'listbox-63',
			silenced: 'candidate',
		},
		{
			section: 'Best match',
			axes: {
				earlier: ['whole', 'label', 'word', 'part', 'keywords'],
				later: ['whole', 'label', 'word', 'part', 'keywords'],
			},
			outcomes: ['best'],
			dropped: 'listbox-117',
			silenced: 'best',
		},
		{
			section: 'Group labels',
			axes: { place: ['first', 'later'] },
			outcomes: ['title'],
			dropped: 'listbox-126',
			silenced: 'title',
		},
		{
			section: 'Query answers',
			axes: { answer: ['answered', 'running', 'failed', 'short'], listed: [true, false] },
			outcomes: ['rows', 'notice', 'status', 'pressed'],
			dropped: 'listbox-112',
			silenced: 'status',
		},
		{
			section: 'Field presses',
			axes: {
				event: ['press'],
				field: ['blank', 'typed'],
				past: ['nothing', 'same', 'other', 'dismissed'],
			},
			outcomes: ['asked', 'opens'],
			dropped: 'listbox-131',
			silenced: 'asked',
		},
		{
			section: 'Remote openings',
			axes: {
				event: ['expand', 'down', 'up', 'lower'],
				field: ['blank', 'typed'],
				popup: [true, false],
				past: ['nothing', 'same', 'other', 'dismissed'],
			},
			outcomes: ['asked', 'opens'],
			dropped: 'listbox-134',
			silenced: 'asked',
		},
		{
			section: 'Status',
			axes: { matches: ['some', 'zero'], disabled: ['some', 'zero'] },
			outcomes: ['sentence'],
			dropped: 'listbox-124',
			silenced: 'sentence',
		},
		{
			section: 'Automatic lead',
			axes: {
				matches: ['some', 'zero'],
				bar: ['nothing', 'disabled'],
				source: ['local', 'remote', 'busy'],
			},
			outcomes: ['lead'],
			dropped: 'listbox-72',
			silenced: 'lead',
		},
		{
			section: 'Active replacement',
			axes: { value: ['same', 'other'], bar: ['nothing', 'disabled', 'withheld'] },
			outcomes: ['successor'],
			dropped: 'listbox-75',
			silenced: 'successor',
		},
		{
			section: 'Waiting keys',
			axes: {
				key: ['Enter', 'Tab'],
				wait: ['nothing', 'debounce', 'request'],
				popup: [true, false],
			},
			outcomes: ['taken'],
			dropped: 'listbox-78',
			silenced: 'taken',
		},
		{
			section: 'Composed text',
			axes: { phase: ['compose', 'commit'], query: ['unsent', 'sent'] },
			outcomes: ['filter'],
			dropped: 'listbox-82',
			silenced: 'filter',
		},
		{
			section: 'Opening gate',
			axes: { gate: ['free', 'disabled', 'fieldset', 'readonly', 'prevented'] },
			outcomes: ['expansion'],
			dropped: 'listbox-139',
			silenced: 'expansion',
		},
		{
			section: 'State report',
			axes: { change: ['expansion', 'active', 'count', 'reverted', 'destroyed'] },
			outcomes: ['report'],
			dropped: 'listbox-88',
			silenced: 'report',
		},
		{
			section: 'Check mark',
			axes: {
				role: ['menuitemcheckbox', 'menuitemradio', 'option', 'menuitem'],
				checked: ['on', 'off', 'absent'],
				svg: [true, false],
			},
			outcomes: ['glyph', 'gutter'],
			dropped: 'listbox-141',
			silenced: 'glyph',
		},
	])(
		'covers every subject of the listbox.md section $section and finds a dropped row',
		({ section, axes, outcomes, dropped, silenced }) => {
			const rows = filterMatrixRows(
				readMatrix(MATRIX_ROOT, 'listbox'),
				(row) => row.section === section,
			)
			const subjects = buildMatrixSubjects(axes)
			for (const [column, values] of Object.entries(axes))
				expect(scanMatrixUnlisted(rows, column, values)).toStrictEqual([])
			for (const outcome of outcomes)
				expect(scanMatrixSilent(rows, subjects, outcome)).toStrictEqual([])
			expect(scanMatrixIdle(rows, subjects)).toStrictEqual([])
			expect(
				scanMatrixSilent(dropMatrixRow(rows, dropped), subjects, silenced).length,
			).toBeGreaterThan(0)
		},
	)

	it('proves autocomplete.md doors, remote responses, reentrant calls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'autocomplete')
		const opening = filterMatrixRows(matrix, (row) => row.section === 'Opening')
		const responses = filterMatrixRows(matrix, (row) => row.section === 'Remote responses')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Reentrant calls')
		const borrowed = filterMatrixRows(matrix, (row) => row.section === 'Borrowed list')
		const completed = filterMatrixRows(matrix, (row) => row.section === 'Completed words')
		const barred = filterMatrixRows(matrix, (row) => row.section === 'Unavailable field')
		const gates = buildMatrixSubjects({ gate: ['free', 'disabled', 'fieldset', 'readonly'] })
		expect(scanMatrixSilent(barred, gates, 'commits')).toStrictEqual([])
		expect(scanMatrixIdle(barred, gates)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(barred, 'autocomplete-36'), gates, 'commits'),
		).toHaveLength(3)
		const doors = ['type', 'show', 'down', 'up', 'lower', 'press', 'plain']
		const text = ['blank', 'match', 'miss', 'short']
		const interim = ['nothing', 'hide', 'leave', 'escape', 'fail', 'retry']
		const sources = buildMatrixSubjects({ source: [true, false], authored: [true, false] })
		const after = ['space', 'newline', 'end']
		const words = buildMatrixSubjects({ after })
		const during = ['idle', 'select', 'input', 'change', 'settled']
		const openings = buildMatrixSubjects({ door: doors, text })
		const arrivals = buildMatrixSubjects({
			interim,
			loading: [true, false],
			results: [true, false],
		})
		const nested = buildMatrixSubjects({ during, call: ['select', 'show', 'hide'] })
		const asking = filterMatrixRows(matrix, (row) => row.section === 'Remote openings')
		const presses = doors.filter((door) => door !== 'type' && door !== 'plain')
		const past = ['nothing', 'same', 'other', 'dismissed']
		const fields = buildMatrixSubjects({ door: presses, text: ['blank', 'match'], past })
		expect(scanMatrixUnlisted(asking, 'door', presses)).toStrictEqual([])
		expect(scanMatrixUnlisted(asking, 'past', past)).toStrictEqual([])
		for (const key of ['asked', 'opens'])
			expect(scanMatrixSilent(asking, fields, key)).toStrictEqual([])
		expect(scanMatrixIdle(asking, fields)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(asking, 'autocomplete-31'), fields, 'asked'),
		).toHaveLength(presses.length)
		expect(scanMatrixUnlisted(opening, 'door', doors)).toStrictEqual([])
		expect(scanMatrixUnlisted(opening, 'text', text)).toStrictEqual([])
		expect(scanMatrixUnlisted(responses, 'interim', interim)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'during', during)).toStrictEqual([])
		for (const key of ['popup', 'active'])
			expect(scanMatrixSilent(opening, openings, key)).toStrictEqual([])
		for (const key of ['late', 'request'])
			expect(scanMatrixSilent(responses, arrivals, key)).toStrictEqual([])
		expect(scanMatrixSilent(calls, nested, 'answer')).toStrictEqual([])
		expect(scanMatrixUnlisted(completed, 'after', after)).toStrictEqual([])
		for (const key of ['options', 'list'])
			expect(scanMatrixSilent(borrowed, sources, key)).toStrictEqual([])
		expect(scanMatrixSilent(completed, words, 'gap')).toStrictEqual([])
		expect(scanMatrixIdle(borrowed, sources)).toStrictEqual([])
		expect(scanMatrixIdle(completed, words)).toStrictEqual([])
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
			scanMatrixSilent(dropMatrixRow(borrowed, 'autocomplete-24'), sources, 'options'),
		).toHaveLength(1)
		expect(
			scanMatrixSilent(dropMatrixRow(completed, 'autocomplete-26'), words, 'gap'),
		).toHaveLength(2)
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
		for (const key of ['value', 'field', 'validity', 'event'])
			expect(scanMatrixSilent(settlement, settlements, key)).toStrictEqual([])
		for (const key of ['listed', 'active', 'mark'])
			expect(scanMatrixSilent(opening, openings, key)).toStrictEqual([])
		for (const [section, subjects, outcomes] of [
			[
				'Press',
				buildMatrixSubjects({ popup: ['open', 'closed'], text: ['kept', 'typed', 'blank'] }),
				['result', 'selection'],
			],
			[
				'Escape',
				buildMatrixSubjects({
					popup: ['open', 'closed'],
					text: ['kept', 'typed'],
					prior: [true, false],
				}).filter(({ text: field, prior }) => field === 'typed' || prior === false),
				['reply', 'after', 'refusal'],
			],
			[
				'Empty-value option',
				buildMatrixSubjects({ text: ['kept', 'typed', 'blank'], source: ['local', 'remote'] }),
				['aside'],
			],
			[
				'Unavailable field',
				buildMatrixSubjects({ gate: ['free', 'disabled', 'fieldset', 'readonly'] }),
				['commits'],
			],
			[
				'Rendered elements',
				buildMatrixSubjects({ element: ['label', 'member', 'single'] }),
				['form'],
			],
			[
				'Reflection',
				buildMatrixSubjects({
					cause: ['refresh', 'reset', 'change', 'pageshow'],
					written: [true, false],
				}),
				['reflected', 'standing'],
			],
			[
				'Remote openings',
				buildMatrixSubjects({
					door: ['press', 'show', 'down', 'up', 'lower'],
					text: ['kept', 'typed', 'blank'],
					chosen: [true, false],
					past: ['nothing', 'same', 'other', 'dismissed'],
				}).filter(({ text: field, chosen }) => field !== 'kept' || chosen === true),
				['asked', 'opens'],
			],
			[
				'Remote answers',
				buildMatrixSubjects({
					text: ['kept', 'blank'],
					moved: [true, false],
					offered: [true, false],
				}),
				['lead'],
			],
			[
				'Constraint validity',
				buildMatrixSubjects({
					select: ['required-empty', 'required-chosen', 'optional', 'disabled'],
					refused: [true, false],
					order: ['combobox-first', 'form-first'],
				}),
				['attribute', 'custom', 'binds'],
			],
		] as const) {
			const rows = filterMatrixRows(matrix, (row) => row.section === section)
			expect(rows.rows.length).toBeGreaterThan(0)
			expect(scanMatrixIdle(rows, subjects)).toStrictEqual([])
			for (const outcome of outcomes)
				expect(scanMatrixSilent(rows, subjects, outcome)).toStrictEqual([])
		}
		const constraint = filterMatrixRows(matrix, (row) => row.section === 'Constraint validity')
		const selectStates = ['required-empty', 'required-chosen', 'optional', 'disabled']
		const engineOrders = ['combobox-first', 'form-first']
		const constraints = buildMatrixSubjects({
			select: selectStates,
			refused: [true, false],
			order: engineOrders,
		})
		expect(scanMatrixUnlisted(constraint, 'select', selectStates)).toStrictEqual([])
		expect(scanMatrixUnlisted(constraint, 'refused', [true, false])).toStrictEqual([])
		expect(scanMatrixUnlisted(constraint, 'order', engineOrders)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(constraint, 'combobox-66'), constraints, 'custom'),
		).toHaveLength(2)
		expect(scanMatrixSilent(calls, nested, 'answer')).toStrictEqual([])
		expect(scanMatrixIdle(settlement, settlements)).toStrictEqual([])
		expect(scanMatrixIdle(opening, openings)).toStrictEqual([])
		expect(scanMatrixIdle(calls, nested)).toStrictEqual([])
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Key guards')
		const names = ['Enter', 'Escape', 'ArrowDown', 'ArrowUp']
		const guards = ['nothing', 'prevented', 'composing', 'held']
		const presses = buildMatrixSubjects({ key: names, guard: guards })
		expect(scanMatrixUnlisted(keys, 'key', names)).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'guard', guards)).toStrictEqual([])
		expect(scanMatrixSilent(keys, presses, 'response')).toStrictEqual([])
		expect(scanMatrixIdle(keys, presses)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(keys, 'combobox-25'), presses, 'response')).toHaveLength(
			names.length,
		)
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\blistener prevented\b/iu, ['guard']],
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
		const screens = ['absent', 'host', 'foreign']
		const targets = ['source', 'copy', 'stale', 'disabled', 'foreign']
		const verdicts = ['allowed', 'vetoed', 'blocked']
		const doors = ['select', 'press', 'script']
		const presses = buildMatrixSubjects({
			held,
			key: ['text', 'code', 'other', 'place'],
			fault: faults,
			other: [true, false],
			screen: screens,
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
		expect(scanMatrixUnlisted(shortcut, 'screen', screens)).toStrictEqual([])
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
		const sources = ['kept', 'hidden', 'disabled', 'renamed', 'checked']
		const writes = buildMatrixSubjects({ source: sources, moment: ['closed', 'shown'] })
		expect(scanMatrixUnlisted(copies, 'source', sources)).toStrictEqual([])
		expect(scanMatrixUnlisted(copies, 'moment', ['closed', 'shown'])).toStrictEqual([])
		expect(scanMatrixSilent(copies, writes, 'copy')).toStrictEqual([])
		expect(scanMatrixIdle(copies, writes)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(copies, 'palette-16'), writes, 'copy')).toHaveLength(2)
		const prevention = filterMatrixRows(matrix, (row) => row.section === 'Prevented show')
		const shows = buildMatrixSubjects({ show: ['prevented'] })
		for (const key of ['active', 'reports']) {
			expect(scanMatrixSilent(prevention, shows, key)).toStrictEqual([])
			expect(scanMatrixSilent(dropMatrixRow(prevention, 'palette-19'), shows, key)).toHaveLength(1)
		}
		expect(scanMatrixIdle(prevention, shows)).toStrictEqual([])
		const sections = [
			{
				name: 'Recent start',
				outcomes: ['starts'],
				cells: buildMatrixSubjects({ origin: ['known', 'unknown'] }),
			},
			{
				name: 'Steps back',
				outcomes: ['goes'],
				// The button stands beside the label of an opened page alone, and a click never repeats.
				cells: buildMatrixSubjects({
					step: ['escape', 'backspace', 'button'],
					fault: ['nothing', 'repeat', 'composing'],
					armed: [true, false],
					text: ['typed', 'blank'],
					page: ['opened', 'first'],
				}).filter(
					({ step, fault, page }) =>
						step !== 'button' || (page === 'opened' && fault === 'nothing'),
				),
			},
			{
				name: 'Gate',
				outcomes: ['gate'],
				cells: buildMatrixSubjects({
					event: ['move', 'type', 'time', 'turn', 'close', 'filter', 'run'],
				}),
			},
			{
				name: 'Option kinds',
				outcomes: ['fires', 'ends'],
				cells: buildMatrixSubjects({
					kind: ['plain', 'link', 'confirm', 'stay', 'opens'],
					armed: [true, false],
					join: ['nothing', 'control', 'meta', 'shift'],
					verdict: ['allowed', 'vetoed'],
				}).filter(({ kind, armed }) => kind === 'confirm' || armed === false),
			},
			{
				name: 'Selection detail',
				outcomes: ['second'],
				cells: buildMatrixSubjects({ join: ['nothing', 'control', 'meta', 'shift'] }),
			},
			{
				name: 'Typed text',
				outcomes: ['carries'],
				cells: buildMatrixSubjects({ words: [true, false] }),
			},
			{
				name: 'Limit',
				outcomes: ['more', 'status'],
				cells: buildMatrixSubjects({ matches: ['within', 'beyond'] }),
			},
			{
				name: 'Source',
				outcomes: ['loading', 'failure'],
				cells: buildMatrixSubjects({ work: ['resting', 'early', 'late', 'failed'] }),
			},
			{
				name: 'Overtaken query',
				outcomes: ['request'],
				cells: buildMatrixSubjects({ change: ['type', 'turn', 'close', 'return'] }),
			},
			{
				name: 'Asked text',
				outcomes: ['sent'],
				cells: buildMatrixSubjects({
					writer: ['show', 'shortcut', 'open', 'comeback', 'person'],
				}),
			},
			{
				name: 'Answer lead',
				outcomes: ['leads'],
				cells: buildMatrixSubjects({
					before: ['loading', 'failed', 'retry', 'choice'],
					found: ['some', 'zero'],
				}),
			},
			{
				name: 'Pointer',
				outcomes: ['marks'],
				cells: buildMatrixSubjects({ pointer: ['mouse', 'touch', 'pen'], moved: [true, false] }),
			},
			{
				name: 'Claims',
				outcomes: ['boots', 'chord'],
				cells: buildMatrixSubjects({ door: ['plugin', 'factory'], claim: ['free', 'taken'] }),
			},
			{
				name: 'Room',
				outcomes: ['margin', 'footer'],
				cells: buildMatrixSubjects({ view: ['short', 'tall'] }),
			},
			{
				name: 'Height',
				outcomes: ['height'],
				cells: buildMatrixSubjects({ phase: ['shown', 'hidden'] }),
			},
			{
				name: 'Open menu',
				outcomes: ['menu'],
				cells: buildMatrixSubjects({ phase: ['hidden'], stand: ['beside', 'wrapped'] }),
			},
			{
				name: 'Page placeholder',
				outcomes: ['prompt'],
				cells: buildMatrixSubjects({
					place: ['first', 'opened', 'closed', 'destroyed'],
					given: [true, false],
					marked: [true, false],
				}),
			},
			{
				name: 'Tab stops',
				outcomes: ['tab'],
				cells: buildMatrixSubjects({ stop: ['option', 'field', 'close'] }),
			},
		]
		expect(new Set(matrix.rows.map(({ section }) => section))).toStrictEqual(
			new Set([
				...['Shortcut', 'Activation', 'Recent copies', 'Prevented show'],
				...sections.map(({ name }) => name),
			]),
		)
		for (const { name, outcomes, cells } of sections) {
			const section = filterMatrixRows(matrix, (row) => row.section === name)
			for (const axis of new Set(cells.flatMap((cell) => Object.keys(cell)))) {
				const values = [...new Set(cells.flatMap((cell) => cell[axis] ?? []))]
				expect(scanMatrixUnlisted(section, axis, values)).toStrictEqual([])
			}
			expect(scanMatrixIdle(section, cells)).toStrictEqual([])
			for (const outcome of outcomes) {
				expect(scanMatrixSilent(section, cells, outcome)).toStrictEqual([])
				// Every row rules a subject no other row does.
				for (const { id } of section.rows)
					expect(
						scanMatrixSilent(dropMatrixRow(section, id), cells, outcome).length,
					).toBeGreaterThan(0)
			}
		}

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
		const refusals = filterMatrixRows(matrix, (row) => row.section === 'Refusals')
		const availability = filterMatrixRows(matrix, (row) => row.section === 'Availability')
		const reported = filterMatrixRows(matrix, (row) => row.section === 'Reported reason')
		const routes = ['native', 'pointer', 'key', 'command']
		const stops = ['refused', 'home', 'away', 'escape', 'moved', 'interrupted']
		const reasons = buildMatrixSubjects({ route: routes, end: stops })
		const crossings = buildMatrixSubjects({
			by: ['drag', 'touch', 'key', 'command'],
			target: ['own', 'group'],
			rule: ['absent', 'admits', 'refuses'],
		})
		const buttons = buildMatrixSubjects({
			limited: [true, false],
			authored: ['enabled', 'disabled'],
			step: ['own', 'edge', 'peer'],
			rule: ['absent', 'admits', 'refuses'],
		})
		const states = ['idle', 'armed', 'native', 'touch', 'destroyed']
		const events = [
			...['dragstart', 'press', 'slide', 'lift', 'drop', 'dragend'],
			...['abort', 'escape', 'key', 'command', 'end', 'destroy', 'remove'],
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
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Calls inside a crossing')
		const hosts = ['source', 'peer']
		const interrupted = [
			...buildMatrixSubjects({
				by: ['drag', 'touch', 'key', 'command'],
				during: ['start', 'refuse', 'move', 'commit', 'describe', 'end'],
				call: ['end', 'destroy', 'refresh'],
				asks: hosts,
			}),
			...buildMatrixSubjects({
				by: ['abort'],
				during: ['start', 'refuse', 'end'],
				call: ['end', 'destroy', 'refresh'],
				asks: hosts,
			}),
		]
		for (const outcome of ['crosses', 'next', 'left'])
			expect(scanMatrixSilent(requests, interrupted, outcome)).toStrictEqual([])
		expect(scanMatrixIdle(requests, interrupted)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(requests, 'drag-42'), interrupted, 'crosses'),
		).toHaveLength(4)
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(
			scanMatrixUnlisted(grabs, 'fault', [...common, 'handle', 'button', ...guards]),
		).toStrictEqual([])
		expect(scanMatrixUnlisted(drops, 'target', targets)).toStrictEqual([])
		expect(scanMatrixUnlisted(interference, 'act', acts)).toStrictEqual([])
		expect(scanMatrixUnlisted(refusals, 'rule', ['absent', 'admits', 'refuses'])).toStrictEqual([])
		expect(scanMatrixUnlisted(availability, 'rule', ['absent', 'admits', 'refuses'])).toStrictEqual(
			[],
		)
		expect(scanMatrixUnlisted(availability, 'step', ['own', 'edge', 'peer'])).toStrictEqual([])
		for (const outcome of ['lands', 'paint', 'said'])
			expect(scanMatrixSilent(refusals, crossings, outcome)).toStrictEqual([])
		expect(scanMatrixIdle(refusals, crossings)).toStrictEqual([])
		for (const outcome of ['button', 'reads', 'notice'])
			expect(scanMatrixSilent(availability, buttons, outcome)).toStrictEqual([])
		expect(scanMatrixIdle(availability, buttons)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(availability, 'drag-67'), buttons, 'button'),
		).toHaveLength(1)
		expect(scanMatrixUnlisted(reported, 'route', routes)).toStrictEqual([])
		expect(scanMatrixUnlisted(reported, 'end', stops)).toStrictEqual([])
		expect(scanMatrixSilent(reported, reasons, 'reason')).toStrictEqual([])
		expect(scanMatrixIdle(reported, reasons)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(reported, 'drag-68'), reasons, 'reason')).toHaveLength(4)
		expect(scanMatrixSilent(dropMatrixRow(reported, 'drag-71'), reasons, 'reason')).toHaveLength(6)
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
		const targets = ['toggle', 'item', 'locked', 'content', 'field', 'page']
		const modes = ['both', 'inner', 'outer', 'neither']
		const dismissals = buildMatrixSubjects({
			autoClose: modes,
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
		expect(scanMatrixUnlisted(dismissal, 'autoClose', modes)).toStrictEqual([])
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
			[/\bclose from (?:inside|outside)\b/iu, ['autoClose']],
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

	it('proves dropdown.md submenu keys, pointer, presses, closes, layout, locked items, panels, views, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'dropdown')
		const flags = [true, false]
		const ends = ['closed', 'open']
		const levels = {
			parent: ['root', 'submenu'],
			seat: ['opener', 'item'],
			submenu: ends,
			key: ['ahead', 'back', 'enter', 'space', 'escape', 'arrow'],
		}
		const pointers = {
			input: ['rest', 'finger', 'mouse', 'tap'],
			spot: ['opener', 'beside'],
			submenu: ends,
			stands: ['side', 'inline'],
		}
		const presses = {
			autoClose: ['both', 'inner', 'outer', 'neither'],
			press: ['opener', 'item', 'page'],
		}
		const rooms = { room: ['end', 'start', 'both', 'neither'] }
		const locks = { mark: ['locked', 'plain'], act: ['press', 'enter', 'space', 'arrow'] }
		const panels = {
			panel: ['offcanvas', 'responsive', 'modal', 'collapse'],
			way: ['backdrop', 'call', 'reopen', 'button', 'escape', 'widen'],
		}
		const views = {
			home: ['drawer', 'navbar', 'utility', 'page', 'unseen'],
			resize: ['narrow', 'near'],
		}
		const closers = { closer: ['toast', 'tab'] }
		// Each section drops one row and loses one value of an axis, and the scans name what either leaves.
		const sections = [
			{
				section: 'Submenu keys',
				axes: levels,
				subjects: buildMatrixSubjects(levels).filter(
					({ seat, submenu }) => seat === 'opener' || submenu === 'open',
				),
				outcomes: ['level', 'outer', 'goes'],
				dropped: { id: 'dropdown-44', silent: 6 },
				lost: { axis: 'key', value: 'arrow', idle: ['dropdown-37', 'dropdown-43'] },
			},
			{
				section: 'Submenu pointer',
				axes: pointers,
				subjects: buildMatrixSubjects(pointers).filter(
					({ input, spot }) => spot === 'opener' || input === 'rest' || input === 'finger',
				),
				outcomes: ['shows'],
				dropped: { id: 'dropdown-50', silent: 2 },
				lost: { axis: 'input', value: 'finger', idle: ['dropdown-51', 'dropdown-52'] },
			},
			{
				section: 'Submenu presses',
				axes: presses,
				subjects: buildMatrixSubjects(presses),
				outcomes: ['levels'],
				dropped: { id: 'dropdown-53', silent: 4 },
				lost: { axis: 'press', value: 'page', idle: ['dropdown-56', 'dropdown-57'] },
			},
			{
				section: 'Submenu closes',
				axes: { vetoed: flags },
				subjects: buildMatrixSubjects({ vetoed: flags, disabled: flags }),
				outcomes: ['inner'],
				dropped: { id: 'dropdown-59', silent: 2 },
				lost: { axis: 'vetoed', value: true, idle: ['dropdown-59'] },
			},
			{
				section: 'Submenu layout',
				axes: rooms,
				subjects: buildMatrixSubjects(rooms),
				outcomes: ['opens'],
				dropped: { id: 'dropdown-62', silent: 1 },
				lost: { axis: 'room', value: 'start', idle: ['dropdown-61'] },
			},
			{
				section: 'Locked items',
				axes: locks,
				subjects: buildMatrixSubjects({ ...locks, holder: ['root', 'submenu'] }),
				outcomes: ['answers'],
				dropped: { id: 'dropdown-66', silent: 4 },
				lost: { axis: 'mark', value: 'locked', idle: ['dropdown-64'] },
			},
			{
				section: 'Panel closes',
				axes: panels,
				// A collapse has no backdrop, and neither a key nor a width closes it.
				subjects: buildMatrixSubjects({ ...panels, motion: flags, vetoed: flags }).filter(
					({ panel, way }) =>
						panel !== 'collapse' || way === 'call' || way === 'reopen' || way === 'button',
				),
				outcomes: ['ends', 'held', 'tells', 'rests'],
				dropped: { id: 'dropdown-71', silent: 2 },
				lost: {
					axis: 'way',
					value: 'reopen',
					idle: ['dropdown-69', 'dropdown-70'],
				},
			},
			{
				section: 'Panel closes beside the menu',
				axes: { panel: panels.panel },
				subjects: buildMatrixSubjects({ panel: panels.panel, way: ['call'], motion: flags }),
				outcomes: ['apart'],
				dropped: { id: 'dropdown-79', silent: 8 },
				lost: { axis: 'way', value: 'call', idle: ['dropdown-79'] },
			},
			{
				section: 'Toggle leaves the view',
				axes: views,
				subjects: buildMatrixSubjects({ ...views, motion: flags, vetoed: flags }),
				outcomes: ['stays', 'sends', 'falls'],
				dropped: { id: 'dropdown-80', silent: 6 },
				lost: { axis: 'home', value: 'page', idle: ['dropdown-82'] },
			},
			{
				section: 'Toast and pane closes',
				axes: closers,
				subjects: buildMatrixSubjects({ ...closers, motion: flags, vetoed: flags }),
				outcomes: ['kept', 'told'],
				dropped: { id: 'dropdown-85', silent: 4 },
				lost: { axis: 'vetoed', value: true, idle: ['dropdown-86'] },
			},
			{
				section: 'Current item',
				axes: {
					current: ['page', 'on', 'off', 'empty', 'absent'],
					item: ['plain', 'disabled-class', 'disabled-attr', 'active'],
				},
				subjects: buildMatrixSubjects({
					current: ['page', 'on', 'off', 'empty', 'absent'],
					item: ['plain', 'disabled-class', 'disabled-attr', 'active'],
				}),
				outcomes: ['paint'],
				dropped: { id: 'dropdown-87', silent: 2 },
				lost: { axis: 'item', value: 'plain', idle: ['dropdown-87'] },
			},
		]
		for (const { section, axes, subjects, outcomes, dropped, lost } of sections) {
			const rows = filterMatrixRows(matrix, (row) => row.section === section)
			for (const [axis, values] of Object.entries(axes)) {
				expect(scanMatrixUnlisted(rows, axis, values), `${section} ${axis}`).toStrictEqual([])
				expect(
					scanMatrixUnlisted(rows, axis, [...values, 'phantom']).map(({ id }) => id),
					`${section} ${axis}`,
				).toStrictEqual(['phantom'])
			}
			for (const outcome of outcomes) {
				expect(scanMatrixSilent(rows, subjects, outcome), `${section} ${outcome}`).toStrictEqual([])
				expect(
					scanMatrixSilent(dropMatrixRow(rows, dropped.id), subjects, outcome),
					`${section} ${outcome}`,
				).toHaveLength(dropped.silent)
			}
			expect(scanMatrixIdle(rows, subjects), `${section} rows`).toStrictEqual([])
			expect(
				scanMatrixIdle(
					rows,
					subjects.filter((subject) => subject[lost.axis] !== lost.value),
				).map(({ id }) => id),
				`${section} rows`,
			).toStrictEqual(lost.idle)
		}
	})

	it('proves caret.md for every control, direction, size, gap, and turn, with a planted loss of each', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'caret')
		const drawn = [
			...['summary', 'tree', 'expand', 'sort', 'accordion', 'plus', 'dropdown'],
			...['dropup', 'dropend', 'dropstart', 'nav', 'submenu', 'split', 'empty'],
		]
		const sections = [
			{
				section: 'Space',
				outcome: 'space',
				axes: { control: drawn, gap: ['default', 'wide'] },
				open: { dir: ['ltr', 'rtl'], size: ['14', '16', '20'] },
				dropped: { id: 'caret-3', silent: 24 },
			},
			{
				section: 'Turn',
				outcome: 'ink',
				axes: { control: ['summary', 'tree', 'expand'] },
				open: { dir: ['ltr', 'rtl'], turn: ['closed', 'open'] },
				dropped: { id: 'caret-4', silent: 12 },
			},
		]
		for (const { section, outcome, axes, open, dropped } of sections) {
			const rows = filterMatrixRows(matrix, (row) => row.section === section)
			const subjects = buildMatrixSubjects({ ...axes, ...open })
			for (const [axis, values] of Object.entries(axes)) {
				expect(scanMatrixUnlisted(rows, axis, values), `${section} ${axis}`).toStrictEqual([])
				expect(
					scanMatrixUnlisted(rows, axis, [...values, 'phantom']).map(({ id }) => id),
					`${section} ${axis}`,
				).toStrictEqual(['phantom'])
			}
			expect(scanMatrixSilent(rows, subjects, outcome), `${section} rows`).toStrictEqual([])
			expect(scanMatrixIdle(rows, subjects), `${section} idle`).toStrictEqual([])
			expect(
				scanMatrixSilent(dropMatrixRow(rows, dropped.id), subjects, outcome),
				`${section} ${dropped.id}`,
			).toHaveLength(dropped.silent)
		}
	})

	it('proves splitter.md transitions, gesture endings, requests, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'splitter')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const finishes = filterMatrixRows(matrix, (row) => row.section === 'Gesture endings')
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Requests')
		const travel = filterMatrixRows(matrix, (row) => row.section === 'Gesture travel')
		const dormant = filterMatrixRows(matrix, (row) => row.section === 'Dormant')
		const states = ['expanded', 'collapsed', 'grabbed', 'dormant', 'destroyed']
		const events = [
			...['resize', 'collapse', 'expand', 'arrow', 'home', 'enter', 'press', 'drag'],
			...['release', 'escape', 'cancel', 'lost', 'blur', 'disable', 'grow', 'vanish', 'appear'],
			...['destroy'],
		]
		const axes = { collapsible: [true, false], origin: ['expanded', 'collapsed'] }
		const chart = {
			states,
			events,
			initial: ['expanded', 'dormant'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const endings = [
			...['release', 'escape', 'cancel', 'lost', 'blur'],
			...['disable', 'disconnect', 'geometry', 'vanish', 'destroy'],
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
		const escape = filterMatrixRows(matrix, (row) => row.section === 'Escape')
		const reads = ['nothing', 'composing', 'prevented']
		const escapes = buildMatrixSubjects({ door: ['escape'], guard: reads })
		expect(scanMatrixUnlisted(escape, 'guard', reads)).toStrictEqual([])
		for (const key of ['gesture', 'default'])
			expect(scanMatrixSilent(escape, escapes, key)).toStrictEqual([])
		expect(scanMatrixIdle(escape, escapes)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(escape, 'splitter-33'), escapes, 'gesture')).toHaveLength(
			1,
		)
		const surfaces = ['d-none', 'hidden-host', 'closed-details', 'hidden-tab']
		const steps = ['construct', 'vanish', 'request', 'appear', 'destroy']
		const standbys = buildMatrixSubjects({ surface: surfaces, step: steps })
		expect(scanMatrixUnlisted(dormant, 'surface', surfaces)).toStrictEqual([])
		expect(scanMatrixUnlisted(dormant, 'step', steps)).toStrictEqual([])
		for (const key of ['markup', 'kept', 'notice'])
			expect(scanMatrixSilent(dormant, standbys, key)).toStrictEqual([])
		expect(scanMatrixIdle(dormant, standbys)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(dormant, 'splitter-43'), standbys, 'markup'),
		).toHaveLength(4)
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bcollapsible\b/iu, ['collapsible']],
			[/\bstarted on\b/iu, ['origin']],
			[/\bgesture in progress\b/iu, ['from']],
			[/\bafter a move\b/iu, ['moved']],
			[/\bcomposition\b/iu, ['fault', 'guard']],
			[/\blistener prevented\b/iu, ['fault', 'guard']],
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
		const presses = buildMatrixSubjects({
			persistent: flags,
			visible: flags,
			guard: guards,
			painted: flags,
			tips: ['one', 'two'],
		})
		const changes = [
			'hidden',
			'removed',
			'inert',
			'disabled',
			'scrolled',
			'unseen',
			'pane',
			'collapse',
			'offcanvas',
			'modal',
		]
		const acts = [
			'trigger',
			'panel',
			'nested',
			'control',
			'elsewhere',
			'abandoned',
			'tip',
			'hint',
			'foreign',
		]
		const options = ['placement', 'customClass', 'content', 'title']
		const opens = ['hover', 'focus', 'click', 'manual']
		// Every other section, with its subjects, its outcomes, and each closed list beside its column.
		const sections = [
			{
				section: 'Trigger changes',
				subjects: buildMatrixSubjects({ change: changes }),
				outcomes: ['fate'],
				listed: { change: changes },
			},
			{
				section: 'Dismissal',
				subjects: buildMatrixSubjects({ outside: flags, act: acts }),
				outcomes: ['verdict'],
				listed: { act: acts },
			},
			{
				section: 'Panel holds',
				// Without the persistent option the tip is closed before anything can return from its panel.
				subjects: buildMatrixSubjects({
					persistent: flags,
					opens: ['hover', 'focus'],
					hold: ['pointer', 'focus'],
					at: ['inside', 'left', 'returned'],
				}).filter(({ persistent, at }) => persistent === true || at !== 'returned'),
				outcomes: ['keeps'],
				listed: {},
			},
			{
				section: 'Focus and role',
				subjects: buildMatrixSubjects({
					role: ['tooltip', 'dialog'],
					return: flags,
					within: flags,
				}),
				outcomes: ['starts', 'ends', 'wiring'],
				listed: { role: ['tooltip', 'dialog'] },
			},
			{
				section: 'Writes',
				subjects: buildMatrixSubjects({ visible: flags, value: ['text', 'empty'] }),
				outcomes: ['slot', 'panel', 'announces'],
				listed: { value: ['text', 'empty'] },
			},
			{
				section: 'Room',
				subjects: buildMatrixSubjects({
					room: ['enough', 'tight', 'short'],
					other: ['enough', 'short'],
					padding: [0, 8],
				}),
				outcomes: ['lands'],
				listed: { room: ['enough', 'tight', 'short'] },
			},
			{
				section: 'Arrow',
				subjects: buildMatrixSubjects({ lines: ['one', 'two'] }),
				outcomes: ['arrow'],
				listed: { lines: ['one', 'two'] },
			},
			{
				section: 'Sides',
				subjects: buildMatrixSubjects({
					side: ['top', 'right', 'bottom', 'left'],
					align: ['alone', 'start', 'end'],
					dir: ['ltr', 'rtl'],
				}),
				outcomes: ['faces', 'edge'],
				listed: { side: ['top', 'right', 'bottom', 'left'], align: ['alone', 'start', 'end'] },
			},
			{
				section: 'Taps',
				subjects: buildMatrixSubjects({ opens, tap: ['first', 'second', 'elsewhere'] }),
				outcomes: ['shows'],
				listed: { opens, tap: ['first', 'second', 'elsewhere'] },
			},
			{
				section: 'Popover content',
				subjects: buildMatrixSubjects({ template: ['stock', 'known', 'missing', 'option'] }),
				outcomes: ['fills'],
				listed: { template: ['stock', 'known', 'missing', 'option'] },
			},
			{
				section: 'Option values',
				subjects: buildMatrixSubjects({ option: options, given: ['string', 'function'] }),
				outcomes: ['takes'],
				listed: { given: ['string', 'function'] },
			},
			{
				section: 'Trigger name',
				subjects: buildMatrixSubjects({ text: flags, labeled: flags, titled: flags, ended: flags }),
				outcomes: ['name'],
				listed: {},
			},
		]
		for (const { section, subjects, outcomes, listed } of sections) {
			const rows = filterMatrixRows(matrix, (row) => row.section === section)
			for (const outcome of outcomes)
				expect(scanMatrixSilent(rows, subjects, outcome)).toStrictEqual([])
			expect(scanMatrixIdle(rows, subjects)).toStrictEqual([])
			for (const [column, values] of Object.entries(listed)) {
				expect(scanMatrixUnlisted(rows, column, values)).toStrictEqual([])
				expect(
					scanMatrixUnlisted(rows, column, [...values, 'phantom']).map(({ id }) => id),
				).toStrictEqual(['phantom'])
			}
			// The defect control: a section without its first row leaves a subject unanswered.
			const dropped = dropMatrixRow(rows, requireValue(rows.rows[0]).id)
			expect(
				outcomes.flatMap((outcome) => scanMatrixSilent(dropped, subjects, outcome)).length,
			).toBeGreaterThan(0)
		}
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
			[/\bdialog\b/iu, ['role']],
			[/\bright-to-left\b/iu, ['dir']],
			[/\bwrite\b/iu, ['visible', 'value', 'announces']],
			[/\bno side has room\b/iu, ['other']],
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
			severity: ['status', 'alert'],
		})
		const stays = buildMatrixSubjects({
			severity: ['status', 'alert'],
			interactive: ['control', 'bare', 'negative'],
			autohide: ['absent', 'on', 'off'],
		})
		const pauses = buildMatrixSubjects({
			hover: ['over', 'gap', 'away'],
			focus: ['visible', 'quiet', 'absent'],
			touch: flags,
			view: ['shown', 'hidden'],
			modal: flags,
		})
		const endings = [
			...buildMatrixSubjects({ holder: ['pointer'], ended: ['moved', 'hidden', 'removed'] }),
			...buildMatrixSubjects({ holder: ['focus'], ended: ['moved', 'removed'] }),
			{ holder: 'touch', ended: 'lifted' },
			{ holder: 'view', ended: 'returned' },
		]
		const answers = [
			{
				section: 'Pushes',
				key: 'pushes',
				subjects: buildMatrixSubjects({
					template: ['first', 'named', 'missing', 'malformed'],
					known: flags,
				}),
			},
			{
				section: 'Freed places',
				key: 'fills',
				subjects: buildMatrixSubjects({ waits: ['before', 'after', 'behind'] }),
			},
			{
				section: 'Repeats',
				key: 'answers',
				subjects: buildMatrixSubjects({ match: ['shown', 'waiting', 'leaving', 'absent'] }),
			},
			{
				section: 'Order',
				key: 'stands',
				subjects: buildMatrixSubjects({ order: ['ascending', 'descending'] }),
			},
			{
				section: 'Resumption',
				key: 'arms',
				subjects: buildMatrixSubjects({ delay: ['short', 'long'], left: ['under', 'over'] }),
			},
			{
				section: 'Release reasons',
				key: 'reason',
				subjects: buildMatrixSubjects({
					cause: ['timer', 'dismiss', 'call', 'escape', 'swipe', 'clear'],
					swipe: flags,
				}),
			},
			{
				section: 'Speech',
				key: 'spoken',
				subjects: buildMatrixSubjects({
					part: ['title', 'body', 'control', 'small', 'hidden'],
					silent: flags,
				}),
			},
			{
				section: 'Live channels',
				key: 'acts',
				subjects: buildMatrixSubjects({ channel: ['filled', 'cleared', 'lost'] }),
			},
			{
				section: 'Live attributes',
				key: 'written',
				subjects: buildMatrixSubjects({ attribute: ['live', 'atomic'] }),
			},
			{
				section: 'Shortcut',
				key: 'moves',
				subjects: buildMatrixSubjects({
					from: ['page', 'stack'],
					showing: flags,
					modal: flags,
				}),
			},
			{
				section: 'Return target',
				key: 'remembers',
				subjects: buildMatrixSubjects({ entry: ['control', 'body', 'window', 'stack', 'dialog'] }),
			},
			{
				section: 'Room',
				key: 'room',
				subjects: buildMatrixSubjects({ edge: ['foot', 'head', 'flow'], showing: flags }),
			},
			{
				section: 'Time left',
				key: 'line',
				subjects: buildMatrixSubjects({ slot: flags, autohide: ['on', 'off'] }),
			},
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
		const covered = new Set([admission, persistence, holds, finishes, focus, keys])
		for (const { section, key, subjects } of answers) {
			const rows = filterMatrixRows(matrix, (row) => row.section === section)
			covered.add(rows)
			expect(scanMatrixSilent(rows, subjects, key)).toStrictEqual([])
			expect(scanMatrixIdle(rows, subjects)).toStrictEqual([])
		}
		expect([...covered].flatMap(({ rows }) => rows.map(({ id }) => id)).toSorted()).toStrictEqual(
			matrix.rows.map(({ id }) => id).toSorted(),
		)
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bopen modal\b/iu, ['modal']],
			[/\bautohide\b/iu, ['autohide']],
			[/\balert\b/iu, ['severity']],
			[/\bfinger\b/iu, ['touch']],
			[/\bswipe\b/iu, ['cause']],
			[/\bseverity\b/iu, ['known']],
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

	it('proves intake.md hover transitions, admission, refusal order, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'intake')
		const hover = filterMatrixRows(matrix, (row) => row.section === 'Hover transitions')
		const admission = filterMatrixRows(matrix, (row) => row.section === 'Admission')
		const order = filterMatrixRows(matrix, (row) => row.section === 'Refusal order')
		const flags = [true, false]
		const states = ['away', 'over', 'nested', 'destroyed']
		const events = [
			...['enter', 'move', 'leave', 'exit', 'drop', 'inner', 'escape'],
			...['composing', 'prevented', 'blur', 'exterior', 'destroy'],
		]
		const chart = {
			states,
			events,
			initial: ['away'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects({ receptive: flags }),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, receptive: flags })
		const faults = [
			...['nothing', 'host', 'input', 'fieldset', 'detached'],
			...['invalid', 'vetoed', 'ended'],
		]
		const ignored = ['busy', 'destroyed']
		const picks = buildMatrixSubjects({ door: ['picker'], fault: [...faults, ...ignored, 'empty'] })
		const drops = buildMatrixSubjects({ door: ['drop'], fault: [...faults, ...ignored, 'text'] })
		const pastes = buildMatrixSubjects({
			door: ['paste'],
			fault: [...faults, ...ignored, 'text', 'field', 'bare', 'prevented'],
		})
		const restrictions = ['open', 'match', 'miss', 'malformed']
		const batches = buildMatrixSubjects({
			surplus: ['nothing', 'count', 'multiple'],
			restriction: restrictions,
			oversize: flags,
		})
		expect(scanMatrixTransitions(hover, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(hover, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(hover, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(admission, 'door', ['picker', 'drop', 'paste'])).toStrictEqual([])
		expect(
			scanMatrixUnlisted(admission, 'fault', [
				...faults,
				...ignored,
				'empty',
				'text',
				'field',
				'bare',
				'prevented',
			]),
		).toStrictEqual([])
		expect(scanMatrixUnlisted(order, 'restriction', restrictions)).toStrictEqual([])
		for (const time of ['ruled', 'today'] as const) {
			expect(scanMatrixSilent(hover, cells, 'to', time)).toStrictEqual([])
			expect(scanMatrixIdle(hover, cells, time)).toStrictEqual([])
		}
		for (const key of ['asked', 'answer'])
			expect(scanMatrixSilent(admission, [...picks, ...drops, ...pastes], key)).toStrictEqual([])
		expect(scanMatrixSilent(admission, picks, 'selection')).toStrictEqual([])
		expect(scanMatrixSilent(admission, [...drops, ...pastes], 'default')).toStrictEqual([])
		for (const key of ['leads', 'batch'])
			expect(scanMatrixSilent(order, batches, key)).toStrictEqual([])
		expect(scanMatrixIdle(admission, [...picks, ...drops, ...pastes])).toStrictEqual([])
		expect(scanMatrixIdle(order, batches)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\breceptive\b/iu, ['receptive']],
			[/\bcomposition\b/iu, ['event']],
			[/\baria-disabled host\b/iu, ['fault']],
			[/\bpick\b/iu, ['door']],
			[/\boversize file\b/iu, ['restriction', 'oversize']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(hover, 'intake-10'), chart).map(({ detail }) => detail),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(hover, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(hover, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(
			scanMatrixSilent(
				dropMatrixRow(admission, 'intake-23'),
				[...picks, ...drops, ...pastes],
				'answer',
			),
		).toHaveLength(9)
		expect(
			scanMatrix(appendMatrixConflict(order, 'intake-29', 'leads', 'size')).map(({ rule }) => rule),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(admission, 'fault', [...faults, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				order,
				batches.filter(({ restriction }) => restriction !== 'malformed'),
			).map(({ id }) => id),
		).toStrictEqual(['intake-29'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'intake-28', 'A pick beyond the count is refused.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['intake-28'])
	})

	it('proves attach.md batches, requests, controls, resets, focus, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'attach')
		const batches = filterMatrixRows(matrix, (row) => row.section === 'Batches')
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Requests')
		const controls = filterMatrixRows(matrix, (row) => row.section === 'Removal controls')
		const resets = filterMatrixRows(matrix, (row) => row.section === 'Form resets')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Focus after a removal')
		const flags = [true, false]
		const offers = buildMatrixSubjects({
			verdict: ['accepted', 'refused', 'vetoed', 'empty'],
			door: ['picker', 'drop'],
			multiple: ['kept', 'absent', 'lost', 'folder'],
			room: ['free', 'passed'],
		}).filter(({ verdict, door }) => verdict !== 'empty' || door === 'picker')
		const faults = ['nothing', 'input', 'fieldset', 'destroyed']
		const asks = [
			...buildMatrixSubjects({ door: ['remove', 'clear', 'press', 'page'], fault: faults }),
			{ door: 'remove', fault: 'foreign' },
		]
		const blocks = buildMatrixSubjects({
			button: ['remove', 'page'],
			block: ['input', 'host', 'inner'],
			moment: ['adopted', 'later'],
			phase: ['blocked', 'released'],
		})
		const steps = [
			'nothing',
			'read',
			'remove',
			'clear',
			'press',
			'refused',
			'pick',
			'drop',
			'picked',
			'again',
			'destroy',
		]
		const returns = [
			...buildMatrixSubjects({
				reset: ['allowed', 'bound', 'prevented'],
				step: steps,
				enabled: [true],
			}),
			...buildMatrixSubjects({
				reset: ['allowed', 'bound', 'prevented'],
				step: ['nothing', 'read'],
				enabled: [false],
			}),
		]
		const removals = buildMatrixSubjects({
			seat: ['removed', 'other', 'page'],
			next: flags,
			twin: flags,
		}).filter(({ next, twin }) => next === true || twin === false)
		expect(
			scanMatrixUnlisted(batches, 'multiple', ['kept', 'absent', 'lost', 'folder']),
		).toStrictEqual([])
		expect(
			scanMatrixUnlisted(requests, 'door', ['remove', 'clear', 'press', 'page']),
		).toStrictEqual([])
		expect(scanMatrixUnlisted(requests, 'fault', [...faults, 'foreign'])).toStrictEqual([])
		expect(scanMatrixUnlisted(controls, 'button', ['remove', 'page'])).toStrictEqual([])
		expect(scanMatrixUnlisted(controls, 'phase', ['blocked', 'released'])).toStrictEqual([])
		expect(scanMatrixUnlisted(resets, 'step', steps)).toStrictEqual([])
		expect(scanMatrixUnlisted(focus, 'seat', ['removed', 'other', 'page'])).toStrictEqual([])
		for (const key of ['retained', 'error'])
			expect(scanMatrixSilent(batches, offers, key)).toStrictEqual([])
		expect(scanMatrixSilent(requests, asks, 'answer')).toStrictEqual([])
		expect(scanMatrixSilent(controls, blocks, 'control')).toStrictEqual([])
		expect(scanMatrixSilent(resets, returns, 'files')).toStrictEqual([])
		expect(scanMatrixSilent(focus, removals, 'lands')).toStrictEqual([])
		expect(scanMatrixIdle(batches, offers)).toStrictEqual([])
		expect(scanMatrixIdle(requests, asks)).toStrictEqual([])
		expect(scanMatrixIdle(controls, blocks)).toStrictEqual([])
		expect(scanMatrixIdle(resets, returns)).toStrictEqual([])
		expect(scanMatrixIdle(focus, removals)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bmultiple\b/iu, ['multiple']],
			[/\bretained limit\b/iu, ['room']],
			[/\ballowed reset\b/iu, ['reset']],
			[/\bprevented reset\b/iu, ['reset']],
			[/\b(?:blocked|released) input\b/iu, ['phase']],
			[/\bnext row\b/iu, ['next']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(scanMatrixSilent(dropMatrixRow(requests, 'attach-25'), asks, 'answer')).toHaveLength(
			faults.length,
		)
		expect(scanMatrixSilent(dropMatrixRow(controls, 'attach-26'), blocks, 'control')).toHaveLength(
			12,
		)
		expect(
			scanMatrixSilent(dropMatrixRow(resets, 'attach-13'), returns, 'files').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrix(appendMatrixConflict(batches, 'attach-4', 'error', 'limit')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(resets, 'step', [...steps, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				requests,
				asks.filter(({ fault }) => fault !== 'foreign'),
			).map(({ id }) => id),
		).toStrictEqual(['attach-8'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'attach-20', 'The input follows an allowed reset.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['attach-20'])
	})

	it('proves regain.md focus places, targets, outcomes, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'regain')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Focus return')
		const seats = ['inside', 'elsewhere', 'body', 'moved']
		const targets = ['found', 'empty', 'throws', 'selector', 'element', 'nothing']
		const pairs = buildMatrixSubjects({ seat: seats, target: targets })
		expect(focus.rows).toHaveLength(pairs.length)
		expect(scanMatrixUnlisted(focus, 'seat', seats)).toStrictEqual([])
		expect(scanMatrixUnlisted(focus, 'target', targets)).toStrictEqual([])
		for (const key of ['lands', 'error'])
			expect(scanMatrixSilent(focus, pairs, key)).toStrictEqual([])
		expect(scanMatrixIdle(focus, pairs)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bfade\b/iu, ['seat']],
			[/\bselector\b/iu, ['target']],
			[/\belement\b/iu, ['target']],
			[/\bthrows\b/iu, ['target']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(scanMatrixSilent(dropMatrixRow(focus, 'regain-3'), pairs, 'lands')).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(focus, 'regain-1', 'lands', 'body')).map(({ rule }) => rule),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(focus, 'target', [...targets, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				focus,
				pairs.filter(({ seat, target }) => seat !== 'moved' || target !== 'throws'),
			).map(({ id }) => id),
		).toStrictEqual(['regain-21'])
	})

	it('proves return.md focus order, seats, targets, openers, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'return')
		const order = filterMatrixRows(matrix, (row) => row.section === 'Order')
		const seats = ['inside', 'elsewhere']
		const targets = ['found', 'empty', 'refused', 'throws', 'absent']
		const openers = ['stands', 'gone']
		const subjects = [
			...buildMatrixSubjects({ seat: ['inside'], target: targets, opener: ['stands'] }),
			{ seat: 'inside', target: 'empty', opener: 'gone' },
			...buildMatrixSubjects({ seat: ['elsewhere'], target: ['found'], opener: openers }),
		]
		expect(order.rows).toHaveLength(6)
		expect(scanMatrixUnlisted(order, 'seat', seats)).toStrictEqual([])
		expect(scanMatrixUnlisted(order, 'target', targets)).toStrictEqual([])
		expect(scanMatrixUnlisted(order, 'opener', openers)).toStrictEqual([])
		for (const key of ['lands', 'error'])
			expect(scanMatrixSilent(order, subjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(order, subjects)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bgone opener\b/iu, ['opener']],
			[/\bthrows\b/iu, ['target']],
			[/\boutside the surface\b/iu, ['seat']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(scanMatrixSilent(dropMatrixRow(order, 'return-3'), subjects, 'lands')).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(order, 'return-1', 'lands', 'opener')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(order, 'target', [...targets, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				order,
				subjects.filter(({ seat }) => seat !== 'elsewhere'),
			).map(({ id }) => id),
		).toStrictEqual(['return-6'])
	})

	it('proves form.md feedback, summary, render order, reserved line, dirtiness transitions, departure, impossible pairs, document source, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'form')
		const feedback = filterMatrixRows(matrix, (row) => row.section === 'Feedback')
		const summary = filterMatrixRows(matrix, (row) => row.section === 'Summary')
		const order = filterMatrixRows(matrix, (row) => row.section === 'Render order')
		const reserved = filterMatrixRows(matrix, (row) => row.section === 'Reserved line')
		const dirtiness = filterMatrixRows(matrix, (row) => row.section === 'Dirtiness transitions')
		const departure = filterMatrixRows(matrix, (row) => row.section === 'Departure')
		const impossible = filterMatrixRows(matrix, (row) => row.section === 'Impossible pairs')
		const ownership = filterMatrixRows(matrix, (row) => row.section === 'Document source')
		const sentence = filterMatrixRows(matrix, (row) => row.section === 'Feedback host sentence')
		const ink = filterMatrixRows(matrix, (row) => row.section === 'Feedback ink')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Outside refusal focus')
		const refusalEvent = filterMatrixRows(matrix, (row) => row.section === 'Refusal event')
		const refusals = [
			...['idle', 'rule', 'native', 'rule-and-native'],
			...['custom-or-invalidate', 'rule-plus-custom', 'custom-validity'],
		]
		const sentences = [
			...buildMatrixSubjects({
				host: ['sentence'],
				engine: ['live'],
				document: ['read'],
				field: refusals,
			}),
			...buildMatrixSubjects({
				host: ['empty'],
				engine: ['live'],
				document: ['read', 'passed'],
				field: refusals.filter((name) => name !== 'idle'),
			}),
			...buildMatrixSubjects({
				host: ['empty'],
				engine: ['live'],
				document: ['passed-message'],
				field: ['rule', 'native', 'rule-and-native'],
			}),
			{ host: 'sentence', engine: 'absent', document: 'absent', field: 'idle' },
			{ host: 'sentence', engine: 'live', document: 'passed', field: 'idle' },
			{ host: 'sentence', engine: 'ended', document: 'read', field: 'idle' },
		]
		const flags = [true, false]
		const last = ['nothing', 'type', 'blur', 'submit', 'reset']
		const faults = ['nothing', 'rule', 'native', 'external']
		const acts = [
			'blur',
			'submit',
			'server-refuse',
			'server-accept',
			'server-abort',
			'edit-after-settle',
			'duplicate',
			'defer-blur',
			'defer-submit',
			'clear',
			'reset',
			'blur-after-clear',
			'destroy',
		]
		const authored = ['hidden', 'shown', 'level']
		const listeners = ['binding', 'adapter']
		const states = ['clean', 'dirty', 'sent', 'destroyed']
		const events = [
			...['edit', 'revert', 'submit', 'accept', 'abort'],
			...['clear', 'reset', 'disable', 'enable', 'destroy'],
		]
		const chart = { states, events, initial: ['clean'], terminal: ['destroyed'] }
		const cells = buildMatrixSubjects({ from: states, event: events })
		const fields = buildMatrixSubjects({ last, fault: faults, disabled: flags })
		const summaries = [
			...buildMatrixSubjects({
				act: [
					'blur',
					'submit',
					'server-abort',
					'edit-after-settle',
					'duplicate',
					'defer-blur',
					'defer-submit',
					'blur-after-clear',
					'destroy',
				],
				list: ['empty', 'items'],
				authored,
			}),
			...buildMatrixSubjects({ act: ['server-refuse'], list: ['items'], authored }),
			...buildMatrixSubjects({
				act: ['server-accept', 'clear', 'reset'],
				list: ['empty'],
				authored,
			}),
		]
		const renders = buildMatrixSubjects({
			listener: listeners,
			act: ['blur', 'submit', 'server-refuse'],
		})
		const impossibleSubjects = [
			{ act: 'server-refuse', list: 'empty', listener: 'adapter' },
			{ act: 'server-accept', list: 'items', listener: 'adapter' },
			{ act: 'clear', list: 'items', listener: 'adapter' },
			{ act: 'reset', list: 'items', listener: 'adapter' },
			{ act: 'submit', list: 'items', listener: 'binding' },
		]
		const lines = buildMatrixSubjects({ reserve: flags, shown: flags })
		const leaves = buildMatrixSubjects({ guard: flags, from: [...states, 'ended', 'settled'] })
		const sources = ['absent', 'document', 'resolver-document', 'resolver-absent']
		const markups = ['valid', 'invalid']
		const options = ['valid', 'invalid']
		const paths = ['factory', 'plugin']
		const documents = buildMatrixSubjects({
			source: sources,
			markup: markups,
			options,
			path: paths,
		})
		const feedbacks = ['invalid', 'valid']
		const scopes = ['field', 'more', 'excluded', 'plain']
		const packs = ['default', 'onehalf', 'highcontrast']
		const inks = buildMatrixSubjects({ feedback: feedbacks, scope: scopes, pack: packs })
		expect(scanMatrixUnlisted(ink, 'feedback', feedbacks)).toStrictEqual([])
		expect(scanMatrixUnlisted(ink, 'scope', scopes)).toStrictEqual([])
		expect(scanMatrixUnlisted(ink, 'pack', packs)).toStrictEqual([])
		for (const key of ['ink', 'bar']) expect(scanMatrixSilent(ink, inks, key)).toStrictEqual([])
		expect(scanMatrixIdle(ink, inks)).toStrictEqual([])
		const seats = ['submit', 'body', 'field']
		const focusSubjects = buildMatrixSubjects({ seat: seats })
		const triggers = [
			'submit-schema',
			'submit-native',
			'submit-both',
			'submit-summary',
			'submit-repeat',
			'submit-undeclared',
			'outside-refuse',
			'submit-valid',
			'submit-pending',
			'submit-canceled',
			'outside-abort',
			'outside-overtaken',
			'blur',
			'reset',
			'accept',
			'invalidate-idle',
		]
		const refusalSubjects = buildMatrixSubjects({ trigger: triggers, engine: ['live', 'ended'] })
		expect(matrix.rows).toHaveLength(79)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(focus, 'seat', seats)).toStrictEqual([])
		expect(scanMatrixSilent(focus, focusSubjects, 'focus')).toStrictEqual([])
		expect(scanMatrixIdle(focus, focusSubjects)).toStrictEqual([])
		expect(scanMatrixUnlisted(refusalEvent, 'trigger', triggers)).toStrictEqual([])
		expect(scanMatrixUnlisted(refusalEvent, 'engine', ['live', 'ended'])).toStrictEqual([])
		for (const key of ['refusal', 'names', 'timing'])
			expect(scanMatrixSilent(refusalEvent, refusalSubjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(refusalEvent, refusalSubjects)).toStrictEqual([])
		expect(scanMatrixUnlisted(sentence, 'host', ['sentence', 'empty'])).toStrictEqual([])
		expect(scanMatrixUnlisted(sentence, 'engine', ['absent', 'live', 'ended'])).toStrictEqual([])
		expect(scanMatrixUnlisted(sentence, 'field', refusals)).toStrictEqual([])
		for (const key of ['holds', 'words'])
			expect(scanMatrixSilent(sentence, sentences, key)).toStrictEqual([])
		expect(scanMatrixIdle(sentence, sentences)).toStrictEqual([])
		expect(scanMatrixTransitions(dirtiness, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(dirtiness, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(dirtiness, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(feedback, 'last', last)).toStrictEqual([])
		expect(scanMatrixUnlisted(summary, 'act', acts)).toStrictEqual([])
		expect(scanMatrixUnlisted(summary, 'authored', authored)).toStrictEqual([])
		expect(scanMatrixUnlisted(order, 'listener', listeners)).toStrictEqual([])
		expect(scanMatrixUnlisted(ownership, 'source', sources)).toStrictEqual([])
		expect(scanMatrixUnlisted(ownership, 'markup', markups)).toStrictEqual([])
		expect(scanMatrixUnlisted(ownership, 'options', options)).toStrictEqual([])
		expect(scanMatrixUnlisted(ownership, 'path', paths)).toStrictEqual([])
		for (const key of ['control', 'message', 'alert'])
			expect(scanMatrixSilent(feedback, fields, key)).toStrictEqual([])
		expect(scanMatrixSilent(summary, summaries, 'summary')).toStrictEqual([])
		expect(scanMatrixSilent(order, renders, 'reads')).toStrictEqual([])
		for (const key of ['slot', 'line'])
			expect(scanMatrixSilent(reserved, lines, key)).toStrictEqual([])
		for (const key of ['to', 'note', 'mark'])
			expect(scanMatrixSilent(dirtiness, cells, key)).toStrictEqual([])
		expect(scanMatrixSilent(departure, leaves, 'leave')).toStrictEqual([])
		expect(scanMatrixSilent(impossible, impossibleSubjects, 'ruling')).toStrictEqual([])
		for (const key of ['owner', 'outcome'])
			expect(scanMatrixSilent(ownership, documents, key)).toStrictEqual([])
		expect(scanMatrixIdle(feedback, fields)).toStrictEqual([])
		expect(scanMatrixIdle(summary, summaries)).toStrictEqual([])
		expect(scanMatrixIdle(order, renders)).toStrictEqual([])
		expect(scanMatrixIdle(reserved, lines)).toStrictEqual([])
		expect(scanMatrixIdle(dirtiness, cells)).toStrictEqual([])
		expect(scanMatrixIdle(departure, leaves)).toStrictEqual([])
		expect(scanMatrixIdle(impossible, impossibleSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(ownership, documents)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bdisabled field\b/iu, ['disabled']],
			[/\bafter a blur\b/iu, ['last']],
			[/\breserved destination\b/iu, ['reserve']],
			[/\breceipt\b/iu, ['from', 'event']],
			[/\bguard option\b/iu, ['guard']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(dirtiness, 'form-14'), chart).map(({ detail }) => detail),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(dirtiness, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(dirtiness, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(scanMatrixSilent(dropMatrixRow(feedback, 'form-1'), fields, 'message')).toHaveLength(3)
		expect(scanMatrixSilent(dropMatrixRow(feedback, 'form-22'), fields, 'alert')).toHaveLength(3)
		expect(scanMatrixSilent(dropMatrixRow(summary, 'form-24'), summaries, 'summary')).toHaveLength(
			6,
		)
		expect(scanMatrixSilent(dropMatrixRow(order, 'form-34'), renders, 'reads')).toHaveLength(3)
		expect(
			scanMatrixSilent(dropMatrixRow(impossible, 'form-35'), impossibleSubjects, 'ruling'),
		).toHaveLength(1)
		expect(
			scanMatrixSilent(dropMatrixRow(ownership, 'form-41'), documents, 'outcome'),
		).toHaveLength(2)
		expect(
			scanMatrixSilent(dropMatrixRow(ownership, 'form-44'), documents, 'outcome'),
		).toHaveLength(8)
		expect(scanMatrixSilent(dropMatrixRow(ink, 'form-58'), inks, 'ink')).toHaveLength(12)
		expect(scanMatrixSilent(dropMatrixRow(focus, 'form-63'), focusSubjects, 'focus')).toHaveLength(
			1,
		)
		expect(
			scanMatrixSilent(dropMatrixRow(refusalEvent, 'form-68'), refusalSubjects, 'refusal'),
		).toHaveLength(1)
		expect(
			scanMatrixSilent(dropMatrixRow(refusalEvent, 'form-72'), refusalSubjects, 'timing'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(feedback, 'form-4', 'message', 'shown')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(dirtiness, 'event', [...events, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				departure,
				leaves.filter(({ guard }) => guard === true),
			).map(({ id }) => id),
		).toStrictEqual(['form-20'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'form-7', 'A disabled field takes no space.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['form-7'])
	})

	it('proves mode.md command routing, pressed projection, impossible pairs, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'mode')
		const routing = filterMatrixRows(matrix, (row) => row.section === 'Command routing')
		const projection = filterMatrixRows(matrix, (row) => row.section === 'Pressed projection')
		const impossible = filterMatrixRows(matrix, (row) => row.section === 'Impossible pairs')
		const hosts = ['root', 'inner']
		const creations = ['plugin', 'factory']
		const routeButtons = ['match', 'other', 'unknown', 'disabled', 'aria-disabled', 'option']
		const projectButtons = ['match', 'other', 'unknown', 'option']
		const choices = ['light', 'dark', 'system']
		const phases = ['constructed', 'changed', 'added', 'destroyed']
		const authored = ['absent', 'pressed', 'unpressed']
		const clicks = buildMatrixSubjects({
			host: hosts,
			creation: creations,
			button: routeButtons,
		})
		const projections = buildMatrixSubjects({
			host: hosts,
			phase: phases,
			choice: choices,
			button: projectButtons,
			authored,
		})
		const impossibleSubjects = [
			{ host: 'unnamed', creation: 'plugin', phase: 'constructed', button: 'match' },
			{ host: 'inner', creation: 'plugin', phase: 'constructed', button: 'bare' },
			{ host: 'inner', creation: 'plugin', phase: 'constructed', button: 'unknown' },
			{ host: 'root', creation: 'factory', phase: 'unmounted', button: 'match' },
			{ host: 'inner', creation: 'plugin', phase: 'constructed', button: 'option' },
		]
		expect(matrix.rows).toHaveLength(15)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(routing, 'host', hosts)).toStrictEqual([])
		expect(scanMatrixUnlisted(routing, 'creation', creations)).toStrictEqual([])
		expect(scanMatrixUnlisted(routing, 'button', routeButtons)).toStrictEqual([])
		expect(scanMatrixUnlisted(projection, 'phase', phases)).toStrictEqual([])
		expect(scanMatrixUnlisted(projection, 'choice', choices)).toStrictEqual([])
		expect(scanMatrixUnlisted(projection, 'button', projectButtons)).toStrictEqual([])
		expect(scanMatrixUnlisted(projection, 'authored', authored)).toStrictEqual([])
		expect(scanMatrixSilent(routing, clicks, 'routes')).toStrictEqual([])
		for (const key of ['pressed', 'active'])
			expect(scanMatrixSilent(projection, projections, key)).toStrictEqual([])
		expect(scanMatrixSilent(impossible, impossibleSubjects, 'ruling')).toStrictEqual([])
		expect(scanMatrixIdle(routing, clicks)).toStrictEqual([])
		expect(scanMatrixIdle(projection, projections)).toStrictEqual([])
		expect(scanMatrixIdle(impossible, impossibleSubjects)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bunknown value\b/iu, ['button']],
			[/\brole="option"/iu, ['button']],
			[/\bwithout `createVeneerModePlugin`/iu, ['creation']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(routing, 'mode-2'), clicks, 'routes')).toHaveLength(2)
		expect(
			scanMatrixSilent(dropMatrixRow(projection, 'mode-5'), projections, 'pressed'),
		).toHaveLength(54)
		expect(
			scanMatrixSilent(dropMatrixRow(impossible, 'mode-11'), impossibleSubjects, 'ruling'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(routing, 'mode-2', 'routes', 'selects')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(routing, 'button', [...routeButtons, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'mode-5', 'Without `createVeneerModePlugin`, nothing projects.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['mode-5'])
	})

	it('proves table.md detail transitions, page presses, panels, sorts, marks, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'table')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Detail transitions')
		const pages = filterMatrixRows(matrix, (row) => row.section === 'Page presses')
		const several = filterMatrixRows(matrix, (row) => row.section === 'Several panels')
		const sorts = filterMatrixRows(matrix, (row) => row.section === 'Sort requests')
		const marks = filterMatrixRows(matrix, (row) => row.section === 'Selection marks')
		const empties = filterMatrixRows(matrix, (row) => row.section === 'Empty parts')
		const folds = filterMatrixRows(matrix, (row) => row.section === 'Empty fold')
		const rewinds = filterMatrixRows(matrix, (row) => row.section === 'Scroll rewind')
		const states = ['closed', 'opening', 'open', 'closing', 'destroyed']
		const events = ['press', 'vetoed', 'clear', 'settle', 'filter', 'destroy']
		const chart = { states, events, initial: ['closed'], terminal: ['destroyed'] }
		const cells = buildMatrixSubjects({ from: states, event: events })
		const presses = buildMatrixSubjects({
			row: ['closed', 'opening', 'open', 'closing'],
			others: ['closed', 'open'],
		})
		const acts = ['hides', 'vetoes', 'leaving', 'opening', 'hidden']
		const pairs = buildMatrixSubjects({ first: acts, second: acts })
		const verdicts = ['allowed', 'native', 'vetoed', 'destroyed']
		const requests = buildMatrixSubjects({ verdict: verdicts })
		const rows = buildMatrixSubjects({
			selected: [true, false],
			view: ['shown', 'sorted', 'returned', 'destroyed'],
		})
		const places = ['table', 'scope', 'apart', 'nested', 'foreign']
		const counts = ['zero', 'rows', 'past', 'destroyed']
		const parts = buildMatrixSubjects({
			place: places,
			count: counts,
			authored: ['hidden', 'shown'],
		})
		const holders = ['tbody', 'tfoot', 'absent']
		const folded = buildMatrixSubjects({ holder: holders, visible: [true, false] })
		const causes = ['first', 'page', 'filter', 'order', 'same', 'edit', 'select', 'destroy']
		const scrollers = ['block', 'document', 'plain']
		const views = buildMatrixSubjects({ cause: causes, scroller: scrollers })
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(several, 'first', acts)).toStrictEqual([])
		expect(scanMatrixUnlisted(several, 'second', acts)).toStrictEqual([])
		expect(scanMatrixUnlisted(sorts, 'verdict', verdicts)).toStrictEqual([])
		expect(scanMatrixUnlisted(empties, 'place', places)).toStrictEqual([])
		expect(scanMatrixUnlisted(empties, 'count', counts)).toStrictEqual([])
		expect(scanMatrixUnlisted(folds, 'holder', holders)).toStrictEqual([])
		expect(scanMatrixUnlisted(rewinds, 'cause', causes)).toStrictEqual([])
		expect(scanMatrixUnlisted(rewinds, 'scroller', scrollers)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(pages, presses, 'panel')).toStrictEqual([])
		expect(scanMatrixSilent(several, pairs, 'key')).toStrictEqual([])
		for (const key of ['asked', 'order'])
			expect(scanMatrixSilent(sorts, requests, key)).toStrictEqual([])
		expect(scanMatrixSilent(marks, rows, 'mark')).toStrictEqual([])
		expect(scanMatrixSilent(empties, parts, 'empty')).toStrictEqual([])
		for (const key of ['fold', 'caption'])
			expect(scanMatrixSilent(folds, folded, key)).toStrictEqual([])
		for (const key of ['block', 'inline', 'focus'])
			expect(scanMatrixSilent(rewinds, views, key)).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(pages, presses)).toStrictEqual([])
		expect(scanMatrixIdle(several, pairs)).toStrictEqual([])
		expect(scanMatrixIdle(sorts, requests)).toStrictEqual([])
		expect(scanMatrixIdle(marks, rows)).toStrictEqual([])
		expect(scanMatrixIdle(empties, parts)).toStrictEqual([])
		expect(scanMatrixIdle(folds, folded)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(empties, 'table-30'), parts, 'empty')).toHaveLength(4)
		expect(scanMatrixSilent(dropMatrixRow(folds, 'table-36'), folded, 'fold')).toHaveLength(2)
		expect(scanMatrixIdle(rewinds, views)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(rewinds, 'table-39'), views, 'block')).toHaveLength(3)
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bin transition\b/iu, ['from', 'row']],
			[/\bvetoed (?:hide|request)\b/iu, ['event', 'verdict']],
			[/\blast panel\b/iu, ['first', 'second']],
			[/\b(?:un)?selected row\b/iu, ['selected']],
			[/\bclosed row on the page\b/iu, ['row', 'others']],
			[/\b(?:block|document) scroller\b/iu, ['scroller']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'table-7'), chart).map(({ detail }) => detail),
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
		expect(scanMatrixSilent(dropMatrixRow(several, 'table-20'), pairs, 'key')).toHaveLength(2)
		expect(
			scanMatrix(appendMatrixConflict(several, 'table-17', 'key', 'cleared')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(sorts, 'verdict', [...verdicts, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				pages,
				presses.filter(({ row }) => row !== 'closing'),
			).map(({ id }) => id),
		).toStrictEqual(['table-16'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'table-23', 'An allowed request keeps the selected row.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['table-23'])
	})

	it('proves confirm.md transitions, presses, Escape, window, teardown, kept paint and output, guarded closes, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'confirm')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const presses = filterMatrixRows(matrix, (row) => row.section === 'Presses')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Escape')
		const windows = filterMatrixRows(matrix, (row) => row.section === 'Window')
		const teardown = filterMatrixRows(matrix, (row) => row.section === 'Destroy inside a handler')
		const paint = filterMatrixRows(matrix, (row) => row.section === 'Kept paint')
		const output = filterMatrixRows(matrix, (row) => row.section === 'Kept output')
		const guarded = filterMatrixRows(matrix, (row) => row.section === 'Guarded close')
		const guardedPress = filterMatrixRows(matrix, (row) => row.section === 'Guarded host press')
		const flags = [true, false]
		const states = ['resting', 'armed', 'destroyed']
		const events = ['press', 'run', 'repeat', 'escape', 'leave', 'elapse', 'destroy']
		const verdicts = ['accepts', 'declines', 'throws']
		const guards = ['nothing', 'composing', 'prevented']
		const durations = ['positive', 'zero', 'infinite', 'huge']
		const hooks = ['when', 'describe', 'arm', 'disarm']
		const variants = [
			'fill',
			'outline',
			'body',
			'link',
			'danger',
			'outline-danger',
			'plain',
			'unknown',
			'bare',
		]
		const endings = ['press', 'elapse', 'leave', 'escape', 'destroy']
		const outputs = ['absent', 'one', 'several', 'shared-click']
		const wordings = ['sentence', 'absent', 'empty', 'throws']
		const surfaces = [
			'modal',
			'offcanvas',
			'responsive-drawer',
			'responsive-inline',
			'nested-modal',
		]
		const routes = ['escape', 'backdrop', 'static-backdrop', 'other', 'hide', 'resize']
		const hosts = ['resting', 'armed', 'disabled', 'inert', 'hidden', 'destroyed']
		const pressKinds = ['click', 'script', 'enter', 'space', 'run']
		const axes = { disabled: flags, verdict: verdicts }
		const chart = {
			states,
			events,
			initial: ['resting'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const live = ['resting', 'armed']
		const clicks = buildMatrixSubjects({ from: live, event: ['press', 'run', 'repeat'], ...axes })
		const escapes = buildMatrixSubjects({ from: live, disabled: flags, guard: guards })
		const lasting = buildMatrixSubjects({ duration: durations })
		const ends = buildMatrixSubjects({ during: hooks })
		const paints = buildMatrixSubjects({
			kept: ['off', 'option', 'markup'],
			variant: variants,
			edited: flags,
			ending: endings,
		})
		const sentences = buildMatrixSubjects({
			kept: ['off', 'option', 'markup'],
			output: outputs,
			toned: ['off', 'ancestor', 'self'],
			wording: wordings,
			written: flags,
			ending: endings,
		})
		const closes = [
			...buildMatrixSubjects({
				guarded: ['off', 'option', 'markup'],
				surface: ['modal', 'offcanvas', 'responsive-drawer'],
				route: ['escape', 'backdrop', 'static-backdrop', 'other', 'hide'],
				host: hosts,
				verdict: verdicts,
			}),
			...buildMatrixSubjects({
				guarded: ['off', 'option', 'markup'],
				surface: ['nested-modal'],
				route: ['hide'],
				host: hosts,
				verdict: verdicts,
			}),
			...buildMatrixSubjects({
				guarded: ['off', 'option', 'markup'],
				surface: ['responsive-inline'],
				route: ['resize'],
				host: ['resting', 'disabled', 'inert', 'hidden', 'destroyed'],
				verdict: verdicts,
			}),
		]
		const hostPresses = buildMatrixSubjects({
			from: live,
			surface: ['modal', 'offcanvas'],
			'press-kind': pressKinds,
			peers: ['one', 'two'],
			verdict: verdicts,
		})
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(presses, 'verdict', verdicts)).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'guard', guards)).toStrictEqual([])
		expect(scanMatrixUnlisted(windows, 'duration', durations)).toStrictEqual([])
		expect(scanMatrixUnlisted(teardown, 'during', hooks)).toStrictEqual([])
		expect(scanMatrixUnlisted(paint, 'variant', variants)).toStrictEqual([])
		expect(scanMatrixUnlisted(paint, 'ending', endings)).toStrictEqual([])
		expect(scanMatrixUnlisted(output, 'output', outputs)).toStrictEqual([])
		expect(scanMatrixUnlisted(output, 'wording', wordings)).toStrictEqual([])
		expect(scanMatrixUnlisted(guarded, 'surface', surfaces)).toStrictEqual([])
		expect(scanMatrixUnlisted(guarded, 'route', routes)).toStrictEqual([])
		expect(scanMatrixUnlisted(guarded, 'host', hosts)).toStrictEqual([])
		expect(scanMatrixUnlisted(guardedPress, 'press-kind', pressKinds)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		for (const key of ['page', 'native'])
			expect(scanMatrixSilent(presses, clicks, key)).toStrictEqual([])
		for (const key of ['label', 'default', 'reaches'])
			expect(scanMatrixSilent(keys, escapes, key)).toStrictEqual([])
		expect(scanMatrixSilent(windows, lasting, 'window')).toStrictEqual([])
		for (const key of ['leaves', 'press'])
			expect(scanMatrixSilent(teardown, ends, key)).toStrictEqual([])
		for (const key of ['armed-paint', 'after-paint'])
			expect(scanMatrixSilent(paint, paints, key)).toStrictEqual([])
		for (const key of ['output-armed', 'tone-armed', 'output-after', 'tone-after'])
			expect(scanMatrixSilent(output, sentences, key)).toStrictEqual([])
		for (const key of ['closes', 'host-after'])
			expect(scanMatrixSilent(guarded, closes, key)).toStrictEqual([])
		for (const key of ['press-closes', 'press-host'])
			expect(scanMatrixSilent(guardedPress, hostPresses, key)).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(presses, clicks)).toStrictEqual([])
		expect(scanMatrixIdle(keys, escapes)).toStrictEqual([])
		expect(scanMatrixIdle(windows, lasting)).toStrictEqual([])
		expect(scanMatrixIdle(teardown, ends)).toStrictEqual([])
		expect(scanMatrixIdle(paint, paints)).toStrictEqual([])
		expect(scanMatrixIdle(output, sentences)).toStrictEqual([])
		expect(scanMatrixIdle(guarded, closes)).toStrictEqual([])
		expect(scanMatrixIdle(guardedPress, hostPresses)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bdisabled button\b/iu, ['disabled']],
			[/\bcomposition\b/iu, ['guard']],
			[/\blistener prevented\b/iu, ['guard']],
			[/\binside a click run\b/iu, ['event']],
			[/\bresting button\b/iu, ['from', 'disabled']],
			[/\bgate destroyed\b/iu, ['during']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'confirm-9'), chart).map(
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
		expect(scanMatrixSilent(dropMatrixRow(keys, 'confirm-20'), escapes, 'label')).toHaveLength(2)
		expect(
			scanMatrixSilent(dropMatrixRow(paint, 'confirm-32'), paints, 'armed-paint').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrixSilent(dropMatrixRow(output, 'confirm-41'), sentences, 'tone-armed').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrixSilent(dropMatrixRow(guarded, 'confirm-56'), closes, 'closes').length,
		).toBeGreaterThan(0)
		expect(
			scanMatrixSilent(dropMatrixRow(guardedPress, 'confirm-64'), hostPresses, 'press-closes')
				.length,
		).toBeGreaterThan(0)
		expect(
			scanMatrix(appendMatrixConflict(presses, 'confirm-16', 'page', 'acts')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(teardown, 'during', [...hooks, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				windows,
				lasting.filter(({ duration }) => duration !== 'positive'),
			).map(({ id }) => id),
		).toStrictEqual(['confirm-23'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'confirm-23', 'A disabled button disarms.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['confirm-23'])
	})

	it('proves playground.md transitions, state line, controls, color, script part, copies, focus, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'playground')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const line = filterMatrixRows(matrix, (row) => row.section === 'State line')
		const controls = filterMatrixRows(matrix, (row) => row.section === 'Controls')
		const color = filterMatrixRows(matrix, (row) => row.section === 'Color')
		const script = filterMatrixRows(matrix, (row) => row.section === 'Script part')
		const copy = filterMatrixRows(matrix, (row) => row.section === 'Copy')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Focus')
		const order = filterMatrixRows(matrix, (row) => row.section === 'Finding order')
		const states = ['authored', 'waiting', 'edited', 'faulty', 'destroyed']
		const events = ['type', 'settle', 'reset', 'destroy']
		const texts = ['same', 'clean', 'fault']
		const ranks = ['removed', 'tag', 'id', 'class', 'style', 'page']
		const findings = ['nothing', ...ranks]
		const views = ['unopened', 'open', 'closed', 'away']
		const axes = { text: texts, held: [true, false] }
		const chart = {
			states,
			events,
			initial: ['authored'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		// A pause that updates no example reads no finding, and an update always reads one.
		const words = [
			...buildMatrixSubjects({ event: ['type', 'reset', 'destroy'], ...axes }),
			...buildMatrixSubjects({ event: ['settle'], text: ['fault'], held: [true, false] }),
			...buildMatrixSubjects({ event: ['settle'], text: ['same'], held: [false] }),
		].map((subject) => ({ ...subject, finding: 'unread' }))
		const updates = [
			...buildMatrixSubjects({ event: ['settle'], text: ['clean'], held: [true, false] }),
			...buildMatrixSubjects({ event: ['settle'], text: ['same'], held: [true] }),
		].flatMap((subject) => findings.map((finding) => ({ ...subject, finding })))
		const lines = [...words, ...updates]
		const combinations = buildMatrixSubjects(axes)
		const panels = buildMatrixSubjects({ view: views })
		const flags = buildMatrixSubjects({ script: [true, false], view: views })
		const moves = [
			...buildMatrixSubjects({ holder: ['title'], change: ['open', 'come'] }),
			...buildMatrixSubjects({ holder: ['html', 'script'], change: ['leave'] }),
		]
		const presses = buildMatrixSubjects({ text: texts, button: ['code', 'script'] })
		const pairs = buildMatrixSubjects({ first: ranks, second: ranks }).filter(
			({ first, second }) => first !== second,
		)
		expect(scanMatrixSilent(order, pairs, 'leads')).toStrictEqual([])
		expect(scanMatrixIdle(order, pairs)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(order, 'playground-46'), pairs, 'leads')).toHaveLength(5)
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'text', texts)).toStrictEqual([])
		expect(scanMatrixUnlisted(line, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(line, 'finding', [...findings, 'unread'])).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(line, lines, 'words')).toStrictEqual([])
		for (const key of ['reset', 'runs'])
			expect(scanMatrixSilent(controls, combinations, key)).toStrictEqual([])
		expect(scanMatrixSilent(color, panels, 'ink')).toStrictEqual([])
		for (const key of ['parts', 'title'])
			expect(scanMatrixSilent(script, flags, key)).toStrictEqual([])
		expect(scanMatrixSilent(focus, moves, 'focus')).toStrictEqual([])
		expect(scanMatrixSilent(copy, presses, 'copies')).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(line, lines)).toStrictEqual([])
		expect(scanMatrixIdle(controls, combinations)).toStrictEqual([])
		expect(scanMatrixIdle(color, panels)).toStrictEqual([])
		expect(scanMatrixIdle(script, flags)).toStrictEqual([])
		expect(scanMatrixIdle(copy, presses)).toStrictEqual([])
		expect(scanMatrixIdle(focus, moves)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\btakes? back\b/iu, ['text']],
			[/\bhalf-typed\b/iu, ['text', 'from']],
			[/\bheld (?:example|edit)\b/iu, ['held', 'from']],
			[/\bsettled phase\b/iu, ['from']],
			[/\bfirst opening\b/iu, ['view']],
			[/\bpage script\b/iu, ['finding']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'playground-2'), chart).map(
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
			scanMatrix(appendMatrixConflict(lifecycle, 'playground-2', 'to', 'edited')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(line, 'finding', [...findings, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(scanMatrixSilent(dropMatrixRow(line, 'playground-18'), lines, 'words')).toHaveLength(1)
		expect(
			scanMatrixSilent(dropMatrixRow(controls, 'playground-29'), combinations, 'reset'),
		).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(color, 'playground-32'), panels, 'ink')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(script, 'playground-35'), flags, 'title')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(focus, 'playground-42'), moves, 'focus')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(copy, 'playground-38'), presses, 'copies')).toHaveLength(
			3,
		)
		expect(
			scanMatrixIdle(
				line,
				lines.filter(({ finding }) => finding !== 'tag'),
			).map(({ id }) => id),
		).toStrictEqual(['playground-43'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'playground-32', 'A page script fills the layer.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['playground-32'])
	})

	it('proves script.md for every plugin the browser entry creates, every need of an example, and every kind of statement, beside planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'script')
		const families = filterMatrixRows(matrix, (row) => row.section === 'Families')
		const part = filterMatrixRows(matrix, (row) => row.section === 'Part')
		const statement = filterMatrixRows(matrix, (row) => row.section === 'Statement')
		// No example holds a sticky host, and no plugin starts a form, a table, or a color mode.
		const names = Array.from(
			readFileSync(join(WORKSPACE_ROOT, 'src/browser/plugins.ts'), 'utf8').matchAll(
				/^\t\tname: '(\w+)',$/gmu,
			),
			([, name = '']) => name,
		).filter((name) => !['sticky', 'form', 'table', 'mode'].includes(name))
		const listed = [...names, 'remote']
		const subjects = buildMatrixSubjects({ family: listed })
		const flags = [true, false]
		const needs = buildMatrixSubjects({ plugins: flags, class: flags })
		const kinds = [
			...buildMatrixSubjects({ gate: ['open'], hook: ['open'], fills: [false], binds: ['runs'] }),
			...buildMatrixSubjects({
				gate: ['held', 'absent'],
				hook: ['open', 'held', 'absent'],
				fills: flags,
				binds: ['runs'],
			}),
			...buildMatrixSubjects({ binds: ['read', 'unread'] }),
		]
		const member = filterMatrixRows(matrix, (row) => row.section === 'Member')
		const readers = buildMatrixSubjects({ reader: ['code', 'engine', 'absent'] })
		expect(names).toContain('collapse')
		expect(scanMatrixUnlisted(families, 'family', listed)).toStrictEqual([])
		for (const key of ['home', 'call'])
			expect(scanMatrixSilent(families, subjects, key)).toStrictEqual([])
		for (const key of ['head', 'scope', 'code', 'events', 'part'])
			expect(scanMatrixSilent(part, needs, key)).toStrictEqual([])
		expect(scanMatrixSilent(statement, kinds, 'stands')).toStrictEqual([])
		expect(scanMatrixIdle(families, subjects)).toStrictEqual([])
		expect(scanMatrixIdle(part, needs)).toStrictEqual([])
		expect(scanMatrixIdle(statement, kinds)).toStrictEqual([])
		expect(scanMatrixSilent(member, readers, 'lasts')).toStrictEqual([])
		expect(scanMatrixIdle(member, readers)).toStrictEqual([])

		expect(
			scanMatrixUnlisted(families, 'family', [...listed, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(scanMatrixSilent(dropMatrixRow(families, 'script-4'), subjects, 'call')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(part, 'script-7'), needs, 'part')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(statement, 'script-13'), kinds, 'stands')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(member, 'script-17'), readers, 'lasts')).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(part, 'script-6', 'part', 'absent')).map(({ rule }) => rule),
		).toContain('conflict')
	})

	it('proves closer.md single layers, stacked layers, Escape, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'closer')
		const single = filterMatrixRows(matrix, (row) => row.section === 'One layer')
		const stacked = filterMatrixRows(matrix, (row) => row.section === 'Two layers')
		const keyed = filterMatrixRows(matrix, (row) => row.section === 'Escape over two layers')
		const flags = [true, false]
		const answers = ['closes', 'refuses']
		const layers = [
			...buildMatrixSubjects({
				layer: ['modal', 'offcanvas'],
				keyboard: flags,
				backdrop: ['dimmed', 'static', 'none'],
				phase: ['showing', 'shown'],
				vetoed: flags,
			}),
			...buildMatrixSubjects({ layer: ['dropdown'], vetoed: flags }),
		]
		const pairs = buildMatrixSubjects({ upper: answers, sent: ['first', 'second'] })
		const keys = buildMatrixSubjects({ upper: answers, focus: ['first', 'second', 'page'] })
		expect(scanMatrixUnlisted(single, 'layer', ['modal', 'offcanvas', 'dropdown'])).toStrictEqual(
			[],
		)
		expect(scanMatrixUnlisted(stacked, 'upper', answers)).toStrictEqual([])
		expect(scanMatrixUnlisted(keyed, 'upper', answers)).toStrictEqual([])
		for (const key of ['to', 'told', 'watch'])
			expect(scanMatrixSilent(single, layers, key)).toStrictEqual([])
		for (const key of ['first', 'second']) {
			expect(scanMatrixSilent(stacked, pairs, key)).toStrictEqual([])
			expect(scanMatrixSilent(keyed, keys, key)).toStrictEqual([])
		}
		expect(scanMatrixIdle(single, layers)).toStrictEqual([])
		expect(scanMatrixIdle(stacked, pairs)).toStrictEqual([])
		expect(scanMatrixIdle(keyed, keys)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(single, 'closer-9'), layers, 'to')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(stacked, 'closer-11'), pairs, 'second')).toHaveLength(2)
		expect(
			scanMatrixUnlisted(single, 'layer', ['modal', 'offcanvas', 'dropdown', 'phantom']).map(
				({ id }) => id,
			),
		).toStrictEqual(['phantom'])
	})

	it('proves menu.md transitions, requests, origins, closes, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'menu')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Requests')
		const origins = filterMatrixRows(matrix, (row) => row.section === 'Origins')
		const closes = filterMatrixRows(matrix, (row) => row.section === 'Closes')
		const flags = [true, false]
		const states = ['idle', 'plain', 'session', 'armed', 'destroyed']
		const events = ['invoke', 'show', 'hide', 'item', 'escape', 'key', 'press', 'focus', 'destroy']
		const axes = { verdict: ['allowed', 'vetoed'] }
		const chart = {
			states,
			events,
			initial: ['idle'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const asks = buildMatrixSubjects({
			input: ['secondary', 'key'],
			menu: ['closed', 'open'],
			toggle: ['enabled', 'disabled'],
			...axes,
			items: flags,
		})
		const seats = ['control', 'owned', 'elsewhere']
		const holders = buildMatrixSubjects({ focused: seats, session: flags })
		const ways = ['escape', 'item', 'hide', 'toggle', 'page', 'tab']
		const guards = ['nothing', 'composing', 'prevented']
		const ends = buildMatrixSubjects({
			by: ways,
			guard: guards,
			seat: ['menu', 'toggle'],
			origin: ['live', 'lost'],
		}).filter(({ by, guard }) => by === 'escape' || guard === 'nothing')
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(origins, 'focused', seats)).toStrictEqual([])
		expect(scanMatrixUnlisted(closes, 'by', ways)).toStrictEqual([])
		expect(scanMatrixUnlisted(closes, 'guard', guards)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		for (const key of ['native', 'focus'])
			expect(scanMatrixSilent(requests, asks, key)).toStrictEqual([])
		expect(scanMatrixSilent(origins, holders, 'returns')).toStrictEqual([])
		expect(scanMatrixSilent(closes, ends, 'lands')).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(requests, asks)).toStrictEqual([])
		expect(scanMatrixIdle(origins, holders)).toStrictEqual([])
		expect(scanMatrixIdle(closes, ends)).toStrictEqual([])
		const teardown = filterMatrixRows(matrix, (row) => row.section === 'Teardown')
		const owners = ['constructed', 'borrowed', 'replacement']
		const stops = buildMatrixSubjects({ dropdown: owners, menu: ['open'] })
		expect(scanMatrixUnlisted(teardown, 'dropdown', owners)).toStrictEqual([])
		expect(scanMatrixSilent(teardown, stops, 'leaves')).toStrictEqual([])
		expect(scanMatrixIdle(teardown, stops)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(teardown, 'menu-37'), stops, 'leaves')).toHaveLength(2)
		const placement = filterMatrixRows(matrix, (row) => row.section === 'Placement')
		const places = {
			pointer: flags,
			input: ['secondary', 'key', 'press'],
			menu: ['closed', 'open'],
		}
		// A press on the toggle of an open menu closes it, so nothing is placed.
		const spots = buildMatrixSubjects(places).filter(
			({ input, menu }) => input !== 'press' || menu === 'closed',
		)
		for (const [axis, values] of Object.entries(places)) {
			expect(scanMatrixUnlisted(placement, axis, values)).toStrictEqual([])
			expect(
				scanMatrixUnlisted(placement, axis, [...values, 'phantom']).map(({ id }) => id),
			).toStrictEqual(['phantom'])
		}
		expect(scanMatrixSilent(placement, spots, 'at')).toStrictEqual([])
		expect(scanMatrixIdle(placement, spots)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(placement, 'menu-38'), spots, 'at')).toHaveLength(5)
		expect(
			scanMatrixIdle(
				placement,
				spots.filter(({ menu }) => menu !== 'open'),
			).map(({ id }) => id),
		).toStrictEqual(['menu-41'])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bvetoed show\b/iu, ['verdict']],
			[/\bdisabled toggle\b/iu, ['toggle']],
			[/\bopen menu\b/iu, ['from', 'menu']],
			[/\bkey request\b/iu, ['input']],
			[/\blost origin\b/iu, ['origin']],
			[/\bEscape\b/u, ['by', 'event', 'guard']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'menu-12'), chart).map(({ detail }) => detail),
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
		expect(scanMatrixSilent(dropMatrixRow(closes, 'menu-33'), ends, 'lands')).toHaveLength(4)
		expect(
			scanMatrix(appendMatrixConflict(requests, 'menu-17', 'focus', 'toggle')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(closes, 'by', [...ways, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				origins,
				holders.filter(({ focused }) => focused !== 'control'),
			).map(({ id }) => id),
		).toStrictEqual(['menu-24'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'menu-25', 'A lost origin takes the focus.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['menu-25'])
	})

	it('proves mount.md arrivals, changes in one task, transitions, readings, carousels, ids, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'mount')
		const arrivals = filterMatrixRows(matrix, (row) => row.section === 'Arrivals')
		const changes = filterMatrixRows(matrix, (row) => row.section === 'Changes in one task')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const readings = filterMatrixRows(matrix, (row) => row.section === 'Readings')
		const carousels = filterMatrixRows(matrix, (row) => row.section === 'Carousels')
		const ids = filterMatrixRows(matrix, (row) => row.section === 'Ids')
		const states = ['empty', 'filled', 'ended']
		const events = ['arrive', 'throw', 'hide', 'destroy', 'start']
		const chart = { states, events, initial: ['empty'], terminal: [] }
		const visits = buildMatrixSubjects({
			screen: ['empty', 'filled'],
			hash: ['section', 'authored', 'generated', 'stale', 'unknown'],
			departure: ['accepted', 'refused'],
		})
		const accepted = visits.filter(({ departure }) => departure === 'accepted')
		const turns = buildMatrixSubjects({ turn: ['first', 'last'] })
		const cells = buildMatrixSubjects({ from: states, event: events })
		const matches = buildMatrixSubjects({
			match: ['section', 'root', 'shell', 'another', 'nowhere'],
		})
		const moments = buildMatrixSubjects({ moment: ['filled', 'shown', 'left'] })
		const parts = buildMatrixSubjects({ part: ['section', 'authored', 'generated'] })
		for (const key of ['fills', 'shows', 'lands', 'address'])
			expect(scanMatrixSilent(arrivals, visits, key)).toStrictEqual([])
		for (const key of ['builds', 'arrives'])
			expect(scanMatrixSilent(changes, turns, key)).toStrictEqual([])
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		for (const key of ['to', 'answers', 'nodes'])
			expect(scanMatrixSilent(lifecycle, cells, key)).toStrictEqual([])
		expect(scanMatrixSilent(readings, matches, 'reads')).toStrictEqual([])
		expect(scanMatrixSilent(carousels, moments, 'cycles')).toStrictEqual([])
		for (const key of ['owner', 'holders'])
			expect(scanMatrixSilent(ids, parts, key)).toStrictEqual([])
		expect(scanMatrixIdle(arrivals, visits)).toStrictEqual([])
		expect(scanMatrixIdle(changes, turns)).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(readings, matches)).toStrictEqual([])
		expect(scanMatrixIdle(carousels, moments)).toStrictEqual([])
		expect(scanMatrixIdle(ids, parts)).toStrictEqual([])
		expect(scanMatrixIdle(arrivals, accepted).map(({ id }) => id)).toStrictEqual(['mount-7'])
		expect(scanMatrixSilent(dropMatrixRow(arrivals, 'mount-7'), visits, 'shows')).toHaveLength(10)
		expect(scanMatrixSilent(dropMatrixRow(changes, 'mount-8'), turns, 'builds')).toHaveLength(1)
		expect(scanMatrixTransitions(dropMatrixRow(lifecycle, 'mount-11'), chart)).toHaveLength(1)
		expect(scanMatrix(appendMatrixConflict(lifecycle, 'mount-13', 'to', 'empty'))).not.toHaveLength(
			0,
		)
		expect(scanMatrixSilent(dropMatrixRow(readings, 'mount-20'), matches, 'reads')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(carousels, 'mount-22'), moments, 'cycles')).toHaveLength(
			1,
		)
		expect(scanMatrixSilent(dropMatrixRow(ids, 'mount-23'), parts, 'owner')).toHaveLength(3)
	})

	it('proves resizer.md transitions, gesture endings, steps, requests, Escape, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'resizer')
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const finishes = filterMatrixRows(matrix, (row) => row.section === 'Gesture endings')
		const travel = filterMatrixRows(matrix, (row) => row.section === 'Gesture travel')
		const steps = filterMatrixRows(matrix, (row) => row.section === 'Steps')
		const requests = filterMatrixRows(matrix, (row) => row.section === 'Requests')
		const escape = filterMatrixRows(matrix, (row) => row.section === 'Escape')
		const states = ['authored', 'held', 'grabbed', 'destroyed']
		const events = [
			...['resize', 'clear', 'arrow', 'home', 'enter', 'double', 'press', 'drag'],
			...['release', 'escape', 'cancel', 'lost', 'blur', 'viewport', 'disable', 'destroy'],
		]
		const axes = { origin: ['authored', 'held'] }
		const chart = {
			states,
			events,
			initial: ['authored'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const endings = [
			...['release', 'disabled', 'escape', 'cancel', 'lost'],
			...['blur', 'viewport', 'disconnect', 'separator', 'destroy'],
		]
		const gestures = buildMatrixSubjects({ ...axes, moved: [true, false], ending: endings })
		const paths = buildMatrixSubjects({ ...axes, travel: ['forward', 'backward', 'across'] })
		const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
		const rooms = ['free', 'spent', 'least']
		const moves = buildMatrixSubjects({ direction: ['ltr', 'rtl'], key: keys, room: rooms })
		const faults = ['nothing', 'host', 'separator', 'hidden', 'vetoed', 'reentrant', 'same']
		const guards = ['shift', 'control', 'meta', 'alt', 'composing', 'prevented']
		const presses = [
			...buildMatrixSubjects({ door: ['arrow', 'home', 'enter'], fault: [...faults, ...guards] }),
			...buildMatrixSubjects({
				door: ['press'],
				fault: ['nothing', 'host', 'separator', 'vetoed', 'secondary'],
			}),
		]
		const asks = [
			...buildMatrixSubjects({ door: ['resize', 'clear', 'double'], fault: faults }),
			...presses,
		]
		const reads = ['nothing', 'composing', 'prevented']
		const escapes = buildMatrixSubjects({ door: ['escape'], guard: reads })
		expect(scanMatrixTransitions(lifecycle, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(lifecycle, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(finishes, 'ending', endings)).toStrictEqual([])
		expect(scanMatrixUnlisted(steps, 'key', keys)).toStrictEqual([])
		expect(scanMatrixUnlisted(steps, 'room', rooms)).toStrictEqual([])
		expect(scanMatrixUnlisted(requests, 'fault', [...faults, ...guards])).toStrictEqual([])
		expect(scanMatrixUnlisted(escape, 'guard', reads)).toStrictEqual([])
		expect(scanMatrixSilent(lifecycle, cells, 'to')).toStrictEqual([])
		for (const key of ['sizes', 'restore', 'end'])
			expect(scanMatrixSilent(finishes, gestures, key)).toStrictEqual([])
		expect(scanMatrixSilent(travel, paths, 'edge')).toStrictEqual([])
		expect(scanMatrixSilent(steps, moves, 'column')).toStrictEqual([])
		expect(scanMatrixSilent(requests, asks, 'answer')).toStrictEqual([])
		expect(scanMatrixSilent(requests, presses, 'default')).toStrictEqual([])
		for (const key of ['gesture', 'default'])
			expect(scanMatrixSilent(escape, escapes, key)).toStrictEqual([])
		expect(scanMatrixIdle(lifecycle, cells)).toStrictEqual([])
		expect(scanMatrixIdle(finishes, gestures)).toStrictEqual([])
		expect(scanMatrixIdle(travel, paths)).toStrictEqual([])
		expect(scanMatrixIdle(steps, moves)).toStrictEqual([])
		expect(scanMatrixIdle(requests, asks)).toStrictEqual([])
		expect(scanMatrixIdle(escape, escapes)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bgesture in progress\b/iu, ['from']],
			[/\bstarted on\b/iu, ['origin']],
			[/\bafter a move\b/iu, ['moved']],
			[/\bnext column at its minimum\b/iu, ['room']],
			[/\bcomposition\b/iu, ['fault', 'guard']],
			[/\blistener prevented\b/iu, ['fault', 'guard']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(lifecycle, 'resizer-9'), chart).map(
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
		expect(scanMatrixSilent(dropMatrixRow(steps, 'resizer-30'), moves, 'column')).toHaveLength(2)
		expect(
			scanMatrix(appendMatrixConflict(steps, 'resizer-26', 'column', 'grows')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(finishes, 'ending', [...endings, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				requests,
				asks.filter(({ door }) => door !== 'clear'),
			).map(({ id }) => id),
		).toStrictEqual(['resizer-32'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'resizer-12', 'A release after a move keeps the widths.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['resizer-12'])
	})

	it('proves tree.md keys, transitions, typeahead, filter, moves, calls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'tree')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Row keys')
		const ends = filterMatrixRows(matrix, (row) => row.section === 'Row ends')
		const guards = filterMatrixRows(matrix, (row) => row.section === 'Key guards')
		const disclosure = filterMatrixRows(matrix, (row) => row.section === 'Disclosure transitions')
		const typeahead = filterMatrixRows(matrix, (row) => row.section === 'Typeahead')
		const restore = filterMatrixRows(matrix, (row) => row.section === 'Filter restore')
		const stops = filterMatrixRows(matrix, (row) => row.section === 'Tab stop under a filter')
		const moves = filterMatrixRows(matrix, (row) => row.section === 'Moves')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Calls inside move events')
		const flags = [true, false]
		const names = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft', '*', 'Enter']
		const presses = buildMatrixSubjects({
			key: names,
			dir: ['ltr', 'rtl'],
			row: ['leaf', 'closed', 'open'],
			disabled: flags,
		})
		const edges = buildMatrixSubjects({
			place: ['first', 'last'],
			key: ['ArrowUp', 'ArrowDown', 'Home', 'End', 'ArrowLeft'],
		}).filter(({ place, key }) => place === 'first' || key !== 'ArrowLeft')
		const held = ['nothing', 'shift', 'control', 'alt', 'meta', 'composing', 'prevented']
		const guarded = buildMatrixSubjects({ held, key: ['ArrowDown', 'letter', '*'] })
		const states = ['closed', 'open', 'destroyed']
		const events = [
			...['expand', 'collapse', 'right', 'left', 'enter'],
			...['click', 'star', 'reveal', 'refresh', 'destroy'],
		]
		const axes = { disabled: ['nothing', 'row', 'host'] }
		const chart = {
			states,
			events,
			initial: ['closed'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const cells = buildMatrixSubjects({ from: states, event: events, ...axes })
		const letters = buildMatrixSubjects({
			typed: ['nothing', 'same', 'other'],
			gap: ['within', 'settled', 'moved'],
			match: flags,
		})
		const readers = ['nothing', 'collapse', 'expand', 'reveal']
		const filters = buildMatrixSubjects({
			before: ['closed', 'open'],
			during: readers,
			holds: flags,
		})
		const covers = [
			...buildMatrixSubjects({
				filtered: ['shown', 'covered', 'hidden', 'empty'],
				origin: ['shown'],
			}),
			...buildMatrixSubjects({ filtered: ['covered'], origin: ['folded', 'removed'] }),
		]
		const faults = [
			...['nothing', 'boundary', 'capped', 'disabled', 'host'],
			...['filtered', 'declined', 'vetoed', 'stale'],
		]
		const chords = ['composing', 'shift', 'control', 'meta', 'prevented']
		const asks = [
			...buildMatrixSubjects({ door: ['method', 'key', 'row', 'toolbar'], fault: faults }),
			...buildMatrixSubjects({ door: ['key'], fault: chords }),
		]
		const nested = buildMatrixSubjects({
			during: ['move', 'change'],
			call: ['move', 'filter', 'disable', 'destroy'],
		})
		expect(scanMatrixTransitions(disclosure, chart)).toStrictEqual([])
		expect(scanMatrixUnlisted(disclosure, 'from', states)).toStrictEqual([])
		expect(scanMatrixUnlisted(disclosure, 'event', events)).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'key', names)).toStrictEqual([])
		expect(scanMatrixUnlisted(guards, 'held', held)).toStrictEqual([])
		expect(scanMatrixUnlisted(restore, 'during', readers)).toStrictEqual([])
		expect(scanMatrixUnlisted(moves, 'fault', [...faults, ...chords])).toStrictEqual([])
		for (const time of ['ruled', 'today'] as const) {
			for (const key of ['outer', 'sentence'])
				expect(scanMatrixSilent(calls, nested, key, time)).toStrictEqual([])
			expect(scanMatrixIdle(calls, nested, time)).toStrictEqual([])
		}
		for (const key of ['act', 'default'])
			expect(scanMatrixSilent(keys, presses, key)).toStrictEqual([])
		for (const key of ['response', 'native'])
			expect(scanMatrixSilent(guards, guarded, key)).toStrictEqual([])
		expect(scanMatrixSilent(ends, edges, 'focus')).toStrictEqual([])
		expect(scanMatrixSilent(disclosure, cells, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(typeahead, letters, 'lands')).toStrictEqual([])
		expect(scanMatrixSilent(restore, filters, 'after')).toStrictEqual([])
		for (const key of ['stop', 'cleared'])
			expect(scanMatrixSilent(stops, covers, key)).toStrictEqual([])
		expect(scanMatrixSilent(moves, asks, 'answer')).toStrictEqual([])
		expect(
			scanMatrixSilent(
				moves,
				asks.filter(({ door }) => door === 'key' || door === 'row'),
				'claim',
			),
		).toStrictEqual([])
		expect(scanMatrixIdle(keys, presses)).toStrictEqual([])
		expect(scanMatrixIdle(ends, edges)).toStrictEqual([])
		expect(scanMatrixIdle(guards, guarded)).toStrictEqual([])
		expect(scanMatrixIdle(disclosure, cells)).toStrictEqual([])
		expect(scanMatrixIdle(typeahead, letters)).toStrictEqual([])
		expect(scanMatrixIdle(restore, filters)).toStrictEqual([])
		expect(scanMatrixIdle(stops, covers)).toStrictEqual([])
		expect(scanMatrixIdle(moves, asks)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bdisabled row\b/iu, ['disabled']],
			[/\bcomposition\b/iu, ['held', 'fault']],
			[/\blistener prevented\b/iu, ['held']],
			[/\bopen branch\b/iu, ['row', 'from', 'before']],
			[/\bin the (?:move|change) event\b/iu, ['during']],
			[/\bshown ancestor\b/iu, ['filtered']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])

		expect(
			scanMatrixTransitions(dropMatrixRow(disclosure, 'tree-34'), chart).map(
				({ detail }) => detail,
			),
		).toContainEqual(expect.stringContaining('missing transition cell'))
		expect(
			scanMatrixTransitions(disclosure, { ...chart, states: [...states, 'phantom'] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixTransitions(disclosure, { ...chart, terminal: [] }).map(
				({ id, detail }) => `${id}: ${detail}`,
			),
		).toStrictEqual(['destroyed: reachable non-terminal state has no outgoing exit'])
		expect(scanMatrixSilent(dropMatrixRow(typeahead, 'tree-41'), letters, 'lands')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(keys, 'tree-97'), presses, 'act')).toHaveLength(4)
		expect(
			scanMatrix(appendMatrixConflict(moves, 'tree-61', 'claim', 'prevented')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(moves, 'fault', [...faults, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				stops,
				covers.filter(({ filtered }) => filtered !== 'empty'),
			).map(({ id }) => id),
		).toStrictEqual(['tree-54'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'tree-43', 'A disabled row moves nothing.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['tree-43'])
		const checks = filterMatrixRows(matrix, (row) => row.section === 'Checkbox presses')
		const parents = filterMatrixRows(matrix, (row) => row.section === 'Parent checkboxes')
		const upkeep = filterMatrixRows(matrix, (row) => row.section === 'Checkbox upkeep')
		const touches = buildMatrixSubjects({
			press: ['space', 'box', 'label', 'name'],
			bar: ['nothing', 'row', 'box', 'host', 'absent'],
			row: ['leaf', 'closed'],
		}).filter(({ press, bar }) => bar !== 'absent' || press === 'space' || press === 'name')
		const shares = buildMatrixSubjects({
			items: ['every', 'part', 'empty'],
			locked: ['nothing', 'checked', 'unchecked'],
		})
		const laters = buildMatrixSubjects({
			later: ['load', 'refresh', 'detach', 'reset', 'destroy'],
			above: flags,
		})
		expect(scanMatrixSilent(checks, touches, 'effect')).toStrictEqual([])
		expect(
			scanMatrixSilent(
				checks,
				touches.filter(({ press }) => press === 'space'),
				'scroll',
			),
		).toStrictEqual([])
		for (const key of ['marks', 'sets'])
			expect(scanMatrixSilent(parents, shares, key)).toStrictEqual([])
		expect(
			scanMatrixSilent(
				parents,
				shares.filter(({ locked }) => locked !== 'nothing'),
				'lock',
			),
		).toStrictEqual([])
		for (const key of ['child', 'parent', 'tells'])
			expect(scanMatrixSilent(upkeep, laters, key)).toStrictEqual([])
		expect(scanMatrixIdle(checks, touches)).toStrictEqual([])
		expect(scanMatrixIdle(parents, shares)).toStrictEqual([])
		expect(scanMatrixIdle(upkeep, laters)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(parents, 'tree-79'), shares, 'marks')).toHaveLength(3)
	})

	it('proves calendar.md choices, events, handlers, views, refusals, marks, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'calendar')
		const choices = filterMatrixRows(matrix, (row) => row.section === 'Choices')
		const events = filterMatrixRows(matrix, (row) => row.section === 'Events')
		const handlers = filterMatrixRows(matrix, (row) => row.section === 'Handlers of select')
		const views = filterMatrixRows(matrix, (row) => row.section === 'Views')
		const refusals = filterMatrixRows(matrix, (row) => row.section === 'Refusals')
		const presses = buildMatrixSubjects({
			takes: ['day', 'range'],
			from: ['empty', 'open', 'chosen', 'destroyed'],
			event: ['same', 'earlier', 'later', 'across', 'refused', 'clear', 'destroy'],
		}).filter(({ takes, from }) => takes !== 'day' || from !== 'open')
		const answers = buildMatrixSubjects({ handler: ['prevents', 'clears', 'destroys'] })
		const moves = buildMatrixSubjects({
			moves: ['command', 'key', 'press', 'call'],
			month: ['same', 'another'],
		})
		const days = buildMatrixSubjects({
			day: ['before', 'earliest', 'latest', 'after', 'listed', 'free'],
		})
		const states = filterMatrixRows(matrix, (row) => row.section === 'States')
		const stands = buildMatrixSubjects({ stands: ['chosen', 'between', 'unchosen'] })
		expect(scanMatrixSilent(states, stands, 'says')).toStrictEqual([])
		expect(scanMatrixIdle(states, stands)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(states, 'calendar-35'), stands, 'says')).toHaveLength(1)
		const marks = filterMatrixRows(matrix, (row) => row.section === 'Marks')
		const redraws = buildMatrixSubjects({ list: ['kept', 'removed'], redraw: ['next', 'refresh'] })
		for (const key of ['marks', 'shows'])
			expect(scanMatrixSilent(marks, redraws, key)).toStrictEqual([])
		expect(scanMatrixIdle(marks, redraws)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(marks, 'calendar-37'), redraws, 'marks')).toHaveLength(2)
		expect(presses).toHaveLength(49)
		for (const key of ['to', 'value'])
			expect(scanMatrixSilent(choices, presses, key)).toStrictEqual([])
		expect(scanMatrixSilent(events, presses, 'emits')).toStrictEqual([])
		for (const key of ['keeps', 'reports'])
			expect(scanMatrixSilent(handlers, answers, key)).toStrictEqual([])
		for (const key of ['view', 'focus'])
			expect(scanMatrixSilent(views, moves, key)).toStrictEqual([])
		expect(scanMatrixSilent(refusals, days, 'answer')).toStrictEqual([])
		expect(scanMatrixIdle(choices, presses)).toStrictEqual([])
		expect(scanMatrixIdle(events, presses)).toStrictEqual([])
		expect(scanMatrixIdle(handlers, answers)).toStrictEqual([])
		expect(scanMatrixIdle(views, moves)).toStrictEqual([])
		expect(scanMatrixIdle(refusals, days)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(choices, 'calendar-5'), presses, 'to')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(events, 'calendar-17'), presses, 'emits')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(views, 'calendar-29'), moves, 'focus')).toHaveLength(4)
		expect(scanMatrixSilent(dropMatrixRow(refusals, 'calendar-32'), days, 'answer')).toHaveLength(1)
	})

	it('proves password.md rules, views, hints, holds, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'password')
		const rules = filterMatrixRows(matrix, (row) => row.section === 'Rules')
		const views = filterMatrixRows(matrix, (row) => row.section === 'Text in view')
		const hints = filterMatrixRows(matrix, (row) => row.section === 'Caps Lock')
		const holds = filterMatrixRows(matrix, (row) => row.section === 'Validity')
		const texts = buildMatrixSubjects({
			rule: ['length', 'lower', 'upper', 'digit', 'symbol', 'differ', 'match'],
			text: ['blank', 'lower', 'upper', 'digit', 'symbol', 'space', 'long', 'other', 'recased'],
		})
		const steps = buildMatrixSubjects({
			from: ['hidden', 'revealed', 'destroyed'],
			event: [
				'press',
				'reveal',
				'conceal',
				'wait',
				'return',
				'submit',
				'read',
				'display',
				'visibility',
				'hidden',
				'modal',
				'removed',
				'destroy',
			],
		})
		const keys = buildMatrixSubjects({ lock: ['off', 'on'], signal: ['with', 'without', 'leave'] })
		const unmet = buildMatrixSubjects({ missing: ['nothing', 'optional', 'required', 'both'] })
		expect([texts.length, steps.length]).toStrictEqual([63, 39])
		expect(scanMatrixSilent(rules, texts, 'mark')).toStrictEqual([])
		for (const key of ['to', 'emits']) expect(scanMatrixSilent(views, steps, key)).toStrictEqual([])
		for (const key of ['hint', 'reports'])
			expect(scanMatrixSilent(hints, keys, key)).toStrictEqual([])
		expect(scanMatrixSilent(holds, unmet, 'form')).toStrictEqual([])
		expect(scanMatrixIdle(rules, texts)).toStrictEqual([])
		expect(scanMatrixIdle(views, steps)).toStrictEqual([])
		expect(scanMatrixIdle(hints, keys)).toStrictEqual([])
		expect(scanMatrixIdle(holds, unmet)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(rules, 'password-11'), texts, 'mark')).toHaveLength(3)
		expect(scanMatrixSilent(dropMatrixRow(views, 'password-20'), steps, 'to')).toHaveLength(13)
		expect(scanMatrixSilent(dropMatrixRow(views, 'password-27'), steps, 'to')).toHaveLength(5)
		expect(scanMatrixSilent(dropMatrixRow(hints, 'password-23'), keys, 'hint')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(holds, 'password-25'), unmet, 'form')).toHaveLength(2)
	})

	it('proves rove.md keys, ends, items, menus of a bar, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'rove')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Keys')
		const ends = filterMatrixRows(matrix, (row) => row.section === 'Ends')
		const items = filterMatrixRows(matrix, (row) => row.section === 'Items')
		const menus = filterMatrixRows(matrix, (row) => row.section === 'Menus of a bar')
		const presses = buildMatrixSubjects({
			way: ['row', 'mirrored', 'column'],
			key: ['right', 'left', 'down', 'up', 'home', 'end', 'modified'],
		})
		const turns = buildMatrixSubjects({
			at: ['first', 'last'],
			turn: ['forward', 'back'],
			wraps: [true, false],
		}).filter(({ at, turn }) => (at === 'last') === (turn === 'forward'))
		const kinds = buildMatrixSubjects({
			kind: ['button', 'link', 'checkbox', 'held', 'field', 'disabled', 'hidden', 'inside'],
		})
		const bars = buildMatrixSubjects({
			role: ['menubar', 'toolbar'],
			menu: ['closed', 'open'],
			by: ['key', 'mouse', 'under'],
			seat: ['item', 'inside'],
			next: ['menu', 'plain'],
		})
		expect(scanMatrixSilent(keys, presses, 'asks')).toStrictEqual([])
		expect(scanMatrixSilent(ends, turns, 'to')).toStrictEqual([])
		for (const key of ['order', 'stop'])
			expect(scanMatrixSilent(items, kinds, key)).toStrictEqual([])
		for (const key of ['opens', 'focus'])
			expect(scanMatrixSilent(menus, bars, key)).toStrictEqual([])
		expect(scanMatrixIdle(keys, presses)).toStrictEqual([])
		expect(scanMatrixIdle(ends, turns)).toStrictEqual([])
		expect(scanMatrixIdle(items, kinds)).toStrictEqual([])
		expect(scanMatrixIdle(menus, bars)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(keys, 'rove-9'), presses, 'asks')).toHaveLength(3)
		expect(scanMatrixSilent(dropMatrixRow(ends, 'rove-13'), turns, 'to')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(items, 'rove-16'), kinds, 'order')).toHaveLength(3)
		expect(scanMatrixSilent(dropMatrixRow(menus, 'rove-29'), bars, 'opens')).toHaveLength(8)
	})

	it('proves overflow.md widths, moments, focus, marks, tabs, lines, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'overflow')
		const fit = filterMatrixRows(matrix, (row) => row.section === 'Fit')
		const moment = filterMatrixRows(matrix, (row) => row.section === 'Moment')
		const focus = filterMatrixRows(matrix, (row) => row.section === 'Focus')
		const current = filterMatrixRows(matrix, (row) => row.section === 'Current item')
		const tabs = filterMatrixRows(matrix, (row) => row.section === 'Tabs')
		const widths = buildMatrixSubjects({ width: [149, 150, 229, 230, 309, 310, 319, 320] })
		const moments = buildMatrixSubjects({
			change: ['narrower', 'wider', 'added', 'removed'],
			during: ['rest', 'press', 'menu'],
		})
		const seats = buildMatrixSubjects({
			seat: ['stays', 'folds', 'more'],
			change: ['narrower', 'wider'],
		})
		const marks = buildMatrixSubjects({
			item: ['row', 'folded'],
			says: ['active', 'page', 'denied'],
		})
		const picks = buildMatrixSubjects({ by: ['key', 'press'], item: ['row', 'folded'] })
		const lines = buildMatrixSubjects({
			wears: ['bare', 'd-inline', 'd-inline-block', 'd-inline-flex'],
		})
		const line = filterMatrixRows(matrix, (row) => row.section === 'Line')
		for (const key of ['line', 'back']) expect(scanMatrixSilent(line, lines, key)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(line, 'overflow-20'), lines, 'line')).toHaveLength(1)
		const moves = filterMatrixRows(matrix, (row) => row.section === 'Moves')
		const folds = buildMatrixSubjects({ folds: ['same', 'further'] })
		expect(scanMatrixSilent(moves, folds, 'moved')).toStrictEqual([])
		expect(scanMatrixIdle(moves, folds)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(moves, 'overflow-24'), folds, 'moved')).toHaveLength(1)
		for (const key of ['folded', 'more'])
			expect(scanMatrixSilent(fit, widths, key)).toStrictEqual([])
		expect(scanMatrixSilent(moment, moments, 'moves')).toStrictEqual([])
		expect(scanMatrixSilent(focus, seats, 'focus')).toStrictEqual([])
		expect(scanMatrixSilent(current, marks, 'mark')).toStrictEqual([])
		for (const key of ['lands', 'menu'])
			expect(scanMatrixSilent(tabs, picks, key)).toStrictEqual([])
		expect(scanMatrixIdle(fit, widths)).toStrictEqual([])
		expect(scanMatrixIdle(moment, moments)).toStrictEqual([])
		expect(scanMatrixIdle(focus, seats)).toStrictEqual([])
		expect(scanMatrixIdle(current, marks)).toStrictEqual([])
		expect(scanMatrixIdle(tabs, picks)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(fit, 'overflow-3'), widths, 'folded')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(moment, 'overflow-7'), moments, 'moves')).toHaveLength(8)
		expect(scanMatrixSilent(dropMatrixRow(focus, 'overflow-12'), seats, 'focus')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(current, 'overflow-14'), marks, 'mark')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(tabs, 'overflow-17'), picks, 'menu')).toHaveLength(1)
		const updates = filterMatrixRows(matrix, (row) => row.section === 'Seats and updates')
		const updateKinds = ['insert', 'reorder', 'restyle', 'empty', 'walk', 'destroy']
		const drawers = ['closed', 'open']
		const updateSubjects = buildMatrixSubjects({ update: updateKinds, drawer: drawers })
		expect(scanMatrixUnlisted(updates, 'update', updateKinds)).toStrictEqual([])
		expect(scanMatrixUnlisted(updates, 'drawer', drawers)).toStrictEqual([])
		expect(scanMatrixSilent(updates, updateSubjects, 'result')).toStrictEqual([])
		expect(scanMatrixIdle(updates, updateSubjects)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(updates, 'overflow-29'), updateSubjects, 'result'),
		).toHaveLength(2)
	})

	it('proves editor.md lists, marks, addresses, modes, typing, pastes, locks, the control, the markup law, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'editor')
		const selections = ['caret', 'word', 'block', 'triple', 'two', 'empty']
		const blocks = [
			'paragraph',
			'heading',
			'list',
			'quote',
			'fence',
			'wrapper',
			'table',
			'refused',
			'picture',
		]
		const marks = ['mark', 'code', 'link']
		const grids = [
			[
				'Lists',
				['does', 'undo', 'button'],
				'editor-19',
				36,
				{
					command: ['list', 'ordered'],
					selection: selections,
					context: ['plain', 'heading', 'same', 'other', 'quote', 'loaded', 'fence', 'coded'],
				},
			],
			[
				'Lists',
				['does', 'undo', 'button'],
				'editor-77',
				6,
				{ command: ['list', 'ordered'], selection: ['two'], context: ['part', 'mixed', 'blocked'] },
			],
			[
				'Code and links',
				['does', 'undo', 'button'],
				'editor-79',
				6,
				{ command: ['link'], selection: ['word', 'two'], context: ['coded', 'split'] },
			],
			[
				'Quotes',
				['quoted'],
				'editor-91',
				1,
				{ command: ['quote'], spans: ['inside', 'pair', 'edge'] },
			],
			[
				'Quotes',
				['quoted'],
				'editor-93',
				4,
				{ command: ['heading', 'fence', 'list', 'ordered'], spans: ['inside'] },
			],
			[
				'Numbers',
				['counts'],
				'editor-97',
				1,
				{ command: ['list', 'ordered'], line: ['before', 'first', 'later', 'all', 'behind'] },
			],
			[
				'List starts',
				['numbers'],
				'editor-100',
				5,
				{
					start: ['three', 'zero', 'one', 'negative', 'fraction', 'word', 'long', 'unordered'],
				},
			],
			[
				'Languages',
				['writes'],
				'editor-103',
				12,
				{
					carrier: ['fence', 'tail', 'block', 'phrase'],
					token: ['language', 'several', 'foreign', 'absent'],
					meta: ['word', 'blank', 'absent'],
				},
			],
			[
				'Tasks',
				['tasks'],
				'editor-107',
				3,
				{
					command: ['task', 'check'],
					boxes: ['absent', 'open', 'checked', 'both', 'part', 'closed'],
				},
			],
			[
				'Tasks',
				['tasks'],
				'editor-112',
				4,
				{ command: ['list', 'ordered'], boxes: ['open', 'checked'], turn: ['same', 'other'] },
			],
			[
				'Task keys',
				['makes'],
				'editor-116',
				2,
				{ key: ['enter', 'backspace'], caret: ['front', 'middle', 'end', 'blank'] },
			],
			[
				'Repairs',
				['mends'],
				'editor-118',
				4,
				{ joint: ['behind', 'across', 'letter', 'composed', 'stray'] },
			],
			[
				'Presses',
				['presses'],
				'editor-121',
				3,
				{ target: ['box', 'words'], mode: ['open', 'locked', 'readonly', 'disabled'] },
			],
			[
				'Boxes',
				['box'],
				'editor-124',
				3,
				{
					source: [
						'item',
						'paragraph',
						'label',
						'behind',
						'twice',
						'spaced',
						'bare',
						'aside',
						'radio',
					],
				},
			],
			[
				'Pages',
				['lands'],
				'editor-128',
				3,
				{
					page: ['phrase', 'blocks'],
					spot: ['line', 'whole', 'empty', 'item', 'quote', 'mixed', 'fence', 'code'],
				},
			],
			[
				'Shapes',
				['keeps'],
				'editor-132',
				4,
				{
					shape: [
						'weight',
						'slant',
						'task',
						'checklist',
						'language',
						'start',
						'wrapper',
						'thin',
						'table',
						'handler',
						'address',
						'script',
						'picture',
						'sheet',
						'blank',
					],
				},
			],
			[
				'States',
				['tells'],
				'editor-134',
				1,
				{ form: ['required', 'free', 'failed', 'marked', 'repaired', 'reset', 'locked', 'bare'] },
			],
			[
				'Fields',
				['field'],
				'editor-138',
				4,
				{ entry: ['refused', 'letter', 'linked', 'closed', 'value'] },
			],
			[
				'Paints',
				['paints'],
				'editor-141',
				4,
				{ prompt: ['selection', 'caret', 'closed', 'command', 'link', 'destroyed'] },
			],
			['Runs', ['takes'], 'editor-71', 2, { step: ['words', 'lines', 'moved', 'corrected'] }],
			[
				'Paste places',
				['pastes'],
				'editor-73',
				4,
				{
					place: [
						'open',
						'fence',
						'locked',
						'readonly',
						'disabled',
						'fieldset',
						'composed',
						'crossed',
					],
				},
			],
			[
				'Locks',
				['types', 'tab', 'says'],
				'editor-84',
				6,
				{ lock: ['open', 'readonly', 'disabled', 'fieldset'] },
			],
			[
				'Control',
				['control'],
				'editor-86',
				2,
				{
					path: [
						'letter',
						'paste',
						'cut',
						'undo',
						'redo',
						'command',
						'composing',
						'reset',
						'refresh',
					],
				},
			],
			[
				'Address',
				['links'],
				'editor-35',
				3,
				{
					address: [
						'web',
						'mail',
						'phone',
						'place',
						'path',
						'script',
						'document',
						'split',
						'other',
						'blank',
						'absent',
					],
				},
			],
			[
				'Modes',
				['runs', 'shows'],
				'editor-37',
				8,
				{
					mode: [
						'open',
						'locked',
						'readonly',
						'disabled',
						'fieldset',
						'composed',
						'crossed',
						'prevented',
					],
				},
			],
			[
				'Attributes',
				['stays'],
				'editor-61',
				9,
				{
					attribute: [
						'address',
						'script',
						'document',
						'split',
						'locked',
						'style',
						'class',
						'id',
						'handler',
						'target',
						'title',
					],
				},
			],
		] as const
		for (const [section, keys, id, silent, axes] of grids) {
			const table = filterMatrixRows(matrix, (row) => row.section === section)
			const subjects = buildMatrixSubjects(axes)
			for (const key of keys) expect(scanMatrixSilent(table, subjects, key)).toStrictEqual([])
			expect(
				keys.flatMap((key) => scanMatrixSilent(dropMatrixRow(table, id), subjects, key)),
			).toHaveLength(silent)
		}
		const law = filterMatrixRows(matrix, (row) => row.section === 'Law')
		const cells = [
			...buildMatrixSubjects({
				node: [...blocks, ...marks, 'synonym', 'unlisted', 'unsafe', 'text'],
				parent: ['region', 'paragraph', 'item', 'quote', 'fence', ...marks],
			}).filter(({ node, parent }) => node !== parent || !['code', 'link'].includes(String(node))),
			...buildMatrixSubjects({ node: ['same'], parent: marks }),
			...buildMatrixSubjects({ node: marks, parent: ['bare'] }),
		]
		expect(scanMatrixSilent(law, cells, 'becomes')).toStrictEqual([])
		expect(scanMatrixIdle(law, cells)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(law, 'editor-53'), cells, 'becomes')).toHaveLength(1)
	})

	it('proves player.md commands, keys, captions, exclusive starts, small windows, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'player')
		const commands = filterMatrixRows(matrix, (row) => row.section === 'Commands')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Keys')
		const captions = filterMatrixRows(matrix, (row) => row.section === 'Captions')
		const exclusive = filterMatrixRows(matrix, (row) => row.section === 'Exclusive')
		const windows = filterMatrixRows(matrix, (row) => row.section === 'Small windows')
		const presses = buildMatrixSubjects({
			command: ['play', 'mute', 'previous', 'next'],
			from: ['paused', 'playing'],
			track: ['first', 'middle', 'last'],
		})
		const strokes = buildMatrixSubjects({
			target: ['link', 'button', 'range', 'field', 'page'],
			key: ['space', 'k', 'left', 'right', 'up', 'down', 'control k'],
		})
		const texts = buildMatrixSubjects({
			text: ['absent', 'off', 'on', 'second'],
			part: ['yes', 'no'],
		})
		const starts = buildMatrixSubjects({ exclusive: ['yes', 'no'], starts: ['player', 'audio'] })
		const pages = buildMatrixSubjects({
			host: ['video', 'refused', 'element'],
			page: ['alone', 'framed'],
		})
		for (const key of ['plays', 'loads', 'emits'])
			expect(scanMatrixSilent(commands, presses, key)).toStrictEqual([])
		expect(scanMatrixSilent(keys, strokes, 'does')).toStrictEqual([])
		for (const key of ['mode', 'button'])
			expect(scanMatrixSilent(captions, texts, key)).toStrictEqual([])
		expect(scanMatrixSilent(exclusive, starts, 'keeps')).toStrictEqual([])
		expect(scanMatrixSilent(windows, pages, 'offers')).toStrictEqual([])
		expect(scanMatrixIdle(commands, presses)).toStrictEqual([])
		expect(scanMatrixIdle(keys, strokes)).toStrictEqual([])
		expect(scanMatrixIdle(captions, texts)).toStrictEqual([])
		expect(scanMatrixIdle(exclusive, starts)).toStrictEqual([])
		expect(scanMatrixIdle(windows, pages)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(commands, 'player-13'), presses, 'loads')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(keys, 'player-33'), strokes, 'does')).toHaveLength(14)
		expect(scanMatrixSilent(dropMatrixRow(captions, 'player-37'), texts, 'mode')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(windows, 'player-41'), pages, 'offers')).toHaveLength(2)
	})

	it('proves pressed.md engines, phases, roles, authored classes, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'pressed')
		const buttons = buildMatrixSubjects({
			engine: ['fullscreen', 'wake', 'password', 'player', 'popout', 'window'],
			phase: ['pressed', 'released', 'destroyed'],
			role: ['absent', 'button', 'option'],
			authored: [true, false],
		})
		for (const key of ['pressed', 'active'])
			expect(scanMatrixSilent(matrix, buttons, key)).toStrictEqual([])
		expect(scanMatrixIdle(matrix, buttons)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(matrix, 'pressed-4'), buttons, 'active')).toHaveLength(12)
		expect(
			scanMatrix(appendMatrixConflict(matrix, 'pressed-2', 'active', 'worn')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
	})

	it('proves reset.md engines, resets, changes, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'reset')
		const engines = ['tagger', 'tree', 'combobox', 'calendar', 'wizard', 'editor']
		const resets = buildMatrixSubjects({
			engine: engines,
			reset: ['allowed', 'bound', 'prevented'],
			change: ['replaced', 'added', 'accepted', 'typed'],
		}).filter(
			({ engine, change }) =>
				change === 'replaced' ||
				engine === 'tagger' ||
				(engine === 'combobox' && change === 'typed'),
		)
		for (const key of ['view', 'text', 'says'])
			expect(scanMatrixSilent(matrix, resets, key)).toStrictEqual([])
		expect(scanMatrixIdle(matrix, resets)).toStrictEqual([])
		expect(scanMatrixUnlisted(matrix, 'engine', engines)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(matrix, 'reset-3'), resets, 'view')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(matrix, 'reset-11'), resets, 'says')).toHaveLength(2)
		expect(
			scanMatrix(appendMatrixConflict(matrix, 'reset-2', 'view', 'stale')).map(({ rule }) => rule),
		).toContain('conflict')
	})

	it('proves status.md engines, parents, sentences, tones, looks, contexts, dots, helper, empty dot, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'status')
		const linesTable = filterMatrixRows(matrix, ({ section }) => section === 'Lines')
		const toneTable = filterMatrixRows(matrix, ({ section }) => section === 'Tone')
		const helperTable = filterMatrixRows(matrix, ({ section }) => section === 'Helper')
		const emptyDotTable = filterMatrixRows(matrix, ({ section }) => section === 'Empty dot')
		expect(
			linesTable.rows.length +
				toneTable.rows.length +
				helperTable.rows.length +
				emptyDotTable.rows.length,
		).toBe(matrix.rows.length)
		const parent = ['block', 'vstack', 'row']
		const lines = [
			{
				engine: ['drag'],
				parent: [...parent, 'table'],
				sentence: ['empty', 'seen', 'refusal', 'spent', 'retried'],
			},
			{ engine: ['tree'], parent, sentence: ['empty', 'seen', 'refusal', 'spent'] },
			{
				engine: ['tagger'],
				parent,
				sentence: ['empty', 'seen', 'removed', 'refusal', 'spent'],
			},
		].flatMap((axes) => buildMatrixSubjects(axes))
		const words = lines.filter(
			({ engine, sentence }) => engine !== 'tree' && sentence === 'refusal',
		)
		for (const key of ['line', 'next', 'said'])
			expect(scanMatrixSilent(linesTable, lines, key)).toStrictEqual([])
		expect(scanMatrixSilent(linesTable, words, 'place')).toStrictEqual([])
		expect(scanMatrixIdle(linesTable, lines)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(linesTable, 'status-4'), lines, 'line')).toHaveLength(7)
		expect(
			scanMatrix(appendMatrixConflict(linesTable, 'status-4', 'line', 'hidden')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')

		const keys = [
			'primary',
			'secondary',
			'success',
			'info',
			'warning',
			'danger',
			'light',
			'dark',
			'purple',
		]
		const tones = buildMatrixSubjects({
			tone: [...keys, 'absent', 'empty', 'unknown'],
			look: ['light', 'dark', 'nested', 'onehalf', 'forced'],
			context: ['page', 'alert', 'outer'],
			dot: ['bare', 'keyed', 'small', 'live'],
		})
		for (const key of ['ink', 'fill', 'glyph'])
			expect(scanMatrixSilent(toneTable, tones, key)).toStrictEqual([])
		expect(scanMatrixIdle(toneTable, tones)).toStrictEqual([])
		expect(scanMatrixUnlisted(toneTable, 'tone', keys)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(toneTable, 'status-8'), tones, 'fill')).toHaveLength(48)
		expect(scanMatrixSilent(dropMatrixRow(toneTable, 'status-13'), tones, 'glyph')).toHaveLength(
			180,
		)
		expect(
			scanMatrix(appendMatrixConflict(toneTable, 'status-8', 'fill', 'subtle')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')

		const helperSubjects = [
			...buildMatrixSubjects({
				words: ['self', 'descendant', 'absent'],
				mark: ['dot', 'spinner', 'absent'],
				busy: [true, false],
				'tone-match': ['same', 'changed'],
				'words-match': ['same', 'changed'],
			}),
			...buildMatrixSubjects({
				words: ['beside'],
				mark: ['dot', 'spinner'],
				busy: [true, false],
				'tone-match': ['same', 'changed'],
				'words-match': ['same', 'changed'],
			}),
		]
		for (const key of ['writes-tone', 'writes-mark', 'writes-words', 'helper-proof'])
			expect(scanMatrixSilent(helperTable, helperSubjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(helperTable, helperSubjects)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(helperTable, 'status-20'), helperSubjects, 'writes-tone'),
		).toHaveLength(32)
		expect(
			scanMatrixSilent(dropMatrixRow(helperTable, 'status-26'), helperSubjects, 'writes-mark'),
		).toHaveLength(8)
		expect(
			scanMatrix(appendMatrixConflict(helperTable, 'status-20', 'writes-tone', 'no')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')

		const emptyDotSubjects = buildMatrixSubjects({
			carrier: ['toned', 'untoned'],
			lead: ['dot', 'spinner'],
			sibling: ['empty', 'space', 'words', 'child'],
		})
		for (const key of ['visibility', 'empty-proof'])
			expect(scanMatrixSilent(emptyDotTable, emptyDotSubjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(emptyDotTable, emptyDotSubjects)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(emptyDotTable, 'status-29'), emptyDotSubjects, 'visibility'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(emptyDotTable, 'status-29', 'visibility', 'visible')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
	})

	it('proves scope.md transitions, owners, calls, failures, statics, a proving case for each row, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'scope')
		const [transitions, owners, calls, failures, statics] = [
			'Scope transitions',
			'Component owners',
			'Calls inside a teardown',
			'Failures',
			'Instance statics',
		].map((name) => filterMatrixRows(matrix, ({ section }) => section === name))
		const states = ['waiting', 'live', 'destroyed']
		const events = ['load', 'start', 'stop', 'press', 'clear', 'resolve', 'construct', 'destroy']
		const axes = { root: ['home', 'away'] }
		const chart = {
			states,
			events,
			initial: ['waiting'],
			terminal: ['destroyed'],
			guards: buildMatrixSubjects(axes),
		}
		const tables = [
			{
				table: requireValue(transitions),
				subjects: buildMatrixSubjects({ from: states, event: events, ...axes }),
				keys: ['to', 'answers', 'proof'],
			},
			{
				table: requireValue(owners),
				subjects: buildMatrixSubjects({
					owner: ['nobody', 'own', 'other', 'manual'],
					act: SCOPE_ACTS,
					configured: [true, false],
				}),
				keys: ['becomes', 'button', 'owner-proof'],
			},
			{
				table: requireValue(calls),
				subjects: buildMatrixSubjects({ during: ['stop', 'destroy'], call: SCOPE_CALLS }),
				keys: ['reply', 'leaves', 'rest', 'call-proof'],
			},
			{
				table: requireValue(failures),
				subjects: buildMatrixSubjects({
					failure: ['boot', 'route', 'dismiss', 'teardown', 'build'],
				}),
				keys: ['siblings', 'report', 'failure-proof'],
			},
			{
				table: requireValue(statics),
				subjects: [
					...buildMatrixSubjects({
						input: ['host', 'selector', 'coded', 'moved'],
						holds: ['live', 'ended', 'nothing'],
					}),
					...buildMatrixSubjects({
						input: ['empty', 'absent', 'drawing', 'malformed'],
						holds: ['nothing'],
					}),
				],
				keys: ['finds', 'gives', 'bootstrap', 'static-proof'],
			},
		]
		expect(tables.map(({ table }) => table.rows.length).reduce((sum, size) => sum + size, 0)).toBe(
			matrix.rows.length,
		)
		expect(scanMatrixTransitions(requireValue(transitions), chart)).toStrictEqual([])
		for (const { table, subjects, keys } of tables) {
			const dropped = dropMatrixRow(table, requireValue(table.rows[0]).id)
			for (const key of keys) {
				expect(scanMatrixSilent(table, subjects, key, 'ruled')).toStrictEqual([])
				expect(scanMatrixSilent(dropped, subjects, key, 'ruled').length).toBeGreaterThan(0)
			}
			expect(scanMatrixIdle(table, subjects)).toStrictEqual([])
		}
		expect(scanMatrixUnlisted(requireValue(owners), 'act', SCOPE_ACTS)).toStrictEqual([])
		expect(collectUnprovenRows(matrix)).toStrictEqual([])

		expect(
			scanMatrixTransitions(requireValue(transitions), {
				...chart,
				states: [...states, 'phantom'],
			}).map(({ id, detail }) => `${id}: ${detail}`),
		).toContain('phantom: state is unreachable from initial')
		expect(
			scanMatrixUnlisted(requireValue(calls), 'call', [...SCOPE_CALLS, 'phantom']).map(
				({ id }) => id,
			),
		).toContain('phantom')
		expect(
			scanMatrix(appendMatrixConflict(matrix, 'scope-38', 'becomes', 'own')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
	})

	it('proves wizard.md moves, jumps, handlers, refusals, counts, markers, presses, refusal tone, shared tone, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'wizard')
		const moves = filterMatrixRows(matrix, (row) => row.section === 'Moves')
		const jumps = filterMatrixRows(matrix, (row) => row.section === 'Jumps')
		const handlers = filterMatrixRows(matrix, (row) => row.section === 'Handlers of show')
		const refusals = filterMatrixRows(matrix, (row) => row.section === 'Refusals')
		const counts = filterMatrixRows(matrix, (row) => row.section === 'Counts')
		const markers = filterMatrixRows(matrix, (row) => row.section === 'Markers')
		const presses = buildMatrixSubjects({
			from: ['first', 'middle', 'last', 'destroyed'],
			event: ['next', 'back', 'marker', 'submit', 'reset', 'destroy'],
			fields: ['valid', 'refused'],
		})
		const calls = buildMatrixSubjects({
			from: ['first'],
			event: ['jump'],
			fields: ['valid', 'refused'],
			way: ['clear', 'open'],
		})
		const answers = buildMatrixSubjects({ handler: ['prevents', 'shows', 'destroys'] })
		const fields = buildMatrixSubjects({ field: ['bound', 'native'] })
		const kinds = buildMatrixSubjects({ kind: ['text', 'barred', 'radios', 'combobox'] })
		const places = buildMatrixSubjects({ place: ['before', 'at', 'after'] })
		const buttons = filterMatrixRows(matrix, (row) => row.section === 'Presses')
		const verdicts = buildMatrixSubjects({
			press: ['inner', 'outer', 'marker'],
			verdict: ['allowed', 'prevented'],
		})
		expect(scanMatrixSilent(buttons, verdicts, 'answers')).toStrictEqual([])
		expect(scanMatrixIdle(buttons, verdicts)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(buttons, 'wizard-32'), verdicts, 'answers')).toHaveLength(
			3,
		)
		const pageRefusals = filterMatrixRows(matrix, (row) => row.section === 'Page refusals')
		const returnedElements = filterMatrixRows(matrix, (row) => row.section === 'Returned elements')
		const callers = buildMatrixSubjects({
			caller: ['next', 'jump', 'submit'],
			page: ['clear', 'foreign', 'part', 'throws'],
		})
		const returns = buildMatrixSubjects({
			returned: ['control', 'calendar', 'both', 'earlier'],
		})
		for (const key of ['lands', 'submits', 'throws'])
			expect(scanMatrixSilent(pageRefusals, callers, key)).toStrictEqual([])
		for (const key of ['tally', 'paints', 'focus'])
			expect(scanMatrixSilent(returnedElements, returns, key)).toStrictEqual([])
		expect(scanMatrixIdle(pageRefusals, callers)).toStrictEqual([])
		expect(scanMatrixIdle(returnedElements, returns)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(pageRefusals, 'wizard-40'), callers, 'lands'),
		).toHaveLength(1)
		expect(
			scanMatrixSilent(dropMatrixRow(returnedElements, 'wizard-43'), returns, 'focus'),
		).toHaveLength(1)
		for (const key of ['to', 'emits']) {
			expect(scanMatrixSilent(moves, presses, key)).toStrictEqual([])
			expect(scanMatrixSilent(jumps, calls, key)).toStrictEqual([])
		}
		for (const key of ['shows', 'reports'])
			expect(scanMatrixSilent(handlers, answers, key)).toStrictEqual([])
		expect(scanMatrixSilent(refusals, fields, 'marks')).toStrictEqual([])
		expect(scanMatrixSilent(counts, kinds, 'count')).toStrictEqual([])
		for (const key of ['button', 'holds'])
			expect(scanMatrixSilent(markers, places, key)).toStrictEqual([])
		expect(scanMatrixIdle(moves, presses)).toStrictEqual([])
		expect(scanMatrixIdle(jumps, calls)).toStrictEqual([])
		expect(scanMatrixIdle(handlers, answers)).toStrictEqual([])
		expect(scanMatrixIdle(refusals, fields)).toStrictEqual([])
		expect(scanMatrixIdle(counts, kinds)).toStrictEqual([])
		expect(scanMatrixIdle(markers, places)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(counts, 'wizard-29'), kinds, 'count')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(moves, 'wizard-1'), presses, 'to')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(jumps, 'wizard-18'), calls, 'emits')).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(markers, 'wizard-26'), places, 'button')).toHaveLength(1)

		const refusalTone = filterMatrixRows(matrix, (row) => row.section === 'Refusal tone')
		const sharedTone = filterMatrixRows(matrix, (row) => row.section === 'Shared tone')
		const refusalToneSubjects = buildMatrixSubjects({
			toned: ['ancestor', 'self', 'absent'],
			exit: ['move', 'reset', 'destroy'],
			edited: [false, true],
		})
		const sharedToneSubjects = buildMatrixSubjects({
			'first-hold': ['wizard', 'confirm'],
			'first-end': ['wizard', 'confirm'],
			edited: [false, true],
		})
		for (const key of ['refused-tone', 'after-tone', 'tone-proof'])
			expect(scanMatrixSilent(refusalTone, refusalToneSubjects, key)).toStrictEqual([])
		for (const key of ['mid-tone', 'final-tone', 'shared-proof'])
			expect(scanMatrixSilent(sharedTone, sharedToneSubjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(refusalTone, refusalToneSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(sharedTone, sharedToneSubjects)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(refusalTone, 'wizard-47'), refusalToneSubjects, 'after-tone'),
		).toHaveLength(6)
		expect(
			scanMatrixSilent(dropMatrixRow(sharedTone, 'wizard-50'), sharedToneSubjects, 'mid-tone'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(refusalTone, 'wizard-47', 'after-tone', 'page')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrix(appendMatrixConflict(sharedTone, 'wizard-50', 'mid-tone', 'danger')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
	})

	it('proves time.md, clock.md, and timer.md texts, transitions, events, marks, hidden pages, and planted faults', () => {
		const time = readMatrix(MATRIX_ROOT, 'time')
		const matrix = readMatrix(MATRIX_ROOT, 'timer')
		const transitions = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const events = filterMatrixRows(matrix, (row) => row.section === 'Events')
		const marks = filterMatrixRows(matrix, (row) => row.section === 'Marks')
		const pages = filterMatrixRows(matrix, (row) => row.section === 'Hidden page')
		const flags = [true, false]
		const clock = readMatrix(MATRIX_ROOT, 'clock')
		const values = buildMatrixSubjects({ datetime: ['absent', 'valid', 'invalid'] })
		const texts = buildMatrixSubjects({
			unit: ['absent', 'minute', 'second', 'hour'],
			zone: ['absent', 'known', 'unknown'],
			datetime: ['absent', 'valid', 'invalid'],
		})
		const calls = buildMatrixSubjects({
			from: ['idle', 'active', 'paused', 'ended', 'destroyed'],
			event: ['start', 'pause', 'resume', 'lap', 'clear', 'destroy', 'elapse'],
			counts: ['up', 'down', 'until'],
		}).filter(({ from, counts }) => counts !== 'until' || (from !== 'idle' && from !== 'paused'))
		const ticks = buildMatrixSubjects({ crossed: [0, 1, 2], left: flags })
		const views = buildMatrixSubjects({ page: ['visible', 'hidden'], runs: ['up', 'down'] })
		for (const key of ['writes', 'reports'])
			expect(scanMatrixSilent(time, values, key)).toStrictEqual([])
		expect(scanMatrixIdle(time, values)).toStrictEqual([])
		for (const key of ['writes', 'stamp', 'reports'])
			expect(scanMatrixSilent(clock, texts, key)).toStrictEqual([])
		expect(scanMatrixIdle(clock, texts)).toStrictEqual([])
		expect(scanMatrixSilent(transitions, calls, 'to')).toStrictEqual([])
		expect(scanMatrixSilent(events, calls, 'emits')).toStrictEqual([])
		expect(scanMatrixSilent(marks, ticks, 'says')).toStrictEqual([])
		for (const key of ['text', 'zero'])
			expect(scanMatrixSilent(pages, views, key)).toStrictEqual([])
		expect(scanMatrixIdle(transitions, calls)).toStrictEqual([])
		expect(scanMatrixIdle(events, calls)).toStrictEqual([])
		expect(scanMatrixIdle(marks, ticks)).toStrictEqual([])
		expect(scanMatrixIdle(pages, views)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(clock, 'clock-4'), texts, 'reports')).toHaveLength(9)
		expect(scanMatrixSilent(dropMatrixRow(transitions, 'timer-7'), calls, 'to')).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(marks, 'timer-37'), ticks, 'says')).toHaveLength(1)
	})

	it('proves tagger.md admission, field keys, reentrant calls, batches, removal controls, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'tagger')
		const admission = filterMatrixRows(matrix, (row) => row.section === 'Admission')
		const keys = filterMatrixRows(matrix, (row) => row.section === 'Field keys')
		const calls = filterMatrixRows(matrix, (row) => row.section === 'Reentrant calls')
		const tokens = ['blank', 'free', 'value', 'label', 'withheld', 'disabled']
		const guards = ['nothing', 'shift', 'control', 'meta', 'alt', 'composing', 'coded', 'prevented']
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
		const batches = filterMatrixRows(matrix, (row) => row.section === 'Batches')
		const pastes = buildMatrixSubjects({ batch: ['distinct', 'repeated', 'parted'] })
		const controls = filterMatrixRows(matrix, (row) => row.section === 'Removal controls')
		const chips = filterMatrixRows(matrix, (row) => row.section === 'Chip controls')
		const buttons = ['remove', 'page']
		const chipInputs = [
			'press',
			'Enter',
			'Space',
			'Backspace',
			'Delete',
			'ArrowLeft',
			'ArrowRight',
			'Escape',
		]
		const blocks = buildMatrixSubjects({
			button: buttons,
			block: ['select', 'fieldset', 'readonly', 'composing'],
			moment: ['adopted', 'later'],
			phase: ['blocked', 'released'],
		})
		const chipSubjects = buildMatrixSubjects({
			button: buttons,
			input: chipInputs,
			neighbor: flags,
		})
		const sources = filterMatrixRows(matrix, (row) => row.section === 'Sources')
		const filters = ['local', 'remote']
		const sourceSteps = [
			'type',
			'retype',
			'press',
			'answer',
			'empty',
			'commit',
			'enter-busy',
			'enter-settled',
			'reject',
			'retry',
			'reset',
			'disable',
			'destroy',
		]
		const sourceSubjects = [
			...buildMatrixSubjects({
				filter: ['local'],
				step: ['type', 'retype', 'press'],
				strict: flags,
			}),
			...buildMatrixSubjects({ filter: ['remote'], step: sourceSteps, strict: flags }),
		]
		expect(scanMatrixUnlisted(sources, 'filter', filters)).toStrictEqual([])
		expect(scanMatrixUnlisted(sources, 'step', sourceSteps)).toStrictEqual([])
		for (const key of ['request', 'rows', 'selected', 'status'])
			expect(scanMatrixSilent(sources, sourceSubjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(sources, sourceSubjects)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(sources, 'tagger-46'), sourceSubjects, 'request'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(sources, 'tagger-46', 'selected', 'refused')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(scanMatrixUnlisted(controls, 'button', buttons)).toStrictEqual([])
		expect(scanMatrixUnlisted(chips, 'button', buttons)).toStrictEqual([])
		expect(scanMatrixUnlisted(chips, 'input', chipInputs)).toStrictEqual([])
		expect(scanMatrixSilent(controls, blocks, 'control')).toStrictEqual([])
		expect(scanMatrixIdle(controls, blocks)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(controls, 'tagger-30'), blocks, 'control')).toHaveLength(
			8,
		)
		expect(scanMatrixSilent(dropMatrixRow(controls, 'tagger-31'), blocks, 'control')).toHaveLength(
			16,
		)
		for (const key of ['chip', 'focus', 'event'])
			expect(scanMatrixSilent(chips, chipSubjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(chips, chipSubjects)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(chips, 'tagger-39'), chipSubjects, 'chip')).toHaveLength(
			16,
		)
		expect(scanMatrixUnlisted(admission, 'token', tokens)).toStrictEqual([])
		expect(scanMatrixUnlisted(keys, 'guard', guards)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'during', during)).toStrictEqual([])
		expect(scanMatrixUnlisted(calls, 'call', call)).toStrictEqual([])
		for (const key of ['said', 'place'])
			expect(scanMatrixSilent(batches, pastes, key)).toStrictEqual([])
		expect(scanMatrixIdle(batches, pastes)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(batches, 'tagger-26'), pastes, 'said')).toHaveLength(3)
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
			scanMatrix(appendMatrixConflict(admission, 'tagger-3', 'outcome', 'limit')).map(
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

	it('proves interval.md limits, settlement, construction, pointer reach, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'interval')
		const limits = filterMatrixRows(matrix, (row) => row.section === 'Limits')
		const settlement = filterMatrixRows(matrix, (row) => row.section === 'Settlement')
		const construction = filterMatrixRows(matrix, (row) => row.section === 'Construction')
		const reach = filterMatrixRows(matrix, (row) => row.section === 'Pointer reach')
		const events = buildMatrixSubjects({
			thumb: ['low', 'high'],
			asked: ['inside', 'past'],
			moved: [true, false],
			source: ['input', 'change'],
		})
		const settlements = buildMatrixSubjects({
			source: ['reset', 'boot', 'refresh', 'destroyed'],
			fault: ['nothing'],
		})
		const faults = buildMatrixSubjects({
			source: ['boot'],
			fault: ['anatomy', 'options'],
		})
		const presses = buildMatrixSubjects({
			place: ['track', 'overlap'],
			side: ['start', 'end'],
			disabled: [false, true],
		})
		expect(matrix.rows).toHaveLength(38)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(limits, 'thumb', ['low', 'high'])).toStrictEqual([])
		expect(scanMatrixUnlisted(limits, 'asked', ['inside', 'past'])).toStrictEqual([])
		expect(scanMatrixUnlisted(limits, 'source', ['input', 'change'])).toStrictEqual([])
		expect(
			scanMatrixUnlisted(settlement, 'source', [
				'reset',
				'restore',
				'boot',
				'refresh',
				'destroyed',
			]),
		).toStrictEqual([])
		expect(scanMatrixUnlisted(construction, 'fault', ['anatomy', 'options'])).toStrictEqual([])
		expect(scanMatrixUnlisted(reach, 'place', ['track', 'overlap'])).toStrictEqual([])
		expect(scanMatrixUnlisted(reach, 'side', ['start', 'end'])).toStrictEqual([])
		for (const key of ['held', 'event']) {
			expect(scanMatrixSilent(limits, events, key)).toStrictEqual([])
			expect(scanMatrixSilent(settlement, settlements, key)).toStrictEqual([])
			expect(scanMatrixSilent(construction, faults, key)).toStrictEqual([])
		}
		expect(scanMatrixSilent(reach, presses, 'reaches')).toStrictEqual([])
		expect(scanMatrixIdle(limits, events)).toStrictEqual([])
		expect(scanMatrixIdle(settlement, settlements)).toStrictEqual([])
		expect(scanMatrixIdle(construction, faults)).toStrictEqual([])
		expect(scanMatrixIdle(reach, presses)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(limits, 'interval-5'), events, 'event')).toHaveLength(8)
		expect(
			scanMatrixSilent(dropMatrixRow(settlement, 'interval-6'), settlements, 'held'),
		).toHaveLength(1)
		expect(scanMatrixSilent(dropMatrixRow(reach, 'interval-12'), presses, 'reaches')).toHaveLength(
			2,
		)
		expect(
			scanMatrix(appendMatrixConflict(limits, 'interval-1', 'event', 'stopped')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
	})

	it('proves tile.md paint, contrast scopes, layout and direction, impossible pairs, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'tile')
		const paint = filterMatrixRows(matrix, (row) => row.section === 'Paint and check')
		const contrast = filterMatrixRows(matrix, (row) => row.section === 'Contrast scopes')
		const layout = filterMatrixRows(matrix, (row) => row.section === 'Layout and direction')
		const refusal = filterMatrixRows(matrix, (row) => row.section === 'Refusal')
		const impossible = filterMatrixRows(matrix, (row) => row.section === 'Impossible pairs')
		const refusals = ['class', 'validated', 'absent']
		const refusalSubjects = buildMatrixSubjects({
			structure: ['after', 'around'],
			contrast: ['plain', 'field'],
			refusal: refusals,
		})
		expect(scanMatrixUnlisted(refusal, 'refusal', refusals)).toStrictEqual([])
		expect(scanMatrixSilent(refusal, refusalSubjects, 'mark')).toStrictEqual([])
		expect(scanMatrixIdle(refusal, refusalSubjects)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(refusal, 'tile-31'), refusalSubjects, 'mark'),
		).toHaveLength(4)
		const controls = ['radio', 'checkbox']
		const phases = [
			'unchecked',
			'checked',
			'hover',
			'focus-visible',
			'disabled',
			'checked-disabled',
		]
		const modes = ['light', 'dark']
		const forced = ['off', 'active']
		const scopes = ['plain', 'field', 'outline', 'disabled', 'more']
		const activeScopes = ['field', 'outline', 'disabled', 'more']
		const layouts = ['inline', 'flex-gap']
		const directions = ['ltr', 'rtl']
		const paintSubjects = [
			...buildMatrixSubjects({
				control: controls,
				structure: ['after'],
				variant: ['btn-body'],
				phase: phases,
				mode: modes,
				contrast: ['plain'],
				forced,
			}),
			...buildMatrixSubjects({
				control: controls,
				structure: ['around'],
				variant: ['card'],
				phase: phases,
				mode: modes,
				contrast: ['plain'],
				forced,
			}),
		]
		const contrastSubjects = [
			...buildMatrixSubjects({
				structure: ['after'],
				variant: ['btn-body'],
				phase: ['unchecked', 'checked', 'checked-disabled'],
				contrast: activeScopes,
				forced: ['off'],
			}),
			...buildMatrixSubjects({
				structure: ['after'],
				variant: ['btn-outline'],
				phase: ['unchecked', 'checked', 'checked-disabled'],
				contrast: scopes,
				forced: ['off'],
			}),
			...buildMatrixSubjects({
				structure: ['around'],
				variant: ['card'],
				phase: ['unchecked', 'checked', 'checked-disabled'],
				contrast: activeScopes,
				forced: ['off'],
			}),
		]
		const layoutSubjects = buildMatrixSubjects({
			structure: ['after', 'around'],
			layout: layouts,
			dir: directions,
		})
		const impossibleSubjects = [
			{ structure: 'multi', variant: 'card', phase: 'checked', contrast: 'plain', forced: 'off' },
			{
				structure: 'mixed',
				variant: 'btn-body',
				phase: 'checked',
				contrast: 'plain',
				forced: 'off',
			},
			{ structure: 'after', variant: 'card', phase: 'checked', contrast: 'plain', forced: 'off' },
			{
				structure: 'around',
				variant: 'btn-body',
				phase: 'checked',
				contrast: 'field',
				forced: 'off',
			},
			{
				structure: 'around',
				variant: 'btn-outline',
				phase: 'checked',
				contrast: 'plain',
				forced: 'off',
			},
		]
		expect(matrix.rows).toHaveLength(31)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(paint, 'control', controls)).toStrictEqual([])
		expect(scanMatrixUnlisted(paint, 'phase', phases)).toStrictEqual([])
		expect(scanMatrixUnlisted(paint, 'mode', modes)).toStrictEqual([])
		expect(scanMatrixUnlisted(paint, 'forced', forced)).toStrictEqual([])
		expect(scanMatrixUnlisted(contrast, 'contrast', scopes)).toStrictEqual([])
		expect(scanMatrixUnlisted(layout, 'layout', layouts)).toStrictEqual([])
		expect(scanMatrixUnlisted(layout, 'dir', directions)).toStrictEqual([])
		for (const key of ['fill', 'edge', 'check', 'shift'])
			expect(scanMatrixSilent(paint, paintSubjects, key)).toStrictEqual([])
		for (const key of ['fill', 'edge'])
			expect(scanMatrixSilent(contrast, contrastSubjects, key)).toStrictEqual([])
		for (const key of ['gap', 'side', 'shift'])
			expect(scanMatrixSilent(layout, layoutSubjects, key)).toStrictEqual([])
		expect(scanMatrixSilent(impossible, impossibleSubjects, 'ruling')).toStrictEqual([])
		expect(scanMatrixIdle(paint, paintSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(contrast, contrastSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(layout, layoutSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(impossible, impossibleSubjects)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bforced colors\b/iu, ['forced']],
			[/\bcontrast-field\b/iu, ['contrast', 'variant']],
			[/\bcontrast-outline\b/iu, ['contrast']],
			[/\bcontrast-disabled\b/iu, ['contrast']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(paint, 'tile-2'), paintSubjects, 'fill')).toHaveLength(16)
		expect(
			scanMatrixSilent(dropMatrixRow(contrast, 'tile-13'), contrastSubjects, 'fill'),
		).toHaveLength(2)
		expect(scanMatrixSilent(dropMatrixRow(layout, 'tile-23'), layoutSubjects, 'gap')).toHaveLength(
			4,
		)
		expect(
			scanMatrixSilent(dropMatrixRow(impossible, 'tile-25'), impossibleSubjects, 'ruling'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(paint, 'tile-2', 'fill', 'rest')).map(({ rule }) => rule),
		).toContain('conflict')
	})

	it('proves state.md spinner, control level, untouched levels, impossible pairs, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'state')
		const spinner = filterMatrixRows(matrix, (row) => row.section === 'Spinner')
		const level = filterMatrixRows(matrix, (row) => row.section === 'Control level')
		const untouched = filterMatrixRows(matrix, (row) => row.section === 'Untouched levels')
		const impossible = filterMatrixRows(matrix, (row) => row.section === 'Impossible pairs')
		const sources = ['form', 'page', 'engine']
		const controls = ['button', 'a', 'role-button']
		const containers = ['form', 'row', 'region']
		const hosts = [...controls, ...containers]
		const modes = ['light', 'dark']
		const forced = ['off', 'active']
		const authored = ['absent', 'first', 'second']
		const scripts = ['on', 'absent']
		const spinnerSubjects = [
			...buildMatrixSubjects({
				source: sources,
				attribute: ['aria-busy'],
				value: ['off', 'on', 'other'],
				host: hosts,
				part: ['spinner-border', 'spinner-grow'],
				mode: modes,
				forced,
			}),
			...buildMatrixSubjects({
				source: sources,
				attribute: ['unset', 'aria-pressed', 'aria-expanded'],
				value: ['absent', 'off', 'on'],
				host: hosts,
				part: ['spinner-border', 'spinner-grow'],
				mode: modes,
				forced,
			}),
			...buildMatrixSubjects({
				source: sources,
				attribute: ['aria-busy'],
				value: ['off', 'on'],
				host: hosts,
				part: ['nested-spinner'],
				mode: modes,
				forced,
			}),
		]
		const levelSubjects = [
			...buildMatrixSubjects({
				source: sources,
				attribute: ['aria-busy'],
				value: ['off', 'other', 'on'],
				host: controls,
				part: ['level'],
				content: ['words', 'glyph'],
				authored,
				mode: modes,
				forced,
				script: scripts,
			}),
			...buildMatrixSubjects({
				source: ['page', 'engine'],
				attribute: ['aria-pressed', 'aria-expanded'],
				value: ['off', 'other', 'on'],
				host: controls,
				part: ['level'],
				content: ['glyph'],
				authored,
				mode: modes,
				forced,
				script: scripts,
			}),
			...buildMatrixSubjects({
				source: sources,
				attribute: ['two'],
				value: ['off', 'on', 'mixed'],
				host: controls,
				part: ['level'],
				content: ['glyph'],
				authored,
				mode: modes,
				forced,
				script: scripts,
			}),
		]
		const untouchedSubjects = [
			...buildMatrixSubjects({
				attribute: ['unset'],
				value: ['absent'],
				host: controls,
				part: ['level'],
				authored,
				script: scripts,
			}),
			...buildMatrixSubjects({
				attribute: ['aria-busy', 'aria-pressed', 'aria-expanded', 'unset'],
				value: ['absent', 'off', 'on'],
				host: containers,
				part: ['level'],
				authored,
				script: scripts,
			}),
			...buildMatrixSubjects({
				attribute: ['aria-busy', 'aria-pressed', 'aria-expanded', 'two', 'unset'],
				value: ['absent', 'off', 'on', 'mixed'],
				host: hosts,
				part: ['nested-level'],
				authored,
				script: scripts,
			}),
		]
		const impossibleSubjects = [
			{ attribute: 'aria-busy', value: 'off', host: 'input', part: 'spinner-border' },
			{ attribute: 'aria-pressed', value: 'on', host: 'button', part: 'level', content: 'words' },
			{ attribute: 'aria-expanded', value: 'off', host: 'button', part: 'three-panes' },
		]
		expect(matrix.rows).toHaveLength(18)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(spinner, 'source', sources)).toStrictEqual([])
		expect(scanMatrixUnlisted(spinner, 'host', hosts)).toStrictEqual([])
		expect(scanMatrixUnlisted(spinner, 'mode', modes)).toStrictEqual([])
		expect(scanMatrixUnlisted(spinner, 'forced', forced)).toStrictEqual([])
		expect(
			scanMatrixUnlisted(level, 'attribute', ['aria-busy', 'aria-pressed', 'aria-expanded', 'two']),
		).toStrictEqual([])
		expect(scanMatrixUnlisted(level, 'host', controls)).toStrictEqual([])
		expect(scanMatrixUnlisted(level, 'authored', authored)).toStrictEqual([])
		expect(scanMatrixUnlisted(level, 'script', scripts)).toStrictEqual([])
		expect(scanMatrixUnlisted(untouched, 'host', hosts)).toStrictEqual([])
		for (const key of ['spinner', 'box'])
			expect(scanMatrixSilent(spinner, spinnerSubjects, key)).toStrictEqual([])
		for (const key of ['shown', 'name', 'box'])
			expect(scanMatrixSilent(level, levelSubjects, key)).toStrictEqual([])
		for (const key of ['shown', 'box'])
			expect(scanMatrixSilent(untouched, untouchedSubjects, key)).toStrictEqual([])
		expect(scanMatrixSilent(impossible, impossibleSubjects, 'ruling')).toStrictEqual([])
		expect(scanMatrixIdle(spinner, spinnerSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(level, levelSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(untouched, untouchedSubjects)).toStrictEqual([])
		expect(scanMatrixIdle(impossible, impossibleSubjects)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\bforced colors\b/iu, ['forced']],
			[/\bwithout script\b/iu, ['script']],
			[/\bauthored `active`\b/iu, ['authored']],
			[/\btwo of the three attributes\b/iu, ['attribute']],
			[/\bsubmit `input`\b/iu, ['host']],
			[/\bthird or later pane\b/iu, ['part']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])
		expect(
			scanMatrixSilent(dropMatrixRow(spinner, 'state-1'), spinnerSubjects, 'spinner'),
		).toHaveLength(144)
		expect(scanMatrixSilent(dropMatrixRow(level, 'state-6'), levelSubjects, 'shown')).toHaveLength(
			216,
		)
		expect(
			scanMatrixSilent(dropMatrixRow(untouched, 'state-13'), untouchedSubjects, 'shown'),
		).toHaveLength(18)
		expect(
			scanMatrixSilent(dropMatrixRow(impossible, 'state-16'), impossibleSubjects, 'ruling'),
		).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(level, 'state-6', 'shown', 'first')).map(({ rule }) => rule),
		).toContain('conflict')
	})

	it('proves progress.md share sizing, inline-size transition, reduced motion, and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'progress')
		const hosts = ['bar', 'stacked', 'label', 'plain']
		const shares = ['number', 'empty', 'invalid', 'absent']
		const motions = ['full', 'reduced']
		const tokens = ['default', 'off', 'custom']
		const subjects = buildMatrixSubjects({
			host: hosts,
			share: shares,
			motion: motions,
			token: tokens,
		})
		expect(matrix.rows).toHaveLength(10)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(matrix, 'host', hosts)).toStrictEqual([])
		expect(scanMatrixUnlisted(matrix, 'share', shares)).toStrictEqual([])
		expect(scanMatrixUnlisted(matrix, 'motion', motions)).toStrictEqual([])
		expect(scanMatrixUnlisted(matrix, 'token', tokens)).toStrictEqual([])
		for (const key of ['size', 'glide'])
			expect(scanMatrixSilent(matrix, subjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		const spoken: Parameters<typeof scanMatrixSpoken>[1] = [
			[/\breduced motion\b/iu, ['motion']],
			[/\bfull motion\b/iu, ['motion']],
			[/\bnon-numeric\b/iu, ['share']],
			[/\bstandalone progress track\b/iu, ['host']],
		]
		expect(scanMatrixSpoken(matrix, spoken)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(matrix, 'progress-1'), subjects, 'size')).toHaveLength(3)
		expect(
			scanMatrix(appendMatrixConflict(matrix, 'progress-1', 'glide', 'stopped')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
		expect(
			scanMatrixUnlisted(matrix, 'share', [...shares, 'phantom']).map(({ id }) => id),
		).toStrictEqual(['phantom'])
		expect(
			scanMatrixIdle(
				matrix,
				subjects.filter(({ host }) => host !== 'plain'),
			).map(({ id }) => id),
		).toStrictEqual(['progress-6'])
		expect(
			scanMatrixSpoken(
				replaceMatrixWhy(matrix, 'progress-5', 'Under reduced motion it keeps Bootstrap.'),
				spoken,
			).map(({ id }) => id),
		).toStrictEqual(['progress-5'])
	})

	it('proves floater.md fixed top sticky inset and planted faults', () => {
		const matrix = readMatrix(MATRIX_ROOT, 'floater')
		const fixedTop = filterMatrixRows(matrix, (row) => row.section === 'Fixed top')
		const positions = ['fixed', 'absolute']
		const stickies = ['set', 'unset']
		const subjects = buildMatrixSubjects({ position: positions, sticky: stickies })
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixUnlisted(fixedTop, 'position', positions)).toStrictEqual([])
		expect(scanMatrixUnlisted(fixedTop, 'sticky', stickies)).toStrictEqual([])
		for (const key of ['top', 'cap'])
			expect(scanMatrixSilent(fixedTop, subjects, key)).toStrictEqual([])
		expect(scanMatrixIdle(fixedTop, subjects)).toStrictEqual([])
		expect(scanMatrixSilent(dropMatrixRow(fixedTop, 'floater-63'), subjects, 'top')).toHaveLength(1)
		expect(
			scanMatrix(appendMatrixConflict(fixedTop, 'floater-63', 'top', 'base')).map(
				({ rule }) => rule,
			),
		).toContain('conflict')
	})
})

describe('documented examples', () => {
	it('names only exports, members, options, and events that the types hold, in the guide and in every doc block, beside a planted one', () => {
		const files = readInventory(WORKSPACE_ROOT, ['guides/veneer.md', 'src'], {
			extensions: ['.md', '.ts'],
		})
		const examples = Object.entries(files).flatMap(([file, text]) =>
			listDocumentedExamples(file, text),
		)
		expect(examples.length).toBeGreaterThan(1)
		expect(
			findStaleExamples([
				...examples,
				{ file: 'planted.md', line: 1, code: "createVeneerPalette(host, { mood: 'k' })\n" },
			]),
		).toEqual([expect.stringMatching(/^planted\.md:1: .*'mood' does not exist/u)])
	}, 60000)
})

describe('enterprise-veneer cards', () => {
	it('compiles the names, the required options, the results, the details, and the calls of every card against the source types, beside a planted cell of each column', () => {
		const skill = readSkill(WORKSPACE_ROOT)
		const cards = Object.entries(skill).flatMap(([path, text]) => readSkillCards(path, text))
		const declarations = readFileSync(join(WORKSPACE_ROOT, 'src/browser/types.ts'), 'utf8')
		const names = cards.flatMap((card) => buildSkillNames(card, declarations))
		const held = cards.flatMap(buildSkillAssertions)
		// Every cell of each column stands in a card and gives at least one assertion.
		for (const column of ['Option', 'Event', 'Member'] as const) {
			const cells = collectSkillCells(cards, column)
			expect(cells.filter(({ text }) => !SKILL_SPANS.test(text))).toEqual([])
			const listed = cards.flatMap(({ options, events, members }) =>
				column === 'Option' ? options : column === 'Event' ? events : members,
			)
			expect(listed.length).toBe(
				cells
					.filter(({ text }) => !text.startsWith('`command='))
					.flatMap(({ text }) => readSkillSpans(text)).length,
			)
			expect(names.some((assertion) => assertion.column === column)).toBe(true)
		}
		// An Event cell can also stand outside a card, where the guide proof counts and reads it.
		for (const column of ['Option', 'Member', 'Default', 'Returns', 'Detail', 'Create'] as const)
			expect(collectSkillCells(cards, column).length).toBe(countSkillCells(skill, column))
		for (const column of ['Default', 'Returns', 'Detail', 'Create'] as const)
			expect(
				collectSkillCells(cards, column).filter(
					({ label }) => !held.some((assertion) => `${assertion.label} `.startsWith(`${label} `)),
				),
			).toEqual([])
		const clock = requireValue(cards.find(({ engine }) => engine === 'VeneerClock'))
		const planted = {
			...clock,
			rows: [
				{ Option: '`unit`', Default: 'required' },
				{ Member: '`active`', Returns: '`string`' },
				{ Member: '`refresh()`', Returns: 'elements' },
				{ Event: '`tick.vn.clock`', Detail: '`{ instant }`' },
				{ Event: '`tick.vn.clock`', Detail: 'none' },
				{ Field: 'Create', Value: '`createVeneerClock()`; no plugin' },
				{ Member: '`refresh(day)`', Returns: '`void`' },
			],
		}
		const palette = {
			...requireValue(cards.find(({ engine }) => engine === 'VeneerPalette')),
			rows: [{ Member: '`open({ page, mood })`', Returns: '`boolean`' }],
		}
		const table = {
			...requireValue(cards.find(({ engine }) => engine === 'VeneerTable')),
			rows: [
				{
					Field: 'Create',
					Value:
						'`createVeneerTable(model, table, options)`; `createVeneerTablePlugin(options, resolve)`',
				},
			],
		}
		expect(
			inspectSkillAssertions([
				...names,
				...held,
				...buildSkillNames({ ...clock, options: [...clock.options, 'mood'] }, declarations),
				...[planted, palette, table].flatMap(buildSkillAssertions),
			]),
		).toEqual(
			[
				'VeneerClock Option',
				'VeneerClock Default 1 unit',
				'VeneerClock Returns 1 active',
				'VeneerClock Returns 2 refresh()',
				'VeneerClock Detail 1 tick.vn.clock',
				'VeneerClock Detail 2 tick.vn.clock',
				'VeneerClock Create 1 createVeneerClock',
				'VeneerClock Create 1 createVeneerClockPlugin',
				'VeneerClock Member 3 refresh(day)',
				'VeneerPalette Member 1 open({ page, mood }) 1',
				'VeneerTable Create 1 createVeneerTable 1 model',
				'VeneerTable Create 1 createVeneerTable 2 table',
				'VeneerTable Create 1 createVeneerTablePlugin 1 options',
				'VeneerTable Create 1 createVeneerTablePlugin 2 resolve',
			].map((label) => expect.stringContaining(`${label}: `)),
		)
		for (const row of [
			{ Member: '`active`', Returns: 'whether it runs' },
			{ Member: '`active`', Returns: 'none' },
			{ Event: '`tick.vn.clock`', Detail: 'The detail of `move.vn.tree`' },
			{ Field: 'Create', Value: '`createVeneerClock(host, mood)`; no plugin' },
			{ Field: 'Create', Value: '`createVeneerClock(host, options)` for one host; no plugin' },
		])
			expect(() => buildSkillAssertions({ ...planted, rows: [row] })).toThrow(
				/ stands? in | pairs /u,
			)
		const resizer = {
			...requireValue(cards.find(({ engine }) => engine === 'VeneerResizer')),
			rows: [{ Member: '`resize(size, column)`' }],
		}
		expect(
			scanSkillArguments([...cards, resizer], collectMethodParameters('types.ts', declarations)),
		).toEqual([
			'VeneerResizer Member 1 resize(size, column): size',
			'VeneerResizer Member 1 resize(size, column): column',
		])
	}, 60000)
})

describe('declared names', () => {
	it('refuses each declared name that ends in ing and mirrors nothing', () => {
		const source = readInventory(WORKSPACE_ROOT, ['src', 'app'], { extensions: ['.ts', '.vue'] })
		const setup = readInventory(WORKSPACE_ROOT, ['tests'], { extensions: ['.ts'] })
		const files: Readonly<Record<string, string>> = Object.fromEntries([
			...Object.entries(source).filter(([path]) => !path.startsWith('src/bootstrap/')),
			...Object.entries(setup).filter(
				([path]) =>
					/^tests\/setup[^/.]*\.ts$/u.test(path) &&
					path !== 'tests/setupPolicy.ts' &&
					path !== 'tests/setupDistribution.ts',
			),
		])
		const allowed = { words: PROGRESSIVE_WORDS, tokens: PROGRESSIVE_TOKENS }
		const planted = {
			'planted-interface.ts': 'export interface ClockReading { readonly count: number }\n',
			'planted-member.ts': 'export class Lane { #waiting = false }\n',
			'planted-local.ts': 'export function run(): number { const loading = 1; return loading }\n',
			'planted-plural.ts': 'export const readings = 1\n',
			'planted-compound.ts': 'export function readWaitingRow(): number { return 1 }\n',
			'planted-union.ts': "export type Phase = 'ready' | 'saving'\n",
		}
		expect(
			Object.entries(planted).map(([path, text]) =>
				scanProgressiveNames({ [path]: text }, allowed),
			),
		).toStrictEqual([
			['planted-interface.ts:1: InterfaceDeclaration ClockReading (reading)'],
			['planted-member.ts:1: PropertyDeclaration #waiting (waiting)'],
			['planted-local.ts:1: VariableDeclaration loading (loading)'],
			['planted-plural.ts:1: VariableDeclaration readings (reading)'],
			['planted-compound.ts:1: FunctionDeclaration readWaitingRow (waiting)'],
			["planted-union.ts:1: UnionLiteral 'saving' (saving)"],
		])
		const baseline = scanProgressiveNames(files, allowed)
		expect(
			PROGRESSIVE_WORDS.filter(
				({ word }) =>
					scanProgressiveNames(files, {
						words: PROGRESSIVE_WORDS.filter((entry) => entry.word !== word),
						tokens: PROGRESSIVE_TOKENS,
					}).length <= baseline.length,
			),
		).toStrictEqual([])
		expect(
			PROGRESSIVE_TOKENS.filter(
				({ word }) =>
					scanProgressiveNames(files, {
						words: PROGRESSIVE_WORDS,
						tokens: PROGRESSIVE_TOKENS.filter((entry) => entry.word !== word),
					}).length <= baseline.length,
			),
		).toStrictEqual([])
		expect(baseline).toStrictEqual([])
	})
})

describe.each(VENEER_MATRIX_PAIRS)('enterprise-veneer $file', (pair) => {
	it('reports zero structural or conflict findings from scanMatrix', () => {
		const chained = readMatrix(VENEER_MATRIX_ROOT, pair.scope)
		expect(scanMatrix(chained)).toStrictEqual([])
	})

	it('concludes one task with no conflict for every non-refused base subject and fires every active row', () => {
		const base = readMatrix(BOOTSTRAP_MATRIX_ROOT, pair.base)
		const chained = readMatrix(VENEER_MATRIX_ROOT, pair.scope)
		const baseDefaults = readMatrixDefaults(
			readFileSync(join(BOOTSTRAP_MATRIX_ROOT, `${pair.base}.md`), 'utf8'),
		)
		const chainedDefaults = readMatrixDefaults(
			readFileSync(join(VENEER_MATRIX_ROOT, pair.file), 'utf8'),
		)
		const baseSubjects = pair.subjects.map((subject) => ({ ...baseDefaults, ...subject }))
		expect(scanMatrixSilent(base, baseSubjects, pair.outcome)).toStrictEqual([])
		const joined = buildChainedSubjects(
			base,
			pair.outcome,
			baseDefaults,
			chainedDefaults,
			pair.subjects,
		)
		expect(joined.length).toBeGreaterThan(0)
		expect(scanMatrixSilent(chained, joined, 'task')).toStrictEqual([])
		expect(scanChainedTasks(chained, joined)).toStrictEqual([])
		expect(scanMatrixIdle(chained, joined)).toStrictEqual([])
	})

	it('lists every non-refused base outcome value in its condition column', () => {
		const base = readMatrix(BOOTSTRAP_MATRIX_ROOT, pair.base)
		const chained = readMatrix(VENEER_MATRIX_ROOT, pair.scope)
		const outcomes = collectBaseOutcomes(base, chained)
		expect(outcomes.length).toBeGreaterThan(0)
		expect(
			outcomes.flatMap(({ column, values }) => scanMatrixUnlisted(chained, column, values)),
		).toStrictEqual([])
	})

	it('matches every concluded task to one Task cell of selection.md', () => {
		const chained = readMatrix(VENEER_MATRIX_ROOT, pair.scope)
		const tasks = collectChainedTasks(chained)
		const selection = readSelectionTasks(
			readFileSync(join(VENEER_MATRIX_ROOT, 'selection.md'), 'utf8'),
		)
		expect(tasks.length).toBeGreaterThan(0)
		expect(scanSelectionTasks(tasks, selection)).toStrictEqual([])
	})

	it('prints the row task and exits 0 on the example, and exits 3 naming an absent fact', () => {
		const basePath = join(BOOTSTRAP_MATRIX_ROOT, `${pair.base}.md`)
		const chainedPath = join(VENEER_MATRIX_ROOT, pair.file)
		const resolved = executeResolveScript(basePath, chainedPath, pair.example.facts)
		expect(resolved.status).toBe(0)
		expect(resolved.stdout).toContain(`task: ${pair.example.task} (${pair.example.row})`)
		const command = `node SCRIPT BASE ${pair.scope.toUpperCase()}${pair.example.facts.map((fact) => ` --fact ${fact}`).join('')}\n`
		expect(readSkillFences(readFileSync(chainedPath, 'utf8'))).toStrictEqual([
			{ language: 'sh', code: command },
		])
		const reduced = pair.example.facts.filter((fact) => !fact.startsWith(`${pair.example.absent}=`))
		expect(reduced).toHaveLength(pair.example.facts.length - 1)
		const absent = executeResolveScript(basePath, chainedPath, reduced)
		expect(absent.status).toBe(3)
		expect(absent.stdout).toMatch(new RegExp(`^${pair.example.absent}:`, 'mu'))
	})

	it('names in each row of its path table the base matrix and the script that the package ships', () => {
		const markdown = readFileSync(join(VENEER_MATRIX_ROOT, pair.file), 'utf8')
		const basePath = join(BOOTSTRAP_MATRIX_ROOT, `${pair.base}.md`)
		const [title] = readSkillHeadings(readFileSync(basePath, 'utf8'))
		expect(markdown).toContain(`take \`BASE\` (its ${title} matrix)`)
		const cells = readSkillTables(markdown)
			.flat()
			.filter((row) => row['Stands under'] !== undefined)
			.map((row) => Object.values(row).flatMap(readSkillSpans))
		expect(cells.map(([place]) => place)).toStrictEqual([
			'node_modules/@orkestrel/',
			'.agents/skills/',
		])
		expect(
			cells.every(([place = '', ...paths]) => paths.every((path) => path.startsWith(place))),
		).toBe(true)
		// The package ships the `.agents/` tree of its checkout under `host/`, without the opening dot.
		const paths = cells.map(([, ...row]) =>
			row.map((path) =>
				join(
					WORKSPACE_ROOT,
					path.replace(/^\.agents\//u, 'node_modules/@orkestrel/scaffold/dist/host/agents/'),
				),
			),
		)
		expect(paths).toStrictEqual([
			[basePath, BOOTSTRAP_RESOLVE_SCRIPT],
			[basePath, join(BOOTSTRAP_MATRIX_ROOT, '..', 'scripts', 'resolve.ts')],
		])
		expect(paths.flat().filter((path) => !existsSync(path))).toStrictEqual([])
	})

	it('assumes each value of its Defaults table where the facts leave the column out', () => {
		const basePath = join(BOOTSTRAP_MATRIX_ROOT, `${pair.base}.md`)
		const chainedPath = join(VENEER_MATRIX_ROOT, pair.file)
		expect(
			pair.defaults.map(({ facts }) => {
				const { status, stdout } = executeResolveScript(basePath, chainedPath, facts)
				return { status, row: /^task: .+ \((.+)\)$/mu.exec(stdout)?.[1], stdout }
			}),
		).toStrictEqual(
			pair.defaults.map(({ assumed, row }) => ({
				status: 0,
				row,
				stdout: expect.stringMatching(
					new RegExp(assumed.map((fact) => `^assumed: ${fact}$`).join('[\\s\\S]*'), 'mu'),
				),
			})),
		)
		const named = pair.defaults.flatMap(({ assumed }) => assumed.map((fact) => fact.split('=')))
		expect(Object.fromEntries(named)).toStrictEqual(
			Object.fromEntries(
				Object.entries(readMatrixDefaults(readFileSync(chainedPath, 'utf8'))).map(
					([column, value]) => [column, String(value)],
				),
			),
		)
	})

	it('prints for each task the Take cell and the sections of the Open cell of its selection row, and no task after a refusal', () => {
		const base = readMatrix(BOOTSTRAP_MATRIX_ROOT, pair.base)
		const chained = readMatrix(VENEER_MATRIX_ROOT, pair.scope)
		const basePath = join(BOOTSTRAP_MATRIX_ROOT, `${pair.base}.md`)
		const chainedPath = join(VENEER_MATRIX_ROOT, pair.file)
		const files = {
			...Object.fromEntries(
				Object.entries(readSkill(WORKSPACE_ROOT)).map(([path, text]) => [basename(path), text]),
			),
			[basename(basePath)]: readFileSync(basePath, 'utf8'),
		}
		const facts = indexRowFacts(
			base,
			chained,
			pair.outcome,
			readMatrixDefaults(files[basename(basePath)] ?? ''),
			readMatrixDefaults(files[pair.file] ?? ''),
			pair.subjects,
		)
		const selection = readSkillTables(files['selection.md'] ?? '').flat()
		const refusals = base.rows.filter(({ outcomes }) =>
			outcomes.some(({ key, value }) => key === pair.outcome && value === 'refused'),
		)
		const runs = chained.rows.flatMap(({ id, checks, outcomes }) =>
			checks
				.filter(({ field }) => field === pair.outcome)
				.flatMap(({ value }) => value)
				.map((value) => ({
					id,
					key: `${id} ${String(value)}`,
					task: String(outcomes.find(({ key }) => key === 'task')?.value),
				})),
		)
		expect([...facts.keys()].toSorted()).toStrictEqual(
			[...runs.map(({ key }) => key), ...refusals.map(({ id }) => `${id} refused`)].toSorted(),
		)
		expect(
			runs.flatMap(({ id, key, task }) => {
				const report = executeResolveScript(basePath, chainedPath, requireValue(facts.get(key)))
				expect(report.status, `${key}: ${report.stderr}`).toBe(0)
				expect(report.stdout).toContain(`\ntask: ${task} (${id})\n`)
				return scanRecipeReport(
					report.stdout,
					requireValue(selection.find(({ Task }) => Task === task)),
					files,
				).map((finding) => `${key}: ${finding}`)
			}),
		).toStrictEqual([])
		expect(
			refusals.map(({ id }) => {
				const report = executeResolveScript(
					basePath,
					chainedPath,
					requireValue(facts.get(`${id} refused`)),
				)
				expect(report.stdout).toContain(`${pair.outcome}: refused (${id})\n`)
				return [report.status, /^(?:task|take|open|recipe): /mu.test(report.stdout)]
			}),
		).toStrictEqual(refusals.map(() => [0, false]))
	}, 60_000)

	it('catches a dropped row and a planted conflict with the same readings', () => {
		const base = readMatrix(BOOTSTRAP_MATRIX_ROOT, pair.base)
		const chained = readMatrix(VENEER_MATRIX_ROOT, pair.scope)
		const baseDefaults = readMatrixDefaults(
			readFileSync(join(BOOTSTRAP_MATRIX_ROOT, `${pair.base}.md`), 'utf8'),
		)
		const chainedDefaults = readMatrixDefaults(
			readFileSync(join(VENEER_MATRIX_ROOT, pair.file), 'utf8'),
		)
		const joined = buildChainedSubjects(
			base,
			pair.outcome,
			baseDefaults,
			chainedDefaults,
			pair.subjects,
		)
		const dropped = dropMatrixRow(chained, pair.control.row)
		expect(scanMatrixSilent(dropped, joined, 'task').length).toBeGreaterThan(0)
		expect(scanChainedTasks(dropped, joined).length).toBeGreaterThan(0)
		const clashed = appendMatrixConflict(chained, pair.control.row, 'task', pair.control.conflict)
		expect(scanMatrix(clashed).map(({ rule }) => rule)).toContain('conflict')
		expect(scanChainedTasks(clashed, joined).length).toBeGreaterThan(0)
	})
})

describe('enterprise-veneer claims', () => {
	const skill = readSkill(WORKSPACE_ROOT)
	const files = Object.keys(skill).map((path) => ({ path, scope: inferClaimScope(path) }))
	const headings = Object.values(skill).flatMap(readSkillHeadings)
	// One read of the test tree takes seconds, so the cases share it.
	const { titles, excluded, todo } = readCaseTitles()
	const cases = [...titles, ...excluded, ...todo]
	const matrices = readEngineMatrices()
	const helpers = readEngineHelpers()

	it('holds one claims file for every file of the skill that holds a statement, beside a planted file', () => {
		const planted = { ...skill, 'references/planted-file.md': '# Planted\n\n- Berths close.\n' }
		const scopes = Object.entries(planted)
			.filter(([path, text]) => readSkillStatements(path, text).length > 0)
			.map(([path]) => inferClaimScope(path))
		const held = listMatrices(MATRIX_ROOT).filter((scope) => scope.startsWith('claims'))
		expect(held.filter((scope) => !scopes.includes(scope))).toStrictEqual([])
		expect(scopes.filter((scope) => !held.includes(scope))).toStrictEqual(['claimsPlantedFile'])
		expect(CLAIM_MATRICES.toSorted()).toStrictEqual(
			VENEER_MATRIX_PAIRS.map(({ file }) => `references/${file}`).toSorted(),
		)
	})

	it.for(files)(
		'binds every statement of $path to one row and every row to one statement',
		({ path, scope }) => {
			const matrix = readMatrix(MATRIX_ROOT, scope)
			expect(scanMatrix(matrix)).toStrictEqual([])
			expect(
				scanClaimStatements(matrix, readSkillStatements(path, requireValue(skill[path]))).join(
					'\n',
				),
			).toBe('')
		},
	)

	it('owes no row in any claims file', () => {
		expect(
			files.flatMap(({ scope }) =>
				readMatrix(MATRIX_ROOT, scope)
					.rows.filter(({ state }) => state === 'owed')
					.map(({ id }) => id),
			),
		).toStrictEqual([])
	})

	it('rules each claim by a case that runs in the home of its section, and each direction by words that state no behavior', () => {
		expect(
			files
				.flatMap(({ path, scope }) => {
					const matrix = readMatrix(MATRIX_ROOT, scope)
					const statements = readSkillStatements(path, requireValue(skill[path]))
					return [
						...scanClaimRoles(matrix, statements, headings),
						...scanClaimProofs(matrix, statements, cases, helpers),
						...scanClaimRows(matrix, statements, matrices),
						...scanClaimEvidence(matrix, statements, cases, matrices),
						...scanClaimGrounds(matrix, statements, cases, matrices),
					]
				})
				.join('\n'),
		).toBe('')
	}, 60_000)

	it('reports a statement that was reworded, added, or removed, and the row that a removal leaves', () => {
		const path = 'references/engines-lists.md'
		const text = requireValue(skill[path])
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		const veto = 'Before a pick writes; prevented, the text and the list stay'
		expect(text.split(veto)).toHaveLength(2)
		expect(
			[
				veto,
				'Before a pick writes; prevented, the text and the list go',
				`${veto}; the focus leaves the field`,
				'Before a pick writes',
			].map((words) =>
				scanClaimStatements(matrix, readSkillStatements(path, text.replace(veto, words))),
			),
		).toStrictEqual([
			[],
			[
				expect.stringMatching(
					/^references\/engines-lists\.md § VeneerAutocomplete: no row rules "`select\.vn\.autocomplete` > Fires > prevented, the text and the list go"\n\| claimsEnginesLists-\d+ \| s[\da-f]{12} \| "prevented, the text and the list go" \| \| \| \| \| \| \| \| \|$/u,
				),
				'claimsEnginesLists-32: names no statement of the skill',
			],
			[
				expect.stringContaining(
					'no row rules "`select.vn.autocomplete` > Fires > the focus leaves the field"',
				),
			],
			['claimsEnginesLists-32: names no statement of the skill'],
		])
		expect(
			scanClaimStatements(
				dropMatrixRow(matrix, 'claimsEnginesLists-32'),
				readSkillStatements(path, text),
			),
		).toStrictEqual([expect.stringContaining('prevented, the text and the list stay')])
	})

	it('reports a false statement beside a true one in a line, and two effects that trade their members', () => {
		const path = 'references/engines-lists.md'
		const text = requireValue(skill[path])
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		const empty = 'the field takes any text, and the list closes when nothing matches.'
		expect(text).toContain(empty)
		expect(
			scanClaimStatements(
				matrix,
				readSkillStatements(
					path,
					text.replace(empty, `${empty} The engine then clears the field.`),
				),
			),
		).toStrictEqual([expect.stringContaining('no row rules "The engine then clears the field"')])
		const traded = text
			.replace('| The list shows  ', '| The active option')
			.replace(/(\| `current` [^\n]*)\| The active option/u, '$1| The list shows')
		expect(traded).not.toBe(text)
		expect(scanClaimStatements(matrix, readSkillStatements(path, traded))).toHaveLength(4)
	})

	it('refuses a direction that holds the mark of a behavior, a claim with no evidence, and a retired row', () => {
		const path = 'references/engines-lists.md'
		const statements = readSkillStatements(path, requireValue(skill[path]))
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		expect(scanClaimRoles(matrix, statements, headings)).toStrictEqual([])
		expect(
			scanClaimRoles(
				replaceMatrixOutcome(matrix, 'claimsEnginesLists-45', 'role', 'direction'),
				statements,
				headings,
			),
		).toStrictEqual([
			'claimsEnginesLists-45: a direction takes no home',
			'claimsEnginesLists-45: a direction takes no proof',
			'claimsEnginesLists-45: a direction takes no evidence',
			'claimsEnginesLists-45: a direction gives no order to the reader; prove it as a claim',
			'claimsEnginesLists-45: a direction holds the mark of a behavior, expect',
		])
		expect(
			scanClaimRoles(
				replaceMatrixOutcome(matrix, 'claimsEnginesLists-45', 'evidence', ''),
				statements,
				headings,
			),
		).toStrictEqual(['claimsEnginesLists-45: a claim needs its evidence'])
		expect(
			scanClaimRoles(
				replaceMatrixOutcome(matrix, 'claimsEnginesLists-45', 'role', 'note'),
				statements,
				headings,
			),
		).toStrictEqual(['claimsEnginesLists-45: a row reads claim or direction, not note'])
		const retired = {
			...matrix,
			rows: matrix.rows.map((row) =>
				row.id === 'claimsEnginesLists-45' ? { ...row, state: 'out' as const } : row,
			),
		}
		expect(scanClaimRoles(retired, statements, headings)).toStrictEqual([
			'claimsEnginesLists-45: no row of a claims file is out; cut the statement from the skill',
		])
	})

	it.for([
		['references/engines-content.md', /a closed pane opens/u, 'a closed pane stays closed'],
		['references/scope.md', /toggle with no `dropdown-menu`/u, 'toggle with a `dropdown-menu`'],
		['references/scope.md', /(?<=`closed\.bs\.alert` +\| Alert +\| )No /u, 'Yes'],
		['references/scope.md', /first link(.+)last at its end/u, 'last link$1first at its end'],
		['references/paint.md', /A triangle with/u, 'An octagon with'],
		['references/engines-lists.md', /(?<=The host +\| )You /u, 'Engine '],
		['references/classes.md', /it keeps one mode/u, 'it follows the mode'],
	] as const)(
		'refuses as a direction the behavior that a plant writes over %s at %s',
		([path, words, plant]) => {
			const text = requireValue(skill[path])
			const planted = text.replace(words, plant)
			const matrix = readMatrix(MATRIX_ROOT, inferClaimScope(path))
			const advice = requireValue(
				readMatrix(MATRIX_ROOT, 'claimsEnginesLists').rows.find(
					({ id }) => id === 'claimsEnginesLists-4',
				),
			)
			const before = readSkillStatements(path, text).map((statement) => JSON.stringify(statement))
			const changed = readSkillStatements(path, planted).filter(
				(statement) => !before.includes(JSON.stringify(statement)),
			)
			expect(changed.length).toBeGreaterThan(0)
			expect(
				scanClaimStatements(matrix, readSkillStatements(path, planted)).filter((line) =>
					line.includes('no row rules'),
				),
			).toHaveLength(changed.length)
			const rows = changed.map((statement, index) => ({
				...advice,
				id: `claimsPlant-${String(index + 1)}`,
				checks: advice.checks.map((check) => ({
					...check,
					value: computeClaimDigest(path, statement.heading, statement.subject, statement.text),
				})),
			}))
			expect(scanClaimRoles({ ...matrix, rows }, changed, headings)).toStrictEqual(
				rows.map(
					({ id }) => `${id}: a direction gives no order to the reader; prove it as a claim`,
				),
			)
		},
	)

	it('refuses a proof that names no case, a skipped case, a suite, two cases, or a case of another engine', () => {
		const path = 'references/engines-lists.md'
		const statements = readSkillStatements(path, requireValue(skill[path]))
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		const id = 'claimsEnginesLists-45'
		const file = 'tests/src/browser/VeneerAutocomplete.test.ts'
		const title = 'commits on Tab, keeps the text on Escape, and closes on blur and form reset'
		const actual = requireValue(
			titles.find((registration) => registration.file === file && registration.title === title),
		)
		const others = titles.filter((registration) => registration !== actual)
		expect(scanClaimProofs(matrix, statements, titles, helpers)).toStrictEqual([])
		expect(scanClaimProofs(matrix, statements, others, helpers)).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-45: no case reads /u),
		])
		expect(
			['skip', 'todo', 'skipIf', 'runIf', 'concurrent'].map((modifier) =>
				scanClaimProofs(
					matrix,
					statements,
					[...others, { ...actual, modifiers: [modifier] }],
					helpers,
				),
			),
		).toStrictEqual([
			...['skip', 'todo', 'skipIf', 'runIf'].map((modifier) => [
				expect.stringContaining(`${id}: it.${modifier} can keep the case from its run: `),
			]),
			[],
		])
		// The suite around the case holds the modifier, as the source of a test file writes it.
		expect(
			['.skip', '.todo', '.skipIf(true)', '.runIf(false)', '.each([1])', ''].map((modifier) => {
				const [, inner] = readCaseRegistrations(
					`describe${modifier}('suite', () => {\n\tit('${title}', () => {})\n})`,
				).titles
				return scanClaimProofs(
					matrix,
					statements,
					[...others, { ...requireValue(inner), body: actual.body, file }],
					helpers,
				)
			}),
		).toStrictEqual([
			...['skip', 'todo', 'skipIf', 'runIf'].map((modifier) => [
				expect.stringContaining(`${id}: describe.${modifier} can keep the case from its run: `),
			]),
			[],
			[],
		])
		expect(
			scanClaimProofs(matrix, statements, [...others, { ...actual, head: 'describe' }], helpers),
		).toStrictEqual([expect.stringMatching(/^claimsEnginesLists-45: a suite, no case, reads /u)])
		expect(scanClaimProofs(matrix, statements, [...titles, actual], helpers)).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-45: 2 cases read /u),
		])
		const elsewhere = replaceMatrixOutcome(
			replaceMatrixOutcome(matrix, id, 'home', 'src/browser/VeneerTagger.test.ts'),
			id,
			'proof',
			'accepts a call made from the change event that ends a commit',
		)
		expect(scanClaimProofs(elsewhere, statements, titles, helpers)).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-45: § VeneerAutocomplete takes no proof from /u),
		])
		const foreign = replaceMatrixOutcome(
			replaceMatrixOutcome(matrix, id, 'home', 'src/browser/plugins.test.ts'),
			id,
			'proof',
			'clears a combobox command through its select and returns focus',
		)
		expect(scanClaimProofs(foreign, statements, titles, helpers)).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-45: § VeneerAutocomplete takes no proof from /u),
		])
		// The case builds a VeneerOverflow, whose lines and title speak of a menu.
		const menu = {
			path: 'references/engines-components.md',
			heading: 'VeneerMenu',
			subject: 'After > `destroy()`',
			column: '',
			text: 'each part keeps the menu',
		}
		const borrowed = replaceMatrixOutcome(
			replaceMatrixOutcome(matrix, id, 'home', 'src/browser/integration.test.ts'),
			id,
			'proof',
			'gives each folded item a line of the menu, and its classes back, as overflow.md rules',
		)
		const rows = borrowed.rows
			.filter((row) => row.id === id)
			.map((row) => ({
				...row,
				checks: row.checks.map((check) => ({
					...check,
					value: computeClaimDigest(menu.path, menu.heading, menu.subject, menu.text),
				})),
			}))
		expect(scanClaimProofs({ ...borrowed, rows }, [menu], titles, helpers)).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-45: § VeneerMenu takes no proof from /u),
		])
	})

	it('admits a case of the helpers for each engine that imports a helper the case calls, and for no other', () => {
		const registration = requireValue(
			titles.find(
				({ file, title }) =>
					file === 'tests/src/browser/helpers.test.ts' &&
					title ===
						'reads the submenus of one menu, the menu each stands in, and the side with room, and keeps focus out of them',
			),
		)
		const path = 'references/engines-components.md'
		expect(
			['VeneerMenu', 'VeneerCalendar', 'VeneerToaster'].map((heading) => [
				heading,
				matchesClaimHome({ path, heading }, registration, helpers),
			]),
		).toStrictEqual([
			['VeneerMenu', true],
			['VeneerCalendar', false],
			['VeneerToaster', false],
		])
		expect(matchesClaimHome({ path, heading: 'VeneerMenu' }, registration, new Map())).toBe(false)
	})

	it('refuses a cited row that is absent, owed, or of an engine the card does not name', () => {
		const path = 'references/engines-lists.md'
		const statements = readSkillStatements(path, requireValue(skill[path]))
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		expect(
			['autocomplete-24', 'autocomplete-24 autocomplete-999', 'calendar-1'].map((rows) =>
				scanClaimRows(
					replaceMatrixOutcome(matrix, 'claimsEnginesLists-36', 'rows', rows),
					statements,
					matrices,
				),
			),
		).toStrictEqual([
			[],
			['claimsEnginesLists-36: no matrix that a test reads holds autocomplete-999'],
			['claimsEnginesLists-36: the matrix of calendar-1 never names VeneerAutocomplete'],
		])
		const engine = requireValue(matrices.get('autocomplete'))
		const owed = {
			...engine,
			rows: engine.rows.map((row) =>
				row.id === 'autocomplete-24' ? { ...row, state: 'owed' as const, unit: 'later' } : row,
			),
		}
		expect(
			scanClaimRows(
				matrix,
				statements,
				new Map([...matrices, ['autocomplete', owed] as const]),
			).filter((line) => line.startsWith('claimsEnginesLists-36')),
		).toStrictEqual(['claimsEnginesLists-36: autocomplete-24 reads owed'])
		// A row of the autocomplete matrix says `A space that follows the word stands.`
		const follow = {
			path: 'references/engines-content.md',
			heading: 'VeneerFollow',
			subject: '',
			column: '',
			text: 'The log keeps its place',
		}
		const rows = replaceMatrixOutcome(matrix, 'claimsEnginesLists-36', 'rows', 'autocomplete-27')
			.rows.filter(({ id }) => id === 'claimsEnginesLists-36')
			.map((row) => ({
				...row,
				checks: row.checks.map((check) => ({
					...check,
					value: computeClaimDigest(follow.path, follow.heading, follow.subject, follow.text),
				})),
			}))
		expect(scanClaimRows({ ...matrix, rows }, [follow], matrices)).toStrictEqual([
			'claimsEnginesLists-36: the matrix of autocomplete-27 never names VeneerFollow',
		])
	})

	it('reopens a claim whose case or whose cited row changed', () => {
		const path = 'references/engines-lists.md'
		const statements = readSkillStatements(path, requireValue(skill[path]))
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		const title = 'commits on Tab, keeps the text on Escape, and closes on blur and form reset'
		const planted = titles.map((registration) =>
			registration.title === title
				? { ...registration, body: registration.body.replace('reset()', 'submit()') }
				: registration,
		)
		const spaced = titles.map((registration) => ({
			...registration,
			body: registration.body.replaceAll(' ', '\n\t'),
		}))
		expect(scanClaimEvidence(matrix, statements, titles, matrices)).toStrictEqual([])
		expect(scanClaimEvidence(matrix, statements, spaced, matrices)).toStrictEqual([])
		expect(scanClaimEvidence(matrix, statements, planted, matrices)).toStrictEqual([
			expect.stringMatching(
				/^claimsEnginesLists-45: read "After a form reset, .+" against src\/browser\/VeneerAutocomplete\.test\.ts > .+, then write p[\da-f]{12}$/u,
			),
		])
		const altered = replaceMatrixOutcome(
			requireValue(matrices.get('autocomplete')),
			'autocomplete-24',
			'options',
			'rendered',
		)
		expect(
			scanClaimEvidence(
				matrix,
				statements,
				titles,
				new Map([...matrices, ['autocomplete', altered] as const]),
			),
		).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-36: read .+ against autocomplete-24 and /u),
		])
		// The claim cites a row beside its case, and the case changes alone.
		const cited = titles.map((registration) =>
			registration.title === 'reports AUTOCOMPLETE_PRESENTATION for an in-flow listbox'
				? {
						...registration,
						body: registration.body.replace('AUTOCOMPLETE_PRESENTATION', 'AUTOCOMPLETE_MARKER'),
					}
				: registration,
		)
		expect(scanClaimEvidence(matrix, statements, cited, matrices)).toStrictEqual([
			expect.stringMatching(/^claimsEnginesLists-36: read .+ against autocomplete-24 and /u),
		])
	})

	it('reports a key, a code, a call, and an event that the proof of a claim never holds', () => {
		const path = 'references/engines-lists.md'
		const heading = 'VeneerAutocomplete'
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		const id = 'claimsEnginesLists-45'
		const statements = [
			{ subject: '', text: 'Tab commits, and Escape keeps the text' },
			{ subject: '', text: 'PageDown commits, and `Delete` clears the text' },
			{ subject: '', text: 'The factory throws `AUTOCOMPLETE_MARKER`' },
			{ subject: '', text: '`retry()` asks again' },
			{ subject: '', text: '`query.vn.autocomplete` waits' },
			{ subject: '`AUTOCOMPLETE_MARKER` > Thrown when', text: 'No mark stands' },
			{ subject: '`destroy()`, `retry()` > Effect', text: 'The list closes' },
		].map((statement) => ({ path, heading, column: '', ...statement }))
		expect(
			statements.map((statement) =>
				scanClaimGrounds(
					{
						...matrix,
						rows: matrix.rows
							.filter((row) => row.id === id)
							.map((row) => ({
								...row,
								checks: row.checks.map((check) => ({
									...check,
									value: computeClaimDigest(path, heading, statement.subject, statement.text),
								})),
							})),
					},
					[statement],
					titles,
					matrices,
				),
			),
		).toStrictEqual([
			[],
			[`${id}: the proof never holds PageDown`, `${id}: the proof never holds Delete`],
			[`${id}: the proof never holds AUTOCOMPLETE_MARKER`],
			[`${id}: the proof never holds retry()`],
			[`${id}: the proof never holds query.vn.autocomplete`],
			[`${id}: the proof holds nothing of its subject, AUTOCOMPLETE_MARKER`],
			[],
		])
	})

	it('reports an event and a key for which a proof holds the event of the browser, or a variable of that name', () => {
		const path = 'references/engines-lists.md'
		const text = requireValue(skill[path])
		const matrix = readMatrix(MATRIX_ROOT, 'claimsEnginesLists')
		const plants = [
			{
				id: 'claimsEnginesLists-23',
				before: 'with the `input` and `change` events of an edit',
				after: 'with the `input` and `change.vn.autocomplete` events of an edit',
			},
			{
				id: 'claimsEnginesLists-16',
				before: 'A press on the closed field',
				after: 'A press with Control on the closed field',
			},
		].map(({ id, before, after }) => {
			const held = readSkillStatements(path, text).map((statement) => JSON.stringify(statement))
			const statements = readSkillStatements(path, text.replace(before, after)).filter(
				(statement) => !held.includes(JSON.stringify(statement)),
			)
			const [statement] = statements
			const { heading, subject, text: words } = requireValue(statement)
			const rows = matrix.rows
				.filter((row) => row.id === id)
				.map((row) => ({
					...row,
					checks: row.checks.map((check) => ({
						...check,
						value: computeClaimDigest(path, heading, subject, words),
					})),
				}))
			return scanClaimGrounds({ ...matrix, rows }, statements, titles, matrices)
		})
		expect(plants).toStrictEqual([
			['claimsEnginesLists-23: the proof never holds change.vn.autocomplete'],
			['claimsEnginesLists-16: the proof never holds Control'],
		])
	})
})
