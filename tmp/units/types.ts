import type {
	CaptureDeclaration,
	CaptureDestination,
	CaptureDigest,
	CaptureFreshness,
	CaptureLookup,
	CaptureManifest,
	CaptureRegistry,
	CaptureReceipt,
	CaptureRequest,
	CaptureRun,
	CaptureSelection,
	CaptureStamp,
	CaptureWarning,
} from '@orkestrel/capture'
import type { JourneyVariant } from '@orkestrel/test'
import type { CapturePortfolioMapping } from '../../tests/types.js'

/** Supplies a host-authorized physical root without repeating its state or variant registry. */
export type CapturePortfolioRoot = Pick<
	CapturePortfolioMapping,
	'portfolio' | 'directory' | 'scoped'
>

/** Configures the Node engine's workspace and separate evidence documents.
 * @remarks
 * `root` is the absolute workspace path. Every other path is repository-relative and
 * slash-separated. `directory` is the primary portfolio root and owns its run records.
 * `manifest` holds image stamps; `registry` holds the accepted complete-run registry;
 * `lookups` holds a CaptureLookupJournal bound to its predecessor manifest digest. A journey
 * replaces that journal after retaining unaffected receipts but cannot write the manifest.
 * `portfolios` authorizes physical image roots and scoped filename layouts supplied
 * by the host, including auxiliary portfolios.
 * Each independent registry uses its own instance and documents. No portfolio, owner,
 * source pattern, or application path is inferred from a product name by the engine.
 * `hash` digests the bytes of every file reading. Default: `computeCaptureHash`.
 */
export interface CaptureIntegrityOptions {
	/** Native patterns for the complete bounded host input population, including lookup membership. */
	readonly inputs: readonly string[]
	readonly root: string
	readonly directory: string
	readonly manifest: string
	readonly registry: string
	readonly lookups: string
	readonly portfolios: readonly CapturePortfolioRoot[]
	readonly hash?: CaptureHashHandler
}

/** Digests the exact bytes of one file reading.
 * @param bytes - The file's bytes as read from disk.
 * @returns The lowercase hexadecimal digest recorded for those bytes.
 */
export type CaptureHashHandler = (bytes: Uint8Array) => string

/** Supplies one selected project's expected closing record and bounded input population.
 * @remarks
 * `name` is the actual Vitest project name; `variant` is its producing variant, which
 * can differ from a destination's output variant. `record` is the repository-relative
 * path bound to the active request, never a raw direct-run substitute. `inputs` comes
 * from that project's wrapper provide and bounds attribution even on a first capture.
 * Every requested variant requires a project and a closing record, including projects
 * whose selected owner population is inapplicable.
 */
export interface CaptureStageProject {
	readonly name: string
	readonly variant: string
	readonly record: string
	readonly inputs: readonly string[]
}

/** Carries the native child close outcome without treating a signal as a successful exit.
 * @remarks The null values mirror Node's child_process close event.
 */
export interface CaptureExecutionResult {
	readonly code: number | null
	readonly signal: NodeJS.Signals | null
}

/** Executes the existing runner's child after the engine captures its input snapshot.
 * @returns The real child close outcome after its output streams close.
 * @remarks
 * The runner retains argv, environment, request-file, log, process, and interruption
 * ownership. This callback starts no alternate runner and is invoked at most once.
 * Throwing, interruption, a signal, or a nonzero exit prevents any evidence commit.
 */
export type CaptureExecutionHandler = () => Promise<CaptureExecutionResult>

/** Binds a stage transaction to its exact request, projects, reporter, and process boundary.
 * @remarks
 * `report` is the invocation-specific repository-relative Vitest JSON reporter path.
 * Before `execute`, the engine validates paths and snapshots each project's expanded
 * input membership and bytes, existing image identities, records, and reporter.
 * After successful execution, it validates every selected record and reporter result,
 * including empty records, before committing any member. Attributed paths outside
 * that project's initial population refuse; changed attributed bytes or membership
 * also refuse. Full declarations and observations remain separate from output projection.
 * `signal` propagates runner interruption and is checked before execution and commit.
 * A capture commits one manifest replacement. A journey requires empty image entries
 * and publishes passing lookups and full-collection receipts in its separate journal,
 * leaving manifest bytes unchanged.
 */
export interface CaptureStageOptions {
	readonly request: CaptureRequest
	readonly projects: readonly CaptureStageProject[]
	readonly report: string
	readonly execute: CaptureExecutionHandler
	readonly signal?: AbortSignal
}

