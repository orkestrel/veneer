import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

export default defineConfig((invocation) => {
	const project = sheetProject('src:bootstrap', {
		plugins: [outputBoundary('dist/src/bootstrap')],
		build: {
			outDir: 'dist/src/bootstrap',
			emptyOutDir: true,
			// Preserve the authored layer-order statement in the published sheet.
			cssMinify: false,
			lib: {
				entry: resolveWorkspacePath('src/bootstrap/sheet.ts'),
				formats: ['es'],
				fileName: 'index',
				cssFileName: 'index',
			},
		},
		test: { include: ['tests/src/bootstrap/**/*.test.ts'] },
	})
	return { ...project, mode: invocation.mode }
})
