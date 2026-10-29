import type { CaptureDestination, CaptureRequest } from '@orkestrel/capture'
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

/** Supplies registry fragment keys and declared attribution tables without loading app values. */
export interface CaptureSourceOptions {
	readonly fragments: readonly string[]
	readonly pages: readonly string[]
	readonly examples: Readonly<Record<string, readonly string[]>>
	readonly shared: readonly string[]
	readonly tests: readonly string[]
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