/** Records one physical file's bytes and native modification readings at a stage boundary.
 * @remarks
 * `file` is repository-relative. `image` reuses the persisted digest, byte size, and
 * mtime contract for PNGs and evidence files. `changed` is the native ctime in milliseconds.
 * Missing files have no row; duplicate or case-colliding paths refuse before indexing.
 * These readings accompany execution identity and record validation; they do not
 * independently authorize a frame stamp.
 */
export interface CaptureFileSnapshot {
	readonly file: string
	readonly image: CaptureStamp['image']
	readonly changed: number
}

/** Preserves one project's declared patterns and sorted expansion before execution. */
export interface CaptureProjectSnapshot {
	readonly project: string
	readonly inputs: CaptureDigest
}

/** Holds a stage boundary's input populations and existing output identities.
 * @remarks
 * `time` is epoch milliseconds for comparing physical file timestamps. Monotonic
 * operation durations use performance.now separately. Snapshots are engine-owned
 * readings, never a caller-supplied substitute for taking the pre-execution snapshot.
 */
export interface CaptureSnapshot {
	readonly time: number
	readonly projects: readonly CaptureProjectSnapshot[]
	readonly files: readonly CaptureFileSnapshot[]
}

/** Reports validated project evidence, retaining empty successful selections explicitly. */
export interface CaptureProjectResult {
	readonly project: string
	readonly variant: string
	readonly record: { readonly file: string; readonly digest: string }
	readonly declarations: readonly CaptureDeclaration[]
	readonly passed: readonly string[]
}

/** Reports the successful stage's committed stamps and validated lookup evidence.
 * @remarks
 * `entries` contains only this stage's image stamps and is empty for a journey.
 * `lookups` contains this stage's passing case evidence. A partial stage never replaces
 * the last-complete registry; refreshed lookups require full collected-declaration
 * equality with that registry. `duration` is performance.now milliseconds spent
 * validating and committing after child completion, excluding child execution.
 * Failed or interrupted stages reject instead of returning a partial success result.
 */
export interface CaptureStageResult {
	readonly request: CaptureRequest
	readonly projects: readonly CaptureProjectResult[]
	readonly entries: readonly CaptureStamp[]
	readonly lookups: readonly CaptureLookup[]
	readonly duration: number
}

/** Selects required output pairs and attributable extras for a freshness reading.
 * @remarks
 * `variants` names output variants, including auxiliary outputs when explicitly selected.
 * `check` expands an omitted variant list through the validated registry's selected destinations.
 * `portfolio`, when supplied, restricts the instance's authorized portfolio population.
 * Empty or unknown selectors, variants, portfolios, cases, and states refuse.
 * A scoped reading includes only selected required pairs and attributable extras;
 * a whole-primary-portfolio reading also reports legacy flat PNGs as orphans.
 */
export interface CaptureCheckOptions extends CaptureSelection {
	readonly variants: readonly string[]
	readonly portfolio?: string
}

/** Reports the exact judged population, every mismatch reason, and conservative test warnings.
 * @remarks
 * `required` supplies canonical selected paths to preflight and contact-sheet consumers.
 * `entries` includes physical extras and uses duplicate, orphan, missing, unstamped,
 * stale-shared, stale-own, current precedence. Changed test inputs produce warnings
 * and invalidate dependent lookups without changing a frame's pixel classification.
 * `duration` is the measured performance.now wall in milliseconds for this selection.
 * The CLI derives exit 1 from any noncurrent entry, exit 0 otherwise, and exit 64 from
 * invalid usage or schema. Missing required registry evidence never produces success.
 */
export interface CaptureCheckResult {
	readonly required: readonly CaptureDestination[]
	readonly entries: readonly CaptureFreshness[]
	readonly warnings: readonly CaptureWarning[]
	readonly duration: number
}

/** Requests a state-to-case resolution before the runner starts any selected project.
 * @remarks
 * `variants` names producing journey variants, retaining the caller's exact selection.
 * Registry mappings determine output variants; suffix substitution is forbidden.
 * An explicit `case` must equal the resolved full declaring name. Missing or stale
 * evidence refuses with the explicit capture-free owner or exact-case refresh command.
 * Resolving a state starts no process, repairs no evidence, and widens no selection.
 */
export interface CaptureLookupOptions extends CaptureSelection {
	readonly state: string
	readonly variants: readonly string[]
	readonly portfolio?: string
}

/** Resolves one declaring case and its actual output pairs with their passing evidence.
 * @remarks
 * `case` must agree across applicable requested producing variants; ambiguity refuses.
 * `entries` retains each output variant and producing project without replacing the
 * requested variant list. Inapplicable projects remain in the runner's selected stage.
 * Every entry must agree with the selector, registry, lookup, and any relevant manifest
 * stamp. An empty applicable population refuses.
 */
