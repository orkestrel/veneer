import type {
	CaseTitle,
	EngineRecord,
	InventoryNode,
	InventoryRecord,
	TailwindNode,
	TailwindRecord,
	TailwindSystem,
} from './setup.js'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isArray, isRecord, isString } from '@orkestrel/contract'
import { requireValue, resolveRoot } from '@orkestrel/test'
import { createScratch, readInventory } from '@orkestrel/test/server'
import { compile, compileString } from 'sass'
import { __unstable__loadDesignSystem, compile as compileTailwindCSS } from 'tailwindcss'
import { CLASS_NAMES } from '../src/core/constants.js'
import {
	readCaseRegistrations,
	readTokenChannels,
	collectLeaves,
	isEngineRecord,
	isInventoryRecord,
	isTailwindRecord,
} from './setup.js'

/** Names the workspace directory containing source and built faces. */
export const WORKSPACE_ROOT = fileURLToPath(resolveRoot(import.meta))

/** Reads Bootstrap's rounded channel lookup rather than substituting the unrounded WCAG formula. */
export const BOOTSTRAP_LUMINANCE: readonly number[] = Object.freeze(
	requireValue(
		/\$_luminance-list:\s*([^;]+);/u.exec(
			readFileSync(resolve(WORKSPACE_ROOT, 'node_modules/bootstrap/scss/_functions.scss'), 'utf8'),
		)?.[1],
	)
		.trim()
		.split(/\s+/u)
		.map(Number),
)

/** Configures Bootstrap's candidate text colors and minimum contrast ratio. */
export interface ContrastOptions {
	readonly light?: string
	readonly dark?: string
	readonly minimum?: number
}

/** Reads the installed Bootstrap variables as the text-color defaults. */
export const BOOTSTRAP_CONTRAST = Object.freeze(
	readContrastDefaults(
		readFileSync(resolve(WORKSPACE_ROOT, 'node_modules/bootstrap/scss/_variables.scss'), 'utf8'),
	),
)

/**
 * Reads Bootstrap's contrast defaults, resolving their Sass variable references.
 * @param source - The installed Bootstrap variables source.
 * @returns The light and dark candidates and minimum ratio.
 * @throws Thrown when a required variable is missing or cyclic.
 * @example
 * readContrastDefaults(readFileSync('node_modules/bootstrap/scss/_variables.scss', 'utf8'))
 */
export function readContrastDefaults(source: string): Required<ContrastOptions> {
	const variables = new Map(
		[...source.matchAll(/^\$([\w-]+):\s*([^;]+?)\s*!default;/gmu)].map((match) => [
			requireValue(match[1]),
			requireValue(match[2]),
		]),
	)
	const values = ['color-contrast-light', 'color-contrast-dark', 'min-contrast-ratio'].map(
		(name) => {
			let value = '$' + name
			const visited = new Set<string>()
			while (value.startsWith('$')) {
				if (visited.has(value)) throw new Error('Cyclic contrast variable: ' + value)
				visited.add(value)
				value = requireValue(variables.get(value.slice(1)), 'Missing contrast variable: ' + value)
			}
			return value
		},
	)
	return {
		light: requireValue(values[0]),
		dark: requireValue(values[1]),
		minimum: Number(requireValue(values[2])),
	}
}

/**
 * Reproduces Bootstrap's decimal division with its default precision.
 * @param dividend - Nonnegative numerator.
 * @param divisor - Positive denominator.
 * @returns The quotient rounded by Bootstrap's repeated-subtraction arithmetic.
 * @throws Thrown when an operand is nonfinite, the numerator is negative, or the denominator is not positive.
 * @example
 * divideContrast(1, 2) // 0.5
 */
export function divideContrast(dividend: number, divisor: number): number {
	if (!Number.isFinite(dividend) || !Number.isFinite(divisor) || dividend < 0 || divisor <= 0)
		throw new Error('Invalid contrast division: ' + dividend + ' / ' + divisor)
	let remainder = dividend
	let result = 0
	let factor = 10
	let precision = 10
	while (remainder > 0 && precision >= 0) {
		let quotient = 0
		while (remainder >= divisor) {
			remainder -= divisor
			quotient += 1
		}
		result = result * 10 + quotient
		factor *= 0.1
		remainder *= 10
		precision -= 1
		if (precision < 0 && remainder >= divisor * 5) result += 1
	}
	return result * factor
}

/**
 * Computes Bootstrap's relative brightness for an opaque hex color.
 * @param color - A three-digit or six-digit hex color.
 * @returns The weighted luminance using Bootstrap's channel table and division.
 * @throws Thrown when the hex color is malformed, naming the supplied value.
 * @example
 * luminance('#000') // 0
 */
export function luminance(color: string): number {
	if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(color))
		throw new Error('Invalid contrast hex: ' + color)
	const channels = readTokenChannels(color).map((channel) =>
		divideContrast(channel, 255) < 0.04045
			? divideContrast(divideContrast(channel, 255), 12.92)
			: requireValue(BOOTSTRAP_LUMINANCE[channel]),
	)
	return (
		requireValue(channels[0]) * 0.2126 +
		requireValue(channels[1]) * 0.7152 +
		requireValue(channels[2]) * 0.0722
	)
}

/**
 * Computes Bootstrap's contrast ratio between opaque hex colors.
 * @param background - A three-digit or six-digit background hex color.
 * @param foreground - A three-digit or six-digit foreground hex color. Default: #fff.
 * @returns The ratio produced by Bootstrap's luminance and division arithmetic.
 * @throws Thrown when either hex color is malformed.
 * @example
 * contrastRatio('#000', '#fff') // 21
 */
