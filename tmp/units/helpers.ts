import type {
	CaptureDeclaration,
	CaptureDestination,
	CaptureDigest,
	CaptureLookup,
	CaptureReceipt,
	CaptureRegistry,
	CaptureRequest,
	CaptureRun,
	CaptureStatus,
} from '../../tests/types.js'
import type {
	CaptureAssertion,
	CapturePicture,
	CaptureReaderCommand,
	CaptureReceiptInput,
	CaptureReport,
} from './types.js'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { crc32, deflateSync, inflateSync } from 'node:zlib'

// Scaffold 0.0.109 retires the shared skill-script module these four came from, so the interim
// declares them until S7 moves the engine into @orkestrel/capture.

/**
 * Reads the value that follows a flag.
 *
 * @param argv - The arguments after the script path.
 * @param name - The flag, such as `--variant`.
 * @returns The value after the flag, or undefined when the flag is absent, last, or followed by
 * another flag.
 */
export function readOption(argv: readonly string[], name: string): string | undefined {
	const index = argv.indexOf(name)
	const value = index === -1 ? undefined : argv[index + 1]
	return value === undefined || value.startsWith('--') ? undefined : value
}

/**
 * Reads every value that follows a repeatable flag.
 *
 * @param argv - The arguments after the script path.
 * @param name - The flag, such as `--variant`.
 * @returns The values in order, empty when the flag never appears.
 */
export function readOptions(argv: readonly string[], name: string): readonly string[] {
	return argv.flatMap((argument, index) => {
		const value = argv[index + 1]
		return argument === name && value !== undefined && !value.startsWith('--') ? [value] : []
	})
}

/**
 * Normalizes a host path to forward slashes.
 *
 * @param path - A host path.
 * @returns The same path with every backslash replaced by a slash.
 */
export function normalizeSlashes(path: string): string {
	return path.split('\\').join('/')
}

/**
 * Parses a whole text as one JSON object.
 *
 * @param text - A JSON document, formatted or not.
 * @returns The parsed object, or undefined when the text is not a JSON object.
 */
export function parseJsonRecord(text: string): Record<string, unknown> | undefined {
	try {
		const parsed: unknown = JSON.parse(text)
		if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
			return Object.fromEntries(Object.entries(parsed))
		}
	} catch {}
	return undefined
}
import { arrayOf, isFiniteNumber, isRecord, isString } from '@orkestrel/contract'
import { isCaptureDeclaration, isCaptureReceipt } from './validators.ts'

/** Hashes exact source or image bytes with SHA-256.
 * @param bytes - The bytes, or the explicitly encoded UTF-8 text.
 * @returns The lowercase hexadecimal digest.
 */
export function computeCaptureHash(bytes: string | Uint8Array): string {
	return createHash('sha256').update(bytes).digest('hex')
}

/** Describes a caught failure as one reportable line.
 * @param error - The caught value, which need not be an `Error`.
 * @returns The error's message, or the value's string form.
 */
export function describeCaptureError(error: unknown): string {
	return error instanceof Error ? error.message : String(error)
}

/** Finds repeated identities before a keyed collection could discard them.
 * @param values - The identity population.
 * @param folded - If true, compares case-folded keys; if false, compares exact identities.
 * @returns Every member whose comparison key appears more than once.
 */
export function collectCaptureDuplicates(
	values: readonly string[],
	folded = false,
): readonly string[] {
	const keys = values.map((value) => (folded ? value.toLowerCase() : value))
	return values.filter(
		(_value, index) => keys.indexOf(keys[index] ?? '') !== keys.lastIndexOf(keys[index] ?? ''),
	)
}

/** Refuses duplicate declarations or portable storage-key collisions before indexing.
 * @param values - The complete identity population.
 * @param label - The diagnostic subject.
 * @param folded - If true, refuses case-colliding keys; if false, requires exact uniqueness.
 * @returns Nothing when every identity is unique.
 * @throws Thrown when an identity repeats.
 */
export function requireCaptureUnique(
	values: readonly string[],
	label: string,
	folded = false,
): void {
	const duplicates = collectCaptureDuplicates(values, folded)
	if (duplicates.length > 0) throw new Error(`Duplicate ${label}: ${duplicates.join(', ')}`)
}

