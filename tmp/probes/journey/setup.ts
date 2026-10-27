import type { RequestFile, RunnerStateRefusal } from './types.ts'
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { resolve } from 'node:path'
import { attempt, isRecord } from '@orkestrel/contract'
import { waitForEvent } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { IntegrityFixture } from '../stale/Fixture.ts'

export const ROOT = resolve(import.meta.dirname, '../../..')
export const COMMANDS = Object.freeze(['journey', 'capture'] as const)

/** Supplies the four independent real-wrapper project variants. */
export const WRAPPER_VARIANTS = Object.freeze([
	'light-390',
	'dark-390',
	'light-1280',
	'dark-1280',
] as const)

export const STATE_REFUSALS: readonly RunnerStateRefusal[] = [
	{ title: 'missing lookup', args: ['--state', 'mail-screen'], environment: {} },
	{
		title: 'stale lookup',
		args: ['--state', 'mail-screen'],
		environment: { JOURNEY_FIXTURE_LOOKUP: '1', JOURNEY_FIXTURE_DRIFT: '1' },
	},
	{
		title: 'outside selector',
		args: ['--state', 'board-screen'],
		environment: { JOURNEY_FIXTURE_LOOKUP: '1' },
	},
	{
		title: 'case disagreement',
		args: ['--state', 'mail-screen', '--case', 'showcase journeys fixture board'],
		environment: { JOURNEY_FIXTURE_LOOKUP: '1' },
	},
]
export const REFUSALS = Object.freeze([
	{ title: 'bare invocation', args: [], message: 'Selectors:' },
	{ title: 'unknown scope', args: ['missing'], message: 'Unknown scope: missing' },
	{ title: 'unknown group', args: ['reference:missing'], message: 'Unknown group: missing' },
	{
		title: 'unknown section',
		args: ['reference:forms:missing'],
		message: 'Unknown section: missing',
	},
	{ title: 'unknown part', args: ['pages:missing'], message: 'Unknown part: missing' },
	{ title: 'obsolete owner', args: ['reference:content:table'], message: 'Unknown section: table' },
	{
		title: 'unknown variant',
		args: ['pages:mail', '--variant', 'missing'],
		message: 'Unknown variant: missing',
	},
	{
		title: 'unsupported mode',
		args: ['pages:mail', '--mode', 'vue'],
		message: 'Unknown option: --mode',
	},
	{
		title: 'missing option value',
		args: ['pages:mail', '--variant'],
		message: 'Missing value: --variant',
	},
])

export const WRAPPER_CASES = Object.freeze([
	{
		title: 'parent-pid gate',
		parent: false,
		matched: true,
		mode: 'test',
		control: { parent: true, matched: true, mode: 'test' },
		exit: 0,
		selected: false,
		message: '',
	},
	{
		title: 'argument match',
		parent: true,
		matched: true,
		mode: 'test',
		control: { parent: true, matched: false, mode: 'test' },
		exit: 0,
		selected: true,
		message: '',
	},
	{
		title: 'argument mismatch refusal',
		parent: true,
		matched: false,
		mode: 'test',
		control: { parent: true, matched: true, mode: 'test' },
		exit: 1,
		selected: false,
		message: 'Journey selection request arguments differ from the process arguments',
	},
	{
		title: 'Vue refusal',
		parent: true,
		matched: true,
		mode: 'vue',
		control: { parent: true, matched: true, mode: 'test' },
		exit: 1,
		selected: false,
		message: 'Journey selection requests are unavailable in Vue mode',
	},
])

/** Supplies malformed wire fields for real-wrapper protocol refusals. */
export const WRAPPER_REFUSALS = Object.freeze([
	{ patch: { version: 2 }, message: 'invalid version' },
	{ patch: { id: '../request' }, message: 'invalid identity' },
	{ patch: { id: 'CON' }, message: 'invalid identity' },
	{ patch: { stage: '' }, message: 'invalid identity' },
	{ patch: { config: 'configs/app/other.config.ts' }, message: 'invalid config' },
	{ patch: { state: '' }, message: 'invalid state' },
	{ patch: { command: 'journey', state: 'mail-screen' }, message: 'invalid state' },
	{ patch: { variants: ['missing'] }, message: 'invalid command, selector, variants, or case' },
	{ patch: { variants: [] }, message: 'invalid command, selector, variants, or case' },
	{ patch: { case: 42 }, message: 'invalid command, selector, variants, or case' },
	{ patch: { selector: 'pages:missing' }, message: 'invalid command, selector, variants, or case' },
])

