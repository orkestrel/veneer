import type { CaptureDestination } from '@orkestrel/capture'
import type { CaptureCheckFrame, CaptureCheckHandler } from '@orkestrel/capture/server'
import type { Guard } from '@orkestrel/contract'
import type { MatrixSubject, MatrixValue } from '@orkestrel/test'
import { isCaptureBox, resolveCaptureOwner } from '@orkestrel/capture'
import {
	arrayOf,
	isArray,
	isBoolean,
	isRecord,
	isSafeInteger,
	parseJSON,
	isString,
	literalOf,
	recordOf,
	whereOf,
	objectOf,
	isFiniteNumber,
} from '@orkestrel/contract'
import { splitTableRow } from '@orkestrel/markdown'
import { collectSelectorClasses, parseMatrixValue, requireValue } from '@orkestrel/test'
import { escapeRegExp } from '@orkestrel/contract'

/** Describes a file selected from one Vitest project, or one top-level group of a distributed file when `group` is set. */
export interface SplitUnit {
	readonly file: string
	readonly project: string
	readonly size: number
	readonly group?: string
}

/** Records one top-level group's title and its cases' summed duration in milliseconds. */
export interface SplitGroup {
	readonly name: string
	readonly duration: number
}

/** Records a file's summed case duration in milliseconds, and for a named file the content hash its groups were read under. */
export interface SplitDuration {
	readonly file: string
	readonly duration: number
	readonly hash?: string
	readonly groups?: readonly SplitGroup[]
}

/** Describes the runner's selection, the files it may distribute by group, and forwarded Vitest arguments. */
export interface SplitOptions {
	readonly config: string
	readonly projects: readonly string[]
	readonly distribute: readonly string[]
	readonly processes: number | undefined
	readonly json: boolean
	readonly args: readonly string[]
}

/** Records one merged case's full test name (titles joined by ` > `, as a name pattern reads it), its group, outcome, and duration in milliseconds. */
export interface SplitCase {
	readonly name: string
	readonly group: string
	readonly status: 'passed' | 'failed' | 'skipped'
	readonly duration: number
}

/** Records the outcomes, summed duration, and cases of one merged file entry. */
export interface SplitFile {
	readonly file: string
	readonly duration: number
	readonly passed: number
	readonly failed: number
	readonly skipped: number
	readonly cases: readonly SplitCase[]
}

/** Names a case that no child ran and none left skipped as assigned (`lost`), or that more than one child ran (`doubled`). */
export interface SplitFault {
	readonly file: string
	readonly name: string
	readonly group: string
	readonly fault: 'lost' | 'doubled'
}

/** Names a recorded group title of `file` that a case of `other` also opens with, so `file` is recorded without groups. */
export interface SplitShare {
	readonly file: string
	readonly title: string
	readonly other: string
}

/** Holds the manifest the runner writes and the shared titles that sent a named file back to running whole. */
export interface SplitRecord {
	readonly durations: readonly SplitDuration[]
	readonly shared: readonly SplitShare[]
}

/** Holds the merged report with one entry per file and each case counted once, its faults, and the distributed file count. */
export interface SplitAudit {
	readonly report: SplitReport
	readonly faults: readonly SplitFault[]
	readonly distributed: number
}

/** Projects the Vitest JSON reporter's counts and per-file results. */
export interface SplitReport {
	readonly success: boolean
	readonly passed: number
	readonly failed: number
	readonly skipped: number
	readonly files: readonly SplitFile[]
}

/** Records a child's exit and captured output, distinguishing a start failure. */
export interface SplitProcessResult {
	readonly code: number
	readonly started: boolean
	readonly stdout: string
	readonly stderr: string
}

/** Supplies a scratch Vitest workspace with selected cases and failing unselected controls.
 * @remarks `browser.config.ts` resolves Chromium as `vite.config.ts` does, through `configs/browsers.ts` two directories up, so the scratch sits directly under the workspace's `tmp`. It gives each child its own Vite cache by blob label, because two children optimizing one cold cache race on its rename on Windows (`EPERM`).
 * @example Object.keys(SPLIT_FIXTURE).includes('vite.config.ts') // true
 */
export const SPLIT_FIXTURE: Readonly<Record<string, string>> = Object.freeze({
	'package.json': '{"type":"module"}\n',
	'early.config.ts': `import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { projects: [{ test: {
	name: 'early', include: ['config/index.test.ts'], globalSetup: ['./early.ts'],
} }] } })
`,
	'early.ts': 'export default function stopRun() { process.exit(23) }\n',
	'overlap.config.ts': `import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { projects: [{ test: {
	name: 'overlap', include: ['**/tests/config/index.test.ts'],
} }] } })
`,
	'tests/config/index.test.ts': `import { it } from 'vitest'
import { appendFileSync } from 'node:fs'
it('records the short path', () => appendFileSync(new URL('./executions.log', import.meta.url), 'executed\\n'))
`,
	'prefix/tests/config/index.test.ts': `import { it } from 'vitest'
import { appendFileSync } from 'node:fs'
it('records the containing path', () => appendFileSync(new URL('./executions.log', import.meta.url), 'executed\\n'))
`,
	'vite.config.ts': `import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { projects: [
	{ test: { name: 'config', include: ['config/index.test.ts'] } },
	{ test: { name: 'integration', include: ['integration/index.test.ts'] } },
] } })
`,
	'config/index.test.ts': `import { expect, it } from 'vitest'
it('split selected configuration', () => expect(2 + 2).toBe(4))
it('split unselected configuration', () => { throw new Error('Unselected case executed') })
`,
	'integration/index.test.ts': `import { expect, it } from 'vitest'
it('split selected composition', () => expect(['left', 'right'].join(':')).toBe('left:right'))
it('split unselected composition', () => { throw new Error('Unselected case executed') })
`,
	'distribute.config.ts': `import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { projects: [{ test: {
	name: 'distribute', include: ['distribute/*.test.ts'],
} }] } })
`,
	'distribute/groups.test.ts': `import { appendFileSync } from 'node:fs'
import { waitForDelay } from '@orkestrel/test'
import { describe, it } from 'vitest'
describe('first group', () => {
	it('first case', async () => {
		await waitForDelay(20)
		appendFileSync(new URL('./executions.log', import.meta.url), 'first case\\n')
	})
})
describe('second group', () => {
	it.each(['left', 'right'])('row %s', async (side) => {
		await waitForDelay(20)
		appendFileSync(new URL('./executions.log', import.meta.url), \`row \${side}\\n\`)
	})
})
it('top-level case', async () => {
	await waitForDelay(20)
	appendFileSync(new URL('./executions.log', import.meta.url), 'top-level case\\n')
})
`,
	'distribute/whole.test.ts': `import { appendFileSync } from 'node:fs'
import { it } from 'vitest'
it('whole file', () => appendFileSync(new URL('./executions.log', import.meta.url), 'whole file\\n'))
`,
	'browser.config.ts': `import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import { resolveBrowser, resolvePinnedBrowser } from '../../configs/browsers.js'
const options = resolveBrowser(resolvePinnedBrowser(), process.platform, process.env)
export default defineConfig({ test: { projects: [{
	cacheDir: \`node_modules/.vite-\${process.env.VITEST_BLOB_LABEL ?? 'unlabelled'}\`,
	optimizeDeps: { include: ['@orkestrel/test'] },
	test: {
		name: 'browser', include: ['browser/*.test.ts'],
		browser: { enabled: true, provider: playwright(options), instances: [{ browser: 'chromium', headless: true }] },
	},
}] } })
`,
	'browser/groups.test.ts': `import { waitForDelay } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
describe('first group', () => {
	it.each(['left', 'right'])('row %s', async (side) => {
		await waitForDelay(30)
		expect(side.length).toBeGreaterThan(0)
	})
})
describe('second group', () => {
	it('second case', async () => {
		await waitForDelay(30)
		expect(document.body).toBeInstanceOf(HTMLElement)
	})
})
it('top-level case', async () => {
	await waitForDelay(30)
	expect(typeof window).toBe('object')
})
`,
	'browser/whole.test.ts': `import { expect, it } from 'vitest'
it('whole case', () => expect(document.querySelector('body')).toBe(document.body))
`,
})

/** Records P1 run A's `test:app` case sums in milliseconds: the whole files, the named files' sums by top-level group, and the probe's partition loads in seconds at 4 processes, regenerated from those sums by the probe's rule.
 * @remarks Run A recorded the named files by `it` site; their site sums map to groups through run B's case lines, and the whole files carry run B's sums.
 * @example SPLIT_GROUPS.distributed.map((entry) => entry.groups.length) // [6, 8, 2]
 */
export const SPLIT_GROUPS: {
	readonly files: readonly number[]
	readonly distributed: ReadonlyArray<{
		readonly file: string
		readonly groups: readonly SplitGroup[]
	}>
	readonly loads: readonly number[]
} = Object.freeze({
	files: [
		3.2, 43980.1, 124051.4, 25598.6, 55133.2, 150.8, 91191.3, 14042.1, 8482.7, 109699, 32.9, 0.7,
		44543, 10255.2, 21, 91069, 179622.5, 22882.1, 23.3, 1.5, 78690.3, 0.3, 3727.7,
	],
	distributed: [
		{
			file: 'tests/app/browser/Showcase.test.ts',
			groups: [
				{ name: 'Showcase', duration: 620372.2 },
				{ name: 'Go to', duration: 45073.6 },
				{ name: 'workbench styles', duration: 97151.4 },
				{ name: 'search and filter fields', duration: 1225.5 },
				{ name: 'native search cancel control', duration: 718 },
				{ name: 'Veneer provenance badges', duration: 4753.9 },
			],
		},
		{
			file: 'tests/app/browser/Reference.test.ts',
			groups: [
				{ name: 'reference design', duration: 314968.4 },
				{ name: 'Customize', duration: 9767.1 },
				{ name: 'Reference', duration: 46973.1 },
				{ name: 'reference specimen names', duration: 26808.4 },
				{ name: 'getting started sections', duration: 21243.2 },
				{ name: 'reference actions with nothing to do', duration: 17672.2 },
				{ name: 'Suggestion lists, Status dots, and Scrollspy', duration: 31301.1 },
				{ name: 'reference foundations', duration: 15362.7 },
			],
		},
		{
			file: 'tests/app/browser/Mail.test.ts',
			groups: [
				{ name: 'Mail', duration: 156937.5 },
				{ name: 'Mail compose recipient', duration: 104152.9 },
			],
		},
	],
	loads: [620.372, 598.191, 599.818, 599.302],
})

/** Records the 2026-11-16 adoption gate's 49 `test:src` file sums in milliseconds: the good manifest the gate2 replay starts from.
 * @example SPLIT_MANIFEST.length // 49
 */
export const SPLIT_MANIFEST: readonly number[] = Object.freeze([
	11, 585.2, 32797.3, 8861.3, 33768.3, 11538.3, 54401.8, 7213.7, 17804.1, 15029.2, 11064.1, 37585.1,
	21967, 17432.5, 2466.8, 36763.2, 4484.2, 348.5, 3030.1, 29485.4, 101.2, 2877.9, 2021.9, 4007.9,
	1762.1, 7.2, 1510.1, 2, 3.2, 4220.9, 761.8, 348.4, 4.2, 3978, 1434.4, 333.7, 31.2, 829.8, 1836.4,
	1464.5, 7729.9, 1850.1, 115.7, 67.5, 1991.2, 295.9, 595.2, 741, 95.4,
])

/** Records the 2026-11-08 browser case sums in milliseconds and their partition loads in seconds.
 * @example SPLIT_MEASUREMENTS.map((measurement) => measurement.name) // ['app', 'src']
 */
export const SPLIT_MEASUREMENTS: ReadonlyArray<{
	readonly name: string
	readonly durations: readonly number[]
	readonly loads: readonly number[]
}> = Object.freeze([
	{
		name: 'app',
		durations: [
			37172, 135.7, 5159.5, 214763.7, 170681.7, 700521, 0.4, 14748.7, 0.8, 47357, 10317, 71842.5,
			3766.5, 22866.7, 100996.1, 26.8, 90634.2, 22869.6, 24.1, 102724.7, 55125.8, 76425.8, 21.8,
			263479, 1.4,
		],
		loads: [700.521, 439.089, 435.302, 436.751],
	},
	{
		name: 'src',
		durations: [
			7840.9, 1736.6, 2.2, 6571.2, 30669.8, 740.7, 39259.5, 11641.3, 54413.6, 17745.5, 106, 1703.8,
			8.8, 3841.6, 2136.3, 891.7, 3925.3, 4845.9, 3.5, 1907.5, 1844.5, 715.5, 37213, 66, 10829.5,
			1870.3, 17856, 628.1, 1802.7, 2053.9, 1914.9, 29885.8, 284.5, 75.5, 237.4, 1.8, 12, 1463.3,
			15518.4, 4034.1, 1519, 382.9, 20847.8, 34781.3, 7823.9,
		],
		loads: [95.93, 95.877, 95.913, 95.934],
	},
])

/** Parses the runner flags, refusing missing values and overrides of its Vitest selection and reporting; `--distribute` repeats, and refuses a forwarded name pattern because a child's own pattern is process-wide.
 * @example parseSplitOptions(['--config', 'vite.config.ts'])?.json // false
 */
export function parseSplitOptions(args: readonly string[]): SplitOptions | undefined {
	const separator = args.indexOf('--')
	const head = separator < 0 ? args : args.slice(0, separator)
	const tail = separator < 0 ? [] : args.slice(separator + 1)
	if (
		tail.some((arg) =>
			/^(?:--(?:config|project|reporter|outputFile|merge-reports|shard|watch|passWithNoTests|run|root|include|exclude)|-[crw])(?:[.=]|$)/u.test(
				arg,
			),
		)
	)
		return undefined
	const entries: Array<{ readonly name: string; readonly value: string }> = []
	const iterator = head.values()
	for (const name of iterator) {
		if (name === '--json') {
			entries.push({ name, value: 'true' })
			continue
		}
		if (!['--config', '--project', '--distribute', '--processes'].includes(name)) return undefined
		const value = iterator.next().value
		if (value === undefined || value.length === 0 || value.startsWith('-')) return undefined
		entries.push({ name, value })
	}
	const configs = entries.filter((entry) => entry.name === '--config')
	const counts = entries.filter((entry) => entry.name === '--processes')
	const config = configs[0]?.value
	const processes = counts[0] === undefined ? undefined : Number(counts[0].value)
	const distribute = [
		...new Set(
			entries.filter((entry) => entry.name === '--distribute').map((entry) => entry.value),
		),
	]
	if (
		configs.length !== 1 ||
		config === undefined ||
		counts.length > 1 ||
		(processes !== undefined && (!Number.isSafeInteger(processes) || processes < 1)) ||
		(distribute.length > 0 &&
			tail.some((arg) => /^(?:-t|--testNamePattern|--test-name-pattern)(?:=|$)/u.test(arg)))
	)
		return undefined
	return {
		config,
		projects: [
			...new Set(entries.filter((entry) => entry.name === '--project').map((entry) => entry.value)),
		],
		distribute,
		processes,
		json: entries.some((entry) => entry.name === '--json'),
		args: tail,
	}
}

/** Reads Vitest's list JSON, leaving file sizes for the host to supply.
 * @example readSplitUnits([{ file: 'tests/config.test.ts', projectName: 'config' }])[0]?.size // 0
 */
export function readSplitUnits(value: unknown): readonly SplitUnit[] {
	if (!arrayOf(objectOf({ file: isString, projectName: isString }))(value))
		throw new Error('Invalid Vitest file list')
	return value.map((unit) => ({ file: unit.file, project: unit.projectName, size: 0 }))
}

/** Reads a duration manifest, refusing duplicate files or group titles, an empty title, negative or non-finite readings, and a hash without groups or groups without a hash.
 * @example readSplitDurations([]) // []
 */
export function readSplitDurations(value: unknown): readonly SplitDuration[] {
	const duration = whereOf(isFiniteNumber, (number) => number >= 0)
	const name = whereOf(isString, (text) => text.length > 0)
	if (
		!arrayOf(
			recordOf(
				{ file: isString, duration, hash: name, groups: arrayOf(recordOf({ name, duration })) },
				['hash', 'groups'],
			),
		)(value) ||
		value.some(
			(entry) =>
				(entry.hash === undefined) !== (entry.groups === undefined) ||
				new Set(entry.groups?.map((group) => group.name)).size !== (entry.groups?.length ?? 0),
		)
	)
		throw new Error('Invalid split duration manifest')
	if (new Set(value.map((entry) => entry.file)).size !== value.length)
		throw new Error('Duplicate split duration file')
	return value.map((entry) => ({
		...entry,
		...(entry.groups === undefined ? {} : { groups: entry.groups.map((group) => ({ ...group })) }),
	}))
}

/** Replaces each named file whose manifest entry holds groups under the file's current hash with one unit per top-level group; every other file stays whole.
 * @example distributeSplitUnits([{ file: 'a.test.ts', project: 'app', size: 1 }], [], new Map()).length // 1
 */
export function distributeSplitUnits(
	units: readonly SplitUnit[],
	durations: readonly SplitDuration[],
	hashes: ReadonlyMap<string, string>,
): readonly SplitUnit[] {
	const manifest = new Map(durations.map((entry) => [entry.file, entry]))
	return units.flatMap((unit) => {
		const entry = manifest.get(unit.file)
		const hash = hashes.get(unit.file)
		return hash !== undefined &&
			entry?.hash === hash &&
			entry.groups !== undefined &&
			entry.groups.length > 0
			? entry.groups.map((group) => ({ ...unit, group: group.name }))
			: [unit]
	})
}

/** Bounds the requested concurrency by the unit population.
 * @remarks The population is the units the runner partitions, so a distributed file counts once per top-level group, not once per file. The default divisor reflects the 2026-11-08 app run: 4 processes peaked at 80.0% of 16 logical CPUs with 99.6 GiB free.
 * @example resolveSplitProcesses(20, 16) // 4
 */
export function resolveSplitProcesses(
	units: number,
	available: number,
	requested?: number,
): number {
	if (
		!Number.isSafeInteger(units) ||
		units < 0 ||
		!Number.isSafeInteger(available) ||
		available < 1 ||
		(requested !== undefined && (!Number.isSafeInteger(requested) || requested < 1))
	)
		throw new Error('Invalid split process count')
	return units < 2 ? 1 : Math.min(units, requested ?? Math.max(2, Math.floor(available / 4)))
}

/** Assigns whole files and groups, longest recorded duration first, to the least-loaded child, using byte size for an unrecorded file and ties by file then group title.
 * @example partitionSplitUnits([], [], 2) // []
 */
export function partitionSplitUnits(
	units: readonly SplitUnit[],
	durations: readonly SplitDuration[],
	processes: number,
): ReadonlyArray<readonly SplitUnit[]> {
	if (!Number.isSafeInteger(processes) || processes < 1)
		throw new Error('Invalid split process count')
	const manifest = new Map(durations.map((entry) => [entry.file, entry]))
	const ordered = units
		.map((unit) => ({
			unit,
			weight:
				unit.group === undefined
					? (manifest.get(unit.file)?.duration ?? unit.size)
					: (manifest.get(unit.file)?.groups?.find((group) => group.name === unit.group)
							?.duration ?? unit.size),
		}))
		.sort(
			(left, right) =>
				right.weight - left.weight ||
				left.unit.file.localeCompare(right.unit.file) ||
				(left.unit.group ?? '').localeCompare(right.unit.group ?? ''),
		)
	const initial: ReadonlyArray<
		ReadonlyArray<{ readonly unit: SplitUnit; readonly weight: number }>
	> = Array.from({ length: Math.min(units.length, processes) }, () => [])
	return ordered
		.reduce((groups, entry) => {
			const loads = groups.map((group) => group.reduce((sum, member) => sum + member.weight, 0))
			const empty = groups.findIndex((group) => group.length === 0)
			const selected = empty < 0 ? loads.indexOf(Math.min(...loads)) : empty
			return groups.map((group, index) => (index === selected ? [...group, entry] : group))
		}, initial)
		.map((group) => group.map((entry) => entry.unit))
}

/** Builds each child's negative name pattern, rejecting a full test name that opens with the title of a group another child runs from a distributed file this child runs part of; a child with nothing to reject gets none.
 * @remarks One pattern per child, because Vitest applies `--testNamePattern` to every file the process runs.
 * @example buildSplitPatterns([[{ file: 'a.test.ts', project: 'app', size: 1, group: 'A' }], [{ file: 'a.test.ts', project: 'app', size: 1, group: 'B' }]]) // ['^(?!(?:B)(?: > |$))', '^(?!(?:A)(?: > |$))']
 */
export function buildSplitPatterns(
	groups: ReadonlyArray<readonly SplitUnit[]>,
): ReadonlyArray<string | undefined> {
	return groups.map((group, child) => {
		const shared = new Set(group.flatMap((unit) => (unit.group === undefined ? [] : [unit.file])))
		const excluded = [
			...new Set(
				groups.flatMap((other, index) =>
					index === child
						? []
						: other.flatMap((unit) =>
								unit.group !== undefined && shared.has(unit.file) ? [unit.group] : [],
							),
				),
			),
		]
		return excluded.length === 0
			? undefined
			: `^(?!(?:${excluded.map((title) => escapeRegExp(title)).join('|')})(?: > |$))`
	})
}

/** Reads Vitest's JSON counts and each file entry's cases, summing their durations, including failed cases; a case's group is its first ancestor title, or its own title at top level.
 * @example readSplitReport({ success: true, numPassedTests: 0, numFailedTests: 0, numPendingTests: 0, numTodoTests: 0, testResults: [] }).files // []
 */
export function readSplitReport(value: unknown): SplitReport {
	const count = whereOf(isSafeInteger, (number) => number >= 0)
	if (
		!objectOf({
			success: isBoolean,
			numPassedTests: count,
			numFailedTests: count,
			numPendingTests: count,
			numTodoTests: count,
			testResults: arrayOf(
				objectOf({
					name: isString,
					assertionResults: arrayOf(
						objectOf(
							{
								ancestorTitles: arrayOf(isString),
								title: isString,
								status: isString,
								duration: whereOf(isFiniteNumber, (number) => number >= 0),
							},
							['duration'],
						),
					),
				}),
			),
		})(value)
	)
		throw new Error('Invalid Vitest merged report')
	return {
		success: value.success,
		passed: value.numPassedTests,
		failed: value.numFailedTests,
		skipped: value.numPendingTests + value.numTodoTests,
		files: value.testResults.map((file) => ({
			file: file.name,
			duration: file.assertionResults.reduce(
				(sum, assertion) => sum + (assertion.duration ?? 0),
				0,
			),
			passed: file.assertionResults.filter((assertion) => assertion.status === 'passed').length,
			failed: file.assertionResults.filter((assertion) => assertion.status === 'failed').length,
			skipped: file.assertionResults.filter(
				(assertion) => !['passed', 'failed'].includes(assertion.status),
			).length,
			cases: file.assertionResults.map((assertion) => ({
				name: [...assertion.ancestorTitles, assertion.title].join(' > '),
				group: assertion.ancestorTitles[0] ?? assertion.title,
				status:
					assertion.status === 'passed' || assertion.status === 'failed'
						? assertion.status
						: 'skipped',
				duration: assertion.duration ?? 0,
			})),
		})),
	}
}

/** Counts each case once across the children's entries of a file and names a case run in more than one entry (`doubled`) or in none (`lost`). A case run in none is an allowed skip only when every child assigned its file left an entry holding it, its group or whole file was assigned, and the pattern each such child carried admits its full name.
 * @remarks Testing the carried pattern catches a pattern that rejects its own child's group, and a whole file's top-level title shared with a group another child runs.
 * @example auditSplitCases({ success: true, passed: 0, failed: 0, skipped: 0, files: [] }, [], []).faults // []
 */
export function auditSplitCases(
	report: SplitReport,
	groups: ReadonlyArray<readonly SplitUnit[]>,
	patterns: ReadonlyArray<string | undefined>,
): SplitAudit {
	const units = groups.flatMap((group, child) => group.map((unit) => ({ unit, child })))
	const expressions = patterns.map((pattern) =>
		pattern === undefined ? undefined : new RegExp(pattern),
	)
	const audited = [...new Set(report.files.map((entry) => entry.file))].map((file) => {
		const entries = report.files.filter((entry) => entry.file === file)
		const assigned = units.filter(({ unit }) => unit.file === file)
		const complete = entries.length === new Set(assigned.map(({ child }) => child)).size
		// A case is its group, its full name, and its rank among earlier cases sharing both in its entry.
		const keyed = entries.flatMap((entry) =>
			entry.cases.map((item, index) => ({
				key: JSON.stringify([
					item.group,
					item.name,
					entry.cases
						.slice(0, index)
						.filter((other) => other.group === item.group && other.name === item.name).length,
				]),
				item,
			})),
		)
		const cases = keyed
			.filter((entry, index) => keyed.findIndex((other) => other.key === entry.key) === index)
			.map(
				({
					key,
					item,
				}): { readonly item: SplitCase; readonly fault: SplitFault['fault'] | undefined } => {
					const copies = keyed.filter((entry) => entry.key === key).map((entry) => entry.item)
					const ran = copies.filter((copy) => copy.status !== 'skipped')
					const owners = assigned.filter(
						({ unit }) => unit.group === undefined || unit.group === item.group,
					)
					return {
						item: ran.find((copy) => copy.status === 'failed') ??
							ran.find((copy) => copy.status === 'passed') ?? {
								...item,
								status: 'skipped',
								duration: 0,
							},
						fault:
							ran.length > 1
								? 'doubled'
								: ran.length === 0 &&
									  !(
											complete &&
											copies.length === entries.length &&
											owners.length > 0 &&
											owners.every(({ child }) => expressions[child]?.test(item.name) ?? true)
									  )
									? 'lost'
									: undefined,
					}
				},
			)
		return {
			file: {
				file,
				duration: cases.reduce((sum, { item }) => sum + item.duration, 0),
				passed: cases.filter(({ item }) => item.status === 'passed').length,
				failed: cases.filter(({ item }) => item.status === 'failed').length,
				skipped: cases.filter(({ item }) => item.status === 'skipped').length,
				cases: cases.map(({ item }) => item),
			},
			faults: cases.flatMap(({ item, fault }) =>
				fault === undefined ? [] : [{ file, name: item.name, group: item.group, fault }],
			),
		}
	})
	const files = audited.map(({ file }) => file)
	return {
		report: {
			success: report.success,
			passed: files.reduce((sum, file) => sum + file.passed, 0),
			failed: files.reduce((sum, file) => sum + file.failed, 0),
			skipped: files.reduce((sum, file) => sum + file.skipped, 0),
			files,
		},
		faults: audited.flatMap(({ faults }) => faults),
		distributed: new Set(units.flatMap(({ unit }) => (unit.group === undefined ? [] : [unit.file])))
			.size,
	}
}

