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