/** Compares complete populations without erasing duplicates.
 * @param left - The first population.
 * @param right - The second population.
 * @returns True if the sorted populations are equal; false otherwise.
 */
export function matchesCaptureMembers(left: readonly string[], right: readonly string[]): boolean {
	const ordered = right.toSorted()
	return (
		left.length === right.length &&
		left.toSorted().every((entry, index) => entry === ordered[index])
	)
}

/** Compares an owner with an explicit selector at colon boundaries.
 * @param owner - The canonical owner.
 * @param selector - The requested owner or all selector.
 * @returns True if the owner belongs to the selection; false otherwise.
 */
export function matchesCaptureSelector(owner: string, selector: string): boolean {
	return selector === 'all' || owner === selector || owner.startsWith(`${selector}:`)
}

/** Builds the canonical owner from a destination's registry identity.
 * @param entry - The destination.
 * @returns The scope, part, and optional section selector.
 */
export function resolveCaptureOwner(entry: CaptureDestination): string {
	return [entry.scope, entry.part, ...(entry.section === undefined ? [] : [entry.section])].join(
		':',
	)
}

/** Builds a manifest identity independently of the physical image path.
 * @param entry - The registry destination.
 * @returns The scope-qualified state and output-variant key.
 */
export function resolveCaptureKey(entry: CaptureDestination): string {
	return `${entry.scope}/${entry.state}--${entry.variant}.png`
}

/** Serializes a destination's identity and attribution in a deterministic field order.
 * @param entry - The destination.
 * @returns The comparison representation, excluding image and duration readings.
 */
export function describeCaptureDestination(entry: CaptureDestination): string {
	return JSON.stringify([
		entry.portfolio,
		entry.state,
		entry.scope,
		entry.part,
		entry.section,
		entry.variant,
		entry.project,
		entry.file,
		entry.case,
		entry.sources.own.toSorted(),
		entry.sources.shared.toSorted(),
		entry.sources.tests.toSorted(),
	])
}

/** Serializes only the registry's execution and output identity, independent of input revisions.
 * @param entry - The destination or inherited stamp.
 * @returns The identity used for relevant manifest agreement during state resolution.
 */
export function describeCaptureIdentity(entry: CaptureDestination): string {
	return JSON.stringify([
		entry.portfolio,
		entry.state,
		entry.scope,
		entry.part,
		entry.section,
		entry.variant,
		entry.project,
		entry.file,
		entry.case,
	])
}

/** Serializes a complete behavioral declaration without dropping eligibility or states.
 * @param entry - The collected declaration.
 * @returns The deterministic comparison representation.
 */
export function describeCaptureDeclaration(entry: CaptureDeclaration): string {
	return JSON.stringify([
		entry.case,
		entry.owner,
		entry.variant,
		entry.eligible,
		entry.states.toSorted(),
	])
}

/** Serializes every request field, retaining the exact argv order.
 * @param request - The transported request.
 * @returns The exact request comparison representation.
 */
export function describeCaptureRequest(request: CaptureRequest): string {
	return JSON.stringify([
		request.version,
		request.id,
		request.stage,
		request.pid,
		request.config,
		request.command,
		request.selector,
		request.case,
		request.state,
		request.variants,
		request.args,
	])
}

/** Computes the digest of both pattern declarations and expanded path/hash membership.
 * @param patterns - The supplied native glob patterns.
 * @param files - The expanded file hashes.
 * @returns A deterministic digest retaining the original evidence populations.
 */
export function buildCaptureDigest(
	patterns: readonly string[],
	files: Readonly<Record<string, string>>,
): CaptureDigest {
	const ordered = Object.entries(files).toSorted(([left], [right]) =>
		left.localeCompare(right, 'en'),
	)
	return {
		patterns: patterns.toSorted(),
		files: Object.fromEntries(ordered),
		digest: computeCaptureHash(JSON.stringify([patterns.toSorted(), ordered])),
	}
}

/** Computes the registry identity from its authenticated receipts and exact output population.
 * @param registry - The registry fields before its digest is attached.
 * @returns The deterministic SHA-256 registry identity.
 */