export interface CaptureLookupResult {
	readonly case: string
	readonly entries: readonly CaptureDestination[]
	readonly lookups: readonly CaptureLookup[]
}

/** Defines the shared stage transaction, freshness reading, and state resolution engine. */
export interface CaptureIntegrityInterface {
	/** Reads current full-collection evidence and selects exact declaration destinations.
	 * @param options - The explicit selection; omitted variants derive from authenticated mappings.
	 * @returns The accepted registry identity and exactly selected destinations.
	 * @throws Thrown with explicit preparation when declarations lack current authenticated evidence.
	 */
	read(options: CaptureReadOptions): Promise<CaptureReadResult>

	/** Validates an executed stage before atomically publishing its authorized evidence.
	 * @param options - The exact stage and the runner-owned child execution callback.
	 * @returns The committed stage evidence after every selected sibling validates.
	 * @throws Thrown when execution, identity, records, reporter results, paths, inputs,
	 * registry evidence, projection, or atomic publication fails. Precommit failures
	 * preserve prior manifest bytes. Journey requests publish no image stamps.
	 */
	stamp(options: CaptureStageOptions): Promise<CaptureStageResult>

	/** Checks the explicitly selected output population without changing evidence or images.
	 * @param selection - The selected owners, optional output variants, optional state, portfolio,
	 * and the wrapper's declared producing variants.
	 * Default variants: every output variant of the selected registry destinations.
	 * @returns Freshness classifications and warnings for the selected population.
	 * @throws Thrown when required evidence, schema, containment, or selection is invalid, or when
	 * variants are omitted and a declared producing variant has no registry evidence.
	 */
	check(selection: CaptureStaleOptions): Promise<CaptureCheckResult>

	/** Resolves an explicitly requested state through fresh registry and passing case evidence.
	 * @param options - The original selector, producing variants, state, and optional exact case.
	 * @returns The agreed declaring case, output mappings, and validated lookup receipts.
	 * @throws Thrown when evidence is missing, stale, ambiguous, or disagrees with the selection.
	 */
	lookup(options: CaptureLookupOptions): Promise<CaptureLookupResult>
}

/** Carries the owner-bearing projection of a Vitest JSON assertion. */
export interface CaptureAssertion extends CaptureDeclaration {
	readonly status: string
	readonly duration?: number
}

/** Holds validated reporter assertions without copying Vitest's unrelated wire members. */
export interface CaptureReport {
	readonly start: number
	readonly end: number
	readonly assertions: readonly CaptureAssertion[]
}

/** Binds a decoded run to the physical file whose digest authenticated it. */
export interface CaptureRunEvidence {
	readonly file: CaptureFileSnapshot
	readonly run: CaptureRun
}

/** Carries one physical-directory ancestry while enumerating logical portfolio paths. */
export interface CaptureDirectoryReading {
	readonly directory: string
	readonly ancestors: readonly string[]
}

/** Carries accepted registry anchors and separately persisted passing run evidence. */
export interface CaptureEvidence {
	readonly registry: CaptureRegistry
	readonly collections: readonly CaptureCollectionReceipt[]
	readonly manifest?: CaptureStoredManifest
	readonly lookups: readonly CaptureLookup[]
	readonly runs: readonly CaptureRunEvidence[]
}

/** Binds capture-free lookup publication to the exact manifest it supplements.
 * @remarks A successful capture merges the journal and changes the manifest digest, retiring
 * this journal logically without a second filesystem mutation in the capture transaction.
 */
export interface CaptureLookupJournal {
	readonly collections?: readonly CaptureCollectionReceipt[]
	readonly version: 1
	readonly manifest?: string
	readonly lookups: readonly CaptureLookup[]
}

/** Carries parsed arguments while leaving omitted selectors available to the usage diagnostic. */
export interface RunnerOptions {
	readonly selector?: string
	readonly config: string
	readonly variants: readonly string[]
	readonly case?: string
	readonly state?: string
	readonly portfolio?: string
}

/** Preserves the wrapper's host declarations for the maintained runner. */
export interface RunnerProject {
	readonly name: string
	readonly tags: readonly string[]
	readonly variants: readonly string[]
	readonly directory: string
	readonly record: string
	readonly inputs: readonly string[]
}

/** Supplies a verifier's actual process outcome and exact reporter bytes for registry import. */
export interface CaptureReceiptInput {
	readonly receipt: CaptureReceipt
	readonly report: string
	readonly outcome: CaptureExecutionResult
	readonly capped: boolean
}

/** Selects a declaration population without requiring current images or passing state lookups.
 * @remarks Omitted variants derive from authenticated output mappings. An explicit empty list refuses.
 * Every supplied selector, state, case, portfolio and output variant remains a bound.
 */
