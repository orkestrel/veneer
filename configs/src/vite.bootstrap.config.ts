import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

// The CSS face composes Chromium independently of the source browser build.
export default defineConfig(
	sheetProject({
		publicDir: false,
		plugins: [outputBoundary('dist/src/bootstrap')],
		build: {
			outDir: 'dist/src/bootstrap',
			emptyOutDir: true,
			// Lightning CSS minify rewrites the sole layer-order statement into a first-mention
			// theme block plus a trailing order list that omits theme; keep the authored order.
			cssMinify: false,
			lib: {
				entry: resolveWorkspacePath('src/bootstrap/sheet.ts'),
				formats: ['es'],
				fileName: 'index',
				cssFileName: 'index',
			},
		},
		test: {
			name: { label: 'src:bootstrap', color: 'cyan' },
			include: ['tests/src/bootstrap/**/*.test.ts'],
		},
	}),
)