/** Loads the real wrapper in a child with a written request and no browser startup.
 * @param mode - The Vite config mode.
 * @param parent - If true, records the child parent PID; if false, records an unrelated PID.
 * @param matched - If true, records the exact arguments; if false, appends a mismatching argument.
 * @returns The process output and requested selection.
 */
export async function executeWrapper(mode: string, parent: boolean, matched: boolean) {
	const args = [
		resolve(import.meta.dirname, 'Loader.ts'),
		mode,
		'case with \'single\' and "double" quotes',
	]
	const request = {
		version: 1,
		id: 'wrapper-fixture',
		stage: 'narrow',
		config: 'configs/app/vite.journey.config.ts',
		pid: parent ? process.pid : process.pid + 1000000,
		command: 'journey',
		selector: 'pages:mail',
		case: 'showcase journeys exact case',
		variants: ['light-390'],
		args: matched ? args : [...args, 'mismatch'],
	}
	const path = resolve(ROOT, `tmp/units/journey-selection-${request.pid}.json`)
	writeFileSync(path, JSON.stringify(request), { flag: 'wx' })
	try {
		return { ...(await executeChild(args, ROOT, { CAPTURE: '1' })), request, path }
	} finally {
		rmSync(path)
	}
}

/** Loads the wrapper beside exact request bytes owned by the probe.
 * @param files - The filenames and contents to place before the load.
 * @returns The child output after loading the real wrapper.
 */
export async function executeRequests(files: readonly RequestFile[]) {
	const paths: string[] = []
	try {
		for (const file of files) {
			const path = resolve(ROOT, 'tmp/units', file.name)
			writeFileSync(path, file.text, { flag: 'wx' })
			paths.push(path)
		}
		return await executeChild([resolve(import.meta.dirname, 'Loader.ts'), 'test'], ROOT, {
			CAPTURE: '1',
		})
	} finally {
		for (const path of paths) rmSync(path)
	}
}

/** Runs a Node fixture with its output collected through process events.
 * @param args - The exact Node argument array.
 * @param directory - The fixture working directory.
 * @param environment - The case-folded environment overrides.
 * @returns The exit and terminal output.
 */
export async function executeChild(
	args: readonly string[],
	directory: string,
	environment: Readonly<Record<string, string>>,
) {
	const stdout: string[] = []
	const stderr: string[] = []
	const child = spawn(process.execPath, args, {
		cwd: directory,
		windowsHide: true,
		env: {
			...Object.fromEntries(
				Object.entries(process.env).filter(
					([name]) =>
						!Object.keys(environment).some((key) => key.toLowerCase() === name.toLowerCase()) &&
						name.toLowerCase() !== 'capture',
				),
			),
			...environment,
		},
		stdio: ['ignore', 'pipe', 'pipe'],
	})
	child.stdout.setEncoding('utf8').on('data', (chunk: string) => stdout.push(chunk))
	child.stderr.setEncoding('utf8').on('data', (chunk: string) => stderr.push(chunk))
	child.once('error', (error) => stderr.push(error.message))
	const [code, signal] = await waitForEvent<readonly [number | null, NodeJS.Signals | null]>(
		(receive) => {
			child.once('close', receive)
			return () => child.off('close', receive)
		},
		'Node fixture closes',
		{ budget: 20000 },
	)
	return { code, signal, pid: child.pid, stdout: stdout.join(''), stderr: stderr.join('') }
}

/** Executes an entry against an isolated wrapper and external CLI recorder.
 * @param command - The entry name.
 * @param args - The user arguments.
 * @param environment - The child environment additions.
 * @param config - An optional real wrapper path; otherwise uses the scratch fixture.
 * @returns The exit, terminal output, receipt, request cleanup, and stage log.
 */
