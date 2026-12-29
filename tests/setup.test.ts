import type { CaptureArtifactResult, CaptureCheckFrame } from '@orkestrel/capture/server'
import { CAPTURE_VERSION } from '@orkestrel/capture'
import { CAPTURE_CHECKS, readArticleCapture, readPageCapture } from './setup.js'
import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import guide from '../guides/veneer.md?raw'
import type { InventoryNode } from './setup.js'
import {
	buildCaseMatcher,
	buildHostileRecord,
	buildSpacingSlug,
	CaseScanner,
	checkInventoryBindings,
	collectOwnerTitles,
	FixtureHolder,
	flattenInventoryNodes,
	readCaseModifiers,
	readCaseRemainder,
	readCaseString,
	readMatrixClasses,
	skipCaseTrivia,
	describeUnresolvedCases,
	filterUnresolvedCases,
	CASE_ESCAPES,
	CAPTURE_GUIDE_MUTATIONS,
	CAPTURE_PARITY_DESTINATIONS,
	CAPTURE_PARITY_GUIDE,
	readCaseCitations,
	readCaptureCells,
	requireCaptureParity,
	readCaseToken,
	scanCaseGroup,
	readCaseRegistrations,
	readMatrixDefaults,
	buildSkillDetail,
	buildSkillNames,
	buildSkillReturn,
	buildSkillAssertions,
	collectEngineCommands,
	collectEventRegistries,
	collectSkillCells,
	countSkillCells,
	readSkillAttributes,
	readSkillCards,
	readSkillCommands,
	readSkillDefaults,
	readSkillEvents,
	readSkillTokens,
	readSkillVeto,
	readTokenDefaults,
	buildSkillArgument,
	readSkillArguments,
	readSkillCalls,
	inferSelectionLayer,
	resolveSkillDefault,
	scanOptionDefaults,
	scanSelectionLayers,
	SELECTION_EXCEPTIONS,
	scanSkillArguments,
	SKILL_COLUMNS,
} from './setup.js'
import { createDepartureFamilies, matchesDepartureProof } from './setup.js'
import {
	collectClaimMarks,
	findSkillLeader,
	maskSkillSpans,
	matchesClaimDirection,
	matchesClaimRoute,
	normalizeClaimText,
	readCaseHooks,
	readCaseKeys,
	readClaimGrounds,
	readSkillBlocks,
	readSkillCells,
	readSkillStatements,
	renderCaseSource,
	renderClaimLead,
	splitSkillStatements,
} from './setup.js'
import { scanStyleLoads, inferStyleFace, STYLE_LOAD_CONTROLS, STYLE_LOAD_EDGES } from './setup.js'
import { scanSignalListeners, SIGNAL_LISTENER_FORMS, SIGNAL_LISTENER_POPULATION } from './setup.js'
import { readInventory } from '@orkestrel/test/server'
import { WORKSPACE_ROOT, readStyleSources, runParity } from './setupServer.js'
import { createVitest } from 'vitest/node'
import { loadConfigFromFile } from 'vite'
import { isRecord } from '@orkestrel/contract'
import { execFile } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { promisify } from 'node:util'
import { createScratch } from '@orkestrel/test/server'
import type { SplitCase, SplitFile, SplitUnit } from './setup.js'
import {
	auditSplitCases,
	buildSplitPatterns,
	distributeSplitUnits,
	parseSplitOptions,
	partitionSplitUnits,
	readSplitDurations,
	readSplitReport,
	readSplitUnits,
	recordSplitDurations,
	resolveSplitProcesses,
	summarizeSplitReport,
	SPLIT_MANIFEST,
	SPLIT_MEASUREMENTS,
	SPLIT_FIXTURE,
	SPLIT_GROUPS,
} from './setup.js'