export function computeRegistryDigest(
	registry: Pick<CaptureRegistry, 'version' | 'receipts' | 'entries'>,
): string {
	return computeCaptureHash(
		JSON.stringify([
			registry.version,
			registry.receipts
				.map((receipt) =>
					JSON.stringify([
						receipt.version,
						receipt.variant,
						receipt.time,
						receipt.complete,
						receipt.report.file,
						receipt.report.digest,
						Object.entries(receipt.inputs).toSorted(([left], [right]) =>
							left.localeCompare(right, 'en'),
						),
						receipt.declarations.map(describeCaptureDeclaration).toSorted(),
						receipt.registry.map(describeCaptureDestination).toSorted(),
					]),
				)
				.toSorted(),
			registry.entries.map(describeCaptureDestination).toSorted(),
		]),
	)
}

/** Names every changed, added, or removed file in hash populations.
 * @param previous - The retained file hashes.
 * @param current - The observed file hashes.
 * @returns The sorted changed membership.
 */
export function collectCaptureChanges(
	previous: Readonly<Record<string, string>>,
	current: Readonly<Record<string, string>>,
): readonly string[] {
	return [...new Set([...Object.keys(previous), ...Object.keys(current)])]
		.filter((file) => previous[file] !== current[file])
		.toSorted()
}

/** Builds the stable case identity used to merge separate lookup receipts.
 * @param lookup - The lookup identity.
 * @returns The producing variant and full case key.
 */
export function resolveLookupKey(lookup: Pick<CaptureLookup, 'variant' | 'case'>): string {
	return JSON.stringify([lookup.variant, lookup.case])
}

/** Reads successful Vitest JSON output and validates every owner-bearing assertion.
 * @param value - The parsed external reporter document.
 * @returns A validated projection of the fields used by integrity.
 * @throws Thrown for failed reporters, malformed assertions, or duplicate case identities.
 */
export function readCaptureReport(value: unknown): CaptureReport {
	if (
		!isRecord(value) ||
		value.success !== true ||
		value.numFailedTests !== 0 ||
		value.numFailedTestSuites !== 0 ||
		!isFiniteNumber(value.startTime) ||
		!arrayOf(isRecord)(value.testResults) ||
		value.testResults.length === 0
	)
		throw new Error('Invalid or unsuccessful Vitest JSON report')
	const files = value.testResults.map((file) => {
		if (
			file.status !== 'passed' ||
			!isFiniteNumber(file.startTime) ||
			!isFiniteNumber(file.endTime) ||
			file.endTime < file.startTime ||
			!arrayOf(isRecord)(file.assertionResults)
		)
			throw new Error('Invalid Vitest file report')
		return { start: file.startTime, end: file.endTime, assertions: file.assertionResults }
	})
	const assertions: readonly CaptureAssertion[] = files.flatMap((file) =>
		file.assertions.flatMap((assertion) => {
			if (!isRecord(assertion.meta)) throw new Error('Invalid Vitest assertion metadata')
			if (assertion.meta.owner === undefined) return []
			const declaration = {
				case: assertion.fullName,
				owner: assertion.meta.owner,
				variant: assertion.meta.variant,
				eligible: assertion.meta.eligible === undefined ? true : assertion.meta.eligible,
				states: assertion.meta.states === undefined ? [] : assertion.meta.states,
			}
			if (
				!isCaptureDeclaration(declaration) ||
				!isString(assertion.status) ||
				(assertion.duration !== undefined &&
					assertion.duration !== null &&
					(!isFiniteNumber(assertion.duration) || assertion.duration < 0))
			)
				throw new Error('Invalid owner-bearing Vitest assertion')
			return [
				{
					...declaration,
					status: assertion.status,
					...(typeof assertion.duration === 'number' ? { duration: assertion.duration } : {}),
				},
			]
		}),
	)
	requireCaptureUnique(assertions.map(resolveLookupKey), 'reporter case identities')
	return {
		start: Math.min(value.startTime, ...files.map((file) => file.start)),
		end: Math.max(...files.map((file) => file.end)),
		assertions,
	}
}

