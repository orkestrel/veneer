import { existsSync, mkdirSync, readdirSync, rmdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadConfigFromFile } from 'vite'
import { describe, expect, it } from 'vitest'
import { attempt, isArray, isRecord } from '@orkestrel/contract'
import {
	COMMANDS,
	REFUSALS,
	ROOT,
	STATE_REFUSALS,
	WRAPPER_CASES,
	WRAPPER_REFUSALS,
	WRAPPER_VARIANTS,
	executeRunner,
	executeRequests,
	executeWrapper,
} from './journey/setup.ts'

describe('journey runner process contract', () => {
	it.each(WRAPPER_VARIANTS)(
		'resolves real wrapper project %s through loadConfigFromFile',
		async (variant) => {
			const result = await executeRunner(
				'journey',
				['pages:mail', '--variant', variant],
				{},
				resolve(ROOT, 'configs/app/vite.journey.config.ts'),
			)
			expect({
				code: result.code,
				failure:
					result.code === 0
						? undefined
						: [
								`Real wrapper journey:${variant}`,
								`stdout:\n${result.stdout}`,
								`stderr:\n${result.stderr}`,
							].join('\n'),
			}).toEqual({ code: 0, failure: undefined })
			expect(result.receipt).toMatchObject({
				args: expect.arrayContaining(['--project', `journey:${variant}`]),
				request: { variants: [variant] },
			})
			expect(result.request).toBe(false)
		},
	)

	it('resolves labeled-object fixture project names', async () => {
		const result = await executeRunner('journey', ['pages:mail', '--variant', 'light-390'], {
			JOURNEY_FIXTURE_NAME: 'labeled',
		})
		expect(result.code).toBe(0)
		expect(result.receipt).toMatchObject({
			args: expect.arrayContaining(['--project', 'journey:light-390']),
			request: { variants: ['light-390'] },
		})
	})

	it('refuses unsupported fixture project names before spawning', async () => {
		const result = await executeRunner('journey', ['pages:mail', '--variant', 'light-390'], {
			JOURNEY_FIXTURE_NAME: 'unsupported',
		})
		expect(result.code).toBe(1)
		expect(result.stderr).toContain(
			'Unsupported journey project name: expected a string or an object with a string label',
		)
		expect(result.receipt).toBeUndefined()
		expect(result.request).toBe(false)
	})

	for (const command of COMMANDS) {
		describe.each([command])('%s', () => {
			it.each(REFUSALS)('refuses $title before spawning', async ({ args, message }) => {
				const result = await executeRunner(command, args)
				expect(result.code).toBe(64)
				expect(result.stdout + result.stderr).toContain(message)
				expect(result.receipt).toBeUndefined()
				expect(result.request).toBe(false)
			})

			it('writes the exact request, preserves spaces and quotes, tees output, and removes the request', async () => {
				const result = await executeRunner(command, [
					'pages:mail',
					'--variant',
					'light-390',
					'--case',
					'showcase journeys retains \'mail\' (reader) + "quotes"',
				])
				expect(result.code).toBe(0)
				expect(result.receipt).toMatchObject({
					request: {
						command,
						selector: 'pages:mail',
						case: 'showcase journeys retains \'mail\' (reader) + "quotes"',
						variants: ['light-390'],
						args: expect.arrayContaining([
							'-t',
							'^(?:showcase journeys retains \'mail\' \\(reader\\) \\+ "quotes"|showcase journeys places every registered state and writes the variant artifact)$',
						]),
					},
				})
				expect(result.request).toBe(false)
				if (!isRecord(result.receipt) || !isRecord(result.receipt.request)) {
					throw new Error('Missing process receipt')
				}
				expect(result.receipt.request.pid).toBe(result.receipt.parent)
				expect(result.receipt.request.version).toBe(1)
				expect(result.receipt.request.stage).toBe('narrow')
				expect(result.receipt.request.id).toEqual(expect.any(String))
				expect(result.receipt.request.config).toBe('fixture with spaces.config.ts')
				expect(result.receipt.report).toEqual(
					expect.stringContaining(String(result.receipt.request.id)),
				)
				expect(result.receipt.request.args).toEqual(result.receipt.args)
				expect(result.temporary).toBe(false)
				expect(result.stdout).toContain('fixture stdout')
				expect(result.stderr).toContain('fixture stderr')
				expect(result.log).toContain('fixture stdout')
				expect(result.log).toContain('fixture stderr')
			})

			it('removes the request on child failure and returns exit 1', async () => {
				const result = await executeRunner(command, ['pages:mail', '--variant', 'light-390'], {
					JOURNEY_FIXTURE_FAIL: '1',
				})
				expect(result.code).toBe(1)
				expect(result.receipt).toMatchObject({ request: { command, selector: 'pages:mail' } })
				expect(result.request).toBe(false)
				expect(result.temporary).toBe(false)
			})

			it('returns exit 1 for malformed report JSON and removes the request', async () => {
				const result = await executeRunner(command, ['pages:mail', '--variant', 'light-390'], {
					JOURNEY_FIXTURE_JSON: 'invalid',
				})
				expect(result.code).toBe(1)
				expect(result.receipt).toMatchObject({ request: { command } })
				expect(result.request).toBe(false)
			})
		})
	}

	it('removes inherited Capture under journey', async () => {
		const result = await executeRunner('journey', ['pages:mail', '--variant', 'light-390'], {
			Capture: '1',
		})
		expect(result.code).toBe(0)
		expect(result.receipt).toMatchObject({ capture: [] })
	})

	it('replaces inherited Capture with one CAPTURE under capture', async () => {
		const result = await executeRunner('capture', ['pages:mail', '--variant', 'light-390'], {
			Capture: 'old',
		})
		expect(result.code).toBe(0)
		expect(result.receipt).toMatchObject({ capture: [['CAPTURE', '1']] })
	})

	it('terminates the recorded child and descendant on interrupt and removes the request', async () => {
		const result = await executeRunner('journey', ['pages:mail', '--variant', 'light-390'], {
			JOURNEY_FIXTURE_INTERRUPT: '1',
		})
		expect(result.code).toBe(1)
		expect(result.request).toBe(false)
		if (
			!isRecord(result.descendants) ||
			typeof result.descendants.child !== 'number' ||
			typeof result.descendants.descendant !== 'number'
		)
			throw new Error('Missing descendant receipt')
		const child = result.descendants.child
		expect(result.temporary).toBe(false)
		const descendant =
			import.meta.env.MODE === 'u4-control' ? process.pid : result.descendants.descendant
		expect(() => process.kill(child, 0)).toThrow(/ESRCH/u)
		expect(() => process.kill(descendant, 0)).toThrow(/ESRCH/u)
	})

	it('preserves live request bytes and prunes dead request and temporary files before a stage', async () => {
		const result = await executeRunner('journey', ['pages:mail', '--variant', 'light-390'], {
			JOURNEY_FIXTURE_OWNERSHIP: '1',
		})
		expect(result.code).toBe(0)
		expect(result.live).toBe('live request bytes\n')
		expect(result.pending).toBe('live temporary bytes\n')
		expect(result.receipt).toMatchObject({
			files: expect.arrayContaining([
				`journey-selection-${process.pid}.json`,
				`journey-selection-${process.pid}.json.tmp`,
			]),
		})
		if (!isRecord(result.receipt) || !isArray(result.receipt.files))
			throw new Error('Missing stage file receipt')
		expect(result.receipt.files).not.toContain(`journey-selection-${result.dead}.json`)
		expect(result.receipt.files).not.toContain(`journey-selection-${result.dead}.json.tmp`)
		expect(result.stale).toBe(false)
		expect(result.abandoned).toBe(false)
		expect(result.request).toBe(false)
		expect(result.temporary).toBe(false)
	})

	it('refuses journey state projection before spawning and preserves capture-free semantics', async () => {
		const control = await executeRunner('journey', ['pages:mail', '--variant', 'light-390'])
		expect(control.code).toBe(0)
		const result = await executeRunner('journey', [
			'pages:mail',
			'--variant',
			'light-390',
			'--state',
			'mail-screen',
		])
		expect(result.code).toBe(64)
		expect(result.stderr).toContain('State selection is available only to capture and stale')
		expect(result.receipt).toBeUndefined()
		expect(result.request).toBe(false)
	})

	it.each(STATE_REFUSALS)(
		'refuses capture $title without an automatic process',
		async ({ args, environment }) => {
			const control = await executeRunner(
				'capture',
				['pages:mail', '--variant', 'light-390', '--state', 'mail-screen'],
				{ JOURNEY_FIXTURE_LOOKUP: '1' },
			)
			expect(control.code).toBe(0)
			expect(control.receipt).toMatchObject({
				request: {
					state: 'mail-screen',
					case: 'showcase journeys fixture body',
					variants: ['light-390'],
				},
			})
			const result = await executeRunner(
				'capture',
				['pages:mail', '--variant', 'light-390', ...args],
				environment,
			)
			expect(result.code).toBe(64)
			expect(result.stderr).toContain(
				'Refresh explicitly with: node tmp/units/journey.ts pages:mail --variant light-390',
			)
			expect(result.receipt).toBeUndefined()
			expect(result.request).toBe(false)
			expect(result.manifest).toBe(result.before)
		},
	)

	it('returns stale exit 0 for current frames, 1 for noncurrent frames and 64 for invalid usage without a child', async () => {
		const current = await executeRunner('stale', ['pages:mail', '--variant', 'light-390'], {
			JOURNEY_FIXTURE_STAMP: '1',
		})
		expect(current.code).toBe(0)
		expect(current.stdout).toContain('"status":"current"')
		expect(current.receipt).toBeUndefined()
		expect(current.manifest).toBe(current.before)
		const missing = await executeRunner('stale', ['pages:mail', '--variant', 'light-390'])
		expect(missing.code).toBe(1)
		expect(missing.stdout).toContain('"status":"missing"')
		expect(missing.receipt).toBeUndefined()
		const invalid = await executeRunner('stale', ['pages:unknown', '--variant', 'light-390'])
		expect(invalid.code).toBe(64)
		expect(invalid.receipt).toBeUndefined()
	})

	it('preserves exact stamped manifest bytes on runner child failure and interruption', async () => {
		const cases: ReadonlyArray<Readonly<Record<string, string>>> = [
			{ JOURNEY_FIXTURE_FAIL: '1' },
			{ JOURNEY_FIXTURE_INTERRUPT: '1' },
		]
		for (const environment of cases) {
			const result = await executeRunner('capture', ['pages:mail', '--variant', 'light-390'], {
				...environment,
				JOURNEY_FIXTURE_STAMP: '1',
			})
			expect(result.before).toBeDefined()
			expect(result.code).toBe(1)
			expect(result.manifest).toBe(result.before)
			expect(result.request).toBe(false)
			expect(result.temporary).toBe(false)
		}
	})
})