describe('split runner', () => {
	it.each(SPLIT_MEASUREMENTS)(
		'reproduces the measured $name partition',
		({ name, durations, loads }) => {
			const manifest = durations.map((duration, index) => ({
				file: `${name}/${index}.test.ts`,
				duration,
			}))
			const units = manifest.map(({ file }) => ({ file, project: name, size: 1 }))
			const groups = partitionSplitUnits(units, manifest, 4)
			expect(
				groups.map((group) =>
					Number(
						(
							group.reduce(
								(sum, unit) =>
									sum +
									requireValue(
										manifest.find((entry) => entry.file === unit.file),
										'Missing measurement',
									).duration,
								0,
							) / 1000
						).toFixed(3),
					),
				),
			).toEqual(loads)
			expect(
				groups
					.flat()
					.map((unit) => unit.file)
					.sort(),
			).toEqual(units.map((unit) => unit.file).sort())
		},
	)
	it('parses its options and refuses malformed or owned Vitest flags', () => {
		expect(
			parseSplitOptions([
				'--config',
				'vite.config.ts',
				'--project',
				'config',
				'--project',
				'integration',
				'--processes',
				'2',
				'--json',
				'--',
				'-t',
				'boundary',
			]),
		).toEqual({
			config: 'vite.config.ts',
			projects: ['config', 'integration'],
			distribute: [],
			processes: 2,
			json: true,
			args: ['-t', 'boundary'],
		})
		expect(
			parseSplitOptions([
				'--config',
				'vite.config.ts',
				'--distribute',
				'config/index.test.ts',
				'--',
				'--bail',
			]),
		).toMatchObject({ distribute: ['config/index.test.ts'], args: ['--bail'] })
		expect(parseSplitOptions([])).toBeUndefined()
		expect(parseSplitOptions(['--config'])).toBeUndefined()
		expect(parseSplitOptions(['--config', 'vite.config.ts', '--processes', '0'])).toBeUndefined()
		expect(parseSplitOptions(['--config', 'vite.config.ts', '--processes', 'NaN'])).toBeUndefined()
		expect(parseSplitOptions(['--config', 'vite.config.ts', '--unknown'])).toBeUndefined()
		expect(
			parseSplitOptions(['--config', 'vite.config.ts', '--', '--project=setup']),
		).toBeUndefined()
		expect(
			parseSplitOptions(['--config', 'vite.config.ts', '--config', 'other.ts']),
		).toBeUndefined()
	})

	it('bounds its process default and honors explicit limits', () => {
		expect(resolveSplitProcesses(20, 16)).toBe(4)
		expect(resolveSplitProcesses(20, 4)).toBe(2)
		expect(resolveSplitProcesses(1, 16)).toBe(1)
		expect(resolveSplitProcesses(0, 16)).toBe(1)
		expect(resolveSplitProcesses(3, 16, 8)).toBe(3)
		expect(resolveSplitProcesses(20, 16, 1)).toBe(1)
		expect(() => resolveSplitProcesses(2, 16, -1)).toThrow('process count')
	})

	it('balances recorded durations and orders unknown files by size without changing inputs', () => {
		const units = readSplitUnits([
			{ file: 'small', projectName: 'config' },
			{ file: 'large', projectName: 'integration' },
			{ file: 'medium', projectName: 'config' },
		]).map((unit, index) => ({ ...unit, size: [1, 30, 20][index] ?? 0 }))
		const before = structuredClone(units)
		expect(
			partitionSplitUnits(units, [], 2).map((group) => group.map((unit) => unit.file)),
		).toEqual([['large'], ['medium', 'small']])
		expect(
			partitionSplitUnits(units, [{ file: 'small', duration: 100 }], 2).map((group) =>
				group.map((unit) => unit.file),
			),
		).toEqual([['small'], ['large', 'medium']])
		expect(partitionSplitUnits([], [], 2)).toEqual([])
		expect(
			partitionSplitUnits(
				units,
				units.map((unit) => ({ file: unit.file, duration: 0 })),
				2,
			).map((group) => group.map((unit) => unit.file)),
		).toEqual([['large', 'small'], ['medium']])
		expect(() => partitionSplitUnits(units, [], 0)).toThrow('process count')
		expect(units).toEqual(before)
		expect(() => readSplitUnits([{}])).toThrow('file list')
		expect(readSplitDurations([{ file: 'small', duration: 0 }])).toEqual([
			{ file: 'small', duration: 0 },
		])
		expect(() => readSplitDurations([{ file: 'small', duration: -1 }])).toThrow('manifest')
		expect(() => readSplitDurations([{ file: 'small', duration: Infinity }])).toThrow('manifest')
		expect(() =>
			readSplitDurations([
				{ file: 'small', duration: 1 },
				{ file: 'small', duration: 2 },
			]),
		).toThrow('Duplicate')
		const grouped = {
			file: 'small',
			duration: 3,
			hash: 'abc',
			groups: [
				{ name: 'first', duration: 1 },
				{ name: 'second', duration: 2 },
			],
		}
		expect(readSplitDurations([grouped])).toEqual([grouped])
		for (const malformed of [
			{ ...grouped, hash: '' },
			{ file: 'small', duration: 3, hash: 'abc' },
			{ file: 'small', duration: 3, groups: grouped.groups },
			{ ...grouped, groups: [{ name: '', duration: 1 }] },
			{ ...grouped, groups: [{ name: 'first', duration: -1 }] },
			{ ...grouped, groups: [{ name: 'first', duration: 1, line: 4 }] },
			{
				...grouped,
				groups: [
					{ name: 'first', duration: 1 },
					{ name: 'first', duration: 2 },
				],
			},
			{ ...grouped, unknown: true },
		])
			expect(
				() => readSplitDurations([malformed]),
				`malformed ${JSON.stringify(malformed)}`,
			).toThrow('manifest')
	})

	it('reads per-file case sums and groups and prints the complete summary', () => {
		const report = readSplitReport({
			success: false,
			numPassedTests: 1,
			numFailedTests: 1,
			numPendingTests: 1,
			numTodoTests: 1,
			testResults: [
				{
					name: 'case.test.ts',
					assertionResults: [
						{ ancestorTitles: ['outer', 'inner'], title: 'passes', status: 'passed', duration: 12 },
						{ ancestorTitles: ['outer'], title: 'fails', status: 'failed', duration: 8 },
						{ ancestorTitles: [], title: 'waits', status: 'pending' },
						{ ancestorTitles: ['a > b'], title: 'plans', status: 'todo' },
					],
				},
			],
		})
		expect(report).toEqual({
			success: false,
			passed: 1,
			failed: 1,
			skipped: 2,
			files: [
				{
					file: 'case.test.ts',
					duration: 20,
					passed: 1,
					failed: 1,
					skipped: 2,
					cases: [
						{ name: 'outer > inner > passes', group: 'outer', status: 'passed', duration: 12 },
						{ name: 'outer > fails', group: 'outer', status: 'failed', duration: 8 },
						{ name: 'waits', group: 'waits', status: 'skipped', duration: 0 },
						{ name: 'a > b > plans', group: 'a > b', status: 'skipped', duration: 0 },
					],
				},
			],
		})
		expect(
			summarizeSplitReport(
				[{ file: 'case.test.ts', project: 'config', size: 1 }],
				1,
				auditSplitCases(report, [[{ file: 'case.test.ts', project: 'config', size: 1 }]], []),
				30.4,
			),
		).toBe('units=1 processes=1 distributed=0 passed=1 failed=1 skipped=2 wallMs=30')
		expect(() => readSplitReport({ success: true })).toThrow('merged report')
		for (const count of [0.5, -1, Number.MAX_SAFE_INTEGER + 1])
			expect(() =>
				readSplitReport({
					success: true,
					numPassedTests: count,
					numFailedTests: 0,
					numPendingTests: 0,
					numTodoTests: 0,
					testResults: [],
				}),
			).toThrow('merged report')
		expect(() =>
			readSplitReport({
				success: true,
				numPassedTests: 0,
				numFailedTests: 0,
				numPendingTests: 0,
				numTodoTests: 0,
				testResults: [
					{ name: 'case.test.ts', assertionResults: [{ title: 'x', status: 'passed' }] },
				],
			}),
		).toThrow('merged report')
	})

	it('builds one negative name pattern per child from the groups other children run', () => {
		const groups: ReadonlyArray<readonly SplitUnit[]> = [
			[
				{ file: 'named.test.ts', project: 'app', size: 1, group: 'Alpha (one)' },
				{ file: 'whole.test.ts', project: 'app', size: 1 },
			],
			[
				{ file: 'named.test.ts', project: 'app', size: 1, group: 'a.b|c/d' },
				{ file: 'named.test.ts', project: 'app', size: 1, group: 'Beta' },
			],
			[{ file: 'other.test.ts', project: 'app', size: 1 }],
		]
		const patterns = buildSplitPatterns(groups)
		expect(patterns).toEqual([
			'^(?!(?:a\\.b\\|c/d|Beta)(?: > |$))',
			'^(?!(?:Alpha \\(one\\))(?: > |$))',
			undefined,
		])
		const first = new RegExp(requireValue(patterns[0], 'Missing first pattern'))
		expect(
			[
				'a.b|c/d > case',
				'a.b|c/d',
				'Beta > case',
				'axb|c/d > case',
				'Beta2 > case',
				'Betas',
				'Alpha (one) > case',
				'whole > Beta',
			].map((name) => first.test(name)),
		).toEqual([false, false, false, true, true, true, true, true])
	})

	it('distributes the named test:app files by group and reproduces the probe partition at 4 processes', () => {
		const named = SPLIT_GROUPS.distributed.map(({ file, groups }) => ({
			file,
			duration: groups.reduce((sum, group) => sum + group.duration, 0),
			hash: 'recorded',
			groups,
		}))
		const whole = SPLIT_GROUPS.files.map((duration, index) => ({
			file: `app/${index}.test.ts`,
			duration,
		}))
		const manifest = [...whole, ...named]
		const children = partitionSplitUnits(
			distributeSplitUnits(
				manifest.map(({ file }) => ({ file, project: 'app:browser', size: 1 })),
				manifest,
				new Map(named.map(({ file }) => [file, 'recorded'])),
			),
			manifest,
			4,
		)
		expect(
			children.map((child) =>
				Number(
					(
						child.reduce(
							(sum, unit) =>
								sum +
								(unit.group === undefined
									? requireValue(
											manifest.find((entry) => entry.file === unit.file),
											'Missing file',
										).duration
									: requireValue(
											named
												.find((entry) => entry.file === unit.file)
												?.groups.find((recorded) => recorded.name === unit.group),
											'Missing group',
										).duration),
							0,
						) / 1000
					).toFixed(3),
				),
			),
		).toEqual(SPLIT_GROUPS.loads)
		expect(
			children
				.flat()
				.flatMap((unit) => (unit.group === undefined ? [] : [`${unit.file} > ${unit.group}`]))
				.sort(),
		).toEqual(
			SPLIT_GROUPS.distributed
				.flatMap(({ file, groups }) => groups.map(({ name }) => `${file} > ${name}`))
				.sort(),
		)
		expect(
			children
				.flat()
				.flatMap((unit) => (unit.group === undefined ? [unit.file] : []))
				.sort(),
		).toEqual(whole.map(({ file }) => file).sort())
	})

	it('keeps prior durations through a failed report, so the gate2 replay does not partition 1/1/46/1', () => {
		const good = SPLIT_MANIFEST.map((duration, index) => ({
			file: `src/${index}.test.ts`,
			duration,
		}))
		const units = good.map(({ file }) => ({ file, project: 'src:browser', size: 1 }))
		// The failed run: one file ran clean, one ran with a failure, four failed at import, and the rest ran nothing.
		const ran: readonly SplitCase[] = [{ name: 'ran', group: 'ran', status: 'passed', duration: 1 }]
		const broke: readonly SplitCase[] = [
			{ name: 'broke', group: 'broke', status: 'failed', duration: 0 },
		]
		const idle: readonly SplitCase[] = [
			{ name: 'idle', group: 'idle', status: 'skipped', duration: 0 },
		]
		const failed = good.map(({ file }, index): SplitFile => ({
			file,
			duration: index < 2 ? 1 : 0,
			passed: index < 2 ? 1 : 0,
			failed: index === 1 ? 1 : 0,
			skipped: index < 6 ? 0 : 1,
			cases: [...(index < 2 ? ran : []), ...(index === 1 ? broke : []), ...(index < 6 ? [] : idle)],
		}))
		expect(
			partitionSplitUnits(
				units,
				failed.map(({ file, duration }) => ({ file, duration })),
				4,
			).map((group) => group.length),
			'a manifest written from every file of the failed report reproduces the incident',
		).toEqual([1, 1, 46, 1])
		const recorded = recordSplitDurations(
			[...good, { file: 'src/removed.test.ts', duration: 5 }],
			failed,
			new Set(),
			units,
			new Map(),
		)
		expect(recorded).toEqual({
			durations: good.map((entry, index) =>
				index === 0 ? { file: entry.file, duration: 1 } : entry,
			),
			shared: [],
		})
		expect(
			partitionSplitUnits(units, recorded.durations, 4).map((group) => group.length),
		).not.toEqual([1, 1, 46, 1])
	})

	// Shared title h1
	it('records a named file whole when another file opens a case with its group title', () => {
		const files: readonly SplitFile[] = [
			{
				file: 'named.test.ts',
				duration: 7,
				passed: 2,
				failed: 0,
				skipped: 0,
				cases: [
					{ name: 'T > one', group: 'T', status: 'passed', duration: 3 },
					{ name: 'U > two', group: 'U', status: 'passed', duration: 4 },
				],
			},
			{
				file: 'other.test.ts',
				duration: 5,
				passed: 1,
				failed: 0,
				skipped: 0,
				cases: [{ name: 'T > shared', group: 'T', status: 'passed', duration: 5 }],
			},
		]
		const units: readonly SplitUnit[] = [
			{ file: 'named.test.ts', project: 'app', size: 1 },
			{ file: 'other.test.ts', project: 'app', size: 1 },
		]
		const hashes = new Map([['named.test.ts', 'now']])
		const record = recordSplitDurations([], files, new Set(), units, hashes)
		expect(record).toEqual({
			durations: [
				{ file: 'named.test.ts', duration: 7 },
				{ file: 'other.test.ts', duration: 5 },
			],
			shared: [{ file: 'named.test.ts', title: 'T', other: 'other.test.ts' }],
		})
		expect(distributeSplitUnits(units, record.durations, hashes)).toEqual(units)
	})

	// Shared title h2
	it('replays the red run, so the faulted file still strips the named file', () => {
		// The distributed run: named.test.ts's groups passed; other.test.ts's top-level T was skipped by
		// the pattern that excluded T, and the audit named it lost.
		const files: readonly SplitFile[] = [
			{
				file: 'named.test.ts',
				duration: 8,
				passed: 2,
				failed: 0,
				skipped: 0,
				cases: [
					{ name: 'T > one', group: 'T', status: 'passed', duration: 6 },
					{ name: 'U > two', group: 'U', status: 'passed', duration: 2 },
				],
			},
			{
				file: 'other.test.ts',
				duration: 1,
				passed: 1,
				failed: 0,
				skipped: 1,
				cases: [
					{ name: 'T > shared', group: 'T', status: 'skipped', duration: 0 },
					{ name: 'kept', group: 'kept', status: 'passed', duration: 1 },
				],
			},
		]
		const units: readonly SplitUnit[] = [
			{ file: 'named.test.ts', project: 'app', size: 1 },
			{ file: 'other.test.ts', project: 'app', size: 1 },
		]
		const hashes = new Map([['named.test.ts', 'now']])
		const prior = [
			{
				file: 'named.test.ts',
				duration: 7,
				hash: 'now',
				groups: [
					{ name: 'T', duration: 3 },
					{ name: 'U', duration: 4 },
				],
			},
			{ file: 'other.test.ts', duration: 3 },
		]
		// With T 6, U 2, and the other file 3, a partition that kept the groups would put the other file
		// with U in a child that rejects T.
		const record = recordSplitDurations(prior, files, new Set(['other.test.ts']), units, hashes)
		expect(record).toEqual({
			durations: [
				{ file: 'named.test.ts', duration: 8 },
				{ file: 'other.test.ts', duration: 3 },
			],
			shared: [{ file: 'named.test.ts', title: 'T', other: 'other.test.ts' }],
		})
		const patterns = buildSplitPatterns(
			partitionSplitUnits(
				distributeSplitUnits(units, record.durations, hashes),
				record.durations,
				2,
			),
		)
		expect(
			patterns.every((pattern) => pattern === undefined || new RegExp(pattern).test('T > shared')),
		).toBe(true)
	})

	// Shared title h3
	it('strips a kept entry, and leaves a file absent from the report unchanged', () => {
		const files: readonly SplitFile[] = [
			{
				file: 'named.test.ts',
				duration: 9,
				passed: 1,
				failed: 1,
				skipped: 0,
				cases: [
					{ name: 'T > one', group: 'T', status: 'failed', duration: 4 },
					{ name: 'U > two', group: 'U', status: 'passed', duration: 5 },
				],
			},
			{
				file: 'other.test.ts',
				duration: 2,
				passed: 1,
				failed: 0,
				skipped: 0,
				cases: [{ name: 'T', group: 'T', status: 'passed', duration: 2 }],
			},
		]
		const units: readonly SplitUnit[] = [
			{ file: 'named.test.ts', project: 'app', size: 1 },
			{ file: 'other.test.ts', project: 'app', size: 1 },
			{ file: 'absent.test.ts', project: 'app', size: 1 },
		]
		const prior = [
			{
				file: 'named.test.ts',
				duration: 7,
				hash: 'now',
				groups: [
					{ name: 'T', duration: 3 },
					{ name: 'U', duration: 4 },
				],
			},
			{ file: 'absent.test.ts', duration: 4, hash: 'then', groups: [{ name: 'T', duration: 4 }] },
		]
		expect(
			recordSplitDurations(
				prior,
				files,
				new Set(),
				units,
				new Map([
					['named.test.ts', 'now'],
					['absent.test.ts', 'then'],
				]),
			),
		).toEqual({
			durations: [
				{ file: 'named.test.ts', duration: 7 },
				{ file: 'other.test.ts', duration: 2 },
				{ file: 'absent.test.ts', duration: 4, hash: 'then', groups: [{ name: 'T', duration: 4 }] },
			],
			shared: [{ file: 'named.test.ts', title: 'T', other: 'other.test.ts' }],
		})
	})

	// Shared title h4
	it('records groups under the hash when no title is shared', () => {
		expect(
			recordSplitDurations(
				[],
				[
					{
						file: 'named.test.ts',
						duration: 7,
						passed: 3,
						failed: 0,
						skipped: 0,
						cases: [
							{ name: 'rows > a', group: 'rows', status: 'passed', duration: 2 },
							{ name: 'first', group: 'first', status: 'passed', duration: 1 },
							{ name: 'rows > b', group: 'rows', status: 'passed', duration: 4 },
						],
					},
					{
						file: 'unnamed.test.ts',
						duration: 1,
						passed: 1,
						failed: 0,
						skipped: 0,
						cases: [
							{ name: 'firsts', group: 'firsts', status: 'passed', duration: 0.5 },
							{ name: 'row > a', group: 'row', status: 'passed', duration: 0.5 },
						],
					},
				],
				new Set(),
				[
					{ file: 'named.test.ts', project: 'app', size: 1 },
					{ file: 'unnamed.test.ts', project: 'app', size: 1 },
					{ file: 'unrun.test.ts', project: 'app', size: 1 },
				],
				new Map([['named.test.ts', 'now']]),
			),
		).toEqual({
			durations: [
				{
					file: 'named.test.ts',
					duration: 7,
					hash: 'now',
					groups: [
						{ name: 'rows', duration: 6 },
						{ name: 'first', duration: 1 },
					],
				},
				{ file: 'unnamed.test.ts', duration: 1 },
			],
			shared: [],
		})
	})

	// Shared title h5
	it('strips a named file whose own group title opens another of its groups', () => {
		expect(
			recordSplitDurations(
				[],
				[
					{
						file: 'named.test.ts',
						duration: 3,
						passed: 2,
						failed: 0,
						skipped: 0,
						cases: [
							{ name: 'A > one', group: 'A', status: 'passed', duration: 1 },
							{ name: 'A > b > two', group: 'A > b', status: 'passed', duration: 2 },
						],
					},
				],
				new Set(),
				[{ file: 'named.test.ts', project: 'app', size: 1 }],
				new Map([['named.test.ts', 'now']]),
			),
		).toEqual({
			durations: [{ file: 'named.test.ts', duration: 3 }],
			shared: [{ file: 'named.test.ts', title: 'A', other: 'named.test.ts' }],
		})
	})

	it('names a case skipped in every entry, a case run in two, a case its own pattern rejects, and a colliding whole-file case', () => {
		// lost.test.ts merged to one entry, as an unlabelled merge leaves it; doubled.test.ts's D2 ran in two
		// children; child 1's pattern rejects its own group O2; collide.test.ts shares the title D1 with a
		// group child 2 excludes. D3, whole.test.ts's second case, and nothing else are allowed skips.
		const groups: ReadonlyArray<readonly SplitUnit[]> = [
			[
				{ file: 'lost.test.ts', project: 'app', size: 1, group: 'L1' },
				{ file: 'whole.test.ts', project: 'app', size: 1 },
				{ file: 'clean.test.ts', project: 'app', size: 1, group: 'C1' },
			],
			[
				{ file: 'lost.test.ts', project: 'app', size: 1, group: 'L2' },
				{ file: 'doubled.test.ts', project: 'app', size: 1, group: 'D1' },
				{ file: 'clean.test.ts', project: 'app', size: 1, group: 'C2' },
				{ file: 'own.test.ts', project: 'app', size: 1, group: 'O2' },
			],
			[
				{ file: 'doubled.test.ts', project: 'app', size: 1, group: 'D2' },
				{ file: 'doubled.test.ts', project: 'app', size: 1, group: 'D3' },
				{ file: 'own.test.ts', project: 'app', size: 1, group: 'O1' },
				{ file: 'collide.test.ts', project: 'app', size: 1 },
			],
		]
		const patterns = [
			'^(?!(?:L2|C2)(?: > |$))',
			'^(?!(?:L1|D2|D3|C1|O1|O2)(?: > |$))',
			'^(?!(?:D1|O2)(?: > |$))',
		]
		const report = readSplitReport({
			success: true,
			numPassedTests: 10,
			numFailedTests: 0,
			numPendingTests: 12,
			numTodoTests: 0,
			testResults: [
				{
					name: 'whole.test.ts',
					assertionResults: [
						{ ancestorTitles: [], title: 'kept', status: 'passed', duration: 1 },
						{ ancestorTitles: [], title: 'filtered', status: 'skipped' },
					],
				},
				{
					name: 'lost.test.ts',
					assertionResults: [
						{ ancestorTitles: ['L1'], title: 'first', status: 'skipped' },
						{ ancestorTitles: ['L2'], title: 'second', status: 'passed', duration: 2 },
					],
				},
				{
					name: 'doubled.test.ts',
					assertionResults: [
						{ ancestorTitles: ['D1'], title: 'first', status: 'passed', duration: 3 },
						{ ancestorTitles: ['D2'], title: 'second', status: 'passed', duration: 4 },
						{ ancestorTitles: ['D3'], title: 'filtered', status: 'skipped' },
					],
				},
				{
					name: 'doubled.test.ts',
					assertionResults: [
						{ ancestorTitles: ['D1'], title: 'first', status: 'skipped' },
						{ ancestorTitles: ['D2'], title: 'second', status: 'passed', duration: 5 },
						{ ancestorTitles: ['D3'], title: 'filtered', status: 'skipped' },
					],
				},
				{
					name: 'clean.test.ts',
					assertionResults: [
						{ ancestorTitles: ['C1'], title: 'row', status: 'passed', duration: 6 },
						{ ancestorTitles: ['C1'], title: 'row', status: 'passed', duration: 7 },
						{ ancestorTitles: ['C2'], title: 'other', status: 'skipped' },
					],
				},
				{
					name: 'clean.test.ts',
					assertionResults: [
						{ ancestorTitles: ['C1'], title: 'row', status: 'skipped' },
						{ ancestorTitles: ['C1'], title: 'row', status: 'skipped' },
						{ ancestorTitles: ['C2'], title: 'other', status: 'passed', duration: 8 },
					],
				},
				{
					name: 'own.test.ts',
					assertionResults: [
						{ ancestorTitles: ['O1'], title: 'case', status: 'skipped' },
						{ ancestorTitles: ['O2'], title: 'case', status: 'skipped' },
					],
				},
				{
					name: 'own.test.ts',
					assertionResults: [
						{ ancestorTitles: ['O1'], title: 'case', status: 'passed', duration: 9 },
						{ ancestorTitles: ['O2'], title: 'case', status: 'skipped' },
					],
				},
				{
					name: 'collide.test.ts',
					assertionResults: [
						{ ancestorTitles: ['D1'], title: 'shared', status: 'skipped' },
						{ ancestorTitles: [], title: 'kept here', status: 'passed', duration: 10 },
					],
				},
			],
		})
		const audit = auditSplitCases(report, groups, patterns)
		expect(audit.faults).toEqual([
			{ file: 'lost.test.ts', name: 'L1 > first', group: 'L1', fault: 'lost' },
			{ file: 'doubled.test.ts', name: 'D2 > second', group: 'D2', fault: 'doubled' },
			{ file: 'own.test.ts', name: 'O2 > case', group: 'O2', fault: 'lost' },
			{ file: 'collide.test.ts', name: 'D1 > shared', group: 'D1', fault: 'lost' },
		])
		expect(audit.distributed).toBe(4)
		expect(audit.report).toMatchObject({ success: true, passed: 9, failed: 0, skipped: 5 })
		expect(
			audit.report.files.map(({ file, passed, skipped, duration }) => ({
				file,
				passed,
				skipped,
				duration,
			})),
		).toEqual([
			{ file: 'whole.test.ts', passed: 1, skipped: 1, duration: 1 },
			{ file: 'lost.test.ts', passed: 1, skipped: 1, duration: 2 },
			{ file: 'doubled.test.ts', passed: 2, skipped: 1, duration: 7 },
			{ file: 'clean.test.ts', passed: 3, skipped: 0, duration: 21 },
			{ file: 'own.test.ts', passed: 1, skipped: 1, duration: 9 },
			{ file: 'collide.test.ts', passed: 1, skipped: 1, duration: 10 },
		])
		expect(
			auditSplitCases(
				{ ...report, files: report.files.filter((file) => file.file === 'clean.test.ts') },
				groups,
				patterns,
			).faults,
		).toEqual([])
	})

	it('names a case missing from one entry and a skipped case of a group no child was assigned', () => {
		// partial.test.ts's P2 > extra is skipped in child 0's entry and missing from child 1's, which owns P2;
		// unlisted.test.ts's U3 is a group no child was assigned, skipped in both entries.
		const groups: ReadonlyArray<readonly SplitUnit[]> = [
			[
				{ file: 'partial.test.ts', project: 'app', size: 1, group: 'P1' },
				{ file: 'unlisted.test.ts', project: 'app', size: 1, group: 'U1' },
			],
			[
				{ file: 'partial.test.ts', project: 'app', size: 1, group: 'P2' },
				{ file: 'unlisted.test.ts', project: 'app', size: 1, group: 'U2' },
			],
		]
		const patterns = ['^(?!(?:P2|U2)(?: > |$))', '^(?!(?:P1|U1)(?: > |$))']
		const report = readSplitReport({
			success: true,
			numPassedTests: 3,
			numFailedTests: 0,
			numPendingTests: 5,
			numTodoTests: 0,
			testResults: [
				{
					name: 'partial.test.ts',
					assertionResults: [
						{ ancestorTitles: ['P1'], title: 'a', status: 'passed', duration: 1 },
						{ ancestorTitles: ['P2'], title: 'extra', status: 'skipped' },
					],
				},
				{
					name: 'partial.test.ts',
					assertionResults: [{ ancestorTitles: ['P1'], title: 'a', status: 'skipped' }],
				},
				{
					name: 'unlisted.test.ts',
					assertionResults: [
						{ ancestorTitles: ['U1'], title: 'b', status: 'passed', duration: 2 },
						{ ancestorTitles: ['U2'], title: 'c', status: 'skipped' },
						{ ancestorTitles: ['U3'], title: 'd', status: 'skipped' },
					],
				},
				{
					name: 'unlisted.test.ts',
					assertionResults: [
						{ ancestorTitles: ['U1'], title: 'b', status: 'skipped' },
						{ ancestorTitles: ['U2'], title: 'c', status: 'passed', duration: 3 },
						{ ancestorTitles: ['U3'], title: 'd', status: 'skipped' },
					],
				},
			],
		})
		expect(auditSplitCases(report, groups, patterns).faults).toEqual([
			{ file: 'partial.test.ts', name: 'P2 > extra', group: 'P2', fault: 'lost' },
			{ file: 'unlisted.test.ts', name: 'U3 > d', group: 'U3', fault: 'lost' },
		])
	})

	it('runs a named file whole unless its manifest holds groups under the current hash', () => {
		const units: readonly SplitUnit[] = [
			{ file: 'named.test.ts', project: 'app', size: 9 },
			{ file: 'other.test.ts', project: 'app', size: 1 },
		]
		const manifest = [
			{
				file: 'named.test.ts',
				duration: 30,
				hash: 'before',
				groups: [
					{ name: 'light', duration: 10 },
					{ name: 'heavy', duration: 20 },
				],
			},
			{
				file: 'other.test.ts',
				duration: 5,
				hash: 'before',
				groups: [{ name: 'only', duration: 5 }],
			},
		]
		const distributed = distributeSplitUnits(
			units,
			manifest,
			new Map([['named.test.ts', 'before']]),
		)
		expect(distributed).toEqual([
			{ file: 'named.test.ts', project: 'app', size: 9, group: 'light' },
			{ file: 'named.test.ts', project: 'app', size: 9, group: 'heavy' },
			{ file: 'other.test.ts', project: 'app', size: 1 },
		])
		expect(
			partitionSplitUnits(distributed, manifest, 2).map((group) =>
				group.map((unit) => unit.group ?? unit.file),
			),
		).toEqual([['heavy'], ['light', 'other.test.ts']])
		expect(distributeSplitUnits(units, manifest, new Map([['named.test.ts', 'after']]))).toEqual(
			units,
		)
		expect(
			distributeSplitUnits(
				units,
				[{ file: 'named.test.ts', duration: 30 }],
				new Map([['named.test.ts', 'before']]),
			),
		).toEqual(units)
	})

	it('selects an exact relative file when another project has the same suffix', async () => {
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			const result = await promisify(execFile)(
				process.execPath,
				[
					join(WORKSPACE_ROOT, 'node_modules/vitest/vitest.mjs'),
					'list',
					'--filesOnly',
					'--json',
					'--config',
					'vite.config.ts',
					'--project',
					'config',
					'--project',
					'integration',
					'config/index.test.ts',
				],
				{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
			)
			expect(
				readSplitUnits(JSON.parse(result.stdout)).map((unit) =>
					relative(scratch.path, unit.file).split('\\').join('/'),
				),
			).toEqual(['config/index.test.ts'])
			const suffix = await promisify(execFile)(
				process.execPath,
				[
					join(WORKSPACE_ROOT, 'node_modules/vitest/vitest.mjs'),
					'list',
					'--filesOnly',
					'--json',
					'--config',
					'vite.config.ts',
					'--project',
					'config',
					'--project',
					'integration',
					'index.test.ts',
				],
				{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
			)
			expect(
				readSplitUnits(JSON.parse(suffix.stdout)).map((unit) =>
					relative(scratch.path, unit.file).split('\\').join('/'),
				),
			).toEqual(expect.arrayContaining(['config/index.test.ts', 'integration/index.test.ts']))
		} finally {
			await scratch.destroy()
		}
	}, 30000)

	it('exits with usage status when the entry receives no config', async () => {
		await expect(
			promisify(execFile)(
				process.execPath,
				['--experimental-strip-types', 'tests/fixtures/split.ts'],
				{ cwd: WORKSPACE_ROOT, windowsHide: true },
			),
		).rejects.toMatchObject({ code: 64, stderr: expect.stringContaining('Usage:') })
	})

	it('reports status 2 when the selected workspace cannot start Vitest', async () => {
		const scratch = createScratch()
		try {
			await expect(
				promisify(execFile)(
					process.execPath,
					[
						'--experimental-strip-types',
						join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
						'--config',
						'vite.config.ts',
					],
					{ cwd: scratch.path, windowsHide: true },
				),
			).rejects.toMatchObject({ code: 2, stderr: expect.stringContaining('split list failed:') })
		} finally {
			await scratch.destroy()
		}
	})

	it.each(['prefix', 'prefix[copy]'])(
		'reports status 0 and executes overlapping listed paths exactly once: %s',
		async (prefix) => {
			mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
			const scratch = createScratch({
				parent: join(WORKSPACE_ROOT, 'tmp'),
				files: Object.fromEntries(
					Object.entries(SPLIT_FIXTURE).map(([file, content]) => [
						file.replace('prefix/', `${prefix}/`),
						content,
					]),
				),
			})
			try {
				const result = await promisify(execFile)(
					process.execPath,
					[
						'--experimental-strip-types',
						join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
						'--config',
						'overlap.config.ts',
						'--processes',
						'2',
						'--json',
					],
					{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
				).then(
					(output) => ({ code: 0, stdout: output.stdout }),
					(error: unknown) => {
						if (
							typeof error !== 'object' ||
							error === null ||
							!('code' in error) ||
							!('stdout' in error) ||
							typeof error.code !== 'number' ||
							typeof error.stdout !== 'string'
						)
							throw error
						return { code: error.code, stdout: error.stdout }
					},
				)
				for (const directory of ['tests/config', `${prefix}/tests/config`])
					expect(readFileSync(join(scratch.path, directory, 'executions.log'), 'utf8')).toBe(
						'executed\n',
					)
				expect(result.code).toBe(0)
				const summary: unknown = JSON.parse(result.stdout)
				if (!isRecord(summary) || typeof summary.directory !== 'string')
					throw new Error('Missing split output directory')
				expect(summary).toMatchObject({ units: 2, processes: 2, passed: 2, failed: 0, skipped: 0 })
				const merged = readSplitReport(
					JSON.parse(readFileSync(join(summary.directory, 'merged.json'), 'utf8')),
				)
				expect(
					merged.files
						.map((file) => relative(scratch.path, file.file).split('\\').join('/'))
						.sort(),
				).toEqual([`${prefix}/tests/config/index.test.ts`, 'tests/config/index.test.ts'])
			} finally {
				await scratch.destroy()
			}
		},
		30000,
	)

	it('reports status 2 when a child exits before writing its blob', async () => {
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			await expect(
				promisify(execFile)(
					process.execPath,
					[
						'--experimental-strip-types',
						join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
						'--config',
						'early.config.ts',
						'--processes',
						'1',
					],
					{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
				),
			).rejects.toMatchObject({
				code: 2,
				stderr: expect.stringContaining('split child 0 produced no blob'),
			})
		} finally {
			await scratch.destroy()
		}
	}, 30000)

	it('reports status 1 and merged failures when selected assertions fail', async () => {
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			await expect(
				promisify(execFile)(
					process.execPath,
					[
						'--experimental-strip-types',
						join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
						'--config',
						'vite.config.ts',
						'--processes',
						'2',
						'--json',
						'--',
						'-t',
						'^split unselected',
					],
					{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
				),
			).rejects.toMatchObject({ code: 1, stdout: expect.stringContaining('"failed":2') })
		} finally {
			await scratch.destroy()
		}
	}, 30000)

	it('merges selected fixture cases and refuses a child with no selected cases', async () => {
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			const baseline = join(scratch.path, 'baseline.json')
			await promisify(execFile)(
				process.execPath,
				[
					join(WORKSPACE_ROOT, 'node_modules/vitest/vitest.mjs'),
					'run',
					'--config',
					'vite.config.ts',
					'--project',
					'config',
					'--project',
					'integration',
					'--no-cache',
					'--reporter=json',
					`--outputFile=${baseline}`,
					'-t',
					'^split selected',
				],
				{ cwd: scratch.path, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true },
			)
			const expected = readSplitReport(JSON.parse(readFileSync(baseline, 'utf8')))
			expect(expected.success).toBe(true)
			expect(expected).toMatchObject({ passed: 2, failed: 0, skipped: 2 })
			const started = Date.now()
			const result = await promisify(execFile)(
				process.execPath,
				[
					'--experimental-strip-types',
					join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
					'--config',
					'vite.config.ts',
					'--project',
					'config',
					'--project',
					'integration',
					'--processes',
					'2',
					'--json',
					'--',
					'-t',
					'^split selected',
				],
				{ cwd: scratch.path, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true },
			)
			const summary: unknown = JSON.parse(result.stdout)
			if (!isRecord(summary) || typeof summary.directory !== 'string')
				throw new Error('Missing split output directory')
			expect(summary).toMatchObject({
				units: 2,
				processes: 2,
				passed: expected.passed,
				failed: expected.failed,
				skipped: expected.skipped,
			})
			console.info(
				'split comparison',
				JSON.stringify({
					baseline: { passed: expected.passed, failed: expected.failed, skipped: expected.skipped },
					summary,
				}),
			)
			expect(readdirSync(join(summary.directory, 'blobs')).sort()).toEqual(['0.json', '1.json'])
			const merged = readSplitReport(
				JSON.parse(readFileSync(join(summary.directory, 'merged.json'), 'utf8')),
			)
			expect(merged.success).toBe(true)
			expect(merged.files.map((file) => file.file).sort()).toEqual(
				expected.files.map((file) => file.file).sort(),
			)
			const manifest = join(summary.directory, 'durations.json')
			expect(statSync(manifest).mtimeMs).toBeGreaterThanOrEqual(started)
			const recorded = readSplitDurations(JSON.parse(readFileSync(manifest, 'utf8')))
			expect([...recorded].sort((left, right) => left.file.localeCompare(right.file))).toEqual(
				merged.files
					.map((file) => ({
						file: relative(scratch.path, file.file).split('\\').join('/'),
						duration: file.duration,
					}))
					.sort((left, right) => left.file.localeCompare(right.file)),
			)
			for (const attempt of Array.from({ length: 2 }).keys())
				await expect(
					promisify(execFile)(
						process.execPath,
						[
							'--experimental-strip-types',
							join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
							'--config',
							'vite.config.ts',
							'--project',
							'config',
							'--project',
							'integration',
							'--processes',
							'2',
							'--',
							'-t',
							'^split-no-case-matches$',
						],
						{
							cwd: scratch.path,
							encoding: 'utf8',
							maxBuffer: 64 * 1024 * 1024,
							windowsHide: true,
						},
					),
					`zero-duration selection run ${attempt}`,
				).rejects.toMatchObject({
					code: 1,
					stderr: expect.stringMatching(/split child \d+ failed/u),
				})
		} finally {
			await scratch.destroy()
		}
	}, 180000)

	it('distributes a named Node file by group across labelled children, then runs it whole after an edit', async () => {
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			const log = join(scratch.path, 'distribute/executions.log')
			const source = join(scratch.path, 'distribute/groups.test.ts')
			const runs: Array<{
				readonly code: number
				readonly stderr: string
				readonly executions: readonly string[]
				readonly summary: unknown
				readonly entries: number
			}> = []
			// The seed run records the groups, the second distributes them, and the edit inserts a new
			// top-level case that no recorded group holds.
			for (const edit of [false, false, true]) {
				const text = readFileSync(source, 'utf8')
				writeFileSync(
					source,
					edit
						? text.replace(
								"import { describe, it } from 'vitest'\n",
								"import { describe, it } from 'vitest'\nit('inserted case', () => appendFileSync(new URL('./executions.log', import.meta.url), 'inserted case\\n'))\n",
							)
						: text,
				)
				writeFileSync(log, '')
				const result = await promisify(execFile)(
					process.execPath,
					[
						'--experimental-strip-types',
						join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
						'--config',
						'distribute.config.ts',
						'--distribute',
						'distribute/groups.test.ts',
						'--processes',
						'4',
						'--json',
					],
					{ cwd: scratch.path, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true },
				).then(
					(output) => ({ code: 0, stdout: output.stdout, stderr: output.stderr }),
					(error: unknown) => {
						if (
							typeof error !== 'object' ||
							error === null ||
							!('code' in error) ||
							!('stdout' in error) ||
							!('stderr' in error) ||
							typeof error.code !== 'number' ||
							typeof error.stdout !== 'string' ||
							typeof error.stderr !== 'string'
						)
							throw error
						return { code: error.code, stdout: error.stdout, stderr: error.stderr }
					},
				)
				const summary: unknown = JSON.parse(result.stdout)
				if (!isRecord(summary) || typeof summary.directory !== 'string')
					throw new Error(`Missing split output directory: ${result.stderr}`)
				runs.push({
					code: result.code,
					stderr: result.stderr,
					executions: readFileSync(log, 'utf8').split('\n').filter(Boolean).sort(),
					summary,
					entries: readSplitReport(
						JSON.parse(readFileSync(join(summary.directory, 'merged.json'), 'utf8')),
					).files.filter(
						(file) =>
							relative(scratch.path, file.file).split('\\').join('/') ===
							'distribute/groups.test.ts',
					).length,
				})
			}
			for (const [index, run] of runs.entries())
				expect(run.code, `run ${index}: ${run.stderr}`).toBe(0)
			expect(runs.map((run) => run.executions)).toEqual([
				['first case', 'row left', 'row right', 'top-level case', 'whole file'],
				['first case', 'row left', 'row right', 'top-level case', 'whole file'],
				['first case', 'inserted case', 'row left', 'row right', 'top-level case', 'whole file'],
			])
			// Four processes are requested for two files: the whole-file runs stay at 2, and the
			// distributed run sizes by its units, the file's three groups plus the whole file.
			expect(runs.map((run) => run.summary)).toMatchObject([
				{ units: 2, processes: 2, distributed: 0, passed: 5, failed: 0, skipped: 0 },
				{ units: 2, processes: 4, distributed: 1, passed: 5, failed: 0, skipped: 0 },
				{ units: 2, processes: 2, distributed: 0, passed: 6, failed: 0, skipped: 0 },
			])
			expect(runs.map((run) => run.entries)).toEqual([1, 3, 1])
		} finally {
			await scratch.destroy()
		}
	}, 120000)

	it('distributes a named browser file by group across labelled children', async () => {
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			const runs: Array<{
				readonly code: number
				readonly stderr: string
				readonly summary: unknown
				readonly entries: number
				readonly passes: Readonly<Record<string, number>>
			}> = []
			// The seed run records the groups; the second distributes them by name pattern.
			for (const attempt of ['seed', 'distributed']) {
				const result = await promisify(execFile)(
					process.execPath,
					[
						'--experimental-strip-types',
						join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
						'--config',
						'browser.config.ts',
						'--distribute',
						'browser/groups.test.ts',
						'--processes',
						'2',
						'--json',
					],
					{ cwd: scratch.path, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true },
				).then(
					(output) => ({ code: 0, stdout: output.stdout, stderr: output.stderr }),
					(error: unknown) => {
						if (
							typeof error !== 'object' ||
							error === null ||
							!('code' in error) ||
							!('stdout' in error) ||
							!('stderr' in error) ||
							typeof error.code !== 'number' ||
							typeof error.stdout !== 'string' ||
							typeof error.stderr !== 'string'
						)
							throw error
						return { code: error.code, stdout: error.stdout, stderr: error.stderr }
					},
				)
				const summary: unknown = JSON.parse(result.stdout)
				if (!isRecord(summary) || typeof summary.directory !== 'string')
					throw new Error(`Missing split output directory in the ${attempt} run: ${result.stderr}`)
				const entries = readSplitReport(
					JSON.parse(readFileSync(join(summary.directory, 'merged.json'), 'utf8')),
				).files.filter(
					(file) =>
						relative(scratch.path, file.file).split('\\').join('/') === 'browser/groups.test.ts',
				)
				runs.push({
					code: result.code,
					stderr: result.stderr,
					summary,
					entries: entries.length,
					passes: Object.fromEntries(
						[...new Set(entries.flatMap((entry) => entry.cases.map((item) => item.name)))].map(
							(name) => [
								name,
								entries.filter((entry) =>
									entry.cases.some((item) => item.name === name && item.status === 'passed'),
								).length,
							],
						),
					),
				})
			}
			for (const [index, run] of runs.entries())
				expect(run.code, `run ${index}: ${run.stderr}`).toBe(0)
			expect(runs.map((run) => run.summary)).toMatchObject([
				{ units: 2, processes: 2, distributed: 0, passed: 5, failed: 0, skipped: 0 },
				{ units: 2, processes: 2, distributed: 1, passed: 5, failed: 0, skipped: 0 },
			])
			expect(runs.map((run) => run.entries)).toEqual([1, 2])
			expect(runs.map((run) => run.passes)).toEqual([
				{
					'first group > row left': 1,
					'first group > row right': 1,
					'second group > second case': 1,
					'top-level case': 1,
				},
				{
					'first group > row left': 1,
					'first group > row right': 1,
					'second group > second case': 1,
					'top-level case': 1,
				},
			])
		} finally {
			await scratch.destroy()
		}
	}, 240000)

	it('refuses --distribute without a value or naming a file outside the selection', async () => {
		expect(parseSplitOptions(['--config', 'vite.config.ts', '--distribute'])).toBeUndefined()
		expect(
			parseSplitOptions(['--config', 'vite.config.ts', '--distribute', '--json']),
		).toBeUndefined()
		expect(parseSplitOptions(['--config', 'vite.config.ts', '--distribute', ''])).toBeUndefined()
		for (const forwarded of [
			['-t', 'case'],
			['--testNamePattern=case'],
			['--test-name-pattern', 'case'],
		])
			expect(
				parseSplitOptions([
					'--config',
					'vite.config.ts',
					'--distribute',
					'a.test.ts',
					'--',
					...forwarded,
				]),
				`forwarded ${forwarded.join(' ')}`,
			).toBeUndefined()
		expect(parseSplitOptions(['--config', 'vite.config.ts', '--', '-t', 'case'])?.args).toEqual([
			'-t',
			'case',
		])
		expect(
			parseSplitOptions([
				'--config',
				'vite.config.ts',
				'--distribute',
				'config/index.test.ts',
				'--distribute',
				'integration/index.test.ts',
				'--distribute',
				'config/index.test.ts',
			])?.distribute,
		).toEqual(['config/index.test.ts', 'integration/index.test.ts'])
		mkdirSync(join(WORKSPACE_ROOT, 'tmp'), { recursive: true })
		const scratch = createScratch({ parent: join(WORKSPACE_ROOT, 'tmp'), files: SPLIT_FIXTURE })
		try {
			for (const file of ['integration/index.test.ts', 'config/absent.test.ts'])
				await expect(
					promisify(execFile)(
						process.execPath,
						[
							'--experimental-strip-types',
							join(WORKSPACE_ROOT, 'tests/fixtures/split.ts'),
							'--config',
							'vite.config.ts',
							'--project',
							'config',
							'--distribute',
							file,
						],
						{ cwd: scratch.path, encoding: 'utf8', windowsHide: true },
					),
					`outside ${file}`,
				).rejects.toMatchObject({
					code: 64,
					stderr: expect.stringContaining(`outside the selection: ${file}`),
				})
		} finally {
			await scratch.destroy()
		}
	}, 60000)
})