export function contrastRatio(background: string, foreground = '#fff'): number {
	const first = luminance(background)
	const second = luminance(foreground)
	return divideContrast(Math.max(first, second) + 0.05, Math.min(first, second) + 0.05)
}

/**
 * Chooses Bootstrap's first passing text color or its highest-contrast fallback.
 * @param background - A three-digit or six-digit background hex color.
 * @param options - Candidate colors and required ratio.
 * @remarks Default: the installed Bootstrap contrast variables. White and black follow the supplied candidates, matching Bootstrap's fallback order.
 * @returns The first passing candidate, or the first candidate with the greatest ratio.
 * @throws Thrown when a hex color is malformed.
 * @example
 * contrastColor('#0d6efd') // '#fff'
 */
export function contrastColor(background: string, options?: ContrastOptions): string {
	let maximum = 0
	let selected = '#fff'
	for (const color of [
		options?.light ?? BOOTSTRAP_CONTRAST.light,
		options?.dark ?? BOOTSTRAP_CONTRAST.dark,
		'#fff',
		'#000',
	]) {
		const ratio = contrastRatio(background, color)
		if (ratio >= (options?.minimum ?? BOOTSTRAP_CONTRAST.minimum)) return color
		if (ratio > maximum) {
			maximum = ratio
			selected = color
		}
	}
	return selected
}

/**
 * Reads TypeScript test titles from disk and separates todo and nonliteral titles.
 * @param root - Workspace containing the tests directory. Default: WORKSPACE_ROOT.
 * @returns Matchable, excluded, and todo titles with workspace-relative files and title lines.
 * @throws Thrown when the test inventory cannot be read or a registration file yields no lexed titles.
 * @example
 * readCaseTitles().titles.some(({ title }) => title === 'guides') // true
 */
export function readCaseTitles(root = WORKSPACE_ROOT): {
	readonly titles: readonly CaseTitle[]
	readonly excluded: readonly CaseTitle[]
	readonly todo: readonly CaseTitle[]
} {
	const titles: CaseTitle[] = []
	const excluded: CaseTitle[] = []
	const todo: CaseTitle[] = []
	for (const [file, text] of Object.entries(
		readInventory(root, ['tests'], { extensions: ['.ts'] }),
	)) {
		const registrations = readCaseRegistrations(text)
		if (registrations.heads > 0 && registrations.titles.length === 0)
			throw new Error(`lexed: ${file}: registration heads yielded no titles`)
		for (const title of registrations.titles) {
			const record: CaseTitle = { ...title, file }
			if (record.modifiers.includes('todo')) todo.push(record)
			else if (record.matcher === undefined) excluded.push(record)
			else titles.push(record)
		}
	}
	return { titles, excluded, todo }
}

/**
 * Loads the Sass and TypeScript source population of the styles faces.
 * Retains TypeScript files for S46's Oxlint proof and a later TypeScript reader,
 * though the Sass reader ignores them.
 * @param root - Workspace directory to read. Default: WORKSPACE_ROOT.
 * @returns Workspace-relative path keys and exact disk contents under the styles faces.
 * @example
 * readStyleSources().get('src/tailwindcss/index.scss')
 */
export function readStyleSources(root: string = WORKSPACE_ROOT): ReadonlyMap<string, string> {
	return new Map(
		Object.entries(
			readInventory(root, ['src/bootstrap', 'src/tailwindcss', 'src/styles'], {
				extensions: ['.scss', '.ts'],
			}),
		),
	)
}

/** Names the installed Tailwind package root. */
export const TAILWIND_ROOT = dirname(
	createRequire(import.meta.url).resolve('tailwindcss/package.json'),
)

/** Names the input whose complete enumerable build the record pins. */
export const TAILWIND_INPUT = "@import 'tailwindcss';"

/** Names Tailwind's declared ThemeOptions bits. */
export const TAILWIND_FLAGS: Readonly<Record<string, number>> = Object.freeze({
	INLINE: 1,
	REFERENCE: 2,
	DEFAULT: 4,
	STATIC: 8,
	USED: 16,
})

/**
 * Reads sorted POSIX file names and hashes the complete installed package tree.
 * @param root - The package directory.
 * @returns The file manifest and SHA-256 over each path, NUL, and lowercase file hash.
 * @example
 * ```ts
 * digestPackage(TAILWIND_ROOT).digest.length // 64
 * ```
 */
export function digestPackage(root: string): {
	readonly files: readonly string[]
	readonly digest: string
} {
	const files = readdirSync(root, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => relative(root, resolve(entry.parentPath, entry.name)).replaceAll('\\', '/'))
		.sort()
	const hash = createHash('sha256')
	for (const file of files)
		hash
			.update(file)
			.update('\0')
			.update(
				createHash('sha256')
					.update(readFileSync(resolve(root, file)))
					.digest('hex'),
			)
	return { files, digest: hash.digest('hex') }
}

/**
 * Reads a Tailwind package import or relative stylesheet from disk.
 * @param root - The installed package root.
 * @param id - The import specifier.
 * @param base - The importing file's directory.
 * @returns The resolved path, directory, and unchanged stylesheet text.
 * @remarks Resolves the bare stylesheet through the exported index.css subpath. Does not confine an import to the root; relative imports resolve against the importing directory.
 * @example
 * ```ts
 * readTailwindStylesheet(TAILWIND_ROOT, 'tailwindcss', TAILWIND_ROOT).content.includes('@theme') // true
 * ```
 */