describe('real wrapper request contract', () => {
	it('refuses a numeric state in an identity-complete parent request', async () => {
		const request = {
			version: 1,
			id: 's5-records-numeric-state',
			stage: 'narrow',
			config: 'configs/app/vite.journey.config.ts',
			pid: process.pid,
			command: 'capture',
			selector: 'pages:mail',
			state: 42,
			variants: ['light-390'],
			args: [resolve(ROOT, 'tmp/probes/journey/Loader.ts'), 'test'],
		}
		const result = await executeRequests([
			{ name: `journey-selection-${process.pid}.json`, text: JSON.stringify(request) },
		])
		expect(result.code).toBe(1)
		expect(result.stderr).toContain('Journey selection request has invalid state')
	})

	it.each(WRAPPER_CASES.filter((row) => row.exit === 0))('proves $title', async (row) => {
		const input = import.meta.env.MODE === 'u4-control' ? row.control : row
		const result = await executeWrapper(input.mode, input.parent, input.matched)
		const control = await executeWrapper('test', true, true)
		expect(control.code).toBe(0)
		expect(control.stdout).toContain('"selection":')
		expect(result.code).toBe(row.exit)
		const line = result.stdout.split(/\r\n|\n/u).find((entry) => entry.startsWith('WRAPPER '))
		expect(line).toBeDefined()
		const projects: unknown = JSON.parse(line?.slice('WRAPPER '.length) ?? '')
		if (!isArray(projects) || projects.length === 0) throw new Error('No inspected projects')
		for (const project of projects) {
			if (!isRecord(project)) throw new Error('Invalid inspected project')
			expect(project.capture).toBe(true)
			expect(project.selection).toEqual(row.selected ? result.request : undefined)
		}
	})
	it.each(WRAPPER_CASES.filter((row) => row.exit !== 0))('proves $title', async (row) => {
		const input = import.meta.env.MODE === 'u4-control' ? row.control : row
		const result = await executeWrapper(input.mode, input.parent, input.matched)
		expect(result.code).toBe(row.exit)
		expect(result.stderr).toContain(
			row.title === 'argument mismatch refusal' ? `${row.message}: ${result.path}` : row.message,
		)
	})

	it('ignores truncated legacy and foreign requests when the parent writes no request', async () => {
		const result = await executeRequests([
			{ name: 'journey-selection.json', text: '{"pid":' },
			{ name: `journey-selection-${process.pid + 1000000}.json`, text: '{"pid":' },
		])
		expect(result.code).toBe(0)
		expect(result.stdout).toContain('WRAPPER ')
		expect(result.stdout).not.toContain('"selection":')
	})

	it('ignores a whole foreign request beside an applying parent request control', async () => {
		const result = await executeWrapper('test', false, true)
		expect(result.code).toBe(0)
		expect(result.stdout).toContain('WRAPPER ')
		expect(result.stdout).not.toContain('"selection":')
		const control = await executeWrapper('test', true, true)
		expect(control.code).toBe(0)
		expect(control.stdout).toContain('"selection":')
	})

	it('refuses a wrong PID in an otherwise valid parent request beside an applying control', async () => {
		const request = {
			version: 1,
			id: 'wrapper-pid-fixture',
			stage: 'narrow',
			config: 'configs/app/vite.journey.config.ts',
			pid: process.pid,
			command: 'journey',
			selector: 'pages:mail',
			variants: ['light-390'],
			args: [resolve(ROOT, 'tmp/probes/journey/Loader.ts'), 'test'],
		}
		const name = `journey-selection-${process.pid}.json`
		const control = await executeRequests([{ name, text: JSON.stringify(request) }])
		expect(control.code).toBe(0)
		expect(control.stdout).toContain(`"selection":${JSON.stringify(request)}`)
		const result = await executeRequests([
			{ name, text: JSON.stringify({ ...request, pid: process.pid + 1000000 }) },
		])
		expect(result.stderr).toContain('does not belong to the parent process')
		expect(result.stderr).toContain(resolve(ROOT, 'tmp/units', name))
		expect(result.code).toBe(1)
	})

	it.each(WRAPPER_REFUSALS)(
		'refuses protocol fields $patch with $message',
		async ({ patch, message }) => {
			const request = {
				version: 1,
				id: 'wrapper-fields-fixture',
				stage: 'narrow',
				config: 'configs/app/vite.journey.config.ts',
				pid: process.pid,
				command: 'capture',
				selector: 'pages:mail',
				variants: ['light-390'],
				args: [resolve(ROOT, 'tmp/probes/journey/Loader.ts'), 'test'],
				...patch,
			}
			const result = await executeRequests([
				{ name: `journey-selection-${process.pid}.json`, text: JSON.stringify(request) },
			])
			expect(result.code).toBe(1)
			expect(result.stderr).toContain(message)
		},
	)

	it('transports capture identity and state into stage-specific records without starting a browser', async () => {
		const request = {
			version: 1,
			id: 'wrapper-state-fixture',
			stage: 'narrow',
			config: 'configs/app/vite.journey.config.ts',
			pid: process.pid,
			command: 'capture',
			selector: 'pages:mail',
			state: 'mail-screen',
			variants: ['light-390'],
			args: [resolve(ROOT, 'tmp/probes/journey/Loader.ts'), 'test'],
		}
		const result = await executeRequests([
			{ name: `journey-selection-${process.pid}.json`, text: JSON.stringify(request) },
		])
		expect(result.code).toBe(0)
		const line = result.stdout.split(/\r\n|\n/u).find((entry) => entry.startsWith('WRAPPER '))
		const projects: unknown = JSON.parse(line?.slice('WRAPPER '.length) ?? '')
		if (!isArray(projects) || projects.length === 0) throw new Error('No wrapper projects')
		for (const project of projects) {
			if (!isRecord(project) || !isRecord(project.selection)) throw new Error('Missing selection')
			expect(project.selection).toEqual(request)
			expect(project.record).toBe(
				`tmp/captures/states/runs/wrapper-state-fixture/narrow/${String(project.variant)}.json`,
			)
			expect(project.inputs).toEqual(expect.arrayContaining(['src/**', 'app/**', 'tests/types.ts']))
		}
	})

	it('keeps raw Vue records and frames in the separate Vue root without runner identity', async () => {
		const result = await executeWrapper('vue', false, true)
		expect(result.code).toBe(0)
		const line = result.stdout.split(/\r\n|\n/u).find((entry) => entry.startsWith('WRAPPER '))
		const projects: unknown = JSON.parse(line?.slice('WRAPPER '.length) ?? '')
		if (!isArray(projects) || projects.length === 0) throw new Error('No Vue wrapper projects')
		for (const project of projects) {
			if (!isRecord(project)) throw new Error('Missing Vue project')
			expect(project.selection).toBeUndefined()
			expect(project.directory).toBe(resolve(ROOT, 'tmp/captures/vue'))
			expect(project.record).toMatch(
				/^tmp\/captures\/vue\/runs\/direct-[a-z0-9-]+\/[a-z0-9-]+\.json$/u,
			)
		}
	})

	it.each(['{"pid":', 'null', '[]', '42'])(
		'refuses parent request bytes %s and names the file',
		async (text) => {
			const name = `journey-selection-${process.pid}.json`
			const result = await executeRequests([{ name, text }])
			expect(result.code).toBe(1)
			expect(result.stderr).toContain(resolve(ROOT, 'tmp/units', name))
		},
	)
})

