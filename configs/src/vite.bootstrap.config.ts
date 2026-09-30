import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath } from '../../vite.config.ts'

// Styles-shaped CSS library target. Scaffold cannot select bootstrap as an environment, so this
// wrapper is birth-owned beside the styles pattern: build emits CSS, tests run in Node against the
// built file, and they never compile Sass on startup. Entry is sheet.ts because the face barrel
// may only star-export, and package sideEffects:false would drop a side-effect-only re-export.
export default defineConfig({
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
		include: ['tests/src/bootstrap/**/*.test.ts', 'tests/setupBootstrap.test.ts'],
		environment: 'node',
		browser: { enabled: false },
	},
})