describe('journey worker override', () => {
	it('resolves concurrent variants and preserves serial source and application browsers', async () => {
		const loaded = await loadConfigFromFile(
			{ command: 'serve', mode: 'test' },
			'configs/app/vite.journey.config.ts',
		)
		expect(
			[loaded?.config.plugins ?? []]
				.flat(2)
				.filter((plugin) => isRecord(plugin) && plugin.name === 'orkestrel:progress'),
			'Root progress plugin',
		).toHaveLength(1)
		// Each project provides the declared variants once, in declaration order.
		const variants = [
			{ name: 'light-390', width: 390, height: 844 },
			{ name: 'dark-390', width: 390, height: 844 },
		]
		const projects = loaded?.config.test?.projects
		if (!Array.isArray(projects)) throw new Error('Missing journey projects')
		expect(projects).toHaveLength(variants.length)
		for (const project of projects) {
			if (!isRecord(project) || !isRecord(project.test) || !isRecord(project.test.provide))
				throw new Error('Missing journey test')
			expect(project.test.fileParallelism).toBe(true)
			expect(project.test.maxWorkers).toBe(projects.length)
			expect(project.test.provide.variants, 'Provided variants').toEqual(variants)
		}
		const journey = await createVitest('test', {
			config: 'configs/app/vite.journey.config.ts',
			watch: false,
		})
		try {
			expect(journey.projects.map((project) => project.config.provide.variant)).toEqual(
				variants.map((variant) => variant.name),
			)
			for (const project of journey.projects) {
				expect(project.config.maxWorkers).toBe(journey.projects.length)
				expect(project.config.provide.variants, 'Resolved variants').toEqual(variants)
			}
		} finally {
			await journey.close()
		}
		const root = await createVitest('test', {
			config: 'vite.config.ts',
			project: ['src:browser', 'app:browser'],
			watch: false,
		})
		try {
			expect(root.projects.map((project) => project.name)).toEqual([
				'src:browser (chromium)',
				'app:browser (chromium)',
			])
			for (const project of root.projects) {
				expect(project.config.maxWorkers).toBe(1)
			}
		} finally {
			await root.close()
		}
	}, 30000)
})

describe('window error listener scan', () => {
	it('refuses every window error or rejection listener a signal removes in the test sources', () => {
		const files = new Map(
			Object.entries(readInventory(WORKSPACE_ROOT, ['tests'], { extensions: ['.ts'] })),
		)
		for (const file of SIGNAL_LISTENER_POPULATION) expect(files.has(file)).toBe(true)
		const violations = scanSignalListeners(files).map(
			({ file, line, event }) => `${file}:${line} ${event}`,
		)
		console.info(JSON.stringify({ violations }))
		expect(violations).toEqual([])
	})

	it('reads a listener planted into a real source against the tree it joins', () => {
		const files = new Map(
			Object.entries(readInventory(WORKSPACE_ROOT, ['tests'], { extensions: ['.ts'] })),
		)
		const target = 'tests/src/browser/Veneer.test.ts'
		const text = requireValue(files.get(target), 'Missing control source: ' + target)
		const baseline = scanSignalListeners(files)
		const changed = new Map(files)
		changed.set(target, `${text}\nwindow.addEventListener('error', record, { signal })\n`)
		const snapshot = [...changed]
		const added = scanSignalListeners(changed).filter(
			(listener) =>
				!baseline.some((known) => known.file === listener.file && known.line === listener.line),
		)
		expect([...changed]).toEqual(snapshot)
		expect(added).toEqual([
			{ file: target, line: text.split(/\r\n|\n/u).length + 1, event: 'error' },
		])
	})

	it.each(SIGNAL_LISTENER_FORMS)('reads $name', ({ text, lines }) => {
		expect(
			scanSignalListeners(new Map([['tests/sample.ts', text]])).map(({ line }) => line),
		).toEqual(lines)
	})

	it('reports the file and event of each listener and reads an empty population', () => {
		expect(
			scanSignalListeners(
				new Map([
					['tests/first.ts', "window.addEventListener('error', record, { signal })"],
					['tests/second.ts', "window.addEventListener('unhandledrejection', record, { signal })"],
					['tests/third.ts', "window.addEventListener('error', record)"],
				]),
			),
		).toEqual([
			{ file: 'tests/first.ts', line: 1, event: 'error' },
			{ file: 'tests/second.ts', line: 1, event: 'unhandledrejection' },
		])
		expect(scanSignalListeners(new Map())).toEqual([])
	})
})

