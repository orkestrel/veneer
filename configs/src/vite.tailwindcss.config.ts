import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

export default defineConfig((invocation) => {
	const project = sheetProject('src:tailwindcss', {
		plugins: [outputBoundary('dist/src/tailwindcss')],
		build: {
			outDir: 'dist/src/tailwindcss',
			emptyOutDir: true,
			// Preserve the authored layer-order statement in the published sheet.
			cssMinify: false,
			lib: {
				entry: resolveWorkspacePath('src/tailwindcss/sheet.ts'),
				formats: ['es'],
				fileName: 'index',
				cssFileName: 'index',
			},
		},
		test: { include: ['tests/src/tailwindcss/**/*.test.ts'] },
	})
	return { ...project, mode: invocation.mode }
})