export function readTailwindStylesheet(
	root: string,
	id: string,
	base: string,
): { readonly path: string; readonly base: string; readonly content: string } {
	const path =
		id === 'tailwindcss' || id.startsWith('tailwindcss/')
			? fileURLToPath(import.meta.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id))
			: resolve(base || root, id)
	return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
}

/**
 * Loads the real Tailwind design system through recursive disk imports.
 * @param root - The stylesheet package root. Default: the installed Tailwind root.
 * @returns The installed compiler's design system.
 * @example
 * ```ts
 * (await loadTailwindSystem()).getClassList().length // 23286
 * ```
 */
export async function loadTailwindSystem(root = TAILWIND_ROOT): Promise<TailwindSystem> {
	return __unstable__loadDesignSystem("@import './index.css';", {
		base: root,
		loadStylesheet: async (id, base) => readTailwindStylesheet(root, id, base),
	})
}

/**
 * Compiles candidates with a fresh Tailwind compiler and recursive disk imports.
 * @param input - The CSS entry text.
 * @param names - The candidate population to build.
 * @param root - The stylesheet package root. Default: the installed Tailwind root.
 * @returns The exact whole-build CSS text.
 * @example
 * ```ts
 * (await compileTailwind(TAILWIND_INPUT, ['flex'])).includes('display: flex') // true
 * ```
 */
export async function compileTailwind(
	input: string,
	names: readonly string[],
	root = TAILWIND_ROOT,
): Promise<string> {
	const compiler = await compileTailwindCSS(input, {
		base: root,
		loadStylesheet: async (id, base) => readTailwindStylesheet(root, id, base),
	})
	return compiler.build([...names])
}

/**
 * Serializes the AST returned by Tailwind's keyframe API with its two-space indentation.
 * @param nodes - The compiler nodes.
 * @param depth - The indentation depth. Default: zero.
 * @returns CSS text retaining node order, declarations, and importance.
 * @example
 * ```ts
 * renderTailwindNodes([]) // ''
 * ```
 */
export function renderTailwindNodes(nodes: readonly TailwindNode[], depth = 0): string {
	return nodes
		.map((node) => {
			const indent = '  '.repeat(depth)
			if (node.kind === 'declaration')
				return node.value === undefined
					? ''
					: `${indent}${node.property}: ${node.value}${node.important ? ' !important' : ''};\n`
			if (node.kind === 'comment') return `${indent}/*${node.value}*/\n`
			if (node.kind === 'context') return renderTailwindNodes(node.nodes, depth)
			if (node.kind === 'at-root') return renderTailwindNodes(node.nodes, 0)
			const header =
				node.kind === 'rule' ? node.selector : `${node.name}${node.params ? ` ${node.params}` : ''}`
			return node.kind === 'at-rule' && node.nodes.length === 0
				? `${indent}${header};\n`
				: `${indent}${header} {\n${renderTailwindNodes(node.nodes, depth + 1)}${indent}}\n`
		})
		.join('')
}

/**
 * Projects every enumerable Tailwind class, theme entry, variant, and Bootstrap candidate.
 * @param root - The installed package root. Default: the installed Tailwind root.
 * @returns The complete serializable record bound to the package and lockfile.
 * @throws Thrown when package metadata or lockfile integrity is absent.
 * @example
 * ```ts
 * (await collectTailwindInventory()).package // 'tailwindcss'
 * ```
 */
export async function collectTailwindInventory(root = TAILWIND_ROOT): Promise<TailwindRecord> {
	const manifest: unknown = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
	const lock: unknown = JSON.parse(
		readFileSync(resolve(WORKSPACE_ROOT, 'package-lock.json'), 'utf8'),
	)
	if (!isRecord(manifest) || !isString(manifest.version))
		throw new Error('Tailwind version is missing')
	if (
		!isRecord(lock) ||
		!isRecord(lock.packages) ||
		!isRecord(lock.packages['node_modules/tailwindcss']) ||
		!isString(lock.packages['node_modules/tailwindcss'].integrity)
	)
		throw new Error('Tailwind integrity is missing')
	const system = await loadTailwindSystem(root)
	const listed = system.getClassList()
	const names = listed.map(([name]) => name)
	const orders = new Map(system.getClassOrder(names))
	const sets: string[][] = []
	const indexed = new Map<string, number>()
	const theme = {
		entries: [...system.theme.entries()].map(([name, entry]) => ({
			name,
			value: entry.value,
			options: Object.entries(TAILWIND_FLAGS)
				.filter(([, bit]) => (entry.options & bit) !== 0)
				.map(([flag]) => flag),
		})),
		keyframes: renderTailwindNodes(system.theme.getKeyframes()),
	}
	const variants = system.getVariants().map((variant) => ({
		name: variant.name,
		isArbitrary: variant.isArbitrary,
		hasDash: variant.hasDash,
		values: variant.values,
		selectors: [
			{ selectors: variant.selectors({}) },
			...variant.values.map((value) => ({ value, selectors: variant.selectors({ value }) })),
		],
	}))
	const classes = listed.map(([name, metadata]) => {
		const entry = {
			name,
			order: orders.get(name)?.toString() ?? null,
			css: system.candidatesToCss([name])[0] ?? null,
		}
		if (metadata.modifiers.length === 0) return entry
		const key = JSON.stringify(metadata.modifiers)
		let suffixes = indexed.get(key)
		if (suffixes === undefined) {
			suffixes = sets.length
			indexed.set(key, suffixes)
			sets.push(metadata.modifiers)
		}
		return { ...entry, suffixes }
	})
	return {
		package: 'tailwindcss',
		version: manifest.version,
		integrity: lock.packages['node_modules/tailwindcss'].integrity,
		...digestPackage(root),
		input: TAILWIND_INPUT,
		built: createHash('sha256')
			.update(await compileTailwind(TAILWIND_INPUT, names, root))
			.digest('hex'),
		preflight: await compileTailwind("@import 'tailwindcss/preflight.css';", [], root),
		theme,
		variants,
		sets,
		classes,
		bootstrap: collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => ({ name, css: system.candidatesToCss([name])[0] ?? null }))
			.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0)),
	}
}