describe('styles face load reader', () => {
	it('refuses each planted cross-face control without changing the source map', () => {
		const files = readStyleSources()
		const before = [...files]
		// The conformance gate owns the admitted crossings, so each control reads against the tree's own loads.
		const baseline = scanStyleLoads(files)
		for (const control of STYLE_LOAD_CONTROLS) {
			const text = requireValue(files.get(control.file), 'Missing control source: ' + control.file)
			const changed = new Map(files)
			changed.set(control.file, `${text}\n${control.statement} '${control.target}';\n`)
			const snapshot = [...changed]
			const violations = scanStyleLoads(changed)
			expect([...changed]).toEqual(snapshot)
			const added = violations.filter(
				(load) => !baseline.some((known) => known.file === load.file && known.line === load.line),
			)
			expect(added).toEqual([{ ...control, line: text.split(/\r\n|\n/u).length + 1 }])
			expect(violations).toHaveLength(baseline.length + 1)
			const messages = added.map(
				(load) => `${load.file}:${load.line} ${load.statement} -> ${load.target}`,
			)
			expect(messages).toEqual([
				`${control.file}:${text.split(/\r\n|\n/u).length + 1} ${control.statement} -> ${control.target}`,
			])
			console.info(JSON.stringify({ violations: messages }))
		}
		expect([...files]).toEqual(before)
	})

	it('refuses every Sass load statement form in both crossing directions', () => {
		for (const { file, text, statement, target } of STYLE_LOAD_EDGES) {
			expect(scanStyleLoads(new Map([[file, text]]))).toEqual([
				{ file, line: 1, statement, target },
			])
			console.info(JSON.stringify({ violations: [`${file}:1 ${statement} -> ${target}`] }))
		}
		expect(scanStyleLoads(new Map())).toEqual([])
	})

	it('reads Sass import lists and load-css calls while ignoring comments and quoted prose', () => {
		expect(
			scanStyleLoads(
				new Map([
					[
						'src/styles/index.scss',
						[
							"// @use '../bootstrap/tokens';",
							"/* @forward '../bootstrap/mixins'; */",
							`$example: "@use '../bootstrap/tokens';";`,
							"@use 'sass:meta'; @use './tokens'; @use 'bootstrap';",
							"@import './tokens', '../bootstrap/reset', '../bootstrap/mixins';",
							"@include meta.load-css(\n '../bootstrap/components');",
							"@import url('../bootstrap/index.css');",
							"@import './tokens' screen, url(../bootstrap/reset.css), '../bootstrap/index' print;",
							"@import url(//cdn.example/reset.css), '../bootstrap/reset';",
						].join('\r\n'),
					],
				]),
			),
		).toEqual([
			{
				file: 'src/styles/index.scss',
				line: 5,
				statement: '@import',
				target: '../bootstrap/reset',
			},
			{
				file: 'src/styles/index.scss',
				line: 5,
				statement: '@import',
				target: '../bootstrap/mixins',
			},
			{
				file: 'src/styles/index.scss',
				line: 6,
				statement: 'meta.load-css()',
				target: '../bootstrap/components',
			},
			{
				file: 'src/styles/index.scss',
				line: 8,
				statement: '@import',
				target: '../bootstrap/index.css',
			},
			{
				file: 'src/styles/index.scss',
				line: 9,
				statement: '@import',
				target: '../bootstrap/reset.css',
			},
			{
				file: 'src/styles/index.scss',
				line: 9,
				statement: '@import',
				target: '../bootstrap/index',
			},
			{
				file: 'src/styles/index.scss',
				line: 10,
				statement: '@import',
				target: '../bootstrap/reset',
			},
		])
	})

	it('infers normalized relative targets and excludes other faces and file extensions', () => {
		expect(inferStyleFace('src/styles/../bootstrap/tokens')).toBe('bootstrap')
		expect(inferStyleFace('src/styles/./themes/index.scss')).toBe('styles')
		expect(inferStyleFace('src/onehalf/index.scss')).toBe('onehalf')
		expect(inferStyleFace('src/onehalf/../styles/tokens')).toBe('styles')
		expect(inferStyleFace('src/highcontrast/index.scss')).toBe('highcontrast')
		expect(inferStyleFace('src/highcontrast/../styles/tokens')).toBe('styles')
		expect(inferStyleFace('src/browser/index.ts')).toBeUndefined()
		expect(inferStyleFace('src/bootstrap-other/index.ts')).toBeUndefined()
		expect(inferStyleFace('app/styles/index.ts')).toBeUndefined()
		expect(
			scanStyleLoads(
				new Map([
					['src/onehalf/_theme.scss', "@use '../styles/tokens';"],
					['src/highcontrast/_theme.scss', "@use '../styles/tokens';"],
				]),
			),
		).toEqual([
			{
				file: 'src/highcontrast/_theme.scss',
				line: 1,
				statement: '@use',
				target: '../styles/tokens',
			},
			{
				file: 'src/onehalf/_theme.scss',
				line: 1,
				statement: '@use',
				target: '../styles/tokens',
			},
		])
		expect(
			scanStyleLoads(
				new Map([
					['src/styles/themes/index.scss', "@use '../../styles/tokens'; @use '../../core/tokens';"],
					['src/onehalf/index.scss', "@use 'tokens'; @use 'theme';"],
					['src/highcontrast/index.scss', "@use 'tokens'; @use 'theme';"],
					['src/browser/index.ts', "import '../bootstrap/sheet.js';"],
					['src/bootstrap/index.ts', "import '../styles/sheet.js';"],
					['src/styles/index.css', "@import '../bootstrap/index.css';"],
				]),
			),
		).toEqual([])
	})
})

describe('guide case readers', () => {
	it('reads lexical tokens with escapes and hides comments and literal contents', () => {
		expect(Object.isFrozen(CASE_ESCAPES)).toBe(true)
		const source = '// ignored\n/* ignored */ "panel\\" title"'
		expect(readCaseToken(source, 0)).toEqual({
			start: 25,
			end: source.length,
			text: '"panel\\" title"',
			title: 'panel" title',
		})
		expect(readCaseToken("'\\x41\\u0042\\u{1f600}\\n\\t\\\\\\'\\q\\0\\b\\f\\v\\r'", 0).title).toBe(
			"AB😀\n\t\\'q\0\b\f\v\r",
		)
		expect(readCaseToken("'joined\\\r\nline'", 0).title).toBe('joinedline')
		expect(readCaseToken('`first\r\nsecond\rthird`', 0).title).toBe('first\nsecond\nthird')
		expect(readCaseToken('`reads ${choose({ value: `nested ${1}` })} result`', 0).title).toBe(
			'reads ${...} result',
		)
		expect(readCaseToken('/["\']it\\(/u', 0, '=')).toEqual({
			start: 0,
			end: 11,
			text: '/["\']it\\(/u',
		})
		expect(readCaseToken('/ 2', 0, 'value').text).toBe('/')
		expect(readCaseToken('/* unfinished', 0).text).toBe('')
		expect(readCaseToken('', 0).text).toBe('')
		expect(readCaseToken("'unfinished", 0).title).toBeUndefined()
		expect(readCaseToken("'invalid\nline'", 0).title).toBeUndefined()
		expect(readCaseToken("'\\u{110000}'", 0).title).toBeUndefined()
	})
	it('balances modifier arguments and template substitutions through nested literals', () => {
		const source =
			'({ values: [")", `text ${choose({ brace: "}" })}`, /[)]/], /* ) */ ready: true })'
		expect(scanCaseGroup(source, 0)).toBe(source.length)
		expect(scanCaseGroup('(// )\ntrue)', 0)).toBe(11)
		expect(scanCaseGroup('([)]', 0)).toBeUndefined()
		expect(scanCaseGroup('(true', 0)).toBeUndefined()
		expect(scanCaseGroup('("unfinished)', 0)).toBeUndefined()
		expect(scanCaseGroup('word', 0)).toBeUndefined()
		expect(scanCaseGroup('', 0)).toBeUndefined()
		const generic = '<Record<string, { value: readonly string[] }>>'
		expect(scanCaseGroup(generic, 0)).toBe(generic.length)
	})
	it('reads the bounded registration grammar and opening lines without literal impostors', () => {
		const source = [
			"describe.only('suite', () => {",
			"it.skip('skipped title', () => {})",
			'test.todo("pending title")',
			'it.concurrent.each(',
			'  [{ value: `nested ${choose({ text: ")" })}` }],',
			') /* between calls */ (',
			"  'parameter %s', () => {})",
			'test.skipIf((() => [false, ")"])()[0])("conditional", () => {})',
			'describe.runIf(true)(`first line',
			'${choose({ value: `nested ${1}` })} last line`, () => {})',
			"it.only.concurrent.runIf(true)('chained', () => {})",
			"// it('line comment impostor', () => {})",
			"/* test('block comment impostor', () => {}) */",
			'const text = "it(\'string impostor\', () => {})"',
			'const template = `it("template impostor", () => {}) ${"test(\\"nested impostor\\")"}`',
			'const pattern = /it\\(["\']regex impostor["\']/u',
			"object.it('property impostor', () => {})",
			"it.extend('unsupported modifier', () => {})",
			"it('dynamic ' + suffix, () => {})",
			'it(dynamic, () => {})',
			"it /* comment */ .runIf(/* ) */ true)(/* title */ 'spaced', () => {})",
			"it.each<Scenario>([{ name: 'value' }])('$name', () => {})",
			'})',
		].join('\n')
		expect(
			readCaseRegistrations(source).titles.map(({ title, line, modifiers }) => ({
				title,
				line,
				modifiers,
			})),
		).toEqual([
			{ title: 'suite', line: 1, modifiers: ['only'] },
			{ title: 'skipped title', line: 2, modifiers: ['skip'] },
			{ title: 'pending title', line: 3, modifiers: ['todo'] },
			{ title: 'parameter %s', line: 7, modifiers: ['concurrent', 'each'] },
			{ title: 'conditional', line: 8, modifiers: ['skipIf'] },
			{ title: 'first line\n${...} last line', line: 9, modifiers: ['runIf'] },
			{ title: 'chained', line: 11, modifiers: ['only', 'concurrent', 'runIf'] },
			{ title: 'spaced', line: 21, modifiers: ['runIf'] },
			{ title: '$name', line: 22, modifiers: ['each'] },
		])
		expect(readCaseRegistrations("it(\r\n'opening quote', () => {})").titles).toMatchObject([
			{ title: 'opening quote', line: 2, modifiers: [] },
		])
		expect(
			readCaseRegistrations("it.for([1, 2] as const)(\n\t'keeps row %s',\n\t() => {},\n)").titles,
		).toMatchObject([{ title: 'keeps row %s', line: 2, modifiers: ['for'] }])
		expect(readCaseRegistrations('')).toEqual({ titles: [], heads: 0 })
		expect(readCaseRegistrations('it.each(["unfinished"]')).toEqual({ titles: [], heads: 1 })
	})
	it('gives each case the modifiers of the suites around it, and none of a suite that closed before it', () => {
		const source = [
			"describe.skipIf(process.platform === 'win32')('suite', () => {",
			"	it('first', () => {})",
			"	describe.skip(NAME, () => { it('second', () => {}) })",
			"	it.only('third', () => {})",
			'})',
			"describe('plain', () => { it('fourth', () => {}) })",
			"describe.todo('fifth')",
			"it('sixth', () => {})",
		].join('\n')
		expect(
			readCaseRegistrations(source).titles.map(({ title, suites }) => [title, suites]),
		).toStrictEqual([
			['suite', []],
			['first', ['skipIf']],
			['second', ['skipIf', 'skip']],
			['third', ['skipIf']],
			['plain', []],
			['fourth', []],
			['fifth', []],
			['sixth', []],
		])
	})
	it('distinguishes regex literals after operators from division after values', () => {
		expect(readCaseRegistrations("x && /it('ghost')/")).toEqual({ titles: [], heads: 0 })
		expect(
			readCaseRegistrations("ok || /'/\nit('real registration', () => {})").titles.map(
				({ title }) => title,
			),
		).toEqual(['real registration'])
		for (const previous of ['value', '12', "'value'", '`value`', ')', ']'])
			expect(readCaseToken('/ 2', 0, previous).text).toBe('/')
		for (const previous of ['&&', '||', '??', '+', 'return', 'throw', 'typeof', 'yield'])
			expect(readCaseToken("/it('ghost')/", 0, previous).text).toBe("/it('ghost')/")
	})
	it('recovers the next registration after an unterminated quoted line', () => {
		const source = "it('broken\nit('after bad line', () => {})"
		expect(readCaseToken(source, 3)).toEqual({ start: 3, end: 10, text: "'broken" })
		expect(
			readCaseRegistrations(source).titles.map(({ title, line }) => ({ title, line })),
		).toEqual([{ title: 'after bad line', line: 2 }])
	})
	it('admits word citations and lists with punctuation across line endings', () => {
		expect(
			readCaseCitations('The (`first`), `second` and `third`\r\ncases; `fourth` case.'),
		).toEqual([
			{ span: 'first', line: 1, rule: 'word' },
			{ span: 'second', line: 1, rule: 'word' },
			{ span: 'third', line: 1, rule: 'word' },
			{ span: 'fourth', line: 2, rule: 'word' },
		])
		expect(readCaseCitations('`first`\ncase\n`second` case')).toEqual([
			{ span: 'first', line: 1, rule: 'word' },
			{ span: 'second', line: 3, rule: 'word' },
		])
	})
	it('ignores examples and prose inside case columns', () => {
		expect(readCaseCitations('```ts\n`example` case\n```\n~~~text\n`other` case\n~~~')).toEqual([])
		expect(
			readCaseCitations(
				'| Cases |\n| --- |\n| prose with `CAPTURE=1` |\n| `light-390` and `dark-1280` |',
			),
		).toEqual([])
		expect(readCaseCitations('| Reading |\n| --- |\n| `1280px` |\n\n`ordinary`')).toEqual([])
		expect(readCaseCitations('')).toEqual([])
	})
	it('anchors literals and widens only declared title placeholders', () => {
		const literal = buildCaseMatcher('reads [a.b] (x+y)? ^z$ {2} | \\ path')
		expect(literal?.test('reads [a.b] (x+y)? ^z$ {2} | \\ path')).toBe(true)
		expect(literal?.test('prefix reads [a.b] (x+y)? ^z$ {2} | \\ path')).toBe(false)
		expect(buildCaseMatcher('literal')?.test('literal suffix')).toBe(false)
		expect(buildCaseMatcher('literal')?.test('literal\n')).toBe(false)
		expect(
			buildCaseMatcher('reads %s at %d with $name and ${value}')?.test(
				'reads panels at 42 with night and anything',
			),
		).toBe(true)
		expect(buildCaseMatcher('reads %s')?.test('reads ')).toBe(true)
		expect(buildCaseMatcher('reads %s')?.test('reads first\nsecond')).toBe(true)
		expect(buildCaseMatcher('reads %f')?.test('reads 1.5')).toBe(false)
		expect(buildCaseMatcher('reads %f')?.test('reads %f')).toBe(true)
		expect(buildCaseMatcher('$name')).toBeUndefined()
		expect(buildCaseMatcher('%s%d${value}$name')).toBeUndefined()
		expect(buildCaseMatcher('')).toBeUndefined()
		expect(buildCaseMatcher('$plugin-$motion')).toBeUndefined()
		expect(buildCaseMatcher(' -- ')).toBeUndefined()
		expect(buildCaseMatcher('é %s')?.test('é anything')).toBe(true)
		expect(buildCaseMatcher('1 %s')?.test('1 anything')).toBe(true)
	})
	it('reports every unresolved span with its line', () => {
		const citations = readCaseCitations('`first` case\n`second` case\n`third` case')
		const unresolved = filterUnresolvedCases(citations, [
			{ title: 'second', line: 1, modifiers: [], matcher: /^second$/u },
		])
		expect(unresolved).toEqual([citations[0], citations[2]])
		expect(describeUnresolvedCases(unresolved)).toBe('1: first\n3: third')
		expect(
			describeUnresolvedCases(
				filterUnresolvedCases(citations, [
					{ title: 'first', line: 1, modifiers: [], matcher: /^first$/u },
					{ title: 'second', line: 1, modifiers: [], matcher: /^second$/u },
					{ title: 'third', line: 1, modifiers: [], matcher: /^third$/u },
				]),
			),
		).toBe('')
		expect(
			filterUnresolvedCases(citations, [
				{ title: 'first', line: 1, modifiers: [], matcher: /^second$/u },
			]),
		).toEqual([citations[0], citations[2]])
	})
	it('names a planted unresolved word citation', () => {
		const source = 'the `an existing title` case'
		const planted = readCaseCitations(source + '\n\nthe `walks the moon on a Tuesday` case')
		const message = describeUnresolvedCases(
			filterUnresolvedCases(planted, [
				{
					title: 'an existing title',
					line: 1,
					modifiers: [],
					matcher: buildCaseMatcher('an existing title'),
				},
			]),
		)
		expect(message).toBe('3: walks the moon on a Tuesday')
	})
	it('reads a planted CSS value as no citation', () => {
		const citations = readCaseCitations(guide)
		expect(readCaseCitations(guide + '\n\n`1280px`')).toHaveLength(citations.length)
	})
	it('resolves a single-span case column when its title exists', () => {
		const column = readCaseCitations('| Case |\n| --- |\n| `walks the moon on a Tuesday` |')
		expect(column).toEqual([{ span: 'walks the moon on a Tuesday', line: 3, rule: 'column' }])
		expect(
			describeUnresolvedCases(
				filterUnresolvedCases(column, [
					{
						title: 'walks the moon on a Tuesday',
						line: 1,
						modifiers: [],
						matcher: buildCaseMatcher('walks the moon on a Tuesday'),
					},
				]),
			),
		).toBe('')
	})
	it('refuses a single-span cases column when its title is absent', () => {
		const column = readCaseCitations('| Cases |\n| --- |\n| `walks the moon on a Tuesday` |')
		expect(describeUnresolvedCases(filterUnresolvedCases(column, []))).toBe(
			'3: walks the moon on a Tuesday',
		)
	})
	it('refuses a planted citation despite a catch-all title', () => {
		const planted = readCaseCitations('the `walks the moon on a Tuesday` case')
		expect(
			describeUnresolvedCases(
				filterUnresolvedCases(planted, [
					{ title: '$name', line: 1, modifiers: [], matcher: buildCaseMatcher('$name') },
				]),
			),
		).toBe('1: walks the moon on a Tuesday')
	})
	it('refuses a planted citation despite punctuation between placeholders', () => {
		const planted = readCaseCitations('the `walks-the-moon` case')
		const titles = [
			{
				title: '$plugin-$motion',
				line: 1,
				modifiers: [],
				matcher: buildCaseMatcher('$plugin-$motion'),
			},
		]
		expect(describeUnresolvedCases(filterUnresolvedCases(planted, titles))).toBe(
			'1: walks-the-moon',
		)
	})
	it('refuses a planted citation backed only by a todo title', () => {
		const planted = readCaseCitations('the `walks the moon on a Tuesday` case')
		const titles = readCaseRegistrations("it.only.todo('walks the moon on a Tuesday')").titles
		expect(describeUnresolvedCases(filterUnresolvedCases(planted, titles))).toBe(
			'1: walks the moon on a Tuesday',
		)
	})
})

