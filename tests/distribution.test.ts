// The artifact a consumer installs, measured rather than described. This workspace
// is packed and installed into a throwaway consumer, and every following claim is read
// off that installed tree: the exports map it publishes, the declarations it ships,
// and the module objects a real runtime hands a consumer. Export cases derive their
// names from the installed manifest, except the Bootstrap Sass Vite cases that prove
// the guide fence for /bootstrap/scss.
import type { PlaywrightProviderOptions } from '@vitest/browser-playwright'
import type { Browser, Page } from 'playwright'
import type { SpawnSyncReturns } from 'node:child_process'
import type { TestContext } from 'vitest'
import { spawnSync } from 'node:child_process'
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { compileString, NodePackageImporter } from 'sass'
import { isRecord, isString } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'
import { removeTree } from '@orkestrel/test/server'
import { DISTRIBUTION_COMPILER } from './setupDistribution.js'
import {
	GUARD_DRIVER_SOURCE,
	readPackageBins,
	readPackageImports,
	readScriptCommands,
	readSkill,
	roundTrip,
} from './setupServer.js'
import {
	buildSkillNames,
	readSkillCards,
	readSkillFences,
	readSkillHost,
	readSkillRoutes,
} from './setup.js'
import { build } from 'vite'
import { resolveBrowser, resolvePinnedBrowser } from '../configs/browsers.js'
import { afterAll, describe, expect, it, onTestFinished } from 'vitest'
import browserConsumer from './fixtures/browser/consumer.json'
import sassModules from './fixtures/styles/modules.json'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm'
// Windows needs a shell to launch a `.cmd`: Node refuses one directly since the
// batch-argument hardening, and `spawnSync` returns `EINVAL` with a null status
// rather than an exit code a caller can read. Every following argument is a literal or
// a path this file built, so the shell has nothing to escape.
const SHELL = process.platform === 'win32'
// `prepublishOnly` runs this proof as `npm run test:distribution -- --mode release`,
// and the root configuration's project factories carry that mode into this project.
// Release is the publish gate, so evidence it cannot obtain fails there and skips
// everywhere else: a gate that passes on missing evidence proves nothing.
const RELEASE = import.meta.env.MODE === 'release'
// The built output directory convention a browser face may publish from. Every
// selection reads this prefix off the export target and never off the subpath name. A
// workspace whose only published face is the browser one publishes that face at the
// root subpath, so a rule keyed on the subpath name drives a browser bundle through
// Node and the miss is silent.
const BROWSER_OUTPUT = './dist/src/browser/'
const ABSENT_SUBPATH = '/no-subpath-is-published-under-this-name'
// A compiler diagnostic that says where it is: the path relative to the directory
// the compiler ran in, the 1-based line and column, the code, and the message. The
// diagnostics are the verdict rather than the exit code, which differs between the
// compiler majors this toolchain supports, so a reported line matching nothing here
// came from something other than a check of a consumer module.
const DIAGNOSTIC_PATTERN = /^(.+?)\(\d+,\d+\): error TS\d+: /u
const PING = ['ping', '--loglevel=error', '--fetch-retries=0', '--fetch-timeout=5000']
const ESM_DRIVER = 'drive.mjs'
const CJS_DRIVER = 'drive.cjs'
const CONSUMER_MANIFEST = `{ "name": "distribution-consumer", "private": true, "type": "module" }\n`
const ESM_DRIVER_SOURCE = `const entry = await import(process.argv[2])
process.stdout.write(JSON.stringify(Object.keys(entry).sort()))
`
const CJS_DRIVER_SOURCE = `const entry = require(process.argv[2])
process.stdout.write(JSON.stringify(Object.keys(entry).sort()))
`
const SKILL = readSkill(ROOT)
// The page of the engine cards. A card whose host an attribute marks boots through its plugin, which
// alone reads that attribute; a card whose host a command button names takes the element the button
// resolves. Each then constructs the engine through the factory its card names.
const SKILL_PAGE_SOURCE = `import '@orkestrel/veneer/bootstrap'
import '@orkestrel/veneer/styles'
import * as veneer from '@orkestrel/veneer/browser'
import { createForm } from '@orkestrel/form'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'

const registry = new veneer.VeneerRegistry(document)

function buildModel(host) {
	if (host instanceof HTMLFormElement) {
		const fields = Array.from(host.querySelectorAll('[name]'), ({ name }) => ({ control: 'text', name, label: name }))
		return createForm({ fields })
	}
	const { schema, rows } = readTable(host)
	return createGrid(schema, { rows })
}

function release(controller, host, destroy) {
	if (!(host instanceof HTMLElement) || controller.element !== host) throw new Error('drives another element')
	if (controller.destroyed) throw new Error('starts destroyed')
	destroy()
	if (!controller.destroyed) throw new Error('stays live')
}

function boot(card, section) {
	const plugin = veneer[card.plugin.name](...(card.plugin.parameters.includes('resolve') ? [buildModel] : []))
	const scope = veneer.createVeneer(section, { plugins: [...veneer.createBootstrapPlugins(), plugin] })
	try {
		const host = Array.from(section.querySelectorAll('*')).find((element) => registry.component(plugin, element))
		if (host === undefined) throw new Error('boots no engine')
		release(registry.component(plugin, host), host, () => scope.destroy())
		return host
	} finally {
		scope.destroy()
	}
}

function construct(card, host) {
	const values = {
		host,
		form: host,
		table: host,
		get model() { return buildModel(host) },
		get input() { return document.getElementById(host.getAttribute('data-vn-intake')) },
	}
	const controller = veneer[card.factory.name](...card.factory.parameters.map((name) => values[name]))
	release(controller, host, () => controller.destroy())
}

function mount(card) {
	const section = document.createElement('section')
	section.innerHTML = card.markup
	document.body.append(section)
	try {
		if (card.host.form === 'role') {
			const host = section.firstElementChild
			const controller = new veneer[card.engine](veneer.readListboxAnatomy(host), { select() {} })
			release(controller, host, () => controller.destroy())
		} else {
			const host = card.host.form === 'attribute'
				? boot(card, section)
				: section.querySelector('button[command="' + card.host.name + '"]').commandForElement
			if (host === null) throw new Error('names no host')
			if (card.factory !== undefined) construct(card, host)
		}
		return card.engine + ': destroyed'
	} catch (error) {
		return card.engine + ': refused ' + error.message
	} finally {
		section.remove()
	}
}

globalThis.subject = new Promise((resolve) => {
	addEventListener('load', () => resolve({ cards: cards.map(mount), planted: planted.map(mount) }))
})
`
// The packages whose capabilities the test toolchain consumes and whose command its
// scripts run, each installed from the registry at the range this workspace declares.
const PROVENANCE_PACKAGES = Object.freeze(['@orkestrel/test', '@orkestrel/capture'])
// Names no package publishes, so each provenance control has one refusal to report.
const ABSENT_EXPORT = 'noExportIsPublishedUnderThisName'
const ABSENT_OPTION = '--no-option-is-registered-under-this-name'
const ABSENT_COMMAND = 'no-command-is-registered-under-this-name'

// The extensions a JavaScript handler loads as modules. Node loads a native addon
// through its addon handler instead, so that extension is named separately.
const MODULE_EXTENSIONS = ['.js', '.mjs', '.cjs']
const ADDON_EXTENSION = '.node'
// The extensions a declaration file carries. A `require` condition declares
// `.d.cts` and an ESM-only one `.d.mts`, so the `.d.ts` spelling alone does not
// name them.
const DECLARATION_EXTENSIONS = ['.d.ts', '.d.cts', '.d.mts']
type Format = 'module' | 'commonjs'

// The Node import target is resolved with the conditions that driver supplies. The
// CommonJS compile probe is selected from its declaration's format, and its runtime
// drive loads the same subpath through Node's require resolver. Vite's production
// client build enables its module and browser conditions.
const RUNTIME_CONDITIONS = Object.freeze({
	module: Object.freeze(['node-addons', 'node', 'import', 'module-sync']),
	commonjs: Object.freeze(['node-addons', 'node', 'require', 'module-sync']),
	browser: Object.freeze(['module', 'browser', 'production', 'import']),
})
// TypeScript's Node resolutions add `node` to the format condition. Its bundler
// resolution does not, so a browser drive compares against the declaration a bundler
// consumer reads rather than borrowing the Node declaration.
const BUNDLER_CONDITIONS = Object.freeze({
	module: ['types', 'import'],
	commonjs: ['types', 'require'],
})
const DECLARATION_CONDITIONS = Object.freeze({
	module: ['types', 'node', 'import'],
	commonjs: ['types', 'node', 'require'],
	browser: BUNDLER_CONDITIONS.module,
})

interface Resolution {
	readonly label: string
	readonly resolution: string
	readonly module: string
	readonly conditions: Readonly<Record<Format, readonly string[]>>
}

interface TargetResolution {
	readonly target: string
}

// Each compile driver carries the compiler options its scratch project sets and
// the conditions TypeScript applies for that resolution and importing format. A
// `require`-only subpath therefore stays in each CommonJS probe that can resolve it.
// The option values are the spellings the project file takes, so nothing here needs
// the compiler's own API to name them.
const RESOLUTIONS: readonly Resolution[] = [
	{
		label: 'node16',
		resolution: 'node16',
		module: 'node16',
		conditions: DECLARATION_CONDITIONS,
	},
	{
		label: 'nodenext',
		resolution: 'nodenext',
		module: 'nodenext',
		conditions: DECLARATION_CONDITIONS,
	},
	{
		label: 'bundler',
		resolution: 'bundler',
		module: 'esnext',
		conditions: BUNDLER_CONDITIONS,
	},
]

// The driver a bundled consumer reads declarations under. A browser application
// compiles through a bundler, so the browser drive answers under this one alone,
// and naming it here is what keeps that selection tied to the driver it selects.
const BROWSER_DRIVER = RESOLUTIONS.find((candidate) => candidate.label === 'bundler')
if (BROWSER_DRIVER === undefined) throw new Error("RESOLUTIONS carries no 'bundler' row")

const FORMATS: ReadonlyArray<readonly [extension: string, format: Format]> = [
	['ts', 'module'],
	['cts', 'commonjs'],
]

// One published subpath, resolved to what this proof can drive: the specifier a
// consumer writes, whether the declarations its consumer formats resolve at all,
// whether the exports map answers the browser condition with a target of its own,
// whether it answers `import` and `require` at all, and whether the target that
// `require` answers with is one that a CommonJS consumer loads.
interface Entry {
	readonly subpath: string
	readonly specifier: string
	readonly mapping: unknown
	readonly declaration: {
		readonly importable: boolean
		readonly requirable: boolean
		readonly browsable: boolean
	}
	readonly browsable: boolean
	readonly importable: boolean
	readonly requirable: boolean
	readonly loadable: boolean
}

// The installed tree every claim is read from. Every subpath the exports map names
// lands in exactly one of `entries`, `undeclared`, and `excluded`, so a subpath this
// proof cannot drive is reported rather than dropped.
interface Stage {
	readonly consumer: string
	readonly installed: string
	readonly archives: readonly string[]
	readonly entries: readonly Entry[]
	readonly subpaths: readonly string[]
	readonly undeclared: readonly string[]
	readonly excluded: readonly string[]
	readonly targets: readonly string[]
}

// The registry install the provenance cases read: the consumer directory, the
// `node_modules` directory npm installed into it, and the cache it installed through.
interface Provenance {
	readonly consumer: string
	readonly installed: string
	readonly cache: string
}