describe('real wrapper capture listing', () => {
	it.each(['test', 'vue'])(
		'preserves scope membership and rejects unknown directories in %s mode',
		async (mode) => {
			const inherited = process.env.CAPTURE
			process.env.CAPTURE = '0'
			try {
				const loaded = await loadConfigFromFile(
					{ command: 'serve', mode },
					resolve(ROOT, 'configs/app/vite.journey.config.ts'),
					ROOT,
					'silent',
				)
				const factory = loaded?.config.test?.projects?.find(
					(project) => typeof project === 'function',
				)
				if (typeof factory !== 'function') throw new Error('Missing wrapper project')
				const project = await factory({ command: 'serve', mode })
				const provide: unknown = project.test?.provide
				const command = project.test?.browser?.commands?.showcaseFiles
				if (
					!isRecord(provide) ||
					typeof provide.directory !== 'string' ||
					typeof command !== 'function'
				)
					throw new Error('Missing listing boundary')
				const directory = provide.directory
				const leaf = resolve(
					directory,
					mode === 'vue' ? 'vue-home--light-390.png' : 'legacy--light-390.png',
				)
				const pages = resolve(directory, 'pages')
				const nested = resolve(pages, 'mail-screen--light-390.png')
				const foreign = resolve(directory, 'foreign')
				const runs = resolve(directory, 'runs')
				const orphan = resolve(runs, 'orphan.png')
				try {
					writeFileSync(leaf, 'Listing fixture', { flag: 'wx' })
					if (mode === 'test') {
						mkdirSync(pages)
						writeFileSync(nested, 'Scoped listing fixture', { flag: 'wx' })
					}
					expect(Reflect.apply(command, undefined, [])).toEqual(
						mode === 'vue'
							? ['vue-home--light-390.png']
							: ['legacy--light-390.png', 'pages/mail-screen--light-390.png'],
					)
					mkdirSync(foreign)
					expect(() => Reflect.apply(command, undefined, [])).toThrow(
						'Unknown capture directory: foreign',
					)
					rmdirSync(foreign)
					mkdirSync(runs)
					writeFileSync(orphan, 'Orphan listing fixture', { flag: 'wx' })
					expect(() => Reflect.apply(command, undefined, [])).toThrow(
						'Unexpected capture frame under run records',
					)
				} finally {
					rmSync(leaf, { force: true })
					rmSync(nested, { force: true })
					if (existsSync(pages)) rmdirSync(pages)
					if (existsSync(foreign)) rmdirSync(foreign)
					rmSync(orphan, { force: true })
					if (existsSync(runs)) rmdirSync(runs)
				}
			} finally {
				if (inherited === undefined) delete process.env.CAPTURE
				else process.env.CAPTURE = inherited
			}
		},
	)

	it.each(['absent', 'non-directory'] as const)('lists the %s capture target', async (target) => {
		const capture = process.env.CAPTURE
		process.env.CAPTURE = '0'
		try {
			const loaded = await loadConfigFromFile(
				{ command: 'serve', mode: 'test' },
				resolve(ROOT, 'configs/app/vite.journey.config.ts'),
				ROOT,
				'silent',
			)
			const factory = loaded?.config.test?.projects?.find(
				(project) => typeof project === 'function',
			)
			if (typeof factory !== 'function') throw new Error('Missing real wrapper project factory')
			const project = await factory({ command: 'serve', mode: 'test' })
			const provide: unknown = project.test?.provide
			if (!isRecord(provide)) throw new Error('Missing real wrapper provided values')
			const directory = provide.directory
			const command = project.test?.browser?.commands?.showcaseFiles
			if (
				typeof directory !== 'string' ||
				typeof provide.variant !== 'string' ||
				typeof command !== 'function'
			)
				throw new Error('Missing real wrapper capture directory or listing command')
			expect(provide.capture).toBe(false)
			expect(directory).toBe(resolve(ROOT, `tmp/captures/no-capture-${provide.variant}`))
			expect(readdirSync(directory)).toEqual([])
			rmdirSync(directory)
			expect(existsSync(directory)).toBe(false)
			if (target === 'non-directory')
				writeFileSync(directory, 'Capture listing non-directory control', { flag: 'wx' })
			try {
				const expected = attempt(() => readdirSync(directory))
				if (expected.success || !(expected.error instanceof Error) || !('code' in expected.error))
					throw new Error('The native capture listing control must throw an I/O error')
				expect(expected.error.code === 'ENOENT').toBe(target === 'absent')
				expect(attempt(() => Reflect.apply(command, undefined, []))).toMatchObject(
					target === 'absent'
						? { success: true, value: [] }
						: {
								success: false,
								error: {
									...expected.error,
									name: expected.error.name,
									message: expected.error.message,
								},
							},
				)
				expect(existsSync(directory)).toBe(target === 'non-directory')
			} finally {
				if (target === 'non-directory') rmSync(directory)
			}
		} finally {
			if (capture === undefined) delete process.env.CAPTURE
			else process.env.CAPTURE = capture
		}
	})
})
