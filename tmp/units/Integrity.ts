import type {
	CaptureDestination,
	CaptureDigest,
	CaptureFreshness,
	CaptureLookup,
	CaptureRegistry,
	CaptureRun,
	CaptureStamp,
	CaptureStatus,
} from '../../tests/types.js'
import type {
	CaptureCheckOptions,
	CaptureCollectionEvidence,
	CaptureCollectionReceipt,
	CaptureReadOptions,
	CaptureReadResult,
	CaptureStaleOptions,
	CaptureStoredManifest,
	CaptureCheckResult,
	CaptureDirectoryReading,
	CaptureEvidence,
	CaptureFileSnapshot,
	CaptureHashHandler,
	CaptureIntegrityInterface,
	CaptureIntegrityOptions,
	CaptureLookupOptions,
	CaptureLookupResult,
	CaptureSnapshot,
	CaptureStageOptions,
	CaptureStageResult,
} from './types.js'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
	closeSync,
	existsSync,
	fsyncSync,
	globSync,
	lstatSync,
	mkdirSync,
	openSync,
	readFileSync,
	readdirSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync,
} from 'node:fs'
import { dirname, isAbsolute, matchesGlob, relative, resolve, sep } from 'node:path'
import { isObject } from '@orkestrel/contract'
import {
	normalizeSlashes,
	parseJsonRecord,
} from '../../node_modules/@orkestrel/scaffold/dist/agents/skills/orkestrel-dispatch/scripts/helpers.js'
import {
	buildCaptureDigest,
	collectCaptureChanges,
	collectCaptureDuplicates,
	computeCaptureHash,
	computeRegistryDigest,
	describeCaptureDeclaration,
	describeCaptureDestination,
	describeCaptureIdentity,
	describeCaptureRequest,
	matchesCaptureMembers,
	matchesCaptureSelector,
	readCaptureDirty,
	readCaptureReport,
	requireCaptureUnique,
	resolveCaptureKey,
	resolveCaptureOwner,
	resolveCaptureStatus,
	resolveLookupKey,
	validateCaptureReceipt,
	validateCaptureRun,
} from './helpers.ts'
import {
	isCaptureLookupJournal,
	isCaptureStoredManifest,
	isCapturePath,
	isCapturePattern,
	isCaptureRegistry,
	isCaptureRequest,
	isCaptureRun,
	isCaptureSegment,
	isCaptureSelector,
} from './validators.ts'

/** Validates capture transactions, freshness, and state lookup against real filesystem evidence.
 * @remarks The host supplies every product path, portfolio mapping, and source population.
 */
export class CaptureIntegrity implements CaptureIntegrityInterface {
	readonly #options: CaptureIntegrityOptions
	readonly #root: string
	readonly #roots = new Map<string, string>()
	readonly #hash: CaptureHashHandler

	/** Binds the engine to an explicit workspace and host portfolio mapping.
	 * @param options - The workspace, evidence paths, authorized physical roots, and optional file hash.
	 */
	constructor(options: CaptureIntegrityOptions) {
		if (!isAbsolute(options.root)) throw new Error('Integrity root must be absolute')
		this.#root = realpathSync(options.root)
		this.#hash = options.hash ?? computeCaptureHash
		this.#options = {
			...options,
			inputs: [...options.inputs],
			portfolios: options.portfolios.map((entry) => ({ ...entry })),
		}
		if (options.inputs.length === 0 || !options.inputs.every(isCapturePattern))
			throw new Error('Invalid bounded host inputs')
		for (const path of [options.directory, options.manifest, options.registry, options.lookups])
			this.#path(path)
		if (options.portfolios.length === 0) throw new Error('Missing host portfolio roots')
		requireCaptureUnique(
			options.portfolios.map((entry) => entry.portfolio),
			'portfolio identities',
			true,
		)
		requireCaptureUnique(
			options.portfolios.map((entry) => entry.directory),
			'portfolio roots',
			true,
		)
		for (const portfolio of options.portfolios) {
			if (!isCaptureSegment(portfolio.portfolio)) throw new Error('Invalid portfolio identity')
			this.#roots.set(portfolio.directory, this.#path(portfolio.directory))
			this.#path(portfolio.directory)
		}
		if (!this.#roots.has(options.directory))
			throw new Error('Primary run directory has no authorized portfolio root')
	}

