import type { CaptureDeclaration, CaptureDestination, CaptureRun } from '../../../tests/types.js'
import type { FixtureGeometry, FixtureReadRefusal, FixtureWrite } from './types.js'
import { mkdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { encodeCapturePicture } from '../../units/helpers.ts'

export const INPUTS = ['src/**', 'behavior/**', 'fixture with spaces.config.ts'] as const
export const VARIANTS = ['light-1280', 'dark-1280', 'light-390', 'dark-390'] as const
export const MAIL = 'showcase journeys fixture body'
export const QUOTED = 'showcase journeys retains \'mail\' (reader) + "quotes"'
export const BOARD = 'showcase journeys fixture board'
export const FILES = 'showcase journeys fixture files'
export const PORTFOLIOS = [
	{ portfolio: 'states', directory: 'tmp/captures/states', scoped: true },
	{ portfolio: 'files-focused', directory: 'tmp/captures/files-focused', scoped: false },
] as const
export const PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jNxoAAAAASUVORK5CYII=',
	'base64',
)

/** Supplies product input edits that retain distinct pixel stale classifications. */
export const READER_PRODUCT_INPUTS = Object.freeze([
	'src/mail/view.ts',
	'src/shared/theme.ts',
] as const)

/** Supplies the two declaration populations refused at publication and read time. */
export const COLLECTION_POPULATIONS = Object.freeze(['changed', 'partial'] as const)

/** Supplies the collection receipt members whose exact bytes are bound. */
export const COLLECTION_MEMBERS = Object.freeze(['run', 'report'] as const)

/** Supplies the actual reader entries for refusal and framing observations. */
export const READER_COMMANDS = Object.freeze(['preflight', 'contact-sheets'] as const)

/** Supplies distinct image dimensions for reader observations and contact-sheet artifacts. */
export const MIXED_PICTURES: Readonly<Record<string, FixtureGeometry>> = Object.freeze({
	'mail-screen': Object.freeze({ width: 128, height: 256 }),
	'mail-reader': Object.freeze({ width: 128, height: 128 }),
})

/** Supplies invalid pixel widths beside valid image restoration controls. */
export const INVALID_PICTURE_WIDTHS = Object.freeze([0, 2049, 1.5] as const)

/** Pairs each unchanged invalid read selection with its exact refusal reason. */
export const READ_REFUSALS = Object.freeze<readonly FixtureReadRefusal[]>([
	{
		selection: { selector: 'pages:absent', variants: ['light-390'] },
		reason: 'Empty or unknown selector',
	},
	{ selection: { selector: 'pages:mail', variants: [] }, reason: 'Invalid capture selection' },
	{ selection: { selector: 'pages:mail', variants: ['absent'] }, reason: 'Empty selection' },
	{
		selection: { selector: 'pages:mail', variants: ['light-390'], state: 'board-screen' },
		reason: 'Empty selection',
	},
	{
		selection: { selector: 'pages:mail', variants: ['light-390'], case: BOARD },
		reason: 'Empty selection',
	},
	{
		selection: { selector: 'pages:mail', variants: ['light-390'], portfolio: 'files-focused' },
		reason: 'Empty or unknown selector',
	},
	{ selection: { selector: 'vue', portfolio: 'vue' }, reason: 'Invalid capture selection' },
])

/** Supplies full fixture declarations, including behavior-only and inapplicable cases.
 * @param variant - The producing variant.
 * @param vue - If true, supplies the separate Vue population; if false, supplies browser owners.
 * @returns The authored external case population.
 */
export function fixtureDeclarations(variant: string, vue = false): readonly CaptureDeclaration[] {
	if (vue)
		return [
			{
				case: 'vue fixture home',
				owner: 'vue:home',
				variant,
				eligible: true,
				states: ['vue-home'],
			},
		]
	return [
		{
			case: MAIL,
			owner: 'pages:mail',
			variant,
			eligible: true,
			states: ['mail-screen', 'mail-reader'],
		},
		{ case: QUOTED, owner: 'pages:mail', variant, eligible: true, states: ['mail-quotes'] },
		{ case: BOARD, owner: 'examples:board', variant, eligible: true, states: ['board-screen'] },
		{
			case: FILES,
			owner: 'examples:files',
			variant,
			eligible: ['light-390', 'dark-1280'].includes(variant),
			states: ['files-reading'],
		},
		{
			case: 'showcase journeys fixture behavior',
			owner: 'pages:mail',
			variant,
			eligible: true,
			states: [],
		},
	]
}

/** Supplies the fixture's physical mapping, independently of engine key/path helpers.
 * @param declarations - The complete authored case population.
 * @returns The eligible output population with explicit own/shared/test attribution.
 */