/**
 * Reads the guarded record and refuses drift in installed package identity.
 * @param path - The record path relative to the workspace or absolute. Default: the committed record.
 * @returns The validated record after checking the live digest, version, and lock integrity.
 * @throws Thrown when the record is malformed or an identity field differs.
 * @example
 * ```ts
 * readTailwindInventory().version // '4.3.3'
 * ```
 */
export function readTailwindInventory(
	path = 'tests/fixtures/tailwindcss/oracle.min.json',
): TailwindRecord {
	const record: unknown = JSON.parse(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'))
	if (!isTailwindRecord(record)) throw new Error('The Tailwind inventory is malformed')
	const manifest: unknown = JSON.parse(readFileSync(resolve(TAILWIND_ROOT, 'package.json'), 'utf8'))
	const lock: unknown = JSON.parse(
		readFileSync(resolve(WORKSPACE_ROOT, 'package-lock.json'), 'utf8'),
	)
	if (!isRecord(manifest) || record.version !== manifest.version)
		throw new Error('Tailwind version does not match')
	if (
		!isRecord(lock) ||
		!isRecord(lock.packages) ||
		!isRecord(lock.packages['node_modules/tailwindcss']) ||
		record.integrity !== lock.packages['node_modules/tailwindcss'].integrity
	)
		throw new Error('Tailwind integrity does not match')
	if (record.digest !== digestPackage(TAILWIND_ROOT).digest)
		throw new Error('Tailwind digest does not match')
	return record
}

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
const INVENTORY_CACHE = new Map<string, InventoryRecord>()

/** Pins the bundled Bootstrap 5.3.8 SHA-256 used by the conformance proof. */
export const BOOTSTRAP_DIGEST = '4a50207b956a4ab943640ee993118b554a34e96a23261cfe58b9aa1807a7849b'

/**
 * Reads the engine fixture and verifies every cited file against installed Bootstrap.
 * @param path - The fixture path relative to the workspace or absolute. Default: the committed engine fixture.
 * @returns The guarded record with verified version and file digests.
 * @throws Thrown when the fixture is malformed or an installed source differs from its pin.
 * @example
 * ```ts
 * readBootstrapEngine().version // '5.3.8'
 * ```
 */
export function readBootstrapEngine(path = 'tests/fixtures/bootstrap/engine.json'): EngineRecord {
	const record: unknown = JSON.parse(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'))
	if (!isEngineRecord(record)) throw new Error('The Bootstrap engine fixture is malformed')
	if (record.version !== readBootstrapVersion())
		throw new Error('The Bootstrap engine version does not match')
	for (const [file, digest] of Object.entries(record.files)) {
		if (
			createHash('sha256')
				.update(readFileSync(resolve(WORKSPACE_ROOT, file)))
				.digest('hex') !== digest
		)
			throw new Error(`The Bootstrap engine digest does not match: ${file}`)
	}
	return record
}

/**
 * Reads the sample partial's expected drop-in and layered outputs from their JSON fixture.
 * @param path - The fixture path. Default: the committed samples fixture.
 * @returns The two expected CSS texts, held in JSON so the formatter never canonicalises them.
 * @throws Thrown when the fixture is malformed.
 * @example
 * ```ts
 * readBootstrapSamples().dropin.includes('.hazards') // true
 * ```
 */
export function readBootstrapSamples(
	path = resolve(WORKSPACE_ROOT, 'tests/fixtures/bootstrap/samples.json'),
): { readonly dropin: string; readonly layered: string } {
	const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'))
	if (!isRecord(parsed) || !isString(parsed.dropin) || !isString(parsed.layered))
		throw new Error('The Bootstrap samples fixture is malformed')
	return { dropin: parsed.dropin, layered: parsed.layered }
}

/**
 * Projects CSS text into statement tokens without parsing its grammar.
 * @param css - The CSS text, including comments and repeated statements.
 * @returns Tokens in encounter order, with comments removed, whitespace collapsed, and lone closing braces omitted.
 * @example
 * ```ts
 * collectStatements('.sample { color: red; }') // ['.sample {', 'color: red;']
 * ```
 */
export function collectStatements(css: string): readonly string[] {
	return css
		.replace(/\/\*[\s\S]*?\*\//gu, '')
		.replace(/\s+/gu, ' ')
		.split(/(?<=[;{}])/u)
		.map((statement) => statement.trim())
		.filter((statement) => statement.length > 0 && statement !== '}')
}

/**
 * Compares CSS statement tokens at each source position.
 * @param before - The CSS text before the change.
 * @param after - The CSS text after the change.
 * @returns Differing indices and both texts; a missing side reads as an empty string.
 * @example
 * ```ts
 * diffStatements('color: red;', 'color: blue;') // [{ index: 0, before: 'color: red;', after: 'color: blue;' }]
 * ```
 */
export function diffStatements(
	before: string,
	after: string,
): ReadonlyArray<{
	readonly index: number
	readonly before: string
	readonly after: string
}> {
	const preceding = collectStatements(before)
	const following = collectStatements(after)
	return Array.from({ length: Math.max(preceding.length, following.length) }, (_, index) => ({
		index,
		before: preceding[index] ?? '',
		after: following[index] ?? '',
	})).filter((pair) => pair.before !== pair.after)
}

/**
 * Projects literal bundled regions into the authored modules that emit them.
 * @param record - The inventory supplying regions in source order.
 * @returns Frozen module entries with ordered partials, excluding the utilities API region.
 * @example
 * ```ts
 * collectBootstrapPartials(readBootstrapInventory())[0]?.module // 'src/bootstrap/_tokens.scss'
 * ```
 */
export function collectBootstrapPartials(record: InventoryRecord): ReadonlyArray<{
	readonly module: string
	readonly partials: readonly string[]
}> {
	const modules = new Map<string, string[]>()
	for (const { partial } of record.regions) {
		if (partial === 'scss/utilities/_api.scss') continue
		const module =
			partial === 'scss/mixins/_banner.scss' || partial === 'scss/_root.scss'
				? 'src/bootstrap/_tokens.scss'
				: partial === 'scss/_reboot.scss'
					? 'src/bootstrap/_reset.scss'
					: `src/bootstrap/components/${basename(partial)}`
		const partials = modules.get(module) ?? []
		partials.push(partial)
		modules.set(module, partials)
	}
	return Object.freeze(
		[...modules].map(([module, partials]) =>
			Object.freeze({ module, partials: Object.freeze(partials) }),
		),
	)
}

/**
 * Loads and validates an inventory against the installed, digest-pinned Bootstrap bundle.
 * @param path - The inventory path relative to the workspace or absolute. Default: the committed oracle.
 * @returns The validated record, cached by absolute path after a successful read.
 * @throws Thrown when the record is malformed or its source identity differs from the bundled pin.
 * @remarks The optional path lets proofs exercise refusal through real scratch files without changing the committed fixture.
 * @example
 * ```ts
 * readBootstrapInventory().version // '5.3.8'
 * ```
 */
export function readBootstrapInventory(
	path = 'tests/fixtures/bootstrap/oracle.json',
): InventoryRecord {
	const target = resolve(WORKSPACE_ROOT, path)
	const cached = INVENTORY_CACHE.get(target)
	if (cached !== undefined) return cached
	const record: unknown = JSON.parse(readFileSync(target, 'utf8'))
	if (!isInventoryRecord(record)) throw new Error('The Bootstrap inventory is malformed')
	const bytes = readFileSync(
		createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
	)
	if (
		record.digest !== BOOTSTRAP_DIGEST ||
		createHash('sha256').update(bytes).digest('hex') !== BOOTSTRAP_DIGEST ||
		record.source !== 'node_modules/bootstrap/dist/css/bootstrap.css' ||
		record.version !== readBootstrapVersion() ||
		record.bytes !== bytes.length ||
		record.lines !==
			bytes
				.toString('utf8')
				.replace(/\n$/u, '')
				.split(/\r\n|\n/u).length
	) {
		throw new Error('The Bootstrap inventory does not match the bundled source pin')
	}
	const pending: unknown[] = [record]
	while (pending.length > 0) {
		const value = pending.pop()
		if (isArray(value) || isRecord(value)) {
			for (const child of Object.values(value)) pending.push(child)
			Object.freeze(value)
		}
	}
	INVENTORY_CACHE.set(target, record)
	return record
}

/**
 * Serializes inventory nodes as expanded CSS without reading or parsing CSS text.
 * @param nodes - Ordered records, retaining declaration occurrences and verbatim comments.
 * @param depth - The nesting depth used for two-space indentation. Default: 0.
 * @returns Expanded CSS with no trailing newline.
 * @remarks Selector fields retain the inventory's whitespace normalization; blank lines separate top-level blocks. Exact byte layout is not retained by the inventory.
 * @example
 * ```ts
 * renderNodes([{ kind: 'statement', line: 1, text: '@charset "UTF-8";' }])
 * ```
 */
export function renderNodes(nodes: readonly InventoryNode[], depth = 0): string {
	const indent = '  '.repeat(depth)
	return nodes
		.map((node, index) => {
			const previous = nodes[index - 1]
			const separator =
				index === 0
					? ''
					: depth === 0 && previous?.kind !== 'comment' && previous?.kind !== 'statement'
						? '\n\n'
						: '\n'
			if (node.kind === 'comment' || node.kind === 'statement')
				return `${separator}${indent}${node.text}`
			if (node.kind === 'rule') {
				const declarations = node.declarations
					.map(
						({ property, value, important }) =>
							`${indent}  ${property}: ${value}${important ? ' !important' : ''};`,
					)
					.join('\n')
				return `${separator}${indent}${node.selector} {\n${declarations}${declarations.length > 0 ? '\n' : ''}${indent}}`
			}
			const header =
				node.kind === 'group'
					? `@${node.name}${node.params.length > 0 ? ` ${node.params}` : ''}`
					: `@keyframes ${node.name}`
			const children = renderNodes(node.kind === 'group' ? node.nodes : node.frames, depth + 1)
			return `${separator}${indent}${header} {\n${children}${children.length > 0 ? '\n' : ''}${indent}}`
		})
		.join('')
}

/**
 * Reads a recorded region's raw lines from the digest-pinned bundled stylesheet.
 * @param record - The inventory carrying the bundled digest and region boundaries.
 * @param partial - The exact partial name in the region table.
 * @returns Inclusive region lines joined with newline characters.
 * @throws Thrown when the digest differs, the region is missing, or its bounds are invalid.
 * @example
 * ```ts
 * readInventoryRegion(readBootstrapInventory(), 'scss/_root.scss')
 * ```
 */
export function readInventoryRegion(record: InventoryRecord, partial: string): string {
	const bytes = readFileSync(
		createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
	)
	if (
		record.digest !== BOOTSTRAP_DIGEST ||
		createHash('sha256').update(bytes).digest('hex') !== BOOTSTRAP_DIGEST
	)
		throw new Error('The Bootstrap region source does not match the bundled digest')
	const region = requireValue(
		record.regions.find((entry) => entry.partial === partial),
		`The inventory region ${partial} is missing`,
	)
	const lines = bytes.toString('utf8').split(/\r\n|\n/u)
	if (
		!Number.isSafeInteger(region.firstLine) ||
		!Number.isSafeInteger(region.lastLine) ||
		region.firstLine < 1 ||
		region.lastLine < region.firstLine ||
		region.lastLine > record.lines
	)
		throw new Error('The inventory region bounds are invalid')
	return lines.slice(region.firstLine - 1, region.lastLine).join('\n')
}

/**
 * Projects the utility region into its base pass and ordered top-level groups.
 * @param record - The bundled inventory supplying boundaries and ordered nodes.
 * @returns Passes with source bounds, rendered nodes, and occurrence-qualified names.
 * @throws Thrown when the utility region or its base pass is absent.
 * @example
 * ```ts
 * collectUtilityPasses(readBootstrapInventory())[0]?.name // 'base'
 * ```
 */
export function collectUtilityPasses(record: InventoryRecord): ReadonlyArray<{
	readonly name: string
	readonly first: number
	readonly last: number
	readonly nodes: readonly InventoryNode[]
}> {
	const region = requireValue(
		record.regions.find((entry) => entry.partial === 'scss/utilities/_api.scss'),
		'The utilities region is missing',
	)
	const nodes = record.nodes.filter(
		(node) => node.line >= region.firstLine && node.line <= region.lastLine,
	)
	const boundary = nodes.findIndex((node) => node.kind === 'group')
	const base = boundary < 0 ? nodes : nodes.slice(0, boundary)
	const first = requireValue(
		base.find((node) => node.kind === 'rule'),
		'The utilities base pass is missing',
	)
	const occurrences = new Map<string, number>()
	return Object.freeze([
		Object.freeze({
			name: 'base',
			first: first.line,
			last: (nodes[boundary]?.line ?? region.lastLine + 1) - 1,
			nodes: Object.freeze(base),
		}),
		...nodes.flatMap((node, index) => {
			if (node.kind !== 'group') return []
			const header = `@${node.name} ${node.params}`
			const occurrence = (occurrences.get(header) ?? 0) + 1
			occurrences.set(header, occurrence)
			return [
				Object.freeze({
					name: header + (occurrence === 1 ? '' : ` #${occurrence}`),
					first: node.line,
					last: (nodes[index + 1]?.line ?? region.lastLine + 1) - 1,
					nodes: Object.freeze([node]),
				}),
			]
		}),
	])
}

/**
 * Compiles a scratch Sass entry string with workspace-relative module resolution.
 * @param text - The Sass entry text.
 * @returns Expanded CSS emitted by the installed compiler.
 * @throws Thrown when compilation fails, including an unresolved module.
 * @example
 * ```ts
 * compileEntry('$color: red;\n.sample { color: $color; }')
 * ```
 */
export function compileEntry(text: string): string {
	return compileString(text, { loadPaths: [WORKSPACE_ROOT], style: 'expanded' }).css
}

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

import type { ComparisonRecord, SimilarRecord } from './setup.js'
import { TOKEN_NAMES } from '../src/core/constants.js'
import {
	collectInventoryRules,
	collectSelectorClasses,
	collectTailwindNames,
	collectSimilarSites,
	digestSimilar,
	isComparisonRecord,
	isSimilarRecord,
} from './setup.js'

/**
 * Collects accepted Bootstrap candidates whose generated selectors retain their identity.
 * @param record - The Tailwind inventory.
 * @param names - The Bootstrap registry leaves.
 * @returns Unique accepted names sorted by code unit.
 * @example
 * ```ts
 * collectSharedNames(readTailwindInventory(), ['collapse']) // ['collapse']
 * ```
 */
export function collectSharedNames(
	record: TailwindRecord,
	names: readonly string[],
): readonly string[] {
	const census = new Set(names)
	const shared = new Set<string>()
	for (const { name, css } of record.bootstrap) {
		if (!census.has(name) || css === null || css.trim() === '') continue
		const declared = new Set<string>()
		for (const header of css.matchAll(/^\s*([^@{}\r\n][^{}\r\n]*)\{\s*$/gmu)) {
			const selector = requireValue(header[1]).trim()
			if (selector.startsWith('@')) continue
			for (const candidate of collectSelectorClasses(selector)) declared.add(candidate)
		}
		if (declared.size === 1 && declared.has(name)) shared.add(name)
	}
	return [...shared].sort()
}

/**
 * Derives mechanical candidates from eligible Bootstrap rules through Tailwind's canonicalizer.
 * @param inventory - The Bootstrap rule inventory.
 * @param system - The loaded Tailwind design system.
 * @returns Rows sorted by Bootstrap name with flat, sorted, distinct candidate unions.
 * @remarks Takes only an exact .NAME selector. Drops importance and variable-valued declarations. Refuses custom declarations, unsupported contexts, empty results, and any result retaining an arbitrary bracket.
 * @example
 * ```ts
 * collectCorrespondences(readBootstrapInventory(), await loadTailwindSystem()).find((row) => row.bootstrap === 'd-flex')
 * ```
 */
export function collectCorrespondences(
	inventory: InventoryRecord,
	system: TailwindSystem,
): ComparisonRecord['correspondences'] {
	const names = new Set(collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name))
	const rows = new Map<string, Set<string>>()
	for (const { rule, context } of collectInventoryRules(inventory)) {
		const name = rule.selector.startsWith('.') ? rule.selector.slice(1) : ''
		if (!names.has(name)) continue
		if (context.length > 1 || rule.declarations.some(({ property }) => property.startsWith('--')))
			continue
		const media =
			context.length === 1
				? /^@media \(min-width:\s*(\d+(?:\.\d+)?)px\)$/u.exec(requireValue(context[0]))
				: undefined
		if (context.length === 1 && !media) continue
		const prefix = media ? `min-[${media[1]}px]:` : ''
		const candidates = rule.declarations
			.filter(({ value }) => !value.includes('var('))
			.map(({ property, value }) => `${prefix}[${property}:${value}]`)
		if (candidates.length === 0) continue
		const canonical = system.canonicalizeCandidates(candidates, {
			rem: 16,
			collapse: true,
			logicalToPhysical: false,
		})
		if (canonical.length === 0 || canonical.some((candidate) => candidate.includes('['))) continue
		const union = rows.get(name) ?? new Set<string>()
		for (const candidate of canonical) union.add(candidate)
		rows.set(name, union)
	}
	return [...rows.keys()]
		.sort()
		.map((bootstrap) => ({ bootstrap, candidates: [...requireValue(rows.get(bootstrap))].sort() }))
}

/**
 * Reads a comparison and refuses a binding that differs from either installed package.
 * @param path - The comparison path relative to the workspace or absolute. Default: the committed comparison.
 * @returns The validated comparison.
 * @throws Thrown when the shape or either package binding differs.
 * @example
 * ```ts
 * readComparison().shared.includes('collapse') // true
 * ```
 */
export function readComparison(
	path = 'tests/fixtures/tailwindcss/comparison.json',
): ComparisonRecord {
	const record: unknown = JSON.parse(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'))
	if (!isComparisonRecord(record)) throw new Error('The comparison is malformed')
	const bootstrap = readBootstrapInventory()
	const tailwind = readTailwindInventory()
	for (const field of ['version', 'digest'] as const) {
		if (record.bootstrap[field] !== bootstrap[field])
			throw new Error(`Comparison Bootstrap ${field} does not match`)
	}
	for (const field of ['version', 'integrity', 'digest'] as const) {
		if (record.tailwindcss[field] !== tailwind[field])
			throw new Error(`Comparison Tailwind ${field} does not match`)
	}
	return record
}

/**
 * Reads similar pairs and enforces membership, exclusions, ordering, uniqueness, and site digests.
 * @param path - The pair-table path relative to the workspace or absolute. Default: the committed table.
 * @returns The validated similar-pair table.
 * @throws Thrown when a pair is malformed, unresolved, mechanical, self-paired, unordered, duplicated, or stale.
 * @remarks Class sites retain complete declaring rules in inventory order. Token sites retain only the token's own declarations. Digests also bind directly referenced root and theme values.
 * @example
 * ```ts
 * (await readSimilar()).rows // []
 * ```
 */
export async function readSimilar(
	path = 'tests/fixtures/tailwindcss/similar.json',
): Promise<SimilarRecord> {
	const record: unknown = JSON.parse(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'))
	if (!isSimilarRecord(record)) throw new Error('The similar table is malformed')
	const comparison = readComparison()
	const inventory = readBootstrapInventory()
	const tailwind = readTailwindInventory()
	const bootstrapNames = new Set(
		[...collectLeaves(CLASS_NAMES.bootstrap), ...collectLeaves(TOKEN_NAMES.bootstrap)].map(
			([, name]) => name,
		),
	)
	const tailwindNames = new Set([
		...collectTailwindNames(tailwind),
		...tailwind.theme.entries.map(({ name }) => name),
	])
	let previous: SimilarRecord['rows'][number] | undefined
	for (const row of record.rows) {
		if (!bootstrapNames.has(row.bootstrap) || !tailwindNames.has(row.tailwindcss))
			throw new Error('Similar names do not resolve')
		if (
			comparison.correspondences.some(
				({ bootstrap, candidates }) =>
					bootstrap === row.bootstrap && candidates.includes(row.tailwindcss),
			)
		)
			throw new Error('Similar pair is mechanical')
		if (row.bootstrap === row.tailwindcss && comparison.shared.includes(row.bootstrap))
			throw new Error('Similar pair is shared with itself')
		if (
			previous &&
			(previous.bootstrap > row.bootstrap ||
				(previous.bootstrap === row.bootstrap && previous.tailwindcss >= row.tailwindcss))
		)
			throw new Error('Similar rows are not sorted and unique')
		const sites = collectSimilarSites(inventory, row.bootstrap)
		const theme = tailwind.theme.entries.find(({ name }) => name === row.tailwindcss)
		const text = theme
			? `${theme.name}: ${theme.value}`
			: [...tailwind.classes, ...tailwind.bootstrap].find(
					({ name, css }) => name === row.tailwindcss && css,
				)?.css
		if (sites.length === 0 || !text) throw new Error('Similar sites do not resolve')
		if (row.digest !== (await digestSimilar(sites, text, inventory, tailwind)))
			throw new Error('Similar digest does not match')
		previous = row
	}
	return record
}

import type { RecipeRecord } from './setup.js'
import { isRecipeRecord, LAYER_STATEMENT } from './setup.js'

/**
 * Names the consumer entry that loads Tailwind before the tuned Bootstrap sheet.
 * @example
 * ```ts
 * await compileRecipe(RECIPE_INPUT, ['px-8'])
 * ```
 */
export const RECIPE_INPUT = `${LAYER_STATEMENT}\n@import 'tailwindcss';\n@import '@orkestrel/veneer/tailwindcss';`

/**
 * Names the built tuned Bootstrap sheet read by the recipe loader.
 * @example
 * ```ts
 * readFileSync(TAILWIND_SHEET_PATH, 'utf8').includes('@source not inline') // true
 * ```
 */
export const TAILWIND_SHEET_PATH = resolve(WORKSPACE_ROOT, 'dist/src/tailwindcss/index.css')

/**
 * Compiles a consumer entry with the real Tailwind package and a disk-backed Veneer sheet.
 * @param input - The consumer entry CSS.
 * @param candidates - The candidate names to compile.
 * @param sheet - The built or scratch tuned sheet path. Default: the built sheet.
 * @returns The exact compiled CSS text from a fresh compiler.
 * @throws Thrown when an import fails or Tailwind refuses the entry.
 * @example
 * ```ts
 * (await compileRecipe(RECIPE_INPUT, ['px-8'])).includes('.px-8') // true
 * ```
 */
export async function compileRecipe(
	input: string,
	candidates: readonly string[],
	sheet = TAILWIND_SHEET_PATH,
): Promise<string> {
	const compiler = await compileTailwindCSS(input, {
		base: TAILWIND_ROOT,
		loadStylesheet: async (id, base) =>
			id === '@orkestrel/veneer/tailwindcss'
				? { path: sheet, base: dirname(sheet), content: readFileSync(sheet, 'utf8') }
				: readTailwindStylesheet(TAILWIND_ROOT, id, base),
	})
	return compiler.build([...candidates])
}

/**
 * Compiles Tailwind with the shared layer order and no Veneer sheet import.
 * @param candidates - The candidate names to compile.
 * @returns The exact Tailwind CSS with the shared order and no Veneer sheet import.
 * @throws Thrown when an import fails or Tailwind refuses the entry.
 * @remarks Reads only Tailwind stylesheets; Bootstrap's lifted sheet is composed by the consumer.
 * @example
 * ```ts
 * (await compileUnexcluded(['collapse'])).includes('visibility: collapse') // true
 * ```
 */
export async function compileUnexcluded(candidates: readonly string[]): Promise<string> {
	return compileTailwind(
		RECIPE_INPUT.replace("\n@import '@orkestrel/veneer/tailwindcss';", ''),
		candidates,
	)
}

/**
 * Reads the recipe record and verifies its installed package and built-sheet identities.
 * @param path - The record path relative to the workspace or absolute. Default: the committed recipe.
 * @returns The guarded record after all identity fields match.
 * @throws Thrown when the record is malformed or its package or sheet has changed.
 * @example
 * ```ts
 * readRecipe().tailwindcss.version // '4.3.3'
 * ```
 */
export function readRecipe(path = 'tests/fixtures/tailwindcss/recipe.json'): RecipeRecord {
	const record: unknown = JSON.parse(readFileSync(resolve(WORKSPACE_ROOT, path), 'utf8'))
	if (!isRecipeRecord(record)) throw new Error('The Tailwind recipe is malformed')
	const inventory = readTailwindInventory()
	for (const field of ['version', 'integrity', 'digest'] as const) {
		if (record.tailwindcss[field] !== inventory[field])
			throw new Error(`Recipe Tailwind ${field} does not match`)
	}
	if (record.sheet !== createHash('sha256').update(readFileSync(TAILWIND_SHEET_PATH)).digest('hex'))
		throw new Error('Recipe sheet digest does not match')
	return record
}

/**
 * Collects class names from the style-rule headers in compiled recipe text.
 * @param css - The compiler's CSS output.
 * @returns Unique selector class names in code-unit order.
 * @remarks Uses the existing statement and selector token readers; declarations contribute no names.
 * @example
 * ```ts
 * collectRecipeClasses('@layer utilities { .flex { display: flex; } }') // ['flex']
 * ```
 */
export function collectRecipeClasses(css: string): readonly string[] {
	return [
		...new Set(
			collectStatements(css)
				.filter((statement) => statement.endsWith('{') && !statement.startsWith('@'))
				.flatMap((statement) => collectSelectorClasses(statement.slice(0, -1))),
		),
	].sort()
}

/**
 * Collects selector class names inside utilities layer blocks.
 * @param css - Compiled CSS text in the statement reader's lexical domain.
 * @returns Unique utilities selector classes sorted by code unit.
 * @throws Thrown when a selector is outside the selector reader's supported lexical domain.
 * @remarks Retains closing boundaries around the existing statement reader, which omits them.
 * Conditions nested inside utilities retain that layer; declarations and other layers contribute no names.
 * @example
 * ```ts
 * collectUtilityClasses('@layer bootstrap { .btn {} } @layer utilities { .flex {} }') // ['flex']
 * ```
 */
export function collectUtilityClasses(css: string): readonly string[] {
	const names = new Set<string>()
	const blocks: string[] = []
	for (const fragment of css.replace(/\/\*[\s\S]*?\*\//gu, '').split('}')) {
		for (const statement of collectStatements(fragment)) {
			if (!statement.endsWith('{')) continue
			if (!statement.startsWith('@') && blocks.includes('@layer utilities'))
				for (const name of collectSelectorClasses(statement.slice(0, -1))) names.add(name)
			blocks.push(statement.slice(0, -1).trim())
		}
		blocks.pop()
	}
	return [...names].sort()
}