/** Validates declaration, reporter, observation, completeness, and output-projection agreement.
 * @param run - The closing record.
 * @param report - The validated external reporter.
 * @param project - The actual producing project name.
 * @returns Nothing after every behavioral and emitted-output invariant agrees.
 * @throws Thrown when a record differs from the actual selected results or declarations.
 */
export function validateCaptureRun(run: CaptureRun, report: CaptureReport, project: string): void {
	const assertions = report.assertions.filter((entry) => entry.variant === run.variant)
	requireCaptureUnique(
		run.declarations.map((entry) => entry.case),
		'declaring cases',
	)
	requireCaptureUnique(
		run.declarations.flatMap((entry) => entry.states),
		'declared states',
		true,
	)
	requireCaptureUnique(run.registry.map(resolveCaptureKey), 'registry identities', true)
	requireCaptureUnique(
		run.registry.map((entry) => entry.file),
		'registry paths',
		true,
	)
	requireCaptureUnique(run.entries.map(resolveCaptureKey), 'emitted identities', true)
	requireCaptureUnique(run.passed, 'passed cases')
	requireCaptureUnique(run.observed, 'observed states', true)
	if (
		!matchesCaptureMembers(
			run.declarations.map(describeCaptureDeclaration),
			assertions.map(describeCaptureDeclaration),
		)
	)
		throw new Error('Run declarations differ from full reporter declarations')
	const eligible = run.declarations.filter((entry) => entry.eligible)
	const passed = assertions.filter((entry) => entry.eligible && entry.status === 'passed')
	if (
		!matchesCaptureMembers(
			run.passed,
			passed.map((entry) => entry.case),
		)
	)
		throw new Error('Run passed cases differ from reporter results')
	if (
		!matchesCaptureMembers(
			run.observed,
			passed.flatMap((entry) => entry.states),
		)
	)
		throw new Error('Run observations differ from full passed declarations')
	if (run.complete !== (eligible.length > 0 && eligible.length === passed.length))
		throw new Error('Run completeness differs from eligible results')
	for (const declaration of eligible) {
		const destinations = run.registry.filter((entry) => entry.case === declaration.case)
		if (
			!matchesCaptureMembers(
				destinations.map((entry) => entry.state),
				declaration.states,
			) ||
			destinations.some(
				(entry) =>
					entry.project !== project ||
					!matchesCaptureSelector(resolveCaptureOwner(entry), declaration.owner),
			)
		)
			throw new Error(`Registry differs from eligible declaration: ${declaration.case}`)
	}
	if (
		run.registry.some((entry) => !eligible.some((declaration) => declaration.case === entry.case))
	)
		throw new Error('Registry contains an ineligible or undeclared case')
	const reference = run.registry.filter((entry) => entry.section === entry.state)
	if (
		run.reference !==
		(reference.length > 0 && reference.every((entry) => run.passed.includes(entry.case)))
	)
		throw new Error('Reference completeness differs from declaring section results')
	const request = run.request
	if (request !== undefined) {
		if (
			run.identity === undefined ||
			run.identity.id !== request.id ||
			run.identity.stage !== request.stage ||
			run.identity.pid !== request.pid ||
			run.identity.config !== request.config ||
			!request.variants.includes(run.variant)
		)
			throw new Error('Run identity differs from its request')
		const selected = eligible.filter(
			(entry) =>
				matchesCaptureSelector(entry.owner, request.selector) &&
				(request.case === undefined || entry.case === request.case) &&
				(request.command === 'journey' || entry.states.length > 0),
		)
		if (
			!matchesCaptureMembers(
				selected.map((entry) => entry.case),
				run.passed,
			)
		)
			throw new Error('Selected full case names differ from passed results')
		if (
			request.state !== undefined &&
			selected.some((entry) => !entry.states.includes(request.state ?? ''))
		)
			throw new Error('Requested state differs from its selected declaring case')
	}
	const expected =
		request?.command === 'journey' || (request === undefined && run.entries.length === 0)
			? []
			: run.registry.filter(
					(entry) =>
						run.passed.includes(entry.case) &&
						(request?.state === undefined || entry.state === request.state),
				)
	if (
		!matchesCaptureMembers(
			run.entries.map(describeCaptureDestination),
			expected.map(describeCaptureDestination),
		)
	)
		throw new Error('Emitted entries differ from exact requested projection')
	for (const entry of run.entries) {
		if (passed.find((assertion) => assertion.case === entry.case)?.duration !== entry.duration)
			throw new Error(`Emitted duration differs from its producing case: ${entry.case}`)
	}
}