/** Writes the next manifest over the listed files. A file with a case run, none failed, and none the audit named takes its new sum, plus its group sums under its hash when named; any other file keeps its prior entry. An audited file's entry, fresh or kept, loses `hash` and `groups` when a group title is shared: some audited case outside that file's group has a full name equal to the title or opening with it and ` > `, faulted files included.
 * @remarks A shared title would make a child's pattern skip the other file's cases, and lever 2 would keep the groups that repeat that red, so the file runs whole while the title stays shared.
 * @example recordSplitDurations([{ file: 'a.test.ts', duration: 9 }], [], new Set(), [{ file: 'a.test.ts', project: 'app', size: 1 }], new Map()).durations // [{ file: 'a.test.ts', duration: 9 }]
 */
export function recordSplitDurations(
	prior: readonly SplitDuration[],
	files: readonly SplitFile[],
	faulted: ReadonlySet<string>,
	units: readonly SplitUnit[],
	hashes: ReadonlyMap<string, string>,
): SplitRecord {
	const previous = new Map(prior.map((entry) => [entry.file, entry]))
	const current = new Map(files.map((file) => [file.file, file]))
	const cases = files.flatMap((file) => file.cases.map((item) => ({ file: file.file, item })))
	const rows = [...new Set(units.map((unit) => unit.file))].flatMap(
		(file): ReadonlyArray<{ readonly entry: SplitDuration; readonly audited: boolean }> => {
			const result = current.get(file)
			const entry = previous.get(file)
			const hash = hashes.get(file)
			if (result === undefined || result.passed === 0 || result.failed > 0 || faulted.has(file))
				return entry === undefined ? [] : [{ entry, audited: result !== undefined }]
			return [
				{
					entry: {
						file,
						duration: result.duration,
						...(hash === undefined
							? {}
							: {
									hash,
									groups: [...new Set(result.cases.map((item) => item.group))].map((name) => ({
										name,
										duration: result.cases
											.filter((item) => item.group === name)
											.reduce((sum, item) => sum + item.duration, 0),
									})),
								}),
					},
					audited: true,
				},
			]
		},
	)
	const shared = rows.flatMap(({ entry, audited }) =>
		audited
			? (entry.groups ?? []).flatMap((group) => {
					const holder = cases.find(
						({ file, item }) =>
							!(file === entry.file && item.group === group.name) &&
							(item.name === group.name || item.name.startsWith(`${group.name} > `)),
					)
					return holder === undefined
						? []
						: [{ file: entry.file, title: group.name, other: holder.file }]
				})
			: [],
	)
	return {
		durations: rows.map(({ entry }) =>
			shared.some((share) => share.file === entry.file)
				? { file: entry.file, duration: entry.duration }
				: entry,
		),
		shared,
	}
}

/** Renders the runner's file, process, distributed-file, case, and elapsed-time readings on one line, counting each case once.
 * @example summarizeSplitReport([], 1, { report: { success: false, passed: 0, failed: 0, skipped: 0, files: [] }, faults: [], distributed: 0 }, 0) // 'units=0 processes=1 distributed=0 passed=0 failed=0 skipped=0 wallMs=0'
 */
export function summarizeSplitReport(
	units: readonly SplitUnit[],
	processes: number,
	audit: SplitAudit,
	wall: number,
): string {
	return `units=${units.length} processes=${processes} distributed=${audit.distributed} passed=${audit.report.passed} failed=${audit.report.failed} skipped=${audit.report.skipped} wallMs=${Math.round(wall)}`
}

/** Describes one explicit guide capture cell independently of its human framing and case text. */
export interface CaptureGuideCell {
	readonly portfolio: string
	readonly owner: string
	readonly directory: string
	readonly state: string
}

/** Records an admitted guide citation and its location. */
export interface CaseCitation {
	readonly span: string
	readonly line: number
	readonly rule: 'word' | 'column'
}

/** Records a registration title, the head and the body it stands in, its modifiers, those of the suites around it, its matcher, and its optional disk location. */
export interface CaseTitle {
	readonly title: string
	readonly head: string
	readonly body: string
	readonly line: number
	readonly modifiers: readonly string[]
	readonly suites: readonly string[]
	readonly file?: string
	readonly matcher: RegExp | undefined
}

/** Records the names the test toolchain takes from one package specifier and the files that take them. */
export interface PackageImport {
	readonly specifier: string
	readonly values: readonly string[]
	readonly types: readonly string[]
	readonly files: readonly string[]
}

/** Records one package script whose opening command is an installed package command. */
export interface ScriptCommand {
	readonly script: string
	readonly bin: string
	readonly subcommand: string | undefined
}

/** Maps quoted escape letters to their decoded values. */
export const CASE_ESCAPES: Readonly<Record<string, string>> = Object.freeze({
	n: '\n',
	r: '\r',
	t: '\t',
	b: '\b',
	f: '\f',
	v: '\v',
	'0': '\0',
})

/** Carries one lexical token's bounds and text, with a decoded title for string tokens. */
export interface CaseToken {
	readonly start: number
	readonly end: number
	readonly text: string
	readonly title?: string
}

/**
 * Skips whitespace and comments from an offset.
 * @param source - TypeScript source text.
 * @param offset - Offset at which to start skipping.
 * @returns The offset of the first character that is neither whitespace nor comment.
 * @example
 * skipCaseTrivia('  // note\nit', 0) // 10
 */
export function skipCaseTrivia(source: string, offset: number): number {
	const trivia = /^(?:\s+|\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$))/u.exec(source.slice(offset))
	return trivia === null ? offset : skipCaseTrivia(source, offset + trivia[0].length)
}

/**
 * Reads the unterminated remainder of the source as one token.
 * @param source - TypeScript source text.
 * @param start - Offset at which the token starts.
 * @returns A token that runs to the end of the source.
 * @example
 * readCaseRemainder("'ab", 0).text // "'ab"
 */
export function readCaseRemainder(source: string, start: number): CaseToken {
	return { start, end: source.length, text: source.slice(start) }
}

/**
 * Reads the rest of one quoted string token, decoding escapes and eliding template expressions.
 * @param source - TypeScript source text.
 * @param start - Offset of the opening quote.
 * @param quote - Opening quote character.
 * @param end - Offset from which to continue reading.
 * @param title - Decoded title text read so far.
 * @returns Token bounds and text with the decoded title, or the unterminated remainder.
 * @example
 * readCaseString("'ab'", 0, "'", 1, '').title // 'ab'
 */
