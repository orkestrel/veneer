import type { TestProjectConfiguration } from 'vitest/config'
import { resolve } from 'node:path'
import { loadConfigFromFile } from 'vite'

// CAPTURE=1 prevents config inspection from clearing the wrapper's no-capture directories.
class Loader {
	readonly #mode = process.argv[2] ?? 'test'

	async execute(): Promise<void> {
		const loaded = await loadConfigFromFile(
			{ command: 'serve', mode: this.#mode },
			resolve('configs/app/vite.journey.config.ts'),
			process.cwd(),
			'silent',
			undefined,
			'runner',
		)
		if (loaded === null || loaded.config.test?.projects === undefined)
			throw new Error('No wrapper projects')
		const projects = await Promise.all(
			loaded.config.test.projects.map((project) => this.#project(project)),
		)
		process.stdout.write(`WRAPPER ${JSON.stringify(projects)}\n`)
	}

	async #project(input: TestProjectConfiguration) {
		const project =
			typeof input === 'function'
				? await input({ command: 'serve', mode: this.#mode })
				: await input
		if (typeof project === 'string') throw new Error('Expected an inline wrapper project')
		const provide = project.test?.provide
		return {
			name: project.test?.name,
			variant: provide !== undefined && 'variant' in provide ? provide.variant : undefined,
			record: provide !== undefined && 'record' in provide ? provide.record : undefined,
			directory: provide !== undefined && 'directory' in provide ? provide.directory : undefined,
			inputs: provide !== undefined && 'inputs' in provide ? provide.inputs : undefined,
			selection: provide !== undefined && 'selection' in provide ? provide.selection : undefined,
			capture: provide !== undefined && 'capture' in provide ? provide.capture : undefined,
		}
	}
}

await new Loader().execute()