describe('departure proofs', () => {
	it('matches departure proof titles to consumers and rejects missing or unrelated titles', () => {
		const row = {
			scenario: 'proof',
			path: '$::title',
			bootstrap: 'Before',
			engine: 'After',
			reason: 'Title control',
			proof: 'bootstrap/BootstrapTooltip.test.ts: preserves the title, profile=%s',
		}
		expect(matchesDepartureProof(row, 'preserves the title, profile=tooltip')).toBe(true)
		expect(matchesDepartureProof(row, 'removes the title, profile=tooltip')).toBe(false)
		expect(
			matchesDepartureProof(
				{ ...row, proof: 'bootstrap/BootstrapTooltip.test.ts: $name' },
				'anything',
			),
		).toBe(false)
		expect(
			matchesDepartureProof({ ...row, proof: 'bootstrap/BootstrapTooltip.test.ts:' }, 'anything'),
		).toBe(false)
		expect(
			matchesDepartureProof(
				{ ...row, proof: 'bootstrap/BootstrapTooltip.test.ts: preserves the title' },
				'preserves the title',
			),
		).toBe(true)
	})

	it('assigns every Engine departure to exactly one proof family', () => {
		const families = createDepartureFamilies()
		const rows = readDepartures(guide, 'Engine departures')
		expect(rows.length).toBeGreaterThan(0)
		for (const row of rows)
			expect(
				Object.values(families).filter((select) => select(row)),
				`${row.scenario} ${row.path}`,
			).toHaveLength(1)
		const planted = {
			scenario: 'unclaimed',
			path: '$::title',
			bootstrap: '<unset>',
			engine: 'Title',
			reason: 'Control',
			proof: 'unknown.test.ts: no family',
		}
		expect(Object.values(families).filter((select) => select(planted))).toHaveLength(0)
		for (const proof of [
			'Tip.test.ts: misplaced family',
			'other/Tip.test.ts: misplaced family',
			'bootstrap/Veneer.test.ts: misplaced family',
			'bootstrap/helpers.test.ts: misplaced family',
		]) {
			expect(
				Object.values(families).filter((select) => select({ ...planted, proof })),
			).toHaveLength(0)
		}
		for (const [family, file] of Object.entries({
			BootstrapPopover: 'bootstrap/BootstrapPopover',
			BootstrapTooltip: 'bootstrap/BootstrapTooltip',
			Veneer: 'Veneer',
			helpers: 'helpers',
		})) {
			expect(
				requireValue(families[family])({
					...planted,
					proof: `${file}.test.ts: control`,
				}),
			).toBe(true)
		}
	})
})

import {
	CLASS_SAMPLE,
	CLASS_EXPECTATIONS,
	ENGINE_SAMPLE,
	isEngineRecord,
	joinKeys,
	collectPaths,
	collectInventoryClasses,
	collectEngineLiterals,
	scanEngineEvidence,
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	scanBootstrapSources,
	INVENTORY_SAMPLE,
	collectInventoryRules,
	collectInventoryImportant,
	collectInventoryNames,
	collectInventoryRootNames,
	isInventoryRecord,
	matchesBootstrapRoot,
	stripCharset,
	readDepartures,
	collectPriorityCollisions,
	collectFallbackGroups,
	isSassPassRecord,
} from './setup.js'
import { readBootstrapEngine, readBootstrapInventory } from './setupServer.js'

describe('class projections', () => {
	it('excludes event and selector className literals that do not reach a class write', () => {
		expect(
			scanEngineEvidence(
				{ ...ENGINE_SAMPLE, writes: [] },
				{
					'node_modules/bootstrap/js/src/sample.js':
						"const Default = { className: 'event-name' }\nconst selector = { className: '.selector' }\nEventHandler.trigger(element, Default.className)\nelement.querySelector(selector.className)",
				},
			),
		).toEqual([])
	})
	it.each(['root', 'root-variant', 'tint', 'state'])(
		'refuses mixed API regions before classifying %s',
		(name) => {
			const record = {
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule' as const,
						line: 25,
						selector: `.${name}`,
						declarations: [{ property: '--tone', value: 'red', important: false }],
					},
				],
			}
			expect(() => collectInventoryClasses(record, ENGINE_SAMPLE)).toThrow(
				new Error(`Mixed class regions: ${name}`),
			)
		},
	)
	it('admits container across distinct non-API regions', () => {
		const member = collectInventoryClasses(readBootstrapInventory(), readBootstrapEngine()).find(
			({ name }) => name === 'container',
		)
		expect(member?.category).toBe('components')
		expect([...new Set(member?.sites.map(({ region }) => region))].sort()).toEqual([
			'scss/_containers.scss',
			'scss/_navbar.scss',
		])
	})
	it.each([
		{ names: ['x', 'x'], message: 'Registry path collision: duplicate name' },
		{ names: ['x', 'x-base'], message: 'Registry leaf/group conflict: x' },
		{
			names: ['x', 'x-base-tone'],
			message: 'Registry path collision or leaf/group conflict: x-base-tone',
		},
		{ names: ['x-base', 'x-base-base'], message: 'Registry leaf/group conflict: x-base' },
		{ names: [''], message: 'Empty registry segment: ' },
		{ names: ['-x'], message: 'Empty registry segment: -x' },
		{ names: ['x-'], message: 'Empty registry segment: x-' },
		{ names: ['x--y'], message: 'Empty registry segment: x--y' },
	])('pins the exact path refusal %#', ({ names, message }) => {
		expect(() => collectPaths(names)).toThrow(new Error(message))
	})
	it('files a namespaced root segment as a component on its own path', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 7,
						selector: '.ns-root-auto',
						declarations: [{ property: '--tone', value: 'red', important: false }],
					},
				],
			},
			{
				...ENGINE_SAMPLE,
				writes: [...ENGINE_SAMPLE.writes, { name: 'ns-root-auto', operation: 'add', sites: [] }],
			},
		)
		expect(classes.find(({ name }) => name === 'ns-root-auto')?.category).toBe('components')
		expect(collectPaths(['ns-root-auto'])).toEqual([[['ns', 'root', 'auto'], 'ns-root-auto']])
	})
	it('keeps a non-engine namespaced root segment in the utilities API a utility', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 25,
						selector: '.ns-root-auto',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			ENGINE_SAMPLE,
		)
		expect(classes.find(({ name }) => name === 'ns-root-auto')?.category).toBe('utilities')
	})
	it('keeps an engine-written inflection without a root segment composable', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 7,
						selector: '.rooting',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			{
				...ENGINE_SAMPLE,
				writes: [...ENGINE_SAMPLE.writes, { name: 'rooting', operation: 'add', sites: [] }],
			},
		)
		expect(classes.find(({ name }) => name === 'rooting')?.category).toBe('composables')
	})
	it('keeps a custom-property-only root with its parts under a terminal base', () => {
		const record = {
			...CLASS_SAMPLE,
			nodes: [
				{
					kind: 'rule' as const,
					line: 2,
					selector: '.root',
					declarations: [{ property: '--tone', value: 'red', important: false }],
				},
				{
					kind: 'rule' as const,
					line: 3,
					selector: '.root-part',
					declarations: [{ property: 'color', value: 'red', important: false }],
				},
			],
		}
		const classes = collectInventoryClasses(record, ENGINE_SAMPLE)
		expect(classes.map(({ name, category }) => [name, category])).toEqual([
			['root', 'components'],
			['root-part', 'components'],
		])
		expect(
			collectPaths(
				classes.filter(({ category }) => category === 'components').map(({ name }) => name),
			),
		).toEqual([
			[['root', 'base'], 'root'],
			[['root', 'part'], 'root-part'],
		])
	})
	it('binds direct and aliased engine literals and refuses unrelated writes', () => {
		expect(
			collectEngineLiterals(
				'orderClassName',
				"const CLASS_NAME_NEXT = 'next'\nconst CLASS_NAME_PREV = 'prev'\nconst orderClassName = forward ? CLASS_NAME_NEXT : CLASS_NAME_PREV",
			),
		).toEqual(['next', 'prev'])
		expect(
			collectEngineLiterals("'literal', CLASS_NAME_SHOW", "const CLASS_NAME_SHOW = 'show'"),
		).toEqual(['literal', 'show'])
		expect(collectEngineLiterals('extraClass', '')).toEqual([])
		const record = { ...ENGINE_SAMPLE, writes: ENGINE_SAMPLE.writes.slice(0, 1) }
		expect(
			scanEngineEvidence(record, {
				'node_modules/bootstrap/js/src/sample.js': "element.classList.add('root')",
			}),
		).toEqual([])
		expect(
			scanEngineEvidence(record, {
				'node_modules/bootstrap/js/src/sample.js': "element.classList.add('other')",
			}),
		).toEqual([
			'Citation does not bind the name: root at node_modules/bootstrap/js/src/sample.js:1',
			'Citation text differs: root at node_modules/bootstrap/js/src/sample.js:1',
		])
		expect(
			scanEngineEvidence(
				{ ...ENGINE_SAMPLE, writes: [] },
				{
					'node_modules/bootstrap/js/src/sample.js':
						"const CLASS_NAME_LOST = 'lost'\nelement.classList.remove(CLASS_NAME_LOST)",
				},
			),
		).toEqual(['Written literal missing: lost in node_modules/bootstrap/js/src/sample.js'])
		expect(scanEngineEvidence(record, {})).toEqual([
			'Citation carries no add write: root at node_modules/bootstrap/js/src/sample.js:1',
			'Citation text differs: root at node_modules/bootstrap/js/src/sample.js:1',
		])
	})
	it('derives canonical paths and refuses duplicate, empty, and base-conflicting names', () => {
		expect(collectPaths(['btn-primary', 'lh-base', 'btn', 'w-25', 'base'])).toEqual([
			[['base', 'base'], 'base'],
			[['btn', 'base'], 'btn'],
			[['btn', 'primary'], 'btn-primary'],
			[['lh', 'base', 'base'], 'lh-base'],
			[['w', '25'], 'w-25'],
		])
		expect(joinKeys(['lh', 'base', 'base'])).toBe('lh-base')
		expect(joinKeys(['base', 'tone'])).toBe('base-tone')
		expect(joinKeys(['btn', 'base'])).toBe('btn')
		expect(joinKeys([])).toBe('')
		expect(collectPaths([])).toEqual([])
	})

	it('classifies handwritten rules in precedence order and uses each nested rule line', () => {
		const classes = collectInventoryClasses(CLASS_SAMPLE, ENGINE_SAMPLE)
		expect(classes.map(({ name, category }) => [name, category])).toEqual(CLASS_EXPECTATIONS)
		expect(classes.find(({ name }) => name === 'utility')?.sites).toEqual([
			{
				selector: '.utility',
				context: ['@media print', '@supports (display: grid)'],
				line: 24,
				region: 'scss/utilities/_api.scss',
			},
		])
		expect(classes.map(({ name }) => name)).not.toContain('frame-control')
		const direct = {
			...CLASS_SAMPLE,
			nodes: CLASS_SAMPLE.nodes.map((node) =>
				node.kind === 'rule' && node.selector === '.tint'
					? { ...node, declarations: [{ property: 'color', value: 'red', important: false }] }
					: node,
			),
		}
		expect(
			collectInventoryClasses(direct, ENGINE_SAMPLE).find(({ name }) => name === 'tint')?.category,
		).toBe('components')
		const planted = {
			...ENGINE_SAMPLE,
			writes: [...ENGINE_SAMPLE.writes, { name: 'isolated', operation: 'add' as const, sites: [] }],
		}
		expect(
			collectInventoryClasses(CLASS_SAMPLE, planted).find(({ name }) => name === 'isolated')
				?.category,
		).toBe('composables')
		expect(
			collectInventoryClasses(CLASS_SAMPLE, planted).find(({ name }) => name === 'root')?.category,
		).toBe('components')
		expect(() =>
			collectInventoryClasses(
				{
					...CLASS_SAMPLE,
					nodes: [
						...CLASS_SAMPLE.nodes,
						{
							kind: 'rule',
							line: 25,
							selector: '.isolated',
							declarations: [{ property: 'color', value: 'red', important: false }],
						},
					],
				},
				ENGINE_SAMPLE,
			),
		).toThrow('Mixed class regions: isolated')
		expect(() => collectInventoryClasses({ ...CLASS_SAMPLE, regions: [] }, ENGINE_SAMPLE)).toThrow(
			'No unique class region',
		)
		expect(collectInventoryClasses({ ...CLASS_SAMPLE, nodes: [] }, ENGINE_SAMPLE)).toEqual([])
	})

	it('guards engine records without throwing on malformed or hostile input', () => {
		expect(isEngineRecord(ENGINE_SAMPLE)).toBe(true)
		expect(isEngineRecord(readBootstrapEngine())).toBe(true)
		for (const value of [
			null,
			{},
			{ ...ENGINE_SAMPLE, files: { bad: '0'.repeat(64) } },
			{ ...ENGINE_SAMPLE, writes: Array(1) },
			...[1.5, 0, Number.MAX_SAFE_INTEGER + 1].flatMap((line) => [
				{
					...ENGINE_SAMPLE,
					writes: ENGINE_SAMPLE.writes.map((write) => ({
						...write,
						sites: write.sites.map((site) => ({ ...site, line })),
					})),
				},
				{
					...ENGINE_SAMPLE,
					writes: ENGINE_SAMPLE.writes.map((write) => ({
						...write,
						sites: write.sites.map((site) => ({
							...site,
							source: { file: site.file, line },
						})),
					})),
				},
			]),
			{ ...ENGINE_SAMPLE, writes: [{ name: 'x', operation: 'contains', sites: [] }] },
			{ ...ENGINE_SAMPLE, writes: [...ENGINE_SAMPLE.writes, ...ENGINE_SAMPLE.writes] },
			buildHostileRecord(ENGINE_SAMPLE, 'files'),
		])
			expect(isEngineRecord(value)).toBe(false)
	})

	it('reads the committed class census under the category law', () => {
		const classes = collectInventoryClasses(readBootstrapInventory(), readBootstrapEngine())
		expect(classes).toHaveLength(2025)
		expect(new Set(classes.map(({ name }) => name)).size).toBe(2025)
	})
})

