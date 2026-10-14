import type { JourneyVariant } from '@orkestrel/test'
import { chooseFiles } from '@orkestrel/test/server'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'
import { WORKSPACE_ROOT } from '../helpers.ts'
import { appJourney } from '../../vite.config.ts'

// Each variant names the color mode the journeys select through the showcase's Color mode buttons
// and the viewport width it renders at.
const VARIANTS: readonly JourneyVariant[] = Object.freeze([
	{ name: 'light-1280', width: 1280, height: 800 },
	{ name: 'dark-1280', width: 1280, height: 800 },
	{ name: 'light-390', width: 390, height: 844 },
	{ name: 'dark-390', width: 390, height: 844 },
])

export default defineConfig(({ mode }) => ({
	test: {
		projects: VARIANTS.map((variant, index) => () => {
			const project = appJourney(variant, VARIANTS, mode)
			// The root configuration reads CAPTURE and provides it to every journey project.
			const capture = project.test?.provide?.capture === true
			const directory = capture
				? resolve(WORKSPACE_ROOT, 'tmp/captures/states')
				: resolve(WORKSPACE_ROOT, `tmp/captures/no-capture-${variant.name}`)
			if (!capture) {
				rmSync(directory, { recursive: true, force: true })
				mkdirSync(directory, { recursive: true })
			}
			return {
				...project,
				test: {
					...project.test,
					provide: { ...project.test?.provide, directory },
					browser: {
						...project.test?.browser,
						commands: {
							...project.test?.browser?.commands,
							chooseFiles,
							showcaseFiles: () =>
								readdirSync(directory)
									.filter((name) => name.endsWith('.png'))
									.sort(),
						},
					},
					// Browser projects need their own execution groups to bound simultaneous renderers.
					sequence: { groupOrder: Math.floor(index / 4) + 1 },
				},
			}
		}),
	},
}))
