import type { CaptureDestination } from '../../tests/types.js'
import type {
	CaptureArtifactReading,
	CaptureImageReading,
	CaptureJudgedFrame,
	CaptureJudgedRecord,
	CapturePreflightResult,
	CaptureReaderOptions,
	CaptureReaderSelection,
	CaptureStoredManifest,
	CaptureViewport,
} from './types.js'
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConfigFromFile } from 'vite'
import { arrayOf, attempt, isObject, isRecord } from '@orkestrel/contract'
import { normalizeSlashes } from '../../node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-dispatch/scripts/helpers.js'
import { CaptureIntegrity } from './Integrity.ts'
import {
	computeCaptureHash,
	decodeCapturePicture,
	describeCaptureError,
	matchesCaptureMembers,
	parseCaptureReader,
	resolveCaptureKey,
	resolveCaptureOwner,
	requireCaptureUnique,
} from './helpers.ts'
import {
	isCaptureBox,
	isCaptureGeometry,
	isCapturePath,
	isCapturePattern,
	isCaptureRun,
	isCaptureStoredManifest,
} from './validators.ts'

/** Reads exact capture selections through the shared engine and retains the image/artifact preflight.
 * @remarks A successful preflight is iteration evidence; V4 still withholds assembled-portfolio acceptance.
 */
export class Preflight {
	readonly #options: CaptureReaderOptions

	/** Binds one explicit workspace, wrapper and selection.
	 * @param options - The host configuration and exact requested bounds.
	 */
	constructor(options: CaptureReaderOptions) {
		this.#options = options
	}

