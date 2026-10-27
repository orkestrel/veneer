/** Describes exact request bytes placed for a wrapper inspection. */
export interface RequestFile {
	readonly name: string
	readonly text: string
}

/** Describes a state refusal at the real runner boundary. */
export interface RunnerStateRefusal {
	readonly title: string
	readonly args: readonly string[]
	readonly environment: Readonly<Record<string, string>>
}
