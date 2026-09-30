// Vue surface loader for tests. Imports the built module once per process so proofs never compile
// the surface and never re-import the file per case.

import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as builtVueSurface from '../dist/src/vue/index.js'

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Names the absolute path of the built Vue surface the published `./vue` export resolves. */
export const VUE_SURFACE_PATH = resolve(workspaceRoot, 'dist/src/vue/index.js')

/** Names the absolute path of the built browser entry the Vue surface re-exports. */
export const BROWSER_SURFACE_PATH = resolve(workspaceRoot, 'dist/src/browser/index.js')

/** Names the npm script that builds the Vue surface. */
export const VUE_BUILD_SCRIPT = 'npm run build:src:vue'

/** Names the npm script that builds the browser entry. */
export const BROWSER_BUILD_SCRIPT = 'npm run build:src:browser'

let vueSurface: object | undefined

/**
 * Reads the built Vue surface module namespace on every call.
 *
 * @returns The module namespace of {@link VUE_SURFACE_PATH}.
 * @throws An `Error` when the built Vue file is missing, naming {@link VUE_BUILD_SCRIPT} and
 *   {@link BROWSER_BUILD_SCRIPT}, or when the browser entry the wrap re-exports is missing,
 *   naming {@link BROWSER_BUILD_SCRIPT}.
 */
export function readVueSurface(): object {
	if (!existsSync(VUE_SURFACE_PATH)) {
		throw new Error(
			`The built Vue surface ${VUE_SURFACE_PATH} is missing; run \`${VUE_BUILD_SCRIPT}\` and \`${BROWSER_BUILD_SCRIPT}\``,
		)
	}
	if (!existsSync(BROWSER_SURFACE_PATH)) {
		throw new Error(
			`The built browser entry ${BROWSER_SURFACE_PATH} is missing; run \`${BROWSER_BUILD_SCRIPT}\``,
		)
	}
	return builtVueSurface
}

/**
 * Loads the built Vue surface module once per process.
 *
 * @returns The module namespace of {@link VUE_SURFACE_PATH}.
 * @throws An `Error` when the built Vue file is missing, naming {@link VUE_BUILD_SCRIPT} and
 *   {@link BROWSER_BUILD_SCRIPT}, or when the browser entry the wrap re-exports is missing,
 *   naming {@link BROWSER_BUILD_SCRIPT}.
 */
export function loadVueSurface(): object {
	if (vueSurface !== undefined) return vueSurface
	vueSurface = readVueSurface()
	return vueSurface
}