describe('inventory projections', () => {
	it('projects priority collisions and same-priority fallback groups from handwritten rules', () => {
		const rules = collectInventoryRules(INVENTORY_SAMPLE)
		expect(collectPriorityCollisions(rules)).toEqual([])
		const collision = rules.map(({ rule }) => ({
			rule: {
				...rule,
				declarations: [
					...rule.declarations,
					{ property: '--bs-alpha', value: 'green', important: false },
				],
			},
		}))
		expect(collectPriorityCollisions(collision)).toEqual([
			{ property: '--bs-alpha', value: 'red', important: true },
			{ property: '--bs-alpha', value: 'blue', important: true },
		])
		expect(collectFallbackGroups(rules)).toEqual([
			{
				selector: ':root, [data-bs-theme="light"]',
				property: '--bs-alpha',
				important: true,
				values: ['red', 'blue'],
			},
		])
		expect(collectPriorityCollisions([])).toEqual([])
		expect(collectFallbackGroups([])).toEqual([])
	})
	it('validates the indexed Sass pass record and refuses malformed pairs or digest', () => {
		const record = { digest: 'a'.repeat(64), pairs: [{ index: 0, before: 'a;', after: 'b;' }] }
		expect(isSassPassRecord(record)).toBe(true)
		expect(isSassPassRecord({ ...record, pairs: [] })).toBe(true)
		for (const value of [
			null,
			{},
			{ ...record, digest: 'bad' },
			{ ...record, pairs: [{}] },
			{ ...record, pairs: [{ index: -1, before: '', after: '' }] },
			{ ...record, pairs: [{ index: 1.5, before: '', after: '' }] },
			{ ...record, pairs: [{ index: Number.MAX_SAFE_INTEGER + 1, before: '', after: '' }] },
			{ ...record, pairs: [{ index: 0, before: 1, after: '' }] },
			{ ...record, pairs: Array(1) },
			buildHostileRecord(record, 'pairs'),
		])
			expect(isSassPassRecord(value)).toBe(false)
	})
	it('validates every inventory variant and refuses malformed metadata, nodes, cycles, and hostile access', () => {
		expect(isInventoryRecord(INVENTORY_SAMPLE)).toBe(true)
		expect(isInventoryRecord(readBootstrapInventory())).toBe(true)
		for (const value of [
			undefined,
			null,
			[],
			{},
			{ ...INVENTORY_SAMPLE, lines: NaN },
			{ ...INVENTORY_SAMPLE, bytes: Infinity },
			{ ...INVENTORY_SAMPLE, census: { rules: -1, important: 0 } },
			{ ...INVENTORY_SAMPLE, census: { rules: 0.5, important: 0 } },
			{ ...INVENTORY_SAMPLE, bytes: Number.MAX_SAFE_INTEGER + 1 },
			{ ...INVENTORY_SAMPLE, lines: 1.5 },
			{ ...INVENTORY_SAMPLE, lines: 0 },
			{
				...INVENTORY_SAMPLE,
				regions: [{ partial: 'bad', firstLine: 2, lastLine: 1, important: 0 }],
			},
			{ ...INVENTORY_SAMPLE, nodes: [{ kind: 'unknown', line: 1 }] },
			{
				...INVENTORY_SAMPLE,
				nodes: [
					{
						kind: 'rule',
						line: 1,
						selector: '.x',
						declarations: [{ property: 'color', value: 'red', important: 'yes' }],
					},
				],
			},
			{
				...INVENTORY_SAMPLE,
				nodes: [
					{
						kind: 'keyframes',
						line: 1,
						name: 'bad',
						frames: [{ kind: 'comment', line: 2, text: '' }],
					},
				],
			},
			{ ...INVENTORY_SAMPLE, nodes: Array(1) },
		])
			expect(isInventoryRecord(value)).toBe(false)
		const cyclic: unknown[] = []
		cyclic.push({ kind: 'group', line: 1, name: 'media', params: 'print', nodes: cyclic })
		expect(isInventoryRecord({ ...INVENTORY_SAMPLE, nodes: cyclic })).toBe(false)
		expect(
			isInventoryRecord({
				get source() {
					throw new Error('hostile')
				},
			}),
		).toBe(false)
	})

	it('retains declaration occurrences, nested contexts, and frame sites in source order', () => {
		expect(
			collectInventoryRules(INVENTORY_SAMPLE).map(({ rule, context }) => [rule.selector, context]),
		).toEqual([
			[':root, [data-bs-theme="light"]', []],
			["[data-bs-theme='dark']", []],
			['[data-bs-theme=dark] .child', []],
			[':root', ['@media (min-width: 10px)']],
			['from', ['@media (min-width: 10px)', '@keyframes pulse']],
		])
		expect(collectInventoryImportant(INVENTORY_SAMPLE)).toEqual([
			{
				selector: ':root, [data-bs-theme="light"]',
				context: [],
				line: 3,
				property: '--bs-alpha',
				value: 'red',
			},
			{
				selector: ':root, [data-bs-theme="light"]',
				context: [],
				line: 3,
				property: '--bs-alpha',
				value: 'blue',
			},
			{
				selector: 'from',
				context: ['@media (min-width: 10px)', '@keyframes pulse'],
				line: 20,
				property: 'opacity',
				value: '0',
			},
		])
		expect(collectInventoryRules({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
		expect(collectInventoryImportant({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
	})

	it('sorts declared names, preserves every site, and excludes conditional and descendant roots', () => {
		expect(collectInventoryNames(INVENTORY_SAMPLE)).toEqual([
			{
				name: '--bs-alpha',
				sites: [
					{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 },
					{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 },
				],
			},
			{
				name: '--bs-child',
				sites: [{ selector: '[data-bs-theme=dark] .child', context: [], line: 12 }],
			},
			{
				name: '--bs-conditional',
				sites: [{ selector: ':root', context: ['@media (min-width: 10px)'], line: 16 }],
			},
			{ name: '--bs-dark', sites: [{ selector: "[data-bs-theme='dark']", context: [], line: 9 }] },
			{
				name: '--bs-zeta',
				sites: [{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 }],
			},
		])
		expect(collectInventoryRootNames(INVENTORY_SAMPLE)).toEqual([
			'--bs-alpha',
			'--bs-dark',
			'--bs-zeta',
		])
		expect(collectInventoryNames({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
		expect(() => collectInventoryRootNames({ ...INVENTORY_SAMPLE, nodes: [] })).toThrow(
			'no top-level',
		)
		expect(
			collectInventoryRootNames({
				...INVENTORY_SAMPLE,
				nodes: [{ kind: 'rule', line: 1, selector: ':root', declarations: [] }],
			}),
		).toEqual([])
		for (const selector of [
			':root',
			':root, [data-bs-theme=light]',
			"[data-bs-theme='dark']",
			'[data-bs-theme="dark"]',
		])
			expect(matchesBootstrapRoot(selector)).toBe(true)
		for (const selector of [
			'',
			':root, .child',
			'[data-bs-theme=dark] .child',
			':root:hover',
			'[data-bs-theme]',
		])
			expect(matchesBootstrapRoot(selector)).toBe(false)
	})

	it('pins the bundled census, all declared names, and roots beyond the legacy light block', () => {
		const record = readBootstrapInventory()
		const roots = collectInventoryRootNames(record)
		expect(record.census.rules).toBe(2550)
		expect(record.census.important).toBe(1716)
		expect(collectInventoryImportant(record)).toHaveLength(1716)
		expect(collectInventoryNames(record)).toHaveLength(449)
		expect(
			collectInventoryRules(record).filter(
				({ context }) => !context.some((header) => header.startsWith('@keyframes ')),
			),
		).toHaveLength(record.census.rules)
		expect(roots).toHaveLength(127)
		expect(roots).toEqual(
			expect.arrayContaining([
				'--bs-breakpoint-lg',
				'--bs-breakpoint-md',
				'--bs-breakpoint-sm',
				'--bs-breakpoint-xl',
				'--bs-breakpoint-xs',
				'--bs-breakpoint-xxl',
				'--bs-btn-close-filter',
				'--bs-carousel-caption-color',
				'--bs-carousel-control-icon-filter',
				'--bs-carousel-indicator-active-bg',
			]),
		)
	})
})

describe('pure CSS text helpers', () => {
	it('selects the sheet and engine tables independently and refuses an unknown section', () => {
		const markdown =
			'## Departures\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n| .alert | color | all | Sheet proof |\n## Browser entry\n### Engine departures\n| Scenario | Path | Bootstrap | Engine | Reason | Proof |\n| --- | --- | --- | --- | --- | --- |\n| 1:click | $::class | <absent> | ["active"] | Button event | button proof |\n### Next\n| ignored |'
		expect(readDepartures(markdown, 'Departures')).toEqual([
			{ selector: '.alert', property: 'color', condition: 'all', reason: 'Sheet proof' },
		])
		expect(readDepartures(markdown, 'Engine departures')).toEqual([
			{
				scenario: '1:click',
				path: '$::class',
				bootstrap: '<absent>',
				engine: '["active"]',
				reason: 'Button event',
				proof: 'button proof',
			},
		])
		expect(() => readDepartures(markdown, 'Unknown')).toThrow('Missing Unknown heading')
		expect(() => readDepartures(markdown.replace('button proof', ''), 'Engine departures')).toThrow(
			'Incomplete row',
		)
	})
	it('reads populated and empty departure tables and refuses missing or incomplete records', () => {
		const empty =
			'## Departures\n\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n'
		expect(readDepartures(empty, 'Departures')).toEqual([])
		expect(
			readDepartures(
				empty +
					'| `.alpha` | `color` | `all` | `alpha proof` |\n| `.beta` | `display` | `@media print` | beta proof |\n## Next\n| ignored |',
				'Departures',
			),
		).toEqual([
			{ selector: '.alpha', property: 'color', condition: 'all', reason: 'alpha proof' },
			{ selector: '.beta', property: 'display', condition: '@media print', reason: 'beta proof' },
		])
		expect(readDepartures(empty.replaceAll('\n', '\r\n'), 'Departures')).toEqual([])
		expect(() => readDepartures('', 'Departures')).toThrow('Missing Departures heading')
		expect(() =>
			readDepartures(
				'## Departures\n## Next\n' + empty.split('\n').slice(1).join('\n'),
				'Departures',
			),
		).toThrow('Missing Departures table columns')
		expect(() =>
			readDepartures(empty.replace('| --- | --- | --- | --- |', ''), 'Departures'),
		).toThrow('Missing Departures table separator')
		expect(() => readDepartures(empty + '| .alpha | color | all | |', 'Departures')).toThrow(
			'Incomplete row in the Bootstrap departure table',
		)
		expect(() => readDepartures(empty + '| .alpha | color | all | because', 'Departures')).toThrow(
			'Unterminated row in the Bootstrap departure table',
		)
		expect(() =>
			readDepartures(empty + empty.split('\n').slice(2).join('\n'), 'Departures'),
		).toThrow('Second Departures table')
	})
	it('pins the frozen layer tuple and its order statement', () => {
		expect(Object.isFrozen(LAYER_ORDER)).toBe(true)
		expect(LAYER_ORDER).toEqual([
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
		expect(LAYER_STATEMENT).toBe(
			'@layer reset, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;',
		)
	})

	it('strips one leading charset line and leaves every other text alone', () => {
		expect(stripCharset(`@charset "UTF-8";\n${LAYER_STATEMENT}`)).toBe(LAYER_STATEMENT)
		expect(stripCharset(`@charset "UTF-8";\r\n${LAYER_STATEMENT}`)).toBe(LAYER_STATEMENT)
		expect(stripCharset(LAYER_STATEMENT)).toBe(LAYER_STATEMENT)
		expect(stripCharset(`/*! banner */\n@charset "UTF-8";\n`)).toBe(
			`/*! banner */\n@charset "UTF-8";\n`,
		)
		expect(stripCharset('@charset "UTF-8";\n@charset "UTF-8";\n')).toBe('@charset "UTF-8";\n')
	})

	it('exempts only mixins and the conditional shared token order from the source guard', () => {
		expect(scanBootstrapSources({ 'quoted.scss': '.x { content: "Hello!"; }' })).toEqual([])
		expect(scanBootstrapSources({ 'content.scss': '.x { content: "Layer (1)"; }' })).toEqual([])
		expect(
			scanBootstrapSources({ 'comment.scss': '// the bootstrap layer (see _mixins)' }),
		).toEqual([])
		expect(scanBootstrapSources({ 'unlayer.scss': '@include unlayer((display none,));' })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ 'flag.scss': '.x { color: red ! /* note */ important; }' }),
		).toEqual(['flag.scss'])
		expect(scanBootstrapSources({ 'space.scss': '.x { color: red ! important; }' })).toEqual([
			'space.scss',
		])
		expect(scanBootstrapSources({ 'newline.scss': '.x { color: red !\n important; }' })).toEqual([
			'newline.scss',
		])
		expect(scanBootstrapSources({ 'import.scss': "@import url('x.css') layer(foreign);" })).toEqual(
			['import.scss'],
		)
		expect(scanBootstrapSources({})).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `@if $layered { ${LAYER_STATEMENT} }` })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ '_mixins.scss': '@layer bootstrap { color: red !important; }' }),
		).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `${LAYER_STATEMENT}` })).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} } @layer foreign {}`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} color: red !important; }`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({ 'components/_button.scss': `@if $layered { ${LAYER_STATEMENT} }` }),
		).toEqual(['components/_button.scss'])
	})

	it('collects complete leaf paths without deduplicating values and refuses invalid nodes', () => {
		expect(
			collectLeaves({
				primary: { base: '--bs-primary', bg: { subtle: '--bs-primary-bg-subtle' } },
				repeated: '--bs-primary',
				gray: { 100: '--bs-gray-100' },
				border: { radius: { '2xl': '--bs-border-radius-2xl' } },
			}),
		).toEqual([
			[['primary', 'base'], '--bs-primary'],
			[['primary', 'bg', 'subtle'], '--bs-primary-bg-subtle'],
			[['repeated'], '--bs-primary'],
			[['gray', '100'], '--bs-gray-100'],
			[['border', 'radius', '2xl'], '--bs-border-radius-2xl'],
		])
		expect(collectLeaves({})).toEqual([])
		expect(collectLeaves('--bs-primary')).toEqual([[[], '--bs-primary']])
		expect(() => collectLeaves({ primary: 1 })).toThrow('not a token or group')
		expect(() => collectLeaves(['--bs-primary'])).toThrow('not a token or group')
	})
})

describe('capture guide registry parity', () => {
	it('accepts authored cells against literal complete browser destinations', () => {
		expect(readCaptureCells(CAPTURE_PARITY_GUIDE)).toEqual([
			{
				portfolio: 'states',
				owner: 'pages:mail',
				directory: 'tmp/captures/states/pages',
				state: 'mail-screen',
			},
			{
				portfolio: 'states',
				owner: 'pages:mail',
				directory: 'tmp/captures/states/pages',
				state: 'mail-reader',
			},
			{
				portfolio: 'states',
				owner: 'pages:mail',
				directory: 'tmp/captures/states/pages',
				state: 'mail-quotes',
			},
			{
				portfolio: 'states',
				owner: 'examples:board',
				directory: 'tmp/captures/states/examples',
				state: 'board-screen',
			},
			{
				portfolio: 'files-focused',
				owner: 'examples:files',
				directory: 'tmp/captures/files-focused',
				state: 'files-reading',
			},
			{
				portfolio: 'states',
				owner: 'reference:forms:select',
				directory: 'tmp/captures/states/reference',
				state: 'select-open',
			},
		])
		expect(requireCaptureParity(CAPTURE_PARITY_GUIDE, CAPTURE_PARITY_DESTINATIONS)).toBeUndefined()
	})

	it.each(CAPTURE_GUIDE_MUTATIONS)(
		'refuses a %s guide mutation against the literal destination population beside the unchanged guide',
		(mutation) => {
			expect(
				requireCaptureParity(CAPTURE_PARITY_GUIDE, CAPTURE_PARITY_DESTINATIONS),
			).toBeUndefined()
			const row =
				'| Extra | Screen | Fixture case | ' +
				'`states::pages:mail::tmp/captures/states/pages::mail-screen` |'
			const changed =
				mutation === 'omission'
					? CAPTURE_PARITY_GUIDE.split('\n')
							.filter((line) => !line.startsWith('| Board |'))
							.join('\n')
					: mutation === 'owner'
						? CAPTURE_PARITY_GUIDE.replace('states::pages:mail', 'states::examples:board')
						: mutation === 'directory'
							? CAPTURE_PARITY_GUIDE.replace('captures/states/pages', 'captures/states/examples')
							: mutation === 'stray'
								? CAPTURE_PARITY_GUIDE + '\n' + row.replace('mail-screen', 'mail-stray')
								: CAPTURE_PARITY_GUIDE + '\n' + row
			expect(() => requireCaptureParity(changed, CAPTURE_PARITY_DESTINATIONS)).toThrow(
				mutation === 'duplicate' ? 'Duplicate capture guide cell' : 'Capture guide differs',
			)
		},
	)

	it('refuses an empty population, an undocumented destination, and malformed machine tuples', () => {
		expect(() => requireCaptureParity(CAPTURE_PARITY_GUIDE, [])).toThrow(
			'Prepare the current complete capture registry',
		)
		const extra = {
			...requireValue(CAPTURE_PARITY_DESTINATIONS[0]),
			state: 'mail-extra',
			file: 'tmp/captures/states/pages/mail-extra--light-390.png',
		}
		expect(() =>
			requireCaptureParity(CAPTURE_PARITY_GUIDE, [...CAPTURE_PARITY_DESTINATIONS, extra]),
		).toThrow(/^Capture guide differs: missing \[.*mail-extra.*\]; stray \[\]$/u)
		expect(() => readCaptureCells(CAPTURE_PARITY_GUIDE.replace('::mail-screen', ''))).toThrow(
			'Malformed capture registry tuple',
		)
		expect(() =>
			readCaptureCells(CAPTURE_PARITY_GUIDE.replace('| Registry |', '| Evidence |')),
		).toThrow('Missing Capture portfolio table columns')
		expect(() =>
			readCaptureCells(CAPTURE_PARITY_GUIDE.replace('states::pages:mail', 'states::::pages:mail')),
		).toThrow('Malformed capture registry tuple')
	})

	it('exits 0 when the guide agrees and 1 when it differs or the registry is absent', async () => {
		const registry = JSON.stringify({
			version: CAPTURE_VERSION,
			receipts: [],
			entries: CAPTURE_PARITY_DESTINATIONS,
			digest: '0'.repeat(64),
		})
		const changed = CAPTURE_PARITY_GUIDE.split('\n')
			.filter((line) => !line.startsWith('| Board |'))
			.join('\n')
		const path = 'tmp/captures/states/registry.json'
		await expect(
			runParity({ 'guides/veneer.md': CAPTURE_PARITY_GUIDE, [path]: registry }),
		).resolves.toMatchObject({ stdout: expect.stringContaining('parity ok: 7 entries') })
		await expect(
			runParity({ 'guides/veneer.md': changed, [path]: registry }),
		).rejects.toMatchObject({
			code: 1,
			stderr: expect.stringContaining('Capture guide differs'),
		})
		await expect(runParity({ 'guides/veneer.md': CAPTURE_PARITY_GUIDE })).rejects.toMatchObject({
			code: 1,
			stderr: expect.stringContaining('npm run registry'),
		})
	}, 30000)
})

describe('case token readers', () => {
	it('skips whitespace and comments to the next token', () => {
		expect(skipCaseTrivia('  // note\nit', 0)).toBe(10)
		expect(skipCaseTrivia('/* a */ x', 0)).toBe(8)
		expect(skipCaseTrivia('/* a', 0)).toBe(4)
		expect(skipCaseTrivia('it', 0)).toBe(0)
	})

	it('reads an unterminated remainder as one token that runs to the end', () => {
		expect(readCaseRemainder("'ab", 0)).toEqual({ start: 0, end: 3, text: "'ab" })
		expect(readCaseRemainder("x 'ab", 2)).toEqual({ start: 2, end: 5, text: "'ab" })
	})

	it('reads a quoted string with decoded escapes and elided template expressions', () => {
		expect(readCaseString("'ab'", 0, "'", 1, '')).toEqual({
			start: 0,
			end: 4,
			text: "'ab'",
			title: 'ab',
		})
		expect(readCaseString("'a\\nb'", 0, "'", 1, '').title).toBe('a\nb')
		expect(readCaseString('`a${1 + 1}b`', 0, '`', 1, '').title).toBe('a${...}b')
		expect(readCaseString("'ab", 0, "'", 1, '').title).toBeUndefined()
		expect(readCaseString("'ab\ncd'", 0, "'", 1, '').text).toBe("'ab")
	})

	it('yields tokens in order and closes a balanced group', () => {
		expect([...new CaseScanner("it('a')").tokens()].map((token) => token.text)).toEqual([
			'it',
			'(',
			"'a'",
			')',
		])
		expect(new CaseScanner('a)(b)', 0).closeGroup('(')).toBe(2)
		expect(new CaseScanner('a(b)c)', 0).closeGroup('(')).toBe(6)
		expect(new CaseScanner('a]', 0).closeGroup('(')).toBeUndefined()
		expect(new CaseScanner('a b', 0).closeGroup('(')).toBeUndefined()
	})

	it('reads the modifier chain after a registration head', () => {
		const skipped = readCaseModifiers('.skip(', readCaseToken('.skip(', 0), [])
		expect(skipped.modifiers).toEqual(['skip'])
		expect(skipped.next.text).toBe('(')
		const table = readCaseModifiers(".each([1])('x'", readCaseToken(".each([1])('x'", 0), [])
		expect(table.modifiers).toEqual(['each'])
		expect(table.next.text).toBe('(')
		expect(readCaseModifiers('.foo(', readCaseToken('.foo(', 0), []).modifiers).toEqual(['foo'])
		expect(readCaseModifiers('(', readCaseToken('(', 0), []).modifiers).toEqual([])
	})
})

describe('hostile record builder', () => {
	it('copies a record with one property that throws when read', () => {
		const base = { files: {}, other: 1 }
		const hostile = buildHostileRecord(base, 'files')
		expect(() => Reflect.get(hostile, 'files')).toThrow('hostile')
		expect(Reflect.get(hostile, 'other')).toBe(1)
		expect(Object.keys(hostile)).toEqual(['files', 'other'])
		expect(base.files).toEqual({})
	})
})

describe('inventory bindings', () => {
	const lines = ['.a {', '  color: red;', '}', '/* note */', '@import "x";']
	const rule: InventoryNode = { kind: 'rule', line: 1, selector: '.a', declarations: [] }
	const comment: InventoryNode = { kind: 'comment', line: 4, text: '/* note */' }
	const statement: InventoryNode = { kind: 'statement', line: 5, text: '@import "x";' }

	it('flattens nodes in source order with each node before its children', () => {
		const inner: InventoryNode = { kind: 'rule', line: 2, selector: '.b', declarations: [] }
		const nodes: readonly InventoryNode[] = [
			{ kind: 'group', line: 1, name: 'media', params: '(min-width: 1px)', nodes: [inner] },
			{ kind: 'keyframes', line: 5, name: 'spin', frames: [{ ...inner, line: 6 }] },
			comment,
		]
		expect(flattenInventoryNodes(nodes).map((node) => node.line)).toEqual([1, 2, 5, 6, 4])
		expect(flattenInventoryNodes([])).toEqual([])
	})

	it('accepts nodes that agree with the bundled lines', () => {
		expect(checkInventoryBindings(lines, [rule, comment, statement])).toEqual({
			mismatches: [],
			comments: 1,
			order: [],
			text: [],
		})
	})

	it('reports an opening, an order, and a verbatim text that disagree', () => {
		expect(checkInventoryBindings(lines, [{ ...rule, selector: '.b' }]).mismatches).toEqual([1])
		expect(checkInventoryBindings(lines, [comment, rule]).order).toEqual([1])
		expect(checkInventoryBindings(lines, [{ ...comment, text: '/* other */' }]).text).toEqual([4])
		expect(checkInventoryBindings(lines, [{ ...statement, text: '@import "y";' }]).text).toEqual([
			5,
		])
	})
})

describe('ownership readers', () => {
	const owners = [
		{ section: 'spacing', title: 'Margin' },
		{ section: 'spacing' },
		{ section: 'sizing', title: 'Width' },
	] as const

	it('lists the titles a section owns and skips rows that carry none', () => {
		expect(collectOwnerTitles(owners, 'spacing')).toEqual(['Margin'])
		expect(collectOwnerTitles(owners, 'sizing')).toEqual(['Width'])
		expect(collectOwnerTitles(owners, 'absent')).toEqual([])
	})

	it('reads the class names of one titled matrix or none', () => {
		const families = new Map([[owners[0], ['m-1', 'm-2']]])
		expect(readMatrixClasses(families, 'spacing', 'Margin')).toEqual(['m-1', 'm-2'])
		expect(readMatrixClasses(families, 'spacing', 'Padding')).toEqual([])
		expect(readMatrixClasses(families, 'sizing', 'Margin')).toEqual([])
	})

	it('builds a spacing id from a title', () => {
		expect(buildSpacingSlug('Margin & padding')).toBe('spacing-margin-padding')
		expect(buildSpacingSlug('Gap 2xl')).toBe('spacing-gap-2xl')
	})
})

