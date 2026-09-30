import type { UserConfig } from 'vite'
import { existsSync, renameSync } from 'node:fs'
import { basename, dirname, resolve as resolvePath } from 'node:path'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { outputBoundary, showcaseBuildOutput, showcaseHtmlPresent } from '../helpers.js'
import { appBrowser, resolveWorkspacePath } from '../../vite.config.ts'
import { appVue } from './vite.vue.config.ts'

// Package-owned showcase wrapper. Scaffold names this path and claims it content-owned, so
// `repair` restores the browser-only template; package edits here survive until that restore.
// `--mode vue` selects the Vue surface (`showcase/vue.html`); every other Vite mode — including
// the default production build and the config proof's `test` mode — selects the browser surface
// (`showcase/browser.html`). Both modes share the `showcase/` directory with `emptyOutDir` off so
// one build leaves the other mode's HTML in place. Vite emits `index.html` from the app entry;
// `orkestrel-showcase-name` renames it after write because Rolldown ignores generateBundle
// reassignment. A missing HTML entry still accepts that mode and invents no page.

export default defineConfig(({ mode }) => {
	const output = showcaseBuildOutput(mode)
	const directory = dirname(output).replaceAll('\\', '/')
	const htmlFile = basename(output)
	if (!showcaseHtmlPresent(mode)) {
		return {
			publicDir: false,
			plugins: [outputBoundary(directory)],
			build: {
				emptyOutDir: false,
				outDir: resolveWorkspacePath(directory),
			},
		}
	}
	const override: UserConfig = {
		plugins: [
			outputBoundary(directory),
			viteSingleFile({
				removeViteModuleLoader: true,
				useRecommendedBuildConfig: true,
			}),
			{
				name: 'orkestrel-showcase-html',
				transformIndexHtml: {
					order: 'post',
					handler(html) {
						const stamp = new Date().toISOString()
						return html.replace(
							'</head>',
							'\t\t<meta name="build-id" content="' + stamp + '" />\n\t</head>',
						)
					},
				},
			},
			{
				name: 'orkestrel-showcase-name',
				enforce: 'post',
				writeBundle(options) {
					const dir = options.dir
					if (dir === undefined) return
					const written = resolvePath(dir, 'index.html')
					const target = resolvePath(dir, htmlFile)
					if (!existsSync(written) || written === target) return
					renameSync(written, target)
				},
			},
		],
		build: {
			assetsInlineLimit: 4096,
			cssMinify: 'lightningcss',
			emptyOutDir: false,
			minify: 'oxc',
			modulePreload: false,
			outDir: resolveWorkspacePath(directory),
			reportCompressedSize: false,
			sourcemap: false,
			target: 'esnext',
		},
	}
	return mode === 'vue' ? appVue(override) : appBrowser(override)
})
