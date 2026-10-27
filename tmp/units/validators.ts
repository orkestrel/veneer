import type { JourneyVariant } from '@orkestrel/test'
import type {
	CaptureArtifact,
	CaptureDeclaration,
	CaptureDestination,
	CaptureDigest,
	CaptureEntry,
	CaptureIdentity,
	CaptureLookup,
	CaptureManifest,
	CaptureReceipt,
	CaptureRegistry,
	CaptureRequest,
	CaptureRun,
	CaptureSources,
	CaptureStamp,
} from '../../tests/types.js'
import type {
	CaptureBox,
	CaptureCollectionReceipt,
	CaptureLookupJournal,
	CaptureStoredManifest,
} from './types.js'
import { arrayOf, holds, isFiniteNumber, isObject, isRecord, isString } from '@orkestrel/contract'

/** Checks whether a serialized path stays within the portable relative-path vocabulary.
 * @param value - The serialized file or directory path.
 * @returns True if every segment is portable and relative; false otherwise.
 */
export function isCapturePath(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		value.length > 0 &&
		[...value].every((character) => character.charCodeAt(0) > 0x1f) &&
		value
			.split('/')
			.every(
				(segment) =>
					segment !== '' &&
					segment !== '.' &&
					segment !== '..' &&
					!/[<>:"\\|?*]/u.test(segment) &&
					!/[. ]$/u.test(segment) &&
					!/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/iu.test(segment),
			)
	)
}

/** Checks whether a native glob declaration uses relative portable path segments.
 * @param value - A source attribution pattern.
 * @returns True if the pattern has no path traversal or host-specific spelling; false otherwise.
 */
export function isCapturePattern(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		value.length > 0 &&
		[...value].every((character) => character.charCodeAt(0) > 0x1f) &&
		value
			.split('/')
			.every(
				(segment) =>
					segment !== '' &&
					segment !== '.' &&
					segment !== '..' &&
					!/[<>:"\\|]/u.test(segment) &&
					!/[. ]$/u.test(segment) &&
					!/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/iu.test(segment),
			)
	)
}

/** Checks whether a protocol identity can occupy one portable path segment.
 * @param value - The identity segment.
 * @returns True if the segment is safe and nonempty; false otherwise.
 */
export function isCaptureSegment(value: unknown): value is string {
	return isCapturePath(value) && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/u.test(value)
}

/** Checks whether an owner selector uses canonical colon-separated segments.
 * @param value - The owner selector.
 * @returns True if every owner segment is canonical; false otherwise.
 */
export function isCaptureSelector(value: unknown): value is string {
	return typeof value === 'string' && value.split(':').every(isCaptureSegment)
}

/** Checks whether a value is a SHA-256 hexadecimal digest.
 * @param value - The digest.
 * @returns True if the digest has the expected hexadecimal width; false otherwise.
 */
export function isCaptureHash(value: unknown): value is string {
	return typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value)
}

/** Checks whether a file-hash map has portable keys and valid digests.
 * @param value - The hash map.
 * @returns True if every key and digest is valid; false otherwise.
 */
export function isCaptureHashes(value: unknown): value is Readonly<Record<string, string>> {
	return holds(
		() =>
			isRecord(value) &&
			Object.entries(value).every(
				([file, digest]) => isCapturePath(file) && isCaptureHash(digest),
			) &&
			new Set(Object.keys(value).map((file) => file.toLowerCase())).size ===
				Object.keys(value).length,
	)
}

/** Checks whether source attribution separates own, shared, and behavioral patterns.
 * @param value - The attribution.
 * @returns True if every declared pattern is valid; false otherwise.
 */
export function isCaptureSources(value: unknown): value is CaptureSources {
	return holds(
		() =>
			isRecord(value) &&
			arrayOf(isCapturePattern)(value.own) &&
			arrayOf(isCapturePattern)(value.shared) &&
			arrayOf(isCapturePattern)(value.tests),
	)
}

/** Checks whether an execution identity carries its required authorization fields.
 * @param value - The identity.
 * @returns True if the identity is valid; false otherwise.
 */
export function isCaptureIdentity(value: unknown): value is CaptureIdentity {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureSegment(value.id) &&
			isCaptureSegment(value.stage) &&
			typeof value.pid === 'number' &&
			Number.isSafeInteger(value.pid) &&
			value.pid > 0 &&
			isCapturePath(value.config),
	)
}

/** Checks whether a request has the supported version and complete execution identity.
 * @param value - The transported request.
 * @returns True if every request field has its protocol shape; false otherwise.
 */
export function isCaptureRequest(value: unknown): value is CaptureRequest {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureIdentity(value) &&
			value.version === 1 &&
			(value.command === 'journey' || value.command === 'capture') &&
			isCaptureSelector(value.selector) &&
			arrayOf(isCaptureSegment)(value.variants) &&
			value.variants.length > 0 &&
			arrayOf(isString)(value.args) &&
			(value.case === undefined || (typeof value.case === 'string' && value.case.trim() !== '')) &&
			(value.state === undefined || (value.command === 'capture' && isCaptureSegment(value.state))),
	)
}