/** Chooses the primary classification while retaining all findings separately.
 * @param statuses - Every classification justified by the reading.
 * @returns The highest-precedence classification, or current when none applies.
 */
export function resolveCaptureStatus(statuses: readonly CaptureStatus[]): CaptureStatus {
	const precedence: readonly CaptureStatus[] = [
		'duplicate',
		'orphan',
		'missing',
		'unstamped',
		'stale-shared',
		'stale-own',
	]
	return precedence.find((status) => statuses.includes(status)) ?? 'current'
}

/** Reads Git's NUL-delimited porcelain paths without treating spaces or quoted names as separators.
 * @param output - The exact porcelain=v1 -z output.
 * @returns Dirty repository-relative paths, including both sides of renames.
 */
export function readCaptureDirty(output: string): readonly string[] {
	const records = output.split('\0').values()
	const paths: string[] = []
	for (const record of records) {
		if (record === '') continue
		paths.push(record.slice(3))
		if (/[RC]/u.test(record.slice(0, 2))) {
			const original = records.next().value
			if (original === undefined) throw new Error('Incomplete Git rename provenance')
			paths.push(original)
		}
	}
	return [...new Set(paths)].toSorted()
}

/** Validates a complete receipt against full reporter declarations and eligible output coverage.
 * @param receipt - The retained complete-run receipt.
 * @param report - The authenticated reporter projection.
 * @returns Nothing after complete behavior and mapping coverage agree.
 * @throws Thrown when the receipt omits, invents, or changes a collected declaration or output.
 */
export function validateCaptureReceipt(receipt: CaptureReceipt, report: CaptureReport): void {
	const assertions = report.assertions.filter((entry) => entry.variant === receipt.variant)
	if (
		!receipt.complete ||
		!matchesCaptureMembers(
			assertions.map(describeCaptureDeclaration),
			receipt.declarations.map(describeCaptureDeclaration),
		) ||
		!assertions.some((entry) => entry.eligible) ||
		assertions.some((entry) => entry.eligible && entry.status !== 'passed')
	)
		throw new Error('Registry receipt does not prove complete eligible behavior')
	const eligible = receipt.declarations.filter((entry) => entry.eligible)
	for (const declaration of eligible) {
		requireCaptureUnique(declaration.states, 'states within a declaration', true)
		const entries = receipt.registry.filter((entry) => entry.case === declaration.case)
		if (
			!matchesCaptureMembers(
				entries.map((entry) => entry.state),
				declaration.states,
			) ||
			entries.some(
				(entry) => !matchesCaptureSelector(resolveCaptureOwner(entry), declaration.owner),
			)
		)
			throw new Error('Registry receipt destination coverage differs from declarations')
	}
	if (
		receipt.registry.some(
			(entry) => !eligible.some((declaration) => declaration.case === entry.case),
		) ||
		new Set(receipt.registry.map((entry) => entry.project)).size > 1
	)
		throw new Error('Registry receipt contains an undeclared output or mixes producing projects')
}

/** Imports complete receipts only after their actual exits and exact report bytes validate.
 * @param inputs - Verifier-owned reporter bytes, receipt declarations, and process outcomes.
 * @returns The registry document to publish through the verifier's owned evidence path.
 * @throws Thrown for caps, signals, unsuccessful exits, altered reports, or incomplete coverage.
 * @remarks This pure importer starts no process and changes no retained receipt or manifest.
 */
