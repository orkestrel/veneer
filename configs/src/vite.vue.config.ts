import { defineConfig } from 'vite'
import {
	declarationRollup,
	resolveExternal,
	rewriteBrowserSpecifier,
	rewriteCoreSpecifier,
} from '../helpers.js'
import { peers, srcVue, resolveWorkspacePath } from '../../vite.config.ts'

const siblings: Readonly<Record<string, string>> = {
	[resolveWorkspacePath('src/core/index.ts').replaceAll('\\', '/')]: '@orkestrel/veneer',
	[resolveWorkspacePath('src/core/index.js').replaceAll('\\', '/')]: '@orkestrel/veneer',
	[resolveWorkspacePath('src/browser/index.ts').replaceAll('\\', '/')]: '@orkestrel/veneer/browser',
	[resolveWorkspacePath('src/browser/index.js').replaceAll('\\', '/')]: '@orkestrel/veneer/browser',
}

export default defineConfig(
	srcVue({
		plugins: [
			declarationRollup({
				project: resolveWorkspacePath('configs/src/tsconfig.vue.json'),
				rewrite: (content) => rewriteBrowserSpecifier(rewriteCoreSpecifier(content)),
			}),
		],
		build: {
			rolldownOptions: {
				external: (id: string) =>
					resolveExternal(id, {
						peers,
						refused: ['vue', '@vue/'],
						siblings: Object.keys(siblings),
					}),
				output: { paths: (id: string) => siblings[id.replaceAll('\\', '/')] ?? id },
			},
		},
	}),
)
