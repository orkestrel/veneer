import type { CaptureReadOptions } from '../../units/types.js'
import type { CaptureRequest } from '../../../tests/types.js'

/** Selects one deliberately invalid external protocol reading or real filesystem mutation. */
export type FixtureFault =
	| 'missing-record'
	| 'invalid-record'
	| 'identity'
	| 'observations'
	| 'projection'
	| 'declarations'
	| 'duration'
	| 'stale-record'
	| 'stale-image'
	| 'failed-child'
	| 'own-during'
	| 'shared-add-during'
	| 'test-during'
	| 'outside'
	| 'path'
	| 'signal'
	| 'complete'
	| 'reference'
	| 'artifact'

/** Selects an authored declaration population: one changed, one partial, or primary Files states. */
export type FixturePopulation = 'changed' | 'partial' | 'files'

/** Selects a defective journey artifact: one without page trees, or one naming another run. */
export type FixtureJournal = 'blind' | 'foreign'

/** Supplies inert declarations and output locations to the real external writer child. */
export interface FixtureWrite {
	readonly picture?: FixturePicture
	readonly population?: FixturePopulation
	readonly journal?: FixtureJournal
	readonly request?: CaptureRequest
	readonly variants: readonly string[]
	readonly report: string
	readonly records: Readonly<Record<string, string>>
	readonly capture: boolean
	readonly fault?: FixtureFault
	readonly duplicate?: boolean
	readonly vue?: boolean
}

/** Selects a scratch stage while retaining the normal transaction and child boundary. */
export interface FixtureStage {
	readonly picture?: FixturePicture
	readonly population?: FixturePopulation
	readonly journal?: FixtureJournal
	readonly command?: 'journey' | 'capture'
	readonly selector?: string
	readonly variants?: readonly string[]
	readonly case?: string
	readonly state?: string
	readonly fault?: FixtureFault
	readonly signal?: AbortSignal
}

/** Supplies test-only encoded pixel dimensions, without declaring a capture mode. */
export interface FixtureGeometry {
	readonly width: number
	readonly height: number
}

/** Keeps the original tiny/default image choice or varies existing fixture states' geometry. */
export type FixturePicture = boolean | Readonly<Record<string, FixtureGeometry>>

/** Selects complete producer receipts for an isolated registry refresh. */
export interface FixtureSeed {
	readonly population?: FixturePopulation
	readonly variants?: readonly string[]
	readonly duplicate?: boolean
	readonly vue?: boolean
}

/** Pairs an exact read refusal with its discriminating engine diagnostic. */
export interface FixtureReadRefusal {
	readonly selection: CaptureReadOptions
	readonly reason: string
}
