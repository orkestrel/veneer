import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath } from '../../vite.config.ts'

// Styles-shaped CSS library target for the Tailwind compatibility sheet. Scaffold cannot select
// tailwindcss as an environment; this wrapper owns build and Node proofs of the built CSS. Entry is
// sheet.ts because the face barrel may only star-export, and package sideEffects:false would drop a
// side-effect-only re-export.
export default defineConfig({
	publicDir: false,
	plugins: [outputBoundary('dist/src/tailwindcss')],
	build: {
		outDir: 'dist/src/tailwindcss',
		emptyOutDir: true,
		// Lightning CSS minify rewrites the sole layer-order statement into a first-mention
		// theme block plus a trailing order list that omits theme; keep the authored order.
		cssMinify: false,
		lib: {
			entry: resolveWorkspacePath('src/tailwindcss/sheet.ts'),
			formats: ['es'],
			fileName: 'index',
			cssFileName: 'index',
		},
	},
	test: {
		name: { label: 'src:tailwindcss', color: 'blue' },
		include: ['tests/src/tailwindcss/**/*.test.ts', 'tests/setupTailwindcss.test.ts'],
		environment: 'node',
		browser: { enabled: false },
	},
})