export interface CaptureReadOptions extends CaptureSelection {
	readonly variants?: readonly string[]
	readonly portfolio?: string
}

/** Selects a freshness population and names the producing variants the host wrapper declares.
 * @remarks `declared` applies only when `variants` is omitted: each declared producing variant
 * needs full-collection evidence in the registry, so a missing refresh refuses instead of reading
 * as nothing to check. Auxiliary output variants stay judged through their destinations alone.
 */
export interface CaptureStaleOptions extends CaptureReadOptions {
	readonly declared?: readonly string[]
}

/** Returns the exact current declaration destinations and their complete-anchor identity. */
export interface CaptureReadResult {
	readonly registry: string
	readonly entries: readonly CaptureDestination[]
}

/** Binds a successful full collection to the unchanged complete anchor and exact evidence bytes.
 * @remarks This is declaration evidence, not a complete-run receipt or a per-state passing claim.
 * Inputs preserve the full host pattern declaration and expansion. Even a project with no passing
 * selected case can provide a validated full collection. Report and run bytes are pinned separately.
 */
export interface CaptureCollectionReceipt {
	readonly project: string
	readonly registry: string
	readonly variant: string
	readonly inputs: CaptureDigest
	readonly run: { readonly file: string; readonly digest: string }
	readonly report: { readonly file: string; readonly digest: string }
}

/** Extends the Node-owned image transaction with independently authenticated collection evidence.
 * @remarks Absence means no collection attestation; historical lookups supply none implicitly.
 */
export interface CaptureStoredManifest extends CaptureManifest {
	readonly collections?: readonly CaptureCollectionReceipt[]
}

/** Carries the authenticated external record beside its collection receipt. */
export interface CaptureCollectionEvidence extends CaptureRunEvidence {
	readonly receipt: CaptureCollectionReceipt
}

/** Configures a read-only capture consumer using the existing wrapper's host declarations. */
export interface CaptureReaderOptions {
	readonly root: string
	readonly config: string
	readonly selection: CaptureReadOptions
	readonly journeys: string
}

/** Preserves wrapper viewport geometry without inferring it from an output filename. */
export interface CaptureViewport extends JourneyVariant {
	readonly project: string
}

/** Returns a reader's authenticated selection and the same engine for pixel classification.
 * @remarks `directory` is the host's primary run directory, which holds the stamped run records.
 */
export interface CaptureReaderSelection {
	readonly integrity: CaptureIntegrityInterface
	readonly population: CaptureReadResult
	readonly variants: readonly CaptureViewport[]
	readonly directory: string
}

/** Names the run record a judged frame's stamp points at and the case that stamped it. */
export interface CaptureJudgedRecord {
	readonly record: string
	readonly case: string
}

/** Pairs a judged frame with its verified artifact, when one was read, and its coverage issues. */
export interface CaptureJudgedFrame {
	readonly entry: CaptureDestination
	readonly artifact: CaptureArtifactReading | undefined
	readonly issues: readonly string[]
}

/** Carries a judged run record and the verified text of the journey artifact it names. */
export interface CaptureArtifactReading {
	readonly record: string
	readonly run: CaptureRun
	readonly file: string
	readonly text: string
}

/** Carries a decoded RGB image for the existing preflight and contact-sheet image checks. */
export interface CapturePicture {
	readonly width: number
	readonly height: number
	readonly pixels: Uint8Array
}

/** Records one selected image's real bytes, geometry and canonical destination. */
export interface CaptureImageReading {
	readonly entry: CaptureDestination
	readonly picture: CapturePicture
	readonly digest: string
	readonly size: number
}

/** Reports selected image checks without upgrading their engine freshness classifications. */
export interface CapturePreflightResult {
	/** Reports dimension mixtures without inferring intended or actual capture mode. */
	readonly framing: readonly string[]
	readonly variants: readonly CaptureViewport[]
	/** Names the host's primary run directory, which holds the stamped run records. */
	readonly directory: string
	readonly selection: CaptureReadResult
	readonly freshness: CaptureCheckResult
	readonly images: readonly CaptureImageReading[]
	readonly issues: readonly string[]
}

/** Carries a contact-sheet output request separately from the population selection. */
export interface CaptureSheetOptions {
	readonly reader: CaptureReaderOptions
	readonly output: string
}

/** Carries parsed reader arguments and an optional contact-sheet output directory. */
export interface CaptureReaderCommand {
	readonly reader: CaptureReaderOptions
	readonly output?: string
}

/** Describes a logged viewport box used by the existing resting-fill image check. */
export interface CaptureBox {
	readonly x: number
	readonly y: number
	readonly width: number
	readonly height: number
}