function isNames(value: unknown): value is readonly string[] {
	return Array.isArray(value) && value.every((name) => typeof name === 'string')
}

// A fallback list, which is what Node reads an array in an exports entry as. The
// narrowing is what the following walkers need: `Array.isArray` widens an `unknown`
// member to `any`, and an entry read that way is not read at all.
function isList(value: unknown): value is readonly unknown[] {
	return Array.isArray(value)
}

// A path segment percent-decoded, or unchanged when it holds a malformed escape.
function decodeSegment(segment: string): string {
	try {
		return decodeURIComponent(segment)
	} catch {
		return segment
	}
}

// Whether a string is a valid package target. Node rejects a target outside the
// package and a target containing a dot, parent, or node_modules segment during
// package-target resolution. A later module-resolution failure is not the same
// thing: an array falls through the former and keeps the latter.
function isPackageTarget(target: string): boolean {
	if (!target.startsWith('./')) return false
	for (const segment of target.slice(2).split(/[\\/]/u)) {
		const normalized = decodeSegment(segment).toLowerCase()
		if (normalized === '.' || normalized === '..' || normalized === 'node_modules') return false
	}
	return true
}

function readJson(path: string): unknown {
	const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'))
	return parsed
}

function readManifestName(path: string): string {
	const manifest = readJson(path)
	if (!isRecord(manifest) || typeof manifest.name !== 'string') {
		throw new Error(`The manifest at ${path} declares no package name`)
	}
	return manifest.name
}

function writeFile(path: string, content: string): void {
	mkdirSync(dirname(path), { recursive: true })
	writeFileSync(path, content)
}

function readOutput(result: SpawnSyncReturns<string>): string {
	return `${result.stdout ?? ''}${result.stderr ?? ''}`.trim()
}

function runNpm(args: readonly string[], cwd: string, cache = CACHE): SpawnSyncReturns<string> {
	return spawnSync(NPM, [...args], {
		cwd,
		encoding: 'utf8',
		// A Windows environment block folds names by case and npm reads its settings
		// case-insensitively, so an inherited `NPM_CONFIG_CACHE` would outrank this one.
		env: {
			...Object.fromEntries(
				Object.entries(process.env).filter(([name]) => name.toLowerCase() !== 'npm_config_cache'),
			),
			npm_config_cache: cache,
		},
		shell: SHELL,
		windowsHide: true,
	})
}

function runNode(args: readonly string[], cwd: string): SpawnSyncReturns<string> {
	return spawnSync(process.execPath, [...args], { cwd, encoding: 'utf8', windowsHide: true })
}

// Node's own condition matching, read in declaration order.
function resolvePackageTarget(
	entry: unknown,
	conditions: readonly string[],
): TargetResolution | undefined {
	if (typeof entry === 'string') return { target: entry }
	if (isList(entry)) {
		for (const member of entry) {
			const resolved = resolvePackageTarget(member, conditions)
			if (resolved !== undefined && isPackageTarget(resolved.target)) return resolved
		}
		return undefined
	}
	if (!isRecord(entry)) return undefined
	for (const [condition, nested] of Object.entries(entry)) {
		if (condition !== 'default' && !conditions.includes(condition)) continue
		const resolved = resolvePackageTarget(nested, conditions)
		if (resolved !== undefined) return resolved
	}
	return undefined
}

// A flat entry, a condition-nested entry, and a fallback list all resolve through
// one walker. An entry may declare `types` beside `default` at its top level
// rather than inside `import`, so a fixed `entry.import.types` lookup is not
// equivalent to condition resolution.
function resolveTarget(entry: unknown, conditions: readonly string[]): string | undefined {
	return resolvePackageTarget(entry, conditions)?.target
}

// Whether a path is a physical file. TypeScript's file-existence check refuses a
// directory at the same spelling and continues to the outer package scope.
function matchesFile(path: string): boolean {
	try {
		return statSync(path).isFile()
	} catch {
		return false
	}
}

// TypeScript resolves a declaration target by accepting an existing declaration
// directly or by substituting beside a JavaScript target. A missing target leaves
// the containing condition or fallback list unresolved, so the walk continues.
function targetToDeclaration(target: string, installed: string): string | undefined {
	if (!isPackageTarget(target)) return undefined
	const declaration = target.endsWith('.cjs')
		? `${target.slice(0, -4)}.d.cts`
		: target.endsWith('.mjs')
			? `${target.slice(0, -4)}.d.mts`
			: target.endsWith('.js')
				? `${target.slice(0, -3)}.d.ts`
				: isDeclaration(target)
					? target
					: undefined
	return declaration !== undefined && matchesFile(join(installed, declaration))
		? declaration
		: undefined
}

// The declaration TypeScript resolves through one importing format's conditions.
// Condition objects keep manifest order, and arrays keep fallback order.
function resolveDeclaration(
	entry: unknown,
	conditions: readonly string[],
	installed: string,
): string | undefined {
	if (typeof entry === 'string') return targetToDeclaration(entry, installed)
	if (isList(entry)) {
		for (const member of entry) {
			const resolved = resolveDeclaration(member, conditions, installed)
			if (resolved !== undefined) return resolved
		}
		return undefined
	}
	if (!isRecord(entry)) return undefined
	for (const [condition, nested] of Object.entries(entry)) {
		if (condition !== 'default' && !conditions.includes(condition)) continue
		const resolved = resolveDeclaration(nested, conditions, installed)
		if (resolved !== undefined) return resolved
	}
	return undefined
}

// The nearest package scope that decides a `.d.ts` declaration's module format. A
// physical nested manifest starts a scope even when it omits `type` or cannot be
// parsed. A directory at that spelling is not a manifest, so the walk continues.
function readPackageType(
	installed: string,
	target: string,
	directory = dirname(join(installed, target)),
): unknown {
	const path = join(directory, 'package.json')
	if (matchesFile(path)) {
		try {
			const manifest = readJson(path)
			return isRecord(manifest) ? manifest.type : undefined
		} catch {
			return undefined
		}
	}
	if (directory === installed) return undefined
	const parent = dirname(directory)
	return parent === directory ? undefined : readPackageType(installed, target, parent)
}

function resolvesBrowser(entry: unknown): boolean {
	const module = resolveTarget(entry, RUNTIME_CONDITIONS.browser)
	if (module !== undefined && module.startsWith(BROWSER_OUTPUT)) return true
	if (module === undefined) return false
	const imported = resolveTarget(entry, RUNTIME_CONDITIONS.module)
	const required = resolveTarget(entry, RUNTIME_CONDITIONS.commonjs)
	return module !== imported && module !== required
}

// Whether the target selected by Node's CommonJS conditions is a module require can
// load. A JavaScript target takes its own nearest package scope. Native addons and
// extensionless targets have their own CommonJS handlers.
function resolvesCommonJS(entry: unknown, installed: string): boolean {
	const target = resolveTarget(entry, RUNTIME_CONDITIONS.commonjs)
	if (target === undefined) return false
	const name = target.slice(target.lastIndexOf('/') + 1)
	if (name.endsWith('.cjs')) return true
	if (name.endsWith('.mjs')) return false
	if (name.endsWith('.node')) return true
	if (!name.includes('.')) return true
	return name.endsWith('.js') && readPackageType(installed, target) !== 'module'
}

// Whether the declaration selected by a typed CommonJS consumer admits that entry.
// A `.d.cts` declaration admits and a `.d.mts` declaration refuses. A `.d.ts`
// declaration takes its own nearest package scope.
function declaresCommonJS(entry: unknown, installed: string): boolean {
	const declaration = resolveDeclaration(entry, DECLARATION_CONDITIONS.commonjs, installed)
	if (declaration === undefined) return false
	if (declaration.endsWith('.d.cts')) return true
	if (declaration.endsWith('.d.mts')) return false
	return declaration.endsWith('.d.ts') && readPackageType(installed, declaration) !== 'module'
}

// Every target an entry names under any condition. A fallback list omits members
// Node rejects during package-target validation, because no reader can take them.
function collectTargets(entry: unknown): readonly string[] {
	if (typeof entry === 'string') return [entry]
	if (isList(entry)) return entry.flatMap(collectTargets).filter(isPackageTarget)
	if (!isRecord(entry)) return []
	return Object.values(entry).flatMap((nested) => collectTargets(nested))
}

// Whether a target is a file a runtime loads for its names, which is what a
// declaration is owed for. The extension on the target's own file name decides it,
// and a name carrying no extension is code: `require` reads such a file through its
// JavaScript handler, so an extensionless target loads and publishes names. Node
// loads `.node` through its native-addon handler. Every other extension is an asset
// a consumer reads rather than imports — a stylesheet, a WebAssembly binary, the
// `"./package.json"` manifest pointer, and a declaration alike.
// The cost is an extensionless file published for a reader, such as a `LICENSE`:
// that target reports undeclared until it is given an extension or a declaration.
function isModule(target: string): boolean {
	const name = target.slice(target.lastIndexOf('/') + 1)
	const dot = name.lastIndexOf('.')
	if (name.endsWith(ADDON_EXTENSION)) return true
	return dot === -1 || MODULE_EXTENSIONS.includes(name.slice(dot))
}

// Whether a resolved target is a declaration rather than the JavaScript a
// `default` branch answers with when the entry declares no `types` condition.
function isDeclaration(target: string): boolean {
	return DECLARATION_EXTENSIONS.some((extension) => target.endsWith(extension))
}

// The declarations the Node module, Node CommonJS, and browser drives compare
// against. Each field uses the conditions of the TypeScript consumer paired with
// that runtime. A JavaScript target resolves through TypeScript's adjacent
// declaration substitution rather than standing in for the declaration itself.
function readDeclaration(
	entry: unknown,
	installed: string,
): {
	readonly module: string | undefined
	readonly commonjs: string | undefined
	readonly browser: string | undefined
} {
	return {
		module: resolveDeclaration(entry, DECLARATION_CONDITIONS.module, installed),
		commonjs: resolveDeclaration(entry, DECLARATION_CONDITIONS.commonjs, installed),
		browser: resolveDeclaration(entry, DECLARATION_CONDITIONS.browser, installed),
	}
}

// The entries one compile driver can resolve under its own conditions.
function selectEntries(entries: readonly Entry[], conditions: readonly string[]): readonly Entry[] {
	return entries.filter(
		(entry) =>
			resolveTarget(entry.mapping, conditions) !== undefined &&
			(!conditions.includes('require') || entry.loadable),
	)
}

// The compile drivers whose conditions reach one entry under one importing format.
// A driver that resolves no target for that entry compiles nothing, so a consumer
// written under it would report a resolution failure this package never made.
function selectDrivers(entry: Entry, format: Format): readonly Resolution[] {
	return RESOLUTIONS.filter(
		(driver) => selectEntries([entry], driver.conditions[format]).length > 0,
	)
}

// Requirable entries that declare CommonJS support but a typed CommonJS consumer
// cannot compile against. A default branch resolving under the require condition
// set makes no CommonJS claim.
function selectUntypable(entries: readonly Entry[], installed: string): readonly Entry[] {
	return entries.filter(
		(entry) =>
			entry.requirable &&
			isRecord(entry.mapping) &&
			Object.hasOwn(entry.mapping, 'require') &&
			!declaresCommonJS(entry.mapping, installed),
	)
}