export function fixtureDestinations(
	declarations: readonly CaptureDeclaration[],
): readonly CaptureDestination[] {
	return declarations
		.filter((entry) => entry.eligible)
		.flatMap((entry) =>
			entry.states.map((state) => {
				const [scope, part] = entry.owner.split(':')
				if (scope === undefined || part === undefined) throw new Error('Invalid fixture owner')
				const focused = entry.case === FILES && state === 'files-reading'
				const vue = scope === 'vue'
				const variant = focused ? `${entry.variant.split('-')[0]}-320` : entry.variant
				return {
					portfolio: vue ? 'vue' : focused ? 'files-focused' : 'states',
					state,
					scope,
					part,
					variant,
					project: `${vue ? 'vue' : 'journey'}:${entry.variant}`,
					case: entry.case,
					file: vue
						? `tmp/captures/vue/${state}--${variant}.png`
						: focused
							? `tmp/captures/files-focused/${state}--${variant}.png`
							: `tmp/captures/states/${scope}/${state}--${variant}.png`,
					sources: {
						own: [scope === 'pages' ? 'src/mail/**' : 'src/board/**'],
						shared: ['src/shared/**'],
						tests: ['behavior/**', 'fixture with spaces.config.ts'],
					},
				}
			}),
		)
}

/** Writes a real external reporter, closing records, and PNG bytes from inert fixture data.
 * @param input - The requested external outputs and optional negative control.
 * @returns Nothing after the files have been closed.
 * @remarks It implements only the producer protocol; the production engine owns validation and publication.
 */
