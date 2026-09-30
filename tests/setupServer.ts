import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isArray, isRecord, isString } from '@orkestrel/contract'
import { resolveRoot } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { compile, compileString } from 'sass'

/** Names the workspace directory containing source and built faces. */
export const WORKSPACE_ROOT = fileURLToPath(resolveRoot(import.meta))

/** Names the built Bootstrap stylesheet. */
export const BOOTSTRAP_SHEET_PATH = resolve(WORKSPACE_ROOT, 'dist/src/bootstrap/index.css')

/** Names the command that builds the Bootstrap stylesheet. */
export const BOOTSTRAP_BUILD_SCRIPT = 'npm run build:src:bootstrap'

/** Names the built Vue composables entry. */
export const VUE_SURFACE_PATH = resolve(WORKSPACE_ROOT, 'dist/src/vue/index.js')

/** Names the command that builds the Vue composables entry. */
export const VUE_BUILD_SCRIPT = 'npm run build:src:vue'

/** Names the built browser engine entry. */
export const BROWSER_SURFACE_PATH = resolve(WORKSPACE_ROOT, 'dist/src/browser/index.js')

/** Names the command that builds the browser engine entry. */
export const BROWSER_BUILD_SCRIPT = 'npm run build:src:browser'

const SHEET_CACHE = new Map<string, string>()
const KEYS_CACHE = new Map<string, readonly string[]>()

/** Names the driver a child Node process runs to print a built module's export names. */
export const MODULE_DRIVER_SOURCE = `const entry = await import(process.argv[2])
process.stdout.write(JSON.stringify(Object.keys(entry).sort()))
`

/**
 * Reads a stylesheet from disk on every call.
 *
 * @param path - The file path, resolved against the workspace root.
 * @param script - The command that produces the file.
 * @returns The file's exact text.
 * @throws Thrown when the file is missing, naming the build command, or a read fails.
 * @example
 * ```ts
 * readSheet(BOOTSTRAP_SHEET_PATH, BOOTSTRAP_BUILD_SCRIPT)
 * ```
 */
export function readSheet(path: string, script: string): string {
	const target = resolve(WORKSPACE_ROOT, path)
	if (!existsSync(target)) throw new Error(`The built file ${target} is missing; run \`${script}\``)
	return readFileSync(target, 'utf8')
}

/**
 * Loads a stylesheet and caches its text by absolute path.
 *
 * @param path - The file path, resolved against the workspace root.
 * @param script - The command that produces the file.
 * @returns The text from the first successful load.
 * @throws Thrown when the uncached file cannot be read; a missing file names the build command.
 * @example
 * ```ts
 * loadSheet(BOOTSTRAP_SHEET_PATH, BOOTSTRAP_BUILD_SCRIPT)
 * ```
 */
export function loadSheet(path: string, script: string): string {
	const target = resolve(WORKSPACE_ROOT, path)
	const cached = SHEET_CACHE.get(target)
	if (cached !== undefined) return cached
	const sheet = readSheet(target, script)
	SHEET_CACHE.set(target, sheet)
	return sheet
}

/**
 * Drives a built ES module in a child Node process and caches its sorted export names by
 * absolute path.
 *
 * @param path - The module path, resolved against the workspace root.
 * @param script - The command that produces the module.
 * @returns The export names from the first successful drive, sorted.
 * @throws Thrown when the uncached file is missing, naming the build command, or when the child
 *   process fails or prints no name list.
 * @remarks
 * A real runtime loads the artifact, the way the distribution proof drives an installed entry, so
 * the reading is what a consumer's Node receives rather than what this process's module loader
 * would resolve. The driver lives in a scratch directory for the length of the call.
 * @example
 * ```ts
 * readModuleKeys(VUE_SURFACE_PATH, VUE_BUILD_SCRIPT) // []
 * ```
 */
export function readModuleKeys(path: string, script: string): readonly string[] {
	const target = resolve(WORKSPACE_ROOT, path)
	const cached = KEYS_CACHE.get(target)
	if (cached !== undefined) return cached
	if (!existsSync(target)) throw new Error(`The built file ${target} is missing; run \`${script}\``)
	const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
	try {
		const driver = scratch.write('drive.mjs', MODULE_DRIVER_SOURCE)
		const result = spawnSync(process.execPath, [driver, pathToFileURL(target).href], {
			cwd: WORKSPACE_ROOT,
			encoding: 'utf8',
			windowsHide: true,
		})
		if (result.status !== 0) {
			throw new Error(`The module ${target} failed to load in Node: ${result.stderr.trim()}`)
		}
		const keys: unknown = JSON.parse(result.stdout)
		if (!isArray(keys) || !keys.every(isString)) {
			throw new Error(`The module ${target} printed no export name list`)
		}
		KEYS_CACHE.set(target, keys)
		return keys
	} finally {
		scratch.destroy()
	}
}

/**
 * Reads the installed Bootstrap version from its manifest.
 *
 * @returns The version string the package declares.
 * @throws Thrown when the manifest is missing, invalid, or carries no version string.
 * @example
 * ```ts
 * readBootstrapVersion() // '5.3.8'
 * ```
 */
export function readBootstrapVersion(): string {
	const path = createRequire(import.meta.url).resolve('bootstrap/package.json')
	const manifest: unknown = JSON.parse(readFileSync(path, 'utf8'))
	if (!isRecord(manifest)) throw new Error('bootstrap/package.json is not a JSON object')
	if (!isString(manifest.version))
		throw new Error('bootstrap/package.json carries no version string')
	return manifest.version
}

/**
 * Normalizes CSS through the installed Sass compiler without CSSOM declaration loss.
 * @param css - The CSS source text.
 * @returns Compressed CSS with ordinary comments removed.
 * @remarks Compare one pass on each side, never a pass over a pass; the banner can change on a second pass.
 * @example
 * ```ts
 * roundTrip('.sample { color: red; }') // '.sample{color:red}'
 * ```
 */
export function roundTrip(css: string): string {
	return compileString(css, { syntax: 'css', style: 'compressed' }).css
}

/**
 * Compiles a Sass entry with the installed compiler in expanded style.
 * @param entry - The entry path relative to the workspace or absolute.
 * @returns Expanded CSS emitted by the installed Sass compiler.
 * @example
 * ```ts
 * compileSass('src/bootstrap/index.scss')
 * ```
 */
export function compileSass(entry: string): string {
	return compile(resolve(WORKSPACE_ROOT, entry), { style: 'expanded' }).css
}