// One surface comparison, written as the consumer module that proves it: the
// installed entry that consumer imports, the file extension fixing its importing
// format, the names a real runtime published off it, and the driver whose scratch
// project compiles it.
interface Surface {
	readonly entry: Entry
	readonly extension: string
	readonly published: readonly string[]
	readonly driver: Resolution
}

// A scratch project over named consumer modules, written beside them so their own
// resolution reaches the installed package. Nothing is emitted and no ambient types
// are pulled in, so what the check reads is the installed declarations alone.
function writeProject(
	stage: Pick<Stage, 'consumer'>,
	name: string,
	driver: Resolution,
	files: readonly string[],
): string {
	const path = join(stage.consumer, `tsconfig.${name}.json`)
	const project = {
		compilerOptions: {
			module: driver.module,
			moduleResolution: driver.resolution,
			noEmit: true,
			skipLibCheck: true,
			strict: true,
			target: 'esnext',
			types: [],
		},
		files: [...files],
	}
	writeFile(path, `${JSON.stringify(project, undefined, '\t')}\n`)
	return path
}

// The diagnostics the compiler this workspace installs reports for one scratch
// project. The compiler runs as a command, so nothing here reaches an API that
// moves between its majors, and the located lines it prints are the verdict rather
// than the exit code, which moves between them. A line carrying no location, a line
// naming the scratch project rather than a consumer module, and anything at all on
// the error stream are faults of this proof rather than of the package under proof,
// so each is raised where it happens instead of counted against the package.
function checkProject(stage: Pick<Stage, 'consumer'>, project: string): readonly string[] {
	const result = runNode(
		[DISTRIBUTION_COMPILER, '--noEmit', '--pretty', 'false', '-p', project],
		stage.consumer,
	)
	const refused = `${result.stderr ?? ''}`.trim()
	if (refused.length > 0) {
		throw new Error(`The consumer compiler wrote ${refused} to its error stream`)
	}
	const reported: string[] = []
	for (const line of `${result.stdout ?? ''}`.split(/\r\n|\n/u)) {
		if (line.trim().length === 0) continue
		const last = reported.at(-1)
		// An elaborated diagnostic prints its detail on indented lines under its own
		// first line, so each of those joins the diagnostic it elaborates.
		if (/^\s/u.test(line) && last !== undefined) {
			reported[reported.length - 1] = `${last} ${line.trim()}`
			continue
		}
		const located = DIAGNOSTIC_PATTERN.exec(line)?.[1]
		if (located === undefined) {
			throw new Error(`The consumer compiler reported ${line}, which names no location`)
		}
		if (resolve(stage.consumer, located) === project) {
			throw new Error(`The scratch project is itself at fault: ${line}`)
		}
		reported.push(line)
	}
	if (reported.length === 0 && result.status !== 0) {
		throw new Error(`The consumer compiler refused the project: ${readOutput(result)}`)
	}
	return reported
}

// One installed entry's published names checked against its own declarations by
// the compiler this workspace installs, in the direction each divergence surfaces
// under. The runtime's key list is written into the consumer as a literal, so the
// published side comes from a real process and the declared side from the
// declarations that process's package ships, and the two can disagree. A name the
// declarations carry and the runtime does not lands on `declared`. A name the
// runtime carries and the declarations do not, and a name the declarations publish
// as a type alone, land on `surfaced`: a variable widens into the type
// `declared` annotates, and only `surfaced` reads the literal's own keys back.
// Each names the member it is about, so the failure says which export moved.
function checkSurface(stage: Stage, surface: Surface): readonly string[] {
	const slug = surface.entry.subpath.replaceAll(/[^\w]+/gu, '-')
	const name = `surface.${surface.driver.label}${slug}.${surface.extension}`
	const module = `${name}`
	const keys = surface.published.map((key) => `${JSON.stringify(key)}: true`).join(', ')
	writeFile(
		join(stage.consumer, module),
		`import * as entry from ${JSON.stringify(surface.entry.specifier)}
const published = {${keys.length === 0 ? '' : ` ${keys} `}} as const
const declared: Record<keyof typeof entry, true> = published
const surfaced: Record<keyof typeof published, true> = declared
`,
	)
	const project = writeProject(stage, name, surface.driver, [`./${module}`])
	return checkProject(stage, project).map((line) => `${surface.driver.label}: ${line}`)
}

// One consumer module importing every installed entry, written where its own
// resolution finds the installed package.
function writeConsumerProbe(stage: Stage, path: string, specifiers: readonly string[]): void {
	const names: string[] = []
	const bindings: string[] = []
	for (const [index, specifier] of specifiers.entries()) {
		const binding = `entry${String(index)}`
		names.push(binding)
		bindings.push(`import * as ${binding} from ${JSON.stringify(specifier)}`)
	}
	const source = `${bindings.join('\n')}\nexport const surface = [${names.join(', ')}]\n`
	writeFile(join(stage.consumer, path), source)
}

// One consumer module taking the named values and types from one specifier under
// their own names, so a diagnostic names the import it refuses, with every value
// used so the compiler reads each one. A default import is the one name bound under
// an alias, because `default` cannot be a binding.
function writeImportProbe(
	provenance: Provenance,
	path: string,
	specifier: string,
	values: readonly string[],
	types: readonly string[],
): void {
	const source = JSON.stringify(specifier)
	const bound = values.map((name) => (name === 'default' ? 'provenanceDefault' : name))
	const lines = [
		`import * as provenanceEntry from ${source}`,
		...(values.length === 0
			? []
			: [
					`import { ${values.map((name) => (name === 'default' ? 'default as provenanceDefault' : name)).join(', ')} } from ${source}`,
				]),
		...(types.length === 0
			? []
			: [
					`import type { ${types.map((name) => (name === 'default' ? 'default as ProvenanceDefault' : name)).join(', ')} } from ${source}`,
				]),
		`export const surface = [${['provenanceEntry', ...bound].join(', ')}]`,
	]
	writeFile(join(provenance.consumer, path), `${lines.join('\n')}\n`)
}

// The runtime key set a real process reads off one installed entry under one
// condition. The driver is a file rather than an `--eval` string, so the specifier
// travels as an argument and nothing needs escaping.
function driveRuntime(
	stage: Pick<Stage, 'consumer'>,
	specifier: string,
	driver: string,
): readonly string[] {
	const result = runNode([join(stage.consumer, driver), specifier], stage.consumer)
	if (result.status !== 0) {
		throw new Error(`Loading ${specifier} from the consumer failed: ${readOutput(result)}`)
	}
	const published: unknown = JSON.parse(result.stdout)
	if (!isNames(published)) throw new Error(`The driver printed no name list for ${specifier}`)
	return published
}

// The one entry that asks its reader to install an optional peer, with the peer it names. The
// consumer carries no optional peer, so every other entry still loads without one.
const ENTRY_PEERS: ReadonlyMap<string, readonly string[]> = new Map([['./vue', ['vue']]])

// Links the optional peers of one entry beside the installed package and returns their paths.
function placePeers(stage: Pick<Stage, 'consumer'>, subpath: string): readonly string[] {
	return (ENTRY_PEERS.get(subpath) ?? []).map((name) => {
		const path = join(stage.consumer, 'node_modules', name)
		symlinkSync(
			join(ROOT, 'node_modules', name),
			path,
			process.platform === 'win32' ? 'junction' : 'dir',
		)
		return path
	})
}

const BROWSER_PAGE = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="UTF-8" />
		<title>Distribution</title>
	</head>
	<body>
		<script type="module" src="./main.js"></script>
	</body>
</html>
`

function readContentType(path: string): string {
	if (path.endsWith('.html')) return 'text/html'
	if (path.endsWith('.js')) return 'text/javascript'
	if (path.endsWith('.css')) return 'text/css'
	if (path.endsWith('.json') || path.endsWith('.map')) return 'application/json'
	return 'application/octet-stream'
}

// `resolveBrowser` answers with provider options and never reports absence: its
// last resort is a channel nothing verified. So the launch is attempted and its
// rejection classified, rather than probed for and ruled on.
function describeBrowser(options: PlaywrightProviderOptions): string {
	const endpoint = options.connectOptions?.wsEndpoint
	if (endpoint !== undefined) return `the browser server at ${endpoint}`
	const executable = options.launchOptions?.executablePath
	if (executable !== undefined) return `the executable at ${executable}`
	const channel = options.launchOptions?.channel
	if (channel !== undefined) return `the ${channel} channel`
	return 'the Chromium Playwright installed for itself'
}

async function launchBrowser(
	options: PlaywrightProviderOptions,
	context: TestContext,
): Promise<Browser> {
	const endpoint = options.connectOptions?.wsEndpoint
	return (
		endpoint !== undefined
			? chromium.connect(endpoint)
			: chromium.launch({ ...options.launchOptions, headless: true })
	).catch((error: unknown) => {
		const cause = `${describeBrowser(options)} was rejected: ${String(error)}`
		if (RELEASE) throw new Error(`The release gate requires a browser, and ${cause}`)
		return context.skip(`No browser launched. ${cause}`)
	})
}

// A consumer of one installed browser entry, bundled by the Vite toolchain this
// workspace already declares. Nothing is stubbed: the bundle resolves the installed
// package and its whole transitive graph as an application consuming it would.
async function bundleEntry(stage: Stage, entry: Entry): Promise<string> {
	const page = join(stage.consumer, 'pages', entry.subpath.replaceAll(/[^\w]+/gu, '-'))
	const specifier = JSON.stringify(entry.specifier)
	writeFile(join(page, 'index.html'), BROWSER_PAGE)
	writeFile(
		join(page, 'main.js'),
		`import * as entry from ${specifier}\nglobalThis.subject = Object.keys(entry).sort()\n`,
	)
	await build({
		base: './',
		build: { emptyOutDir: true, outDir: 'bundle' },
		configFile: false,
		logLevel: 'error',
		root: page,
		plugins: [
			{
				name: 'browser-graph-evidence',
				generateBundle() {
					const modules = Array.from(this.getModuleIds())
					this.emitFile({
						type: 'asset',
						fileName: 'browser-graph.json',
						source: JSON.stringify(
							modules.flatMap((id) => {
								const module = this.getModuleInfo(id)
								return [
									id,
									...(module?.importedIds ?? []),
									...(module?.dynamicallyImportedIds ?? []),
								]
							}),
						),
					})
				},
			},
		],
	})
	return join(page, 'bundle')
}

// One reading of a bundle loaded in a real browser over a loopback server. The page
// can use the clipboard, and a page error is raised rather than compared away.
async function drivePage<T>(
	browser: Browser,
	bundle: string,
	read: (page: Page) => Promise<T>,
): Promise<T> {
	const server = createServer((request, response) => {
		const asked = request.url === undefined || request.url === '/' ? '/index.html' : request.url
		const path = join(bundle, decodeURIComponent(asked))
		if (!path.startsWith(bundle) || !existsSync(path)) {
			response.writeHead(404)
			response.end()
			return
		}
		response.writeHead(200, { 'content-type': readContentType(path) })
		response.end(readFileSync(path))
	})
	try {
		await new Promise<void>((settle) => {
			server.listen(0, '127.0.0.1', settle)
		})
		const address = server.address()
		if (address === null || typeof address === 'string') {
			throw new Error('The bundle server bound no port')
		}
		const page = await browser.newPage({
			colorScheme: 'light',
			permissions: ['clipboard-read', 'clipboard-write'],
		})
		const failures: string[] = []
		page.on('pageerror', (error) => failures.push(String(error)))
		await page.goto(`http://127.0.0.1:${String(address.port)}/`, { waitUntil: 'load' })
		// A module that threw while loading names its own error here, ahead of a reading
		// that would time out on the page it left unbuilt.
		if (failures.length > 0) throw new Error(`The bundle raised ${failures.join(' | ')}`)
		const reading = await read(page)
		if (failures.length > 0) throw new Error(`The bundle raised ${failures.join(' | ')}`)
		return reading
	} finally {
		server.close()
	}
}