	/** Reads authenticated declaration destinations without requiring images or case passes.
	 * @returns The exact population, its engine and actual producing viewport metadata.
	 */
	async read(): Promise<CaptureReaderSelection> {
		const selection = this.#options.selection
		const vue =
			selection.portfolio === 'vue' ||
			selection.selector === 'vue' ||
			selection.selector.startsWith('vue:')
		const inherited = Object.entries(process.env).filter(
			([name]) => name.toLowerCase() === 'capture',
		)
		if (!isCapturePath(normalizeSlashes(relative(this.#options.root, this.#options.config))))
			throw new Error('Reader config must be a contained repository path')
		for (const [name] of inherited) delete process.env[name]
		// The existing wrapper initializes no-capture directories unless capture inspection is enabled.
		process.env.CAPTURE = '1'
		try {
			const mode = vue ? 'vue' : 'test'
			const loaded = await loadConfigFromFile(
				{ command: 'serve', mode },
				this.#options.config,
				this.#options.root,
				'silent',
				undefined,
				'runner',
			)
			if (loaded?.config.test?.projects === undefined)
				throw new Error('Reader wrapper declares no projects')
			const projects = await Promise.all(
				loaded.config.test.projects.map(async (entry) => {
					const project =
						typeof entry === 'function' ? await entry({ command: 'serve', mode }) : await entry
					if (typeof project === 'string')
						throw new Error('Reader wrapper requires inline projects')
					const provided = project.test?.provide
					const name = project.test?.name
					const label = typeof name === 'string' ? name : name?.label
					if (
						typeof label !== 'string' ||
						!isObject(provided) ||
						!('directory' in provided) ||
						typeof provided.directory !== 'string' ||
						!('inputs' in provided) ||
						!arrayOf(isCapturePattern)(provided.inputs) ||
						!('variants' in provided) ||
						!arrayOf(isCaptureGeometry)(provided.variants) ||
						!('variant' in provided) ||
						typeof provided.variant !== 'string'
					)
						throw new Error('Reader wrapper has no bounded host declaration or viewport')
					const viewport = provided.variants.find((variant) => variant.name === provided.variant)
					if (viewport === undefined)
						throw new Error('Reader project has no declared producing viewport')
					return {
						directory: normalizeSlashes(relative(this.#options.root, provided.directory)),
						inputs: provided.inputs,
						viewport: { ...viewport, project: label },
					}
				}),
			)
			requireCaptureUnique(
				projects.map((project) => project.viewport.project),
				'reader project names',
				true,
			)
			requireCaptureUnique(
				projects.map((project) => project.viewport.name),
				'reader producing variants',
				true,
			)
			const [host] = projects
			if (
				host === undefined ||
				projects.some(
					(project) =>
						project.directory !== host.directory ||
						!matchesCaptureMembers(project.inputs, host.inputs),
				)
			)
				throw new Error('Reader host declarations disagree or are empty')
			const integrity = new CaptureIntegrity({
				root: this.#options.root,
				directory: host.directory,
				inputs: host.inputs,
				registry: `${host.directory}/registry.json`,
				manifest: `${host.directory}/manifest.json`,
				lookups: `${host.directory}/lookups.json`,
				portfolios: vue
					? [{ portfolio: 'vue', directory: host.directory, scoped: false }]
					: [
							{ portfolio: 'states', directory: host.directory, scoped: true },
							{
								portfolio: 'files-focused',
								directory: 'tmp/captures/files-focused',
								scoped: false,
							},
						],
			})
			const population = await integrity.read(selection)
			if (
				population.entries.some(
					(entry) => !projects.some((project) => project.viewport.project === entry.project),
				)
			)
				throw new Error('Authenticated destination has no actual wrapper project')
			return {
				integrity,
				population,
				variants: projects.map((project) => project.viewport),
				directory: host.directory,
			}
		} finally {
			for (const name of Object.keys(process.env).filter(
				(entry) => entry.toLowerCase() === 'capture',
			))
				delete process.env[name]
			for (const [name, value] of inherited) process.env[name] = value
		}
	}

	/** Checks pixel freshness and decodes exactly the authenticated physical paths.
	 * @returns Selected paths, existing image checks and unchanged engine classifications.
	 */
	async check(): Promise<CapturePreflightResult> {
		const source = await this.read()
		const freshness = await source.integrity.check({
			...this.#options.selection,
			variants: [...new Set(source.population.entries.map((entry) => entry.variant))],
		})
		const readings = source.population.entries.map((entry) => {
			try {
				const bytes = readFileSync(resolve(this.#options.root, entry.file))
				if (bytes.length < 4000) throw new Error(`Image under 4 KB: ${entry.file}`)
				const image: CaptureImageReading = {
					entry,
					picture: decodeCapturePicture(bytes),
					digest: computeCaptureHash(bytes),
					size: bytes.length,
				}
				return { image, issues: [] }
			} catch (error) {
				return {
					image: undefined,
					issues: [
						`Cannot read image ${entry.file}: ${error instanceof Error ? error.message : String(error)}`,
					],
				}
			}
		})
		const images = readings.flatMap((reading) =>
			reading.image === undefined ? [] : [reading.image],
		)
		const families = [
			...new Set(
				images
					.filter(({ entry }) => entry.scope === 'pages' || entry.scope === 'examples')
					.map(({ entry }) => `${entry.portfolio}/${resolveCaptureOwner(entry)}`),
			),
		]
		const framing = families.flatMap((family) =>
			[...new Set(source.variants.map((variant) => variant.width))].flatMap((width) => {
				const kinds = [
					...new Set(
						images.flatMap(({ entry, picture }) => {
							const viewport = source.variants.find((variant) => variant.project === entry.project)
							if (
								`${entry.portfolio}/${resolveCaptureOwner(entry)}` !== family ||
								viewport?.width !== width ||
								entry.variant !== viewport.name
							)
								return []
							return [
								picture.width < viewport.width
									? 'crop'
									: picture.height === viewport.height
										? 'viewport'
										: 'page',
							]
						}),
					),
				]
				return kinds.length > 1 ? [`Mixed framing: ${family}@${width}: ${kinds.join(', ')}`] : []
			}),
		)
		return {
			selection: source.population,
			variants: source.variants,
			directory: source.directory,
			freshness,
			images,
			framing,
			issues: readings.flatMap((reading) => reading.issues),
		}
	}

	/** Reports image and selected artifact checks without silently expanding or refreshing the selection.
	 * @returns Exit zero for current selected images and passed checks, or one for a reported defect.
	 */
	async run(): Promise<number> {
		const result = await this.check()
		const artifacts = this.#artifacts(
			result.selection.entries,
			result.images,
			result.variants,
			result.directory,
		)
		const hashes = [...new Set(result.images.map((image) => image.digest))]
		const identical = hashes
			.map((hash) =>
				result.images.filter((image) => image.digest === hash).map((image) => image.entry.file),
			)
			.filter((files) => files.length > 1)
		const issues = [...result.issues, ...artifacts]
		process.stdout.write(
			`READER ${JSON.stringify({
				selection: result.selection,
				freshness: result.freshness,
				framing: result.framing,
				issues,
				identical,
				sizes: result.images.map(({ entry, picture, size }) => ({
					file: entry.file,
					width: picture.width,
					height: picture.height,
					bytes: size,
				})),
				acceptance: false,
			})}\n`,
		)
		return issues.length > 0 || result.freshness.entries.some((entry) => entry.status !== 'current')
			? 1
			: 0
	}

	// Judges each frame by the artifact its own stamp's run record names, never by a variant's latest file.
	#artifacts(
		entries: readonly CaptureDestination[],
		images: readonly CaptureImageReading[],
		viewports: readonly CaptureViewport[],
		directory: string,
	): readonly string[] {
		const stored = this.#manifest(directory)
		const located = entries.map((entry) => ({
			entry,
			location: attempt(() => this.#locate(entry, stored, viewports, directory)),
		}))
		const paths = new Set(
			located.flatMap(({ location }) => (location.success ? [location.value.record] : [])),
		)
		const records = new Map(
			[...paths].map((record) => [record, attempt(() => this.#artifact(record))] as const),
		)
		const judged = located.map(({ entry, location }): CaptureJudgedFrame => {
			if (!location.success)
				return { entry, artifact: undefined, issues: [describeCaptureError(location.error)] }
			const reading = records.get(location.value.record)
			if (reading === undefined)
				throw new Error(`Judged run record was not read: ${location.value.record}`)
			if (!reading.success)
				return { entry, artifact: undefined, issues: [describeCaptureError(reading.error)] }
			const artifact = reading.value
			const lines = artifact.text.split('\n')
			const covered =
				artifact.run.passed.includes(location.value.case) &&
				artifact.run.entries.some(
					(emitted) => resolveCaptureKey(emitted) === resolveCaptureKey(entry),
				)
			return {
				entry,
				artifact,
				issues: [
					...(covered ? [] : [`Judged record does not cover ${entry.file}: ${artifact.record}`]),
					...(lines.includes(`record=${artifact.record}`)
						? []
						: [`Judged journey artifact does not cover its record: ${artifact.file}`]),
					...(lines.includes(`case-ran=${location.value.case}`)
						? []
						: [`Judged journey artifact does not cover ${location.value.case}: ${artifact.file}`]),
				],
			}
		})
		const artifacts = [
			...new Map(
				judged.flatMap(({ artifact }) =>
					artifact === undefined ? [] : [[artifact.file, artifact] as const],
				),
			).values(),
		]
		const errors = artifacts.flatMap((artifact) =>
			artifact.text
				.split('\n')
				.filter((line) => /\b(uncaught|unhandled|error:)/iu.test(line))
				.map((line) => `${artifact.file}: ${line}`),
		)
		const missing = judged.flatMap(({ entry, artifact }) => {
			if (
				artifact === undefined ||
				entry.scope !== 'pages' ||
				entry.state !== `${entry.part}-screen`
			)
				return []
			const words = entry.part.replaceAll('-', ' ')
			const title = words.charAt(0).toUpperCase() + words.slice(1)
			return artifact.text.includes(`observe ${title} page accessibility and focus order:`)
				? []
				: [`Missing selected page artifact: ${title}@${artifact.run.variant}`]
		})
		const fills = images.flatMap((image) => {
			const artifact = judged.find(({ entry }) => entry.file === image.entry.file)?.artifact
			return image.entry.state !== 'article-copied' || artifact === undefined
				? []
				: this.#fills(artifact.text, image)
		})
		return [
			...new Set([...judged.flatMap(({ issues }) => issues), ...errors, ...missing, ...fills]),
		]
	}

	// Reads the stamps the engine's check validated; an absent manifest holds no stamps.
	#manifest(directory: string): CaptureStoredManifest | undefined {
		const file = resolve(this.#options.root, directory, 'manifest.json')
		if (!existsSync(file)) return undefined
		const manifest: unknown = JSON.parse(readFileSync(file, 'utf8'))
		if (!isCaptureStoredManifest(manifest)) throw new Error('Invalid stamped manifest schema')
		return manifest
	}

	// Resolves the run record a judged frame's stamp names through its wrapper's producing variant.
	#locate(
		entry: CaptureDestination,
		stored: CaptureStoredManifest | undefined,
		viewports: readonly CaptureViewport[],
		directory: string,
	): CaptureJudgedRecord {
		const producing = viewports.find((viewport) => viewport.project === entry.project)?.name
		if (producing === undefined)
			throw new Error(`No journey artifact mapping for project: ${entry.project}`)
		const stamp = stored?.entries[resolveCaptureKey(entry)]
		if (stamp === undefined)
			throw new Error(`Judged frame has no stamped run record: ${entry.file}`)
		const record = `${directory}/runs/${stamp.identity.id}/${stamp.identity.stage}/${producing}.json`
		if (!isCapturePath(record)) throw new Error(`Invalid judged run record path: ${record}`)
		return { record, case: stamp.case }
	}

	// Reads a judged record and the artifact it names, refusing changed or unbound artifact bytes.
	#artifact(record: string): CaptureArtifactReading {
		const run: unknown = JSON.parse(readFileSync(resolve(this.#options.root, record), 'utf8'))
		if (!isCaptureRun(run)) throw new Error(`Invalid judged run record: ${record}`)
		if (run.artifact === undefined)
			throw new Error(`Judged record names no journey artifact: ${record}`)
		const file = run.artifact.file
		const path = resolve(this.#options.root, file)
		const contained = relative(this.#options.journeys, path)
		if (contained === '' || contained.startsWith('..') || isAbsolute(contained))
			throw new Error(`Judged journey artifact is outside the journeys directory: ${file}`)
		const bytes = attempt(() => readFileSync(path))
		if (!bytes.success)
			throw new Error(
				`Cannot read judged journey artifact: ${file}: ${describeCaptureError(bytes.error)}`,
			)
		if (computeCaptureHash(bytes.value) !== run.artifact.digest)
			throw new Error(`Judged journey artifact differs from its record: ${file}`)
		return { record, run, file, text: bytes.value.toString('utf8') }
	}

	#fills(text: string, image: CaptureImageReading): readonly string[] {
		const line = text.split('\n').find((entry) => entry.startsWith('measure Article copy buttons:'))
		if (line === undefined) return [`Missing Article resting-fill reading: ${image.entry.variant}`]
		const value: unknown = JSON.parse(line.slice(line.indexOf('{')))
		if (!isRecord(value) || !isCaptureBox(value.clicked) || !isCaptureBox(value.untouched))
			return [`Invalid Article resting-fill reading: ${image.entry.variant}`]
		const pixels = [value.clicked, value.untouched].map((box) => {
			const x = Math.round(box.x + 6)
			const y = Math.round(box.y + box.height / 2)
			if (x < 0 || y < 0 || x >= image.picture.width || y >= image.picture.height) return undefined
			const offset = (y * image.picture.width + x) * 3
			return [...image.picture.pixels.subarray(offset, offset + 3)].join(',')
		})
		return pixels[0] !== undefined && pixels[0] === pixels[1]
			? []
			: [`Article resting fills differ: ${image.entry.variant}: ${pixels.join(' / ')}`]
	}
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		const command = parseCaptureReader(process.argv.slice(2), process.cwd())
		if (command.output !== undefined) throw new Error('--output belongs to contact-sheets')
		process.exitCode = await new Preflight(command.reader).run()
	} catch (error) {
		process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
		process.exitCode = 64
	}
}