/** Checks whether a collected declaration preserves its full owner and state population.
 * @param value - The declaration.
 * @returns True if the declaration has its supported shape; false otherwise.
 */
export function isCaptureDeclaration(value: unknown): value is CaptureDeclaration {
	return holds(
		() =>
			isRecord(value) &&
			typeof value.case === 'string' &&
			value.case.trim() !== '' &&
			isCaptureSelector(value.owner) &&
			isCaptureSegment(value.variant) &&
			typeof value.eligible === 'boolean' &&
			arrayOf(isCaptureSegment)(value.states),
	)
}

/** Checks whether a destination supplies canonical identity and source attribution fields.
 * @param value - The destination.
 * @returns True if the destination has its supported shape; false otherwise.
 */
export function isCaptureDestination(value: unknown): value is CaptureDestination {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureSegment(value.portfolio) &&
			isCaptureSegment(value.state) &&
			isCaptureSegment(value.scope) &&
			isCaptureSegment(value.part) &&
			(value.section === undefined || isCaptureSegment(value.section)) &&
			isCaptureSegment(value.variant) &&
			typeof value.project === 'string' &&
			value.project !== '' &&
			isCapturePath(value.file) &&
			typeof value.case === 'string' &&
			value.case.trim() !== '' &&
			isCaptureSources(value.sources),
	)
}

/** Checks whether an emitted entry includes a finite nonnegative case duration.
 * @param value - The emitted entry.
 * @returns True if the entry is valid; false otherwise.
 */
export function isCaptureEntry(value: unknown): value is CaptureEntry {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureDestination(value) &&
			isFiniteNumber(value.duration) &&
			value.duration >= 0,
	)
}

/** Checks whether a record names its journey artifact by portable path and SHA-256 digest.
 * @param value - The decoded artifact reference.
 * @returns True if the reference has its supported shape; false otherwise.
 */
export function isCaptureArtifact(value: unknown): value is CaptureArtifact {
	return holds(() => isRecord(value) && isCapturePath(value.file) && isCaptureHash(value.digest))
}

/** Checks whether a closing record preserves declarations, observations, and output separately.
 * @param value - The decoded run record.
 * @returns True if the record has the supported protocol shape; false otherwise.
 */
export function isCaptureRun(value: unknown): value is CaptureRun {
	return holds(
		() =>
			isRecord(value) &&
			value.version === 1 &&
			isCaptureSegment(value.variant) &&
			typeof value.time === 'string' &&
			Number.isFinite(Date.parse(value.time)) &&
			typeof value.complete === 'boolean' &&
			typeof value.reference === 'boolean' &&
			arrayOf(isCaptureDeclaration)(value.declarations) &&
			arrayOf(isCaptureDestination)(value.registry) &&
			arrayOf(isString)(value.passed) &&
			arrayOf(isCaptureSegment)(value.observed) &&
			arrayOf(isCaptureEntry)(value.entries) &&
			(value.artifact === undefined || isCaptureArtifact(value.artifact)) &&
			((value.identity === undefined && value.request === undefined) ||
				(isCaptureIdentity(value.identity) && isCaptureRequest(value.request))),
	)
}

/** Checks whether a shared-source digest retains both patterns and expanded file hashes.
 * @param value - The digest reading.
 * @returns True if the digest reading has its supported shape; false otherwise.
 */
export function isCaptureDigest(value: unknown): value is CaptureDigest {
	return holds(
		() =>
			isRecord(value) &&
			arrayOf(isCapturePattern)(value.patterns) &&
			isCaptureHashes(value.files) &&
			isCaptureHash(value.digest),
	)
}

/** Checks whether a complete-run receipt binds the report, inputs, and declaration registry.
 * @param value - The receipt.
 * @returns True if the receipt has its supported shape; false otherwise.
 */
export function isCaptureReceipt(value: unknown): value is CaptureReceipt {
	return holds(
		() =>
			isRecord(value) &&
			value.version === 1 &&
			isCaptureSegment(value.variant) &&
			typeof value.time === 'string' &&
			Number.isFinite(Date.parse(value.time)) &&
			isRecord(value.report) &&
			isCapturePath(value.report.file) &&
			isCaptureHash(value.report.digest) &&
			isCaptureHashes(value.inputs) &&
			arrayOf(isCaptureDeclaration)(value.declarations) &&
			arrayOf(isCaptureDestination)(value.registry) &&
			typeof value.complete === 'boolean',
	)
}

/** Checks whether a registry document retains its receipts and required output pairs.
 * @param value - The registry document.
 * @returns True if the registry has the supported shape; false otherwise.
 */
export function isCaptureRegistry(value: unknown): value is CaptureRegistry {
	return holds(
		() =>
			isRecord(value) &&
			value.version === 1 &&
			arrayOf(isCaptureReceipt)(value.receipts) &&
			arrayOf(isCaptureDestination)(value.entries) &&
			isCaptureHash(value.digest),
	)
}

/** Checks whether a lookup binds a passing case to its full run record and input hashes.
 * @param value - The lookup receipt.
 * @returns True if the receipt has its supported shape; false otherwise.
 */
