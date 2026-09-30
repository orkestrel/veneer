import { defineConfig } from 'vite'
import { outputBoundary } from '../helpers.js'
import { resolveWorkspacePath } from '../../vite.config.ts'

export default defineConfig({
	publicDir: false,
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
})
