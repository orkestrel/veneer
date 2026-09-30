import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

// The CSS face composes Chromium independently of the source browser build.
export default defineConfig(
	sheetProject({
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
			include: ['tests/src/styles/**/*.test.ts'],
		},
	}),
)
