// Rejects files selected by multiple projects because merged reports omit project identity.
import type { SplitProcessResult } from '../setup.ts'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import {
	parseSplitOptions,
	partitionSplitUnits,
	readSplitDurations,
	readSplitReport,
	readSplitUnits,
	resolveSplitProcesses,
	summarizeSplitReport,
} from '../setup.ts'

class SplitCommand {
	readonly #root = process.cwd()

	async execute(): Promise<number> {
		const options = parseSplitOptions(process.argv.slice(2))
		if (options === undefined) {
			console.error(
				'Usage: split.ts --config FILE [--project NAME ...] [--processes N] [--json] [-- VITEST_ARGS...]',
			)
			return 64
		}
		const start = performance.now()
		const listed = await this.#launch([
			'list',
			'--filesOnly',
			'--json',
			'--config',
			options.config,
			...options.projects.flatMap((project) => ['--project', project]),
			...options.args,
		])
		if (!listed.started || listed.code !== 0) {
			console.error(`split list failed: ${listed.stderr || listed.stdout}`)
			return listed.started ? 1 : 2
		}
		const units = readSplitUnits(JSON.parse(listed.stdout)).map((unit) => ({
			...unit,
			file: relative(this.#root, resolve(this.#root, unit.file)).split('\\').join('/'),
			size: statSync(resolve(this.#root, unit.file)).size,
		}))
		if (units.length === 0 || new Set(units.map((unit) => unit.file)).size !== units.length) {
			console.error(
				'split requires a nonempty selection with each file in one project: merged reports omit project identity; narrow --project',
			)
			return 1
		}
		const label = createHash('sha256')
			.update(
				JSON.stringify([
					resolve(this.#root, options.config),
					[...options.projects].sort(),
					options.args,
				]),
			)
			.digest('hex')
			.slice(0, 16)
		const directory = resolve(this.#root, 'node_modules/.cache/split', label)
		const blobs = join(directory, 'blobs')
		const merged = join(directory, 'merged.json')
		const manifest = join(directory, 'durations.json')
		const durations = existsSync(manifest)
			? readSplitDurations(JSON.parse(readFileSync(manifest, 'utf8')))
			: []
		const processes = resolveSplitProcesses(units.length, availableParallelism(), options.processes)
		const groups = partitionSplitUnits(units, durations, processes)
		rmSync(blobs, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
		rmSync(merged, { force: true, maxRetries: 3, retryDelay: 100 })
		mkdirSync(blobs, { recursive: true })
		const children = await Promise.all(
			groups.map(async (group, index) => {
				const child = await this.#launch([
					'run',
					'--config',
					options.config,
					...[...new Set(group.map((unit) => unit.project))].flatMap((project) => [
						'--project',
						project,
					]),
					'--no-cache',
					'--reporter=blob',
					`--outputFile.blob=${join(blobs, `${index}.json`)}`,
					// Vitest file filters match substrings, so exclude every file assigned to another child.
					...units
						.filter((unit) => !group.includes(unit))
						.flatMap((unit) => [
							'--exclude',
							resolve(this.#root, unit.file)
								.split('\\')
								.join('/')
								.replace(/[()[\]{}*?!+@|]/gu, '\\$&'),
						]),
					...group.map((unit) => unit.file),
					...options.args,
				])
				if (child.code !== 0 || !child.started)
					console.error(
						`split child ${index} failed (exit=${child.code}): ${child.stderr || child.stdout}`,
					)
				return child
			}),
		)
		const absent = groups.flatMap((_, index) =>
			existsSync(join(blobs, `${index}.json`)) ? [] : [index],
		)
		for (const index of absent) console.error(`split child ${index} produced no blob`)
		if (absent.length > 0) return 2
		const merge = await this.#launch([
			'--merge-reports',
			blobs,
			'--config',
			options.config,
			'--reporter=dot',
			'--reporter=json',
			`--outputFile.json=${merged}`,
		])
		if (merge.stdout) (options.json ? process.stderr : process.stdout).write(merge.stdout)
		if (merge.stderr) process.stderr.write(merge.stderr)
		if (!merge.started || children.some((child) => !child.started)) return 2
		if (!existsSync(merged)) {
			console.error('split merge produced no report')
			return 1
		}
		const report = readSplitReport(JSON.parse(readFileSync(merged, 'utf8')))
		const files = report.files.map((file) => ({
			...file,
			file: relative(this.#root, resolve(this.#root, file.file)).split('\\').join('/'),
		}))
		const missing = units.filter(
			(unit) => files.filter((file) => file.file === unit.file).length !== 1,
		)
		const empty = groups.flatMap((group, index) =>
			files.some(
				(file) => group.some((unit) => unit.file === file.file) && file.passed + file.failed > 0,
			)
				? []
				: [index],
		)
		for (const unit of missing) console.error(`split missing unit: ${unit.project} ${unit.file}`)
		for (const index of empty) console.error(`split child ${index} failed: no cases executed`)
		writeFileSync(
			manifest,
			`${JSON.stringify(
				files.map(({ file, duration }) => ({ file, duration })),
				undefined,
				2,
			)}\n`,
		)
		const wall = performance.now() - start
		console.log(
			options.json
				? JSON.stringify({
						directory,
						units: units.length,
						processes,
						passed: report.passed,
						failed: report.failed,
						skipped: report.skipped,
						wallMs: Math.round(wall),
					})
				: summarizeSplitReport(units, processes, report, wall),
		)
		return merge.code === 0 &&
			children.every((child) => child.code === 0) &&
			report.success &&
			missing.length === 0 &&
			files.length === units.length &&
			empty.length === 0
			? 0
			: 1
	}

	async #launch(args: readonly string[]): Promise<SplitProcessResult> {
		try {
			const entry = join(
				dirname(createRequire(resolve(this.#root, 'package.json')).resolve('vitest/package.json')),
				'vitest.mjs',
			)
			const result = await promisify(execFile)(process.execPath, [entry, ...args], {
				cwd: this.#root,
				encoding: 'utf8',
				maxBuffer: 64 * 1024 * 1024,
				windowsHide: true,
			})
			return { code: 0, started: true, ...result }
		} catch (error) {
			const code =
				typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
			const started =
				typeof code === 'number' ||
				code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' ||
				(typeof error === 'object' &&
					error !== null &&
					'signal' in error &&
					typeof error.signal === 'string')
			return {
				code: typeof code === 'number' ? code : started ? 1 : 2,
				started,
				stdout:
					typeof error === 'object' &&
					error !== null &&
					'stdout' in error &&
					typeof error.stdout === 'string'
						? error.stdout
						: '',
				stderr:
					typeof error === 'object' &&
					error !== null &&
					'stderr' in error &&
					typeof error.stderr === 'string'
						? error.stderr
						: String(error),
			}
		}
	}
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		process.exitCode = await new SplitCommand().execute()
	} catch (error) {
		console.error(error)
		process.exitCode = 1
	}
}
