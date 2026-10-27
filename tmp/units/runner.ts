import type { ChildProcess } from 'node:child_process'
import type { TestProjectConfiguration } from 'vitest/config'
import type { CaptureRequest } from '../../tests/types.js'
import type { CaptureExecutionResult, RunnerOptions, RunnerProject } from './types.js'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { loadConfigFromFile } from 'vite'
import { arrayOf, isRecord, isString } from '@orkestrel/contract'
import {
	normalizeSlashes,
	readOption,
	readOptions,
} from '../../node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-dispatch/scripts/helpers.js'
import { CaptureIntegrity } from './Integrity.ts'
import { matchesCaptureMembers } from './helpers.ts'
import { isCapturePath, isCapturePattern, isCaptureSegment } from './validators.ts'

/** Drives owner-selected journeys through narrow and remaining variant stages.
 * @remarks The wrapper and installed Vitest supply the registry and execution protocol.
 * Interrupts terminate Windows process trees or POSIX process groups.
 */
export class Runner {
	readonly #command: 'journey' | 'capture' | 'stale'
	readonly #controller = new AbortController()
	readonly #children = new Set<ChildProcess>()
	readonly #request = resolve('tmp/units', `journey-selection-${process.pid}.json`)
	readonly #id = randomUUID()
	#interrupted = false
	#refusal: Error | undefined
	#termination: Promise<void> | undefined

	/** Binds the command's capture policy.
	 * @param command - The journey or capture entry.
	 */
	constructor(command: 'journey' | 'capture' | 'stale') {
		this.#command = command
	}

