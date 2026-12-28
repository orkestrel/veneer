import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

export default defineConfig((invocation) => {
	const project = sheetProject('src:highcontrast', {
		plugins: [outputBoundary('dist/src/highcontrast')],
		build: {
			outDir: 'dist/src/highcontrast',
			emptyOutDir: true,
			// Preserve the authored layer-order statement in the published sheet.
			cssMinify: false,
			lib: {
				entry: resolveWorkspacePath('src/highcontrast/sheet.ts'),
				formats: ['es'],
				fileName: 'index',
				cssFileName: 'index',
			},
		},
		test: { include: ['tests/src/highcontrast/**/*.test.ts'] },
	})
	return { ...project, mode: invocation.mode }
})