// The key set the bundled module publishes in a real browser. A module that never
// evaluated publishes nothing.
async function readBrowserExports(browser: Browser, bundle: string): Promise<readonly string[]> {
	const published = await drivePage<unknown>(browser, bundle, (page) =>
		page.evaluate('globalThis.subject'),
	)
	if (!isNames(published)) throw new Error('The bundled module published no name list')
	return published
}

// Pack this workspace, install the archive into an isolated consumer, and read the
// published surface back off the installed tree. Every later claim reads this
// result, so a failure here is raised where it happens rather than once per entry.
function buildStage(): Stage {
	const packed = join(SCRATCH, 'packed')
	const consumer = join(SCRATCH, 'consumer')
	mkdirSync(packed, { recursive: true })
	const pack = runNpm(['pack', '--ignore-scripts', '--pack-destination', packed], ROOT)
	if (pack.status !== 0) throw new Error(`npm pack refused this workspace: ${readOutput(pack)}`)
	const archives = readdirSync(packed).filter((name) => name.endsWith('.tgz'))
	const archive = archives[0]
	if (archives.length !== 1 || archive === undefined) {
		throw new Error(`npm pack wrote no single archive: ${archives.join(', ')}`)
	}
	writeFile(join(consumer, 'package.json'), CONSUMER_MANIFEST)
	writeFile(join(consumer, ESM_DRIVER), ESM_DRIVER_SOURCE)
	writeFile(join(consumer, CJS_DRIVER), CJS_DRIVER_SOURCE)
	const install = runNpm(
		['install', '--ignore-scripts', '--no-audit', '--no-fund', join(packed, archive)],
		consumer,
	)
	if (install.status !== 0) {
		throw new Error(`Installing the packed archive failed: ${readOutput(install)}`)
	}
	const name = readManifestName(join(ROOT, 'package.json'))
	const installed = join(consumer, 'node_modules', ...name.split('/'))
	const manifest = readJson(join(installed, 'package.json'))
	if (!isRecord(manifest) || !isRecord(manifest.exports)) {
		throw new Error('The installed manifest publishes no exports map')
	}
	const entries: Entry[] = []
	const targets: string[] = []
	const subpaths: string[] = []
	const undeclared: string[] = []
	const excluded: string[] = []
	for (const [subpath, entry] of Object.entries(manifest.exports)) {
		const files = collectTargets(entry)
		targets.push(...files)
		subpaths.push(subpath)
		const declaration = readDeclaration(entry, installed)
		// A subpath resolving no declaration is partitioned rather than dropped. It is a
		// defect when a runtime loads one of its targets for names, because a consumer
		// importing it compiles against nothing under `node16`. It is an excluded
		// publication otherwise: the `"./package.json"` manifest pointer and a stylesheet
		// are published for a reader rather than an importer.
		if (
			declaration.module === undefined &&
			declaration.commonjs === undefined &&
			declaration.browser === undefined
		) {
			if (files.some(isModule)) undeclared.push(subpath)
			else excluded.push(subpath)
			continue
		}
		const importTarget = resolveTarget(entry, RUNTIME_CONDITIONS.module)
		const requireTarget = resolveTarget(entry, RUNTIME_CONDITIONS.commonjs)
		const browserTarget = resolveTarget(entry, RUNTIME_CONDITIONS.browser)
		const browsable = resolvesBrowser(entry)
		const shadowed = browsable && requireTarget === browserTarget
		const requirable = requireTarget !== undefined && !shadowed
		const loadable = requirable && resolvesCommonJS(entry, installed)
		entries.push({
			subpath,
			specifier: subpath === '.' ? name : `${name}${subpath.slice(1)}`,
			mapping: entry,
			declaration: {
				importable: declaration.module !== undefined,
				requirable: declaration.commonjs !== undefined,
				browsable: declaration.browser !== undefined,
			},
			browsable,
			importable: importTarget !== undefined && !(browsable && importTarget === browserTarget),
			requirable,
			loadable,
		})
	}
	return { consumer, installed, archives, entries, subpaths, undeclared, excluded, targets }
}

// Install this workspace's declared ranges of the provenance packages from the
// registry into a consumer of their own, through a cache that starts empty, so the
// install reads nothing this workspace or the staged consumer already fetched. No
// range crosses the command line: npm reads each from the consumer manifest.
function buildProvenance(): Provenance {
	const consumer = join(SCRATCH, 'provenance')
	const manifest = readJson(join(ROOT, 'package.json'))
	const declared = isRecord(manifest)
		? {
				...(isRecord(manifest.dependencies) ? manifest.dependencies : {}),
				...(isRecord(manifest.devDependencies) ? manifest.devDependencies : {}),
			}
		: {}
	const dependencies = Object.fromEntries(
		PROVENANCE_PACKAGES.map((name) => {
			const range = declared[name]
			if (!isString(range)) throw new Error(`This workspace declares no range for ${name}`)
			return [name, range]
		}),
	)
	const consumerManifest = {
		name: 'distribution-provenance',
		private: true,
		type: 'module',
		dependencies,
	}
	writeFile(
		join(consumer, 'package.json'),
		`${JSON.stringify(consumerManifest, undefined, '\t')}\n`,
	)
	writeFile(join(consumer, ESM_DRIVER), ESM_DRIVER_SOURCE)
	const cache = join(SCRATCH, 'provenance-cache')
	const install = runNpm(
		['install', '--ignore-scripts', '--no-audit', '--no-fund'],
		consumer,
		cache,
	)
	if (install.status !== 0) {
		throw new Error(
			`Installing the provenance packages from the registry failed: ${readOutput(install)}`,
		)
	}
	return { consumer, installed: join(consumer, 'node_modules'), cache }
}

const SCRATCH = mkdtempSync(join(tmpdir(), 'distribution-'))
const CACHE = requireValue(mkdirSync(join(SCRATCH, 'cache'), { recursive: true }))
const PING_RESULT = runNpm(PING, ROOT)
const PING_REASON = describePingReason(PING_RESULT)

function describePingReason(result: SpawnSyncReturns<string>): string {
	if (result.status === null)
		return `\`npm ping\` failed: ${result.error?.message ?? result.signal}`
	const lines = result.stderr?.split(/\r\n|\n/u) ?? []
	const line =
		lines.find((text) => /^npm (error|ERR!)/u.test(text)) ??
		lines.find((text) => text.trim().length > 0) ??
		'stderr was empty'
	return `\`npm ping\` exited ${result.status}: ${line}`
}

// Installing the packed archive or the provenance packages reads the registry, so an
// unreachable registry leaves nothing to measure. Under release that is the gate
// failing; anywhere else the suite skips and names the mechanism it wanted.
//
// A module that throws while loading never reaches the `afterAll` it registered,
// so every throw here removes the scratch tree on its way out.
function openConsumer<T>(install: () => T): T | undefined {
	try {
		if (PING_RESULT.status !== 0) {
			if (!RELEASE) return undefined
			throw new Error(`The release gate requires a reachable npm registry: ${PING_REASON}`)
		}
		return install()
	} catch (error) {
		removeTree(SCRATCH)
		throw error
	}
}

// An installed consumer, or a skip naming what the run could not reach. `it.skipIf`
// carries no reason, so the gate sits here where the test context can state one.
function requireConsumer<T>(consumer: T | undefined, context: TestContext): T {
	if (consumer === undefined) {
		return context.skip(`${PING_REASON}, so nothing was installed`)
	}
	return consumer
}