	/** Executes a bounded stage and publishes evidence only after every selected sibling validates.
	 * @param options - The exact stage and existing runner-owned execution callback.
	 * @returns The committed stamps, lookup receipts, and measured post-child wall.
	 * @throws Thrown on invalid input, child failure, interruption, drift, or publication failure.
	 */
	async stamp(options: CaptureStageOptions): Promise<CaptureStageResult> {
		const request = options.request
		if (!isCaptureRequest(request)) throw new Error('Invalid capture stage request')
		requireCaptureUnique(request.variants, 'requested variants', true)
		requireCaptureUnique(
			options.projects.map((project) => project.name),
			'selected projects',
			true,
		)
		if (
			!matchesCaptureMembers(
				request.variants,
				options.projects.map((project) => project.variant),
			)
		)
			throw new Error('Selected projects differ from requested variants')
		this.#path(request.config)
		this.#path(options.report)
		if (options.report !== this.#reportPath(request.args))
			throw new Error('Reporter path differs from requested argv')
		for (const project of options.projects) {
			if (!matchesCaptureMembers(project.inputs, this.#options.inputs))
				throw new Error('Project input population differs from host inputs')
			if (
				project.record !==
				`${this.#options.directory}/runs/${request.id}/${request.stage}/${project.variant}.json`
			)
				throw new Error('Selected record path differs from stage identity')
			this.#path(project.record)
		}
		options.signal?.throwIfAborted()
		if (request.state !== undefined && request.case === undefined)
			throw new Error('State request must name its resolved declaring case')
		const evidence = this.#evidence(new Map())
		this.#uniqueRegistry(evidence.registry.entries)
		const before = this.#snapshot(options)
		const outcome = await options.execute()
		const started = performance.now()
		options.signal?.throwIfAborted()
		if (outcome.code !== 0 || outcome.signal !== null)
			throw new Error('Capture stage child did not exit successfully')
		// The record pass reads each file once; the final check below rereads disk with its own memo.
		const readings = new Map<string, CaptureFileSnapshot | undefined>()
		const digests = new Map<string, CaptureDigest>()
		const reporter = this.#fresh(options.report, before, readings)
		const report = readCaptureReport(this.#json(options.report))
		if (report.start < before.time || report.end > Date.now())
			throw new Error('Reporter does not belong to this execution')
		if (report.assertions.some((entry) => !request.variants.includes(entry.variant)))
			throw new Error('Reporter contains an unrequested producing variant')
		const records = options.projects.map((project) => {
			const file = this.#fresh(project.record, before, readings)
			const run = this.#json(project.record)
			if (
				!isCaptureRun(run) ||
				run.request === undefined ||
				run.variant !== project.variant ||
				describeCaptureRequest(run.request) !== describeCaptureRequest(request)
			)
				throw new Error(`Invalid or mismatched closing record: ${project.record}`)
			if (Date.parse(run.time) < before.time || Date.parse(run.time) > report.end)
				throw new Error('Closing record time does not belong to this execution')
			validateCaptureRun(run, report, project.name)
			if (run.artifact === undefined)
				throw new Error(`Closing record names no journey artifact: ${project.record}`)
			const artifact = this.#fresh(run.artifact.file, before, readings)
			if (artifact.image.digest !== run.artifact.digest)
				throw new Error(`Journey artifact differs from its record: ${run.artifact.file}`)
			for (const destination of run.registry) this.#destination(destination)
			const snapshot = before.projects.find((entry) => entry.project === project.name)
			if (snapshot === undefined) throw new Error('Missing pre-execution project snapshot')
			this.#attest(run, evidence, snapshot.inputs.files, readings)
			for (const destination of run.registry)
				this.#stable(destination, snapshot.inputs, readings, digests)
			return { file, run, artifact }
		})
		const entries = records.flatMap(({ run }) => run.entries)
		this.#uniqueRegistry(entries)
		const images = entries.map((entry) => this.#fresh(entry.file, before, readings, true))
		const physical = this.#images().map((file) => this.#physicalIdentity(file))
		if (
			entries.some(
				(entry) =>
					physical.filter((file) => file === this.#physicalIdentity(entry.file)).length > 1,
			)
		)
			throw new Error('Duplicate physical capture output')
		const provenance = request.command === 'capture' ? this.#provenance() : undefined
		const stamps: readonly CaptureStamp[] = entries.map((entry) => {
			const image = images.find((reading) => reading.file === entry.file)
			if (image === undefined || provenance === undefined)
				throw new Error('Missing capture provenance')
			return {
				...entry,
				identity: {
					id: request.id,
					stage: request.stage,
					pid: request.pid,
					config: request.config,
				},
				time: new Date().toISOString(),
				...provenance,
				own: this.#digest(entry.sources.own, readings, digests).files,
				shared: this.#digest(entry.sources.shared, readings, digests),
				tests: this.#digest(entry.sources.tests, readings, digests).files,
				image: image.image,
				registry: evidence.registry.digest,
			}
		})
		const lookups: readonly CaptureLookup[] = records.flatMap(({ run, file }) => {
			const project = options.projects.find((entry) => entry.variant === run.variant)
			if (project === undefined) throw new Error('Missing selected project')
			const inputs = this.#digest(project.inputs, readings, digests).files
			return run.declarations
				.filter((entry) => run.passed.includes(entry.case))
				.map((entry) => ({
					registry: evidence.registry.digest,
					variant: run.variant,
					case: entry.case,
					owner: entry.owner,
					states: entry.states,
					inputs,
					run: { file: file.file, digest: file.image.digest },
				}))
		})
		const collected: readonly CaptureCollectionReceipt[] = records.map(({ run, file }) => {
			const project = options.projects.find((entry) => entry.variant === run.variant)
			const snapshot = before.projects.find((entry) => entry.project === project?.name)
			if (project === undefined || snapshot === undefined)
				throw new Error('Missing full-collection input snapshot')
			return {
				registry: evidence.registry.digest,
				variant: run.variant,
				project: project.name,
				inputs: snapshot.inputs,
				run: { file: file.file, digest: file.image.digest },
				report: { file: reporter.file, digest: reporter.image.digest },
			}
		})
		const collections = this.#mergeCollections(evidence.collections, collected)
		const merged = this.#mergeLookups(evidence.lookups, lookups)
		const rereadings = new Map<string, CaptureFileSnapshot | undefined>()
		const redigests = new Map<string, CaptureDigest>()
		for (const record of records) {
			const project = before.projects.find((entry) =>
				options.projects.some(
					(selected) => selected.name === entry.project && selected.variant === record.run.variant,
				),
			)
			if (project === undefined) throw new Error('Missing final input snapshot')
			for (const destination of record.run.registry)
				this.#stable(destination, project.inputs, rereadings, redigests)
			if (
				this.#digest(project.inputs.patterns, rereadings, redigests).digest !==
				project.inputs.digest
			)
				throw new Error('Bounded host inputs or membership changed during execution')
		}
		for (const path of [this.#options.manifest, this.#options.registry, this.#options.lookups]) {
			if (
				this.#file(path, rereadings)?.image.digest !==
				before.files.find((file) => file.file === path)?.image.digest
			)
				throw new Error(`Evidence changed during the stage: ${path}`)
		}
		if (
			this.#file(options.report, rereadings)?.image.digest !== reporter.image.digest ||
			records.some(
				(record) =>
					this.#file(record.file.file, rereadings)?.image.digest !== record.file.image.digest ||
					this.#file(record.artifact.file, rereadings)?.image.digest !==
						record.artifact.image.digest,
			) ||
			images.some((image) => !this.#sameFile(image, this.#file(image.file, rereadings)))
		)
			throw new Error('Stage output changed before commit')
		options.signal?.throwIfAborted()
		if (request.command === 'capture' && stamps.length > 0) {
			const inherited = Object.entries(evidence.manifest?.entries ?? {})
			const replaced = new Set(stamps.map(resolveCaptureKey))
			const next: CaptureStoredManifest = {
				collections,
				version: 1,
				registry: evidence.registry,
				entries: Object.fromEntries([
					...inherited.filter(([key]) => !replaced.has(key)),
					...stamps.map((stamp) => [resolveCaptureKey(stamp), stamp] as const),
				]),
				lookups: merged,
			}
			if (!isCaptureStoredManifest(next)) throw new Error('Invalid next manifest')
			this.#commit(this.#options.manifest, next, options.signal)
		} else if (request.command === 'journey' && collected.length > 0) {
			const manifest = before.files.find((file) => file.file === this.#options.manifest)?.image
				.digest
			this.#commit(
				this.#options.lookups,
				{
					version: 1,
					...(manifest === undefined ? {} : { manifest }),
					lookups: merged,
					collections,
				},
				options.signal,
			)
		}
		return {
			request,
			entries: stamps,
			lookups,
			duration: performance.now() - started,
			projects: records.map(({ run, file }) => ({
				project: options.projects.find((project) => project.variant === run.variant)?.name ?? '',
				variant: run.variant,
				record: { file: file.file, digest: file.image.digest },
				declarations: run.declarations,
				passed: run.passed,
			})),
		}
	}

	/** Reads a current declaration population without requiring or changing image stamps.
	 * @param options - The exact owner/state/case/portfolio selection and optional output variants.
	 * @returns The complete-anchor identity and authenticated selected physical destinations.
	 * @throws Thrown when selection or current complete-collection evidence is unavailable.
	 */
	async read(options: CaptureReadOptions): Promise<CaptureReadResult> {
		try {
			const readings = new Map<string, CaptureFileSnapshot | undefined>()
			const digests = new Map<string, CaptureDigest>()
			const evidence = this.#evidence(readings)
			const collections = this.#collections(evidence, readings)
			const populated = this.#population(evidence, collections)
			const destinations = this.#destinations(populated)
			this.#uniqueRegistry(destinations)
			const variants = this.#variants(destinations, options)
			const entries = this.#select(populated, destinations, { ...options, variants }, false)
			const inputs = this.#digest(this.#options.inputs, readings, digests)
			for (const variant of new Set(entries.map((entry) => this.#producing(entry, populated)))) {
				const anchor = evidence.registry.receipts.find((receipt) => receipt.variant === variant)
				if (anchor !== undefined && collectCaptureChanges(anchor.inputs, inputs.files).length === 0)
					continue
				if (
					!collections.some(
						(entry) =>
							entry.run.variant === variant && entry.receipt.inputs.digest === inputs.digest,
					)
				)
					throw new Error(`No current full-collection evidence for producing variant: ${variant}`)
			}
			// The closing check rereads disk; the read's memo would hide a change made since it measured.
			if (this.#digest(this.#options.inputs, new Map(), new Map()).digest !== inputs.digest)
				throw new Error('Declaration inputs changed during the read')
			return { registry: evidence.registry.digest, entries }
		} catch (error) {
			throw new Error(
				`${error instanceof Error ? error.message : String(error)}. Prepare the explicit complete-registry refresh, or an explicit capture-free owner/case run whose full collection equals that anchor for each affected producing variant; this read starts no process.`,
				{ cause: error },
			)
		}
	}

	// Omitted output variants mean every variant the selected registry destinations declare.
	#variants(
		destinations: readonly CaptureDestination[],
		options: CaptureReadOptions,
	): readonly string[] {
		return (
			options.variants ?? [
				...new Set(
					destinations
						.filter(
							(entry) =>
								matchesCaptureSelector(resolveCaptureOwner(entry), options.selector) &&
								(options.portfolio === undefined || entry.portfolio === options.portfolio) &&
								(options.state === undefined || entry.state === options.state) &&
								(options.case === undefined || entry.case === options.case),
						)
						.map((entry) => entry.variant),
				),
			]
		)
	}

	#mergeCollections(
		previous: readonly CaptureCollectionReceipt[],
		incoming: readonly CaptureCollectionReceipt[],
	): readonly CaptureCollectionReceipt[] {
		requireCaptureUnique(
			previous.map((entry) => entry.run.file),
			'inherited collection records',
			true,
		)
		requireCaptureUnique(
			incoming.map((entry) => entry.run.file),
			'incoming collection records',
			true,
		)
		const replaced = new Set(incoming.map((entry) => entry.run.file))
		const merged = [...previous.filter((entry) => !replaced.has(entry.run.file)), ...incoming]
		// Keep one lineage origin and the latest collection per producing variant.
		return merged.filter(
			(entry, index) =>
				merged.findIndex((candidate) => candidate.variant === entry.variant) === index ||
				merged.findLastIndex((candidate) => candidate.variant === entry.variant) === index,
		)
	}

	#collections(
		evidence: CaptureEvidence,
		readings: Map<string, CaptureFileSnapshot | undefined>,
	): readonly CaptureCollectionEvidence[] {
		const collections = evidence.collections.map((receipt) => {
			const file = this.#file(receipt.run.file, readings)
			const report = this.#file(receipt.report.file, readings)
			if (
				file === undefined ||
				report === undefined ||
				file.image.digest !== receipt.run.digest ||
				report.image.digest !== receipt.report.digest
			)
				throw new Error(`Collection record or report bytes changed: ${receipt.variant}`)
			if (
				receipt.inputs.digest !==
				buildCaptureDigest(receipt.inputs.patterns, receipt.inputs.files).digest
			)
				throw new Error('Invalid collection input digest')
			for (const path of Object.keys(receipt.inputs.files)) this.#path(path)
			const run = this.#json(receipt.run.file)
			if (
				!isCaptureRun(run) ||
				run.request === undefined ||
				run.variant !== receipt.variant ||
				receipt.run.file !==
					`${this.#options.directory}/runs/${run.request.id}/${run.request.stage}/${run.variant}.json` ||
				receipt.report.file !== this.#reportPath(run.request.args)
			)
				throw new Error('Collection has no matching authorized runner record')
			validateCaptureRun(run, readCaptureReport(this.#json(receipt.report.file)), receipt.project)
			this.#uniqueRegistry(run.registry)
			for (const destination of run.registry) this.#destination(destination)
			return { receipt, file, run }
		})
		for (const collection of collections) {
			const anchor = evidence.registry.receipts.find(
				(receipt) => receipt.variant === collection.run.variant,
			)
			const baseline =
				anchor ??
				collections.find(
					(candidate) =>
						candidate.run.variant === collection.run.variant &&
						evidence.registry.receipts.some(
							(receipt) =>
								collectCaptureChanges(receipt.inputs, candidate.receipt.inputs.files).length === 0,
						),
				)?.run
			if (baseline === undefined)
				throw new Error(`Collection has no complete-anchor provenance: ${collection.run.variant}`)
			if (
				!matchesCaptureMembers(
					baseline.declarations.map(describeCaptureDeclaration),
					collection.run.declarations.map(describeCaptureDeclaration),
				) ||
				!matchesCaptureMembers(
					baseline.registry.map(describeCaptureDestination),
					collection.run.registry.map(describeCaptureDestination),
				)
			)
				throw new Error('Collection declarations differ from the complete anchor')
		}
		return collections
	}

	#population(
		evidence: CaptureEvidence,
		collections: readonly CaptureCollectionEvidence[],
	): CaptureEvidence {
		return { ...evidence, runs: collections.map(({ file, run }) => ({ file, run })) }
	}

	/** Reads the selected physical population and every freshness reason without changing evidence.
	 * @param selection - The requested owners, optional output variants, optional state/portfolio,
	 * and the wrapper's declared producing variants.
	 * Default variants: every output variant of the selected registry destinations.
	 * @returns The exact required paths, classifications, warnings, and measured wall.
	 * @throws Thrown for invalid selection, schema, or containment, or when variants are omitted
	 * and a declared producing variant has no registry evidence.
	 */
	async check(selection: CaptureStaleOptions): Promise<CaptureCheckResult> {
		const started = performance.now()
		const readings = new Map<string, CaptureFileSnapshot | undefined>()
		const digests = new Map<string, CaptureDigest>()
		const previous = this.#evidence(readings)
		const evidence = this.#population(previous, this.#collections(previous, readings))
		// Destinations alone cannot show a producing variant whose full collection never arrived.
		const attested = new Set([
			...evidence.registry.receipts.map((receipt) => receipt.variant),
			...evidence.runs.map(({ run }) => run.variant),
		])
		const unattested =
			selection.variants === undefined
				? (selection.declared ?? []).filter((variant) => !attested.has(variant))
				: []
		if (unattested.length > 0)
			throw new Error(`Unattested declared variant: ${unattested.join(', ')}`)
		const registry = this.#destinations(evidence)
		const options: CaptureCheckOptions = {
			...selection,
			variants: this.#variants(registry, selection),
		}
		const required = this.#select(evidence, registry, options, false)
		const disk = this.#images()
		const duplicates = collectCaptureDuplicates(registry.map(resolveCaptureKey), true)
		const entries: CaptureFreshness[] = required.map((entry) => {
			const key = resolveCaptureKey(entry)
			const stamp = evidence.manifest?.entries[key]
			const image = this.#file(entry.file, readings)
			const own = this.#digest(entry.sources.own, readings, digests)
			const shared = this.#digest(entry.sources.shared, readings, digests)
			const findings: Array<{ readonly status: CaptureStatus; readonly reason: string }> = []
			if (duplicates.includes(key))
				findings.push({ status: 'duplicate', reason: 'Repeated registry identity' })
			if (
				disk.filter((file) => this.#physicalIdentity(file) === this.#physicalIdentity(entry.file))
					.length > 1
			)
				findings.push({ status: 'duplicate', reason: 'Several paths name the same physical image' })
			if (image === undefined)
				findings.push({ status: 'missing', reason: 'Required image is absent' })
			if (stamp === undefined)
				findings.push({ status: 'unstamped', reason: 'Required image has no authorized stamp' })
			else {
				if (stamp.file !== entry.file || resolveCaptureOwner(stamp) !== resolveCaptureOwner(entry))
					findings.push({
						status: 'orphan',
						reason: 'Stamp names an obsolete physical location or owner',
					})
				if (
					image !== undefined &&
					(image.image.digest !== stamp.image.digest ||
						image.image.size !== stamp.image.size ||
						image.image.modified !== stamp.image.modified)
				)
					findings.push({
						status: 'unstamped',
						reason: 'Image digest, size, or modification time differs',
					})
				if (
					!matchesCaptureMembers(stamp.sources.shared, entry.sources.shared) ||
					shared.digest !== stamp.shared.digest
				)
					findings.push({
						status: 'stale-shared',
						reason: 'Shared source patterns, membership, or hashes changed',
					})
				if (
					!matchesCaptureMembers(stamp.sources.own, entry.sources.own) ||
					collectCaptureChanges(stamp.own, own.files).length > 0 ||
					entry.sources.own.some(
						(pattern) => !Object.keys(own.files).some((file) => matchesGlob(file, pattern)),
					)
				)
					findings.push({
						status: 'stale-own',
						reason: 'Own source patterns, membership, or hashes changed',
					})
				if (
					stamp.case !== entry.case ||
					stamp.project !== entry.project ||
					stamp.portfolio !== entry.portfolio
				)
					findings.push({
						status: 'orphan',
						reason: 'Stamp declaring case, project, or portfolio is obsolete',
					})
			}
			return {
				file: entry.file,
				state: entry.state,
				variant: entry.variant,
				status: resolveCaptureStatus(findings.map((finding) => finding.status)),
				reasons: findings.map((finding) => finding.reason),
			}
		})
		const extras = disk
			.filter(
				(file) =>
					!required.some((entry) => entry.file === file) &&
					this.#attributable(file, required, registry, options),
			)
			.map((file) => {
				const name = file.slice(file.lastIndexOf('/') + 1, -4)
				const separator = name.lastIndexOf('--')
				return {
					file,
					state: separator < 0 ? name : name.slice(0, separator),
					variant: separator < 0 ? '' : name.slice(separator + 2),
					status: 'orphan' as const,
					reasons: ['Physical PNG has no selected canonical registry destination'],
				}
			})
		const warnings = required.flatMap((entry) => {
			const stamp = evidence.manifest?.entries[resolveCaptureKey(entry)]
			if (stamp === undefined) return []
			const files = collectCaptureChanges(
				stamp.tests,
				this.#digest(entry.sources.tests, readings, digests).files,
			)
			return files.length === 0 ? [] : [{ files, cases: [entry.case] }]
		})
		return {
			required,
			entries: [...entries, ...extras],
			warnings,
			duration: performance.now() - started,
		}
	}

	/** Resolves a requested state through current inputs and authenticated passing records.
	 * @param options - The original selector, producing variants, and optional exact case.
	 * @returns The agreed declaring case and actual producing/output mappings.
	 * @throws Thrown with an explicit refresh command when lookup evidence is unavailable or stale.
	 */
	async lookup(options: CaptureLookupOptions): Promise<CaptureLookupResult> {
		try {
			const readings = new Map<string, CaptureFileSnapshot | undefined>()
			const digests = new Map<string, CaptureDigest>()
			const evidence = this.#evidence(readings)
			const entries = this.#select(evidence, this.#destinations(evidence), options, true)
			this.#uniqueRegistry(entries)
			const cases = [...new Set(entries.map((entry) => entry.case))]
			const [name] = cases
			if (
				name === undefined ||
				cases.length !== 1 ||
				(options.case !== undefined && options.case !== name)
			)
				throw new Error('State declaring case disagrees with the exact case or producing variants')
			const lookups = entries.map((entry) => {
				const run = evidence.runs.find((record) =>
					record.run.registry.some(
						(destination) =>
							describeCaptureDestination(destination) === describeCaptureDestination(entry),
					),
				)
				const lookup = evidence.lookups.find(
					(candidate) =>
						candidate.case === entry.case &&
						candidate.variant === run?.run.variant &&
						candidate.states.includes(options.state),
				)
				if (
					lookup === undefined ||
					lookup.registry !== evidence.registry.digest ||
					!matchesCaptureSelector(lookup.owner, options.selector) ||
					collectCaptureChanges(
						lookup.inputs,
						this.#digest(this.#options.inputs, readings, digests).files,
					).length > 0
				)
					throw new Error(`Missing or stale state lookup: ${entry.state} in ${entry.project}`)
				const stamp = evidence.manifest?.entries[resolveCaptureKey(entry)]
				if (
					stamp !== undefined &&
					describeCaptureIdentity(stamp) !== describeCaptureIdentity(entry)
				)
					throw new Error('State lookup disagrees with the manifest identity')
				return lookup
			})
			return { case: name, entries, lookups }
		} catch (error) {
			throw new Error(
				`${error instanceof Error ? error.message : String(error)}. Refresh explicitly with: node tmp/units/journey.ts ${options.selector}${options.variants.map((variant) => ` --variant ${variant}`).join('')}${options.case === undefined ? '' : ` --case ${JSON.stringify(options.case)}`}. Registry declaration changes require the scheduled complete-registry refresh.`,
				{ cause: error },
			)
		}
	}

	#path(file: string): string {
		if (!isCapturePath(file)) throw new Error(`Invalid serialized path: ${file}`)
		const path = resolve(this.#root, ...file.split('/'))
		this.#contained(path)
		const ancestor = this.#ancestor(path)
		this.#contained(realpathSync(ancestor))
		for (const [directory, authorized] of this.#roots) {
			if (file !== directory && !file.startsWith(`${directory}/`)) continue
			const suffix = relative(authorized, this.#physicalPath(path))
			if (isAbsolute(suffix) || suffix === '..' || suffix.startsWith(`..${sep}`))
				throw new Error(`Physical path resolves outside authorized capture root: ${file}`)
		}
		return path
	}

	#physicalPath(path: string): string {
		const ancestor = this.#ancestor(path)
		return resolve(realpathSync(ancestor), relative(ancestor, path))
	}

	#contained(path: string): void {
		const suffix = relative(this.#root, path)
		if (isAbsolute(suffix) || suffix === '..' || suffix.startsWith(`..${sep}`))
			throw new Error(`Physical path resolves outside integrity root: ${path}`)
	}

	#ancestor(path: string): string {
		try {
			lstatSync(path)
			return path
		} catch (error) {
			if (
				!isObject(error) ||
				!('code' in error) ||
				error.code !== 'ENOENT' ||
				dirname(path) === path
			)
				throw error
			return this.#ancestor(dirname(path))
		}
	}

	// Reads each path once per pass; the pass owns the memo and discards it when it ends.
	#file(
		file: string,
		readings: Map<string, CaptureFileSnapshot | undefined>,
	): CaptureFileSnapshot | undefined {
		if (readings.has(file)) return readings.get(file)
		const reading = this.#readFile(file)
		readings.set(file, reading)
		return reading
	}

	#readFile(file: string): CaptureFileSnapshot | undefined {
		const path = this.#path(file)
		if (!existsSync(path)) return undefined
		const stat = statSync(path)
		if (!stat.isFile()) throw new Error(`Expected a physical file: ${file}`)
		return {
			file,
			image: {
				digest: this.#hash(readFileSync(path)),
				size: stat.size,
				modified: stat.mtimeMs,
			},
			changed: stat.ctimeMs,
		}
	}

	#json(file: string): unknown {
		const document: unknown = parseJsonRecord(readFileSync(this.#path(file), 'utf8'))
		if (document === undefined) throw new Error(`Invalid JSON document: ${file}`)
		return document
	}

	#hashes(
		files: readonly string[],
		readings: Map<string, CaptureFileSnapshot | undefined>,
	): Readonly<Record<string, string>> {
		requireCaptureUnique(files, 'input paths', true)
		return Object.fromEntries(
			files.flatMap((file) => {
				const reading = this.#file(file, readings)
				return reading === undefined ? [] : [[file, reading.image.digest]]
			}),
		)
	}

	// Expands each pattern list once per pass; the digest sorts its patterns, so sorted lists share a key.
	#digest(
		patterns: readonly string[],
		readings: Map<string, CaptureFileSnapshot | undefined>,
		digests: Map<string, CaptureDigest>,
	): CaptureDigest {
		if (!patterns.every(isCapturePattern)) throw new Error('Invalid source attribution pattern')
		requireCaptureUnique(patterns, 'source patterns', true)
		const key = JSON.stringify(patterns.toSorted())
		const known = digests.get(key)
		if (known !== undefined) return known
		const digest = this.#computeDigest(patterns, readings)
		digests.set(key, digest)
		return digest
	}

	#computeDigest(
		patterns: readonly string[],
		readings: Map<string, CaptureFileSnapshot | undefined>,
	): CaptureDigest {
		if (patterns.length === 0) return buildCaptureDigest([], {})
		const files = [
			...new Set(
				globSync([...patterns], { cwd: this.#root }).map((file) => {
					const normalized: string = normalizeSlashes(file)
					this.#path(normalized)
					return normalized
				}),
			),
		]
			.filter((file) => statSync(this.#path(file)).isFile())
			.toSorted()
		return buildCaptureDigest(patterns, this.#hashes(files, readings))
	}

	#images(): readonly string[] {
		const pending: CaptureDirectoryReading[] = this.#options.portfolios.map((entry) => ({
			directory: entry.directory,
			ancestors: [],
		}))
		const files: string[] = []
		for (const reading of pending) {
			const directory = reading.directory
			const path = this.#path(directory)
			if (!existsSync(path)) continue
			const physical = realpathSync(path)
			if (reading.ancestors.includes(physical)) throw new Error('Cyclic portfolio directory alias')
			const entries = readdirSync(path)
			requireCaptureUnique(entries, 'physical path spellings', true)
			for (const name of entries) {
				const file = `${directory}/${name}`
				const target = this.#path(file)
				if (statSync(target).isDirectory())
					pending.push({ directory: file, ancestors: [...reading.ancestors, physical] })
				else if (name.toLowerCase().endsWith('.png')) files.push(file)
			}
		}
		return files.toSorted()
	}

	#snapshot(options: CaptureStageOptions): CaptureSnapshot {
		const files = [
			...new Set([
				...this.#images(),
				options.report,
				...options.projects.map((project) => project.record),
				this.#options.manifest,
				this.#options.registry,
				this.#options.lookups,
			]),
		]
		const readings = new Map<string, CaptureFileSnapshot | undefined>()
		const digests = new Map<string, CaptureDigest>()
		return {
			time: Date.now(),
			projects: options.projects.map((project) => {
				if (project.inputs.length === 0) throw new Error('Missing bounded host input population')
				return { project: project.name, inputs: this.#digest(project.inputs, readings, digests) }
			}),
			files: files.flatMap((file) => {
				const reading = this.#file(file, readings)
				return reading === undefined ? [] : [reading]
			}),
		}
	}

	#sameFile(previous: CaptureFileSnapshot, current: CaptureFileSnapshot | undefined): boolean {
		return (
			current !== undefined &&
			current.image.digest === previous.image.digest &&
			current.image.size === previous.image.size &&
			current.image.modified === previous.image.modified &&
			current.changed === previous.changed
		)
	}

	#fresh(
		file: string,
		before: CaptureSnapshot,
		readings: Map<string, CaptureFileSnapshot | undefined>,
		image = false,
	): CaptureFileSnapshot {
		const current = this.#file(file, readings)
		const previous = before.files.find((entry) => entry.file === file)
		if (
			current === undefined ||
			current.image.modified < before.time ||
			current.changed < before.time ||
			(previous !== undefined && this.#sameFile(previous, current))
		)
			throw new Error(`Missing or stale execution output: ${file}`)
		if (
			image &&
			readFileSync(this.#path(file)).subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
		)
			throw new Error(`Capture output is not a PNG: ${file}`)
		return current
	}

	#stable(
		entry: CaptureDestination,
		before: CaptureDigest,
		readings: Map<string, CaptureFileSnapshot | undefined>,
		digests: Map<string, CaptureDigest>,
	): void {
		for (const patterns of [entry.sources.own, entry.sources.shared, entry.sources.tests]) {
			const current = this.#digest(patterns, readings, digests)
			if (Object.keys(current.files).some((file) => before.files[file] === undefined))
				throw new Error(`Attribution outside the predeclared host population: ${entry.file}`)
			const previous = Object.fromEntries(
				Object.entries(before.files).filter(([file]) =>
					patterns.some((pattern) => matchesGlob(file, pattern)),
				),
			)
			if (collectCaptureChanges(previous, current.files).length > 0)
				throw new Error(`Attributed inputs or membership changed during execution: ${entry.file}`)
			if (
				patterns.some(
					(pattern) => !Object.keys(current.files).some((file) => matchesGlob(file, pattern)),
				)
			)
				throw new Error(`Declared source pattern has no files: ${entry.file}`)
		}
	}

	#destination(entry: CaptureDestination): void {
		const portfolio = this.#options.portfolios.find(
			(candidate) => candidate.portfolio === entry.portfolio,
		)
		if (portfolio === undefined) throw new Error(`Unknown portfolio: ${entry.portfolio}`)
		const expected = `${portfolio.directory}/${portfolio.scoped ? `${entry.scope}/` : ''}${entry.state}--${entry.variant}.png`
		if (entry.file !== expected) throw new Error(`Noncanonical physical destination: ${entry.file}`)
		this.#path(entry.file)
	}

	#uniqueRegistry(entries: readonly CaptureDestination[]): void {
		requireCaptureUnique(entries.map(resolveCaptureKey), 'registry identities', true)
		requireCaptureUnique(
			entries.map((entry) => entry.file),
			'registry paths',
			true,
		)
	}