export function buildCaptureRegistry(inputs: readonly CaptureReceiptInput[]): CaptureRegistry {
	if (inputs.length === 0) throw new Error('A registry requires complete-run receipts')
	for (const input of inputs) {
		if (
			input.capped ||
			input.outcome.code !== 0 ||
			input.outcome.signal !== null ||
			!isCaptureReceipt(input.receipt) ||
			!input.receipt.complete ||
			computeCaptureHash(input.report) !== input.receipt.report.digest
		)
			throw new Error('Registry receipt requires an uncapped successful exit and unchanged report')
		const report: unknown = JSON.parse(input.report)
		validateCaptureReceipt(input.receipt, readCaptureReport(report))
	}
	const receipts = inputs.map((input) => input.receipt)
	requireCaptureUnique(
		receipts.map((receipt) => receipt.variant),
		'complete receipt variants',
		true,
	)
	const entries = receipts.flatMap((receipt) => receipt.registry)
	requireCaptureUnique(entries.map(resolveCaptureKey), 'registry identities', true)
	requireCaptureUnique(
		entries.map((entry) => entry.file),
		'registry paths',
		true,
	)
	const registry = { version: 1, receipts, entries }
	return { ...registry, digest: computeRegistryDigest(registry) }
}

/** Parses the shared reader selection while preserving every explicit argument.
 * @param args - Arguments after the entry filename.
 * @param root - The explicit workspace.
 * @returns Reader options and the optional contact-sheet destination.
 * @throws Thrown for absent selectors, unsupported, repeated or valueless options.
 */
export function parseCaptureReader(args: readonly string[], root: string): CaptureReaderCommand {
	const [selector] = args
	if (selector === undefined || selector.startsWith('--'))
		throw new Error(
			'Usage: <selector> [--variant <output>] [--state <state>] [--case <name>] [--portfolio <name>] [--config <file>] [--journeys <directory>] [--output <directory>]',
		)
	const flags = [
		'--variant',
		'--state',
		'--case',
		'--portfolio',
		'--config',
		'--journeys',
		'--output',
	]
	for (const [index, argument] of args.slice(1).entries()) {
		if (index % 2 === 0 && !flags.includes(argument))
			throw new Error(`Unknown reader option: ${argument}`)
		if (index % 2 === 1 && (argument === '' || argument.startsWith('--')))
			throw new Error('Missing reader option value')
	}
	if (args.length % 2 === 0) throw new Error('Missing reader option value')
	for (const flag of flags.filter((entry) => entry !== '--variant')) {
		if (readOptions(args, flag).length > 1) throw new Error(`Repeated reader option: ${flag}`)
	}
	const variants: readonly string[] = readOptions(args, '--variant')
	const state: string | undefined = readOption(args, '--state')
	const name: string | undefined = readOption(args, '--case')
	const portfolio: string | undefined = readOption(args, '--portfolio')
	const output: string | undefined = readOption(args, '--output')
	return {
		reader: {
			root: resolve(root),
			config: resolve(root, readOption(args, '--config') ?? 'configs/app/vite.journey.config.ts'),
			journeys: resolve(root, readOption(args, '--journeys') ?? 'tmp/journey'),
			selection: {
				selector,
				...(variants.length === 0 ? {} : { variants }),
				...(state === undefined ? {} : { state }),
				...(name === undefined ? {} : { case: name }),
				...(portfolio === undefined ? {} : { portfolio }),
			},
		},
		...(output === undefined ? {} : { output: resolve(root, output) }),
	}
}

/** Computes the PNG Paeth predictor used by both existing image readers.
 * @param left - The reconstructed left byte.
 * @param up - The reconstructed byte above.
 * @param corner - The reconstructed upper-left byte.
 * @returns The closest neighbor to the linear estimate.
 */
export function predictCaptureByte(left: number, up: number, corner: number): number {
	const estimate = left + up - corner
	const distances = [
		Math.abs(estimate - left),
		Math.abs(estimate - up),
		Math.abs(estimate - corner),
	]
	return (distances[0] ?? 0) <= (distances[1] ?? 0) && (distances[0] ?? 0) <= (distances[2] ?? 0)
		? left
		: (distances[1] ?? 0) <= (distances[2] ?? 0)
			? up
			: corner
}

/** Reads PNG compressed-data chunks while refusing truncated or corrupt image bytes.
 * @param bytes - The complete PNG.
 * @param offset - The next chunk header. Default: 8.
 * @returns Ordered compressed-data chunks.
 * @throws Thrown for truncated chunks, bad checksums or a missing closing chunk.
 */
