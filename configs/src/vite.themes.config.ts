import { defineConfig } from 'vitest/config'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath, sheetProject } from '../../vite.config.ts'

export default defineConfig((invocation) => {
	const project = sheetProject('src:themes', {
		plugins: [outputBoundary('dist/src/styles/themes')],
		build: {
			outDir: 'dist/src/styles/themes',
			emptyOutDir: true,
			// Preserve the authored layer-order statement in the published sheet.
			cssMinify: false,
			lib: {
				entry: resolveWorkspacePath('src/styles/themes/sheet.ts'),
				formats: ['es'],
				fileName: 'index',
				cssFileName: 'index',
			},
		},
		test: { include: ['tests/src/styles/themes/**/*.test.ts'] },
	})
	return { ...project, mode: invocation.mode }
})