	#registry(readings: Map<string, CaptureFileSnapshot | undefined>): CaptureRegistry {
		if (!existsSync(this.#path(this.#options.registry)))
			throw new Error('Missing accepted registry; run the explicit complete-registry refresh')
		const registry = this.#json(this.#options.registry)
		if (
			!isCaptureRegistry(registry) ||
			registry.digest !== computeRegistryDigest(registry) ||
			registry.receipts.length === 0
		)
			throw new Error('Invalid accepted registry schema or digest')
		requireCaptureUnique(
			registry.receipts.map((receipt) => receipt.variant),
			'complete receipt variants',
			true,
		)
		for (const receipt of registry.receipts) {
			const report = this.#file(receipt.report.file, readings)
			if (!receipt.complete || report?.image.digest !== receipt.report.digest)
				throw new Error('Registry receipt is incomplete or its report changed')
			validateCaptureReceipt(receipt, readCaptureReport(this.#json(receipt.report.file)))
			for (const path of Object.keys(receipt.inputs)) this.#path(path)
			requireCaptureUnique(Object.keys(receipt.inputs), 'receipt input paths', true)
		}
		if (
			!matchesCaptureMembers(
				registry.entries.map(describeCaptureDestination),
				registry.receipts.flatMap((receipt) => receipt.registry.map(describeCaptureDestination)),
			)
		)
			throw new Error('Registry entries differ from complete receipts')
		for (const entry of registry.entries) this.#destination(entry)
		return registry
	}

	#evidence(readings: Map<string, CaptureFileSnapshot | undefined>): CaptureEvidence {
		const registry = this.#registry(readings)
		const manifest = existsSync(this.#path(this.#options.manifest))
			? this.#json(this.#options.manifest)
			: undefined
		if (manifest !== undefined && !isCaptureStoredManifest(manifest))
			throw new Error('Invalid inherited manifest schema')
		if (manifest !== undefined) {
			requireCaptureUnique(Object.keys(manifest.entries), 'manifest keys', true)
			if (manifest.registry.digest !== computeRegistryDigest(manifest.registry))
				throw new Error('Invalid inherited registry digest')
			for (const [key, stamp] of Object.entries(manifest.entries)) {
				if (key !== resolveCaptureKey(stamp))
					throw new Error('Manifest key differs from stamp identity')
				if (
					stamp.shared.digest !==
						buildCaptureDigest(stamp.shared.patterns, stamp.shared.files).digest ||
					!matchesCaptureMembers(stamp.shared.patterns, stamp.sources.shared)
				)
					throw new Error('Invalid inherited shared digest')
				this.#path(stamp.file)
				for (const path of [
					...Object.keys(stamp.own),
					...Object.keys(stamp.shared.files),
					...Object.keys(stamp.tests),
				])
					this.#path(path)
			}
		}
		const separate: unknown = existsSync(this.#path(this.#options.lookups))
			? this.#json(this.#options.lookups)
			: undefined
		if (separate !== undefined && !isCaptureLookupJournal(separate))
			throw new Error('Invalid separate lookup schema')
		const manifestDigest = this.#file(this.#options.manifest, readings)?.image.digest
		const current = separate?.manifest === manifestDigest ? (separate?.lookups ?? []) : []
		const lookups = this.#mergeLookups(manifest?.lookups ?? [], current).filter(
			(entry) => entry.registry === registry.digest,
		)
		const references = [...new Set(lookups.map((entry) => entry.run.file))]
		const runs = references.map((file) => {
			const reading = this.#file(file, readings)
			if (
				reading === undefined ||
				lookups.some(
					(entry) => entry.run.file === file && entry.run.digest !== reading.image.digest,
				)
			)
				throw new Error(`Lookup run record is missing or changed: ${file}`)
			const run = this.#json(file)
			if (
				!isCaptureRun(run) ||
				run.request === undefined ||
				file !==
					`${this.#options.directory}/runs/${run.request.id}/${run.request.stage}/${run.variant}.json`
			)
				throw new Error('Lookup has no authorized runner record')
			const projects = [...new Set(run.registry.map((entry) => entry.project))]
			if (projects.length > 1) throw new Error('Lookup record mixes producing projects')
			validateCaptureRun(
				run,
				readCaptureReport(this.#json(this.#reportPath(run.request.args))),
				projects[0] ?? '',
			)
			const anchor = registry.receipts.find((entry) => entry.variant === run.variant)
			if (
				anchor !== undefined &&
				(!matchesCaptureMembers(
					anchor.declarations.map(describeCaptureDeclaration),
					run.declarations.map(describeCaptureDeclaration),
				) ||
					!matchesCaptureMembers(
						anchor.registry.map(describeCaptureDestination),
						run.registry.map(describeCaptureDestination),
					))
			)
				throw new Error('Lookup declarations disagree with the accepted registry')
			for (const entry of lookups.filter((lookup) => lookup.run.file === file)) {
				const declaration = run.declarations.find((candidate) => candidate.case === entry.case)
				if (
					declaration === undefined ||
					declaration.owner !== entry.owner ||
					run.variant !== entry.variant ||
					!run.passed.includes(entry.case) ||
					!matchesCaptureMembers(declaration.states, entry.states)
				)
					throw new Error('Lookup differs from its passing declaration')
				for (const path of Object.keys(entry.inputs)) this.#path(path)
			}
			for (const destination of run.registry) this.#destination(destination)
			return { file: reading, run }
		})
		const collections = this.#mergeCollections(
			(manifest?.collections ?? []).filter((entry) => entry.registry === registry.digest),
			(separate?.manifest === manifestDigest ? (separate?.collections ?? []) : []).filter(
				(entry) => entry.registry === registry.digest,
			),
		)
		return { registry, ...(manifest === undefined ? {} : { manifest }), lookups, runs, collections }
	}

	#mergeLookups(
		previous: readonly CaptureLookup[],
		incoming: readonly CaptureLookup[],
	): readonly CaptureLookup[] {
		requireCaptureUnique(previous.map(resolveLookupKey), 'inherited lookup identities')
		requireCaptureUnique(incoming.map(resolveLookupKey), 'incoming lookup identities')
		const replaced = new Set(incoming.map(resolveLookupKey))
		return [...previous.filter((entry) => !replaced.has(resolveLookupKey(entry))), ...incoming]
	}

	#attest(
		run: CaptureRun,
		evidence: CaptureEvidence,
		inputs: Readonly<Record<string, string>>,
		readings: Map<string, CaptureFileSnapshot | undefined>,
	): void {
		const receipt = evidence.registry.receipts.find((entry) => entry.variant === run.variant)
		const previous =
			evidence.runs.find((entry) => entry.run.variant === run.variant)?.run ??
			this.#collections(evidence, readings).find((entry) => entry.run.variant === run.variant)?.run
		const declarations = receipt?.declarations ?? previous?.declarations
		const registry = receipt?.registry ?? previous?.registry
		if (declarations !== undefined && registry !== undefined) {
			if (
				!matchesCaptureMembers(
					declarations.map(describeCaptureDeclaration),
					run.declarations.map(describeCaptureDeclaration),
				) ||
				!matchesCaptureMembers(
					registry.map(describeCaptureDestination),
					run.registry.map(describeCaptureDestination),
				)
			)
				throw new Error(
					'Collected registry declarations changed; run the explicit complete-registry refresh',
				)
		} else if (
			!evidence.registry.receipts.some(
				(entry) => collectCaptureChanges(entry.inputs, inputs).length === 0,
			)
		) {
			throw new Error(
				'Unattested producing variant; run the explicit complete-registry refresh before its owner lookup refresh',
			)
		}
	}

	#destinations(evidence: CaptureEvidence): readonly CaptureDestination[] {
		const anchored = new Set(evidence.registry.receipts.map((entry) => entry.variant))
		const variants = [...new Set(evidence.runs.map((entry) => entry.run.variant))].filter(
			(variant) => !anchored.has(variant),
		)
		return [
			...evidence.registry.entries,
			...variants.flatMap((variant) => {
				const runs = evidence.runs.filter((entry) => entry.run.variant === variant)
				const [first] = runs
				if (first === undefined) return []
				for (const entry of runs) {
					if (
						!matchesCaptureMembers(
							first.run.registry.map(describeCaptureDestination),
							entry.run.registry.map(describeCaptureDestination),
						)
					)
						throw new Error('Scoped registry attestations disagree')
				}
				return first.run.registry
			}),
		]
	}

