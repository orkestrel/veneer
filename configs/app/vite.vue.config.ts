import type { UserConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { enforceBuildLog, environmentBoundary, outputBoundary } from '../helpers.js'
import { mergeOverride, resolveWorkspacePath } from '../../vite.config.ts'
import tsconfig from '../../tsconfig.json' with { type: 'json' }

// Package-owned Vue application surface. Scaffold repair restores root vite.config.ts and
// cannot register an app:vue project there, so this wrapper owns the build, the check target,
// and the Node proofs the same way configs/src/vite.vue.config.ts owns the published face.
const alias: Record<string, string> = {}
for (const [key, values] of Object.entries(tsconfig.compilerOptions.paths)) {
	const [path] = values
	if (path === undefined) throw new Error('tsconfig path alias ' + key + ' has no target')
	alias[key] = resolveWorkspacePath(path)
}
// Root tsconfig cannot register @app/vue (scaffold repair owns paths). This wrapper owns the
// package Vue application face, so the alias lives here beside the build and Node proofs.
alias['@app/vue'] = resolveWorkspacePath('app/vue/index.ts')
const resolve = { alias }

export function appVue(override?: UserConfig): UserConfig {
	const output = 'dist/app/vue'
	const project: UserConfig = {
		resolve,
		plugins: [outputBoundary(output), environmentBoundary('app/vue'), vue()],
		root: resolveWorkspacePath('app/vue'),
		publicDir: false,
		build: {
			assetsInlineLimit: 0,
			emptyOutDir: true,
			outDir: resolveWorkspacePath(output),
			rolldownOptions: {
				onLog: enforceBuildLog,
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
