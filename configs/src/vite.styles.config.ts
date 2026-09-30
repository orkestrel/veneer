import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath } from '../../vite.config.ts'

// Styles-shaped CSS library target for Veneer's own styles entry. Scaffold cannot select styles as
// an environment in root vite.config.ts; this wrapper owns build and Node proofs of the built CSS.
export default defineConfig({
	publicDir: false,
	plugins: [outputBoundary('dist/src/styles')],
	build: {
		outDir: 'dist/src/styles',
		emptyOutDir: true,
		// Lightning CSS minify rewrites the sole layer-order statement into a first-mention
		// theme block plus a trailing order list that omits theme; keep the authored order.
		cssMinify: false,
		lib: {
			entry: resolveWorkspacePath('src/styles/index.ts'),
			formats: ['es'],
			fileName: 'index',
			cssFileName: 'index',
		},
	},
	test: {
		name: { label: 'src:styles', color: 'magenta' },
		include: ['tests/src/styles/**/*.test.ts', 'tests/setupStyles.test.ts'],
		environment: 'node',
		browser: { enabled: false },
	},
})
