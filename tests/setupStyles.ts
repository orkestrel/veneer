// Styles sheet loader for tests. Reads the built CSS once per process so proofs never compile Sass
// and never re-read the file per case.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Resolves the built Veneer styles sheet the published `./styles` export names. */
export const STYLES_SHEET_PATH = resolve(workspaceRoot, 'dist/src/styles/index.css')

/** Names the npm script that produces {@link STYLES_SHEET_PATH}. */
export const STYLES_BUILD_SCRIPT = 'npm run build:src:styles'

let stylesSheet: string | undefined

/**
 * Reads the built Veneer styles stylesheet text from disk on every call.
 *
 * @returns The exact text of {@link STYLES_SHEET_PATH}.
 * @throws An `Error` when the built file is missing, naming {@link STYLES_BUILD_SCRIPT}.
 */
export function readStylesSheet(): string {
	if (!existsSync(STYLES_SHEET_PATH)) {
		throw new Error(
			`The built styles sheet ${STYLES_SHEET_PATH} is missing; run \`${STYLES_BUILD_SCRIPT}\``,
		)
	}
	return readFileSync(STYLES_SHEET_PATH, 'utf8')
}

/**
 * Loads the built Veneer styles stylesheet text once per process.
 *
 * @returns The exact text of {@link STYLES_SHEET_PATH}.
 * @throws An `Error` when the built file is missing, naming {@link STYLES_BUILD_SCRIPT}.
 */
export function loadStylesSheet(): string {
	if (stylesSheet !== undefined) return stylesSheet
	stylesSheet = readStylesSheet()
	return stylesSheet
}
