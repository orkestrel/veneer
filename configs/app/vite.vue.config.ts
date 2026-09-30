import type { UserConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { environmentBoundary, outputBoundary } from '../helpers.js'
import { appBrowser, mergeOverride, resolveWorkspacePath } from '../../vite.config.ts'

// Package-owned Vue application surface. Scaffold repair restores root vite.config.ts and
// cannot register an app:vue project there, so this wrapper owns the build, the check target,
// and the Node proofs the same way configs/src/vite.vue.config.ts owns the published face.
export function appVue(override?: UserConfig): UserConfig {
	const output = 'dist/app/vue'
	const browser = appBrowser()
	const project: UserConfig = {
		...browser,
		plugins: [outputBoundary(output), environmentBoundary('app/vue'), vue()],
		root: resolveWorkspacePath('app/vue'),
		build: {
			...browser.build,
			outDir: resolveWorkspacePath(output),
			rolldownOptions: {
				...browser.build?.rolldownOptions,
				input: resolveWorkspacePath('app/vue/index.html'),
			},
		},
		test: {
			name: { label: 'app:vue', color: 'magenta' },
			root: resolveWorkspacePath('.'),
			dir: resolveWorkspacePath('.'),
			include: ['tests/app/vue/**/*.test.ts'],
			exclude: ['tests/app/vue/integration.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

export default defineConfig(appVue())
