import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

export default defineConfig((invocation) => {
	const project = sheetProject('src:onehalf', {
		plugins: [outputBoundary('dist/src/onehalf')],
		build: {
			outDir: 'dist/src/onehalf',
			emptyOutDir: true,
			// Preserve the authored layer-order statement in the published sheet.
			cssMinify: false,
			lib: {
				entry: resolveWorkspacePath('src/onehalf/sheet.ts'),
				formats: ['es'],
				fileName: 'index',
				cssFileName: 'index',
			},
		},
		test: { include: ['tests/src/onehalf/**/*.test.ts'] },
	})
	return { ...project, mode: invocation.mode }
})