	#select(
		evidence: CaptureEvidence,
		entries: readonly CaptureDestination[],
		options: CaptureCheckOptions | CaptureLookupOptions,
		producing: boolean,
	): readonly CaptureDestination[] {
		if (
			!isCaptureSelector(options.selector) ||
			options.variants.length === 0 ||
			!options.variants.every(isCaptureSegment) ||
			(options.state !== undefined && !isCaptureSegment(options.state)) ||
			(options.case !== undefined && options.case.trim() === '') ||
			(options.portfolio !== undefined &&
				!this.#options.portfolios.some((entry) => entry.portfolio === options.portfolio))
		)
			throw new Error('Invalid capture selection')
		requireCaptureUnique(options.variants, 'selected variants', true)
		const scoped = entries.filter(
			(entry) =>
				matchesCaptureSelector(resolveCaptureOwner(entry), options.selector) &&
				(options.portfolio === undefined || entry.portfolio === options.portfolio),
		)
		if (scoped.length === 0) throw new Error(`Empty or unknown selector: ${options.selector}`)
		const selected = scoped.filter(
			(entry) =>
				options.variants.includes(producing ? this.#producing(entry, evidence) : entry.variant) &&
				(options.state === undefined || entry.state === options.state) &&
				(options.case === undefined || entry.case === options.case),
		)
		if (selected.length === 0) throw new Error('Empty selection or state outside selector/case')
		const variants = producing
			? entries.map((entry) => this.#producing(entry, evidence))
			: entries.map((entry) => entry.variant)
		if (options.variants.some((variant) => !variants.includes(variant)))
			throw new Error('Unknown or unattested selected variant')
		return selected
	}

	#producing(destination: CaptureDestination, evidence: CaptureEvidence): string {
		const sources = [...evidence.registry.receipts, ...evidence.runs.map((entry) => entry.run)]
		const variants = [
			...new Set(
				sources
					.filter((source) =>
						source.registry.some(
							(entry) =>
								describeCaptureDestination(entry) === describeCaptureDestination(destination),
						),
					)
					.map((source) => source.variant),
			),
		]
		if (variants.length !== 1 || variants[0] === undefined)
			throw new Error('Destination has no unique producing variant')
		return variants[0]
	}

	#reportPath(args: readonly string[]): string {
		const outputs = args.filter((argument) => argument.startsWith('--outputFile.json='))
		if (outputs.length !== 1 || outputs[0] === undefined)
			throw new Error('Request has no unique JSON reporter path')
		const file: string = normalizeSlashes(
			relative(this.#root, resolve(this.#root, outputs[0].slice('--outputFile.json='.length))),
		)
		this.#path(file)
		return file
	}

	#physicalIdentity(file: string): string {
		const path = this.#path(file)
		if (!existsSync(path)) return path
		// Native file identifiers can exceed the exact integer range of a Number.
		const stat = statSync(path, { bigint: true })
		return stat.ino === 0n ? realpathSync(path) : `${stat.dev}:${stat.ino}`
	}

	#attributable(
		file: string,
		selected: readonly CaptureDestination[],
		registry: readonly CaptureDestination[],
		options: CaptureCheckOptions,
	): boolean {
		if (
			options.portfolio !== undefined &&
			!this.#options.portfolios.some(
				(entry) => entry.portfolio === options.portfolio && file.startsWith(`${entry.directory}/`),
			)
		)
			return false
		if (registry.some((entry) => entry.file === file)) return false
		const name = file.slice(file.lastIndexOf('/') + 1)
		if (selected.some((entry) => name === `${entry.state}--${entry.variant}.png`)) return true
		if (options.state !== undefined || options.case !== undefined) return false
		if (!options.variants.some((variant) => name.endsWith(`--${variant}.png`))) return false
		if (options.selector === 'all') return true
		return selected.some((entry) => {
			const portfolio = this.#options.portfolios.find(
				(candidate) => candidate.portfolio === entry.portfolio,
			)
			return (
				portfolio !== undefined &&
				options.selector === entry.scope &&
				file.startsWith(`${portfolio.directory}/${portfolio.scoped ? `${entry.scope}/` : ''}`)
			)
		})
	}

	#provenance(): { readonly commit: string; readonly dirty: readonly string[] } {
		const root = execFileSync('git', ['rev-parse', '--show-toplevel'], {
			cwd: this.#root,
			encoding: 'utf8',
			windowsHide: true,
		}).trim()
		if (realpathSync(root) !== this.#root)
			throw new Error('Integrity root differs from the Git workspace root')
		const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
			cwd: this.#root,
			encoding: 'utf8',
			windowsHide: true,
		}).trim()
		const dirty = readCaptureDirty(
			execFileSync('git', ['status', '--porcelain=v1', '-z', '--untracked-files=all'], {
				cwd: this.#root,
				encoding: 'utf8',
				windowsHide: true,
			}),
		)
		if (!/^[a-f0-9]{40,64}$/u.test(commit) || !dirty.every(isCapturePath))
			throw new Error('Invalid Git provenance')
		return { commit, dirty }
	}

	#commit(file: string, value: unknown, signal?: AbortSignal): void {
		const target = this.#path(file)
		mkdirSync(dirname(target), { recursive: true })
		this.#path(file)
		const temporary = `${file}.${randomUUID()}.tmp`
		const path = this.#path(temporary)
		try {
			const handle = openSync(path, 'wx')
			try {
				writeFileSync(handle, `${JSON.stringify(value)}\n`)
				fsyncSync(handle)
			} finally {
				closeSync(handle)
			}
			signal?.throwIfAborted()
			this.#path(file)
			this.#path(temporary)
			renameSync(path, target)
		} finally {
			if (existsSync(path)) rmSync(path)
		}
	}
}