describe('fixture holder', () => {
	it('holds one value, replaces it, and forgets it', () => {
		const holder = new FixtureHolder<number>()
		expect(holder.value).toBeUndefined()
		holder.hold(1)
		expect(holder.value).toBe(1)
		holder.hold(2)
		expect(holder.value).toBe(2)
		holder.clear()
		expect(holder.value).toBeUndefined()
	})
})

describe('capture product checks', () => {
	it('requires the selected page screen observation with its title and producing variant', () => {
		const entry = {
			portfolio: 'states',
			scope: 'pages',
			part: 'sign-in',
			state: 'sign-in-screen',
			variant: 'light-390',
			project: 'journey:light-390',
			file: 'tmp/captures/states/pages/sign-in-screen--light-390.png',
			case: 'Sign in shows its screen',
			sources: { own: [], shared: [], tests: [] },
		}
		const artifact: CaptureArtifactResult = {
			record: 'tmp/captures/states/runs/fixture/narrow/light-390.json',
			file: 'tmp/journey/fixture/narrow/light-390.txt',
			text: 'observe Sign in page accessibility and focus order: heading, form\n',
			run: {
				version: CAPTURE_VERSION,
				variant: 'light-390',
				time: '2026-10-28T00:00:00.000Z',
				complete: false,
				reference: false,
				declarations: [],
				registry: [entry],
				passed: [entry.case],
				observed: [entry.state],
				entries: [{ ...entry, duration: 1 }],
			},
		}
		const frame: CaptureCheckFrame = { entry, artifact, picture: undefined }
		expect(readPageCapture(frame)).toEqual([])
		expect(readPageCapture({ ...frame, artifact: { ...artifact, text: '' } })).toEqual([
			'Missing selected page artifact: Sign in@light-390',
		])
		expect(
			readPageCapture({
				...frame,
				artifact: { ...artifact, text: 'observe Mail page accessibility and focus order:' },
			}),
		).toEqual(['Missing selected page artifact: Sign in@light-390'])
		expect(
			readPageCapture({
				...frame,
				entry: { ...entry, state: 'sign-in-invalid' },
				artifact: { ...artifact, text: '' },
			}),
		).toEqual([])
		for (const scope of ['examples', 'reference', 'shell']) {
			expect(
				readPageCapture({
					...frame,
					entry: { ...entry, scope },
					artifact: { ...artifact, text: '' },
				}),
			).toEqual([])
		}
		expect(readPageCapture({ ...frame, artifact: undefined })).toEqual([])
	})

	it('compares Article RGB samples and reports absent, malformed, and out-of-bounds readings', () => {
		const entry = {
			portfolio: 'states',
			scope: 'pages',
			part: 'article',
			state: 'article-copied',
			variant: 'dark-390',
			project: 'journey:dark-390',
			file: 'tmp/captures/states/pages/article-copied--dark-390.png',
			case: 'Article copies a code block',
			sources: { own: [], shared: [], tests: [] },
		}
		const clicked = { x: 0, y: 0, width: 12, height: 8 }
		const untouched = { ...clicked, x: 12 }
		const artifact: CaptureArtifactResult = {
			record: 'tmp/captures/states/runs/fixture/rest/dark-390.json',
			file: 'tmp/journey/fixture/rest/dark-390.txt',
			text: `measure Article copy buttons: ${JSON.stringify({ clicked, untouched })}\n`,
			run: {
				version: CAPTURE_VERSION,
				variant: 'dark-390',
				time: '2026-10-28T00:00:00.000Z',
				complete: false,
				reference: false,
				declarations: [],
				registry: [entry],
				passed: [entry.case],
				observed: [entry.state],
				entries: [{ ...entry, duration: 1 }],
			},
		}
		const picture = { width: 24, height: 12, pixels: new Uint8Array(24 * 12 * 3).fill(40) }
		const frame: CaptureCheckFrame = { entry, picture, artifact }
		expect(readArticleCapture(frame)).toEqual([])
		const changed = picture.pixels.slice()
		changed.fill(80, (4 * 24 + 6) * 3, (4 * 24 + 6) * 3 + 3)
		expect(readArticleCapture({ ...frame, picture: { ...picture, pixels: changed } })).toEqual([
			'Article resting fills differ: dark-390: 80,80,80 / 40,40,40',
		])
		expect(readArticleCapture({ ...frame, artifact: { ...artifact, text: '' } })).toEqual([
			'Missing Article resting-fill reading: dark-390',
		])
		for (const text of [
			'{',
			'{}',
			'{"clicked":null}',
			JSON.stringify({ clicked, untouched: { ...untouched, height: 0 } }),
		]) {
			expect(
				readArticleCapture({
					...frame,
					artifact: { ...artifact, text: `measure Article copy buttons: ${text}` },
				}),
			).toEqual(['Invalid Article resting-fill reading: dark-390'])
		}
		for (const box of [
			{ ...clicked, x: -7 },
			{ ...clicked, x: 18 },
			{ ...clicked, y: -5 },
			{ ...clicked, y: 8 },
		]) {
			expect(
				readArticleCapture({
					...frame,
					artifact: {
						...artifact,
						text: `measure Article copy buttons: ${JSON.stringify({ clicked: box, untouched })}`,
					},
				}),
			).toEqual(['Article resting fills differ: dark-390:  / 40,40,40'])
		}
		expect(readArticleCapture({ ...frame, artifact: undefined })).toEqual([])
		expect(readArticleCapture({ ...frame, picture: undefined })).toEqual([])
		expect(
			readArticleCapture({
				...frame,
				entry: { ...entry, state: 'article-screen' },
				artifact: { ...artifact, text: '' },
			}),
		).toEqual([])
		expect(CAPTURE_CHECKS).toEqual([readPageCapture, readArticleCapture])
		expect(CAPTURE_CHECKS.flatMap((check) => check(frame))).toEqual([])
		expect(
			CAPTURE_CHECKS.flatMap((check) =>
				check({ ...frame, picture: { ...picture, pixels: changed } }),
			),
		).toEqual(['Article resting fills differ: dark-390: 80,80,80 / 40,40,40'])
	})
})

describe('skill card cells', () => {
	const markdown = `## VeneerLamp

| Field | Value |
| --- | --- |
| Host | \`data-vn-lamp\` |
| Create | \`createVeneerLamp(host, options)\`; no plugin |

\`\`\`html
<div data-vn-lamp></div>
\`\`\`

| Option | Attribute | Default |
| --- | --- | --- |
| \`low\`, \`high\` | \`data-vn-low\`, \`data-vn-high\` | \`1\`, \`9\` |
| \`source\` | none | required |

| Member | Returns |
| --- | --- |
| \`level\` | \`number\` |
| \`dim(step)\` | \`{ from, to } \\| undefined\` |
| \`command="--dim"\` | none |

| Event | Cancelable | Detail |
| --- | --- | --- |
| \`dim.vn.lamp\`, \`glow.vn.lamp\` | Yes | \`{ from, to }\` |
`
	const card = requireValue(readSkillCards('lamps.md', markdown)[0])

	it('collects every cell of a column with its label and its row, as many as the tables hold', () => {
		expect(
			SKILL_COLUMNS.map((column) => [column, collectSkillCells([card], column).length]),
		).toEqual([
			['Option', 2],
			['Attribute', 2],
			['Default', 2],
			['Member', 3],
			['Returns', 3],
			['Event', 1],
			['Cancelable', 1],
			['Detail', 1],
			['Code', 0],
			['Create', 1],
		])
		expect(collectSkillCells([card], 'Default')[1]).toMatchObject({
			label: 'VeneerLamp Default 2',
			text: 'required',
			row: { Option: '`source`' },
		})
		const outside = '| Code |\n| --- |\n| `LAMP_OPTIONS` |\n'
		expect(countSkillCells({ 'lamps.md': markdown, 'scope.md': outside }, 'Code')).toBe(1)
		expect(countSkillCells({ 'lamps.md': markdown }, 'Create')).toBe(1)
	})

	it('reads each form of a Default cell and refuses prose', () => {
		expect(readSkillDefaults('none', ['on', 'source'])).toEqual([
			{ form: 'none' },
			{ form: 'none' },
		])
		expect(readSkillDefaults('required', ['source'])).toEqual([{ form: 'required' }])
		expect(readSkillDefaults('`4`', ['low', 'high'])).toEqual([
			{ form: 'value', value: 4 },
			{ form: 'value', value: 4 },
		])
		expect(
			readSkillDefaults("`10`, `false`, `Infinity`, `'Choose one: now'`", ['a', 'b', 'c', 'd']),
		).toEqual([
			{ form: 'value', value: 10 },
			{ form: 'value', value: false },
			{ form: 'value', value: Number.POSITIVE_INFINITY },
			{ form: 'value', value: 'Choose one: now' },
		])
		expect(
			readSkillDefaults("`{ limit: 5, values: ['a'] }`, `describeLampLevel`", ['a', 'b']),
		).toEqual([
			{ form: 'value', value: { limit: 5, values: ['a'] } },
			{ form: 'function', name: 'describeLampLevel' },
		])
		expect(() => readSkillDefaults('the present month', ['month'])).toThrow('No default stands in')
		expect(() => readSkillDefaults('`Lamp 5`', ['label'])).toThrow('No default stands in')
	})

	it('refuses a Default cell with more or fewer values than its row has options', () => {
		expect(() => readSkillDefaults('`50`, `60`', ['size'])).toThrow('No default stands in')
		expect(() => readSkillDefaults('`50`, `60`', ['low', 'middle', 'high'])).toThrow(
			'No default stands in',
		)
	})

	const surface = {
		VENEER_CONFIRM_DEFAULTS: { duration: 5000 },
		VENEER_CONFIRM_LABEL: 'Confirm',
		describeLampLevel: String,
	}

	it('resolves a default from an exported function, then the constant of an exception, then the registry, then none', () => {
		expect(
			resolveSkillDefault(
				'VeneerConfirm',
				'duration',
				['VENEER_CONFIRM_DEFAULTS.duration'],
				surface,
			),
		).toEqual({ form: 'value', value: 5000 })
		expect(resolveSkillDefault('VeneerConfirm', 'when', ['describeLampLevel'], surface)).toEqual({
			form: 'function',
			name: 'describeLampLevel',
		})
		expect(resolveSkillDefault('VeneerConfirm', 'describe', [], surface)).toEqual({
			form: 'value',
			value: 'Confirm',
		})
		expect(resolveSkillDefault('VeneerConfirm', 'on', [], surface)).toEqual({ form: 'none' })
		expect(resolveSkillDefault('VeneerLamp', 'duration', [], surface)).toEqual({ form: 'none' })
	})

	it('reports a default from a literal, another leaf, another registry, or an unexported function', () => {
		expect(
			scanOptionDefaults(
				'VeneerConfirm',
				{
					duration: ['VENEER_CONFIRM_DEFAULTS.duration', '5000'],
					guarded: ['VENEER_CONFIRM_DEFAULTS.kept'],
					kept: ['VENEER_LAMP_DEFAULTS.kept'],
					when: ['describeLampLevel', 'describeLampWarmth'],
					describe: ['VENEER_CONFIRM_LABEL'],
				},
				surface,
			),
		).toEqual([
			'VeneerConfirm duration: 5000',
			'VeneerConfirm guarded: VENEER_CONFIRM_DEFAULTS.kept',
			'VeneerConfirm kept: VENEER_LAMP_DEFAULTS.kept',
			'VeneerConfirm when: describeLampWarmth',
		])
	})

	it('reads each form of an Attribute cell and refuses another', () => {
		expect(readSkillAttributes('`data-vn-low`, `data-vn-high`', ['low', 'high'])).toEqual([
			{ option: 'low', names: ['data-vn-low'], form: 'value' },
			{ option: 'high', names: ['data-vn-high'], form: 'value' },
		])
		expect(readSkillAttributes('`data-vn-x`, `data-vn-y`', ['point'])).toEqual([
			{ option: 'point', names: ['data-vn-x', 'data-vn-y'], form: 'value' },
		])
		expect(readSkillAttributes('`data-vn-on`, by presence', ['on'])[0]?.form).toBe('presence')
		expect(readSkillAttributes('`data-vn-days`, separated by spaces', ['days'])[0]?.form).toBe(
			'list',
		)
		expect(readSkillAttributes('none', ['on'])).toEqual([
			{ option: 'on', names: [], form: 'value' },
		])
		expect(() => readSkillAttributes('the class of the host', ['on'])).toThrow(
			'No attribute stands in',
		)
		expect(() => readSkillAttributes('`data-vn-low`', ['low', 'high'])).toThrow(
			'No attribute stands in',
		)
	})

	it('expands the families of an event row, and reads the answer from the first word', () => {
		const table = `| Event | Families | Cancelable |
| --- | --- | --- |
| \`show.bs.FAMILY\` | Modal, Toast | Yes, before it opens |
| \`shown.bs.FAMILY\` | The same | No |
`
		expect(readSkillEvents(table)).toEqual([
			{ events: ['show.bs.modal', 'show.bs.toast'], text: 'Yes, before it opens' },
			{ events: ['shown.bs.modal', 'shown.bs.toast'], text: 'No' },
		])
		expect(['Yes, before it opens', 'No'].map(readSkillVeto)).toEqual([true, false])
		expect(() => readSkillVeto('On Modal only')).toThrow('No answer opens')
	})

	it('collects the registries of an entry, and the commands of an engine with its plugin', () => {
		expect(
			collectEventRegistries({ VENEER_LAMP_EVENTS: { dim: 'dim.vn.lamp' }, VENEER_LAMP_ICONS: {} }),
		).toEqual({ VENEER_LAMP_EVENTS: { dim: 'dim.vn.lamp' } })
		const engine =
			"/* answers '--glow' */\nif (command === '--dim') host.style.setProperty('--vn-lamp', '1')\n"
		const plugins = `export function createVeneerLampPlugin() {
	return 'button[command="--lamp"]'
}
export function createVeneerFanPlugin() {
	return 'button[command="--spin"]'
}
`
		expect(collectEngineCommands(engine, plugins, 'VeneerLamp')).toEqual(['--dim', '--lamp'])
		expect(readSkillCommands('`command="--dim"`, `--lamp`')).toEqual(['--dim', '--lamp'])
	})

	it('reads a command whole, and refuses a cell that holds another word', () => {
		expect(readSkillCommands('`--dim-slow`, `command="--Lamp"`')).toEqual(['--dim-slow', '--Lamp'])
		expect(
			collectEngineCommands("if (command === '--dim-slow') write('--vn-lamp')\n", '', 'VeneerLamp'),
		).toEqual(['--dim-slow'])
		for (const text of ['`--dim`, `-lamp`', '`command="dim"`', '--dim', '`--dim` at night'])
			expect(() => readSkillCommands(text)).toThrow('No command stands in')
	})

	it('pairs the tokens of a row with its values in order, and reads the value a sheet gives each', () => {
		const table = `| Token | Effect |
| --- | --- |
| \`--vn-lamp-bg\`, \`--vn-lamp-ink\` | The glass and the words; \`--bs-body-bg\` and \`2em\` without them |
| \`--vn-lamp-gap\` | The room; \`1rem\` without it |
| \`--vn-lamp-hue\` | The hue |
`
		expect(readSkillTokens(table)).toEqual([
			{ token: '--vn-lamp-bg', value: 'var(--bs-body-bg)' },
			{ token: '--vn-lamp-ink', value: '2em' },
			{ token: '--vn-lamp-gap', value: '1rem' },
		])
		const css =
			'.a{--vn-lamp-gap:9rem;gap:var(--vn-lamp-gap, calc(1rem * (2 + var(--b, 3))));--x--vn-lamp-ink:1em}.b{--vn-lamp-ink:2em}.c{--vn-lamp-ink:3em;}'
		expect(readTokenDefaults(css, '--vn-lamp-gap')).toEqual(['calc(1rem * (2 + var(--b, 3)))'])
		expect(readTokenDefaults(css, '--vn-lamp-ink')).toEqual(['2em', '3em'])
		expect(readTokenDefaults(css, '--vn-lamp')).toEqual([])
	})

	it('refuses a token row that states more or fewer values than it has tokens', () => {
		for (const effect of ['The room; `2ch` or `3ch` without it', 'The room; the text without it'])
			expect(() =>
				readSkillTokens(`| Token | Effect |\n| --- | --- |\n| \`--vn-lamp-gap\` | ${effect} |\n`),
			).toThrow('No value for each token stands in')
	})

	it('states each cell of a card in TypeScript, and refuses a cell that no type reads', () => {
		expect(
			buildSkillNames(card, 'interface VeneerLampOptions {').map(({ label }) => label),
		).toEqual(['VeneerLamp Option', 'VeneerLamp Event', 'VeneerLamp Member'])
		expect(buildSkillNames({ ...card, options: [], events: [], members: [] }, '')).toEqual([])
		expect(buildSkillAssertions(card).map(({ label }) => label)).toEqual([
			'VeneerLamp Default 1 low',
			'VeneerLamp Default 1 high',
			'VeneerLamp Default 2 source',
			'VeneerLamp Returns 1 level',
			'VeneerLamp Returns 2 dim(step)',
			'VeneerLamp Returns 3',
			'VeneerLamp Detail 1 dim.vn.lamp',
			'VeneerLamp Detail 1 glow.vn.lamp',
			'VeneerLamp Create 1 createVeneerLamp',
			'VeneerLamp Create 1 createVeneerLamp 1 host',
			'VeneerLamp Create 1 createVeneerLamp 2 options',
			'VeneerLamp Create 1 createVeneerLampPlugin',
			'VeneerLamp Member 2 dim(step)',
		])
		expect(
			buildSkillAssertions({
				...card,
				rows: [{ Member: '`glow({ from, to }, step)`', Returns: '`void`' }],
			})
				.map(({ label }) => label)
				.slice(1),
		).toEqual([
			'VeneerLamp Member 1 glow({ from, to }, step)',
			'VeneerLamp Member 1 glow({ from, to }, step) 1',
		])
		expect(buildSkillReturn('`readonly { a, b }[]`', 'T')).toBe(
			'[T] extends [ReadonlyArray<infer U>] ? Same<Keys<U>, "a" | "b"> : false',
		)
		expect(buildSkillReturn('`VeneerLampPhase`', 'T')).toBe('Same<T, Browser.VeneerLampPhase>')
		expect(buildSkillReturn('elements', 'T')).toBe(
			'Same<[T] extends [Element] ? true : false, true>',
		)
		expect(buildSkillDetail('none', 'T')).toBe('Same<T, null>')
		expect(buildSkillDetail('`{}`', 'T')).toBe('Same<T, Record<string, never>>')
		for (const text of ['object', '`{}`', '`{ a, b }[]`', '`readonly { a }`'])
			expect(() => buildSkillReturn(text, 'T')).toThrow('No type stands in')
		expect(() => buildSkillDetail('The value of `state`', 'T')).toThrow('No detail stands in')
	})

	it('splits the arguments of a call outside an object literal and a nested call', () => {
		expect(
			['clear()', 'move(node, placement)', 'open({ page, label }, step)', 'on(read(a, b), c)'].map(
				readSkillArguments,
			),
		).toEqual([[], ['node', 'placement'], ['{ page, label }', 'step'], ['read(a, b)', 'c']])
	})

	it('reports each argument in the place of another parameter, and one with no parameter', () => {
		const rows = [
			{ Member: '`dim(step)`, `glow(to, from)`' },
			{ Member: '`off(now)`' },
			{ Member: '`open({ page })`' },
		]
		expect(
			scanSkillArguments([{ ...card, rows }], {
				'VeneerLampInterface.dim': ['step'],
				'VeneerLampInterface.glow': ['from', 'to'],
				'VeneerLampInterface.off': [],
				'VeneerLampInterface.open': ['target'],
			}),
		).toEqual([
			'VeneerLamp Member 1 glow(to, from): to',
			'VeneerLamp Member 1 glow(to, from): from',
			'VeneerLamp Member 2 off(now): now',
		])
	})

	it('reads the calls of a Create cell, and refuses another word, call, or argument', () => {
		expect(
			readSkillCalls('`createVeneerLamp(host, options)`; `createVeneerLampPlugin()`', 'VeneerLamp'),
		).toEqual([
			{ name: 'createVeneerLamp', input: ['host', 'options'] },
			{ name: 'createVeneerLampPlugin', input: [] },
		])
		expect(
			readSkillCalls(
				'`new VeneerLamp(readLamp(host), options)`; no factory, no plugin',
				'VeneerLamp',
			),
		).toEqual([{ name: 'VeneerLamp', input: ['readLamp(host)', 'options'] }])
		for (const text of [
			'`createVeneerLamp(host)`',
			'`createVeneerLamp(host)`; no factory, no plugin',
			'`createVeneerLamp(host)`; `createVeneerLampPlugin()`; no plugin',
			'`createVeneerLamp(host)`; no plugin beside `createBootstrapPlugins()`',
			'`createVeneerLamp(host)` for one host; no plugin',
			'`createVeneerFan(host)`; no factory, no plugin',
		])
			expect(() => readSkillCalls(text, 'VeneerLamp')).toThrow('No calls of VeneerLamp stand in')
		expect(buildSkillArgument('options', 'T', 'VeneerLamp')).toBe(
			'Same<T, Browser.VeneerLampOptions>',
		)
		expect(() => buildSkillArgument('mood', 'T', 'VeneerLamp')).toThrow('No argument stands in')
	})
})

