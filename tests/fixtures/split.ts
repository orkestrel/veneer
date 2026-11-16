// Rejects files selected by multiple projects because merged reports omit project identity.
// A file named by --distribute runs by top-level `describe` group across children once the manifest
// holds its groups under its current content hash. Each child lists the file whole and carries one
// negative --testNamePattern rejecting the groups other children run, because a full test name
// starts at its top-level title and carries no file path or line. Lines are not used: Vitest 5.1.0's
// browser runner applies a `file:line` filter before it maps task locations to source lines, so a
// browser file's lines match no test. Each child carries its own VITEST_BLOB_LABEL, so the merge keeps
// one entry per child for that file instead of replacing one child's cases with another's.
import type { SplitProcessResult } from '../setup.ts'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { removeTree } from '@orkestrel/test/server'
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
} from '../setup.ts'

class SplitCommand {
	readonly #root = process.cwd()

	async execute(): Promise<number> {
		const options = parseSplitOptions(process.argv.slice(2))
		if (options === undefined) {
			console.error(
				'Usage: split.ts --config FILE [--project NAME ...] [--distribute FILE ...] [--processes N] [--json] [-- VITEST_ARGS...]',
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
		const named = options.distribute.map((file) =>
			relative(this.#root, resolve(this.#root, file)).split('\\').join('/'),
		)
		const outside = named.filter((file) => !units.some((unit) => unit.file === file))
		if (outside.length > 0) {
			console.error(`split --distribute names a file outside the selection: ${outside.join(', ')}`)
			return 64
		}
		const hashes = new Map(
			named.map((file) => [
				file,
				createHash('sha256')
					.update(readFileSync(resolve(this.#root, file)))
					.digest('hex'),
			]),
		)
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
		const distributed = distributeSplitUnits(units, durations, hashes)
		const processes = resolveSplitProcesses(
			distributed.length,
			availableParallelism(),
			options.processes,
		)
		const groups = partitionSplitUnits(distributed, durations, processes)
		const patterns = buildSplitPatterns(groups)
		removeTree(blobs)
		removeTree(merged)
		mkdirSync(blobs, { recursive: true })
		const children = await Promise.all(
			groups.map(async (group, index) => {
				const pattern = patterns[index]
				const child = await this.#launch(
					[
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
						// Vitest file filters match substrings, so exclude every file this child runs no part of.
						...units
							.filter((unit) => !group.some((member) => member.file === unit.file))
							.flatMap((unit) => [
								'--exclude',
								resolve(this.#root, unit.file)
									.split('\\')
									.join('/')
									.replace(/[()[\]{}*?!+@|]/gu, '\\$&'),
							]),
						...(pattern === undefined ? [] : ['--testNamePattern', pattern]),
						...new Set(group.map((unit) => unit.file)),
						...options.args,
					],
					{ ...process.env, VITEST_BLOB_LABEL: String(index) },
				)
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
		const audit = auditSplitCases(
			{
				...report,
				files: report.files.map((file) => ({
					...file,
					file: relative(this.#root, resolve(this.#root, file.file)).split('\\').join('/'),
				})),
			},
			groups,
			patterns,
		)
		const files = audit.report.files
		const missing = units.filter((unit) => !files.some((file) => file.file === unit.file))
		const extra = files.filter((file) => !units.some((unit) => unit.file === file.file))
		const empty = groups.flatMap((group, index) =>
			group.some((unit) =>
				files.some(
					(file) =>
						file.file === unit.file &&
						file.cases.some(
							(item) =>
								item.status !== 'skipped' &&
								(unit.group === undefined || item.group === unit.group),
						),
				),
			)
				? []
				: [index],
		)
		for (const unit of missing) console.error(`split missing unit: ${unit.project} ${unit.file}`)
		for (const file of extra) console.error(`split unexpected file: ${file.file}`)
		for (const index of empty) console.error(`split child ${index} failed: no cases executed`)
		for (const fault of audit.faults)
			console.error(`split ${fault.fault} case: ${fault.file} > ${fault.name}`)
		const record = recordSplitDurations(
			durations,
			files,
			new Set(audit.faults.map((fault) => fault.file)),
			units,
			hashes,
		)
		for (const share of record.shared)
			console.error(`split whole by shared title: ${share.file} > ${share.title} (${share.other})`)
		writeFileSync(manifest, `${JSON.stringify(record.durations, undefined, 2)}\n`)
		const wall = performance.now() - start
		console.log(
			options.json
				? JSON.stringify({
						directory,
						units: units.length,
						processes,
						distributed: audit.distributed,
						passed: audit.report.passed,
						failed: audit.report.failed,
						skipped: audit.report.skipped,
						wallMs: Math.round(wall),
					})
				: summarizeSplitReport(units, processes, audit, wall),
		)
		return merge.code === 0 &&
			children.every((child) => child.code === 0) &&
			report.success &&
			missing.length === 0 &&
			extra.length === 0 &&
			audit.faults.length === 0 &&
			empty.length === 0
			? 0
			: 1
	}

	async #launch(args: readonly string[], env?: NodeJS.ProcessEnv): Promise<SplitProcessResult> {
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
				...(env === undefined ? {} : { env }),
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
