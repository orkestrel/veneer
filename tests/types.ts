import type { PortfolioInterface, PortfolioOptions } from '@orkestrel/test/browser'
import type { RunnerTaskResult, TaskMeta } from 'vitest'

/** Carries the registry fields used to derive capture ownership. */
export interface CaptureGroup {
	readonly id: string
	readonly title: string
	readonly area?: boolean
	readonly sections: ReadonlyArray<{
		readonly id: string
		readonly title: string
		readonly group: string
	}>
}

/** Carries one collected declaration, including tasks excluded by runner filters. */
export interface CaptureCase {
	readonly name: string
	readonly mode: string
	readonly tags: readonly string[]
	readonly meta: TaskMeta
	readonly result?: RunnerTaskResult
}

/** Carries a settled destination's intro and window reading. */
export interface GeometryReading {
	readonly name: string
	readonly variant: string
	readonly top: number
	readonly height: number
}

/** Supplies explicit owner, state, variant, and harness registration metadata. */
export interface CaptureCaseInput {
	readonly owner?: string
	readonly states?: readonly string[]
	readonly variant: string
	readonly eligible?: boolean
	readonly timeout?: number
	/** Supplies explicit harness tags; owner-bearing cases derive their tags. */
	readonly tags?: readonly string[]
}

/** Carries the selection fields the parking check reads. */
export interface CaptureSelection {
	readonly selector: string
	readonly case?: string
	readonly state?: string
}

/** Carries a runner request through Vitest's ProvidedContext protocol. */
export interface CaptureRequest extends CaptureSelection, CaptureIdentity {
	readonly version: 1
	readonly command: 'journey' | 'capture'
	readonly variants: readonly string[]
	readonly args: readonly string[]
}

/** Records a successful placement with its portfolio identity and output variant. */
export interface CapturePlacement {
	readonly state: string
	readonly portfolio: PortfolioInterface
	readonly variant: string
}

/** Configures scope composition and optional state projection over installed portfolios. */
export interface CapturePortfolioOptions extends PortfolioOptions {
	readonly groups: readonly CaptureGroup[]
	readonly state?: string
}

/** Identifies one runner invocation's producing stage and configuration. */
export interface CaptureIdentity {
	readonly id: string
	readonly stage: string
	readonly pid: number
	readonly config: string
}

/** Attributes product ownership and behavioral inputs separately. */
export interface CaptureSources {
	readonly own: readonly string[]
	readonly shared: readonly string[]
	readonly tests: readonly string[]
}

/** Supplies registry fragment keys and declared attribution tables without loading app values. */
export interface CaptureSourceOptions {
	readonly fragments: readonly string[]
	readonly pages: readonly string[]
	readonly examples: Readonly<Record<string, readonly string[]>>
	readonly shared: readonly string[]
	readonly tests: readonly string[]
}

/** Records declared patterns, expanded file hashes, and their combined digest. */
export interface CaptureDigest {
	readonly patterns: readonly string[]
	readonly files: Readonly<Record<string, string>>
	readonly digest: string
}

/** Identifies one required output pair and its declaring case. */
export interface CaptureDestination {
	readonly portfolio: string
	readonly state: string
	readonly scope: string
	readonly part: string
	readonly section?: string
	readonly variant: string
	readonly project: string
	readonly file: string
	readonly case: string
	readonly sources: CaptureSources
}

/** Preserves a collected case's full behavioral declaration. */
export interface CaptureDeclaration {
	readonly case: string
	readonly owner: string
	readonly variant: string
	readonly eligible: boolean
	readonly states: readonly string[]
}

/** Records an emitted destination and its producing case duration. */
export interface CaptureEntry extends CaptureDestination {
	readonly duration: number
}

/** Names the journey artifact a closing case wrote and the SHA-256 of its bytes. */
export interface CaptureArtifact {
	readonly file: string
	readonly digest: string
}