export function isCaptureLookup(value: unknown): value is CaptureLookup {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureHash(value.registry) &&
			isCaptureSegment(value.variant) &&
			typeof value.case === 'string' &&
			value.case.trim() !== '' &&
			isCaptureSelector(value.owner) &&
			arrayOf(isCaptureSegment)(value.states) &&
			isCaptureHashes(value.inputs) &&
			isRecord(value.run) &&
			isCapturePath(value.run.file) &&
			isCaptureHash(value.run.digest),
	)
}

/** Checks the separate lookup journal and its optional predecessor manifest digest.
 * @param value - The decoded journal.
 * @returns True if the journal has its supported shape; false otherwise.
 */
export function isCaptureLookupJournal(value: unknown): value is CaptureLookupJournal {
	return holds(
		() =>
			isRecord(value) &&
			(value.collections === undefined || arrayOf(isCaptureCollection)(value.collections)) &&
			value.version === 1 &&
			(value.manifest === undefined || isCaptureHash(value.manifest)) &&
			arrayOf(isCaptureLookup)(value.lookups),
	)
}

/** Checks whether a stamp binds an emitted image to source and execution provenance.
 * @param value - The stamp.
 * @returns True if the stamp has its supported shape; false otherwise.
 */
export function isCaptureStamp(value: unknown): value is CaptureStamp {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureEntry(value) &&
			isCaptureIdentity(value.identity) &&
			typeof value.time === 'string' &&
			Number.isFinite(Date.parse(value.time)) &&
			typeof value.commit === 'string' &&
			/^[a-f0-9]{40,64}$/u.test(value.commit) &&
			arrayOf(isCapturePath)(value.dirty) &&
			isCaptureHashes(value.own) &&
			isCaptureDigest(value.shared) &&
			isCaptureHashes(value.tests) &&
			isCaptureHash(value.registry) &&
			isRecord(value.image) &&
			isCaptureHash(value.image.digest) &&
			isFiniteNumber(value.image.size) &&
			Number.isSafeInteger(value.image.size) &&
			value.image.size > 0 &&
			isFiniteNumber(value.image.modified) &&
			value.image.modified >= 0,
	)
}

/** Checks whether an inherited manifest has the supported schema without discarding malformed rows.
 * @param value - The manifest.
 * @returns True if every inherited member validates; false otherwise.
 */
export function isCaptureManifest(value: unknown): value is CaptureManifest {
	return holds(
		() =>
			isRecord(value) &&
			value.version === 1 &&
			isCaptureRegistry(value.registry) &&
			isRecord(value.entries) &&
			Object.entries(value.entries).every(
				([key, stamp]) => isCapturePath(key) && isCaptureStamp(stamp),
			) &&
			arrayOf(isCaptureLookup)(value.lookups),
	)
}

/** Checks whether collection evidence pins complete input membership and both external artifacts.
 * @param value - The Node-owned collection receipt.
 * @returns True if every field has the supported shape; false otherwise.
 */
export function isCaptureCollection(value: unknown): value is CaptureCollectionReceipt {
	return holds(
		() =>
			isRecord(value) &&
			isCaptureHash(value.registry) &&
			isCaptureSegment(value.variant) &&
			typeof value.project === 'string' &&
			value.project.trim() !== '' &&
			isCaptureDigest(value.inputs) &&
			isRecord(value.run) &&
			isCapturePath(value.run.file) &&
			isCaptureHash(value.run.digest) &&
			isRecord(value.report) &&
			isCapturePath(value.report.file) &&
			isCaptureHash(value.report.digest),
	)
}

/** Checks optional Node collection metadata without upgrading historical image evidence.
 * @param value - The inherited image transaction.
 * @returns True if its existing manifest and any collection receipts are valid; false otherwise.
 */
export function isCaptureStoredManifest(value: unknown): value is CaptureStoredManifest {
	return holds(
		() =>
			isCaptureManifest(value) &&
			isRecord(value) &&
			(value.collections === undefined || arrayOf(isCaptureCollection)(value.collections)),
	)
}

/** Checks the wrapper's declared viewport without deriving geometry from an output name.
 * @param value - The published viewport data.
 * @returns True if the named viewport has usable dimensions; false otherwise.
 */
export function isCaptureGeometry(value: unknown): value is JourneyVariant {
	return holds(
		() =>
			isObject(value) &&
			'name' in value &&
			isCaptureSegment(value.name) &&
			'width' in value &&
			isFiniteNumber(value.width) &&
			value.width > 0 &&
			'height' in value &&
			isFiniteNumber(value.height) &&
			value.height > 0,
	)
}

/** Checks a JSON artifact's recorded sampling box.
 * @param value - The recorded viewport box.
 * @returns True if its coordinates and dimensions are finite; false otherwise.
 */
export function isCaptureBox(value: unknown): value is CaptureBox {
	return holds(
		() =>
			isRecord(value) &&
			isFiniteNumber(value.x) &&
			isFiniteNumber(value.y) &&
			isFiniteNumber(value.width) &&
			value.width > 0 &&
			isFiniteNumber(value.height) &&
			value.height > 0,
	)
}