describe('distribution', () => {
	// The scratch tree holds the npm cache, the packed archive, and the installed
	// consumer, so its removal is registered before the first install can throw.
	afterAll(() => {
		removeTree(SCRATCH)
	})
	const STAGE = openConsumer(buildStage)
	const PROVENANCE = openConsumer(buildProvenance)

	describe('packed Bootstrap Sass', () => {
		it('builds the bare drop-in export through Vite from a packed consumer [requires the registry]', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const entry = join(stage.consumer, 'dropin.scss')
			writeFileSync(entry, "@use '@orkestrel/veneer/bootstrap/scss' with ($layered: false);")
			const result = await build({
				configFile: false,
				root: stage.consumer,
				logLevel: 'silent',
				build: { write: false, minify: false, cssMinify: false, rollupOptions: { input: entry } },
			})
			if (Array.isArray(result) || !('output' in result)) throw new Error('Expected one Vite build')
			const asset = result.output.find(
				(output) => output.type === 'asset' && output.fileName.endsWith('.css'),
			)
			if (asset === undefined || asset.type !== 'asset' || typeof asset.source !== 'string')
				throw new Error('Expected CSS output')
			const bundled = readFileSync(
				createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
				'utf8',
			)
			expect(asset.source).not.toContain('@layer')
			expect(roundTrip(asset.source)).toBe(roundTrip(bundled))
		})
		it('compiles the drop-in export through a package importer [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const specifier = `${readManifestName(join(stage.installed, 'package.json'))}/bootstrap/scss`
			const compiled = compileString(`@use 'pkg:${specifier}' with ($layered: false);`, {
				importers: [new NodePackageImporter(stage.consumer)],
			}).css
			expect(compiled).not.toContain('@layer')
			const bundled = readFileSync(
				createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
				'utf8',
			)
			expect(roundTrip(compiled)).toBe(roundTrip(bundled))
			expect(() =>
				compileString(`@use '${specifier}' with ($layered: false);`, {
					loadPaths: [join(stage.consumer, 'node_modules')],
				}),
			).toThrow("Can't find stylesheet")
		})
	})

	describe('packed styles Sass', () => {
		it.for(sassModules)(
			'reaches the packed Sass module $route',
			({ route, target, emits }, context) => {
				const stage = requireConsumer(STAGE, context)
				const compiled = compileString(`@use 'pkg:@orkestrel/veneer/${route}';`, {
					importers: [new NodePackageImporter(stage.consumer)],
				})
				expect(compiled.loadedUrls.map((url) => realpathSync.native(fileURLToPath(url)))).toContain(
					realpathSync.native(join(stage.installed, target)),
				)
				expect(compiled.css.length > 0).toBe(emits)
				expect(() =>
					compileString(`@use 'pkg:@orkestrel/veneer/${route}/absent';`, {
						importers: [new NodePackageImporter(stage.consumer)],
					}),
				).toThrow("Can't find stylesheet")
			},
		)

		it('compiles every sheet route with /scss after it, and refuses the bare route as an import of a TypeScript module with TS2882', (context) => {
			const stage = requireConsumer(STAGE, context)
			const routes = stage.excluded
				.filter((subpath) => !/scss|\.json$/u.test(subpath))
				.map((subpath) => `@orkestrel/veneer${subpath.slice(1)}`)
			expect(routes).toEqual([
				'@orkestrel/veneer/bootstrap',
				'@orkestrel/veneer/styles',
				'@orkestrel/veneer/styles/themes',
				'@orkestrel/veneer/onehalf',
				'@orkestrel/veneer/highcontrast',
			])
			for (const [index, route] of routes.entries()) {
				const compiled = compileString(`@use 'pkg:${route}/scss';`, {
					importers: [new NodePackageImporter(stage.consumer)],
				})
				expect(compiled.css.length).toBeGreaterThan(0)
				writeFile(join(stage.consumer, 'sheets', `sheet-${index}.ts`), `import '${route}'\n`)
			}
			// Control: the script entry of the same package, which the compiler takes.
			writeFile(join(stage.consumer, 'sheets', 'script.ts'), "import '@orkestrel/veneer/browser'\n")
			const project = writeProject(stage, 'sheets', BROWSER_DRIVER, [
				...routes.map((_route, index) => `./sheets/sheet-${index}.ts`),
				'./sheets/script.ts',
			])
			expect(checkProject(stage, project)).toEqual(
				routes.map((route, index) =>
					expect.stringMatching(new RegExp(`sheet-${index}\\.ts.*TS2882.*'${route}'`, 'u')),
				),
			)
		})

		it('builds the documented bare Sass module through Vite', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const entry = join(stage.consumer, 'meter.scss')
			writeFileSync(
				entry,
				"@use '@orkestrel/veneer/styles/scss/mixins' as veneer;\n.custom-meter { background: veneer.meter-fill(success, true); }",
			)
			const result = await build({
				configFile: false,
				root: stage.consumer,
				logLevel: 'silent',
				build: { write: false, minify: false, cssMinify: false, rollupOptions: { input: entry } },
			})
			if (Array.isArray(result) || !('output' in result)) throw new Error('Expected one Vite build')
			const asset = result.output.find(
				(output) => output.type === 'asset' && output.fileName.endsWith('.css'),
			)
			if (asset === undefined || asset.type !== 'asset' || typeof asset.source !== 'string')
				throw new Error('Expected CSS output')
			expect(roundTrip(asset.source)).toBe(
				roundTrip('.custom-meter { background: var(--bs-success); }'),
			)
		})

		// Sass's Windows package importer folds path casing while relative imports retain it.
		// The guide scopes this canonical-URL limitation to Windows; other hosts cannot prove it.
		it.runIf(process.platform === 'win32')(
			'retains the documented Windows packed mixins limitation',
			(context) => {
				const stage = requireConsumer(STAGE, context)
				const compiled = compileString(
					"@use 'pkg:@orkestrel/veneer/bootstrap/scss/mixins' with ($layered: false);\n@use 'pkg:@orkestrel/veneer/bootstrap/scss/utilities';",
					{
						importers: [new NodePackageImporter(stage.consumer)],
					},
				)
				expect(compiled.css.includes('@layer bootstrap')).toBe(true)
				expect(
					compiled.loadedUrls.filter((url) => url.pathname.endsWith('/bootstrap/_mixins.scss')),
				).toHaveLength(2)
			},
		)

		// The same Windows importer casing split loads drag through two canonical URLs.
		it.runIf(process.platform === 'win32')(
			'retains the documented Windows packed drag limitation',
			(context) => {
				const stage = requireConsumer(STAGE, context)
				const compiled = compileString(
					"@use 'pkg:@orkestrel/veneer/styles/scss/composables/drag';\n@use 'pkg:@orkestrel/veneer/styles/scss';",
					{
						importers: [new NodePackageImporter(stage.consumer)],
					},
				)
				const rules = Array.from(compiled.css.matchAll(/\[data-vn-drag\]\s*\{/gu))
				expect(rules).toHaveLength(2)
				expect(
					compiled.loadedUrls.filter((url) => url.pathname.endsWith('/composables/_drag.scss')),
				).toHaveLength(2)
			},
		)

		it('compiles the styles Sass export through a package importer [requires the registry]', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const { default: maps } = await import('./fixtures/bootstrap/maps.json')
			const compiled = compileString("@use 'pkg:@orkestrel/veneer/styles/scss';", {
				importers: [new NodePackageImporter(stage.consumer)],
			}).css
			const rules = [...compiled.matchAll(/([^{}]+)\{\s*--vn-drag-color:\s*([^;]+);/gu)].map(
				(match) => ({
					selectors: (match[1] ?? '')
						.trim()
						.split(',')
						.map((selector) => selector.trim().replace(/\s+/gu, ' ')),
					value: match[2],
				}),
			)
			expect(Array.from(compiled.matchAll(/\[data-vn-drag\]\s*\{/gu))).toHaveLength(1)
			expect(rules).toEqual(
				maps['theme-colors'].keys.map((key, index) => ({
					selectors: [
						'[data-vn-drag].drag-' + key,
						'[data-vn-drag].drag-' + key + ' > [data-bs-theme]',
					],
					value: maps['theme-colors-text'].values[index],
				})),
			)
			expect(compiled).toContain('--vn-btn-primary-hover-bg: #0b5ed7;')
		})
		it('compiles the themes Sass export through a package importer with no color rule [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const compiled = compileString("@use 'pkg:@orkestrel/veneer/styles/themes/scss';", {
				importers: [new NodePackageImporter(stage.consumer)],
			}).css
			expect(compiled).toContain("@scope ([data-vn-theme='default']) to ([data-vn-theme])")
			expect(compiled).not.toContain("@scope ([data-vn-theme='onehalf'])")
			expect(compiled).not.toContain("@scope ([data-vn-theme='highcontrast'])")
			expect(compiled).not.toContain('onehalf-light')
			expect(compiled).not.toContain(':root')
			expect(compiled).not.toContain('--vn-drag-color')
		})
		it('compiles the One Half Sass export through a package importer with no color rule [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const compiled = compileString("@use 'pkg:@orkestrel/veneer/onehalf/scss';", {
				importers: [new NodePackageImporter(stage.consumer)],
			}).css
			expect(compiled).toContain("@scope ([data-vn-theme='onehalf']) to ([data-vn-theme])")
			expect(compiled).not.toContain("@scope ([data-vn-theme='default'])")
			expect(compiled).not.toContain("@scope ([data-vn-theme='highcontrast'])")
			expect(compiled).not.toContain(':root')
			expect(compiled).not.toContain('--vn-drag-color')
		})
		it('compiles the High contrast Sass export through a package importer with no color rule [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const compiled = compileString("@use 'pkg:@orkestrel/veneer/highcontrast/scss';", {
				importers: [new NodePackageImporter(stage.consumer)],
			}).css
			expect(compiled).toContain("@scope ([data-vn-theme='highcontrast']) to ([data-vn-theme])")
			expect(compiled).not.toContain("@scope ([data-vn-theme='default'])")
			expect(compiled).not.toContain("@scope ([data-vn-theme='onehalf'])")
			expect(compiled).not.toContain(':root')
			expect(compiled).not.toContain('--vn-drag-color')
		})
	})

	describe('distribution classifiers', () => {
		it('classifies synthetic export mappings without a registry stage', () => {
			const root = join(SCRATCH, 'classifiers')
			writeFile(
				join(root, 'package.json'),
				JSON.stringify({
					type: 'commonjs',
					exports: {
						condition: { browser: './b.js', default: './n.js' },
						convention: { default: './dist/src/browser/index.js' },
						universal: { default: './shared.js' },
						'import-shared': {
							browser: './shared.mjs',
							import: './shared.mjs',
							default: './node.js',
						},
						'require-shared': {
							browser: './shared.cjs',
							require: './shared.cjs',
							default: './node.js',
						},
						node: { node: './node.js', default: './node.js' },
						silent: { 'module-sync': './x.cjs', import: './x.mjs' },
						module: { require: './x.mjs' },
						'nested-module': { require: './module/x.js' },
						'nested-commonjs': { require: './commonjs/x.js' },
						esm: { import: './x.mjs' },
					},
				}),
			)
			writeFile(join(root, 'module/package.json'), '{ "type": "module" }\n')
			writeFile(join(root, 'commonjs/package.json'), '{ "type": "commonjs" }\n')
			const manifest = readJson(join(root, 'package.json'))
			if (!isRecord(manifest) || !isRecord(manifest.exports)) {
				throw new Error('The classifier fixture declares no exports map')
			}
			const mappings = manifest.exports
			expect({
				condition: resolvesBrowser(mappings.condition),
				convention: resolvesBrowser(mappings.convention),
				universal: resolvesBrowser(mappings.universal),
				import: resolvesBrowser(mappings['import-shared']),
				require: resolvesBrowser(mappings['require-shared']),
				node: resolvesBrowser(mappings.node),
			}).toStrictEqual({
				condition: true,
				convention: true,
				universal: false,
				import: false,
				require: false,
				node: false,
			})
			expect({
				silent: resolvesCommonJS(mappings.silent, root),
				module: resolvesCommonJS(mappings.module, root),
				nestedModule: resolvesCommonJS(mappings['nested-module'], root),
				nestedCommonJS: resolvesCommonJS(mappings['nested-commonjs'], root),
				esm: resolvesCommonJS(mappings.esm, root),
			}).toStrictEqual({
				silent: true,
				module: false,
				nestedModule: false,
				nestedCommonJS: true,
				esm: false,
			})
		})
	})

	describe('source browser consumer', () => {
		it('keeps the explicit Bootstrap collection and drops it from a bare scope', async () => {
			const factories = JSON.stringify(join(ROOT, 'src/browser/index.ts').replaceAll('\\', '/'))
			const bundles: string[] = []
			for (const factory of ['createBootstrapPlugins', 'createBootstrapModal', 'createVeneer']) {
				const entry = join(SCRATCH, `${factory}.js`)
				writeFileSync(entry, `import { ${factory} } from ${factories}\nconsole.log(${factory})\n`)
				const result = await build({
					configFile: false,
					root: ROOT,
					logLevel: 'silent',
					resolve: { alias: { '@src/core': join(ROOT, 'src/core/index.ts') } },
					build: { write: false, minify: false, rollupOptions: { input: entry } },
				})
				if (Array.isArray(result) || !('output' in result))
					throw new Error('Expected one Vite build')
				bundles.push(
					result.output
						.filter((output) => output.type === 'chunk')
						.map((output) => output.code)
						.join('\n'),
				)
			}
			const [collection, modal, veneer] = bundles
			if (collection === undefined || modal === undefined || veneer === undefined)
				throw new Error('Expected all consumer bundles')
			for (const name of [
				'Alert',
				'Button',
				'Carousel',
				'Collapse',
				'Dropdown',
				'Modal',
				'Offcanvas',
				'Popover',
				'Scrollspy',
				'Tab',
				'Toast',
				'Tooltip',
			])
				expect.soft(collection).toContain(`function createBootstrap${name}Plugin(`)
			expect.soft(collection).toContain('function createBootstrapPlugins(')
			expect(veneer).toContain('function createVeneer(')
			expect(veneer).not.toContain('function createBootstrapPlugins(')
			expect.soft(modal).toContain('function createBootstrapModalPlugin(')
			for (const name of [
				'BootstrapAlert',
				'BootstrapButton',
				'BootstrapCarousel',
				'BootstrapCollapse',
				'BootstrapDropdown',
				'BootstrapOffcanvas',
				'BootstrapTooltip',
				'BootstrapPopover',
				'BootstrapScrollspy',
				'BootstrapTab',
				'BootstrapToast',
			]) {
				const declaration = new RegExp(
					'\\b(?:class\\s+' + name + '\\b|' + name + '\\s*=\\s*class\\b)',
					'u',
				)
				expect.soft(collection, name + ' control').toMatch(declaration)
				expect.soft(modal, name + ' excluded').not.toMatch(declaration)
				expect.soft(veneer, name + ' excluded from bare scope').not.toMatch(declaration)
			}
			expect
				.soft(
					modal.includes('function createBootstrapTooltipPlugin('),
					'createModal keeps the tooltip plugin',
				)
				.toBe(false)
			expect
				.soft(
					modal.includes('function createBootstrapPlugins('),
					'createModal keeps the collection',
				)
				.toBe(false)
		})
	})

	describe('installed package consumer', () => {
		it('reads every collaborator getter through the packed interfaces', (context) => {
			const stage = requireConsumer(STAGE, context)
			const names = Array.from(
				new Set(
					browserConsumer.getters.flatMap(([owner, , type]) => [
						owner,
						...Array.from((type ?? '').matchAll(/\b\w+Interface\b/gu), (match) => match[0]),
					]),
				),
			).join(', ')
			const source = [
				`import type { ${names} } from '@orkestrel/veneer/browser'`,
				...browserConsumer.getters.map(
					([owner, property, type], index) =>
						`declare const owner${index}: ${owner}\nconst value${index}: ${type} = owner${index}.${property}`,
				),
			].join('\n')
			writeFile(join(stage.consumer, 'getters.ts'), source)
			const project = writeProject(stage, 'getters', BROWSER_DRIVER, ['./getters.ts'])
			expect(checkProject(stage, project)).toEqual([])
			writeFile(join(stage.consumer, 'getters.ts'), `${source}\nowner0.backdrop = value0\n`)
			const refused = checkProject(stage, project)
			expect(refused).toHaveLength(1)
			expect(refused[0]).toContain(
				"TS2540: Cannot assign to 'backdrop' because it is a read-only property",
			)
		})

		it('constructs the documented support classes from the packed browser entry [requires a browser]', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const guide = readFileSync(join(ROOT, 'guides/veneer.md'), 'utf8')
			const source = /### Construct support classes\r?\n[\s\S]*?```ts\r?\n([\s\S]*?)\r?\n```/u.exec(
				guide,
			)?.[1]
			if (source === undefined) throw new Error('Expected the direct support construction fence')
			const entry = join(stage.consumer, 'supports.ts')
			writeFile(entry, source)
			const project = writeProject(stage, 'supports', BROWSER_DRIVER, ['./supports.ts'])
			expect(checkProject(stage, project)).toEqual([])
			writeFile(entry, `${source}\nnew BootstrapTrap(document)\n`)
			const refused = checkProject(stage, project)
			expect(refused).toHaveLength(1)
			expect(refused[0]).toContain('Document')
			expect(refused[0]).toContain('HTMLElement')
			writeFile(
				entry,
				`${source}\nglobalThis.subject = Object.values(supports).map((support) => support.constructor.name)\n`,
			)
			const page = join(stage.consumer, 'support-page')
			writeFile(join(page, 'index.html'), '<script type="module" src="../supports.ts"></script>')
			await build({
				configFile: false,
				root: page,
				logLevel: 'silent',
				build: { outDir: 'bundle', minify: false },
			})
			const browser = await launchBrowser(
				resolveBrowser(resolvePinnedBrowser(), process.platform, process.env),
				context,
			)
			try {
				expect(await readBrowserExports(browser, join(page, 'bundle'))).toEqual(
					browserConsumer.supports,
				)
			} finally {
				await browser.close()
			}
		})

		it('builds the documented common page from the packed browser entry and answers a press of each part [requires a browser]', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const guide = readFileSync(join(ROOT, 'guides/veneer.md'), 'utf8')
			const fences =
				/### Build a common page\r?\n[\s\S]*?```text\r?\n([\s\S]*?)\r?\n```[\s\S]*?```ts\r?\n([\s\S]*?)\r?\n```/u.exec(
					guide,
				)
			const markup = fences?.[1]
			const source = fences?.[2]
			if (markup === undefined || source === undefined)
				throw new Error('Expected the common page markup and module fences')
			const entry = join(stage.consumer, 'common.ts')
			const project = writeProject(stage, 'common', BROWSER_DRIVER, ['./common.ts'])
			writeFile(entry, `${source}\ncreateVeneerConfirm(renew, { describe: 'Renew' })\n`)
			const refused = checkProject(stage, project)
			expect(refused).toHaveLength(1)
			expect(refused[0]).toContain("TS2322: Type 'string' is not assignable to type '(button")
			writeFile(entry, source)
			expect(checkProject(stage, project)).toEqual([])
			const root = join(stage.consumer, 'common-page')
			writeFile(
				join(root, 'index.html'),
				`<!doctype html>\n<html lang="en">\n<head><title>Berth 7</title></head>\n<body>\n${markup}\n<script type="module" src="../common.ts"></script>\n</body>\n</html>\n`,
			)
			await build({
				configFile: false,
				root,
				logLevel: 'silent',
				build: { outDir: 'bundle', minify: false },
			})
			const browser = await launchBrowser(
				resolveBrowser(resolvePinnedBrowser(), process.platform, process.env),
				context,
			)
			try {
				const reading = await drivePage(browser, join(root, 'bundle'), async (page) => {
					page.setDefaultTimeout(5000)
					const vessel = page.locator('#vessel')
					const renew = page.locator('#renew')
					const code = page.locator('#code')
					const theme = page.locator('html')
					const rest = {
						invalid: await page.locator('#vessel.is-invalid').count(),
						armed: await renew.getAttribute('data-vn-armed'),
						code: await code.textContent(),
						theme: await theme.getAttribute('data-bs-theme'),
						rows: await page.locator('tbody td:first-child').allTextContents(),
					}
					await page.locator('#save').click()
					const refusal = {
						invalid: await page.locator('#vessel.is-invalid').count(),
						feedback: await page.locator('#vessel-feedback').textContent(),
						saved: await page.locator('#saved').textContent(),
					}
					await vessel.fill('Marigold')
					await page.locator('#save').click()
					const accepted = {
						invalid: await page.locator('#vessel.is-invalid').count(),
						saved: await page.locator('#saved').textContent(),
						stored: await page.evaluate<unknown>("localStorage.getItem('vessel')"),
					}
					await page.locator('#copy').click()
					await page.locator('output[for="copy"]:text-is("Copied")').waitFor({ state: 'attached' })
					const copied = await page.evaluate<unknown>('navigator.clipboard.readText()')
					await renew.click()
					const armed = {
						armed: await renew.getAttribute('data-vn-armed'),
						fill: await renew.getAttribute('class'),
						label: (await renew.textContent())?.trim(),
						status: await page.locator('#renewed').textContent(),
						code: await code.textContent(),
					}
					await renew.click()
					const renewed = {
						armed: await renew.getAttribute('data-vn-armed'),
						fill: await renew.getAttribute('class'),
						status: await page.locator('#renewed').textContent(),
						code: await code.textContent(),
					}
					await page.locator('[data-table-sort="depth"]').click()
					await page.locator('th[aria-sort="ascending"]').waitFor()
					const rows = await page.locator('tbody td:first-child').allTextContents()
					await page.locator('#dark').click()
					return {
						rest,
						refusal,
						accepted,
						copied,
						armed,
						renewed,
						rows,
						theme: await theme.getAttribute('data-bs-theme'),
					}
				})
				expect(reading).toEqual({
					rest: {
						invalid: 0,
						armed: null,
						code: '7f3a21c9',
						theme: 'light',
						rows: ['Morning high', 'Midday low'],
					},
					refusal: { invalid: 1, feedback: expect.stringMatching(/\S/u), saved: '' },
					accepted: { invalid: 0, saved: 'Booking saved.', stored: 'Marigold' },
					copied: '7f3a21c9',
					armed: {
						armed: '',
						fill: 'btn btn-danger',
						label: 'Renew',
						status: 'Press Renew again to replace the gate code.',
						code: '7f3a21c9',
					},
					renewed: {
						armed: null,
						fill: 'btn btn-outline-danger',
						status: 'Gate code renewed.',
						code: expect.stringMatching(/^[0-9a-f]{8}$/u),
					},
					rows: ['Midday low', 'Morning high'],
					theme: 'dark',
				})
				expect(reading.renewed.code).not.toBe(reading.rest.code)
			} finally {
				await browser.close()
			}
		})

		it('packs the enterprise-veneer skill with every file its Load table routes to', (context) => {
			const stage = requireConsumer(STAGE, context)
			const packed = readSkill(stage.installed)
			expect(packed).toEqual(SKILL)
			expect(existsSync(join(stage.installed, 'skills/enterprise-veneer/agents/openai.yaml'))).toBe(
				true,
			)
			const main = requireValue(packed['SKILL.md'])
			const row = main.split('\n').find((line) => /^\|.*`references\/proof\.md`/u.test(line))
			// Control: a route beside the real ones, whose file no archive holds.
			const planted = main.replace(
				requireValue(row),
				(line) => `${line}\n${line.replaceAll('proof.md', 'planted.md')}`,
			)
			const routes = readSkillRoutes(planted)
			expect(routes.filter((file) => packed[file] === undefined)).toEqual(['references/planted.md'])
			// The main file holds the table, so it is the one file that no row names.
			expect(Object.keys(packed).filter((file) => !routes.includes(file))).toEqual(['SKILL.md'])
		})

		it("compiles every ts fence of the skill against the packed package and matches each card's options and events to its types", (context) => {
			const stage = requireConsumer(STAGE, context)
			const declarations = readFileSync(
				join(stage.installed, 'dist/src/browser/index.d.ts'),
				'utf8',
			)
			const cards = Object.entries(SKILL).flatMap(([path, text]) => readSkillCards(path, text))
			const calendar = requireValue(cards.find(({ engine }) => engine === 'VeneerCalendar'))
			const fences = Object.entries(SKILL).flatMap(([path, text]) =>
				readSkillFences(text)
					.filter(({ language }) => language === 'ts')
					.map(({ code }, index) => [`${basename(path, '.md')}-${index}.ts`, code] as const),
			)
			expect(fences.length).toBeGreaterThan(0)
			const modules = [
				...fences,
				// Control: a fence that imports a name the package lacks.
				[
					'planted-fence.ts',
					"import { createVeneerMood } from '@orkestrel/veneer/browser'\ncreateVeneerMood()\n",
				] as const,
				...[
					...cards.map((card) => [`${card.engine}.ts`, card] as const),
					// Control: a card with one option removed, and one with an option added.
					['planted-removed.ts', { ...calendar, options: calendar.options.slice(1) }] as const,
					['planted-added.ts', { ...calendar, options: [...calendar.options, 'mood'] }] as const,
					['planted-event.ts', { ...calendar, events: [...calendar.events, 'mood'] }] as const,
					['planted-member.ts', { ...calendar, members: calendar.members.slice(1) }] as const,
				].map(
					([name, card]) =>
						[
							name,
							buildSkillNames(card, declarations)
								.map(({ code }) => code)
								.join('\n'),
						] as const,
				),
			]
			for (const [name, code] of modules) {
				writeFile(join(stage.consumer, 'skill', name), `${code}\nexport {}\n`)
			}
			const project = writeProject(
				stage,
				'skill',
				BROWSER_DRIVER,
				modules.map(([name]) => `./skill/${name}`),
			)
			// The Vue card asks its reader to install the optional peer, so the peer stands beside the
			// package while its fences compile, and leaves for the cases that follow.
			const peer = join(stage.consumer, 'node_modules', 'vue')
			expect(existsSync(peer)).toBe(false)
			symlinkSync(
				join(ROOT, 'node_modules', 'vue'),
				peer,
				process.platform === 'win32' ? 'junction' : 'dir',
			)
			onTestFinished(() => rmSync(peer))
			expect(checkProject(stage, project)).toEqual([
				expect.stringMatching(/planted-added\.ts.*"mood".* does not exist in .*Options/u),
				expect.stringMatching(/planted-event\.ts.*"mood".* does not exist in .*EventMap/u),
				expect.stringMatching(/planted-fence\.ts.*createVeneerMood/u),
				expect.stringMatching(/planted-member\.ts.*'value' is missing/u),
				expect.stringMatching(/planted-removed\.ts.*'month' is missing/u),
			])
		})

		it("mounts each engine card's markup from the packed browser entry, constructs the engine, and destroys it, beside a planted card without its host part [requires a browser]", async (context) => {
			const stage = requireConsumer(STAGE, context)
			const cards = Object.entries(SKILL)
				.flatMap(([path, text]) => readSkillCards(path, text))
				.map((card) => {
					const create = requireValue(card.fields.Create)
					const calls = Array.from(
						create.matchAll(/`(create\w+)\(([^)]*)\)`/gu),
						([, name = '', parameters = '']) => ({ name, parameters: parameters.split(', ') }),
					)
					return {
						engine: card.engine,
						host: readSkillHost(card),
						markup: card.markup,
						factory: calls.find(({ name }) => /^createVeneer(?!\w*Plugin$)/u.test(name)),
						plugin: calls.find(({ name }) => /^createVeneer\w+Plugin$/u.test(name)),
					}
				})
			expect(cards.length).toBeGreaterThan(0)
			const refusals = {
				attribute: 'boots no engine',
				command: 'names no host',
				role: 'The listbox host requires exactly one [role="listbox"] element',
			}
			// Control: each card again, its fence without the part that makes an element the host.
			const planted = cards.map((card) => ({ ...card, markup: card.host.stripped }))
			for (const [index, card] of cards.entries()) {
				expect(requireValue(planted[index]).markup).not.toBe(card.markup)
			}
			const page = join(stage.consumer, 'skill-page')
			writeFile(
				join(page, 'index.html'),
				'<!doctype html>\n<html lang="en">\n<head><title>Cards</title></head>\n<body>\n<script type="module" src="./cards.js"></script>\n</body>\n</html>\n',
			)
			writeFile(
				join(page, 'cards.js'),
				`const cards = ${JSON.stringify(cards)}\nconst planted = ${JSON.stringify(planted)}\n${SKILL_PAGE_SOURCE}`,
			)
			await build({
				configFile: false,
				root: page,
				logLevel: 'silent',
				build: { outDir: 'bundle', minify: false },
			})
			const browser = await launchBrowser(
				resolveBrowser(resolvePinnedBrowser(), process.platform, process.env),
				context,
			)
			try {
				const reading = await drivePage(browser, join(page, 'bundle'), (view) =>
					view.evaluate<unknown>('globalThis.subject'),
				)
				expect(reading).toEqual({
					cards: cards.map(({ engine }) => `${engine}: destroyed`),
					planted: planted.map(({ engine, host }) => `${engine}: refused ${refusals[host.form]}`),
				})
			} finally {
				await browser.close()
			}
		})

		it('boots a page with no bundler by one import map of the documented names, and refuses the page without any one of them [requires a browser]', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const names = [
				'@orkestrel/contract',
				'@orkestrel/emitter',
				'@orkestrel/form',
				'@orkestrel/form/browser',
				'@orkestrel/table',
				'@orkestrel/table/browser',
				'@orkestrel/veneer',
				'@orkestrel/veneer/browser',
			]
			const targets = names.map((name) => {
				const [scope, member, face = 'core'] = name.split('/')
				return [name, `/node_modules/${scope}/${member}/dist/src/${face}/index.js`] as const
			})
			const page = join(stage.consumer, 'index.html')
			onTestFinished(() => rmSync(page))
			const browser = await launchBrowser(
				resolveBrowser(resolvePinnedBrowser(), process.platform, process.env),
				context,
			)
			try {
				const readings: string[] = []
				for (const absent of ['none', ...names]) {
					const imports = Object.fromEntries(targets.filter(([name]) => name !== absent))
					writeFile(
						page,
						`<!doctype html>\n<html lang="en">\n<head><title>Map</title><script type="importmap">${JSON.stringify({ imports })}</script></head>\n<body>\n<script type="module">\nimport '@orkestrel/veneer'\nimport { createVeneer } from '@orkestrel/veneer/browser'\nglobalThis.subject = createVeneer(document).destroyed\n</script>\n</body>\n</html>\n`,
					)
					readings.push(
						await drivePage(browser, stage.consumer, (view) =>
							view.evaluate<unknown>('globalThis.subject'),
						).then(String, String),
					)
				}
				expect(readings).toEqual([
					'false',
					...names.map((name) =>
						expect.stringContaining(`Failed to resolve module specifier "${name}"`),
					),
				])
			} finally {
				await browser.close()
			}
		})

		it('drops Bootstrap plugins from a packed createVeneer-only consumer', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const specifier = JSON.stringify(
				`${readManifestName(join(stage.installed, 'package.json'))}/browser`,
			)
			const entry = join(stage.consumer, 'bare-scope.js')
			writeFileSync(
				entry,
				`import { createVeneer } from ${specifier}\nglobalThis.scope = createVeneer(document)\n`,
			)
			const result = await build({
				configFile: false,
				root: stage.consumer,
				logLevel: 'silent',
				build: { write: false, minify: false, rollupOptions: { input: entry } },
			})
			if (Array.isArray(result) || !('output' in result))
				throw new Error('Expected one packed consumer build')
			const code = result.output
				.filter((output) => output.type === 'chunk')
				.map((output) => output.code)
				.join('\n')
			expect(code).toContain('createVeneer')
			expect(code).not.toContain('createBootstrapPlugins')
			for (const family of [
				'Alert',
				'Button',
				'Carousel',
				'Collapse',
				'Dropdown',
				'Modal',
				'Offcanvas',
				'Popover',
				'Scrollspy',
				'Tab',
				'Toast',
				'Tooltip',
			])
				expect(code.includes(`function createBootstrap${family}Plugin(`)).toBe(false)
		})
		it('drops the registry a packed consumer does not import', async (context) => {
			const stage = requireConsumer(STAGE, context)
			const specifier = JSON.stringify(readManifestName(join(stage.installed, 'package.json')))
			const bundles: string[] = []
			for (const registry of ['TOKEN_NAMES', 'CLASS_NAMES']) {
				const entry = join(stage.consumer, `${registry}.js`)
				writeFileSync(entry, `import { ${registry} } from ${specifier}\nconsole.log(${registry})\n`)
				const result = await build({
					configFile: false,
					root: stage.consumer,
					logLevel: 'silent',
					build: { write: false, minify: false, rollupOptions: { input: entry } },
				})
				if (Array.isArray(result) || !('output' in result))
					throw new Error('Expected one Vite build')
				bundles.push(
					result.output
						.filter((output) => output.type === 'chunk')
						.map((output) => output.code)
						.join('\n'),
				)
			}
			const [tokens, classes] = bundles
			if (tokens === undefined || classes === undefined)
				throw new Error('Expected both consumer bundles')
			// The class value is a whole string literal; the token registry legitimately holds the same
			// letters inside `--vn-btn-primary-hover-bg`.
			expect.soft(tokens).toContain('--bs-primary')
			expect
				.soft(/(["'`])btn-primary\1/.test(tokens), 'TOKEN_NAMES retains class payload')
				.toBe(false)
			expect
				.soft(tokens.includes('CLASS_NAMES'), 'TOKEN_NAMES retains class identifier')
				.toBe(false)
			expect.soft(classes).toMatch(/(["'`])btn-primary\1/)
			expect.soft(classes.includes('--bs-primary'), 'CLASS_NAMES retains token payload').toBe(false)
		})

		// The guard law names two pairings: the `require` entry against the `import` entry, and the
		// installed package against a copy of its files at a second path. Each copy loads as its own
		// module instance, so the distinct-class count is the control that the matrix crosses copies.
		it('recognizes every packed copy error from every copy guard [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const root = stage.entries.find((entry) => entry.subpath === '.')
			if (root === undefined || !root.importable || !root.loadable)
				throw new Error('Expected the root entry to ship an import and a loadable require target')
			const target = resolveTarget(root.mapping, RUNTIME_CONDITIONS.module)
			if (target === undefined) throw new Error('Expected an import target for the root entry')
			const name = readManifestName(join(stage.installed, 'package.json'))
			const copy = join(stage.consumer, 'second', 'node_modules', ...name.split('/'))
			cpSync(stage.installed, copy, { recursive: true })
			const driver = join(stage.consumer, 'guard.mjs')
			writeFile(driver, GUARD_DRIVER_SOURCE)
			const result = runNode([driver, root.specifier, join(copy, target)], stage.consumer)
			if (result.status !== 0) throw new Error(`The guard driver failed: ${readOutput(result)}`)
			const copies = ['import', 'require', 'copy']
			expect(JSON.parse(result.stdout)).toStrictEqual({
				classes: copies.length,
				keyed: true,
				verdicts: Object.fromEntries(
					copies.flatMap((guard) =>
						copies.map((origin) => [
							`${guard} guard, ${origin} error`,
							{ error: true, subclass: true, lookalike: false, proxy: false, plain: false },
						]),
					),
				),
			})
		})

		it('packs one archive and installs it in isolation [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			expect(stage.archives).toHaveLength(1)
			expect(existsSync(join(stage.installed, 'package.json'))).toBe(true)
			expect(stage.entries.length).toBeGreaterThan(0)
		})

		it('ships every relative target its exports map names [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const relative = stage.targets.filter((target) => target.startsWith('./'))
			expect(relative).not.toStrictEqual([])
			expect(relative.filter((target) => !existsSync(join(stage.installed, target)))).toStrictEqual(
				[],
			)
		})

		// Every published subpath is driven, excluded by name, or reported here. A dropped
		// one leaves no trace: no runtime test, no declaration comparison, and no place in
		// the resolution compile, so the run reports success for a subpath it never
		// measured.
		it('declares types for every module it publishes [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const partitioned = [
				...stage.entries.map((entry) => entry.subpath),
				...stage.undeclared,
				...stage.excluded,
			]
			expect(stage.undeclared).toStrictEqual([])
			expect(partitioned.sort()).toStrictEqual([...stage.subpaths].sort())
			// A driven subpath answers a runtime condition. One resolving a declaration and
			// no Node or browser target compiles for a consumer and throws when that consumer
			// loads it. Each later drive retires itself for that entry, so this assertion names
			// the subpath rather than counting it as driven.
			const unreachable = stage.entries.filter(
				(entry) => !entry.importable && !entry.requirable && !entry.browsable,
			)
			expect(unreachable.map((entry) => entry.subpath)).toStrictEqual([])
			const untypable = selectUntypable(stage.entries, stage.installed)
			expect(untypable.map((entry) => entry.subpath)).toStrictEqual([])
		})

		it('refuses a subpath its exports map does not name [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const name = readManifestName(join(stage.installed, 'package.json'))
			const driver = join(stage.consumer, ESM_DRIVER)
			const result = runNode([driver, `${name}${ABSENT_SUBPATH}`], stage.consumer)
			expect(result.status).not.toBe(0)
			expect(readOutput(result)).toContain('ERR_PACKAGE_PATH_NOT_EXPORTED')
		})

		// The absent subpath is the firing control: a resolution that reports nothing
		// for every published entry has not been shown to resolve anything at all. Each
		// module format carries its own control, because a format that resolves nothing
		// is silent for the same reason a resolution that resolves nothing is.
		it('compiles a consumer under every module resolution [requires the registry]', (context) => {
			const stage = requireConsumer(STAGE, context)
			const name = readManifestName(join(stage.installed, 'package.json'))
			const reported: string[] = []
			const silent: string[] = []
			for (const driver of RESOLUTIONS) {
				for (const [extension, format] of FORMATS.filter(
					([, candidate]) => selectEntries(stage.entries, driver.conditions[candidate]).length > 0,
				)) {
					const written = selectEntries(stage.entries, driver.conditions[format])
					const label = `${driver.label}.${extension}`
					const probe = `probe.${label}`
					const specifiers = written.map((entry) => entry.specifier)
					writeConsumerProbe(stage, probe, specifiers)
					const project = writeProject(stage, probe, driver, [`./${probe}`])
					for (const message of checkProject(stage, project)) {
						reported.push(`${label}: ${message}`)
					}
					const control = `control.${label}`
					writeConsumerProbe(stage, control, [`${name}${ABSENT_SUBPATH}`])
					const refused = writeProject(stage, control, driver, [`./${control}`])
					silent.push(...(checkProject(stage, refused).length === 0 ? [label] : []))
				}
			}
			expect(reported).toStrictEqual([])
			expect(silent).toStrictEqual([])
		})
	})

	describe.each(STAGE?.entries ?? [])('installed entry $subpath', (entry) => {
		it.runIf(entry.importable)(
			'publishes what it declares to a Node import, and no more',
			(context) => {
				const stage = requireConsumer(STAGE, context)
				// The exports-map walk resolved a declaration a typed importer reads, so an
				// entry reaching this drive without one is reported for that rather than for
				// what a consumer of a missing declaration goes on to say.
				if (!entry.declaration.importable) {
					throw new Error(`${entry.subpath} publishes no import declaration`)
				}
				const peers = placePeers(stage, entry.subpath)
				onTestFinished(() => peers.forEach((path) => rmSync(path)))
				const published = driveRuntime(stage, entry.specifier, ESM_DRIVER)
				const drivers = selectDrivers(entry, 'module')
				expect(drivers).not.toStrictEqual([])
				const reported = drivers.flatMap((driver) =>
					checkSurface(stage, { entry, extension: 'ts', published, driver }),
				)
				expect(reported).toStrictEqual([])
			},
		)

		it.runIf(entry.requirable)(
			'publishes what it declares to a Node require, and no more',
			(context) => {
				const stage = requireConsumer(STAGE, context)
				if (!entry.declaration.requirable) {
					throw new Error(`${entry.subpath} publishes no require declaration`)
				}
				const published = driveRuntime(stage, entry.specifier, CJS_DRIVER)
				// A subpath whose `require` resolves to a module that no typed CommonJS
				// consumer can compile against carries no declared side to compare here, and
				// whether it may publish one at all is the untypable set's question rather
				// than this drive's. The preceding runtime drive ran either way.
				const drivers = selectDrivers(entry, 'commonjs')
				expect(drivers).not.toStrictEqual([])
				const reported = drivers.flatMap((driver) =>
					checkSurface(stage, { entry, extension: 'cts', published, driver }),
				)
				expect(reported).toStrictEqual([])
			},
		)

		it.runIf(entry.browsable)(
			'carries no Bootstrap, Popper, or Vue in the packed browser graph',
			async (context) => {
				const stage = requireConsumer(STAGE, context)
				const target = resolveTarget(entry.mapping, RUNTIME_CONDITIONS.browser)
				if (target === undefined || !target.startsWith(BROWSER_OUTPUT))
					throw new Error('Expected a browser output target')
				const bundle = await bundleEntry(stage, entry)
				const graph = readJson(join(bundle, 'browser-graph.json'))
				const map = readJson(join(stage.installed, `${target}.map`))
				if (!isNames(graph) || !isRecord(map) || !isNames(map.sources))
					throw new Error('Expected module graph and packed source-map sources')
				expect(graph).not.toEqual([])
				expect(map.sources).not.toEqual([])
				expect(
					graph.some((id) => id.replaceAll('\\', '/').endsWith('/dist/src/browser/index.js')),
				).toBe(true)
				// The npm consumer identifies dependencies by their package boundary.
				// Veneer's own src/browser/bootstrap sources are not the bootstrap package.
				const forbidden =
					/(?:^(?:node_modules\/)?|\/node_modules\/)(?:bootstrap|@popperjs\/core|vue|@vue)(?:\/|$)/u
				expect(
					[...graph, ...map.sources].filter((id) => forbidden.test(id.replaceAll('\\', '/'))),
				).toEqual([])
				for (const dependency of ['bootstrap', '@popperjs/core', 'vue', '@vue/runtime-core']) {
					const path = join(bundle, 'planted-graph.json')
					const controls = [
						`${dependency}/index.js`,
						`node_modules/${dependency}/index.js`,
						`../../../node_modules/${dependency}/index.js`,
						`/node_modules/.pnpm/fixture/node_modules/${dependency}/index.js`,
						`C:\\consumer\\node_modules\\${dependency.replaceAll('/', '\\')}\\index.js`,
					]
					writeFileSync(path, JSON.stringify([...graph, ...map.sources, ...controls]))
					const planted = readJson(path)
					if (!isNames(planted)) throw new Error('Expected planted module graph')
					expect(planted.filter((id) => forbidden.test(id.replaceAll('\\', '/')))).toEqual(controls)
				}
			},
		)

		it.runIf(entry.browsable)(
			'publishes what it declares to a real browser, and no more [requires a browser]',
			async (context) => {
				const stage = requireConsumer(STAGE, context)
				if (!entry.declaration.browsable) {
					throw new Error(`${entry.subpath} publishes no browser declaration`)
				}
				const options = resolveBrowser(resolvePinnedBrowser(), process.platform, process.env)
				const browser = await launchBrowser(options, context)
				try {
					const bundle = await bundleEntry(stage, entry)
					const published = await readBrowserExports(browser, bundle)
					// A browser consumer reads the installed declarations through a bundler, so
					// that is the one driver this face answers under.
					const reported = checkSurface(stage, {
						entry,
						extension: 'ts',
						published,
						driver: BROWSER_DRIVER,
					})
					expect(reported).toStrictEqual([])
				} finally {
					await browser.close()
				}
			},
		)
	})

	// What the test toolchain imports from each provenance package, read from the tree
	// rather than listed, so an import added anywhere in the toolchain joins the proof.
	const IMPORTS = PROVENANCE_PACKAGES.flatMap((name) =>
		readPackageImports(name).map((row) => ({ ...row, name })),
	)

	// A dependency pin or a consumed test capability is only as good as what a clean
	// registry install of it supplies: the workspace's own `node_modules` can hold a
	// linked, patched, or stale copy. Each case reads the provenance consumer, installed
	// from the registry at this workspace's declared ranges with an empty cache.
	describe('registry provenance', () => {
		it('derives a capability population from the test toolchain', () => {
			expect(IMPORTS).not.toStrictEqual([])
			expect(
				PROVENANCE_PACKAGES.filter((name) => !IMPORTS.some((row) => row.name === name)),
			).toStrictEqual([])
			expect(IMPORTS.filter((row) => row.files.length === 0)).toStrictEqual([])
		})

		it('installs the provenance packages through its own scratch cache [requires the registry]', (context) => {
			const provenance = requireConsumer(PROVENANCE, context)
			const result = runNpm(['config', 'get', 'cache'], provenance.consumer, provenance.cache)
			expect(result.status).toBe(0)
			expect(resolve(result.stdout.trim())).toBe(resolve(provenance.cache))
		})

		it.for(IMPORTS)(
			'supplies what the toolchain imports from $specifier through a clean registry install [requires the registry]',
			(row, context) => {
				const provenance = requireConsumer(PROVENANCE, context)
				const manifest = readJson(
					join(provenance.installed, ...row.name.split('/'), 'package.json'),
				)
				if (!isRecord(manifest) || !isRecord(manifest.exports)) {
					throw new Error(`The installed ${row.name} publishes no exports map`)
				}
				const subpath =
					row.specifier === row.name ? '.' : `.${row.specifier.slice(row.name.length)}`
				expect(Object.keys(manifest.exports)).toContain(subpath)
				const slug = row.specifier.replaceAll(/[^\w]+/gu, '-')
				const module = `provenance.${slug}.ts`
				writeImportProbe(provenance, module, row.specifier, [ABSENT_EXPORT], [])
				const project = writeProject(provenance, `provenance.${slug}`, BROWSER_DRIVER, [
					`./${module}`,
				])
				const control = checkProject(provenance, project)
				expect(control).toHaveLength(1)
				expect(control[0]).toContain(ABSENT_EXPORT)
				writeImportProbe(provenance, module, row.specifier, row.values, row.types)
				expect.soft(checkProject(provenance, project)).toStrictEqual([])
				// A browser entry loads only inside a browser runner, so Node cannot read its
				// runtime names; its runtime parity is that package's own release gate.
				const published = resolvesBrowser(manifest.exports[subpath])
					? row.values
					: driveRuntime(provenance, row.specifier, ESM_DRIVER)
				expect
					.soft([...row.values, ABSENT_EXPORT].filter((name) => !published.includes(name)))
					.toStrictEqual([ABSENT_EXPORT])
			},
		)

		it('runs every command the package scripts take from the provenance packages through a clean registry install [requires the registry]', (context) => {
			const provenance = requireConsumer(PROVENANCE, context)
			const bins: Readonly<Record<string, string>> = Object.fromEntries(
				PROVENANCE_PACKAGES.flatMap((name) =>
					Object.entries(readPackageBins(join(provenance.installed, ...name.split('/')))),
				),
			)
			const rows = readScriptCommands(Object.keys(bins))
			expect(rows).not.toStrictEqual([])
			const failures = rows.flatMap((row) => {
				const target = bins[row.bin]
				if (!existsSync(join(provenance.installed, '.bin', row.bin))) {
					return [`${row.script}: no ${row.bin} link in node_modules/.bin`]
				}
				if (target === undefined || !existsSync(target)) {
					return [`${row.script}: ${row.bin} names no installed entry`]
				}
				const args = row.subcommand === undefined ? [] : [row.subcommand]
				const result = runNode([target, ...args, ABSENT_OPTION], provenance.consumer)
				const output = readOutput(result)
				return result.status === 64 && !output.includes('Unknown command')
					? []
					: [`${row.script}: ${row.bin} ${args.join(' ')} exited ${result.status}: ${output}`]
			})
			expect(failures).toStrictEqual([])
			// An unregistered command must be refused by the same parser, or the checks above
			// could pass on a command line it never reads.
			const controls = Object.entries(bins).map(([bin, target]) => {
				const result = runNode([target, ABSENT_COMMAND], provenance.consumer)
				return [
					bin,
					result.status,
					readOutput(result).includes(`Unknown command "${ABSENT_COMMAND}"`),
				]
			})
			expect(controls).toStrictEqual(Object.keys(bins).map((bin) => [bin, 64, true]))
		})
	})
})