export function readCaptureChunks(bytes: Buffer, offset = 8): readonly Buffer[] {
	if (offset + 12 > bytes.length) throw new Error('Truncated capture PNG')
	const length = bytes.readUInt32BE(offset)
	const end = offset + 12 + length
	if (end > bytes.length) throw new Error('Truncated capture PNG chunk')
	const name = bytes.toString('latin1', offset + 4, offset + 8)
	if (crc32(bytes.subarray(offset + 4, end - 4)) >>> 0 !== bytes.readUInt32BE(end - 4))
		throw new Error('Capture PNG checksum differs')
	if (name === 'IEND') {
		if (length !== 0 || end !== bytes.length) throw new Error('Invalid capture PNG closing chunk')
		return []
	}
	return [
		...(name === 'IDAT' ? [bytes.subarray(offset + 8, end - 4)] : []),
		...readCaptureChunks(bytes, end),
	]
}

/** Decodes the RGB/RGBA, eight-bit, non-interlaced PNGs consumed by the capture readers.
 * @param bytes - The exact physical image bytes.
 * @returns Image dimensions and RGB pixels.
 * @throws Thrown for unsupported, malformed or truncated images.
 */
export function decodeCapturePicture(bytes: Buffer): CapturePicture {
	if (
		bytes.length < 33 ||
		bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
		bytes.toString('latin1', 12, 16) !== 'IHDR' ||
		bytes.readUInt32BE(8) !== 13
	)
		throw new Error('Invalid capture PNG header')
	const width = bytes.readUInt32BE(16)
	const height = bytes.readUInt32BE(20)
	const channels = bytes[25] === 6 ? 4 : bytes[25] === 2 ? 3 : 0
	if (
		width === 0 ||
		height === 0 ||
		channels === 0 ||
		bytes[24] !== 8 ||
		bytes[26] !== 0 ||
		bytes[27] !== 0 ||
		bytes[28] !== 0
	)
		throw new Error('Unsupported capture PNG encoding')
	const stride = width * channels
	const length = (stride + 1) * height
	if (!Number.isSafeInteger(length)) throw new Error('Invalid capture PNG dimensions')
	const raw = inflateSync(Buffer.concat(readCaptureChunks(bytes)), { maxOutputLength: length })
	if (raw.length !== length) throw new Error('Capture PNG scanline length differs')
	const rows: Buffer[] = []
	for (const row of new Array(height).keys()) {
		const filter = raw[row * (stride + 1)]
		if (filter === undefined || filter > 4) throw new Error('Unsupported capture PNG filter')
		const line = Buffer.from(raw.subarray(row * (stride + 1) + 1, (row + 1) * (stride + 1)))
		const above = rows[row - 1]
		for (const index of line.keys()) {
			const left = index >= channels ? (line[index - channels] ?? 0) : 0
			const up = above?.[index] ?? 0
			const corner = index >= channels ? (above?.[index - channels] ?? 0) : 0
			const predicted =
				filter === 1
					? left
					: filter === 2
						? up
						: filter === 3
							? (left + up) >> 1
							: filter === 4
								? predictCaptureByte(left, up, corner)
								: 0
			line[index] = ((line[index] ?? 0) + predicted) & 255
		}
		rows.push(line)
	}
	const pixels = Uint8Array.from(
		{ length: width * height * 3 },
		(_, index) =>
			rows[Math.floor(index / (width * 3))]?.[
				Math.floor((index % (width * 3)) / 3) * channels + (index % 3)
			] ?? 0,
	)
	return { width, height, pixels }
}

/** Encodes one checked PNG chunk for contact-sheet output.
 * @param name - The four-byte chunk name.
 * @param data - The chunk payload.
 * @returns Header, payload and checksum bytes.
 */
export function encodeCaptureChunk(name: string, data: Buffer): Buffer {
	const header = Buffer.alloc(8)
	header.writeUInt32BE(data.length, 0)
	header.write(name, 4, 'latin1')
	const tail = Buffer.alloc(4)
	tail.writeUInt32BE(crc32(Buffer.concat([header.subarray(4), data])) >>> 0, 0)
	return Buffer.concat([header, data, tail])
}