describe('selection layer reader', () => {
	const classes = {
		bootstrap: new Set(['btn', 'btn-primary', 'modal', 'row-cols-3']),
		veneer: new Set(['prose', 'svh-75']),
	}

	it('takes the layer from the owner of the opened heading, and from the taken names where a section lays out several', () => {
		expect(
			[
				['`prose`', '`engines-forms.md` § VeneerEditor'],
				['`prose`', '`classes.md` § Elements'],
				['`aria-busy`', '`classes.md` § Composables'],
				['`createVeneer(document)`', 'Lists § Table'],
				['`modal`', 'Lists § Table'],
				['`modal`', '`scope.md` § Bootstrap families'],
				['`modal`', '`scope.md` § Boot a scope'],
				['`btn`', '`paint.md` § Ink a mark'],
				['`details`', '`patterns.md` § Save a form'],
				['`btn btn-primary`', '`patterns.md` § Save a form'],
				['`btn svh-N`', '`layout.md` § Hold a window'],
				['`btn`, `data-bs-theme`', '`patterns.md` § Save a form'],
				['`btn`, `command="--copy"`', '`patterns.md` § Save a form'],
				['`btn`, `data-vn-form`', '`patterns.md` § Save a form'],
				['`btn`', 'Inputs § Text, § Number'],
				['`btn`', 'Lists § Table; `engines-content.md` § VeneerTable'],
				['`details`, `prose`', '`classes.md` § Elements, § Components'],
				['`btn`', ''],
			].map(([Take = '', Open = '']) => inferSelectionLayer({ Take, Open }, classes)),
		).toStrictEqual([
			'engine',
			'element',
			'bootstrap',
			'engine',
			'bootstrap',
			'bootstrap',
			'engine',
			'class',
			'element',
			'bootstrap',
			'class',
			'bootstrap',
			'engine',
			'engine',
			'bootstrap',
			'engine',
			'class',
			undefined,
		])
	})

	it('reports a false layer, an absent one, and an exception that no row or no judgment needs', () => {
		const row = { Task: 'Ask', Take: '`modal`', Layer: 'bootstrap', Open: 'Overlays § Modal' }
		expect(scanSelectionLayers([row], classes, [])).toStrictEqual([])
		expect(
			scanSelectionLayers(
				[
					{ ...row, Layer: 'class' },
					{ Task: 'Tell', Take: '`output`', Open: 'Signals § Toast' },
				],
				classes,
				[],
			),
		).toStrictEqual([
			'Ask: reads class, and opens bootstrap',
			'Tell: reads no layer, and opens bootstrap',
		])
		const exception = { task: 'Ask', layer: 'element', reason: 'The dialog is native.' } as const
		expect(scanSelectionLayers([{ ...row, Layer: 'element' }], classes, [exception])).toStrictEqual(
			[],
		)
		expect(scanSelectionLayers([row], classes, [exception])).toStrictEqual([
			'Ask: reads bootstrap, and opens element',
		])
		expect(
			scanSelectionLayers([row], classes, [
				{ ...exception, layer: 'bootstrap' },
				{ ...exception, task: 'Fold' },
			]),
		).toStrictEqual(['Ask: the exception serves no row', 'Fold: the exception serves no row'])
		expect(SELECTION_EXCEPTIONS.filter(({ reason }) => reason === '')).toStrictEqual([])
	})
})

describe('matrix default reader', () => {
	it('reads scalar defaults from a Defaults table and refuses an invalid scalar', () => {
		const markdown = [
			'## Defaults',
			'',
			'| column   | default |',
			'| -------- | ------- |',
			'| `place`  | form    |',
			'| fetched  | false   |',
			'| count    | 3       |',
			'',
			'## Axes',
			'',
			'| column | part | from |',
			'| ------ | ---- | ---- |',
			'| place  | condition | page |',
		].join('\n')
		const defaults = readMatrixDefaults(markdown)
		expect(Object.isFrozen(defaults)).toBe(true)
		expect(defaults).toEqual({ place: 'form', fetched: false, count: 3 })
		expect(readMatrixDefaults('## Other\n\n| a | b |\n| - | - |\n| 1 | 2 |\n')).toEqual({})
		expect(() =>
			readMatrixDefaults('| column | default |\n| --- | --- |\n| place | not valid |\n'),
		).toThrow('Invalid matrix default')
	})
})

describe('skill statement reader', () => {
	it('renders the source of a case without its comments and its title, and leaves a suite blank', () => {
		expect(renderCaseSource("open() // the list\n\tclose('a  b') /* end */")).toBe(
			"open() close('a b')",
		)
		const source =
			"describe('suite', () => {\n\tit.skip('opens', () => {\n\t\topen() // now\n\t})\n})"
		const { titles } = readCaseRegistrations(source)
		expect(titles.map(({ title, head, body }) => ({ title, head, body }))).toStrictEqual([
			{ title: 'suite', head: 'describe', body: '' },
			{ title: 'opens', head: 'it', body: 'it.skip(, () => { open() })' },
		])
		const [changed] = readCaseRegistrations(source.replace('open()', 'close()')).titles.slice(1)
		expect(changed?.body).toBe('it.skip(, () => { close() })')
	})

	it('masks code spans and quotations at their own length, and drops the marks a cell cannot hold', () => {
		expect(maskSkillSpans('Set `a; b` to "c. D" now')).toBe('Set ______ to ______ now')
		expect(normalizeClaimText('Write  `data-vn-filter="none"`,\n *then* wait')).toBe(
			'Write data-vn-filter=none, then wait',
		)
		expect(renderClaimLead('`one` two three four five six seven eight nine')).toBe(
			'one two three four five six seven eight',
		)
	})

	it('splits a text at a sentence end, a semicolon, and a colon, and never inside a code span or a quotation', () => {
		expect(
			splitSkillStatements(
				'Before a pick writes; prevented, the text stays. On a button: `a: b; c` clears "x; y" it.',
			),
		).toStrictEqual([
			{ subject: '', text: 'Before a pick writes' },
			{ subject: '', text: 'prevented, the text stays' },
			{ subject: '', text: 'On a button' },
			{ subject: 'On a button', text: '`a: b; c` clears "x; y" it' },
		])
		expect(splitSkillStatements('Version 1.2 holds')).toHaveLength(1)
		expect(splitSkillStatements('—')).toStrictEqual([])
	})

	it('reads the blocks of a section, and the line that leads a list or a table in', () => {
		const blocks = readSkillBlocks(
			'## Berths\n\nUse one of these:\n\n- Close\n  the berth.\n  - Then wait.\n\n```ts\nopen()\n```\n\n| a | b |\n| - | - |\n| 1 | 2 |\n',
		)
		expect(blocks.map(({ form, indent }) => [form, indent])).toStrictEqual([
			['paragraph', 0],
			['entry', 0],
			['entry', 2],
			['fence', 0],
			['table', 0],
		])
		expect(blocks[1]?.text).toBe('Close the berth.')
		expect(blocks.map((_, index) => findSkillLeader(blocks, index)?.text)).toStrictEqual([
			undefined,
			'Use one of these:',
			undefined,
			undefined,
			undefined,
		])
	})

	it('reads each cell under its row and its column, and a field as the column of its value', () => {
		expect(
			readSkillCells('| Part | On | Code |\n| - | - | - |\n| list | The input | A |\n', ['Code']),
		).toStrictEqual([{ subject: 'list > On', column: 'On', text: 'The input' }])
		expect(
			readSkillCells('| Field | Value |\n| - | - |\n| Create | make() |\n| Host | A div |\n', [
				'Create',
			]),
		).toStrictEqual([{ subject: 'Host', column: 'Host', text: 'A div' }])
	})

	it('reads every statement of a file but its frontmatter, headings, fences, lead-in lines, and held columns', () => {
		const card = [
			'---',
			'name: berths',
			'---',
			'',
			'# Berths',
			'',
			'## VeneerBerth',
			'',
			'```html',
			'<p>One.</p>',
			'```',
			'',
			'Between two fences.',
			'',
			'```html',
			'<p>Two.</p>',
			'```',
			'',
			'| Code | Thrown when |',
			'| --- | --- |',
			'| `BERTH_FULL` | No berth is free |',
			'',
			'On a full quay, do both:',
			'',
			'- Wait.',
			'- Ask again; then leave.',
		].join('\n')
		const place = { path: 'references/engines-berths.md', heading: 'VeneerBerth', column: '' }
		expect(readSkillStatements(place.path, card)).toStrictEqual([
			{ ...place, subject: '', text: 'Between two fences' },
			{
				...place,
				subject: '`BERTH_FULL` > Thrown when',
				column: 'Thrown when',
				text: 'No berth is free',
			},
			{ ...place, subject: 'On a full quay, do both', text: 'Wait' },
			{ ...place, subject: 'On a full quay, do both', text: 'Ask again' },
			{ ...place, subject: 'On a full quay, do both', text: 'then leave' },
		])
	})

	it('holds the columns of an engine card alone, and the legend of a decision matrix alone', () => {
		const table = '| Event | Code |\n| --- | --- |\n| Click | Runs |\n'
		expect(readSkillStatements('references/scope.md', `## Quay\n\n${table}`)).toHaveLength(1)
		expect(readSkillStatements('references/scope.md', `## VeneerQuay\n\n${table}`)).toHaveLength(0)
		const legend =
			'## Reading\n\n- Rows match.\n\n## Rows\n\n| id | why |\n| - | - |\n| ways-1 | One |\n'
		expect(readSkillStatements('references/ways.md', legend)).toStrictEqual([])
		expect(readSkillStatements('references/paint.md', legend)).toHaveLength(2)
	})

	it.each([
		['After a reset, expect a closed list', ['expect']],
		['The engine then clears the field', ['the engine']],
		['Add it to the scope', []],
		['Leave it to the engine', []],
		['Write `until` and "while" as words', []],
		['Add a row to show the count', ['to and a verb']],
		['Wait until the answer, so that the row stays', ['until', 'so that']],
		['Leave a berth to the crane, which starts after `load`', ['which']],
		['Write the name, and the list closes', ['a result']],
		['Write the name, and the words beside it', []],
		['an `input` or a `textarea` gives its value', ['a verb and its object']],
		['Name the berth that keeps its place', []],
		['Pass its name to the crane', []],
	])('collects the marks of a behavior in "%s"', (text, marks) => {
		expect(collectClaimMarks(text)).toStrictEqual(marks)
	})

	it.each([
		'call it after the crane stops',
		'Then leave the berth',
		'Never name the crane',
		'After a storm, read the log',
		'On a quay, a pier, or a mole, write the name',
		'Under `ranged`, where `partial` reads `true`, empty the hold',
		'End the shift',
		'`berths.md` § Write a log, § Berths',
	])('admits the order or the route "%s" as a direction in any section', (text) => {
		const place = { path: 'references/engines-berths.md', subject: '`close()` > Effect' }
		expect(
			['VeneerBerth', 'Berths'].map((heading) =>
				matchesClaimDirection({ ...place, heading, column: 'Effect', text }, [
					'Write a log',
					'Berths',
				]),
			),
		).toStrictEqual([true, true])
	})

	it.each([
		'Empties the berth',
		'The crane stops, leave the berth',
		'After a storm, the crane stops',
		'After a storm, the crane stops, and it stays',
		'On a storm, the crane stops, or leaves, write the name',
		'Set by the engine',
		'Focus returns to the crane',
		'Enter writes the log',
		'End goes to the last berth',
		'Copy of the log',
		'`berths.md` § Write a log empties the berth',
		'§ Write a storm',
	])('refuses the behavior "%s" as a direction in any section', (text) => {
		const place = { path: 'references/engines-berths.md', subject: '`close()` > Effect' }
		expect(
			['VeneerBerth', 'Berths'].map((heading) =>
				matchesClaimDirection({ ...place, heading, column: 'Effect', text }, ['Write a log']),
			),
		).toStrictEqual([false, false])
	})

	it('takes a text as a route only where each part is one whole heading', () => {
		expect(
			[
				'`berths.md` § Write a log',
				'`berths.md` § Write a log, § Berths',
				'§ Berths',
				'§ Berths are full',
				'§ Berths, and the crane',
				'Berths',
			].map((text) => matchesClaimRoute(text, ['Write a log', 'Berths'])),
		).toStrictEqual([true, true, true, false, false, false])
	})

	it('admits a noun in a column of advice, but not the reason after its colon, and `You` alone as the writer', () => {
		const table = [
			'| Field | Value |',
			'| --- | --- |',
			'| Refuse | A crane: it empties the berth; a pier: take `mole` |',
			'',
			'| Part | Written by | Effect |',
			'| --- | --- | --- |',
			'| log | You | A berth |',
			'| name | Engine | A pier |',
		].join('\n')
		expect(
			readSkillStatements('references/engines-berths.md', `## VeneerBerth\n\n${table}`).map(
				(statement) => [statement.column, statement.text, matchesClaimDirection(statement, [])],
			),
		).toStrictEqual([
			['Refuse', 'A crane', true],
			['Refuse', 'it empties the berth', false],
			['Refuse', 'a pier', true],
			['Refuse', 'take `mole`', true],
			['Written by', 'You', true],
			['Effect', 'A berth', false],
			['Written by', 'Engine', false],
			['Effect', 'A pier', false],
		])
	})

	it('reads the hooks of each `on` object with the engine whose call holds it, and no key of an object inside', () => {
		expect(readCaseKeys("open: { shut: 1 }, close() {}, ...rest, 'move': go, end")).toStrictEqual([
			'open',
			'close',
			'move',
			'end',
		])
		expect(
			readCaseHooks(
				[
					'const hooks = { on: { free: log } }',
					'createVeneerBerth(host, { on: { change: (event) => log({ select: event }) } })',
					'new BootstrapModal(host, { on: { show: log } })',
					'createBootstrapPlugins({ modal: { on: { hide: log } } })',
					"button.addEventListener('close', log)",
				].join('\n'),
			),
		).toStrictEqual(['free', 'change.vn.berth', 'show.bs.modal', 'hide'])
	})

	it('reads the keys, the codes, the calls, and the events that a statement names', () => {
		expect(
			readClaimGrounds(
				'Enter the name. Left or Tab moves, `clear()` throws `BERTH_FULL`, and `change.vn.berth` fires',
			).map(({ name }) => name),
		).toStrictEqual(['Tab', 'ArrowLeft', 'clear()', 'BERTH_FULL', 'change.vn.berth'])
		const [event] = readClaimGrounds('`change.vn.berth` fires')
		const change = requireValue(event)
		expect(
			[
				"'change.vn.berth'",
				'VENEER_BERTH_EVENTS.change',
				'createVeneerBerth(host, { on: { select, change: log } })',
				'on: { change: log }',
				'VENEER_QUAY_EVENTS.change',
				"on: { select: log } }); expect(events).toEqual(['input', 'change'])",
				'on: { select: (event) => log({ change: event }) }',
				'createVeneerQuay(host, { on: { change: log } })',
				"'change.vn.berths'",
			].map(
				(body) =>
					change.source.test(body) || readCaseHooks(body).some((hook) => change.hook?.test(hook)),
			),
		).toStrictEqual([true, true, true, true, false, false, false, false, false])
	})

	it.each([
		['Control', "press('{Control>}k{/Control}')", 'const control = form.control'],
		['Control', "press('ControlOrMeta+k')", "part.className = 'form-control'"],
		['Control', '{ ctrlKey: true }', '{ ctrlKey: false }'],
		['Shift', "press('{Shift>}{Tab}{/Shift}')", 'queue.shift()'],
		['Meta', '{ metaKey: true }', 'const { metadata } = page'],
		['Alt', "press('Alt+ArrowDown')", 'picture.alt'],
		['Space', "{ key: ' ' }", "names.join(' ')"],
		['Space', "press('{ }')", 'const Space = 1'],
		['Home', "press('{Home}')", "row.innerHTML = '<a>Home</a>'"],
	])('holds %s where a case writes %s, and not where it writes %s', (name, pressed, spoken) => {
		const [key] = readClaimGrounds(`A press with ${name}`)
		expect([pressed, spoken].map((body) => key?.source.test(body))).toStrictEqual([true, false])
	})
})
