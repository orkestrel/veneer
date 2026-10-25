import type { ChildProcess } from 'node:child_process'
import type { TestProjectConfiguration } from 'vitest/config'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
	appendFileSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	renameSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import { relative, resolve } from 'node:path'
import { loadConfigFromFile } from 'vite'

/** Drives owner-selected journeys through narrow and remaining variant stages.
 * @remarks The wrapper and installed Vitest supply the registry and execution protocol.
 * Interrupts terminate Windows process trees or POSIX process groups.
 */
export class Runner {
	readonly #command: 'journey' | 'capture'
	readonly #children = new Set<ChildProcess>()
	readonly #request = resolve('tmp/units', `journey-selection-${process.pid}.json`)
	readonly #id = randomUUID()
	#interrupted = false
	#refusal: Error | undefined
	#termination: Promise<void> | undefined

	/** Binds the command's capture policy.
	 * @param command - The journey or capture entry.
	 */
	constructor(command: 'journey' | 'capture') {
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
					...(options.case === undefined
						? []
						: [
								'-t',
								`^(?:${[options.case, 'showcase journeys places every registered state and writes the variant artifact'].map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|')})$`,
							]),
				]
				rmSync(report, { force: true })
				try {
					writeFileSync(
						`${this.#request}.tmp`,
						`${JSON.stringify({
							version: 1,
							id: this.#id,
							stage: stage.name,
							config: relative(process.cwd(), options.config).replaceAll('\\', '/'),
							pid: process.pid,
							command: this.#command,
							selector: options.selector,
							case: options.case,
							variants: stage.variants,
							args,
						})}\n`,
					)
					renameSync(`${this.#request}.tmp`, this.#request)
					process.stdout.write(
						`${this.#command} ${stage.name}: ${stage.variants.join(', ')}; ${options.selector}${options.case === undefined ? '' : ' (case-scoped)'}; report=${report}; records=tmp/captures/states/runs/${this.#id}/${stage.name}/<variant>.json\n`,
					)
					const exit = await this.#spawn(
						args,
						resolve(directory, `${this.#command}-${stage.name}.log`),
					)
					if (exit !== 0 || this.#interrupted) return 1
					const counts = this.#count(report, stage.variants, options.selector, options.case)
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

	#parse(args: readonly string[]) {
		const values: Array<{ readonly flag: string; readonly value: string }> = []
		const positional: string[] = []
		const cursor = args.values()
		for (const argument of cursor) {
			if (!argument.startsWith('--')) {
				positional.push(argument)
				continue
			}
			if (argument === '--state')
				this.#refuse('State resolution requires the S5 run record and manifest')
			if (!['--config', '--variant', '--case'].includes(argument))
				this.#refuse(`Unknown option: ${argument}`)
			const value = cursor.next().value
			if (value === undefined || value === '' || value.startsWith('--'))
				this.#refuse(`Missing value: ${argument}`)
			if (argument !== '--variant' && values.some((entry) => entry.flag === argument))
				this.#refuse(`Repeated option: ${argument}`)
			values.push({ flag: argument, value })
		}
		if (positional.length > 1) this.#refuse('Expected exactly one selector')
		return {
			selector: positional[0],
			config: resolve(
				values.find((entry) => entry.flag === '--config')?.value ??
					'configs/app/vite.journey.config.ts',
			),
			variants: values.filter((entry) => entry.flag === '--variant').map((entry) => entry.value),
			case: values.find((entry) => entry.flag === '--case')?.value,
		}
	}

	async #load(config: string) {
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

	async #project(input: TestProjectConfiguration) {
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
		return {
			name: label,
			tags,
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

	#spawn(args: readonly string[], log: string): Promise<number> {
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
			child.once('close', (code) => {
				this.#children.delete(child)
				done(code ?? 1)
			})
		})
	}

	#count(path: string, variants: readonly string[], selector: string, name: string | undefined) {
		const report: unknown = JSON.parse(readFileSync(path, 'utf8'))
		if (
			typeof report !== 'object' ||
			report === null ||
			!('testResults' in report) ||
			!Array.isArray(report.testResults)
		)
			throw new Error('Invalid Vitest JSON report')
		const files: readonly unknown[] = report.testResults
		const cases = files.flatMap((file) => {
			if (
				typeof file !== 'object' ||
				file === null ||
				!('assertionResults' in file) ||
				!Array.isArray(file.assertionResults)
			)
				throw new Error('Invalid Vitest assertion report')
			const assertions: readonly unknown[] = file.assertionResults
			return assertions.flatMap((assertion) => {
				if (typeof assertion !== 'object' || assertion === null || !('meta' in assertion)) return []
				const meta = assertion.meta
				if (typeof meta !== 'object' || meta === null || !('owner' in meta)) return []
				if (
					typeof meta.owner !== 'string' ||
					!('variant' in meta) ||
					typeof meta.variant !== 'string' ||
					!variants.includes(meta.variant)
				)
					throw new Error('Owner-bearing result has an invalid owner or variant')
				if (selector !== 'all' && meta.owner !== selector && !meta.owner.startsWith(`${selector}:`))
					return []
				if (name !== undefined && (!('fullName' in assertion) || assertion.fullName !== name))
					return []
				if ('eligible' in meta && meta.eligible === false) return []
				if (
					this.#command === 'capture' &&
					(!('states' in meta) || !Array.isArray(meta.states) || meta.states.length === 0)
				)
					return []
				return [
					{ variant: meta.variant, passed: 'status' in assertion && assertion.status === 'passed' },
				]
			})
		})
		return variants.map((variant) => {
			const applicable = cases.filter((entry) => entry.variant === variant)
			const count = applicable.filter((entry) => entry.passed).length
			if (applicable.length > 0 && count === 0)
				throw new Error(`journey:${variant}: applicable selected work ran no passed case`)
			return { variant, count }
		})
	}

	#abort(): void {
		if (this.#interrupted) return
		this.#interrupted = true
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
