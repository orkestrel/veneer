// Tailwind compatibility sheet loader for tests. Reads the built CSS once per process so proofs
// never compile Sass and never re-read the file per case.

import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Resolves the built Tailwind compatibility sheet the published `./tailwindcss` export names. */
export const TAILWINDCSS_SHEET_PATH = resolve(workspaceRoot, 'dist/src/tailwindcss/index.css')

/** Names the npm script that produces {@link TAILWINDCSS_SHEET_PATH}. */
export const TAILWINDCSS_BUILD_SCRIPT = 'npm run build:src:tailwindcss'

let tailwindcssSheet: string | undefined

/**
 * Reads the built Tailwind compatibility stylesheet text from disk on every call.
 *
 * @returns The exact text of {@link TAILWINDCSS_SHEET_PATH}.
 * @throws An `Error` when the built file is missing, naming {@link TAILWINDCSS_BUILD_SCRIPT}.
 */
export function readTailwindcssSheet(): string {
	if (!existsSync(TAILWINDCSS_SHEET_PATH)) {
		throw new Error(
			`The built Tailwind compatibility sheet ${TAILWINDCSS_SHEET_PATH} is missing; run \`${TAILWINDCSS_BUILD_SCRIPT}\``,
		)
	}
	return readFileSync(TAILWINDCSS_SHEET_PATH, 'utf8')
}

/**
 * Loads the built Tailwind compatibility stylesheet text once per process.
 *
 * @returns The exact text of {@link TAILWINDCSS_SHEET_PATH}.
 * @throws An `Error` when the built file is missing, naming {@link TAILWINDCSS_BUILD_SCRIPT}.
 */
export function loadTailwindcssSheet(): string {
	if (tailwindcssSheet !== undefined) return tailwindcssSheet
	tailwindcssSheet = readTailwindcssSheet()
	return tailwindcssSheet
}