/** Records collected declarations, successful observations, and emitted output separately. */
export interface CaptureRun {
	readonly version: number
	readonly identity?: CaptureIdentity
	readonly request?: CaptureRequest
	readonly variant: string
	readonly time: string
	readonly complete: boolean
	readonly reference: boolean
	readonly artifact?: CaptureArtifact
	readonly declarations: readonly CaptureDeclaration[]
	readonly registry: readonly CaptureDestination[]
	readonly passed: readonly string[]
	readonly observed: readonly string[]
	readonly entries: readonly CaptureEntry[]
}

/** Describes the output mapping supplied by one local portfolio in a producing project. */
export interface CapturePortfolioMapping {
	readonly portfolio: string
	readonly states: readonly string[]
	readonly variant: string
	readonly directory: string
	readonly scoped: boolean
}

/** Supplies full declarations and real successful placements for one execution record. */
export interface CaptureRecordOptions {
	readonly cases: readonly CaptureCase[]
	readonly registry: readonly CaptureDestination[]
	readonly observed: readonly CapturePlacement[]
	readonly variant: string
	readonly time: string
	readonly enabled: boolean
	readonly complete: boolean
	readonly reference: boolean
	readonly request?: CaptureRequest
}

/** Binds a complete registry reading to its report and input hashes. */
export interface CaptureReceipt {
	readonly version: number
	readonly variant: string
	readonly time: string
	readonly report: { readonly file: string; readonly digest: string }
	readonly inputs: Readonly<Record<string, string>>
	readonly declarations: readonly CaptureDeclaration[]
	readonly registry: readonly CaptureDestination[]
	readonly complete: boolean
}

/** Collects validated registry receipts and their required output pairs. */
export interface CaptureRegistry {
	readonly version: number
	readonly receipts: readonly CaptureReceipt[]
	readonly entries: readonly CaptureDestination[]
	readonly digest: string
}

/** Binds a state-to-case lookup to its registry, inputs, and passing run. */
export interface CaptureLookup {
	readonly registry: string
	readonly variant: string
	readonly case: string
	readonly owner: string
	readonly states: readonly string[]
	readonly inputs: Readonly<Record<string, string>>
	readonly run: { readonly file: string; readonly digest: string }
}

/** Stamps one emitted frame with execution, source, image, and registry provenance. */
export interface CaptureStamp extends CaptureEntry {
	readonly identity: CaptureIdentity
	readonly time: string
	readonly commit: string
	readonly dirty: readonly string[]
	readonly own: Readonly<Record<string, string>>
	readonly shared: CaptureDigest
	readonly tests: Readonly<Record<string, string>>
	readonly image: { readonly digest: string; readonly size: number; readonly modified: number }
	readonly registry: string
}

/** Holds the registry, frame stamps, and validated case lookups in one document. */
export interface CaptureManifest {
	readonly version: number
	readonly registry: CaptureRegistry
	readonly entries: Readonly<Record<string, CaptureStamp>>
	readonly lookups: readonly CaptureLookup[]
}

/** Names the primary freshness classification of a required or discovered frame. */
export type CaptureStatus =
	| 'current'
	| 'stale-own'
	| 'stale-shared'
	| 'unstamped'
	| 'orphan'
	| 'missing'
	| 'duplicate'

/** Reports a frame's freshness classification and every supporting reason. */
export interface CaptureFreshness {
	readonly file: string
	readonly state: string
	readonly variant: string
	readonly status: CaptureStatus
	readonly reasons: readonly string[]
}

/** Identifies changed behavioral inputs and conservatively affected cases. */
export interface CaptureWarning {
	readonly files: readonly string[]
	readonly cases: readonly string[]
}

/** Holds a real database transaction until the test releases it. */
export interface PreferenceBlock {
	readonly done: Promise<void>
	release(): void
}

/** Records one selector's Chromium specificity in identifier, class, and tag order. */
export interface SelectorReading {
	readonly selector: string
	readonly specificity: readonly [number, number, number]
}

/** Pairs a reboot selector with its curated or scoped copy. */
export interface SelectorCopy {
	readonly original: string
	readonly compound: string | undefined
	readonly copy: string
	readonly context: string
}

/** Describes one explicit guide capture cell independently of its human framing and case text. */
export interface CaptureGuideCell {
	readonly portfolio: string
	readonly owner: string
	readonly directory: string
	readonly state: string
}