export function readCaseString(
	source: string,
	start: number,
	quote: string,
	end: number,
	title: string,
): CaseToken {
	if (end >= source.length) return readCaseRemainder(source, start)
	const character = source[end]
	if (character === quote) return { start, end: end + 1, text: source.slice(start, end + 1), title }
	if (quote === '`' && source.startsWith('${', end)) {
		const close = scanCaseGroup(source, end + 1)
		return close === undefined
			? readCaseRemainder(source, start)
			: readCaseString(source, start, quote, close, `${title}\${...}`)
	}
	if (character === '\\') {
		const escape =
			/^\\(?:u\{([\da-fA-F]+)\}|u([\da-fA-F]{4})|x([\da-fA-F]{2})|(\r\n|[\s\S]))/u.exec(
				source.slice(end),
			)
		if (escape === null) return readCaseRemainder(source, start)
		const hex = escape[1] ?? escape[2] ?? escape[3]
		const value = escape[4] ?? ''
		const point = hex === undefined ? undefined : Number.parseInt(hex, 16)
		if (point !== undefined && point > 0x10ffff) return readCaseRemainder(source, start)
		const decoded =
			point !== undefined
				? String.fromCodePoint(point)
				: /^[\r\n\u2028\u2029]/u.test(value)
					? ''
					: (CASE_ESCAPES[value] ?? value)
		return readCaseString(source, start, quote, end + escape[0].length, title + decoded)
	}
	if (quote !== '`' && /[\r\n\u2028\u2029]/u.test(character ?? ''))
		return { start, end, text: source.slice(start, end) }
	if (character === '\r')
		return readCaseString(
			source,
			start,
			quote,
			end + (source[end + 1] === '\n' ? 2 : 1),
			`${title}\n`,
		)
	const run = /^[^\\$\r\n\u2028\u2029'"`]+/u.exec(source.slice(end))?.[0] ?? character ?? ''
	return readCaseString(source, start, quote, end + run.length, title + run)
}

/**
 * Reads one lexical token, preserving literal values and hiding comments and string contents.
 * @param source - TypeScript source text.
 * @param offset - Offset at which to start reading, including trivia.
 * @param previous - Preceding token, used to distinguish division from a regular expression. Default: an empty string.
 * @returns Token bounds and text, with a decoded title for string tokens.
 * @example
 * readCaseToken(" 'panel'", 0).title // 'panel'
 */
export function readCaseToken(source: string, offset: number, previous = ''): CaseToken {
	const start = skipCaseTrivia(source, offset)
	const quote = source[start]
	if (quote === "'" || quote === '"' || quote === '`')
		return readCaseString(source, start, quote, start + 1, '')
	const identifier = /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(previous)
	const keyword =
		/^(?:await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|false|finally|for|function|if|import|in|instanceof|let|new|null|return|super|switch|this|throw|true|try|typeof|var|void|while|with|yield|implements|interface|package|private|protected|public|static)$/u.test(
			previous,
		)
	const division =
		(identifier && !keyword) ||
		/^\d/u.test(previous) ||
		/^["'`]/u.test(previous) ||
		previous === ')' ||
		previous === ']'
	if (quote === '/' && !division) {
		const expression = /^\/(?:\\[^\r\n]|\[(?:\\[^\r\n]|[^\]\\\r\n])*\]|[^/\\[\r\n])+\/[a-z]*/u.exec(
			source.slice(start),
		)
		if (expression !== null)
			return { start, end: start + expression[0].length, text: expression[0] }
	}
	const text = /^[\w$]+|=>|&&|\|\||\?\?|[^\s]/u.exec(source.slice(start))?.[0] ?? ''
	return { start, end: start + text.length, text }
}

/**
 * Skips a balanced bracket group while ignoring brackets in comments and literals.
 * @param source - TypeScript source text.
 * @param offset - Opening parenthesis, brace, bracket, or type-argument angle offset.
 * @returns Offset after the matching close, or undefined for malformed groups.
 * @example
 * scanCaseGroup('(false)', 0) // 7
 */
export function scanCaseGroup(source: string, offset: number): number | undefined {
	const open = source[offset]
	if (open === undefined || !'([{<'.includes(open)) return undefined
	return new CaseScanner(source, offset + 1, open).closeGroup(open)
}

/** Walks the tokens of a source in order, carrying the offset and the preceding token the next read needs. */
export class CaseScanner {
	readonly #source: string
	readonly #queue: string[] = []
	#offset: number
	#previous: string

	constructor(source: string, offset = 0, previous = '') {
		this.#source = source
		this.#offset = offset
		this.#previous = previous
	}

	/** Preceding token text as of the token the iteration last yielded. */
	get previous(): string {
		return this.#previous
	}

	/**
	 * Yields each token until the source ends or a read makes no progress.
	 * @returns The tokens from the current offset, advancing past each one when the consumer resumes.
	 */
	*tokens(): Generator<CaseToken, void, undefined> {
		while (this.#offset < this.#source.length) {
			const token = readCaseToken(this.#source, this.#offset, this.#previous)
			if (token.end <= this.#offset) return
			yield token
			this.#previous = token.text
			this.#offset = token.end
		}
	}

	/**
	 * Reads to the bracket that closes an already-opened group.
	 * @param open - The opening bracket the scanner already stands after.
	 * @returns Offset after the matching close, or undefined for malformed groups.
	 */
	closeGroup(open: string): number | undefined {
		this.#queue.push(open)
		for (const token of this.tokens()) {
			if (token.text === '') return undefined
			if ('([{'.includes(token.text) || (open === '<' && token.text === '<'))
				this.#queue.push(token.text)
			else if (')]}'.includes(token.text) || (open === '<' && token.text === '>')) {
				if ('([{<'.indexOf(this.#queue.pop() ?? '') !== ')]}>'.indexOf(token.text)) return undefined
				if (this.#queue.length === 0) return token.end
			}
		}
		return undefined
	}
}

/**
 * Reads literal titles from bounded Vitest registration forms outside comments and strings.
 * @param source - TypeScript source text.
 * @returns Decoded title records and the number of registration heads encountered.
 * @remarks
 * Reads only the registration grammar and never evaluates code. The body of an `it` or a `test` is its
 * whole registration but the title, as {@link renderCaseSource} writes it; the body of a `describe` is empty.
 * @example
 * readCaseRegistrations("it('opens', () => {})").titles[0]?.title // 'opens'
 */
export function readCaseRegistrations(source: string): {
	readonly titles: readonly CaseTitle[]
	readonly heads: number
} {
	const scanner = new CaseScanner(source)
	const reads: Array<{ readonly opens: boolean; readonly title: CaseTitle | undefined }> = []
	const suites: Array<{ readonly end: number; readonly modifiers: readonly string[] }> = []
	for (const head of scanner.tokens()) {
		if (!['it', 'test', 'describe'].includes(head.text) || scanner.previous === '.') continue
		const first = readCaseToken(source, head.end, head.text)
		const { next, modifiers } = readCaseModifiers(source, first, [])
		const opens =
			first.text === '(' ||
			(first.text === '.' &&
				/^(?:skip|only|todo|concurrent|each|for|skipIf|runIf)$/u.test(
					readCaseToken(source, first.end, '.').text,
				))
		const around = suites.filter(({ end }) => head.start < end).flatMap((suite) => suite.modifiers)
		if (head.text === 'describe' && modifiers.length > 0)
			suites.push({ end: scanCaseGroup(source, next.start) ?? source.length, modifiers })
		const argument = next.text === '(' ? readCaseToken(source, next.end, '(') : undefined
		const after =
			argument === undefined ? undefined : readCaseToken(source, argument.end, argument.text)
		const title =
			argument?.title !== undefined && after !== undefined && [',', ')'].includes(after.text)
				? {
						title: argument.title,
						head: head.text,
						body:
							head.text === 'describe'
								? ''
								: renderCaseSource(
										`${source.slice(head.start, argument.start)}${source.slice(argument.end, scanCaseGroup(source, next.start) ?? argument.end)}`,
									),
						line: source.slice(0, argument.start).split(/\r\n|[\r\n\u2028\u2029]/u).length,
						modifiers,
						suites: around,
						matcher: buildCaseMatcher(argument.title),
					}
				: undefined
		reads.push({ opens, title })
	}
	return {
		titles: reads.flatMap(({ title }) => (title === undefined ? [] : [title])),
		heads: reads.filter(({ opens }) => opens).length,
	}
}

/**
 * Renders TypeScript source without its comments, each run of white space as one space.
 * @param source - TypeScript source text.
 * @returns The source on one line.
 * @example
 * renderCaseSource('open() // the list\n\tclose()') // 'open() close()'
 */
export function renderCaseSource(source: string): string {
	const tokens = [...new CaseScanner(source).tokens()]
	return tokens
		.map(({ start, text }, index) => {
			const spaced = index > 0 && start > (tokens[index - 1]?.end ?? start)
			return `${spaced ? ' ' : ''}${text.replaceAll(/\s+/gu, ' ')}`
		})
		.join('')
		.trim()
}

/**
 * Reads the modifier chain that follows a Vitest registration head.
 * @param source - TypeScript source text.
 * @param start - Token that follows the head or the previous modifier.
 * @param modifiers - Modifier names read so far.
 * @returns The token that ends the chain and every modifier name read.
 * @example
 * readCaseModifiers('.skip(', readCaseToken('.skip(', 0), []).modifiers // ['skip']
 */
export function readCaseModifiers(
	source: string,
	start: CaseToken,
	modifiers: readonly string[],
): { readonly next: CaseToken; readonly modifiers: readonly string[] } {
	if (start.text !== '.') return { next: start, modifiers }
	const modifier = readCaseToken(source, start.end, '.')
	const collected = [...modifiers, modifier.text]
	const first = readCaseToken(source, modifier.end, modifier.text)
	const generic = first.text === '<' ? scanCaseGroup(source, first.start) : undefined
	if (first.text === '<' && generic === undefined) return { next: modifier, modifiers: collected }
	const next = generic === undefined ? first : readCaseToken(source, generic, '>')
	if (['each', 'for', 'skipIf', 'runIf'].includes(modifier.text) && next.text === '(') {
		const end = scanCaseGroup(source, next.start)
		return end === undefined
			? { next: modifier, modifiers: collected }
			: readCaseModifiers(source, readCaseToken(source, end, ')'), collected)
	}
	return ['skip', 'only', 'todo', 'concurrent'].includes(modifier.text)
		? readCaseModifiers(source, next, collected)
		: { next: modifier, modifiers: collected }
}

/**
 * Reads case citations outside fenced examples with their opening line and admission rule.
 * @param guide - Markdown guide text.
 * @returns Word citations and single-span cells under Case or Cases headers.
 * @example
 * readCaseCitations('The `opens a panel` case')[0]?.line // 1
 */
export function readCaseCitations(guide: string): readonly CaseCitation[] {
	const citations: CaseCitation[] = []
	const lines = guide.split(/\r?\n/u)
	const starts = [
		0,
		...[...guide.matchAll(/\r?\n/gu)].map((match) => match.index + match[0].length),
	]
	const states: Array<{ readonly fence: string; readonly columns: readonly number[] }> = []
	for (const [index, line] of lines.entries()) {
		const before = states.at(-1) ?? { fence: '', columns: [] }
		const marker = /^\s*(`{3,}|~{3,})/u.exec(line)?.[1]
		if (marker !== undefined) {
			const closes = marker[0] === before.fence[0] && marker.length >= before.fence.length
			states.push({
				fence: before.fence === '' ? marker : closes ? '' : before.fence,
				columns: before.columns,
			})
		} else if (before.fence !== '') {
			states.push(before)
		} else {
			const cells = line.split('|')
			const columns =
				line.startsWith('|') && /^\|[\s:|-]+\|\s*$/u.test(lines[index + 1] ?? '')
					? cells.flatMap((cell, column) => (/^Cases?$/u.test(cell.trim()) ? [column] : []))
					: line.startsWith('|')
						? before.columns
						: []
			states.push({ fence: '', columns })
			for (const match of line.matchAll(/`([^`]+)`/gu)) {
				const span = match[1]
				if (span === undefined) continue
				const column = line.slice(0, match.index).split('|').length - 1
				const suffix = guide.slice((starts[index] ?? 0) + match.index + match[0].length)
				if (columns.includes(column) && cells[column]?.trim() === match[0]) {
					citations.push({ span, line: index + 1, rule: 'column' })
				} else if (/^(?:\s|[),]|and\b|`[^`]+`)*cases?\b/u.test(suffix)) {
					citations.push({ span, line: index + 1, rule: 'word' })
				}
			}
		}
	}
	return citations
}

/**
 * Builds an anchored literal title matcher with Vitest fields widened to arbitrary text.
 * @param title - A parsed title with template expressions represented as placeholder fields.
 * @returns The matcher, or undefined when the literal text has no letter or digit.
 * @example
 * buildCaseMatcher('opens %s panels')?.test('opens three panels') // true
 */
export function buildCaseMatcher(title: string): RegExp | undefined {
	const parts = title.split(/%[sd]|\$[\w]+|\$\{[^}]*\}/u)
	if (!/[\p{L}\p{N}]/u.test(parts.join(''))) return undefined
	const pattern = parts.map((part) => escapeRegExp(part)).join('[\\s\\S]*')
	return new RegExp(`^(?:${pattern})$`, 'u')
}

/**
 * Filters citations without a stored matcher from a non-todo title.
 * @param citations - Admitted guide spans.
 * @param titles - Title records with stored matchers; neither collection is modified.
 * @returns Unresolved citation records.
 * @example
 * filterUnresolvedCases(readCaseCitations('`missing` case'), [])[0]?.span // 'missing'
 */
export function filterUnresolvedCases(
	citations: readonly CaseCitation[],
	titles: ReadonlyArray<Omit<CaseTitle, 'head' | 'body' | 'suites'>>,
): readonly CaseCitation[] {
	return citations.filter(
		({ span }) =>
			!titles.some(({ matcher, modifiers }) => !modifiers.includes('todo') && matcher?.test(span)),
	)
}

/**
 * Describes unresolved citations with their guide lines.
 * @param unresolved - Unresolved citation records.
 * @returns One line per unresolved span, or an empty string when every span resolves.
 * @example
 * describeUnresolvedCases(readCaseCitations('`missing` case')) // '1: missing'
 */
export function describeUnresolvedCases(unresolved: readonly CaseCitation[]): string {
	return unresolved.map(({ line, span }) => `${line}: ${span}`).join('\n')
}

/** Carries a relative load between styles faces at its source location. */
export interface StyleLoad {
	readonly file: string
	readonly line: number
	readonly statement: string
	readonly target: string
}

/** Names the forbidden edges planted into independent source copies. */
export const STYLE_LOAD_CONTROLS = Object.freeze([
	{ file: 'src/styles/_tokens.scss', statement: '@use', target: '../bootstrap/tokens' },
	{ file: 'src/styles/_tokens.scss', statement: '@forward', target: '../bootstrap/mixins' },
	{
		file: 'src/bootstrap/components/_index.scss',
		statement: '@use',
		target: '../../styles/mixins',
	},
])

/** Isolates each Sass load statement form in both crossing directions. */
export const STYLE_LOAD_EDGES = Object.freeze([
	{
		file: 'src/styles/index.scss',
		text: "@use '../bootstrap/tokens';",
		statement: '@use',
		target: '../bootstrap/tokens',
	},
	{
		file: 'src/styles/index.scss',
		text: "@forward '../bootstrap/mixins';",
		statement: '@forward',
		target: '../bootstrap/mixins',
	},
	{
		file: 'src/styles/index.scss',
		text: "@import '../bootstrap/reset';",
		statement: '@import',
		target: '../bootstrap/reset',
	},
	{
		file: 'src/styles/index.scss',
		text: "@include meta.load-css('../bootstrap/components');",
		statement: 'meta.load-css()',
		target: '../bootstrap/components',
	},
	{
		file: 'src/bootstrap/index.scss',
		text: "@use '../styles/tokens';",
		statement: '@use',
		target: '../styles/tokens',
	},
])

/**
 * Infers a workspace path key's styles face after collapsing dot segments.
 * @param path - A slash-separated workspace path key.
 * @returns The styles face, or undefined outside the styles population.
 * @example
 * inferStyleFace('src/styles/../bootstrap/tokens') // 'bootstrap'
 */
export function inferStyleFace(path: string): string | undefined {
	const segments: string[] = []
	for (const segment of path.split('/')) {
		if (segment === '..') segments.pop()
		else if (segment !== '.' && segment !== '') segments.push(segment)
	}
	const face = segments[1]
	return segments[0] === 'src' &&
		face !== undefined &&
		['bootstrap', 'styles', 'onehalf', 'highcontrast'].includes(face)
		? face
		: undefined
}

/**
 * Scans literal Sass loads for forbidden crossings between styles faces.
 * @param files - Workspace path keys and unchanged source text.
 * @returns Every crossing load, sorted by file and line.
 * @example
 * scanStyleLoads(new Map([['src/styles/index.scss', "@use '../bootstrap/tokens';"]]))[0]?.target // '../bootstrap/tokens'
 */
export function scanStyleLoads(files: ReadonlyMap<string, string>): readonly StyleLoad[] {
	const violations: StyleLoad[] = []
	for (const [file, text] of files) {
		const face = inferStyleFace(file)
		if (face === undefined || !file.endsWith('.scss')) continue
		// Preserve offsets and quoted comment markers so diagnostics refer to the original text.
		const source = text.replace(
			/'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|`(?:\\[\s\S]|[^`\\])*`|\/\*[\s\S]*?\*\/|url\(\s*[^'"\s)]*\)|\/\/[^\r\n]*/gu,
			(fragment) => (fragment.startsWith('/') ? fragment.replace(/[^\r\n]/gu, ' ') : fragment),
		)
		const quoted = String.raw`(?:'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|\x60(?:\\[\s\S]|[^\x60\\])*\x60)`
		const pattern = String.raw`@import\b\s*(?<imports>(?:${quoted}|[^;])*)|(?<statement>@(?:use|forward)\b|\bmeta\.load-css\s*\()\s*(?:\$url\s*:\s*)?(?<targets>${quoted})|${quoted}`
		for (const match of source.matchAll(new RegExp(pattern, 'gu'))) {
			const targets = match.groups?.imports ?? match.groups?.targets
			const statement =
				match.groups?.imports !== undefined
					? '@import'
					: match.groups?.statement?.replace(/\s*\($/u, '()')
			if (statement === undefined || targets === undefined) continue
			for (const literal of targets.matchAll(
				new RegExp(String.raw`${quoted}|url\(\s*(?<url>[^'"\s)]+)\s*\)`, 'gu'),
			)) {
				const target = literal.groups?.url ?? literal[0].slice(1, -1)
				if (!/^\.\.?\//u.test(target)) continue
				const destination = inferStyleFace(file.slice(0, file.lastIndexOf('/') + 1) + target)
				if (destination === undefined || destination === face) continue
				violations.push({
					file,
					line: source.slice(0, match.index).split(/\r\n|\n/u).length,
					statement,
					target,
				})
			}
		}
	}
	return violations.sort(
		(left, right) => left.file.localeCompare(right.file) || left.line - right.line,
	)
}

/** Records a window listener that a signal removes, at its source location. */
export interface SignalListener {
	readonly file: string
	readonly line: number
	readonly event: string
}

/** Names the window events whose user listeners the Vitest browser error catcher counts. */
export const SIGNAL_LISTENER_EVENTS: readonly string[] = Object.freeze([
	'error',
	'unhandledrejection',
])

/** Names the files the signal listener scan must read for its refusal to cover the test tree. */
export const SIGNAL_LISTENER_POPULATION = Object.freeze([
	'tests/setupBrowser.ts',
	'tests/app/browser/integration.test.ts',
	'tests/src/browser/Veneer.test.ts',
	'tests/src/browser/plugins.test.ts',
	'tests/src/browser/bootstrap/BootstrapDropdown.test.ts',
])

/** Isolates each listener form the signal scan must report or must leave alone, with the lines it reports. */
export const SIGNAL_LISTENER_FORMS = Object.freeze([
	{
		name: 'a signal option on a window error listener',
		text: "window.addEventListener('error', record, { signal: lifetime.signal })",
		lines: [1],
	},
	{
		name: 'a shorthand signal on an unhandled rejection listener',
		text: "realm.addEventListener('unhandledrejection', record, { signal })",
		lines: [1],
	},
	{
		name: 'a double-quoted event name',
		text: 'realm.addEventListener("error", record, { signal })',
		lines: [1],
	},
	{
		name: 'a multi-line call reported at its method line',
		text: [
			'const first = 1',
			'requireValue(frame.contentWindow).addEventListener(',
			"\t'error',",
			'\t(event) => record(event.error),',
			'\t{ capture: true, signal: controller.signal },',
			')',
		].join('\n'),
		lines: [2],
	},
	{
		name: 'an optional-chained receiver',
		text: "owner.defaultView?.addEventListener('error', record, { signal })",
		lines: [1],
	},
	{
		name: 'two listeners in one source',
		text: [
			"window.addEventListener('error', record, { signal })",
			'const between = 1',
			"window.addEventListener('unhandledrejection', record, { signal })",
		].join('\n'),
		lines: [1, 3],
	},
	{
		name: 'a capture option without a signal',
		text: "window.addEventListener('error', record, { capture: true })",
		lines: [],
	},
	{
		name: 'a listener without options',
		text: "window.addEventListener('error', record)",
		lines: [],
	},
	{
		name: 'a signal on an event the catcher does not count',
		text: "window.addEventListener('click', record, { signal })",
		lines: [],
	},
	{
		name: 'a signal read inside the handler',
		text: "window.addEventListener('error', (event) => record(event.signal), { capture: true })",
		lines: [],
	},
	{
		name: 'a line comment',
		text: "// window.addEventListener('error', record, { signal })",
		lines: [],
	},
	{
		name: 'a block comment',
		text: "/* window.addEventListener('error', record, { signal }) */",
		lines: [],
	},
	{
		name: 'a quoted string',
		text: 'const text = "window.addEventListener(\'error\', record, { signal })"',
		lines: [],
	},
])

/**
 * Scans test sources for a window `error` or `unhandledrejection` listener that a signal removes.
 * @param files - Workspace path keys and unchanged source text.
 * @returns Every such listener at the line of its `addEventListener` call, in file then source order.
 * @remarks The Vitest browser error catcher decrements its user listener count only inside `removeEventListener`, so a removal through an `AbortSignal` leaves the count above zero and later uncaught errors are logged instead of failed. The scan reads literal event names and a literal `signal` option, and ignores comments and string contents.
 * @example
 * scanSignalListeners(new Map([['a.ts', "window.addEventListener('error', record, { signal })"]]))[0]?.line // 1
 */
export function scanSignalListeners(files: ReadonlyMap<string, string>): readonly SignalListener[] {
	const found: SignalListener[] = []
	for (const [file, source] of files) {
		const scanner = new CaseScanner(source)
		for (const head of scanner.tokens()) {
			if (head.text !== 'addEventListener' || scanner.previous !== '.') continue
			const open = readCaseToken(source, head.end, head.text)
			const close = open.text === '(' ? scanCaseGroup(source, open.start) : undefined
			const event = readCaseToken(source, open.end, open.text)
			if (
				close === undefined ||
				event.title === undefined ||
				!SIGNAL_LISTENER_EVENTS.includes(event.title)
			)
				continue
			const options = new CaseScanner(source.slice(0, close), event.end, event.text)
			for (const token of options.tokens()) {
				const after = readCaseToken(source, token.end, token.text).text
				if (
					token.text === 'signal' &&
					(options.previous === '{' || options.previous === ',') &&
					(after === ':' || after === ',' || after === '}')
				) {
					found.push({
						file,
						line: source.slice(0, head.start).split(/\r\n?|\n/u).length,
						event: event.title,
					})
					break
				}
			}
		}
	}
	return found
}

/** Carries a Bootstrap JavaScript write citation and its optional literal binding. */
export interface EngineSite {
	readonly file: string
	readonly line: number
	readonly text: string
	readonly source?: { readonly file: string; readonly line: number }
}

/** Carries a fixed class name and the operation witnessed by its citations. */
export interface EngineWrite {
	readonly name: string
	readonly operation: 'add' | 'remove' | 'toggle' | 'assign'
	readonly sites: readonly EngineSite[]
	/** Records an engine name absent from the pinned sheet when false. */
	readonly declared?: boolean
}

/** Pins Bootstrap's engine writes to a version and the SHA-256 of each cited file. */
export interface EngineRecord {
	readonly version: string
	readonly files: Readonly<Record<string, string>>
	readonly writes: readonly EngineWrite[]
}

/** Carries a declared selector class, its category, and every declaring rule's region. */
export interface InventoryClass {
	readonly name: string
	readonly category: 'components' | 'utilities' | 'modifiers' | 'composables'
	readonly sites: ReadonlyArray<InventorySite & { readonly region: string }>
}

/** Supplies handwritten engine evidence for category and guard proofs. */
export const ENGINE_SAMPLE: EngineRecord = Object.freeze<EngineRecord>({
	version: 'sample',
	files: { 'node_modules/bootstrap/js/src/sample.js': '0'.repeat(64) },
	writes: ['root', 'state'].map((name) => ({
		name,
		operation: 'add',
		sites: [
			{
				file: 'node_modules/bootstrap/js/src/sample.js',
				line: 1,
				text: `element.classList.add('${name}')`,
			},
		],
	})),
})

/**
 * Checks the shape and citation pins of an engine fixture without reading files.
 * @param value - The candidate fixture.
 * @returns True if the record has valid writes and pinned citation paths; false otherwise.
 * @example
 * ```ts
 * isEngineRecord({}) // false
 * ```
 */
export const isEngineRecord: Guard<EngineRecord> = whereOf(
	recordOf({
		version: isString,
		files: whereOf(isRecord, (files): files is Record<string, string> =>
			Object.entries(files).every(
				([path, digest]) =>
					/^node_modules\/bootstrap\/js\/src\/(?:[\w-]+\/)*[\w-]+\.js$/u.test(path) &&
					isString(digest) &&
					/^[a-f0-9]{64}$/u.test(digest),
			),
		),
		writes: arrayOf(
			recordOf(
				{
					name: whereOf(isString, (name) => name.length > 0 && !/\s/u.test(name)),
					operation: whereOf(
						isString,
						(operation): operation is EngineWrite['operation'] =>
							operation === 'add' ||
							operation === 'remove' ||
							operation === 'toggle' ||
							operation === 'assign',
					),
					declared: isBoolean,
					sites: whereOf(
						arrayOf(
							recordOf(
								{
									file: isString,
									line: whereOf(isSafeInteger, (line) => line > 0),
									text: whereOf(isString, (text) => text.length > 0 && text === text.trim()),
									source: recordOf({
										file: isString,
										line: whereOf(isSafeInteger, (line) => line > 0),
									}),
								},
								['source'],
							),
						),
						(sites) => sites.length > 0,
					),
				},
				['declared'],
			),
		),
	}),
	(record) =>
		new Set(record.writes.map(({ name }) => name)).size === record.writes.length &&
		record.writes.every(({ sites }) =>
			sites.every(
				(site) =>
					Object.hasOwn(record.files, site.file) &&
					(site.source === undefined || Object.hasOwn(record.files, site.source.file)),
			),
		),
)

/** Names each built face's layer ownership from guide § Styles sheet and § Composition. */
export const SHEET_LAYERS: ReadonlyArray<readonly string[]> = Object.freeze([
	Object.freeze(['bootstrap']),
	Object.freeze([
		'theme',
		'reset',
		'elements',
		'components',
		'surfaces',
		'composables',
		'modifiers',
		'utilities',
	]),
	Object.freeze(['theme']),
	Object.freeze(['theme']),
	Object.freeze(['theme']),
])

/** Carries a declaration departure with its selector, condition, and reason. */
export interface Departure {
	readonly selector: string
	readonly property: string
	readonly condition: string
	readonly reason: string
}

/** Carries a Bootstrap collision witness and its resolved-style mutation control. */
export interface BootstrapWitness {
	readonly name: string
	readonly selector: string
	readonly widths: readonly number[]
	readonly properties: readonly string[]
	readonly control: string
}

/** Supplies breakpoint and helper collisions whose resolutions the lift preserves. */
export const BOOTSTRAP_WITNESSES: readonly BootstrapWitness[] = Object.freeze([
	{
		name: 'navbar offcanvas resets',
		selector: '.navbar-expand-lg .offcanvas',
		widths: [991, 992],
		properties: [
			'position',
			'z-index',
			'width',
			'height',
			'visibility',
			'background-color',
			'border-top-width',
			'transform',
		],
		control: '.navbar-expand-lg .offcanvas { position: relative !important }',
	},
	{
		name: 'navbar collapse',
		selector: '.navbar-expand-lg .navbar-collapse',
		widths: [991, 992],
		properties: ['display', 'flex-basis'],
		control: '.navbar-expand-lg .navbar-collapse { display: grid !important }',
	},
	{
		name: 'responsive offcanvas background',
		selector: '.offcanvas-sm',
		widths: [575, 576],
		properties: ['background-color'],
		control: '.offcanvas-sm { background-color: red !important }',
	},
	{
		name: 'hidden helper and display utility',
		selector: '.visually-hidden.d-block',
		widths: [992],
		properties: ['display', 'position', 'width', 'height', 'overflow', 'clip'],
		control: '.visually-hidden.d-block { display: none !important }',
	},
	{
		name: 'text background helper and color utility',
		selector: '.text-bg-primary.text-white',
		widths: [992],
		properties: ['color'],
		control: '.text-bg-primary.text-white { color: red !important }',
	},
])

/** Creates the family predicates shared by the Node coverage proof and browser ledgers.
 * @returns Predicates keyed by the proof file that owns each departure.
 */
export function createDepartureFamilies(): Readonly<
	Record<string, (row: EngineDeparture) => boolean>
> {
	return Object.freeze(
		Object.fromEntries(
			[
				'bootstrap/BootstrapAlert',
				'bootstrap/BootstrapBackdrop',
				'bootstrap/BootstrapButton',
				'bootstrap/BootstrapCarousel',
				'bootstrap/BootstrapCollapse',
				'bootstrap/BootstrapDropdown',
				'Veneer',
				'helpers',
				'integration',
				'bootstrap/BootstrapLock',
				'bootstrap/BootstrapOffcanvas',
				'bootstrap/BootstrapModal',
				'bootstrap/BootstrapPlacement',
				'bootstrap/BootstrapScrollspy',
				'bootstrap/BootstrapSwipe',
				'bootstrap/BootstrapTab',
				'bootstrap/BootstrapPopover',
				'bootstrap/BootstrapTooltip',
				'bootstrap/BootstrapToast',
			].map((file) => [
				file.slice(file.lastIndexOf('/') + 1),
				(row: EngineDeparture) => row.proof.startsWith(`${file}.test.ts:`),
			]),
		),
	)
}

/** Matches a guide's case title against the consuming test's expanded title.
 * @param row - Departure whose Proof cell names a file and case.
 * @param title - Running test title after parameter expansion.
 * @returns True if the case's literal prefix names the consumer; false otherwise.
 */
export function matchesDepartureProof(row: EngineDeparture, title: string): boolean {
	const proof = row.proof.split('.test.ts: ')[1]
	const prefix = proof?.split(/%[sdifjoO#]|\$[\w#]/u)[0]?.trimEnd()
	return Boolean(prefix && title.startsWith(prefix))
}

/** Carries a proven browser transcript departure and its evidence. */
export interface EngineDeparture {
	readonly scenario: string
	readonly path: string
	readonly bootstrap: string
	readonly engine: string
	readonly reason: string
	readonly proof: string
}

/**
 * Reads the departure table under the named guide heading.
 * @param markdown - The complete guide or a fixture carrying the same table.
 * @param section - The exact heading text, without Markdown heading markers.
 * @param label - The table named in row errors. Default: Bootstrap departure table.
 * @returns Recorded rows in table order, or an empty collection for the baseline table.
 * @throws Thrown when the heading, table columns, separator, or a complete row is missing.
 * @remarks Cells use the guide's pipe-delimited table form without escaped pipes.
 * @example
 * ```ts
 * readDepartures('## Departures\n\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |', 'Departures') // []
 * ```
 */
export function readDepartures(
	markdown: string,
	section: 'Engine departures',
	label?: string,
): readonly EngineDeparture[]
export function readDepartures(
	markdown: string,
	section: 'Departures',
	label?: string,
): readonly Departure[]
export function readDepartures(
	markdown: string,
	section: string,
	label?: string,
): readonly Departure[] | readonly EngineDeparture[]
export function readDepartures(
	markdown: string,
	section: string,
	label = 'Bootstrap departure table',
): readonly Departure[] | readonly EngineDeparture[] {
	const columns =
		section === 'Engine departures'
			? ['Scenario', 'Path', 'Bootstrap', 'Engine', 'Reason', 'Proof']
			: ['Selector', 'Property', 'Condition', 'Reason']
	const rows = readGuideRows(markdown, section, columns, label)
	if (section === 'Engine departures')
		return rows.map((row) => ({
			scenario: requireValue(row[0]),
			path: requireValue(row[1]),
			bootstrap: requireValue(row[2]),
			engine: requireValue(row[3]),
			reason: requireValue(row[4]),
			proof: requireValue(row[5]),
		}))
	return rows.map((row) => {
		return {
			selector: requireValue(row[0]),
			property: requireValue(row[1]),
			condition: requireValue(row[2]),
			reason: requireValue(row[3]),
		}
	})
}

/** Carries a declaration occurrence from the committed Bootstrap inventory JSON format. */
export interface InventoryDeclaration {
	readonly property: string
	readonly value: string
	readonly important: boolean
}

/** Carries a style or frame rule from the committed Bootstrap inventory JSON format. */
export interface InventoryRule {
	readonly kind: 'rule'
	readonly line: number
	readonly selector: string
	readonly declarations: readonly InventoryDeclaration[]
}

/** Carries a grouping node from the committed Bootstrap inventory JSON format. */
export interface InventoryGroup {
	readonly kind: 'group'
	readonly line: number
	readonly name: string
	readonly params: string
	readonly nodes: readonly InventoryNode[]
}

/** Carries an animation from the committed Bootstrap inventory JSON format. */
export interface InventoryKeyframes {
	readonly kind: 'keyframes'
	readonly line: number
	readonly name: string
	readonly frames: readonly InventoryRule[]
}

/** Carries verbatim comment text from the committed Bootstrap inventory JSON format. */
export interface InventoryComment {
	readonly kind: 'comment'
	readonly line: number
	readonly text: string
}

/** Carries verbatim statement text from the committed Bootstrap inventory JSON format. */
export interface InventoryStatement {
	readonly kind: 'statement'
	readonly line: number
	readonly text: string
}

/** Represents an ordered node in the committed Bootstrap inventory JSON format. */
export type InventoryNode =
	| InventoryRule
	| InventoryGroup
	| InventoryKeyframes
	| InventoryComment
	| InventoryStatement

/** Carries the four region fields of the committed Bootstrap inventory JSON format. */
export interface InventoryRegion {
	readonly partial: string
	readonly firstLine: number
	readonly lastLine: number
	readonly important: number
}

/** Describes the committed Bootstrap inventory JSON format, including its source pin. */
export interface InventoryRecord {
	readonly source: string
	readonly version: string
	readonly digest: string
	readonly bytes: number
	readonly lines: number
	readonly generated: string
	readonly census: { readonly rules: number; readonly important: number }
	readonly regions: readonly InventoryRegion[]
	readonly nodes: readonly InventoryNode[]
}

/** Carries a declaration's inventory selector, ancestor headers, and source line. */
export interface InventorySite {
	readonly selector: string
	readonly context: readonly string[]
	readonly line: number
}

/** Carries an important declaration occurrence and its inventory site. */
export interface InventoryImportant extends InventorySite {
	readonly property: string
	readonly value: string
}

/** Carries a declared Bootstrap name and every occurrence's inventory site. */
export interface InventoryName {
	readonly name: string
	readonly sites: readonly InventorySite[]
}

/** Supplies every inventory node variant, duplicate declarations, and root exclusion controls. */
export const INVENTORY_SAMPLE: InventoryRecord = Object.freeze<InventoryRecord>({
	source: 'sample.css',
	version: 'sample',
	digest: '0'.repeat(64),
	bytes: 0,
	lines: 30,
	generated: '2026-10-01',
	census: { rules: 4, important: 3 },
	regions: [{ partial: 'sample', firstLine: 1, lastLine: 30, important: 3 }],
	nodes: [
		{ kind: 'statement', line: 1, text: '@charset "UTF-8";' },
		{ kind: 'comment', line: 2, text: '/*! sample */' },
		{
			kind: 'rule',
			line: 3,
			selector: ':root, [data-bs-theme="light"]',
			declarations: [
				{ property: '--bs-zeta', value: '', important: false },
				{ property: '--bs-alpha', value: 'red', important: true },
				{ property: '--bs-alpha', value: 'blue', important: true },
				{ property: '--other', value: '1', important: false },
			],
		},
		{
			kind: 'rule',
			line: 9,
			selector: "[data-bs-theme='dark']",
			declarations: [{ property: '--bs-dark', value: '1', important: false }],
		},
		{
			kind: 'rule',
			line: 12,
			selector: '[data-bs-theme=dark] .child',
			declarations: [{ property: '--bs-child', value: '1', important: false }],
		},
		{
			kind: 'group',
			line: 15,
			name: 'media',
			params: '(min-width: 10px)',
			nodes: [
				{
					kind: 'rule',
					line: 16,
					selector: ':root',
					declarations: [{ property: '--bs-conditional', value: '1', important: false }],
				},
				{
					kind: 'keyframes',
					line: 19,
					name: 'pulse',
					frames: [
						{
							kind: 'rule',
							line: 20,
							selector: 'from',
							declarations: [{ property: 'opacity', value: '0', important: true }],
						},
					],
				},
			],
		},
	],
})

/** Admits a count the inventory carries: a safe integer of zero or more. */
const isInventoryCount: Guard<number> = whereOf(isSafeInteger, (count) => count >= 0)

/** Admits a one-based line the inventory carries: a safe integer of one or more. */
const isInventoryLine: Guard<number> = whereOf(isSafeInteger, (line) => line >= 1)

/** Admits a style or frame rule's own fields; its declarations are checked whole. */
const isInventoryRuleShape = recordOf({
	kind: literalOf('rule'),
	line: isInventoryLine,
	selector: isString,
	declarations: arrayOf(recordOf({ property: isString, value: isString, important: isBoolean })),
})

/** Admits a comment or statement node's own fields. */
const isInventoryTextShape = recordOf({
	kind: literalOf('comment', 'statement'),
	line: isInventoryLine,
	text: isString,
})

/** Admits a group node's own fields; its children are walked by the caller. */
const isInventoryGroupShape = recordOf({
	kind: literalOf('group'),
	line: isInventoryLine,
	name: isString,
	params: isString,
	nodes: isArray,
})

/** Admits a keyframes node's own fields; its frames are walked by the caller. */
const isInventoryKeyframesShape = recordOf({
	kind: literalOf('keyframes'),
	line: isInventoryLine,
	name: isString,
	frames: arrayOf(isInventoryRuleShape),
})

/**
 * Reads the children one inventory node asks the walk to visit next.
 * @param node - The candidate node.
 * @param lines - The line count the inventory declares; a node past it is refused.
 * @returns The node's children, none for a leaf, or `undefined` when the node is malformed.
 */
function readInventoryChildren(node: unknown, lines: number): readonly unknown[] | undefined {
	if (isInventoryRuleShape(node) || isInventoryTextShape(node))
		return node.line <= lines ? [] : undefined
	if (isInventoryGroupShape(node)) return node.line <= lines ? node.nodes : undefined
	if (isInventoryKeyframesShape(node)) return node.line <= lines ? node.frames : undefined
	return undefined
}

/**
 * Checks whether an unknown value has the complete inventory JSON shape.
 * @param value - The candidate record.
 * @returns True if every metadata field and node is valid; false otherwise.
 * @remarks Rejects cyclic or aliased node trees and contains hostile property access. Pin identity is checked by the Node loader.
 * @example
 * ```ts
 * isInventoryRecord(undefined) // false
 * ```
 */
export const isInventoryRecord: Guard<InventoryRecord> = whereOf(
	recordOf({
		source: isString,
		version: isString,
		digest: whereOf(isString, (digest) => /^[a-f0-9]{64}$/u.test(digest)),
		generated: isString,
		bytes: isInventoryCount,
		lines: isInventoryLine,
		census: recordOf({ rules: isInventoryCount, important: isInventoryCount }),
		regions: arrayOf(
			recordOf({
				partial: isString,
				firstLine: isInventoryLine,
				lastLine: isInventoryLine,
				important: isInventoryCount,
			}),
		),
		nodes: isArray,
	}),
	(value): value is InventoryRecord => {
		for (const region of value.regions) {
			if (region.lastLine < region.firstLine || region.lastLine > value.lines) return false
		}
		const queue: unknown[] = [...value.nodes]
		const seen = new Set<unknown>()
		while (queue.length > 0) {
			const node = queue.pop()
			if (seen.has(node)) return false
			seen.add(node)
			const children = readInventoryChildren(node, value.lines)
			if (children === undefined) return false
			for (const child of children) queue.push(child)
		}
		return true
	},
)

/**
 * Collects inventory rules and keyframe steps with their ordered ancestor headers.
 * @param record - The validated inventory.
 * @returns Rules in depth-first source order, including duplicate occurrences.
 * @example
 * ```ts
 * collectInventoryRules({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryRules(
	record: InventoryRecord,
): ReadonlyArray<{ readonly rule: InventoryRule; readonly context: readonly string[] }> {
	const queue: Array<{ readonly node: InventoryNode; readonly context: readonly string[] }> =
		record.nodes.map((node) => ({ node, context: [] })).reverse()
	const rules: Array<{ readonly rule: InventoryRule; readonly context: readonly string[] }> = []
	while (queue.length > 0) {
		const { node, context } = requireValue(queue.pop())
		if (node.kind === 'rule') rules.push({ rule: node, context })
		else if (node.kind === 'group' || node.kind === 'keyframes') {
			const children = node.kind === 'group' ? node.nodes : node.frames
			const header =
				node.kind === 'group' ? `@${node.name} ${node.params}` : `@keyframes ${node.name}`
			for (const child of [...children].reverse())
				queue.push({ node: child, context: [...context, header] })
		}
	}
	return rules
}

/**
 * Collects every important inventory declaration with its source site.
 * @param record - The validated inventory.
 * @returns Important occurrences in source order, retaining duplicate properties.
 * @example
 * ```ts
 * collectInventoryImportant({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryImportant(record: InventoryRecord): readonly InventoryImportant[] {
	return collectInventoryRules(record).flatMap(({ rule, context }) =>
		rule.declarations
			.filter((declaration) => declaration.important)
			.map(({ property, value }) => ({
				selector: rule.selector,
				context,
				line: rule.line,
				property,
				value,
			})),
	)
}

/**
 * Collects declared Bootstrap custom-property names and their occurrence sites.
 * @param record - The validated inventory.
 * @returns Sorted unique names with sites in source order.
 * @example
 * ```ts
 * collectInventoryNames({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryNames(record: InventoryRecord): readonly InventoryName[] {
	const names = new Map<string, InventorySite[]>()
	for (const { rule, context } of collectInventoryRules(record)) {
		for (const { property } of rule.declarations) {
			if (!property.startsWith('--bs-')) continue
			const sites = names.get(property) ?? []
			sites.push({ selector: rule.selector, context, line: rule.line })
			names.set(property, sites)
		}
	}
	return [...names.keys()].sort().map((name) => ({ name, sites: requireValue(names.get(name)) }))
}

/**
 * Checks whether every selector is a bare Bootstrap root or theme selector.
 * @param selector - The selector field from an inventory or CSSOM rule.
 * @returns True if the entire list selects only roots or bare theme attributes; false otherwise.
 * @example
 * ```ts
 * matchesBootstrapRoot(':root, [data-bs-theme="dark"]') // true
 * ```
 */
export function matchesBootstrapRoot(selector: string): boolean {
	return selector
		.split(',')
		.every((part) =>
			/^(?::root|\[data-bs-theme=(?:[\w-]+|"[\w-]+"|'[\w-]+')\])$/u.test(part.trim()),
		)
}

/**
 * Collects Bootstrap names declared by unconditional top-level root or theme rules.
 * @param record - The validated inventory.
 * @returns Sorted unique root names.
 * @throws Thrown when no qualifying root rule exists.
 * @example
 * ```ts
 * collectInventoryRootNames(record)
 * ```
 */
export function collectInventoryRootNames(record: InventoryRecord): readonly string[] {
	const roots = record.nodes.filter(
		(node): node is InventoryRule => node.kind === 'rule' && matchesBootstrapRoot(node.selector),
	)
	if (roots.length === 0) throw new Error('The inventory has no top-level Bootstrap root rule')
	return [
		...new Set(
			roots.flatMap((rule) =>
				rule.declarations
					.filter(({ property }) => property.startsWith('--bs-'))
					.map(({ property }) => property),
			),
		),
	].sort()
}

/** Names the cascade layers in their shared order. */
export const LAYER_ORDER = Object.freeze([
	'reset',
	'bootstrap',
	'theme',
	'elements',
	'components',
	'surfaces',
	'composables',
	'modifiers',
	'utilities',
] as const)

/** Declares the shared cascade order used to check each compiled sheet. */
export const LAYER_STATEMENT = `@layer ${LAYER_ORDER.join(', ')};`

/**
 * Removes the one `@charset "UTF-8";` line Sass emits first when a sheet carries non-ASCII text.
 * @param css - Compiled CSS text.
 * @returns The text without that leading line; the input unchanged when it carries none.
 * @example
 * ```ts
 * stripCharset('@charset "UTF-8";\n@layer a;') // '@layer a;'
 * ```
 */
export function stripCharset(css: string): string {
	return css.replace(/^@charset "UTF-8";\r?\n/u, '')
}

/** Plants an unused layer emitter that changes source policy without changing compiled CSS. */
export const BOOTSTRAP_LAYER_CONTROL =
	'\n@mixin misplaced-layer { @layer foreign { .x { color: red } } }\n'

/**
 * Finds Bootstrap partials that bypass the centralized layer and importance emitters.
 * @param sources - Sass source text keyed by slash-separated file path.
 * @returns The paths with forbidden literals, excluding mixins and the conditional token order.
 * @remarks An escaped identifier (including a CSS escape for the flag's first letter), an interpolated flag, and an unquoted flag are beyond this textual source guard. The placement case in tests/src/bootstrap/index.test.ts refuses an important declaration inside the built sheet's layer.
 * @example
 * ```ts
 * scanBootstrapSources({ 'components/_button.scss': '.btn { color: red !important; }' })
 * // ['components/_button.scss']
 * ```
 */
export function scanBootstrapSources(sources: Readonly<Record<string, string>>): readonly string[] {
	return Object.entries(sources)
		.filter(([path, text]) => {
			if (/(?:^|\/)_mixins\.scss$/u.test(path)) return false
			const checked = /(?:^|\/)_tokens\.scss$/u.test(path)
				? text.replace(new RegExp(`@if\\s+\\$layered\\s*\\{\\s*${LAYER_STATEMENT}\\s*\\}`, 'u'), '')
				: text
			return /!(?:\s|\/\*[\s\S]*?\*\/)*important|@layer\b|@import\b[^;]*\blayer\s*\(/iu.test(
				checked,
			)
		})
		.map(([path]) => path)
}

/**
 * Collects each string leaf and its complete key path from a finite registry tree.
 *
 * @param tree - A string or an acyclic tree of plain groups and strings.
 * @returns The key path and value of every leaf, preserving duplicate values.
 * @throws Thrown when a node is neither a string nor a plain group.
 * @example
 * ```ts
 * collectLeaves({ primary: { base: '--bs-primary' } })
 * // [[['primary', 'base'], '--bs-primary']]
 * ```
 */
export function collectLeaves(tree: unknown): ReadonlyArray<readonly [readonly string[], string]> {
	const queue: Array<[readonly string[], unknown]> = [[[], tree]]
	const leaves: Array<readonly [readonly string[], string]> = []
	while (queue.length > 0) {
		const [path, value] = requireValue(queue.pop())
		if (isString(value)) leaves.push([path, value])
		else if (isRecord(value)) {
			for (const [key, child] of Object.entries(value).reverse()) {
				queue.push([[...path, key], child])
			}
		} else throw new Error('The registry contains a value that is not a token or group')
	}
	return leaves
}

/** Supplies category branches, compound-only membership, and nested rule-line attribution. */
export const CLASS_SAMPLE: InventoryRecord = Object.freeze<InventoryRecord>({
	...INVENTORY_SAMPLE,
	regions: [
		{ partial: 'scss/_sample.scss', firstLine: 1, lastLine: 20, important: 0 },
		{ partial: 'scss/utilities/_api.scss', firstLine: 21, lastLine: 30, important: 0 },
	],
	nodes: [
		{
			kind: 'rule',
			line: 2,
			selector: '.root',
			declarations: [{ property: 'display', value: 'block', important: false }],
		},
		{
			kind: 'rule',
			line: 3,
			selector: '.root-variant',
			declarations: [{ property: '--tone', value: 'red', important: false }],
		},
		{
			kind: 'rule',
			line: 4,
			selector: '.tint',
			declarations: [{ property: '--tone', value: 'blue', important: false }],
		},
		{
			kind: 'rule',
			line: 5,
			selector: '.state',
			declarations: [{ property: 'opacity', value: '1', important: false }],
		},
		{
			kind: 'rule',
			line: 6,
			selector: '.isolated.compound',
			declarations: [{ property: 'color', value: 'var(--tone)', important: false }],
		},
		{
			kind: 'group',
			line: 8,
			name: 'media',
			params: 'print',
			nodes: [
				{
					kind: 'group',
					line: 9,
					name: 'supports',
					params: '(display: grid)',
					nodes: [
						{
							kind: 'rule',
							line: 24,
							selector: '.utility',
							declarations: [{ property: 'display', value: 'grid', important: false }],
						},
					],
				},
				{
					kind: 'keyframes',
					line: 10,
					name: 'pulse',
					frames: [
						{
							kind: 'rule',
							line: 11,
							selector: '.frame-control',
							declarations: [{ property: 'opacity', value: '0', important: false }],
						},
					],
				},
			],
		},
	],
})

/** Supplies independently declared category readings for the handwritten inventory. */
export const CLASS_EXPECTATIONS: ReadonlyArray<readonly [string, InventoryClass['category']]> =
	Object.freeze([
		['compound', 'components'],
		['isolated', 'components'],
		['root', 'components'],
		['root-variant', 'components'],
		['state', 'composables'],
		['tint', 'modifiers'],
		['utility', 'utilities'],
	])

/** Supplies a nested sheet with compound names and an animation whose name is excluded. */
export const CLASS_SHEET_SAMPLE =
	'@layer outer { .root.compound { color: red; & .nested { color: blue } } @layer inner { @media print { @supports (display: grid) { .deep:not(.state) { display: grid } } } } @keyframes frame-control { from { opacity: 0 } to { opacity: 1 } } }'

/** Supplies the class names declared by the nested sheet sample. */
export const CLASS_SHEET_NAMES: readonly string[] = Object.freeze([
	'compound',
	'deep',
	'nested',
	'root',
	'state',
])

/**
 * Joins a registry path while dropping only its terminal base marker.
 * @param path - The key segments of a leaf.
 * @returns The hyphenated class or token suffix.
 * @example
 * ```ts
 * joinKeys(['lh', 'base', 'base']) // 'lh-base'
 * ```
 */
export function joinKeys(path: readonly string[]): string {
	return (path.at(-1) === 'base' ? path.slice(0, -1) : path).join('-')
}

/**
 * Collects canonical registry paths for the names of one category.
 * @param names - The unique class names in that category.
 * @returns Key paths paired with their names, sorted by name's code units.
 * @throws Thrown when names collide, contain empty segments, or require a leaf beside a group.
 * @example
 * ```ts
 * collectPaths(['btn', 'btn-primary']) // [[['btn', 'base'], 'btn'], [['btn', 'primary'], 'btn-primary']]
 * ```
 */
export function collectPaths(
	names: readonly string[],
): ReadonlyArray<readonly [readonly string[], string]> {
	const members = new Set(names)
	if (members.size !== names.length) throw new Error('Registry path collision: duplicate name')
	const paths: Array<readonly [readonly string[], string]> = []
	for (const name of [...names].sort()) {
		const path = name.split('-')
		if (path.some((segment) => segment.length === 0))
			throw new Error(`Empty registry segment: ${name}`)
		if (members.has(`${name}-base`)) throw new Error(`Registry leaf/group conflict: ${name}`)
		if (path.at(-1) === 'base' || names.some((other) => other.startsWith(`${name}-`)))
			path.push('base')
		for (const [previous] of paths) {
			if (
				previous
					.slice(0, Math.min(previous.length, path.length))
					.every((key, index) => key === path[index])
			)
				throw new Error(`Registry path collision or leaf/group conflict: ${name}`)
		}
		paths.push([path, name])
	}
	return paths
}

/**
 * Collects fixed class literals reached by a Bootstrap write expression.
 * @param expression - The arguments of a classList write or its local alias expression.
 * @param source - The complete JavaScript file supplying constant and local alias declarations.
 * @returns Unique literal names reached through the bounded constant and ternary-alias reading.
 * @remarks Reads quoted literals, CLASS_NAME constants, and const aliases; caller-configured token lists have no fixed reading.
 * @example
 * ```ts
 * collectEngineLiterals('CLASS_NAME_SHOW', "const CLASS_NAME_SHOW = 'show'") // ['show']
 * ```
 */
export function collectEngineLiterals(expression: string, source: string): readonly string[] {
	const names = new Set<string>()
	const queue = [expression]
	const seen = new Set<string>()
	while (queue.length > 0) {
		const current = requireValue(queue.pop())
		if (seen.has(current)) continue
		seen.add(current)
		for (const literal of current.matchAll(/'([\w-]+)'/gu)) names.add(requireValue(literal[1]))
		for (const identifier of current.matchAll(/\b[A-Za-z_]\w*\b/gu)) {
			const name = requireValue(identifier[0])
			const declaration = new RegExp(`^\\s*const ${name} = ([^\\r\\n]+)`, 'mu').exec(source)?.[1]
			if (
				declaration !== undefined &&
				(name.startsWith('CLASS_NAME_') || declaration.includes('?'))
			)
				queue.push(declaration.replace(/\s*\/\/.*$/u, ''))
		}
	}
	return [...names].sort()
}

/**
 * Scans engine citations and the fixed-literal write census against supplied source text.
 * @param record - The guarded engine fixture.
 * @param sources - JavaScript source text keyed by workspace-relative file path.
 * @returns Citation or missing-member diagnostics; an empty collection denotes matching text evidence.
 * @remarks File digests belong to the Node loader. This bounded text proof binds direct literals, constant aliases, backdrop configuration, and the tooltip NAME template.
 * @example
 * ```ts
 * scanEngineEvidence({ version: 'sample', files: {}, writes: [] }, {}) // []
 * ```
 */
export function scanEngineEvidence(
	record: EngineRecord,
	sources: Readonly<Record<string, string>>,
): readonly string[] {
	const issues: string[] = []
	for (const write of record.writes) {
		for (const site of write.sites) {
			const source = sources[site.file] ?? ''
			const line = source.split(/\r\n|\n/u)[site.line - 1]?.trim()
			const label = `${write.name} at ${site.file}:${site.line}`
			if (line !== site.text) issues.push(`Citation text differs: ${label}`)
			const expression =
				line === undefined
					? undefined
					: write.operation === 'assign'
						? /\.className\s*=\s*(.*)$/u.exec(line)?.[1]
						: new RegExp(`\\bclassList\\.${write.operation}\\(([^)]*)\\)`, 'u').exec(line)?.[1]
			if (expression === undefined) {
				issues.push(`Citation carries no ${write.operation} write: ${label}`)
				continue
			}
			const binding =
				site.source === undefined
					? (line ?? '')
					: ((sources[site.source.file] ?? '').split(/\r\n|\n/u)[site.source.line - 1]?.trim() ??
						'')
			const constant = /^const (\w+) = '([\w-]+)'/u.exec(binding)
			const literal = constant?.[2]
			const direct = expression.includes(`'${write.name}'`)
			const named =
				site.source?.file === site.file &&
				literal === write.name &&
				collectEngineLiterals(expression, source).includes(write.name)
			const template =
				expression === '`bs-${this.constructor.NAME}-auto`' &&
				constant?.[1] === 'NAME' &&
				`bs-${literal}-auto` === write.name
			const assigned =
				write.operation === 'assign' &&
				expression === 'this._config.className' &&
				((site.source?.file === site.file && binding === `className: '${write.name}',`) ||
					(literal === write.name &&
						constant?.[1] !== undefined &&
						(sources[site.source?.file ?? ''] ?? '').includes(`className: ${constant[1]},`)))
			if (!direct && !named && !template && !assigned)
				issues.push(`Citation does not bind the name: ${label}`)
		}
	}
	const members = new Set(record.writes.map(({ name }) => name))
	for (const [file, source] of Object.entries(sources)) {
		if (
			/\bclassList\.(?:add|remove|toggle)\(`bs-\$\{this\.constructor\.NAME\}-auto`\)/u.test(source)
		) {
			const owner = /\bclass (\w+) extends /u.exec(source)?.[1]
			const queue = owner === undefined ? [] : [owner]
			const seen = new Set<string>()
			while (queue.length > 0) {
				const parent = requireValue(queue.pop())
				if (seen.has(parent)) continue
				seen.add(parent)
				for (const plugin of Object.values(sources)) {
					const declaration = /\bclass (\w+) extends (\w+)/u.exec(plugin)
					if (declaration?.[1] !== parent) continue
					const name = /^const NAME = '([\w-]+)'/mu.exec(plugin)?.[1]
					if (
						name !== undefined &&
						/static get NAME\(\)\s*\{\s*return NAME\s*\}/u.test(plugin) &&
						!members.has(`bs-${name}-auto`)
					)
						issues.push(`Written literal missing: bs-${name}-auto in ${file}`)
				}
				for (const plugin of Object.values(sources)) {
					const declaration = /\bclass (\w+) extends (\w+)/u.exec(plugin)
					if (declaration?.[2] === parent && declaration[1] !== undefined)
						queue.push(declaration[1])
				}
			}
		}
		if (/\.className\s*=\s*this\._config\.className\b/u.test(source)) {
			const defaults = /\bconst Default = \{([\s\S]*?)\n\}/u.exec(source)?.[1] ?? ''
			const expression = /\bclassName:\s*([^,\r\n}]+)/u.exec(defaults)?.[1] ?? ''
			for (const name of collectEngineLiterals(expression, source))
				if (!members.has(name)) issues.push(`Written literal missing: ${name} in ${file}`)
			const owner = /\bclass (\w+) extends /u.exec(source)?.[1]
			if (owner === undefined) continue
			for (const [caller, text] of Object.entries(sources)) {
				for (const config of text.matchAll(
					new RegExp(`\\bnew ${owner}\\(\\{([\\s\\S]*?)\\}\\)`, 'gu'),
				)) {
					const value = /\bclassName:\s*([^,\r\n}]+)/u.exec(config[1] ?? '')?.[1] ?? ''
					for (const name of collectEngineLiterals(value, text))
						if (!members.has(name)) issues.push(`Written literal missing: ${name} in ${caller}`)
				}
			}
		}
	}
	for (const [file, source] of Object.entries(sources)) {
		const constants = new Set(
			[...source.matchAll(/\bCLASS_NAME_\w+ = '([\w-]+)'/gu)].map((match) =>
				requireValue(match[1]),
			),
		)
		for (const write of source.matchAll(/\bclassList\.(?:add|remove|toggle)\(([^)]*)\)/gu)) {
			for (const name of collectEngineLiterals(requireValue(write[1]), source)) {
				if (constants.has(name) && !members.has(name))
					issues.push(`Written literal missing: ${name} in ${file}`)
			}
		}
	}
	return [...new Set(issues)].sort()
}

/**
 * Classifies every declared selector class from its own rule lines and engine evidence.
 * @param record - The committed inventory or a handwritten inventory sample.
 * @param engine - The digest-pinned engine writes.
 * @returns Unique names sorted by code unit with category and ordered declaring sites.
 * @throws Thrown when a selector cannot be read, a rule has no unique region, or a remaining name crosses the utilities API boundary.
 * @remarks Roots and their variants precede token-only modifiers, engine states, utilities, and remaining components. Animation frames never declare classes.
 * @example
 * ```ts
 * collectInventoryClasses({ ...INVENTORY_SAMPLE, nodes: [] }, { version: 'sample', files: {}, writes: [] }) // []
 * ```
 */
export function collectInventoryClasses(
	record: InventoryRecord,
	engine: EngineRecord,
): readonly InventoryClass[] {
	const entries = new Map<
		string,
		{ sites: Array<InventorySite & { readonly region: string }>; rules: InventoryRule[] }
	>()
	for (const { rule, context } of collectInventoryRules(record)) {
		if (context.some((header) => header.startsWith('@keyframes '))) continue
		const regions = record.regions.filter(
			({ firstLine, lastLine }) => rule.line >= firstLine && rule.line <= lastLine,
		)
		if (regions.length !== 1) throw new Error(`No unique class region at line ${rule.line}`)
		const region = requireValue(regions[0]).partial
		for (const name of collectSelectorClasses(rule.selector)) {
			const entry = entries.get(name) ?? { sites: [], rules: [] }
			entry.sites.push({ selector: rule.selector, context, line: rule.line, region })
			entry.rules.push(rule)
			entries.set(name, entry)
		}
	}
	const names = [...entries.keys()].sort()
	const roots = names.filter((name) => {
		const entry = requireValue(entries.get(name))
		return (
			names.some((other) => other.startsWith(`${name}-`)) &&
			entry.sites.some(({ region }) => region !== 'scss/utilities/_api.scss')
		)
	})
	const writes = new Set(engine.writes.map(({ name }) => name))
	return names.map((name) => {
		const { sites, rules } = requireValue(entries.get(name))
		const utility = sites.some(({ region }) => region === 'scss/utilities/_api.scss')
		if (utility && sites.some(({ region }) => region !== 'scss/utilities/_api.scss'))
			throw new Error(`Mixed class regions: ${name}`)
		const category: InventoryClass['category'] =
			roots.includes(name) ||
			roots.some(
				(root) =>
					name.startsWith(`${root}-`) || (writes.has(name) && name.split('-').includes(root)),
			)
				? 'components'
				: rules.every((rule) =>
							rule.declarations.every(({ property }) => property.startsWith('--')),
					  )
					? 'modifiers'
					: writes.has(name)
						? 'composables'
						: utility
							? 'utilities'
							: 'components'
		return { name, category, sites }
	})
}

/** Carries the indexed rewrites and SHA-256 of the bundled sheet's one Sass pass. */
export interface SassPassRecord {
	readonly digest: string
	readonly pairs: ReadonlyArray<{
		readonly index: number
		readonly before: string
		readonly after: string
	}>
}

/**
 * Checks the durable record of one Sass pass.
 * @param value - The parsed record to validate.
 * @returns True if the digest and indexed text pairs have the required shape; false otherwise.
 * @example
 * ```ts
 * isSassPassRecord({}) // false
 * ```
 */
export const isSassPassRecord: Guard<SassPassRecord> = recordOf({
	digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
	pairs: arrayOf(
		recordOf({
			index: whereOf(isSafeInteger, (value) => value >= 0),
			before: isString,
			after: isString,
		}),
	),
})

/**
 * Collects important declarations whose rule also declares the property at normal priority.
 * @param rules - Inventory rule sites to inspect.
 * @returns Colliding important occurrences in encounter order.
 * @example
 * ```ts
 * collectPriorityCollisions([]) // []
 * ```
 */
export function collectPriorityCollisions(
	rules: ReadonlyArray<{ readonly rule: InventoryRule }>,
): readonly InventoryDeclaration[] {
	return rules.flatMap(({ rule }) =>
		rule.declarations.filter(
			(declaration) =>
				declaration.important &&
				rule.declarations.some(
					(other) => !other.important && other.property === declaration.property,
				),
		),
	)
}

/**
 * Collects repeated property values within each rule and priority.
 * @param rules - Inventory rule sites to inspect.
 * @returns Fallback groups in encounter order, retaining every value.
 * @example
 * ```ts
 * collectFallbackGroups([]) // []
 * ```
 */
export function collectFallbackGroups(
	rules: ReadonlyArray<{ readonly rule: InventoryRule }>,
): ReadonlyArray<{
	readonly selector: string
	readonly property: string
	readonly important: boolean
	readonly values: readonly string[]
}> {
	return rules.flatMap(({ rule }) =>
		rule.declarations.flatMap((declaration, index) => {
			const matches = rule.declarations.filter(
				(other) =>
					other.property === declaration.property && other.important === declaration.important,
			)
			return matches.length > 1 && rule.declarations.indexOf(requireValue(matches[0])) === index
				? [
						{
							selector: rule.selector,
							property: declaration.property,
							important: declaration.important,
							values: matches.map(({ value }) => value),
						},
					]
				: []
		}),
	)
}

/** Reads the existing pipe-table grammar under one exact guide heading.
 * @param markdown - The guide or a real table fixture.
 * @param section - The exact heading text.
 * @param columns - The required ordered column names.
 * @param label - The diagnostic table label.
 * @param literal - If true, retains cell code delimiters; if false, unwraps whole-cell code spans.
 * @returns Complete rows in table order, retaining duplicate cells.
 * @throws Thrown for missing, repeated or malformed tables.
 */
export function readGuideRows(
	markdown: string,
	section: string,
	columns: readonly string[],
	label: string,
	literal = false,
): ReadonlyArray<readonly string[]> {
	const lines = markdown.split(/\r?\n/u)
	const heading = lines.findIndex(
		(line) => /^#{1,6}\s/u.test(line.trim()) && line.trim().replace(/^#{1,6}\s+/u, '') === section,
	)
	if (heading < 0) throw new Error(`Missing ${section} heading`)
	const rest = lines.slice(heading + 1)
	const end = rest.findIndex((line) => /^#{1,6}\s/u.test(line.trim()))
	const table = (end < 0 ? rest : rest.slice(0, end)).filter((line) => line.trim().startsWith('|'))
	if (table.some((line) => !line.trim().endsWith('|')))
		throw new Error(`Unterminated row in the ${label}`)
	const cells = table.map((line) =>
		splitTableRow(line.trim()).map((cell) =>
			literal ? cell.trim() : cell.trim().replace(/^`(.*)`$/u, '$1'),
		),
	)
	if (JSON.stringify(cells[0]) !== JSON.stringify(columns))
		throw new Error(`Missing ${section} table columns`)
	const separator = cells[1]
	if (separator?.length !== columns.length || !separator.every((cell) => /^:?-{3,}:?$/u.test(cell)))
		throw new Error(`Missing ${section} table separator`)
	const rows = cells.slice(2)
	for (const row of rows) {
		if (JSON.stringify(row) === JSON.stringify(cells[0])) throw new Error(`Second ${section} table`)
		if (row.length !== columns.length || row.some((cell) => cell.length === 0))
			throw new Error(`Incomplete row in the ${label}`)
	}
	return rows
}

/** Supplies guide parity mutations against the unchanged real producer population. */
export const CAPTURE_GUIDE_MUTATIONS = Object.freeze([
	'omission',
	'owner',
	'directory',
	'stray',
	'duplicate',
] as const)

/** Reads explicit capture tuples without interpreting human framing or case prose.
 * @param guide - The Markdown guide.
 * @returns Exact portfolio, owner, physical directory and state cells.
 * @throws Thrown for malformed, absent or duplicate capture cells.
 */
export function readCaptureCells(guide: string): readonly CaptureGuideCell[] {
	const rows = readGuideRows(
		guide,
		'Capture portfolio',
		['State', 'Element captured', 'Placed by', 'Registry'],
		'capture portfolio',
		true,
	)
	const cells = rows.flatMap((row) => {
		const text = requireValue(row[3])
		if (!/^`[^`]+`(?: `[^`]+`)*$/u.test(text)) throw new Error('Malformed capture registry cell')
		return text.split(' ').map((token) => {
			const fields = token.slice(1, -1).split('::')
			const [portfolio, owner, directory, state] = fields
			if (
				fields.length !== 4 ||
				portfolio === undefined ||
				owner === undefined ||
				directory === undefined ||
				state === undefined ||
				fields.some((field) => field.trim() === '')
			)
				throw new Error('Malformed capture registry tuple')
			return { portfolio, owner, directory, state }
		})
	})
	if (cells.length === 0) throw new Error('Missing capture registry cells')
	for (const [index, cell] of cells.entries()) {
		if (
			cells
				.slice(0, index)
				.some((previous) => previous.portfolio === cell.portfolio && previous.state === cell.state)
		)
			throw new Error(`Duplicate capture guide cell: ${cell.portfolio}/${cell.owner}/${cell.state}`)
	}
	return cells
}

/** Requires duplicate-sensitive guide parity with authenticated declaration destinations.
 * @param guide - The guide text with explicit machine cells.
 * @param entries - The shared engine's current declaration population.
 * @returns Nothing when both directions agree.
 * @throws Thrown for missing preparation, duplicate cells or any owner/path/state difference.
 */
export function requireCaptureParity(guide: string, entries: readonly CaptureDestination[]): void {
	if (entries.length === 0)
		throw new Error('Prepare the current complete capture registry before guide parity')
	const cells = readCaptureCells(guide)
	const actual = cells.map((cell) =>
		JSON.stringify([cell.portfolio, cell.owner, cell.directory, cell.state]),
	)
	const expected = [
		...new Set(
			entries.map((entry) =>
				JSON.stringify([
					entry.portfolio,
					resolveCaptureOwner(entry),
					entry.file.slice(0, entry.file.lastIndexOf('/')),
					entry.state,
				]),
			),
		),
	]
	const absent = expected.filter((entry) => !actual.includes(entry))
	const stray = actual.filter((entry) => !expected.includes(entry))
	if (absent.length > 0 || stray.length > 0)
		throw new Error(
			`Capture guide differs: missing ${JSON.stringify(absent)}; stray ${JSON.stringify(stray)}`,
		)
}

/** Supplies authored browser capture cells, including a section owner and an auxiliary directory. */
export const CAPTURE_PARITY_GUIDE = [
	'### Capture portfolio',
	'',
	'| State | Element captured | Placed by | Registry |',
	'| --- | --- | --- | --- |',
	'| Mail | Screen | Mail case | ' +
		'`states::pages:mail::tmp/captures/states/pages::mail-screen` ' +
		'`states::pages:mail::tmp/captures/states/pages::mail-reader` ' +
		'`states::pages:mail::tmp/captures/states/pages::mail-quotes` |',
	'| Board | Screen | Board case | `states::examples:board::tmp/captures/states/examples::board-screen` |',
	'| Files | Screen | Files case | `files-focused::examples:files::tmp/captures/files-focused::files-reading` |',
	'| Select | Open menu | Select case | `states::reference:forms:select::tmp/captures/states/reference::select-open` |',
].join('\n')

/** Supplies the inert attribution every literal parity destination carries. */
export const CAPTURE_PARITY_SOURCES = Object.freeze({
	own: Object.freeze(['src/mail/**']),
	shared: Object.freeze(['src/shared/**']),
	tests: Object.freeze(['tests/setup.ts']),
})

/** Supplies a literal browser destination population, repeating one cell across producing variants. */
export const CAPTURE_PARITY_DESTINATIONS: readonly CaptureDestination[] = Object.freeze([
	{
		portfolio: 'states',
		state: 'mail-screen',
		scope: 'pages',
		part: 'mail',
		variant: 'light-390',
		project: 'journey:light-390',
		file: 'tmp/captures/states/pages/mail-screen--light-390.png',
		case: 'mail case',
		sources: CAPTURE_PARITY_SOURCES,
	},
	{
		portfolio: 'states',
		state: 'mail-screen',
		scope: 'pages',
		part: 'mail',
		variant: 'dark-1280',
		project: 'journey:dark-1280',
		file: 'tmp/captures/states/pages/mail-screen--dark-1280.png',
		case: 'mail case',
		sources: CAPTURE_PARITY_SOURCES,
	},
	{
		portfolio: 'states',
		state: 'mail-reader',
		scope: 'pages',
		part: 'mail',
		variant: 'light-390',
		project: 'journey:light-390',
		file: 'tmp/captures/states/pages/mail-reader--light-390.png',
		case: 'mail case',
		sources: CAPTURE_PARITY_SOURCES,
	},
	{
		portfolio: 'states',
		state: 'mail-quotes',
		scope: 'pages',
		part: 'mail',
		variant: 'light-390',
		project: 'journey:light-390',
		file: 'tmp/captures/states/pages/mail-quotes--light-390.png',
		case: 'mail quotes case',
		sources: CAPTURE_PARITY_SOURCES,
	},
	{
		portfolio: 'states',
		state: 'board-screen',
		scope: 'examples',
		part: 'board',
		variant: 'light-390',
		project: 'journey:light-390',
		file: 'tmp/captures/states/examples/board-screen--light-390.png',
		case: 'board case',
		sources: CAPTURE_PARITY_SOURCES,
	},
	{
		portfolio: 'files-focused',
		state: 'files-reading',
		scope: 'examples',
		part: 'files',
		variant: 'light-320',
		project: 'journey:light-390',
		file: 'tmp/captures/files-focused/files-reading--light-320.png',
		case: 'files case',
		sources: CAPTURE_PARITY_SOURCES,
	},
	{
		portfolio: 'states',
		state: 'select-open',
		scope: 'reference',
		part: 'forms',
		section: 'select',
		variant: 'light-390',
		project: 'journey:light-390',
		file: 'tmp/captures/states/reference/select-open--light-390.png',
		case: 'select case',
		sources: CAPTURE_PARITY_SOURCES,
	},
])

/**
 * Builds a copy of a record whose named property throws when read.
 * @param base - Record to copy.
 * @param key - Property that throws on read.
 * @returns The copy with an enumerable getter that throws `hostile` for the key.
 * @example
 * Reflect.get(buildHostileRecord({ files: {} }, 'files'), 'files') // throws Error('hostile')
 */
export function buildHostileRecord(base: object, key: string): object {
	return Object.defineProperty({ ...base }, key, {
		enumerable: true,
		configurable: true,
		get() {
			throw new Error('hostile')
		},
	})
}

/**
 * Flattens inventory nodes into source order, each node before its children.
 * @param nodes - Ordered inventory nodes.
 * @returns Every node, including group members and keyframe frames.
 * @example
 * flattenInventoryNodes(INVENTORY_SAMPLE.nodes).length >= INVENTORY_SAMPLE.nodes.length // true
 */
export function flattenInventoryNodes(nodes: readonly InventoryNode[]): readonly InventoryNode[] {
	return nodes.flatMap((node) => [
		node,
		...flattenInventoryNodes(
			node.kind === 'group' ? node.nodes : node.kind === 'keyframes' ? node.frames : [],
		),
	])
}

/** Carries the lines at which inventory nodes disagree with bundled text, and the comment count. */
export interface InventoryBindings {
	readonly mismatches: readonly number[]
	readonly comments: number
	readonly order: readonly number[]
	readonly text: readonly number[]
}

/**
 * Binds every inventory node line and every comment or statement record to bundled text without a parser.
 * @param lines - Lines of the bundled sheet.
 * @param nodes - Ordered inventory nodes.
 * @returns Lines whose opening text differs, the comment count, lines out of source order, and lines whose verbatim text differs.
 * @example
 * checkInventoryBindings(['a {', '}'], []).comments // 0
 */
export function checkInventoryBindings(
	lines: readonly string[],
	nodes: readonly InventoryNode[],
): InventoryBindings {
	const flat = flattenInventoryNodes(nodes)
	return {
		mismatches: flat
			.filter((node) => {
				const open =
					node.kind === 'comment' || node.kind === 'statement'
						? requireValue(node.text.split(/\r\n|\n/u)[0])
						: node.kind === 'rule'
							? requireValue(node.selector.split(',')[0])
							: node.kind === 'group'
								? `@${node.name}`
								: '@keyframes'
				return !requireValue(lines[node.line - 1])
					.trim()
					.startsWith(open)
			})
			.map((node) => node.line),
		comments: flat.filter((node) => node.kind === 'comment').length,
		order: flat
			.filter((node, index) => node.line <= (flat[index - 1]?.line ?? 0))
			.map((node) => node.line),
		text: flat
			.filter((node) => {
				if (node.kind !== 'comment' && node.kind !== 'statement') return false
				const end = lines.findIndex(
					(line, position) =>
						position >= node.line - 1 &&
						(node.kind === 'comment' ? line.includes('*/') : line.trim().endsWith(';')),
				)
				const expected = lines
					.slice(node.line - 1, end + 1)
					.map((line) => line.trim())
					.join('\n')
				return (
					end < node.line - 1 ||
					node.text
						.split(/\r\n|\n/u)
						.map((line) => line.trim())
						.join('\n') !== expected
				)
			})
			.map((node) => node.line),
	}
}

/**
 * Lists the titles of the ownership rows a section holds, in table order.
 *
 * @param owners - The ownership rows.
 * @param section - The section id.
 * @returns The rows' titles, without the rows that carry none.
 */
export function collectOwnerTitles<
	TOwner extends { readonly section: string; readonly title?: string },
>(owners: readonly TOwner[], section: string): readonly string[] {
	return owners.filter((owner) => owner.section === section).flatMap((owner) => owner.title ?? [])
}

/**
 * Builds the id a spacing figure takes from its title.
 *
 * @param title - The figure's title.
 * @returns `spacing-` and the lower-cased title with each run of other characters as one hyphen.
 */
export function buildSpacingSlug(title: string): string {
	return `spacing-${title.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '-')}`
}

/**
 * Holds the one value a hook sets up for the tests of a file to read, so no test file keeps a
 * reassigned binding for it.
 *
 * @typeParam TValue - The held value's type.
 */
export class FixtureHolder<TValue> {
	#value: TValue | undefined

	/** Reports the held value, or `undefined` when none is held. */
	get value(): TValue | undefined {
		return this.#value
	}

	/**
	 * Holds a value in place of the one held.
	 *
	 * @param value - The value to hold.
	 */
	hold(value: TValue): void {
		this.#value = value
	}

	/** Forgets the held value. */
	clear(): void {
		this.#value = undefined
	}
}

/**
 * Reads the class names one titled matrix of a section owns.
 *
 * @param families - The class names for each ownership row.
 * @param section - The section id.
 * @param title - The matrix title.
 * @returns The matrix's class names, or none when no row carries that title.
 */
export function readMatrixClasses<
	TOwner extends { readonly section: string; readonly title?: string },
>(
	families: ReadonlyMap<TOwner, readonly string[]>,
	section: string,
	title: string,
): readonly string[] {
	const family = [...families].find(([owner]) => owner.section === section && owner.title === title)
	return family?.[1] ?? []
}

/** Reads the page screen's accessibility and focus-order observation.
 * @example readPageCapture(frame) // [] when the selected page observation is present
 */
export function readPageCapture({ entry, artifact }: CaptureCheckFrame): readonly string[] {
	if (artifact === undefined || entry.scope !== 'pages' || entry.state !== `${entry.part}-screen`)
		return []
	const words = entry.part.replaceAll('-', ' ')
	const title = words.charAt(0).toUpperCase() + words.slice(1)
	return artifact.text.includes(`observe ${title} page accessibility and focus order:`)
		? []
		: [`Missing selected page artifact: ${title}@${artifact.run.variant}`]
}

/** Compares the Article copy buttons' resting RGB samples at their recorded boxes.
 * @example readArticleCapture(frame) // [] when the clicked and untouched fills match
 */
export function readArticleCapture({
	entry,
	picture,
	artifact,
}: CaptureCheckFrame): readonly string[] {
	if (entry.state !== 'article-copied' || picture === undefined || artifact === undefined) return []
	const line = artifact.text
		.split(/\r\n|\n/u)
		.find((text) => text.startsWith('measure Article copy buttons:'))
	if (line === undefined) return [`Missing Article resting-fill reading: ${entry.variant}`]
	const value = parseJSON(line.slice(line.indexOf('{')))
	if (!isRecord(value) || !isCaptureBox(value.clicked) || !isCaptureBox(value.untouched))
		return [`Invalid Article resting-fill reading: ${entry.variant}`]
	const pixels = [value.clicked, value.untouched].map((box) => {
		const x = Math.round(box.x + 6)
		const y = Math.round(box.y + box.height / 2)
		if (x < 0 || y < 0 || x >= picture.width || y >= picture.height) return undefined
		const offset = (y * picture.width + x) * 3
		return [...picture.pixels.subarray(offset, offset + 3)].join(',')
	})
	return pixels[0] !== undefined && pixels[0] === pixels[1]
		? []
		: [`Article resting fills differ: ${entry.variant}: ${pixels.join(' / ')}`]
}

/** Lists the product checks loaded by capture preflight and sheets through --checks.
 * @example CAPTURE_CHECKS.flatMap((check) => check(frame)) // the frame's product findings
 */
export const CAPTURE_CHECKS: readonly CaptureCheckHandler[] = Object.freeze([
	readPageCapture,
	readArticleCapture,
])

/** Carries one string-keyed row of a structural tree preorder, the shape the Tree resolver reads. */
export interface TreeCaseRow {
	readonly node: string
	readonly level: number
	readonly disabled?: boolean
	readonly container?: boolean
	readonly unloaded?: boolean
	readonly created?: boolean
}

/** Names a structural tree step over string-keyed rows. */
export type TreeCaseStep = 'previous' | 'next' | 'indent' | 'outdent'

/** Carries one structural resolver case and the preorder or refusal it must produce. */
export interface TreeMoveCase {
	readonly name: string
	readonly rows: readonly TreeCaseRow[]
	readonly node: string
	readonly target: { readonly parent?: string; readonly before?: string } | TreeCaseStep
	readonly depth?: number
	/** The resulting preorder as `Name(level)` entries, or `refused:` and the refusal. */
	readonly expected: string
}

/** Holds the builder brief's outline: Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1). */
export const TREE_OUTLINE: readonly TreeCaseRow[] = Object.freeze([
	{ node: 'Guides', level: 1 },
	{ node: 'Setup', level: 2 },
	{ node: 'Install', level: 2 },
	{ node: 'Reference', level: 1 },
	{ node: 'Events', level: 2 },
	{ node: 'Archive', level: 1 },
])

/** Lists the resolver cases: the probe's worked cases, membership shapes, refusals, and lazy ownership. */
export const TREE_MOVE_CASES: readonly TreeMoveCase[] = Object.freeze([
	{
		name: 'moves Guides down past the Reference branch',
		rows: TREE_OUTLINE,
		node: 'Guides',
		target: 'next',
		expected: 'Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)',
	},
	{
		name: 'indents Archive under Reference',
		rows: TREE_OUTLINE,
		node: 'Archive',
		target: 'indent',
		expected: 'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)',
	},
	{
		name: 'outdents Events after the rest of the Reference branch',
		rows: TREE_OUTLINE,
		node: 'Events',
		target: 'outdent',
		expected: 'Guides(1), Setup(2), Install(2), Reference(1), Events(1), Archive(1)',
	},
	{
		name: 'moves the whole Reference branch up',
		rows: TREE_OUTLINE,
		node: 'Reference',
		target: 'previous',
		expected: 'Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)',
	},
	{
		name: 'moves Archive up across a sibling branch',
		rows: TREE_OUTLINE,
		node: 'Archive',
		target: 'previous',
		expected: 'Guides(1), Setup(2), Install(2), Archive(1), Reference(1), Events(2)',
	},
	{
		name: 'indents Reference under Guides to three levels',
		rows: TREE_OUTLINE,
		node: 'Reference',
		target: 'indent',
		expected: 'Guides(1), Setup(2), Install(2), Reference(2), Events(3), Archive(1)',
	},
	{
		name: 'places a row into an empty marked container',
		rows: [
			...TREE_OUTLINE.slice(0, 5),
			{ node: 'Archive', level: 1, container: true },
			{ node: 'Notes', level: 1 },
		],
		node: 'Notes',
		target: { parent: 'Archive' },
		expected: 'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1), Notes(2)',
	},
	{
		name: 'refuses Guides under its own child',
		rows: TREE_OUTLINE,
		node: 'Guides',
		target: { parent: 'Setup' },
		expected: 'refused:cycle',
	},
	{
		name: 'refuses Reference under itself',
		rows: TREE_OUTLINE,
		node: 'Reference',
		target: { parent: 'Reference' },
		expected: 'refused:cycle',
	},
	{
		name: 'refuses a branch whose descendants pass the depth cap',
		rows: TREE_OUTLINE,
		node: 'Reference',
		target: 'indent',
		depth: 2,
		expected: 'refused:depth',
	},
	{
		name: 'admits a leaf that fits the depth cap',
		rows: TREE_OUTLINE,
		node: 'Archive',
		target: 'indent',
		depth: 2,
		expected: 'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)',
	},
	{
		name: 'refuses a placement that changes nothing',
		rows: TREE_OUTLINE,
		node: 'Events',
		target: { parent: 'Reference' },
		expected: 'refused:unchanged',
	},
	{
		name: 'refuses moving the first root up',
		rows: TREE_OUTLINE,
		node: 'Guides',
		target: 'previous',
		expected: 'refused:boundary',
	},
	{
		name: 'refuses moving the last root down',
		rows: TREE_OUTLINE,
		node: 'Archive',
		target: 'next',
		expected: 'refused:boundary',
	},
	{
		name: 'refuses outdenting a root',
		rows: TREE_OUTLINE,
		node: 'Guides',
		target: 'outdent',
		expected: 'refused:boundary',
	},
	{
		name: 'refuses indenting a first child',
		rows: TREE_OUTLINE,
		node: 'Setup',
		target: 'indent',
		expected: 'refused:boundary',
	},
	{
		name: 'never turns a leaf into a folder',
		rows: TREE_OUTLINE,
		node: 'Install',
		target: 'indent',
		expected: 'refused:leaf',
	},
	{
		name: 'refuses a following row outside the chosen parent',
		rows: TREE_OUTLINE,
		node: 'Archive',
		target: { parent: 'Reference', before: 'Setup' },
		expected: 'refused:before',
	},
	{
		name: 'refuses a repeated row',
		rows: [...TREE_OUTLINE, { node: 'Setup', level: 1 }],
		node: 'Archive',
		target: 'previous',
		expected: 'refused:duplicate',
	},
	{
		name: 'refuses a level gap',
		rows: [
			{ node: 'A', level: 1 },
			{ node: 'B', level: 3 },
		],
		node: 'A',
		target: 'next',
		expected: 'refused:preorder',
	},
	{
		name: 'refuses a disabled root',
		rows: TREE_OUTLINE.map((row) => (row.node === 'Guides' ? { ...row, disabled: true } : row)),
		node: 'Guides',
		target: 'next',
		expected: 'refused:disabled',
	},
	{
		name: 'refuses a branch holding a disabled descendant',
		rows: TREE_OUTLINE.map((row) => (row.node === 'Setup' ? { ...row, disabled: true } : row)),
		node: 'Guides',
		target: 'next',
		expected: 'refused:disabled',
	},
	{
		name: 'refuses a branch holding an unloaded descendant',
		rows: TREE_OUTLINE.map((row) => (row.node === 'Setup' ? { ...row, unloaded: true } : row)),
		node: 'Guides',
		target: 'next',
		expected: 'refused:unloaded',
	},
	{
		name: 'refuses an unloaded parent',
		rows: TREE_OUTLINE.map((row) => (row.node === 'Reference' ? { ...row, unloaded: true } : row)),
		node: 'Archive',
		target: 'indent',
		expected: 'refused:unloaded',
	},
	{
		name: 'refuses an authored branch under a Tree-created parent',
		rows: [
			{ node: 'Archive', level: 1 },
			{ node: 'September', level: 2, created: true },
			{ node: 'Week', level: 3, created: true },
			{ node: 'Shared', level: 1 },
		],
		node: 'Shared',
		target: { parent: 'September' },
		expected: 'refused:ownership',
	},
	{
		name: 'refuses extracting a Tree-created row from its loading branch',
		rows: [
			{ node: 'Archive', level: 1 },
			{ node: 'September', level: 2, created: true },
			{ node: 'October', level: 2, created: true },
			{ node: 'Shared', level: 1 },
		],
		node: 'October',
		target: 'outdent',
		expected: 'refused:ownership',
	},
	{
		name: 'refuses nesting a Tree-created row under a sibling',
		rows: [
			{ node: 'Archive', level: 1 },
			{ node: 'September', level: 2, created: true, container: true },
			{ node: 'October', level: 2, created: true },
		],
		node: 'October',
		target: 'indent',
		expected: 'refused:ownership',
	},
	{
		name: 'reorders Tree-created rows within their loading branch',
		rows: [
			{ node: 'Archive', level: 1 },
			{ node: 'September', level: 2, created: true },
			{ node: 'October', level: 2, created: true },
		],
		node: 'October',
		target: 'previous',
		expected: 'Archive(1), October(2), September(2)',
	},
	{
		name: 'moves an authored branch with its Tree-created rows',
		rows: [
			{ node: 'Archive', level: 1 },
			{ node: 'September', level: 2, created: true },
			{ node: 'Shared', level: 1 },
		],
		node: 'Archive',
		target: 'next',
		expected: 'Shared(1), Archive(1), September(2)',
	},
	{
		name: 'refuses an absent row',
		rows: TREE_OUTLINE,
		node: 'Notes',
		target: 'previous',
		expected: 'refused:absent',
	},
	{
		name: 'refuses an absent parent',
		rows: TREE_OUTLINE,
		node: 'Archive',
		target: { parent: 'Notes' },
		expected: 'refused:absent',
	},
])

/** Lists each step over {@link TREE_OUTLINE} with the placement it implies or the refusal it meets. */
export const TREE_STEP_CASES: ReadonlyArray<
	readonly [
		string,
		TreeCaseStep,
		{ readonly parent?: string | undefined; readonly before?: string | undefined } | string,
	]
> = Object.freeze([
	['Guides', 'next', { parent: undefined, before: 'Archive' }],
	['Archive', 'previous', { parent: undefined, before: 'Reference' }],
	['Archive', 'indent', { parent: 'Reference' }],
	['Events', 'outdent', { parent: undefined, before: 'Archive' }],
	['Install', 'previous', { parent: 'Guides', before: 'Setup' }],
	['Setup', 'next', { parent: 'Guides', before: undefined }],
	['Install', 'next', 'boundary'],
	['Notes', 'previous', 'absent'],
])

/** Lists the kinds of name a skill file holds that a registry of the package owns. */
export const SKILL_NAME_KINDS = Object.freeze([
	'attribute',
	'token',
	'class',
	'event',
	'code',
	'export',
] as const)

/** Names, for each section and each screen of the showcase, the task of the skill's selection table that it shows. */
export const SKILL_SECTIONS: Readonly<Record<string, string>> = Object.freeze({
	stylesheets: 'Load the look',
	javascript: "Run Bootstrap's behaviors",
	options: 'Set an option',
	events: 'Act after a part changes',
	commands: 'Act on another part from a button',
	'state-classes': 'Show the state of a part',
	'focus-management': 'Return focus after a part closes',
	environments: 'Serve a right-to-left language',
	tokens: 'Change a color, a radius, or a space',
	'color-modes': 'Hold a part in one color mode',
	themes: 'Change the whole palette',
	contrast: 'Raise the contrast of controls',
	breakpoints: 'Change the layout with the screen width',
	containers: 'Hold the page to a readable width',
	grid: 'Lay parts side by side',
	columns: 'Lay parts side by side',
	gutters: 'Set the space between columns',
	splitter: 'Let the reader resize two panes',
	reboot: 'Write running text',
	typography: 'Size a heading or a lead',
	'rich-text': 'Show or edit a whole document',
	keycaps: 'Name a key to press',
	syntax: 'Color the tokens of code, or draw a diff',
	images: 'Show a picture',
	gallery: 'Open a picture large from a set',
	'image-compare': 'Compare two pictures in one frame',
	'map-pins': 'Mark points on a map',
	tables: 'Show rows and columns',
	'data-tables': 'Sort, filter, select, or page rows',
	charts: 'Draw a chart',
	'log-tail': 'Show a log that grows',
	'relative-time': 'Show the date of an event',
	clock: 'Show the time of day',
	'media-player': 'Play one sound or video',
	figures: 'Give a picture a caption',
	'writing-systems': 'Set text of another script',
	'form-controls': 'Take a line, a number, or a date',
	resize: 'Take text over many lines',
	'flush-controls': 'Take a value in a table cell',
	'file-drop': 'Take files in one pick',
	'checks-radios': 'Pick one of a few',
	range: 'Pick a number in a span',
	'input-group': 'Join a unit or a button to a field',
	'floating-labels': 'Put the label inside the field',
	'form-layout': 'Lay out a form',
	validation: 'Check the fields of a form that the browser sends',
	'password-fields': 'Take a password at a sign-in',
	'form-state': 'Keep unsaved changes safe',
	questionnaire: 'Ask a long set of questions',
	'code-field': 'Take a one-time code',
	'star-rating': 'Take or show a star rating',
	'color-swatches': 'Pick a color from a set',
	'form-wizard': 'Split a form into steps',
	autocomplete: 'Suggest values as the reader types',
	'suggestion-lists': 'Set how a suggestion list matches and looks',
	select: 'Choose one of a short list',
	combobox: 'Choose one of a long list',
	'tags-input': 'Pick many values in one field',
	'clear-button': 'Empty a field in one press',
	'command-palette': 'Run a command or go to a record from the keyboard',
	'search-bar': 'Search the records of a page',
	details: 'Fold text under its heading',
	accordion: 'Fold text in panels',
	collapse: 'Fold a block from a button',
	alerts: 'Answer an event in the page',
	avatars: 'Show who or what a row is about',
	badge: 'Show a count or a short label',
	'status-dots': 'Show a state as a mark',
	breadcrumb: 'Show where a page stands',
	buttons: 'Offer an action',
	'button-group': 'Join related buttons',
	floater: 'Let the reader move a toolbar or a panel over the work',
	calendar: 'Pick one day',
	carousel: 'Step through slides',
	'close-button': 'Close a part',
	dropdowns: 'Open a menu of actions',
	'list-group': 'List records or links',
	'steps-timeline': 'Show the steps of a process',
	agenda: 'Show the days ahead',
	gantt: 'Show work across months',
	schedule: 'Show bookings by hour',
	'sortable-list': 'Reorder items within or across lists',
	tree: 'Show two levels of folders',
	modal: 'Ask before the page goes on',
	navbar: 'Head a public site with its links',
	'navs-tabs': 'Switch between views of one thing',
	offcanvas: 'Open a panel at an edge',
	sidebars: 'Build the frame of an application',
	pagination: 'Move through pages of a list',
	placeholders: 'Hold the place of content that loads',
	popovers: 'Explain a control in full',
	tooltips: 'Show the name of a control under the pointer',
	progress: 'Show how far work has come',
	meters: 'Show how full something is',
	scrollspy: 'Mark the part of a page in view',
	spinners: 'Show that work runs',
	'button-states': 'Show a button at work or unavailable',
	toasts: 'Report a result in one notice',
	'toast-queue': 'Report results that have no place beside a control',
	conversation: 'Show a chat or a thread',
	'notification-center': 'Gather notices behind a bell',
	'todo-list': 'Tick off tasks',
	'page-headers': 'Head a public site with its links',
	heroes: 'Open a page with its promise',
	'page-sections': 'Lay out the sections of a public page',
	'bento-grid': 'Lay out unequal panels in one block',
	testimonials: 'Quote a customer',
	pricing: 'Compare plans or like cards',
	card: 'Set one record or topic apart',
	cart: 'Take an order',
	newsletter: 'Take an email address',
	prelaunch: 'Say that a page opens later',
	'error-pages': 'Say that a page failed',
	'color-background': 'Fill a block with a role color',
	'colored-links': 'Color a link by role',
	'focus-ring': 'Color the focus ring',
	'icon-link': 'Set a glyph beside a link',
	'position-helpers': 'Pin a bar to an edge',
	'sticky-offset': 'Keep content clear of a fixed banner',
	ratio: 'Hold a frame to a shape',
	stacks: 'Stack parts with even space',
	'stretched-link': 'Make a whole card one link',
	'text-truncation': 'Cut text to one line',
	'vertical-rule': 'Part items in a row with a rule',
	'visually-hidden': 'Give words to a screen reader alone',
	background: 'Set a surface apart',
	borders: 'Edge or round a part',
	colors: 'Color words',
	display: 'Show a part at some widths',
	flex: 'Line up parts on one axis',
	float: 'Run text around a picture',
	clearfix: 'Run text around a picture',
	interactions: 'Select a value in one press',
	'link-utilities': 'Set the line under a link',
	'object-fit': 'Fit a picture to its frame',
	opacity: 'Fade a part',
	overflow: 'Scroll inside a part',
	'position-utilities': 'Place a part on the edge of another',
	shadows: 'Lift a part over the page',
	sizing: 'Set a width or a height by its parent',
	spacing: 'Set the space between headings, cards, and fields',
	text: 'Align, weigh, or wrap words',
	'vertical-align': 'Line up inline parts and cells',
	visibility: 'Hide a part and keep its place',
	'z-index': 'Put a part over or under its neighbor',
	'clipboard-copy': 'Copy a value',
	fullscreen: 'Fill the screen with one part',
	print: 'Print a page',
	'wake-lock': 'Keep the screen on',
	board: 'Move cards through stages',
	settings: 'Change preferences',
	records: 'Work through records',
	prices: 'Edit rows in place',
	files: 'Browse files beside a preview',
	workspace: 'Write and keep documents',
	dispatch: 'Work through records',
	yard: 'Assign a queue to slots on a live board',
	shipment: 'Create a record in steps and hand out a receipt',
	mail: 'Show a list, a reader, and folders in one window',
	accounts: 'Open a record beside its list',
	launch: 'Present a product',
	'sign-in': 'Sign in or register',
	article: 'Read a long article',
})

/** Names one kind of name a skill file holds. */
export type SkillNameKind = (typeof SKILL_NAME_KINDS)[number]

/** Describes one fenced block of a skill file. */
export interface SkillFence {
	readonly language: string
	readonly code: string
}

/** Describes one row of a skill's layer table: the layer, its file, and what the file holds. */
export interface SkillLayer {
	readonly title: string
	readonly file: string
	readonly holds: string
}

/** Describes one engine card: its fields, its host markup, the rows of its tables, and the names they list. */
export interface SkillCard {
	readonly engine: string
	readonly path: string
	readonly fields: Readonly<Record<string, string>>
	readonly markup: string
	readonly rows: ReadonlyArray<Readonly<Record<string, string>>>
	readonly options: readonly string[]
	readonly members: readonly string[]
	readonly events: readonly string[]
}

/** Describes the host part of an engine card: its form, the name it goes by, and the fence without it. */
export interface SkillHost {
	readonly form: 'attribute' | 'command' | 'role'
	readonly name: string
	readonly stripped: string
}

const SKILL_FENCE = /^```(\S*)[^\n]*\n([\s\S]*?)^```[ \t]*$/gmu
/** Matches a cell that holds code spans between commas and no other word. */
export const SKILL_SPANS = /^`[^`]+`(?:, `[^`]+`)*$/u

const SKILL_PLACEHOLDER = /(?<![A-Za-z_])[A-Z]+(?![A-Za-z_])|\*/gu

/**
 * Reads the fenced blocks of a Markdown file in source order.
 *
 * @param markdown - The file's text.
 * @returns Each block's language tag and code.
 */
export function readSkillFences(markdown: string): readonly SkillFence[] {
	return Array.from(markdown.matchAll(SKILL_FENCE), ([, language = '', code = '']) => ({
		language,
		code,
	}))
}

/**
 * Reads the pipe tables of a Markdown file outside its fences, each body row keyed by column title.
 *
 * @param markdown - The file's text.
 * @returns Each table's rows, with the source text of each cell.
 */
export function readSkillTables(
	markdown: string,
): ReadonlyArray<ReadonlyArray<Readonly<Record<string, string>>>> {
	return Array.from(
		markdown.replaceAll(SKILL_FENCE, '').matchAll(/(?:^\|[^\n]*\n?)+/gmu),
		([block]) => {
			const [columns = [], , ...rows] = block
				.trim()
				.split('\n')
				.map((row) => splitTableRow(row).map((cell) => cell.trim()))
			return rows.map((row) =>
				Object.fromEntries(columns.map((column, index) => [column, row[index] ?? ''])),
			)
		},
	)
}

/**
 * Reads the code spans of one text in source order.
 *
 * @param text - A cell, a line, or a whole file.
 * @returns The text of each span.
 */
export function readSkillSpans(text: string): readonly string[] {
	return Array.from(text.matchAll(/`([^`\n]+)`/gu), ([, span = '']) => span)
}

/**
 * Reads the headings of a Markdown file outside its fences.
 *
 * @param markdown - The file's text.
 * @returns The text of each heading, without its markers.
 */
export function readSkillHeadings(markdown: string): readonly string[] {
	return Array.from(
		markdown.replaceAll(SKILL_FENCE, '').matchAll(/^#{1,6} +(.+?)[ \t]*$/gmu),
		([, heading = '']) => heading,
	)
}

/**
 * Reads the layer table of a skill's main file.
 *
 * @param markdown - The text of `SKILL.md`.
 * @returns One entry for each row, with the file path relative to the skill's directory.
 * @throws Thrown when no table opens with the columns `Layer`, `File`, and `Holds`.
 */
export function readSkillLayers(markdown: string): readonly SkillLayer[] {
	const rows = requireValue(
		readSkillTables(markdown).find(([row]) => row?.File !== undefined && row.Holds !== undefined),
	)
	return rows.map(({ Layer = '', File = '', Holds = '' }) => ({
		title: Layer,
		file: /\]\(([^)]+)\)/u.exec(File)?.[1] ?? File.replaceAll('`', ''),
		holds: Holds,
	}))
}

/**
 * Reads the files that the `Load` table of a skill's main file routes a task to.
 *
 * @param markdown - The text of `SKILL.md`.
 * @returns Each distinct `references/` path of a `Read` cell, in source order.
 * @throws Thrown when no table opens with the columns `Task` and `Read`.
 */
export function readSkillRoutes(markdown: string): readonly string[] {
	const rows = requireValue(
		readSkillTables(markdown).find(([row]) => row?.Task !== undefined && row.Read !== undefined),
	)
	return [
		...new Set(
			rows
				.flatMap(({ Read = '' }) => readSkillSpans(Read))
				.filter((span) => span.startsWith('references/')),
		),
	]
}

/**
 * Reads the engine cards of one skill file: every `## Veneer<Name>` section.
 *
 * @remarks
 * A first cell can hold several names. A member cell that opens with `command=` names a button's
 * attribute and no member, so it adds none.
 *
 * @param path - The file's path relative to the skill's directory.
 * @param markdown - The file's text.
 * @returns One card for each section, in source order.
 * @throws Thrown when a section lacks its field table or its `html` fence.
 */
export function readSkillCards(path: string, markdown: string): readonly SkillCard[] {
	return markdown
		.split(/^(?=## )/mu)
		.filter((section) => section.startsWith('## Veneer'))
		.map((section) => {
			const tables = readSkillTables(section)
			const [options = [], members = [], events = []] = ['Option', 'Member', 'Event'].map(
				(column) =>
					(tables.find(([row]) => row?.[column] !== undefined) ?? [])
						.map((row) => row[column] ?? '')
						.filter((cell) => !cell.startsWith('`command='))
						.flatMap(readSkillSpans),
			)
			return {
				engine: requireValue(readSkillHeadings(section)[0]),
				path,
				fields: Object.fromEntries(
					requireValue(tables.find(([row]) => row?.Field !== undefined)).map(
						({ Field = '', Value = '' }) => [Field, Value],
					),
				),
				markup: requireValue(readSkillFences(section).find(({ language }) => language === 'html'))
					.code,
				rows: tables.flat(),
				options,
				members: members.map((member) => member.replace(/\(.*$/u, '')),
				events: events.map((event) => event.replace(/\..*$/u, '')),
			}
		})
}

/** Lists the columns of the skill that a direct reading holds against the source, `Create` as a row of the field table. */
export const SKILL_COLUMNS = Object.freeze([
	'Option',
	'Attribute',
	'Default',
	'Member',
	'Returns',
	'Event',
	'Cancelable',
	'Detail',
	'Code',
	'Create',
] as const)

/** Names one column of the skill that a direct reading holds. */
export type SkillColumn = (typeof SKILL_COLUMNS)[number]

/** Describes one row of a card's table, with its place among the card's rows of that column. */
export interface SkillCell {
	readonly card: SkillCard
	/** The engine, the column, and the place of the row from 1, which name the cell in a report. */
	readonly label: string
	readonly text: string
	readonly row: Readonly<Record<string, string>>
}

/**
 * Collects the cells of one column over the engine cards, in source order.
 *
 * @param cards - The cards, as {@link readSkillCards} returns them.
 * @param column - The column to read; `Create` reads the row of that name in the field table.
 * @returns One entry for each cell.
 */
export function collectSkillCells(
	cards: readonly SkillCard[],
	column: SkillColumn,
): readonly SkillCell[] {
	return cards.flatMap((card) =>
		card.rows
			.flatMap((row) => {
				const text = column === 'Create' && row.Field === column ? row.Value : row[column]
				return text === undefined ? [] : [{ row, text }]
			})
			.map(({ row, text }, index) => ({
				card,
				label: `${card.engine} ${column} ${String(index + 1)}`,
				text,
				row,
			})),
	)
}

/**
 * Counts the cells of one column over every table of the skill, in a card or outside one.
 *
 * @param skill - The files of the skill, keyed by path.
 * @param column - The column to count; `Create` counts the rows of that name in the field tables.
 * @returns The number of cells.
 */
export function countSkillCells(
	skill: Readonly<Record<string, string>>,
	column: SkillColumn,
): number {
	return Object.values(skill)
		.flatMap(readSkillTables)
		.flat()
		.filter((row) => (column === 'Create' ? row.Field === column : row[column] !== undefined))
		.length
}

/** Describes what a `Default` cell states of one option: a value, an exported function, no default, or a value the caller owes. */
export type SkillDefault =
	| { readonly form: 'value'; readonly value: unknown }
	| { readonly form: 'function'; readonly name: string }
	| { readonly form: 'none' }
	| { readonly form: 'required' }

/**
 * Reads a `Default` cell for the options of its row.
 *
 * @remarks
 * The cell holds `none` or `required` for every option, or code spans: one for each option in order,
 * or a single one that every option shares. A span holds a JavaScript literal or the name of a
 * function. A string takes single quotes, and an object takes bare keys.
 *
 * @param text - The cell.
 * @param options - The options of the row.
 * @returns One entry for each option.
 * @throws Thrown when the cell holds another form, or its spans do not fit the options.
 */
export function readSkillDefaults(
	text: string,
	options: readonly string[],
): readonly SkillDefault[] {
	if (text === 'none' || text === 'required') return options.map(() => ({ form: text }))
	const spans = SKILL_SPANS.test(text) ? readSkillSpans(text) : []
	const [shared] = spans
	if (shared === undefined || (spans.length > 1 && spans.length !== options.length))
		throw new Error(`No default stands in "${text}" for ${options.join(', ')}`)
	return Array.from(options.keys(), (index) => {
		const span = spans[index] ?? shared
		if (span === 'Infinity') return { form: 'value', value: Number.POSITIVE_INFINITY }
		if (/^(?!true$|false$|null$)[a-z]\w*$/u.test(span)) return { form: 'function', name: span }
		const value = parseJSON(
			span.replaceAll(
				/'([^']*)'|(\w+)(?=:)/gu,
				(_, content: string | undefined, key: string | undefined) => JSON.stringify(content ?? key),
			),
		)
		if (value === undefined) throw new Error(`No default stands in "${span}"`)
		return { form: 'value', value }
	})
}

/** Maps each engine card to the exported registry its `Default` cells read, or to none where the engine has no registry. */
export const SKILL_DEFAULTS: Readonly<Record<string, string | undefined>> = Object.freeze({
	VeneerAttach: undefined,
	VeneerAutocomplete: 'VENEER_AUTOCOMPLETE_DEFAULTS',
	VeneerCalendar: 'VENEER_CALENDAR_DEFAULTS',
	VeneerClock: 'VENEER_CLOCK_DEFAULTS',
	VeneerCombobox: 'VENEER_COMBOBOX_DEFAULTS',
	VeneerConfirm: 'VENEER_CONFIRM_DEFAULTS',
	VeneerCopier: 'VENEER_COPIER_DEFAULTS',
	VeneerDrag: 'VENEER_DRAG_DEFAULTS',
	VeneerEditor: 'VENEER_EDITOR_DEFAULTS',
	VeneerFloater: 'VENEER_FLOATER_DEFAULTS',
	VeneerFollow: undefined,
	VeneerForm: 'VENEER_FORM_DEFAULTS',
	VeneerFullscreen: undefined,
	VeneerIntake: undefined,
	VeneerInterval: 'VENEER_INTERVAL_DEFAULTS',
	VeneerListbox: 'VENEER_LISTBOX_DEFAULTS',
	VeneerMenu: 'VENEER_MENU_DEFAULTS',
	VeneerMode: 'VENEER_MODE_DEFAULTS',
	VeneerOverflow: undefined,
	VeneerPalette: 'VENEER_PALETTE_DEFAULTS',
	VeneerPassword: 'VENEER_PASSWORD_DEFAULTS',
	VeneerPlayer: 'VENEER_PLAYER_DEFAULTS',
	VeneerPopout: undefined,
	VeneerResizer: 'VENEER_RESIZER_DEFAULTS',
	VeneerRove: 'VENEER_ROVE_DEFAULTS',
	VeneerSplitter: 'VENEER_SPLITTER_DEFAULTS',
	VeneerSticky: undefined,
	VeneerTable: undefined,
	VeneerTagger: 'VENEER_TAGGER_DEFAULTS',
	VeneerTime: undefined,
	VeneerTimer: 'VENEER_TIMER_DEFAULTS',
	VeneerToaster: 'VENEER_TOASTER_DEFAULTS',
	VeneerTree: 'VENEER_TREE_DEFAULTS',
	VeneerWake: undefined,
	VeneerWizard: undefined,
})

/** Describes one default that stands outside its engine's registry, with the reason. */
export interface SkillException {
	readonly engine: string
	/** The option, or the leaf of a nested option. */
	readonly option: string
	/** The source text that the engine reads the default from. */
	readonly source: string
	readonly reason: string
}

/** Lists each default that an engine reads from no registry leaf and no exported function. */
export const SKILL_EXCEPTIONS: readonly SkillException[] = Object.freeze([
	{
		engine: 'VeneerCalendar',
		option: 'min',
		source: 'day',
		reason: 'With no bound, the tested day is its own bound, so no value stands for the option.',
	},
	{
		engine: 'VeneerCalendar',
		option: 'max',
		source: 'day',
		reason: 'With no bound, the tested day is its own bound, so no value stands for the option.',
	},
	{
		engine: 'VeneerConfirm',
		option: 'describe',
		source: 'VENEER_CONFIRM_LABEL',
		reason:
			'The option takes a function, so its registry cannot hold the word that stands without it.',
	},
	{
		engine: 'VeneerForm',
		option: 'feedback',
		source: '[]',
		reason: 'The nested leaf adds hosts to those the markup names, so its absence adds none.',
	},
	{
		engine: 'VeneerForm',
		option: 'summary',
		source: 'element.querySelector<HTMLElement>(`[${ATTRIBUTE_NAMES.veneer.form.summary}]`)',
		reason:
			'The nested leaf falls back to the element that the markup marks, which no constant holds.',
	},
	{
		engine: 'VeneerListbox',
		option: 'limit',
		source: 'counted.size',
		reason: 'With no limit, the engine shows every match, whose count each query sets.',
	},
	{
		engine: 'VeneerTable',
		option: 'scope',
		source: 'this.#element',
		reason: 'The nested leaf falls back to the host, which no constant holds.',
	},
])

/**
 * Reports each default that an engine reads from another place than an exported function, its own
 * leaf of the engine's registry, or an entry of {@link SKILL_EXCEPTIONS}.
 *
 * @param engine - The engine's name.
 * @param defaults - The source text of each default the engine's file reads, keyed by option.
 * @param surface - The exports of the entry, keyed by name.
 * @returns One line for each such default, with the option and the source text.
 */
export function scanOptionDefaults(
	engine: string,
	defaults: Readonly<Record<string, readonly string[]>>,
	surface: Readonly<Record<string, unknown>>,
): readonly string[] {
	const registry = SKILL_DEFAULTS[engine]
	return Object.entries(defaults).flatMap(([option, sources]) =>
		sources
			.filter((source) => {
				const [name, ...path] = source.split('.')
				return (
					typeof surface[source] !== 'function' &&
					(name !== registry || path.at(-1) !== option) &&
					!SKILL_EXCEPTIONS.some(
						(entry) =>
							entry.engine === engine && entry.option === option && entry.source === source,
					)
				)
			})
			.map((source) => `${engine} ${option}: ${source}`),
	)
}

/**
 * Resolves the default of one option from what its engine's file reads and from the exports.
 *
 * @remarks
 * An exported function that the file falls back to wins, then the exported constant of an entry of
 * {@link SKILL_EXCEPTIONS}, then the leaf of the engine's registry. {@link scanOptionDefaults}
 * reports a source of another form.
 *
 * @param engine - The engine's name.
 * @param option - The option.
 * @param sources - The source text of each default the file reads for the option.
 * @param surface - The exports of the entry, keyed by name.
 * @returns The default as a cell states it, or `none`.
 */
export function resolveSkillDefault(
	engine: string,
	option: string,
	sources: readonly string[],
	surface: Readonly<Record<string, unknown>>,
): SkillDefault {
	const name = sources.find((source) => typeof surface[source] === 'function')
	if (name !== undefined) return { form: 'function', name }
	const constant = SKILL_EXCEPTIONS.find(
		(entry) =>
			entry.engine === engine && entry.option === option && Object.hasOwn(surface, entry.source),
	)
	if (constant !== undefined) return { form: 'value', value: surface[constant.source] }
	const registry = surface[SKILL_DEFAULTS[engine] ?? '']
	return isRecord(registry) && Object.hasOwn(registry, option)
		? { form: 'value', value: registry[option] }
		: { form: 'none' }
}

/**
 * Collects the event registries that an entry exports, each from hook to wire event.
 *
 * @param surface - The exports of the entry, keyed by name.
 * @returns Each export whose name ends with `_EVENTS`, keyed by that name.
 */
export function collectEventRegistries(
	surface: Readonly<Record<string, unknown>>,
): Readonly<Record<string, Readonly<Record<string, string>>>> {
	return Object.fromEntries(
		Object.entries(surface).flatMap(([name, value]) =>
			name.endsWith('_EVENTS') && isRecord(value)
				? [
						[
							name,
							Object.fromEntries(
								Object.entries(value).map(([hook, event]) => [hook, String(event)]),
							),
						],
					]
				: [],
		),
	)
}

/** Describes one row of an event table: the wire events it names and its `Cancelable` cell. */
export interface SkillEvent {
	readonly events: readonly string[]
	readonly text: string
}

/**
 * Reads the rows of each table that pairs `Event` with `Cancelable`.
 *
 * @remarks
 * `FAMILY` in an event stands for each name of the `Families` cell, in lower case. A cell that reads
 * `The same` takes the families of the row before it.
 *
 * @param markdown - The file's text.
 * @returns One entry for each `Cancelable` cell, in source order.
 */
export function readSkillEvents(markdown: string): readonly SkillEvent[] {
	return readSkillTables(markdown).flatMap((rows) =>
		rows.flatMap(({ Event = '', Cancelable }, index) => {
			if (Cancelable === undefined) return []
			const families = (
				rows
					.slice(0, index + 1)
					.map((row) => row.Families ?? '')
					.findLast((cell) => cell !== 'The same') ?? ''
			)
				.toLowerCase()
				.split(', ')
			const events = readSkillSpans(Event).flatMap((event) =>
				event.includes('FAMILY')
					? families.map((family) => event.replace('FAMILY', family))
					: [event],
			)
			return [{ events, text: Cancelable }]
		}),
	)
}

/**
 * Reads the answer of a `Cancelable` cell from its first word.
 *
 * @param text - The cell.
 * @returns `true` for `Yes` and `false` for `No`.
 * @throws Thrown when the cell opens with another word.
 */
export function readSkillVeto(text: string): boolean {
	const answer = /^(Yes|No)\b/u.exec(text)?.[1]
	if (answer === undefined) throw new Error(`No answer opens "${text}"`)
	return answer === 'Yes'
}

/**
 * Reads the command words of one cell, with and without the attribute around them.
 *
 * @param text - The cell.
 * @returns Each command in source order, with its two hyphens.
 * @throws Thrown when the cell holds a word that is no command.
 */
export function readSkillCommands(text: string): readonly string[] {
	const commands = readSkillSpans(text).flatMap(
		(span) => /^(?:command="(--[\w-]+)"|(--[\w-]+))$/u.exec(span)?.slice(1).filter(Boolean) ?? [],
	)
	if (!SKILL_SPANS.test(text) || commands.length !== readSkillSpans(text).length)
		throw new Error(`No command stands in "${text}"`)
	return commands
}

/**
 * Collects the commands an engine and its plugin compare or select a button by.
 *
 * @param engine - The text of the engine's file.
 * @param plugins - The text of the file that holds the plugin factories.
 * @param name - The engine's name, such as `VeneerWake`.
 * @returns Each distinct command that stands in a string or in a `command` selector of either, in alphabetical order; a custom property of a sheet is no command.
 */
export function collectEngineCommands(
	engine: string,
	plugins: string,
	name: string,
): readonly string[] {
	const factory = plugins
		.split(/^(?=export function )/mu)
		.filter((text) => text.startsWith(`export function create${name}Plugin`))
	const code = [engine, ...factory].join('\n').replaceAll(/\/\*[\s\S]*?\*\//gu, '')
	return [
		...new Set(
			Array.from(
				code.matchAll(/(?:'|command=")(--(?!vn-|bs-)[\w-]+)(?=['"])/gu),
				([, word = '']) => word,
			),
		),
	].toSorted()
}

/** Holds the elements that an attribute of {@link SKILL_PROBES} names by `id`. */
export const SKILL_PROBE_MARKUP =
	'<ul id="probe-list"><li><time datetime="2026-08-12T09:00">9:00</time></li></ul><p id="probe-part"></p>'

/**
 * Maps each engine to one valid value for each host attribute that an option of its card names.
 *
 * @remarks
 * An option that the attribute turns on by presence takes `false`, which presence alone reads as on.
 */
export const SKILL_PROBES: Readonly<Record<string, Readonly<Record<string, string>>>> =
	Object.freeze({
		VeneerAttach: { 'data-vn-limit': '2' },
		VeneerAutocomplete: { 'data-vn-pressable': 'false', 'data-vn-min': '2' },
		VeneerCalendar: {
			'data-vn-calendar-month': '2026-08',
			'data-vn-calendar-min': '2026-08-02',
			'data-vn-calendar-max': '2026-08-28',
			'data-vn-calendar-ranged': 'false',
			'data-vn-calendar-refuse': '2026-08-12 2026-08-13',
			'data-vn-calendar-marks': 'probe-list',
		},
		VeneerClock: {
			'data-vn-clock-unit': 'second',
			'data-vn-clock-zone': 'Europe/Amsterdam',
			'data-vn-clock-dial': 'probe-part',
		},
		VeneerConfirm: { 'data-vn-confirm-guarded': 'false', 'data-vn-confirm-kept': 'false' },
		VeneerCopier: { 'data-vn-copier-format': 'text/html' },
		VeneerDrag: { 'data-vn-limited': 'false', 'data-vn-layout': 'grid' },
		VeneerEditor: { 'data-vn-editor-level': '3' },
		VeneerFloater: {
			'data-vn-place': 'top-end',
			'data-vn-inline': '0.25',
			'data-vn-block': '0.75',
			'data-vn-places': 'top-end bottom-end',
			'data-vn-free': 'false',
			'data-vn-step': '4',
		},
		VeneerForm: { 'data-vn-reserved': 'false' },
		VeneerIntake: { 'data-vn-limit-size': '2048', 'data-vn-limit-count': '2' },
		VeneerInterval: { 'data-vn-gap': '3' },
		VeneerMenu: { 'data-vn-targets': 'probe-list probe-part', 'data-vn-detached': 'false' },
		VeneerMode: { 'data-vn-mode': 'dark', 'data-vn-mode-print': 'light' },
		VeneerPalette: { 'data-vn-shortcut': 'k', 'data-vn-limit': '2' },
		VeneerPassword: { 'data-vn-password-duration': '3000' },
		VeneerPlayer: { 'data-vn-player-exclusive': 'false' },
		VeneerRove: { 'data-vn-rove-wrap': 'false' },
		VeneerSplitter: {
			'data-vn-size': '40',
			'data-vn-min': '20',
			'data-vn-max': '80',
			'data-vn-step': '4',
			'data-vn-vertical': 'false',
			'data-vn-collapsible': 'false',
		},
		VeneerTagger: { 'data-vn-limit': '2', 'data-vn-strict': 'false', 'data-vn-min': '2' },
		VeneerTimer: {
			'data-vn-timer-duration': '3000',
			'data-vn-timer-deadline': '2026-08-12T09:00:00Z',
			'data-vn-timer-marks': '2000 1000',
			'data-vn-timer-next': 'probe-part',
		},
		VeneerToaster: {
			'data-vn-limit': '2',
			'data-vn-delay': '3000',
			'data-vn-order': 'descending',
			'data-vn-swipeable': 'false',
			'data-vn-shortcut': 'k',
			'data-vn-overlay': 'false',
		},
		VeneerTree: { 'data-vn-reorder': 'false', 'data-vn-checkable': 'false' },
	})

/** Describes how one option reads its host attributes, as an `Attribute` cell states it. */
export interface SkillAttribute {
	readonly option: string
	readonly names: readonly string[]
	readonly form: 'value' | 'presence' | 'list'
}

/**
 * Reads an `Attribute` cell for the options of its row.
 *
 * @remarks
 * The cell holds `none`, or one code span for each attribute, which `by presence` or `separated by
 * spaces` can follow. As many attributes as options pair in order; one option takes every attribute.
 *
 * @param text - The cell.
 * @param options - The options of the row.
 * @returns One entry for each option, with no name where the cell reads `none`.
 * @throws Thrown when the cell holds another form, or its attributes do not fit the options.
 */
export function readSkillAttributes(
	text: string,
	options: readonly string[],
): readonly SkillAttribute[] {
	if (text === 'none') return options.map((option) => ({ option, names: [], form: 'value' }))
	const [, spans, tail] =
		/^(`[a-z-]+`(?:, `[a-z-]+`)*)(, by presence|, separated by spaces)?$/u.exec(text) ?? []
	const names = readSkillSpans(spans ?? '')
	if (names.length === 0 || (options.length > 1 && options.length !== names.length))
		throw new Error(`No attribute stands in "${text}"`)
	const form =
		tail === ', by presence' ? 'presence' : tail === undefined ? 'value' : ('list' as const)
	return options.map((option, index) => ({
		option,
		names: options.length === 1 ? names : names.slice(index, index + 1),
		form,
	}))
}

/** Describes one token and the value the skill states for a page that sets none. */
export interface SkillToken {
	readonly token: string
	readonly value: string
}

/**
 * Reads the value that each token has without a page's own, from the rows whose `Effect` ends with
 * `without it` or `without them`.
 *
 * @remarks
 * The values stand in the order of the tokens. A value that is a bare token reads as its `var()`.
 *
 * @param markdown - The file's text.
 * @returns One entry for each token of such a row.
 * @throws Thrown when a row states more or fewer values than it has tokens.
 */
export function readSkillTokens(markdown: string): readonly SkillToken[] {
	return readSkillTables(markdown)
		.flat()
		.flatMap(({ Token, Effect = '' }) => {
			const stated = /;([^;]*) without (?:it|them)$/u.exec(Effect)?.[1]
			if (Token === undefined || stated === undefined) return []
			const values = readSkillSpans(stated)
			const tokens = readSkillSpans(Token)
			if (values.length !== tokens.length)
				throw new Error(`No value for each token stands in "${Effect}"`)
			return tokens.map((token, index) => ({
				token,
				value: requireValue(values[index]).replace(/^(--[\w-]+)$/u, 'var($1)'),
			}))
		})
}

/**
 * Reads the values that a sheet gives one token on a page that sets none.
 *
 * @param css - The text of the sheet.
 * @param token - The token, with its two hyphens.
 * @returns Each distinct fallback of a `var()` that reads the token, or, where none has one, each distinct declared value.
 */
export function readTokenDefaults(css: string, token: string): readonly string[] {
	const read = Array.from(
		css.matchAll(new RegExp(String.raw`var\(\s*${token}\s*,([^;}]*)`, 'gu')),
		([, rest = '']) => {
			// The fallback ends at the first bracket that closes more than its own text opened.
			const end = Array.from(rest.matchAll(/\)/gu)).find(
				({ index }) =>
					rest.slice(0, index).split('(').length === rest.slice(0, index).split(')').length,
			)?.index
			return rest.slice(0, end).trim()
		},
	)
	const declared = Array.from(
		css.matchAll(new RegExp(String.raw`(?<![\w-])${token}\s*:([^;}]+)`, 'gu')),
		([, value = '']) => value.trim(),
	)
	return [...new Set(read.length > 0 ? read : declared)]
}

/** Describes one assertion of a card in TypeScript, on one line, that compiles only while the cell is true. */
export interface SkillAssertion {
	readonly column: SkillColumn
	readonly label: string
	readonly code: string
}

/** Holds the one line that opens a module of {@link SkillAssertion} entries, with the types they compare by. */
export const SKILL_ASSERTION_HEAD = [
	"import type * as Browser from '@orkestrel/veneer/browser'",
	"import type { GridInterface } from '@orkestrel/table'",
	"import type { TableBindingInterface } from '@orkestrel/table/browser'",
	"import type { FormInterface } from '@orkestrel/form'",
	"import type { FormBindingInterface } from '@orkestrel/form/browser'",
	'type Same<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false',
	'type Keys<T> = T extends unknown ? keyof T : never',
	'type Detail<E> = E extends CustomEvent<infer D> ? D : never',
	'type Input<F> = F extends (...input: infer A) => unknown ? Required<A> : F extends new (...input: infer A) => unknown ? Required<A> : never',
	'type Place<A, I extends string> = I extends keyof A ? A[I] : unknown',
].join('; ')

/**
 * Builds the assertions that hold only while an engine card lists the exact keys of the engine's
 * options, events, and members.
 *
 * @remarks
 * A table that lists nothing owes an assertion only where the type exists, and the members that every
 * controller shares stand in no card. An assertion names its types in full, so it needs no head.
 *
 * @param card - The card to state.
 * @param declarations - The text that declares the browser types.
 * @returns At most one assertion for each of the three tables.
 */
export function buildSkillNames(card: SkillCard, declarations: string): readonly SkillAssertion[] {
	const shared = "'element' | 'destroyed' | 'destroy'"
	const tables: ReadonlyArray<readonly [SkillColumn, string, readonly string[]]> = [
		['Option', `${card.engine}Options`, card.options],
		['Event', `${card.engine}EventMap`, card.events],
		['Member', `${card.engine}Interface`, card.members],
	]
	return tables
		.filter(([, type, names]) => names.length > 0 || declarations.includes(`interface ${type} `))
		.map(([column, type, names]) => {
			const listed = names.map((name) => `${JSON.stringify(name)}: true`).join(', ')
			return {
				column,
				label: `${card.engine} ${column}`,
				code: `;({ ${listed} }) satisfies Record<Exclude<keyof import('@orkestrel/veneer/browser').${type}, ${shared}>, true>`,
			}
		})
}

/**
 * Builds the type that holds only while a type has the exact keys of a `{ a, b }` cell.
 *
 * @param keys - The keys as the cell lists them, between the braces.
 * @param type - The TypeScript of the type to compare.
 * @returns TypeScript that resolves to `true` or `false`; the keys of a union are those of each member.
 */
export function buildSkillKeys(keys: string, type: string): string {
	const names = keys
		.split(',')
		.map((key) => JSON.stringify(key.trim()))
		.join(' | ')
	return `Same<Keys<${type}>, ${names}>`
}

/**
 * Reads the arguments that a call in a code span names.
 *
 * @param call - The span, such as `move(node, placement)`.
 * @returns Each argument in order; an object literal and a nested call stay whole.
 */
export function readSkillArguments(call: string): readonly string[] {
	const input = /^[^(]*\((.*)\)$/u.exec(call)?.[1]?.trim() ?? ''
	return input === '' ? [] : input.split(/,(?![^{}()]*[})])/u).map((word) => word.trim())
}

/**
 * Reports each argument of a `Member` cell that stands in another place than its parameter in the
 * declaration of the engine's interface.
 *
 * @remarks
 * An object literal names keys of its parameter, which {@link buildSkillAssertions} states.
 *
 * @param cards - The cards to read.
 * @param declared - The parameter names of each method, keyed by interface and member.
 * @returns The label of each such cell with its call and the argument.
 */
export function scanSkillArguments(
	cards: readonly SkillCard[],
	declared: Readonly<Record<string, readonly string[]>>,
): readonly string[] {
	return collectSkillCells(cards, 'Member').flatMap(({ card, label, text }) =>
		readSkillSpans(text).flatMap((call) => {
			const names = declared[`${card.engine}Interface.${call.replace(/\(.*$/u, '')}`] ?? []
			return readSkillArguments(call)
				.filter((word, index) => !word.startsWith('{') && word !== names[index])
				.map((word) => `${label} ${call}: ${word}`)
		}),
	)
}

/** Describes one call of a `Create` cell: the export it names and its arguments. */
export interface SkillCall {
	readonly name: string
	readonly input: readonly string[]
}

/**
 * Reads a `Create` cell, which holds the calls that construct an engine and the words `no factory`
 * and `no plugin`.
 *
 * @param text - The cell, with `; ` between its calls and its words.
 * @param engine - The engine's name.
 * @returns Each call in source order.
 * @throws Thrown when the cell holds another word, or its words disagree with its calls.
 */
export function readSkillCalls(text: string, engine: string): readonly SkillCall[] {
	const parts = text.split('; ')
	const words = parts.filter((part) => !part.startsWith('`')).join('; ')
	const calls = parts.flatMap((part) => {
		const [, call = '', name = ''] = /^`((?:new )?(\w+)\(.*\))`$/u.exec(part) ?? []
		const held = call.startsWith('new ')
			? name === engine
			: [`create${engine}`, `create${engine}Plugin`].includes(name)
		return held ? [{ name, input: readSkillArguments(call) }] : []
	})
	const owed = [
		['no factory', `create${engine}`],
		['no plugin', `create${engine}Plugin`],
	].flatMap(([word = '', name]) => (calls.some((call) => call.name === name) ? [] : [word]))
	if (
		calls.length !== parts.filter((part) => part.startsWith('`')).length ||
		words !== owed.join(', ')
	)
		throw new Error(`No calls of ${engine} stand in "${text}"`)
	return calls
}

/**
 * Builds the assertion of one argument of a `Create` call.
 *
 * @param word - The argument as the cell names it.
 * @param type - The TypeScript of the parameter at its place.
 * @param engine - The engine's name.
 * @returns TypeScript that resolves to `true` while the parameter takes what the word names.
 * @throws Thrown when the word is none that a `Create` cell takes.
 */
export function buildSkillArgument(word: string, type: string, engine: string): string {
	const assertions = new Map([
		['host', `[${type}] extends [Element] ? true : false`],
		['form', `Same<${type}, HTMLFormElement>`],
		['table', `Same<${type}, HTMLTableElement>`],
		['model', `Same<${type}, GridInterface>`],
		['resolve', `Same<${type}, Browser.VeneerTableDocumentHandler>`],
		['options', `Same<${type}, Browser.${engine}Options>`],
		[
			'readListboxAnatomy(host)',
			`[ReturnType<typeof Browser.readListboxAnatomy>, HTMLElement] extends [${type}, Place<Input<typeof Browser.readListboxAnatomy>, "0">] ? true : false`,
		],
	])
	const assertion = assertions.get(word)
	if (assertion === undefined) throw new Error(`No argument stands in "${word}"`)
	return assertion
}

/**
 * Builds the assertion of one `Returns` cell for one member.
 *
 * @remarks
 * The cell holds a type, `{ a, b }`, `{ a, b } | undefined`, `readonly { a, b }[]`, or the word
 * `elements` for members that each hold an element.
 *
 * @param text - The cell.
 * @param type - The TypeScript of what the member holds or returns.
 * @returns TypeScript that resolves to `true` while the cell is true.
 * @throws Thrown when the cell holds another form.
 */
export function buildSkillReturn(text: string, type: string): string {
	if (text === 'elements') return `Same<[${type}] extends [Element] ? true : false, true>`
	const cell = /^`([^`]+)`$/u.exec(text)?.[1]
	if (cell === undefined) throw new Error(`No type stands in "${text}"`)
	const [, list, keys = '', tail] =
		/^(readonly )?\{([^{}]*)\}( \| undefined|\[\])?$/u.exec(cell) ?? []
	if (list !== undefined && tail === '[]') {
		return `[${type}] extends [ReadonlyArray<infer U>] ? ${buildSkillKeys(keys, 'U')} : false`
	}
	if (cell.includes('{')) {
		if (list !== undefined || tail === '[]' || keys === '') {
			throw new Error(`No type stands in "${text}"`)
		}
		const absent = tail === undefined ? 'false' : 'true'
		return `[Same<undefined extends ${type} ? true : false, ${absent}>, ${buildSkillKeys(keys, `NonNullable<${type}>`)}] extends [true, true] ? true : false`
	}
	return `Same<${type}, ${cell.replaceAll(/\b(?:Veneer|Bootstrap)\w+/gu, 'Browser.$&')}>`
}

/**
 * Builds the assertion of one `Detail` cell for one event.
 *
 * @param text - The cell: `none` for `null`, `{}` for an empty object, or `{ a, b }`.
 * @param type - The TypeScript of the event's detail.
 * @returns TypeScript that resolves to `true` while the cell is true.
 * @throws Thrown when the cell holds another form.
 */
export function buildSkillDetail(text: string, type: string): string {
	if (text === 'none') return `Same<${type}, null>`
	if (text === '`{}`') return `Same<${type}, Record<string, never>>`
	const keys = /^`\{ ([^{}]+) \}`$/u.exec(text)?.[1]
	if (keys === undefined) throw new Error(`No detail stands in "${text}"`)
	return buildSkillKeys(keys, type)
}

/**
 * Builds the assertions of one card that compile only while its `Default`, `Returns`, `Detail`, and
 * `Create` cells, and the calls of its `Member` cells, agree with the types of the package.
 *
 * @remarks
 * A `Default` cell states here only whether the caller owes the option. A command row returns
 * nothing, so its cell reads `none` and names no type. A call names every argument it can take, and
 * a `Create` cell leaves out a factory or a plugin only where the package has none. One more
 * assertion holds the engine's default registry to its options, so that a page can spread it.
 *
 * @param card - The card to state.
 * @returns At least one assertion for each cell of the first four columns, and for each `Member` call its count and the keys of each object argument; each goes under {@link SKILL_ASSERTION_HEAD}.
 * @throws Thrown when a cell holds a form that no type reads.
 */
export function buildSkillAssertions(card: SkillCard): readonly SkillAssertion[] {
	const lines: Array<readonly [SkillColumn, string, string]> = []
	const registry = SKILL_DEFAULTS[card.engine]
	if (registry !== undefined)
		lines.push([
			'Default',
			`${card.engine} ${registry}`,
			`[typeof Browser.${registry}] extends [Partial<Browser.${card.engine}Options>] ? true : false`,
		])
	for (const { label, text, row } of collectSkillCells([card], 'Default')) {
		for (const name of readSkillSpans(row.Option ?? '')) {
			const owed = `Record<never, never> extends Pick<Browser.${card.engine}Options, ${JSON.stringify(name)}> ? false : true`
			lines.push(['Default', `${label} ${name}`, `Same<${owed}, ${String(text === 'required')}>`])
		}
	}
	for (const { label, text, row } of collectSkillCells([card], 'Returns')) {
		const member = row.Member ?? ''
		if (member.startsWith('`command=') !== (text === 'none')) {
			throw new Error(`${label} pairs "${member}" with "${text}"`)
		}
		if (text === 'none') lines.push(['Returns', label, 'true'])
		else
			for (const span of readSkillSpans(member)) {
				const held = `Browser.${card.engine}Interface[${JSON.stringify(span.replace(/\(.*$/u, ''))}]`
				const type = span.includes('(') ? `ReturnType<${held}>` : held
				lines.push(['Returns', `${label} ${span}`, buildSkillReturn(text, type)])
			}
	}
	for (const { label, text, row } of collectSkillCells([card], 'Detail')) {
		for (const span of readSkillSpans(row.Event ?? '')) {
			const hook = JSON.stringify(span.replace(/\..*$/u, ''))
			lines.push([
				'Detail',
				`${label} ${span}`,
				buildSkillDetail(text, `Detail<Browser.${card.engine}EventMap[${hook}]>`),
			])
		}
	}
	for (const { label, text } of collectSkillCells([card], 'Create')) {
		const calls = readSkillCalls(text, card.engine)
		for (const { name, input } of calls) {
			const taken = `Input<typeof Browser.${name}>`
			lines.push([
				'Create',
				`${label} ${name}`,
				`Same<${taken}["length"], ${String(input.length)}>`,
			])
			for (const [index, word] of input.entries())
				lines.push([
					'Create',
					`${label} ${name} ${String(index + 1)} ${word}`,
					buildSkillArgument(word, `Place<${taken}, "${String(index)}">`, card.engine),
				])
		}
		for (const name of [`create${card.engine}`, `create${card.engine}Plugin`].filter(
			(owed) => !calls.some((call) => call.name === owed),
		)) {
			lines.push([
				'Create',
				`${label} ${name}`,
				`Same<${JSON.stringify(name)} extends keyof typeof Browser ? true : false, false>`,
			])
		}
	}
	for (const { label, text } of collectSkillCells([card], 'Member')) {
		for (const call of readSkillSpans(text).filter((span) => span.includes('('))) {
			const taken = `Input<Browser.${card.engine}Interface[${JSON.stringify(call.replace(/\(.*$/u, ''))}]>`
			const input = readSkillArguments(call)
			lines.push([
				'Member',
				`${label} ${call}`,
				`Same<${taken}["length"], ${String(input.length)}>`,
			])
			for (const [index, word] of input.entries())
				if (word.startsWith('{'))
					lines.push([
						'Member',
						`${label} ${call} ${String(index + 1)}`,
						buildSkillKeys(word.replaceAll(/[{}]/gu, ''), `Place<${taken}, "${String(index)}">`),
					])
		}
	}
	return lines.map(([column, label, type]) => ({
		column,
		label,
		code: `;(true) satisfies ${type}`,
	}))
}

/**
 * Reads the host part an engine card names, and takes it out of the card's fence.
 *
 * @remarks
 * The `Host` cell opens with the host attribute, or names the command of the button whose
 * `commandfor` holds the host's `id`. A cell with neither leaves the host to another engine, and the
 * part is then the `role` the engine's anatomy reads.
 *
 * @param card - The card to read.
 * @returns The host part and the fence without it.
 * @throws Thrown when the card's fence holds no button for the command its `Host` cell names.
 */
export function readSkillHost(card: SkillCard): SkillHost {
	const cell = card.fields.Host ?? ''
	const attribute = /^`(data-vn-[a-z-]+)/u.exec(cell)?.[1]
	if (attribute !== undefined) {
		return {
			form: 'attribute',
			name: attribute,
			stripped: card.markup.replace(new RegExp(`\\s${attribute}(?:="[^"]*")?(?=[\\s>])`, 'u'), ''),
		}
	}
	const command = /`(--[a-z]+)` button/u.exec(cell)?.[1]
	if (command === undefined) {
		return { form: 'role', name: 'listbox', stripped: card.markup.replace(' role="listbox"', '') }
	}
	const button = requireValue(
		card.markup.match(/<button\b[^>]*>/gu)?.find((tag) => tag.includes(`command="${command}"`)),
	)
	const id = requireValue(/commandfor="([^"]+)"/u.exec(button)?.[1])
	return { form: 'command', name: command, stripped: card.markup.replace(` id="${id}"`, '') }
}

/**
 * Reads the heading each `§` citation of one skill file names, and reports each that no file holds.
 *
 * @remarks
 * The file of a citation is, in this order: the code span before the mark, the layer title that
 * opens the cell before the mark, the file after `of`, the file of the citation that the mark
 * continues with a comma, a semicolon, `or`, or `and`, and the citing file. A heading in a cell ends
 * at punctuation, at the cell's edge, or at a joining word; a heading in a sentence can also stand
 * before a word in lower case.
 *
 * @param path - The citing file's name among `headings`.
 * @param markdown - The citing file's text.
 * @param headings - The headings of each file, keyed by each name a citation gives it.
 * @returns The number of citations, and one line for each heading its file lacks.
 */
export function inspectSkillCitations(
	path: string,
	markdown: string,
	headings: Readonly<Record<string, readonly string[]>>,
): { readonly total: number; readonly unresolved: readonly string[] } {
	const unresolved: string[] = []
	const cited: string[] = []
	for (const line of markdown.replaceAll(SKILL_FENCE, '').split('\n')) {
		const [head = '', ...rest] = line.split('§ ')
		const edge = line.startsWith('|')
			? /^(?:\s*$|[.,;:)]| +\|| (?:or|and) $| of `)/u
			: /^(?:\s*$|[.,;:)]| [a-z])/u
		const former: Array<{ readonly file: string; readonly heading: string }> = []
		for (const [index, text] of rest.entries()) {
			const before = index === 0 ? head : (rest[index - 1] ?? '')
			const last = former.at(-1)
			const file =
				/`([^`]+\.md|enterprise-bootstrap)` $/u.exec(before)?.[1] ??
				/\| +([A-Z][\w &-]*) $/u.exec(before)?.[1] ??
				/^[^|`]* of `([^`]+\.md)`/u.exec(text)?.[1] ??
				(last !== undefined && /^(?:[,;]| or| and) $/u.test(before.slice(last.heading.length))
					? last.file
					: path)
			const [heading] = (headings[file] ?? [])
				.filter((name) => text.startsWith(name) && edge.test(text.slice(name.length)))
				.sort((left, right) => right.length - left.length)
			cited.push(file)
			former.push({ file, heading: heading ?? '' })
			if (heading === undefined) {
				unresolved.push(`${path}: ${file} § ${text.replace(/ *[|.,;:].*$/u, '').trim()}`)
			}
		}
	}
	return { total: cited.length, unresolved }
}

/**
 * Collects the names one skill file takes from the registries of the package, by kind.
 *
 * @remarks
 * A class stands in a `class` attribute or in the `Class` cell of a table. Where the `Token` cell of
 * the same row lists the values of `N`, each value gives one name. A `create*` call on an object is a
 * member of that object and no export.
 *
 * @param markdown - The file's text.
 * @returns The distinct names of each kind, placeholders in place.
 */
export function collectSkillNames(
	markdown: string,
): Readonly<Record<SkillNameKind, readonly string[]>> {
	const cells = readSkillTables(markdown)
		.flat()
		.flatMap(({ Class = '', Token = '' }) => {
			const values = /`N`: ([\d, ]+)/u.exec(Token)?.[1]?.split(', ')
			return readSkillSpans(Class).flatMap((name) =>
				values === undefined
					? [name]
					: values.map((value) => name.replace(/(?<![A-Za-z])N(?![A-Za-z])/u, value.trim())),
			)
		})
	const classes = Array.from(markdown.matchAll(/\bclass="([^"]*)"/gu), ([, value = '']) =>
		value.split(/\s+/u).filter((name) => name !== ''),
	).flat()
	return {
		attribute: [...new Set(markdown.match(/\bdata-(?:vn|bs)-[\w*-]+/gu) ?? [])],
		token: [...new Set(markdown.match(/--(?:vn|bs)-[\w*-]+/gu) ?? [])],
		class: [...new Set([...cells, ...classes])],
		event: [...new Set(markdown.match(/\b[A-Za-z]+\.(?:vn|bs)\.[A-Za-z]+/gu) ?? [])],
		code: [
			...new Set(
				Array.from(markdown.matchAll(/`([A-Z]+(?:_[A-Z]+)+)`/gu), ([, code = '']) => code),
			),
		],
		export: [...new Set(markdown.match(/(?<![.\w])(?:create|Veneer)[A-Z]\w*/gu) ?? [])],
	}
}

/**
 * Checks whether a name of the skill stands in a registry, an uppercase word or `*` standing for any value.
 *
 * @param name - The name as the skill writes it.
 * @param registry - The names the registry holds.
 * @returns If `true`, the registry holds the name or one name of its form; if `false`, it holds none.
 */
export function matchesSkillName(name: string, registry: ReadonlySet<string>): boolean {
	const parts = name.split(SKILL_PLACEHOLDER)
	if (parts.length === 1) return registry.has(name)
	const pattern = new RegExp(`^${parts.map(escapeRegExp).join('[\\w-]+')}$`, 'u')
	return registry.values().some((entry) => pattern.test(entry))
}

/** Lists the layers of the selection ladder, cheapest first, as the `Layer` column of the selection table names them. */
export const SELECTION_LAYERS = Object.freeze(['element', 'bootstrap', 'class', 'engine'] as const)

/** Names one layer of the selection ladder. */
export type SelectionLayer = (typeof SELECTION_LAYERS)[number]

/** Maps a file that an `Open` cell names, or one section of it, to the layer that owns its parts. Any other file lays out parts of several layers. */
export const SELECTION_OWNERS: Readonly<Record<string, SelectionLayer | undefined>> = Object.freeze(
	{
		'classes.md § Composables': 'bootstrap',
		'classes.md § Elements': 'element',
		'engines-components.md': 'engine',
		'engines-content.md': 'engine',
		'engines-forms.md': 'engine',
		'engines-lists.md': 'engine',
		'engines-platform.md': 'engine',
		'paint.md': 'class',
		'scope.md': 'engine',
		'scope.md § Bootstrap families': 'bootstrap',
	},
)

/** Describes one row of the selection table whose layer the opened part does not give, with the reason. */
export interface SelectionException {
	readonly task: string
	readonly layer: SelectionLayer
	readonly reason: string
}

/** Lists each row of the selection table whose layer needs a judgment. */
export const SELECTION_EXCEPTIONS: readonly SelectionException[] = Object.freeze([
	{
		task: 'Load the look',
		layer: 'class',
		reason: 'The row takes the two sheets that hold the classes, and no class of them.',
	},
	{
		task: 'Serve a right-to-left language',
		layer: 'element',
		reason: 'The `dir` attribute turns the page, and the logical classes follow it.',
	},
	{
		task: 'Let the reader choose a theme pack',
		layer: 'class',
		reason: 'The sheet of a pack alone reads `data-vn-theme`, and no engine does.',
	},
	{
		task: 'Write running text',
		layer: 'element',
		reason: 'The elements carry the text, and the opened heading rules type alone.',
	},
	{
		task: 'Play one sound or video',
		layer: 'element',
		reason: 'The opened card of the player sends one file to `controls`, with no engine.',
	},
	{
		task: 'Keep content in the page, with no overlay',
		layer: 'element',
		reason: 'A `section` in the flow of the page does the task, and the classes set its look.',
	},
	{
		task: 'Go to one place',
		layer: 'element',
		reason: 'An `a` with its `href` does the task, and `icon-link` sets a glyph in it.',
	},
	{
		task: 'Offer an action',
		layer: 'bootstrap',
		reason: 'The part is `btn`, and `btn-body` is one more look of it.',
	},
	{
		task: 'Show where a page stands',
		layer: 'bootstrap',
		reason: 'The part is `breadcrumb`, and `breadcrumb-chevron` is one more look of it.',
	},
	{
		task: 'Say that a place holds no record',
		layer: 'bootstrap',
		reason:
			'The heading tells it, and `data-vn-empty` marks a row only where an engine filters the records.',
	},
	{
		task: 'Show how full something is',
		layer: 'element',
		reason: 'The opened Bootstrap heading writes a `meter`, which Bootstrap gives no class.',
	},
])

/**
 * Infers the layer of one row of the selection table from the part that its `Open` cell opens.
 *
 * @remarks
 * A heading with no file is one of `enterprise-bootstrap`, so Bootstrap owns its part, unless the
 * `Take` cell names a higher layer beside it. A file or a
 * section of {@link SELECTION_OWNERS} gives its owner. Any other section gives the highest layer that
 * the `Take` cell names: an engine by its factory, its attribute, or its command, and a class by the
 * registry that holds it.
 *
 * @param row - The row.
 * @param classes - The class names of Bootstrap and of Veneer.
 * @returns The highest layer that the opened headings give, absent where the row opens none.
 * @example
 * inferSelectionLayer({ Take: '`dl`', Open: 'Lists § Description' }, { bootstrap, veneer }) // 'bootstrap'
 */
export function inferSelectionLayer(
	{ Take = '', Open = '' }: Readonly<Record<string, string>>,
	classes: Readonly<Record<'bootstrap' | 'veneer', ReadonlySet<string>>>,
): SelectionLayer | undefined {
	const taken = readSkillSpans(Take)
		.flatMap((span) => span.split(' '))
		.map((name): SelectionLayer => {
			if (/^(?:createVeneer|data-vn-|command=)/u.test(name)) return 'engine'
			if (/^(?:createBootstrap|data-bs-)/u.test(name)) return 'bootstrap'
			if (matchesSkillName(name, classes.bootstrap)) return 'bootstrap'
			return matchesSkillName(name, classes.veneer) ? 'class' : 'element'
		})
	const opened = Open.split('; ').flatMap((route): readonly SelectionLayer[] => {
		const file = /^`([\w-]+\.md)` /u.exec(route)?.[1]
		const sections = route.split(/(?:^|,? )§ /u).slice(1)
		if (file === undefined) {
			return sections.flatMap(() => [
				'bootstrap' as const,
				...taken.filter((layer) => layer !== 'element'),
			])
		}
		return sections.flatMap(
			(section) => SELECTION_OWNERS[`${file} § ${section}`] ?? SELECTION_OWNERS[file] ?? taken,
		)
	})
	return SELECTION_LAYERS.findLast((layer) => opened.includes(layer))
}

/**
 * Reports each row of the selection table whose `Layer` cell differs from the layer of the part it opens.
 *
 * @param rows - The rows of the table.
 * @param classes - The class names of Bootstrap and of Veneer.
 * @param exceptions - The rows that a judgment holds. Default: {@link SELECTION_EXCEPTIONS}.
 * @returns One line for each false cell, and one for each exception that names no row or that {@link inferSelectionLayer} already gives.
 */
export function scanSelectionLayers(
	rows: ReadonlyArray<Readonly<Record<string, string>>>,
	classes: Readonly<Record<'bootstrap' | 'veneer', ReadonlySet<string>>>,
	exceptions: readonly SelectionException[] = SELECTION_EXCEPTIONS,
): readonly string[] {
	return [
		...rows.flatMap((row) => {
			const layer =
				exceptions.find(({ task }) => task === row.Task)?.layer ?? inferSelectionLayer(row, classes)
			return row.Layer === layer
				? []
				: [`${row.Task ?? ''}: reads ${row.Layer ?? 'no layer'}, and opens ${layer ?? 'no part'}`]
		}),
		...exceptions
			.filter(({ task, layer }) => {
				const row = rows.find(({ Task }) => Task === task)
				return row === undefined || inferSelectionLayer(row, classes) === layer
			})
			.map(({ task }) => `${task}: the exception serves no row`),
	]
}

/** Lists the acts that the scope matrix drives on the owner of a component. */
export const SCOPE_ACTS = Object.freeze([
	'press',
	'factory',
	'configure',
	'static',
	'request',
	'settle',
	'stop',
	'destroy',
	'dispose',
	'leave',
	'move',
] as const)

/** Lists the calls that the scope matrix makes from inside a component's teardown. */
export const SCOPE_CALLS = Object.freeze([
	'destroy',
	'stop',
	'start',
	'press',
	'factory',
	'settle',
	'resolve',
] as const)

/**
 * Reads the column defaults declared under a matrix file Defaults table.
 *
 * @param markdown - Raw Markdown text of the matrix file.
 * @returns Frozen default values keyed by condition column name.
 * @throws Thrown when a Defaults row holds a value that is not a valid scalar.
 */
export function readMatrixDefaults(markdown: string): MatrixSubject {
	const entries = readSkillTables(markdown)
		.flat()
		.flatMap((row): ReadonlyArray<readonly [string, MatrixValue]> => {
			const keys = Object.keys(row)
			if (keys.length !== 2 || row.column === undefined || row.default === undefined) return []
			const column = row.column.replace(/^`|`$/gu, '').trim()
			const value = requireValue(
				parseMatrixValue(row.default),
				`Invalid matrix default for ${column}: ${row.default}`,
			)
			return [[column, value]]
		})
	return Object.freeze(Object.fromEntries(entries))
}

/** Lists the columns and the card fields that state the reader's task or a route, so they state no behavior, and `Layer`, which {@link scanSelectionLayers} holds. */
export const CLAIM_ROUTES: readonly string[] = Object.freeze([
	'Task',
	'Read',
	'Layer',
	'Open',
	'Symbols',
	'Take when',
	'Take for',
])

/** Lists the skill files that hold a decision matrix, whose legend and `id` tables the `enterprise-veneer` cases of the tree project read. */
export const CLAIM_MATRICES: readonly string[] = Object.freeze([
	'references/fields.md',
	'references/notices.md',
	'references/records.md',
	'references/surfaces.md',
	'references/ways.md',
])

/** Describes one statement of a skill file: its place, what it is about, the column or the card field it stands in, empty outside a table, and its words. */
export interface SkillStatement {
	readonly path: string
	readonly heading: string
	readonly subject: string
	readonly column: string
	readonly text: string
}

/** Describes one table, fence, list item, or paragraph of a skill section, with a list item's indent. */
export interface SkillBlock {
	readonly form: 'table' | 'fence' | 'entry' | 'paragraph'
	readonly indent: number
	readonly text: string
}

/** Names one word that marks a behavior, and the pattern that finds it outside code spans and quotations. */
export interface ClaimMark {
	readonly mark: string
	readonly pattern: RegExp
}

/** Names one key, code, call, or event that a statement holds, with the form it takes in a case and in a matrix cell, and for an event the form of its hook in {@link readCaseHooks}. */
export interface ClaimGround {
	readonly name: string
	readonly source: RegExp
	readonly cell: RegExp
	readonly hook: RegExp | undefined
}

/**
 * Lists the marks of a behavior, which no row of the role `direction` can hold.
 *
 * @remarks
 * A part of Veneer marks a behavior where a verb follows it, as in `the engine writes`; `leave it to the
 * engine` marks none. A purpose is `to` and a verb, so the words that open a noun after `to` are left out.
 * A result and a clause after `, which` mark the behavior that follows an order in one statement. A verb
 * marks the behavior of a named part where its object follows, as in `an input gives its value`, unless a
 * word such as `that` ties the verb to a noun.
 */
export const CLAIM_MARKS: readonly ClaimMark[] = Object.freeze([
	{ mark: 'expect', pattern: /\bexpect(?:s|ed)?\b/iu },
	{ mark: 'fires', pattern: /\bfires\b/iu },
	{ mark: 'returns', pattern: /\breturns\b/iu },
	{ mark: 'throws', pattern: /\bthrows\b/iu },
	...['engine', 'scope', 'sheet', 'plugin', 'browser'].map((part) => ({
		mark: `the ${part}`,
		pattern: new RegExp(
			String.raw`\bthe ${part} (?:\w+ly |alone |also |never |only |still |then )?(?!as\b|its\b|this\b)(?:[a-z]+(?:s|ed)|can|drew|kept|must|put|ran|sent|took|wrote)\b`,
			'iu',
		),
	})),
	{ mark: 'without it', pattern: /\bwithout (?:it|them)\b/iu },
	{ mark: 'until', pattern: /\buntil\b/iu },
	{ mark: 'so that', pattern: /\bso that\b/iu },
	{ mark: 'while', pattern: /\bwhile\b/iu },
	{
		mark: 'to and a verb',
		pattern:
			/\bto (?!(?:a|all|alone|an|another|any|both|each|either|every|it|its|no|none|nothing|one|that|the|them|these|this|those|twelve|two|which|your)\b)[a-z]{2,}\b/iu,
	},
	{ mark: 'which', pattern: /, which\b/iu },
	{
		mark: 'a result',
		pattern:
			/, (?:and|so) (?:it|they|(?:a|an|each|every|no|the) [\w-]+) (?:[a-z]+ly |also |never |then )?(?:are|can|is|[a-z]{2,}s)\b/iu,
	},
	{
		mark: 'a verb and its object',
		pattern:
			/^(?:(?!\b(?:as|that|what|when|where|which|who|whose)\b).)*?(?<!\b(?:the|a|an|your|each) )\b(?!(?:across|focus|pass|press|unless)\b)[a-z]{3,}s (?:both|its|no|nothing)\b/iu,
	},
])

/** Lists the columns and the card fields whose cells tell the reader what to refuse, to write, or to take, so a noun alone gives a direction there. */
export const CLAIM_ADVICE: readonly string[] = Object.freeze([
	'Refuse',
	'Host',
	'Pair with',
	'Take',
	'Write',
	'Set',
	'Do',
	'Press',
])

/** Lists the verbs by which the skill gives an order to the reader. */
export const CLAIM_ORDERS: readonly string[] = Object.freeze(
	[
		'act add align answer ask author await bind boot build call carry catch change check choose',
		'clone close compare compose confirm construct copy correct count create destroy dispatch do',
		'draw edit empty end enter fill filter find focus fold follow give group guard hand hide hold',
		'hook import insert install join keep key label lay leave let link list listen load lock look',
		'make map mark match meet move name narrow observe offer open paint pass pick plant point press',
		'prevent put reach react read redraw refuse remove render repeat replace report resolve restore',
		'return run sanitize save say scroll search select send serve set show size skip speak split',
		'spread stack stand start state store submit take tell undo unfold unmount wait word wrap write',
	].flatMap((line) => line.split(' ')),
)

/** Finds the order that opens a statement, alone or after the condition it holds under. */
const CLAIM_ORDER = new RegExp(
	[
		String.raw`^(?:(?:and|then),? )?`,
		// A condition ends at its first comma, or at the comma after a list or after `, an empty one included`.
		String.raw`(?:(?:after|ahead|around|as|at|before|beside|between|by|for|from|if|in|inside|on|outside|over|to|under|when|where|while|with|without)\b[^,]*(?:(?:, (?!(?:it|its|no|nothing|the|they)\b)[^,]*)*, (?:and|or) [^,]*|, an? [^,]* included)?, ){0,2}`,
		String.raw`(?:(?:also|and|never|only|then) )?`,
		// The keys Enter and End, a participle, and a noun with its verb open a behavior.
		String.raw`(?!(?:end|enter) (?!(?:a|an|each|every|one|the|your)\b))`,
		String.raw`(?!(?:cut|empty|open|put|read|set|split) (?:after|and|as|at|before|by|from|on|through|until|when|while)\b)`,
		String.raw`(?:${CLAIM_ORDERS.join('|')})\b(?! (?:are|at first|can|closes|does|goes|has|is|lands|leaves|moves|of|opens|returns|runs|starts|stays|was)\b)`,
	].join(''),
	'iu',
)

/** Names a key of the keyboard as the skill writes it in a sentence. */
const CLAIM_KEY =
	/(?<![\w-])(?:Enter|Escape|Tab|Space|Home|End|Page(?:Up|Down)|Backspace|Delete|Arrow(?:Up|Down|Left|Right)|Shift|Control|Alt|Meta|F\d{1,2})(?![\w-])/gu

/** Maps a key to the forms beside its quoted or braced name by which a case can press it. */
const CLAIM_KEY_FORMS: Readonly<Record<string, string>> = Object.freeze({
	Alt: String.raw`\baltKey\b(?!: false)`,
	Control: String.raw`\bctrlKey\b(?!: false)|\bControlOrMeta\b`,
	Meta: String.raw`\bmetaKey\b(?!: false)|\bControlOrMeta\b`,
	Shift: String.raw`\bshiftKey\b(?!: false)`,
	Space: String.raw`\{ \}|\bkey: ' '|\bkeyboard\(' '\)`,
	Tab: String.raw`\.tab\(`,
})

/**
 * Masks the code spans and the quotations of one text, each character as an underscore.
 *
 * @param text - A statement, or a text of several.
 * @returns The text at its own length.
 */
export function maskSkillSpans(text: string): string {
	return text.replaceAll(/`[^`]*`|"[^"]*"/gu, (span) => '_'.repeat(span.length))
}

/**
 * Normalizes a text to the words that a quoted matrix cell can hold.
 *
 * @param text - A statement or a case title.
 * @returns The text without the marks of Markdown and without quotation marks, each run of white space as one space.
 */
export function normalizeClaimText(text: string): string {
	return text
		.replaceAll(/[`"*\\<>[\]|~]/gu, '')
		.replaceAll(/\s+/gu, ' ')
		.trim()
}

/**
 * Renders the first words of a statement, by which a person finds it from its row.
 *
 * @param text - The statement.
 * @returns The first eight words, without marks.
 */
export function renderClaimLead(text: string): string {
	return normalizeClaimText(text).split(' ').slice(0, 8).join(' ')
}

/**
 * Collects the marks of a behavior that one statement holds outside its code spans and its quotations.
 *
 * @param text - The statement.
 * @returns The name of each mark, in the order of {@link CLAIM_MARKS}.
 */
export function collectClaimMarks(text: string): readonly string[] {
	const masked = maskSkillSpans(text)
	return CLAIM_MARKS.filter(({ pattern }) => pattern.test(masked)).map(({ mark }) => mark)
}

/**
 * Checks whether a text is a route alone: one heading of the skill after its mark, or several.
 *
 * @param text - The statement.
 * @param headings - The headings of the skill, whose files a guides case resolves.
 * @returns If `true`, the text is a citation such as `§ Write a button` and no word more; if `false`, it states something of its own.
 */
export function matchesClaimRoute(text: string, headings: readonly string[]): boolean {
	return text.split(/, (?=(?:`[\w-]+\.md` )?§ )/u).every((route) => {
		const title = /^(?:`[\w-]+\.md` )?§ (.+)$/u.exec(route)?.[1]
		return title !== undefined && headings.includes(title)
	})
}

/**
 * Checks whether the form of a statement admits the role `direction`.
 *
 * @remarks
 * Every other form is a claim, whatever its section. {@link collectClaimMarks} still refuses a direction
 * that states a behavior beside its order. A false noun in a column of {@link CLAIM_ADVICE} keeps its form,
 * so a second reader checks those cells.
 *
 * @param statement - The statement.
 * @param headings - The headings of the skill.
 * @returns If `true`, the statement opens with an order of {@link CLAIM_ORDERS}, is a route alone, opens its cell in a column of {@link CLAIM_ADVICE}, or names the reader in `Written by`; if `false`, a case must prove it.
 */
export function matchesClaimDirection(
	{ subject, column, text }: SkillStatement,
	headings: readonly string[],
): boolean {
	return (
		CLAIM_ORDER.test(maskSkillSpans(text)) ||
		matchesClaimRoute(text, headings) ||
		// After a colon the subject ends in the words before it, and the statement gives a reason.
		(CLAIM_ADVICE.includes(column) && subject.split(' > ').at(-1) === column) ||
		(column === 'Written by' && text === 'You')
	)
}

/**
 * Reads the keys of one object literal, and none of an object inside it.
 *
 * @param source - The source between the braces.
 * @param offset - Offset at which to start. Default: `0`.
 * @param previous - The token before the offset. Default: a comma, as an entry follows.
 * @returns Each key, in source order.
 * @example
 * readCaseKeys("open: { shut: 1 }, close() {}, 'move': go") // ['open', 'close', 'move']
 */
export function readCaseKeys(source: string, offset = 0, previous = ','): readonly string[] {
	const token = readCaseToken(source, offset, previous)
	if (token.text === '') return []
	const next = scanCaseGroup(source, token.start) ?? token.end
	const left = readCaseKeys(source, next, next === token.end ? token.text : ')')
	const key = token.title ?? token.text
	return previous === ',' && /^[\w$]+$/u.test(key) ? [key, ...left] : left
}

/**
 * Reads the event hooks that a case passes: each key of an `on` object.
 *
 * @param body - The body of a case, as {@link renderCaseSource} writes it.
 * @returns For an `on` object inside a call that names an engine, the event of each key, such as `change.vn.listbox`; for one outside such a call, the key alone.
 * @example
 * readCaseHooks('createVeneerListbox(host, { on: { change: record } })') // ['change.vn.listbox']
 */
export function readCaseHooks(body: string): readonly string[] {
	const calls = Array.from(
		body.matchAll(/(Veneer|Bootstrap)(?!Plugins\b)([A-Z][a-z]+)\w*\(/gu),
		({ 0: name, 1: brand, 2: family = '', index }) => ({
			start: index,
			end: scanCaseGroup(body, index + name.length - 1) ?? index,
			event: `${brand === 'Veneer' ? 'vn' : 'bs'}.${family.toLowerCase()}`,
		}),
	)
	return Array.from(body.matchAll(/\bon: ?\{/gu)).flatMap(({ 0: text, index }) => {
		const open = index + text.length
		const event = calls.findLast(({ start, end }) => start < index && index < end)?.event
		return readCaseKeys(body.slice(open, (scanCaseGroup(body, open - 1) ?? open) - 1)).map((key) =>
			event === undefined ? key : `${key}.${event}`,
		)
	})
}

/**
 * Reads the names of one statement that its proof must hold: each key, error code, call, and event.
 *
 * @remarks
 * A code, a call, and an event count in a code span alone. A key also counts in the sentence, where the
 * skill writes most of them. A verb that opens a statement, as in `Enter the name`, is no key. A case holds
 * a key as it presses it: quoted, braced, or as the flag of an event. It holds an event by the event's
 * whole name, by the registry of its engine, or by a hook of `on`.
 *
 * @param text - The statement.
 * @returns Each name one time, with the pattern of a case and the pattern of a matrix cell.
 */
export function readClaimGrounds(text: string): readonly ClaimGround[] {
	const spans = readSkillSpans(text)
	const prose = maskSkillSpans(text).replace(
		/^(?:Enter|End|Space|Delete|Shift|Control) (?=(?:a|all|an|each|every|one|the|your)\b)/u,
		'',
	)
	const keys = [
		...(prose.match(CLAIM_KEY) ?? []),
		...spans.flatMap((span) => (/^[\w+]+$/u.test(span) ? (span.match(CLAIM_KEY) ?? []) : [])),
		...Array.from(
			prose.matchAll(/(?<=\S )(Left|Right|Up|Down)\b/gu),
			([, side = '']) => `Arrow${side}`,
		),
		...(/\barrow keys?\b/iu.test(prose) ? ['Arrow'] : []),
	]
	return [
		...[...new Set(keys)].map((name) => ({
			name,
			source: new RegExp(
				[
					String.raw`['"\x60{+/]${name === 'Arrow' ? 'Arrow(?:Up|Down|Left|Right)' : name}['"\x60}+>/]`,
					...(CLAIM_KEY_FORMS[name] === undefined ? [] : [CLAIM_KEY_FORMS[name]]),
				].join('|'),
				'u',
			),
			cell:
				name === 'Arrow'
					? /\b(?:arrow\w*|up|down|left|right)\b/iu
					: new RegExp(String.raw`\b(?:${name}|${name.replace(/^Arrow/u, '')})\b`, 'iu'),
			hook: undefined,
		})),
		...[...new Set(spans)].flatMap((span): readonly ClaimGround[] => {
			const call = /^(?:[\w$]+\.)*([a-z]\w*)\(/u.exec(span)?.[1]
			const [, hook, brand, family = ''] = /^([a-z]\w*)\.(vn|bs)\.(\w+)$/iu.exec(span) ?? []
			if (/^[A-Z]+(?:_[A-Z]+)+$/u.test(span)) {
				const code = new RegExp(String.raw`\b${span}\b`, 'u')
				return [{ name: span, source: code, cell: code, hook: undefined }]
			}
			if (call !== undefined)
				return [
					{
						name: span,
						source: new RegExp(String.raw`\b${call}\(`, 'u'),
						cell: new RegExp(String.raw`\b${call}\b`, 'u'),
						hook: undefined,
					},
				]
			if (hook === undefined || /^[A-Z]+$/u.test(hook)) return []
			// `FAMILY` stands for each engine of its brand.
			const owner = /^[A-Z]+$/u.test(family) ? String.raw`[a-z]+` : family
			const registry = `${brand === 'vn' ? 'VENEER' : 'BOOTSTRAP'}_${/^[A-Z]+$/u.test(family) ? '[A-Z]+' : family.toUpperCase()}_EVENTS`
			return [
				{
					name: span,
					source: new RegExp(
						String.raw`\b${hook}\.${brand ?? ''}\.${owner}\b|\b${registry}\.${hook}\b`,
						'u',
					),
					cell: new RegExp(String.raw`\b${hook}\b`, 'u'),
					hook: new RegExp(String.raw`^${hook}(?:\.${brand ?? ''}\.${owner})?$`, 'u'),
				},
			]
		}),
	]
}

/**
 * Splits one text into its statements: at a sentence end, at a semicolon, and at a colon, never inside a code span or a quotation.
 *
 * @param text - A paragraph, a list item, or a cell.
 * @returns Each statement without its closing mark, with the statement before a colon as the subject of the one after it.
 */
export function splitSkillStatements(
	text: string,
): ReadonlyArray<Pick<SkillStatement, 'subject' | 'text'>> {
	const masked = maskSkillSpans(text)
	const cuts = [...masked.matchAll(/(?<=[.?!][)\]]*)\s+|[;:]\s+/gu)]
	const pieces = [0, ...cuts.map((cut) => cut.index + cut[0].length)].map((start, index) => ({
		joint: index === 0 ? '' : (cuts[index - 1]?.[0].trim() ?? ''),
		text: text
			.slice(start, cuts[index]?.index)
			.replace(/[.;:]\s*$/u, '')
			.trim(),
	}))
	return pieces.flatMap(({ joint, text: piece }, index) =>
		/[\p{L}\p{N}]/u.test(piece)
			? [{ subject: joint === ':' ? (pieces[index - 1]?.text ?? '') : '', text: piece }]
			: [],
	)
}

/**
 * Reads the blocks of one skill section in source order.
 *
 * @param section - The section's text, with or without its heading.
 * @returns Each block, a wrapped line joined to the line it continues.
 */
export function readSkillBlocks(section: string): readonly SkillBlock[] {
	const marker = String.raw`[ \t]*(?:[-*+]|\d+[.)])[ \t]+`
	const pattern = new RegExp(
		String.raw`(?<table>(?:^\|[^\n]*(?:\n|$))+)|^(?<fence>~~~)$|^(?<indent>[ \t]*)(?:[-*+]|\d+[.)])[ \t]+(?<entry>[^\n]+(?:\n(?!${marker}|\||~~~)[ \t]*[^\s][^\n]*)*)|^(?<paragraph>[ \t]*[^\s][^\n]*(?:\n(?!${marker}|\||~~~)[ \t]*[^\s][^\n]*)*)`,
		'gmu',
	)
	return Array.from(
		section
			.replaceAll(SKILL_FENCE, '~~~')
			.replaceAll(/^#{1,6} [^\n]*$/gmu, '')
			.matchAll(pattern),
		({ groups = {} }): SkillBlock => {
			const { table, fence, entry, paragraph = '', indent = '' } = groups
			if (table !== undefined) return { form: 'table', indent: 0, text: table.trim() }
			if (fence !== undefined) return { form: 'fence', indent: 0, text: '' }
			return {
				form: entry === undefined ? 'paragraph' : 'entry',
				indent: indent.length,
				text: (entry ?? paragraph).replaceAll(/\s+/gu, ' ').trim(),
			}
		},
	)
}

/**
 * Finds the block that leads another in: the line that ends in a colon before its list or its table.
 *
 * @param blocks - The blocks of one section.
 * @param index - The position of the list item or the table that the line leads in.
 * @returns The block that leads it in, absent where none does.
 */
export function findSkillLeader(
	blocks: readonly SkillBlock[],
	index: number,
): SkillBlock | undefined {
	const block = blocks[index]
	if (block?.form !== 'entry' && block?.form !== 'table') return undefined
	const leader =
		block.form === 'table'
			? blocks[index - 1]
			: blocks
					.slice(0, index)
					.findLast(({ form, indent }) => form !== 'entry' || indent < block.indent)
	return leader?.text.endsWith(':') === true ? leader : undefined
}

/**
 * Reads the cells of one pipe table that no named column holds, each with its row's subject.
 *
 * @param table - The table's text.
 * @param held - The columns to leave out.
 * @returns Each cell after the first of its row, whose subject names the row's first cell and the cell's column. In a table of the columns `Field` and `Value`, the field is the column.
 */
export function readSkillCells(
	table: string,
	held: readonly string[],
): ReadonlyArray<Pick<SkillStatement, 'subject' | 'column' | 'text'>> {
	return (readSkillTables(table)[0] ?? []).flatMap((row) => {
		if (row.Field !== undefined && row.Value !== undefined)
			return held.includes(row.Field)
				? []
				: [{ subject: row.Field, column: row.Field, text: row.Value }]
		const [first, ...cells] = Object.entries(row)
		return cells
			.filter(([column]) => !held.includes(column))
			.map(([column, text]) => ({ subject: `${first?.[1] ?? ''} > ${column}`, column, text }))
	})
}

/**
 * Reads the statements of one skill file that no other check holds, in source order.
 *
 * @remarks
 * A statement is a part of a paragraph, of a list item, or of a table cell, as {@link splitSkillStatements}
 * cuts it. The frontmatter, the headings, the fences, and the line that leads a list or a table in hold
 * none, and neither do the `Reading` and `Axes` sections and the `id` tables of {@link CLAIM_MATRICES}. The
 * first cell of a row names its subject. In a table of the columns `Field` and `Value`, the first cell
 * names the column. {@link CLAIM_ROUTES} take a column out of every table, and {@link SKILL_COLUMNS} out of
 * the tables of an engine card, where the direct readings hold them.
 *
 * @param path - The file's path relative to the skill's directory.
 * @param markdown - The file's text.
 * @returns Each statement, whose subject joins the lead-in words, the first cell and the column, and the statement before its colon.
 */
export function readSkillStatements(path: string, markdown: string): readonly SkillStatement[] {
	const matrix = CLAIM_MATRICES.includes(path)
	return markdown
		.replace(/^---\n[\s\S]*?\n---\n/u, '')
		.replaceAll(SKILL_FENCE, '~~~')
		.split(/^(?=#{1,6} )/mu)
		.flatMap((section) => {
			const heading = readSkillHeadings(section)[0] ?? ''
			if (matrix && ['Reading', 'Axes'].includes(heading)) return []
			const held = heading.startsWith('Veneer') ? [...CLAIM_ROUTES, ...SKILL_COLUMNS] : CLAIM_ROUTES
			const blocks = readSkillBlocks(section)
			return blocks.flatMap((block, index) => {
				if (matrix && /^\|\s*id\s*\|/u.test(block.text)) return []
				const leader = findSkillLeader(blocks, index)
				const lead =
					leader === undefined ? '' : (splitSkillStatements(leader.text).at(-1)?.text ?? '')
				const leads = findSkillLeader(blocks, index + 1) === block
				const parts =
					block.form === 'table'
						? readSkillCells(block.text, held)
						: [{ subject: '', column: '', text: block.text }]
				return parts.flatMap((part) =>
					splitSkillStatements(part.text)
						.slice(0, leads ? -1 : undefined)
						.map(({ subject, text }) => ({
							path,
							heading,
							subject: [lead, part.subject, subject].filter((word) => word !== '').join(' > '),
							column: part.column,
							text,
						})),
				)
			})
		})
}
