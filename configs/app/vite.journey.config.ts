import type { JourneyVariant } from '@orkestrel/test'
import { defineConfig } from 'vitest/config'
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
			return {
				...project,
				test: {
					...project.test,
					// Browser projects need their own execution groups to bound simultaneous renderers.
					sequence: { groupOrder: Math.floor(index / 4) + 1 },
				},
			}
		}),
	},
}))