/** Encodes an RGB picture using the contact-sheet writer's native PNG format.
 * @param picture - The complete RGB pixel buffer.
 * @param compressed - If true, compresses scanlines; if false, stores them in the deflate stream. Default: true.
 * @returns A PNG file.
 * @throws Thrown when dimensions and pixel length disagree.
 */
export function encodeCapturePicture(picture: CapturePicture, compressed = true): Buffer {
	if (
		!Number.isSafeInteger(picture.width) ||
		!Number.isSafeInteger(picture.height) ||
		picture.width <= 0 ||
		picture.height <= 0 ||
		picture.pixels.length !== picture.width * picture.height * 3
	)
		throw new Error('Invalid capture picture dimensions')
	const header = Buffer.alloc(13)
	header.writeUInt32BE(picture.width, 0)
	header.writeUInt32BE(picture.height, 4)
	header[8] = 8
	header[9] = 2
	const stride = picture.width * 3
	const raw = Buffer.alloc((stride + 1) * picture.height)
	for (const row of new Array(picture.height).keys())
		Buffer.from(picture.pixels.subarray(row * stride, (row + 1) * stride)).copy(
			raw,
			row * (stride + 1) + 1,
		)
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		encodeCaptureChunk('IHDR', header),
		encodeCaptureChunk('IDAT', deflateSync(raw, { level: compressed ? 6 : 0 })),
		encodeCaptureChunk('IEND', Buffer.alloc(0)),
	])
}

/** Scales a picture by a whole-number area average and clips its displayed height.
 * @param picture - The source RGB picture.
 * @param factor - The integer reduction factor.
 * @param limit - The maximum displayed height.
 * @returns A separately owned scaled picture.
 */
export function shrinkCapturePicture(
	picture: CapturePicture,
	factor: number,
	limit: number,
): CapturePicture {
	const width = Math.max(1, Math.floor(picture.width / factor))
	const height = Math.min(Math.max(1, Math.floor(picture.height / factor)), limit)
	const pixels = Uint8Array.from({ length: width * height * 3 }, (_, index) => {
		const y = Math.floor(index / (width * 3))
		const x = Math.floor((index % (width * 3)) / 3)
		const channel = index % 3
		const sum = Array.from(
			{ length: factor * factor },
			(_value, sample) =>
				picture.pixels[
					((y * factor + Math.floor(sample / factor)) * picture.width +
						x * factor +
						(sample % factor)) *
						3 +
						channel
				] ?? 0,
		).reduce((total, value) => total + value, 0)
		return Math.round(sum / (factor * factor))
	})
	return { width, height, pixels }
}

/** Composes pictures on the existing gray contact-sheet background.
 * @param pictures - The ordered source cells or rows.
 * @param vertical - If true, stacks rows; if false, places cells side by side.
 * @param gap - The space between source pictures. Default: 6.
 * @returns A separately owned composite.
 * @throws Thrown for an empty picture selection.
 */
export function composeCapturePictures(
	pictures: readonly CapturePicture[],
	vertical: boolean,
	gap = 6,
): CapturePicture {
	if (pictures.length === 0) throw new Error('Empty contact-sheet picture selection')
	const width = vertical
		? Math.max(...pictures.map((entry) => entry.width))
		: pictures.reduce((sum, entry) => sum + entry.width, 0) + gap * (pictures.length - 1)
	const height = vertical
		? pictures.reduce((sum, entry) => sum + entry.height, 0) + gap * (pictures.length - 1)
		: Math.max(...pictures.map((entry) => entry.height))
	const pixels = new Uint8Array(width * height * 3).fill(128)
	for (const [position, picture] of pictures.entries()) {
		const offset = pictures
			.slice(0, position)
			.reduce((sum, entry) => sum + (vertical ? entry.height : entry.width) + gap, 0)
		for (const index of picture.pixels.keys()) {
			const x = Math.floor((index % (picture.width * 3)) / 3)
			const y = Math.floor(index / (picture.width * 3))
			pixels[
				((y + (vertical ? offset : 0)) * width + x + (vertical ? 0 : offset)) * 3 + (index % 3)
			] = picture.pixels[index] ?? 0
		}
	}
	return { width, height, pixels }
}