export function writeFixtureOutputs(input: FixtureWrite): void {
	const start = Date.now()
	const reports = input.variants.map((variant) => {
		const authored = fixtureDeclarations(variant, input.vue)
		const declarations =
			input.population === 'partial'
				? authored.slice(1)
				: input.population === 'changed'
					? authored.map((entry) =>
							entry.case === MAIL ? { ...entry, states: [...entry.states, 'mail-extra'] } : entry,
						)
					: input.population === 'files'
						? authored.map((entry) =>
								entry.case === FILES
									? { ...entry, states: [...entry.states, 'files-empty'] }
									: entry,
							)
						: authored
		const full = input.duplicate
			? [
					...declarations,
					{
						...declarations[0],
						case: 'duplicate fixture case',
						owner: 'pages:mail',
						variant,
						eligible: true,
						states: ['mail-screen'],
					},
				]
			: declarations
		if (
			typeof input.picture === 'object' &&
			Object.keys(input.picture).some(
				(state) => !full.some((entry) => entry.states.includes(state)),
			)
		)
			throw new Error('Fixture geometry names an undeclared state')
		const registry = fixtureDestinations(full)
		const request = input.request
		const passed = full.filter(
			(entry) =>
				entry.eligible &&
				(request === undefined ||
					((request.selector === 'all' ||
						entry.owner === request.selector ||
						entry.owner.startsWith(`${request.selector}:`)) &&
						(request.case === undefined || request.case === entry.case) &&
						(request.command === 'journey' || entry.states.length > 0))),
		)
		const emitted = input.capture
			? registry
					.filter(
						(entry) =>
							passed.some((test) => test.case === entry.case) &&
							(request?.state === undefined || request.state === entry.state),
					)
					.map((entry) => ({ ...entry, duration: 1 }))
			: []
		if (input.fault !== 'stale-image')
			for (const entry of emitted) {
				mkdirSync(dirname(resolve(entry.file)), { recursive: true })
				const geometry =
					typeof input.picture === 'object'
						? (input.picture[entry.state] ?? { width: 128, height: 128 })
						: { width: 128, height: 128 }
				writeFileSync(
					entry.file,
					input.picture
						? encodeCapturePicture(
								{
									...geometry,
									pixels: Uint8Array.from(
										{ length: geometry.width * geometry.height * 3 },
										(_, index) =>
											(index * 17 +
												(entry.state.codePointAt(index % entry.state.length) ?? 0) +
												(entry.variant.codePointAt(index % entry.variant.length) ?? 0)) %
											256,
									),
								},
								false,
							)
						: PNG,
				)
			}
		const record = input.records[variant]
		if (record === undefined) throw new Error('Missing fixture record path')
		const complete = full.filter((entry) => entry.eligible).length === passed.length
		// The artifact mirrors the closing case's coverage header, record binding, and page trees,
		// in one file per invocation beside the per-variant copy a later run replaces.
		const invocation =
			request === undefined ? basename(dirname(record)) : `${request.id}/${request.stage}`
		const artifact = `tmp/journey/runs/${invocation}/${variant}.txt`
		const copy = `tmp/journey/${variant}${complete ? '' : '-scoped'}.txt`
		const journal = [
			`# ${variant}`,
			`coverage=${complete ? 'complete' : request?.case === undefined ? 'scoped' : 'case-scoped'}`,
			`record=${input.journal === 'foreign' ? `${record}.foreign` : record}`,
			...(input.journal === 'foreign' ? [] : passed.map((entry) => `case-ran=${entry.case}`)),
			...new Set(
				input.journal === 'blind'
					? []
					: passed
							.filter((entry) => entry.owner.startsWith('pages:'))
							.map((entry) => entry.owner.slice('pages:'.length))
							.map(
								(part) =>
									`observe ${part.charAt(0).toUpperCase()}${part.slice(1)} page accessibility and focus order: fixture`,
							),
			),
			'',
		].join('\n')
		for (const file of [artifact, copy]) {
			mkdirSync(dirname(resolve(file)), { recursive: true })
			writeFileSync(file, journal)
		}
		const run: CaptureRun = {
			version: 1,
			...(request === undefined
				? {}
				: {
						request,
						identity: {
							id: request.id,
							stage: request.stage,
							pid: request.pid,
							config: request.config,
						},
					}),
			variant,
			time: new Date().toISOString(),
			complete,
			reference: false,
			artifact: {
				file: artifact,
				digest: createHash('sha256').update(journal).digest('hex'),
			},
			declarations: full,
			registry,
			passed: passed.map((entry) => entry.case),
			observed: passed.flatMap((entry) => entry.states),
			entries: emitted,
		}
		const mutated =
			input.fault === 'identity'
				? { ...run, identity: { ...run.identity, id: 'foreign' } }
				: input.fault === 'observations'
					? { ...run, observed: run.observed.slice(1) }
					: input.fault === 'projection'
						? { ...run, entries: run.entries.slice(1) }
						: input.fault === 'declarations'
							? { ...run, declarations: run.declarations.slice(1) }
							: input.fault === 'duration'
								? { ...run, entries: run.entries.map((entry) => ({ ...entry, duration: 2 })) }
								: input.fault === 'stale-record'
									? { ...run, time: new Date(0).toISOString() }
									: input.fault === 'outside'
										? {
												...run,
												registry: run.registry.map((entry) => ({
													...entry,
													sources: { ...entry.sources, own: ['outside.ts'] },
												})),
												entries: run.entries.map((entry) => ({
													...entry,
													sources: { ...entry.sources, own: ['outside.ts'] },
												})),
											}
										: input.fault === 'path'
											? {
													...run,
													entries: run.entries.map((entry) => ({
														...entry,
														file: '../escape.png',
													})),
												}
											: input.fault === 'complete'
												? { ...run, complete: !run.complete }
												: input.fault === 'reference'
													? { ...run, reference: !run.reference }
													: input.fault === 'artifact'
														? {
																...run,
																artifact: {
																	file: artifact,
																	digest: createHash('sha256')
																		.update(`${journal}another run\n`)
																		.digest('hex'),
																},
															}
														: run
		if (input.fault !== 'missing-record' || variant !== input.variants.at(-1)) {
			mkdirSync(dirname(resolve(record)), { recursive: true })
			writeFileSync(record, input.fault === 'invalid-record' ? '{' : JSON.stringify(mutated))
			if (input.fault === 'stale-record') utimesSync(record, new Date(0), new Date(0))
		}
		return {
			name: `fixture-${variant}.test.ts`,
			status: 'passed',
			startTime: start,
			endTime: Date.now(),
			assertionResults: full.map((entry) => ({
				fullName: entry.case,
				status: passed.some((test) => test.case === entry.case) ? 'passed' : 'pending',
				duration: 1,
				meta: { owner: entry.owner, variant, eligible: entry.eligible, states: entry.states },
			})),
		}
	})
	if (input.fault === 'own-during') writeFileSync('src/mail/view.ts', randomUUID())
	if (input.fault === 'shared-add-during') writeFileSync('src/shared/new.ts', randomUUID())
	if (input.fault === 'test-during') writeFileSync('behavior/journeys.ts', randomUUID())
	mkdirSync(dirname(resolve(input.report)), { recursive: true })
	writeFileSync(
		input.report,
		JSON.stringify({
			success: true,
			numFailedTests: 0,
			numFailedTestSuites: 0,
			startTime: start,
			testResults: reports,
		}),
	)
	if (input.fault === 'failed-child') process.exitCode = 7
	if (input.fault === 'signal') process.kill(process.pid, 'SIGTERM')
}

/** Reads exact inherited manifest bytes for failure and journey comparisons.
 * @param root - The scratch workspace.
 * @returns The exact bytes, or undefined before the first capture.
 */
export function readFixtureManifest(root: string): string | undefined {
	try {
		return readFileSync(resolve(root, 'tmp/captures/states/manifest.json'), 'utf8')
	} catch (error) {
		if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined
		throw error
	}
}