	/** Executes the CLI arguments without widening their owner or variant selection.
	 * @returns Exit 0 for passed work, 1 for failure or no work, or 64 for refused usage.
	 */
	async execute(): Promise<number> {
		const interrupt = this.#abort.bind(this)
		process.on('SIGINT', interrupt)
		process.on('SIGTERM', interrupt)
		try {
			const options = this.#parse(process.argv.slice(2))
			const projects = await this.#load(options.config)
			if (this.#command === 'stale') return await this.#check(options, projects)
			const tags = [...new Set(projects.flatMap((project) => project.tags))]
			const selectors = tags.filter((tag) => tag.startsWith('owner:')).map((tag) => tag.slice(6))
			if (options.selector === undefined) {
				this.#refuse(
					`Usage: node tmp/units/${this.#command}.ts <selector> [--variant <name>] [--case <full name>] [--config <file>]\nSelectors:\n${selectors.toSorted().join('\n')}\nall (S14, S16, and explicitly named gates only)`,
				)
			}
			this.#select(options.selector, selectors)
			const declared = [...new Set(projects.flatMap((project) => project.variants))]
			for (const variant of options.variants) {
				if (!declared.includes(variant)) this.#refuse(`Unknown variant: ${variant}`)
			}
			const variants = declared.filter(
				(variant) => options.variants.length === 0 || options.variants.includes(variant),
			)
			if (variants.length === 0) throw new Error('The wrapper declares no journey variants')
			for (const variant of variants) {
				if (!projects.some((project) => project.name === `journey:${variant}`)) {
					throw new Error(`The wrapper declares no journey project for ${variant}`)
				}
			}
			const integrity = this.#integrity(projects)
			const selectedCase =
				options.state === undefined
					? options.case
					: await integrity
							.lookup({
								selector: options.selector,
								variants,
								state: options.state,
								...(options.case === undefined ? {} : { case: options.case }),
							})
							.then(
								(result) => result.case,
								(error: unknown) =>
									this.#refuse(error instanceof Error ? error.message : String(error)),
							)
			const scopes = selectors.filter((selector) => !selector.includes(':'))
			const owner =
				options.selector === 'all'
					? `(${scopes.map((scope) => `owner:${scope}`).join(' || ')})`
					: `owner:${options.selector}`
			const capture =
				options.selector === 'all'
					? `(${scopes.join(' || ')})`
					: options.selector.split(':').slice(0, 2).join(':')
			const filter = this.#command === 'journey' ? owner : `${owner} && ${capture}`
			const stages = [
				{ name: 'narrow', variants: variants.filter((variant) => variant === 'light-390') },
				{ name: 'rest', variants: variants.filter((variant) => variant !== 'light-390') },
			].filter((stage) => stage.variants.length > 0)
			const outcomes: Array<{ readonly variant: string; readonly count: number }> = []
			const directory = resolve('tmp/units/runs', this.#id)
			mkdirSync(directory, { recursive: true })
			mkdirSync(resolve('tmp/units'), { recursive: true })
			for (const name of readdirSync(resolve('tmp/units'))) {
				const match = /^journey-selection-(\d+)\.json(?:\.tmp)?$/u.exec(name)
				if (match === null) continue
				const pid = Number(match[1])
				if (!Number.isSafeInteger(pid) || pid <= 0 || pid === process.pid) continue
				try {
					process.kill(pid, 0)
				} catch (error) {
					if (error instanceof Error && 'code' in error && error.code === 'ESRCH')
						rmSync(resolve('tmp/units', name), { force: true })
				}
			}
			for (const stage of stages) {
				if (this.#interrupted) return 1
				const report = resolve(directory, `${this.#command}-${stage.name}.json`)
				const args = [
					resolve('node_modules/vitest/vitest.mjs'),
					'run',
					'--config',
					options.config,
					'--configLoader',
					'runner',
					'--no-cache',
					'--bail=1',
					'--reporter=dot',
					'--reporter=json',
					`--outputFile.json=${report}`,
					...stage.variants.flatMap((variant) => ['--project', `journey:${variant}`]),
					'--tags-filter',
					filter,
					...(selectedCase === undefined
						? []
						: [
								'-t',
								`^(?:${[selectedCase, 'showcase journeys places every registered state and writes the variant artifact'].map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|')})$`,
							]),
				]
				const request: CaptureRequest = {
					version: 1,
					id: this.#id,
					stage: stage.name,
					config: normalizeSlashes(relative(process.cwd(), options.config)),
					pid: process.pid,
					command: this.#command,
					selector: options.selector,
					...(selectedCase === undefined ? {} : { case: selectedCase }),
					...(options.state === undefined ? {} : { state: options.state }),
					variants: stage.variants,
					args,
				}
				rmSync(report, { force: true })
				try {
					writeFileSync(`${this.#request}.tmp`, `${JSON.stringify(request)}\n`)
					renameSync(`${this.#request}.tmp`, this.#request)
					process.stdout.write(
						`${this.#command} ${stage.name}: ${stage.variants.join(', ')}; ${options.selector}${options.case === undefined ? '' : ' (case-scoped)'}; report=${report}; records=tmp/captures/states/runs/${this.#id}/${stage.name}/<variant>.json\n`,
					)
					const execution = { started: false }
					const result = await integrity
						.stamp({
							request,
							report: normalizeSlashes(relative(process.cwd(), report)),
							signal: this.#controller.signal,
							projects: stage.variants.map((variant) => {
								const project = projects.find((entry) => entry.name === `journey:${variant}`)
								if (project === undefined) throw new Error('Selected project disappeared')
								const root: string = normalizeSlashes(relative(process.cwd(), project.directory))
								return {
									name: project.name,
									variant,
									inputs: project.inputs,
									record: `${root}/runs/${request.id}/${request.stage}/${variant}.json`,
								}
							}),
							execute: () => {
								execution.started = true
								return this.#spawn(args, resolve(directory, `${this.#command}-${stage.name}.log`))
							},
						})
						.catch((error: unknown) => {
							if (!execution.started)
								this.#refuse(error instanceof Error ? error.message : String(error))
							throw error
						})
					process.stdout.write(
						`INTEGRITY ${JSON.stringify({
							command: this.#command,
							stage: stage.name,
							variants: stage.variants,
							stamps: result.entries.length,
							lookups: result.lookups.length,
							duration: result.duration,
						})}\n`,
					)
					const counts = result.projects.map((project) => ({
						variant: project.variant,
						count: project.passed.length,
					}))
					outcomes.push(...counts)
					if (stage.name === 'narrow' && counts.every((count) => count.count === 0)) {
						process.stdout.write(
							`light-390 is inapplicable; the rest stage carries ${options.selector} when requested\n`,
						)
					}
				} finally {
					this.#removeRequest()
				}
			}
			for (const outcome of outcomes) {
				process.stdout.write(
					`journey:${outcome.variant}: ${outcome.count} owner-bearing passed cases\n`,
				)
			}
			if (outcomes.every((outcome) => outcome.count === 0)) {
				throw new Error('Empty selected workload: no requested project held applicable work')
			}
			return 0
		} catch (error) {
			process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
			return error === this.#refusal ? 64 : 1
		} finally {
			await this.#termination
			process.off('SIGINT', interrupt)
			process.off('SIGTERM', interrupt)
		}
	}

	#parse(args: readonly string[]): RunnerOptions {
		const values: Array<{ readonly flag: string; readonly value: string }> = []
		const positional: string[] = []
		const cursor = args.values()
		for (const argument of cursor) {
			if (!argument.startsWith('--')) {
				positional.push(argument)
				continue
			}
			if (argument === '--state' && this.#command === 'journey')
				this.#refuse('State selection is available only to capture and stale')
			if (argument === '--portfolio' && this.#command !== 'stale')
				this.#refuse('Portfolio selection is available only to stale')
			if (!['--config', '--variant', '--case', '--state', '--portfolio'].includes(argument))
				this.#refuse(`Unknown option: ${argument}`)
			const value = cursor.next().value
			if (value === undefined || value === '' || value.startsWith('--'))
				this.#refuse(`Missing value: ${argument}`)
			if (argument !== '--variant' && values.some((entry) => entry.flag === argument))
				this.#refuse(`Repeated option: ${argument}`)
			values.push({ flag: argument, value })
		}
		if (positional.length > 1) this.#refuse('Expected exactly one selector')
		const variants: readonly string[] = readOptions(args, '--variant')
		if (new Set(variants).size !== variants.length) this.#refuse('Repeated variant')
		if (variants.some((variant) => !isCaptureSegment(variant)))
			this.#refuse('Invalid variant identity')
		const state: string | undefined = readOption(args, '--state')
		if (state !== undefined && !isCaptureSegment(state)) this.#refuse('Invalid state identity')
		const name: string | undefined = readOption(args, '--case')
		const portfolio: string | undefined = readOption(args, '--portfolio')
		if (name !== undefined && name.trim() === '') this.#refuse('Empty case name')
		return {
			...(positional[0] === undefined ? {} : { selector: positional[0] }),
			config: resolve(readOption(args, '--config') ?? 'configs/app/vite.journey.config.ts'),
			variants,
			...(name === undefined ? {} : { case: name }),
			...(state === undefined ? {} : { state }),
			...(portfolio === undefined ? {} : { portfolio }),
		}
	}

	async #load(config: string): Promise<readonly RunnerProject[]> {
		if (!isCapturePath(normalizeSlashes(relative(process.cwd(), config))))
			this.#refuse('Config must be a contained repository path')
		const inherited = Object.entries(process.env).filter(
			([name]) => name.toLowerCase() === 'capture',
		)
		for (const [name] of inherited) delete process.env[name]
		// Inspection must not execute the wrapper's destructive no-capture directory initialization.
		process.env.CAPTURE = '1'
		try {
			const loaded = await loadConfigFromFile(
				{ command: 'serve', mode: 'test' },
				config,
				process.cwd(),
				'silent',
				undefined,
				'runner',
			)
			if (loaded === null) throw new Error('Unable to load the journey wrapper')
			const projects = loaded.config.test?.projects
			if (projects === undefined) throw new Error('The wrapper declares no projects')
			return await Promise.all(projects.map((project) => this.#project(project)))
		} finally {
			delete process.env.CAPTURE
			for (const [name, value] of inherited) process.env[name] = value
		}
	}

	async #project(input: TestProjectConfiguration): Promise<RunnerProject> {
		const project =
			typeof input === 'function' ? await input({ command: 'serve', mode: 'test' }) : await input
		if (typeof project === 'string')
			throw new Error('The journey wrapper must declare inline projects')
		const name: unknown = project.test?.name
		const label =
			typeof name === 'string'
				? name
				: typeof name === 'object' &&
					  name !== null &&
					  'label' in name &&
					  typeof name.label === 'string'
					? name.label
					: undefined
		if (label === undefined)
			throw new Error(
				'Unsupported journey project name: expected a string or an object with a string label',
			)
		const tags = (project.test?.tags ?? []).map((tag) => tag.name)
		if (tags.some((tag) => /[\s!*&|()]/u.test(tag) || ['and', 'or', 'not'].includes(tag)))
			throw new Error('The wrapper declares an invalid tag name')
		const provided = project.test?.provide
		const variants: unknown =
			provided !== undefined && 'variants' in provided ? provided.variants : undefined
		if (!Array.isArray(variants)) throw new Error('A journey project provides no variants')
		const entries: readonly unknown[] = variants
		if (
			!isRecord(provided) ||
			!isString(provided.directory) ||
			!isString(provided.record) ||
			!arrayOf(isCapturePattern)(provided.inputs)
		)
			throw new Error('The wrapper provides no bounded integrity host declaration')
		return {
			name: label,
			tags,
			directory: provided.directory,
			record: provided.record,
			inputs: provided.inputs,
			variants: entries.map((variant) => {
				if (
					typeof variant !== 'object' ||
					variant === null ||
					!('name' in variant) ||
					typeof variant.name !== 'string'
				)
					throw new Error('A journey variant has no name')
				return variant.name
			}),
		}
	}

	#select(selector: string, selectors: readonly string[]): void {
		if (selector === 'all' || selectors.includes(selector)) return
		const parts = selector.split(':')
		const missing = parts.findIndex(
			(_part, index) => !selectors.includes(parts.slice(0, index + 1).join(':')),
		)
		const level =
			missing === 0
				? 'scope'
				: parts[0] === 'reference'
					? missing === 1
						? 'group'
						: 'section'
					: 'part'
		this.#refuse(
			`Unknown ${level}: ${parts[missing] ?? selector} (selector ${selector}; obsolete owner paths are not aliases)`,
		)
	}

	#refuse(message: string): never {
		this.#refusal = new Error(message)
		throw this.#refusal
	}

	#spawn(args: readonly string[], log: string): Promise<CaptureExecutionResult> {
		writeFileSync(log, '')
		const environment = Object.fromEntries(
			Object.entries(process.env).filter(([name]) => name.toLowerCase() !== 'capture'),
		)
		const child = spawn(process.execPath, args, {
			env: this.#command === 'capture' ? { ...environment, CAPTURE: '1' } : environment,
			stdio: ['ignore', 'pipe', 'pipe'],
			windowsHide: true,
			detached: process.platform !== 'win32',
		})
		this.#children.add(child)
		child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
			process.stdout.write(chunk)
			appendFileSync(log, chunk)
		})
		child.stderr.setEncoding('utf8').on('data', (chunk: string) => {
			process.stderr.write(chunk)
			appendFileSync(log, chunk)
		})
		return new Promise((done) => {
			child.once('error', (error) => {
				process.stderr.write(`${error.message}\n`)
			})
			child.once('close', (code, signal) => {
				this.#children.delete(child)
				done({ code, signal })
			})
		})
	}

	#integrity(projects: readonly RunnerProject[], vue = false): CaptureIntegrity {
		const [first] = projects
		if (first === undefined) throw new Error('No host project declares integrity inputs')
		if (
			projects.some(
				(project) =>
					project.directory !== first.directory ||
					!matchesCaptureMembers(project.inputs, first.inputs),
			)
		)
			throw new Error('Host project integrity declarations disagree')
		const directory: string = vue
			? 'tmp/captures/vue'
			: normalizeSlashes(relative(process.cwd(), first.directory))
		return new CaptureIntegrity({
			root: process.cwd(),
			directory,
			inputs: first.inputs,
			registry: `${directory}/registry.json`,
			manifest: `${directory}/manifest.json`,
			lookups: `${directory}/lookups.json`,
			portfolios: vue
				? [{ portfolio: 'vue', directory, scoped: false }]
				: [
						{ portfolio: 'states', directory, scoped: true },
						{ portfolio: 'files-focused', directory: 'tmp/captures/files-focused', scoped: false },
					],
		})
	}

	async #check(options: RunnerOptions, projects: readonly RunnerProject[]): Promise<number> {
		try {
			if (options.selector === undefined)
				this.#refuse(
					'Usage: node tmp/units/stale.ts <selector> [--variant <output>] [--state <state>] [--case <full name>] [--portfolio <name>]',
				)
			// `all` names the browser scopes; Vue has no stamping route and reads only when selected.
			const vue =
				options.portfolio === 'vue' ||
				options.selector === 'vue' ||
				options.selector.startsWith('vue:')
			// An omitted variant list reads every output variant of the selected registry destinations,
			// and refuses a declared producing variant the registry never attested.
			const result = await this.#integrity(projects, vue).check({
				selector: options.selector,
				declared: [...new Set(projects.flatMap((project) => project.variants))],
				...(options.variants.length === 0 ? {} : { variants: options.variants }),
				...(options.case === undefined ? {} : { case: options.case }),
				...(options.state === undefined ? {} : { state: options.state }),
				...(options.portfolio === undefined ? {} : { portfolio: options.portfolio }),
			})
			process.stdout.write(`INTEGRITY ${JSON.stringify({ command: 'stale', ...result })}\n`)
			return result.entries.every((entry) => entry.status === 'current') ? 0 : 1
		} catch (error) {
			this.#refuse(error instanceof Error ? error.message : String(error))
		}
	}

	#abort(): void {
		if (this.#interrupted) return
		this.#interrupted = true
		this.#controller.abort(new Error('Runner interrupted'))
		this.#removeRequest()
		this.#termination = Promise.all(
			[...this.#children].map((child) => this.#terminate(child)),
		).then(() => undefined)
	}

	#removeRequest(): void {
		rmSync(this.#request, { force: true })
		rmSync(`${this.#request}.tmp`, { force: true })
	}

	async #terminate(child: ChildProcess): Promise<void> {
		if (child.pid === undefined) return
		if (process.platform === 'win32') {
			const termination = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
				windowsHide: true,
				stdio: 'ignore',
			})
			await new Promise<void>((done) => {
				termination.once('error', (error) => process.stderr.write(`${error.message}\n`))
				termination.once('close', () => done())
			})
		} else {
			try {
				process.kill(-child.pid, 'SIGKILL')
			} catch (error) {
				if (!(error instanceof Error && 'code' in error && error.code === 'ESRCH')) throw error
			}
		}
	}
}
