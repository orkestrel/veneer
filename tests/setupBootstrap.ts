// Bootstrap sheet loader for tests. Reads the built CSS once per process so proofs never compile
// Sass and never re-read the file per case.

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)

/** Names the absolute path of the built Bootstrap stylesheet the published export resolves. */
export const BOOTSTRAP_SHEET_PATH = resolve(workspaceRoot, 'dist/src/bootstrap/index.css')

/** Names the npm script that builds the Bootstrap stylesheet. */
export const BOOTSTRAP_BUILD_SCRIPT = 'npm run build:src:bootstrap'

let bootstrapSheet: string | undefined

/**
 * Reads the installed `bootstrap` package version from its manifest.
 *
 * @returns The version string the package declares.
 * @throws An `Error` when the manifest is missing or carries no version string.
 */
export function readBootstrapVersion(): string {
	const path = require.resolve('bootstrap/package.json')
	const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'))
	if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
		throw new Error('bootstrap/package.json is not a JSON object')
	}
	const version = Object.getOwnPropertyDescriptor(manifest, 'version')?.value
	if (typeof version !== 'string')
		throw new Error('bootstrap/package.json carries no version string')
	return version
}

/**
 * Reads the built Bootstrap stylesheet text from disk on every call.
 *
 * @returns The exact text of {@link BOOTSTRAP_SHEET_PATH}.
 * @throws An `Error` when the built file is missing, naming {@link BOOTSTRAP_BUILD_SCRIPT}.
 */
export function readBootstrapSheet(): string {
	if (!existsSync(BOOTSTRAP_SHEET_PATH)) {
		throw new Error(
			`The built Bootstrap sheet ${BOOTSTRAP_SHEET_PATH} is missing; run \`${BOOTSTRAP_BUILD_SCRIPT}\``,
		)
	}
	return readFileSync(BOOTSTRAP_SHEET_PATH, 'utf8')
}

/**
 * Loads the built Bootstrap stylesheet text once per process.
 *
 * @returns The exact text of {@link BOOTSTRAP_SHEET_PATH}.
 * @throws An `Error` when the built file is missing, naming {@link BOOTSTRAP_BUILD_SCRIPT}.
 */
export function loadBootstrapSheet(): string {
	if (bootstrapSheet !== undefined) return bootstrapSheet
	bootstrapSheet = readBootstrapSheet()
	return bootstrapSheet
}
