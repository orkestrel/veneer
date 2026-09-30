import { defineConfig } from 'vitest/config'
import {
	declarationRollup,
	enforceBuildLog,
	environmentBoundary,
	isVueBuildExternal,
	outputBoundary,
	rewriteBrowserSpecifier,
	rewriteCoreSpecifier,
} from '../helpers.js'
import { peers, resolveWorkspacePath } from '../../vite.config.ts'

// The face star-exports its composables; each composable imports the browser functions it wraps.
// The consumer supplies Vue when the roadmap opens the composables chunk. The declaration roll-up
// keeps sibling imports resolvable through published exports without emitting over those siblings.
export default defineConfig({
	publicDir: false,
	plugins: [
		outputBoundary('dist/src/vue'),
		environmentBoundary('src/vue'),
		declarationRollup({
			project: resolveWorkspacePath('configs/src/tsconfig.vue.json'),
			rewrite: (content) => rewriteBrowserSpecifier(rewriteCoreSpecifier(content)),
		}),
	],
	build: {
		emptyOutDir: true,
		sourcemap: true,
		minify: false,
		lib: {
			entry: resolveWorkspacePath('src/vue/index.ts'),
			formats: ['es'],
			fileName: () => 'index.js',
		},
		outDir: 'dist/src/vue',
		rolldownOptions: {
			onLog: enforceBuildLog,
			// Composables use the browser engine; Vue runtime imports wait for the roadmap chunk.
			external: (id) => isVueBuildExternal(id, peers),
		},
	},
	test: {
		name: { label: 'src:vue', color: 'green' },
		include: ['tests/src/vue/**/*.test.ts'],
		setupFiles: ['./tests/setup.ts'],
		environment: 'node',
		browser: { enabled: false },
		// The proofs drive built artifacts through child processes and share a thread's module
		// cache, the pool the CSS-face wrappers measured on 2026-09-30.
		pool: 'threads',
		isolate: false,
	},
})