export async function executeRunner(
	command: 'journey' | 'capture' | 'stale',
	args: readonly string[],
	environment: Readonly<Record<string, string>> = {},
	config?: string,
) {
	mkdirSync(resolve(import.meta.dirname, 'scratch'), { recursive: true })
	const scratch = createScratch({
		parent: resolve(import.meta.dirname, 'scratch'),
		prefix: 'runner-',
	})
	try {
		const integrity = new IntegrityFixture(scratch.path)
		integrity.seed()
		if (environment.JOURNEY_FIXTURE_LOOKUP === '1')
			await integrity.capture({
				command: 'journey',
				selector: 'pages:mail',
				variants: ['light-390'],
			})
		if (environment.JOURNEY_FIXTURE_STAMP === '1')
			await integrity.capture({ selector: 'pages:mail', variants: ['light-390'] })
		if (environment.JOURNEY_FIXTURE_DRIFT === '1')
			integrity.write('behavior/journeys.ts', '// changed after lookup\n')
		const before = scratch.read('tmp/captures/states/manifest.json')
		const dead = await executeChild(['-e', ''], ROOT, {})
		if (dead.code !== 0 || dead.pid === undefined) throw new Error('Dead PID fixture did not exit')
		const liveness = attempt(() => process.kill(dead.pid ?? 0, 0))
		if (
			liveness.success ||
			!(liveness.error instanceof Error) ||
			!('code' in liveness.error) ||
			liveness.error.code !== 'ESRCH'
		)
			throw new Error(
				'Deviation: process.kill(pid, 0) did not identify the exited fixture with ESRCH',
			)
		const live = `tmp/units/journey-selection-${process.pid}.json`
		const stale = `tmp/units/journey-selection-${dead.pid}.json`
		if (environment.JOURNEY_FIXTURE_OWNERSHIP === '1') {
			scratch.write(live, 'live request bytes\n')
			scratch.write(`${live}.tmp`, 'live temporary bytes\n')
			scratch.write(stale, 'dead request bytes\n')
			scratch.write(`${stale}.tmp`, 'dead temporary bytes\n')
		}
		scratch.write(
			'fixture with spaces.config.ts',
			readFileSync(resolve(import.meta.dirname, 'fixture.config.ts'), 'utf8'),
		)
		scratch.ensure('node_modules/vitest')
		scratch.write(
			'node_modules/vitest/vitest.mjs',
			stripTypeScriptTypes(readFileSync(resolve(import.meta.dirname, 'Recorder.ts'), 'utf8')),
		)
		const result = await executeChild(
			[
				environment.JOURNEY_FIXTURE_INTERRUPT === '1'
					? resolve(import.meta.dirname, 'Interrupt.ts')
					: resolve(ROOT, `tmp/units/${command}.ts`),
				...args,
				'--config',
				resolve(scratch.path, 'fixture with spaces.config.ts'),
			],
			scratch.path,
			{
				...environment,
				...(config === undefined ? {} : { JOURNEY_FIXTURE_CONFIG: config }),
				JOURNEY_FIXTURE_COMMAND: command,
				JOURNEY_FIXTURE_WRITER: resolve(import.meta.dirname, '../stale/Writer.ts'),
				JOURNEY_FIXTURE_DESCENDANT: resolve(import.meta.dirname, 'Sleeper.ts'),
			},
		)
		const receipt = scratch.read('receipt.json')
		const recorded: unknown = receipt === undefined ? undefined : JSON.parse(receipt)
		const tree = scratch.read('tree.json')
		const descendants: unknown = tree === undefined ? undefined : JSON.parse(tree)
		const invocation =
			isRecord(recorded) && isRecord(recorded.request) && typeof recorded.request.id === 'string'
				? recorded.request.id
				: undefined
		return {
			...result,
			before,
			manifest: scratch.read('tmp/captures/states/manifest.json'),
			receipt: recorded,
			descendants,
			request:
				scratch.has(`tmp/units/journey-selection-${result.pid}.json`) ||
				scratch.has('tmp/units/journey-selection.json'),
			temporary: scratch.has(`tmp/units/journey-selection-${result.pid}.json.tmp`),
			live: scratch.read(live),
			pending: scratch.read(`${live}.tmp`),
			stale: scratch.has(stale),
			abandoned: scratch.has(`${stale}.tmp`),
			dead: dead.pid,
			log:
				invocation === undefined
					? undefined
					: scratch.read(`tmp/units/runs/${invocation}/${command}-narrow.log`),
		}
	} finally {
		scratch.destroy()
	}
}
