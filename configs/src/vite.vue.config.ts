import { defineConfig } from 'vitest/config'
import { enforceBuildLog, isVueBuildExternal, outputBoundary } from '../helpers.js'
import { peers, resolveWorkspacePath } from '../../vite.config.ts'

// TypeScript library face that wraps the browser engine. Scaffold cannot select vue as an
// environment in root vite.config.ts, so this wrapper owns the ES library build and Node proofs
// the same way the CSS surface wrappers own their targets. Declarations emit through
// `tsc -p configs/src/tsconfig.vue.json` after the JS build so the published `.d.ts` keeps the
// browser re-export rather than rolling an empty face into `export { }`.
export default defineConfig({
	publicDir: false,
	plugins: [outputBoundary('dist/src/vue')],
	build: {
		emptyOutDir: true,
		sourcemap: true,
		minify: false,
		lib: {
			entry: resolveWorkspacePath('src/vue/index.ts'),
			formats: ['es'],
			fileName: () => 'index.js',
		},
		outDir: 'dist/src/vue',
		rolldownOptions: {
			onLog: enforceBuildLog,
			external: (id) => {
				// Published ./vue is a TypeScript re-export of browser, not a Vue runtime face.
				// Refuse the vue package so an accidental import cannot become a consumer dependency.
				if (id === 'vue' || id.startsWith('vue/')) {
					throw new Error(
						'[orkestrel-build] The published src/vue face must not import the vue package',
					)
				}
				return isVueBuildExternal(id, peers)
			},
		},
	},
	test: {
		name: { label: 'src:vue', color: 'green' },
		include: ['tests/src/vue/**/*.test.ts', 'tests/setupVue.test.ts'],
		setupFiles: ['./tests/setup.ts'],
		environment: 'node',
		browser: { enabled: false },
	},
})
