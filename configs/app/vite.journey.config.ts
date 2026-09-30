import type { JourneyVariant } from '@orkestrel/test'
import type { UserConfig } from 'vite'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import { journeyTestInclude } from '../helpers.js'
import { resolveBrowser, resolvePinnedBrowser } from '../browsers.js'
import { appJourney } from '../../vite.config.ts'
import { appVue } from './vite.vue.config.ts'

// Package-owned journey wrapper. Scaffold names this path and claims it content-owned, so
// `repair` restores the browser-only template; package edits here survive until that restore.
// `--mode vue` selects the Vue surface; every other Vite mode — including the default test
// run and the config proof's `test` mode — selects the browser surface. Each mode collects
// only that surface's integration suite and its viewport set.

const browserOptions = resolveBrowser(resolvePinnedBrowser(), process.platform, process.env)
const capture = process.env.CAPTURE === '1'

// Rename and extend these viewports for the application. Apply themes through its interface.
const VARIANTS: readonly JourneyVariant[] = Object.freeze([
	{ name: 'desktop', width: 1280, height: 800 },
	{ name: 'compact', width: 390, height: 844 },
])

export default defineConfig(({ mode }) => {
	if (mode === 'vue') {
		return {
			test: {
				projects: VARIANTS.map((variant) => () => {
					const surface = appVue()
					const project: UserConfig = {
						...surface,
						test: {
							name: { label: `journey:${variant.name}`, color: 'green' },
							include: [journeyTestInclude('vue')],
							exclude: [],
							setupFiles: ['./tests/setup.ts', './tests/setupBrowser.ts'],
							provide: { variant: variant.name, variants: VARIANTS, capture },
							browser: {
								enabled: true,
								provider: playwright(browserOptions),
								instances: [{ browser: 'chromium', headless: true }],
								viewport: { width: variant.width, height: variant.height },
							},
							fileParallelism: false,
						},
					}
					const root = surface.test?.root
					if (typeof root === 'string' && project.test !== undefined) {
						project.test.root = root
					}
					const dir = surface.test?.dir
					if (typeof dir === 'string' && project.test !== undefined) {
						project.test.dir = dir
					}
					return project
				}),
			},
		}
	}
	return {
		test: {
			projects: VARIANTS.map((variant) => () => appJourney(variant, VARIANTS)),
		},
	}
})
