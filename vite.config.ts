import type { JourneyVariant } from '@orkestrel/test'
import type { ESTree, ParseResult, PluginOption, UserConfig } from 'vite'
import type { SpecimenModule, SpecimenPart, SpecimenStatement } from './app/browser/types.js'
import { mergeConfig, parseSync, Visitor } from 'vite'
import { createProgressPlugin } from '@orkestrel/test/server'
import { existsSync, readdirSync, readFileSync, renameSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { format } from 'oxfmt'
import { playwright } from '@vitest/browser-playwright'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { resolve as resolvePath } from 'node:path'
import { defaultExclude, defineConfig } from 'vitest/config'
import formatting from './.oxfmtrc.json' with { type: 'json' }
import manifest from './package.json' with { type: 'json' }
import tsconfig from './tsconfig.json' with { type: 'json' }
import {
	enforceBuildLog,
	environmentBoundary,
	hashShowcasePolicy,
	outputBoundary,
	renderHold,
	resolveApplication,
	resolveExternal,
	stampPage,
} from './configs/helpers.js'
import { resolveBrowser, resolvePinnedBrowser } from './configs/browsers.js'
import { commands } from './configs/commands.js'
import { fileURLToPath, URL } from 'node:url'

const browserOptions = resolveBrowser(resolvePinnedBrowser(), process.platform, process.env)
// Vitest writes a page.screenshot() capture beside its test file unless a directory is named.
const screenshots = resolveWorkspacePath('tmp/captures/screenshots')

const optimizeDeps = {
	include: [
		'@orkestrel/test',
		'@orkestrel/test/browser',
		'@orkestrel/contract',
		'@orkestrel/form',
		'@orkestrel/html',
		'@orkestrel/markdown',
		'@orkestrel/table',
		'@orkestrel/form/browser',
		'@orkestrel/table/browser',
	],
}

const applications = {
	browser: appBrowser,
	vue: appVue,
}

export function resolveWorkspacePath(relativePath: string): string {
	return fileURLToPath(new URL(relativePath, import.meta.url))
}

const peerDependencies = 'peerDependencies' in manifest ? manifest.peerDependencies : undefined
if (
	peerDependencies !== undefined &&
	(typeof peerDependencies !== 'object' ||
		peerDependencies === null ||
		Array.isArray(peerDependencies))
) {
	throw new Error('package peerDependencies must be an object')
}
export const peers: readonly string[] =
	peerDependencies === undefined ? [] : Object.keys(peerDependencies)

const resolve = {
	alias: Object.fromEntries(
		Object.entries(tsconfig.compilerOptions.paths).map(([key, values]) => {
			const [path] = values
			if (path === undefined) throw new Error('tsconfig path alias ' + key + ' has no target')
			return [key, resolveWorkspacePath(path)]
		}),
	),
}

// Merges a caller's override onto the configuration a factory declares, so a
// package's own configuration reaches the factory through its parameter instead of
// wrapping the call from outside.
//
// Vitest calls every registered project factory with its own invocation record —
// `command`, `mode`, `isSsrBuild`, `isPreview` — so a factory that also takes an
// override receives that record in the same position. A `UserConfig` declares `mode`
// but not `command`, and the invocation record always carries both, so a value
// carrying the pair is that record rather than an override. The merge returns the
// base in the record's `mode` and carries none of the record's other fields. Vitest
// runs a project that declares no `mode` in its own run mode, `test`, rather than in
// the `--mode` value it was invoked with, so a distribution proof run with
// `--mode release` would read `test` and skip where it must fail. A record whose
// `mode` is not a string throws. The `tests/config.test.ts` file drives every
// registered factory through it.
//
// `mergeConfig` concatenates arrays, so an override carrying `plugins` would otherwise
// add a second copy of a plugin the base already declares. Only named top-level
// objects replace a base plugin of the same name, in the base's position, and one
// override entry is taken at most once. An entry no base position took appends in its
// written order; the caller's own entries never merge with each other. Nested arrays,
// promises, falsy entries, and anonymous objects pass through unchanged. An override
// cannot remove a base plugin. Every key other than `plugins` merges as `mergeConfig`
// merges it, so an override's arrays elsewhere concatenate with the base's rather than
// replacing them.
export function mergeOverride(base: UserConfig, override?: UserConfig): UserConfig {
	if (
		override !== undefined &&
		'command' in override &&
		'mode' in override &&
		typeof override.mode !== 'string'
	) {
		throw new Error('The project invocation carries no string mode')
	}
	const effective: UserConfig | undefined =
		override !== undefined && 'command' in override && typeof override.mode === 'string'
			? { mode: override.mode }
			: override
	const merged: UserConfig = effective === undefined ? { ...base } : mergeConfig(base, effective)
	const name = merged.test?.name
	const label = typeof name === 'string' ? name : name?.label
	const browser = merged.test?.browser
	const named: UserConfig =
		label !== undefined && browser?.instances !== undefined
			? {
					...merged,
					test: {
						...merged.test,
						browser: {
							...browser,
							instances: browser.instances.map((instance) => ({
								...instance,
								name: instance.name ?? `${label} (${instance.browser})`,
							})),
						},
					},
				}
			: merged
	if (named.plugins === undefined || effective === undefined) return named
	const candidates = [...(effective.plugins ?? [])]
	const bases = [...(base.plugins ?? [])]
	// A base plugin takes the first candidate of its own name that no earlier base plugin took, and
	// candidates of other names never compete for it, so its pick is the candidate whose rank among
	// its name equals the number of earlier base plugins sharing that name.
	const chosen = bases.map((plugin, position) =>
		isNamedPlugin(plugin)
			? candidates
					.flatMap((candidate, index) =>
						isNamedPlugin(candidate) && candidate.name === plugin.name ? [index] : [],
					)
					.at(
						bases
							.slice(0, position)
							.filter((earlier) => isNamedPlugin(earlier) && earlier.name === plugin.name).length,
					)
			: undefined,
	)
	return {
		...named,
		plugins: [
			...bases.map((plugin, position) => {
				const index = chosen[position]
				return index === undefined ? plugin : (candidates[index] ?? plugin)
			}),
			...candidates.filter((_, index) => !chosen.includes(index)),
		],
	}
}

function isNamedPlugin(plugin: PluginOption): plugin is { name: string } {
	return (
		typeof plugin === 'object' &&
		plugin !== null &&
		!Array.isArray(plugin) &&
		!('then' in plugin && typeof plugin.then === 'function') &&
		'name' in plugin &&
		typeof plugin.name === 'string'
	)
}

function resolveSourceExternal(id: string): boolean {
	return (
		id === '@src/core' ||
		resolveExternal(id, {
			peers,
			refused: [],
			siblings: [resolveWorkspacePath('src/core/index.ts')],
		})
	)
}

export function sheetProject(name: string, override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		optimizeDeps,
		publicDir: false,
		plugins: [vue()],
		test: {
			name: { label: name, color: 'magenta' },
			root: resolveWorkspacePath('.'),
			isolate: false,
			setupFiles: [
				'./tests/setup.ts',
				'./tests/setupBrowser.ts',
				...(existsSync(resolveWorkspacePath('tests/setupStyles.ts'))
					? ['./tests/setupStyles.ts']
					: []),
			],
			browser: {
				enabled: true,
				provider: playwright(browserOptions),
				commands,
				screenshotDirectory: screenshots,
				instances: [{ browser: 'chromium', headless: true }],
			},
			fileParallelism: false,
			sequence: { groupOrder: 1 },
		},
	}
	return mergeOverride(project, override)
}

export function srcCore(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		publicDir: false,
		build: {
			emptyOutDir: true,
			sourcemap: true,
			minify: false,
			rolldownOptions: { onLog: enforceBuildLog },
		},
		test: {
			name: { label: 'src:core', color: 'magenta' },
			include: ['tests/src/core/**/*.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

function resolveBrowserFilename(): string {
	return 'index.js'
}

export function srcBrowser(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		optimizeDeps,
		publicDir: false,
		plugins: [outputBoundary('dist/src/browser'), environmentBoundary('src/browser'), vue()],
		build: {
			emptyOutDir: true,
			sourcemap: true,
			minify: false,
			lib: {
				entry: resolveWorkspacePath('src/browser/index.ts'),
				formats: ['es'],
				fileName: resolveBrowserFilename,
			},
			outDir: 'dist/src/browser',
			rolldownOptions: {
				onLog: enforceBuildLog,
				external: resolveSourceExternal,
				output: { paths: { '@src/core': '../core/index.js' } },
			},
		},
		test: {
			name: { label: 'src:browser', color: 'yellow' },
			include: ['tests/src/browser/**/*.test.ts'],
			exclude: ['tests/src/core/**/*.test.ts'],
			setupFiles: ['./tests/setup.ts', './tests/setupBrowser.ts'],

			browser: {
				enabled: true,
				provider: playwright(browserOptions),
				commands,
				screenshotDirectory: screenshots,
				instances: [{ browser: 'chromium', headless: true }],
			},
			fileParallelism: false,
			sequence: { groupOrder: 1 },
		},
	}
	return mergeOverride(project, override)
}

function resolveVueFilename(): string {
	return 'index.js'
}

export function srcVue(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		optimizeDeps: { include: [...optimizeDeps.include, 'vue'] },
		publicDir: false,
		plugins: [outputBoundary('dist/src/vue'), environmentBoundary('src/vue'), vue()],
		build: {
			emptyOutDir: true,
			sourcemap: true,
			minify: false,
			lib: {
				entry: resolveWorkspacePath('src/vue/index.ts'),
				formats: ['es'],
				fileName: resolveVueFilename,
			},
			outDir: 'dist/src/vue',
			rolldownOptions: { onLog: enforceBuildLog },
		},
		test: {
			name: { label: 'src:vue', color: 'green' },
			include: ['tests/src/vue/**/*.test.ts'],
			setupFiles: ['./tests/setup.ts', './tests/setupBrowser.ts'],
			browser: {
				enabled: true,
				provider: playwright(browserOptions),
				commands,
				screenshotDirectory: screenshots,
				instances: [{ browser: 'chromium', headless: true }],
			},
			fileParallelism: false,
			sequence: { groupOrder: 1 },
		},
	}
	return mergeOverride(project, override)
}

export function appCore(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		publicDir: false,
		plugins: [environmentBoundary('app/core')],
		test: {
			name: { label: 'app:core', color: 'cyan' },
			include: ['tests/app/core/**/*.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

interface SpecimenScan {
	readonly code: string
	readonly program: ESTree.Program
	readonly comments: ParseResult['comments']
	readonly names: readonly Named[]
	readonly bound: readonly Named[]
	readonly members: readonly Named[]
	// The attribute selector of each value that the code reads from a `dataset`.
	readonly data: readonly Named[]
	readonly functions: readonly ESTree.Span[]
	readonly calls: readonly ESTree.CallExpression[]
	// The member that each write reaches: an assignment, a count, or a call that changes a collection.
	readonly writes: ReadonlySet<number>
}

interface Named extends ESTree.Span {
	readonly name: string
}

// What the parameters of a member hold at one call of it.
interface SpecimenScope {
	readonly elements: ReadonlySet<string>
	readonly strings: ReadonlyMap<string, string>
}

type Methods = ReadonlyMap<string, ESTree.MethodDefinition>

function collectBinds(pattern: ESTree.ParamPattern | null): readonly Named[] {
	if (pattern === null) return []
	switch (pattern.type) {
		case 'Identifier':
			return [pattern]
		case 'ObjectPattern':
			return pattern.properties.flatMap((property) =>
				collectBinds(property.type === 'Property' ? property.value : property.argument),
			)
		case 'ArrayPattern':
			return pattern.elements.flatMap((element) => collectBinds(element))
		case 'AssignmentPattern':
			return collectBinds(pattern.left)
		case 'RestElement':
			return collectBinds(pattern.argument)
		default:
			return []
	}
}

function nameKey(key: ESTree.PropertyKey): string {
	if (key.type === 'PrivateIdentifier') return `#${key.name}`
	return key.type === 'Identifier' ? `.${key.name}` : ''
}

function isDataset(node: ESTree.Expression): boolean {
	return (
		node.type === 'MemberExpression' &&
		node.property.type === 'Identifier' &&
		node.property.name === 'dataset'
	)
}

function nameData(key: string): string {
	return `[data-${key.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}]`
}

// Reads a module once and lists its names, calls, and functions by their place in the text.
function scanModule(code: string): SpecimenScan {
	const { comments, program } = parseSync('specimen.js', code)
	const names: Named[] = []
	const keys = new Set<number>()
	const bound: Named[] = []
	const members: Named[] = []
	const data: Named[] = []
	const functions: ESTree.Span[] = []
	const calls: ESTree.CallExpression[] = []
	const writes = new Set<number>()
	new Visitor({
		Identifier: (node) => void names.push(node),
		MemberExpression(node) {
			if (node.computed) return
			const { end, start } = node
			if (node.property.type === 'Identifier') keys.add(node.property.start)
			// A name reads a member of a class as a private field, or as a static through the class itself.
			const named =
				node.object.type === 'Identifier' &&
				(node.property.type === 'PrivateIdentifier' || /^[A-Z]/u.test(node.object.name))
			if (node.object.type === 'ThisExpression' || named)
				members.push({ end, name: nameKey(node.property), start })
			if (isDataset(node.object) && node.property.type === 'Identifier')
				data.push({ end, name: nameData(node.property.name), start })
		},
		Property: (node) => {
			if (!node.computed && !node.shorthand) keys.add(node.key.start)
		},
		MethodDefinition: (node) => void keys.add(node.key.start),
		PropertyDefinition: (node) => void keys.add(node.key.start),
		VariableDeclarator(node) {
			bound.push(...collectBinds(node.id))
			if (node.init && isDataset(node.init) && node.id.type === 'ObjectPattern')
				for (const { key, type } of node.id.properties.filter((part) => part.type === 'Property'))
					if (type === 'Property' && key.type === 'Identifier')
						data.push({ end: key.end, name: nameData(key.name), start: key.start })
		},
		CatchClause: (node) => void bound.push(...collectBinds(node.param)),
		CallExpression(node) {
			calls.push(node)
			if (
				node.callee.type === 'MemberExpression' &&
				node.callee.property.type === 'Identifier' &&
				/^(?:add|clear|delete|push|set|splice|unshift)$/u.test(node.callee.property.name)
			)
				writes.add(node.callee.object.end)
		},
		AssignmentExpression: (node) => void writes.add(node.left.end),
		UpdateExpression: (node) => void writes.add(node.argument.end),
		ArrowFunctionExpression(node) {
			functions.push(node)
			bound.push(...node.params.flatMap((param) => collectBinds(param)))
		},
		FunctionExpression(node) {
			functions.push(node)
			bound.push(...node.params.flatMap((param) => collectBinds(param)))
		},
		FunctionDeclaration(node) {
			functions.push(node)
			bound.push(...node.params.flatMap((param) => collectBinds(param)))
		},
	}).visit(program)
	return {
		bound,
		calls,
		code,
		comments,
		data,
		functions,
		members,
		names: names.filter(({ start }) => !keys.has(start)),
		program,
		writes,
	}
}

function selectWithin<T extends ESTree.Span>(list: readonly T[], span: ESTree.Span): readonly T[] {
	return list.filter(({ start }) => start >= span.start && start < span.end)
}

// Takes a node with the line comments that lead it and the blank line before it, without the
// indentation that its lines share.
function cutPart(
	{ bound, code, comments, members, names }: SpecimenScan,
	node: ESTree.Span,
	floor: number,
): SpecimenPart {
	const start = comments
		.filter((comment) => comment.start >= floor && comment.end <= node.start)
		.reduceRight(
			(lead, comment) =>
				/\S/u.test(code.slice(comment.end, lead)) ||
				/\S/u.test(code.slice(code.lastIndexOf('\n', comment.start) + 1, comment.start))
					? lead
					: comment.start,
			node.start,
		)
	const line = code.lastIndexOf('\n', start - 1) + 1
	const local = new Set(selectWithin(bound, node).map(({ name }) => name))
	const [indent = ''] = /^\t*/u.exec(code.slice(line)) ?? []
	const text = code.slice(line, node.end).replaceAll(new RegExp(`^${indent}`, 'gmu'), '')
	return {
		text: `${code.slice(floor, line).endsWith('\n\n') ? '\n' : ''}${text}`,
		uses: [
			...new Set([
				...selectWithin(names, node)
					.map(({ name }) => name)
					.filter((name) => !local.has(name)),
				...selectWithin(members, node).map(({ name }) => name),
			]),
		],
	}
}

// Matches a selector of a `data-` attribute that only a class answers. The state line is no such hook.
// No plugin starts a form, a mode, a sticky, or a table, so a class answers their attributes too.
const HOOK = /\[data-(?!bs-|vn-(?!(?:form|mode|sticky|table)\])|tone\])/u

// Reads a text that the parameters of one call settle, and nothing for a text that only a run knows.
function readText(
	node: ESTree.Argument | undefined,
	strings: ReadonlyMap<string, string>,
): string | undefined {
	if (node?.type === 'Literal') return typeof node.value === 'string' ? node.value : undefined
	if (node?.type === 'Identifier') return strings.get(node.name)
	if (node?.type !== 'TemplateLiteral') return undefined
	const parts = node.expressions.map((part) => readText(part, strings))
	return parts.includes(undefined)
		? undefined
		: node.quasis.map(({ value }, index) => `${value.cooked}${parts[index] ?? ''}`).join('')
}

function isHost(node: ESTree.Argument | undefined, elements: ReadonlySet<string>): boolean {
	if (node?.type === 'Identifier') return elements.has(node.name)
	return (
		node?.type === 'MemberExpression' &&
		node.object.type === 'ThisExpression' &&
		!node.computed &&
		node.property.name === 'element'
	)
}

function bindScope(
	method: ESTree.MethodDefinition,
	values: readonly ESTree.Argument[],
	scope: SpecimenScope,
): SpecimenScope {
	const elements = new Set<string>()
	const strings = new Map<string, string>()
	for (const [index, param] of method.value.params.entries()) {
		const value = values[index] ?? (param.type === 'AssignmentPattern' ? param.right : undefined)
		const [bind] = collectBinds(param)
		if (bind === undefined) continue
		if (isHost(value, scope.elements)) elements.add(bind.name)
		const text = readText(value, scope.strings)
		if (text !== undefined) strings.set(bind.name, text)
	}
	return { elements, strings }
}

// Collects the selectors that a stretch of a class looks for, through the members it calls. A scoped
// read takes only what it looks for in the element of the class before any event.
function readSelectors(
	scan: SpecimenScan,
	span: ESTree.Span,
	methods: Methods,
	scope: SpecimenScope,
	scoped: boolean,
	path: readonly string[] = [],
): readonly string[] {
	const inner = selectWithin(scan.functions, span)
	const found = selectWithin(scan.calls, span).flatMap((call) => {
		const { arguments: values, callee } = call
		if (scoped && inner.some(({ end, start }) => start <= call.start && end >= call.end)) return []
		if (callee.type !== 'MemberExpression' || callee.computed) return []
		const { name } = callee.property
		if (/^(?:querySelector(?:All)?|closest|matches)$/u.test(name)) {
			const text = readText(values[0], scope.strings)
			const reads = scoped
				? name.startsWith('query') && isHost(callee.object, scope.elements)
				: true
			return text !== undefined && reads ? [text] : []
		}
		const step = scan.code.slice(call.start, call.end)
		const method = methods.get(nameKey(callee.property))
		if (callee.object.type !== 'ThisExpression' || !method?.value.body || path.includes(step))
			return []
		return readSelectors(
			scan,
			method.value.body,
			methods,
			bindScope(method, values, scope),
			scoped,
			[...path, step],
		)
	})
	const accessors = selectWithin(scan.members, span).flatMap(({ name }) => {
		const method = methods.get(name)
		return method?.kind !== 'get' || !method.value.body || path.includes(name)
			? []
			: readSelectors(scan, method.value.body, methods, scope, scoped, [...path, name])
	})
	const read = scoped ? [] : selectWithin(scan.data, span).map(({ name }) => name)
	return [...new Set([...found, ...accessors, ...read])]
}

// Collects the fields that a stretch of a class writes or adds to, through the members it reaches.
function readFills(
	scan: SpecimenScan,
	span: ESTree.Span,
	methods: Methods,
	path: readonly string[] = [],
): readonly string[] {
	return selectWithin(scan.members, span).flatMap(({ end, name }) => {
		const body = path.includes(name) ? undefined : methods.get(name)?.value.body
		if (body) return readFills(scan, body, methods, [...path, name])
		return scan.writes.has(end) ? [name] : []
	})
}

// Cuts the statements of a constructor or of a `destroy`, each with what it looks for and fills.
function cutStatements(
	scan: SpecimenScan,
	method: ESTree.MethodDefinition | undefined,
	methods: Methods,
): readonly SpecimenStatement[] {
	const body = method?.value.body
	if (!method || !body) return []
	const [first] = method.value.params.flatMap((param) => collectBinds(param))
	const scope = { elements: new Set(first ? [first.name] : []), strings: new Map() }
	const held = new Map<string, readonly string[]>()
	return body.body.map((node, index) => {
		const part = cutPart(scan, node, body.body[index - 1]?.end ?? body.start + 1)
		const direct = readSelectors(scan, node, methods, scope, true)
		const reached = direct.length > 0 ? direct : part.uses.flatMap((name) => held.get(name) ?? [])
		const all = readSelectors(scan, node, methods, scope, false)
		const selectors = reached.length > 0 ? reached : all
		const hooked = selectors.every((selector) => HOOK.test(selector))
		const hooks = hooked ? [] : all.filter((selector) => HOOK.test(selector))
		const binds =
			node.type === 'VariableDeclaration'
				? node.declarations.flatMap(({ id }) => collectBinds(id).map(({ name }) => name))
				: node.type === 'ExpressionStatement' &&
					  node.expression.type === 'AssignmentExpression' &&
					  node.expression.left.type === 'MemberExpression' &&
					  node.expression.left.object.type === 'ThisExpression' &&
					  !node.expression.left.computed
					? [nameKey(node.expression.left.property)]
					: []
		for (const name of binds) held.set(name, selectors)
		// The registry reads the host of a component that hands itself over.
		const handed = part.text.includes('.own(this)') ? ['.element'] : []
		return {
			...part,
			uses: [...part.uses, ...handed],
			...(selectors.length > 0 ? { selectors: [...new Set(selectors)] } : {}),
			...(hooks.length > 0 ? { fills: [...new Set(readFills(scan, node, methods))], hooks } : {}),
			...(binds.length > 0 ? { binds } : {}),
		}
	})
}

// Removes the types and the TSDoc of a module and cuts it into the parts that a page can print.
async function cutModule(source: string): Promise<SpecimenModule> {
	const { $schema: _schema, overrides: _overrides, ...options } = formatting
	const bare = stripTypeScriptTypes(source)
	const plain = parseSync('specimen.js', bare)
		.comments.filter(({ type, value }) => type === 'Block' && value.startsWith('*'))
		.reduceRight((text, { end, start }) => text.slice(0, start) + text.slice(end), bare)
	const { code, errors } = await format('specimen.js', plain, {
		...options,
		endOfLine: 'lf',
		trailingComma: 'all',
		useTabs: true,
	})
	const [error] = errors
	if (error) throw new Error(error.message)
	const scan = scanModule(code)
	const imports: Record<string, string> = {}
	const parts: Record<string, SpecimenPart> = {}
	const classes: Record<string, SpecimenModule['classes'][string]> = {}
	for (const [index, node] of scan.program.body.entries()) {
		if (node.type === 'ImportDeclaration' && !/^\.|\?/u.test(node.source.value))
			for (const specifier of node.specifiers) {
				// No printed part uses a whole module; one that did would print a name that nothing declares.
				if (specifier.type === 'ImportNamespaceSpecifier') continue
				if (
					specifier.type !== 'ImportSpecifier' ||
					specifier.imported.type !== 'Identifier' ||
					specifier.imported.name !== specifier.local.name
				)
					throw new Error(
						`${specifier.local.name} is not the name that ${node.source.value} exports.`,
					)
				imports[specifier.local.name] = node.source.value
			}
		const declared = node.type === 'ExportNamedDeclaration' ? node.declaration : node
		if (declared?.type === 'ClassDeclaration' && declared.id) {
			const members: Record<string, SpecimenPart> = {}
			const fields: Record<string, SpecimenPart> = {}
			const methods = new Map(
				declared.body.body.flatMap((member) =>
					member.type === 'MethodDefinition' ? [[nameKey(member.key), member] as const] : [],
				),
			)
			const maker = methods.get('.constructor')
			for (const [place, member] of declared.body.body.entries()) {
				const edge = declared.body.body[place - 1]?.end ?? declared.body.start + 1
				const name = 'key' in member ? nameKey(member.key) : ''
				if (member.type === 'PropertyDefinition') fields[name] = cutPart(scan, member, edge)
				else if (name !== '.constructor' && name !== '.destroy')
					members[name] = cutPart(scan, member, edge)
			}
			classes[declared.id.name] = {
				fields,
				head: maker?.value.body
					? cutPart(scan, { end: maker.value.body.start + 1, start: maker.start }, maker.start)
					: { text: '', uses: [] },
				members,
				destroy: cutStatements(scan, methods.get('.destroy'), methods),
				statements: cutStatements(scan, maker, methods),
			}
		} else if (
			declared?.type === 'VariableDeclaration' ||
			declared?.type === 'FunctionDeclaration'
		) {
			const ids =
				declared.type === 'VariableDeclaration'
					? declared.declarations.flatMap(({ id }) => collectBinds(id))
					: collectBinds(declared.id)
			const { text, uses } = cutPart(scan, node, scan.program.body[index - 1]?.end ?? 0)
			for (const { name } of ids)
				parts[name] = {
					text: text.trimStart().replace(/^export /mu, ''),
					uses: uses.filter((use) => use !== name),
				}
		}
	}
	return { classes, imports, parts }
}

// Lists the modules that the printed code can come from.
function listSpecimens(root: string): readonly string[] {
	return [
		...readdirSync(resolvePath(root, 'sections')).map((name) => `sections/${name}`),
		...readdirSync(root),
	].filter((path) => path.endsWith('.ts') && !/(?:index|types|main)\.ts$/u.test(path))
}

// Cuts the classes of the sections, with the helpers, the constants, and the imports they reach.
async function cutSpecimens(root: string, paths: readonly string[]): Promise<SpecimenModule> {
	const modules = await Promise.all(
		paths.map(async (path) => ({
			path,
			...(await cutModule(readFileSync(resolvePath(root, path), 'utf8'))),
		})),
	)
	const classes = Object.fromEntries(
		modules.flatMap((module) =>
			module.path.startsWith('sections/') ? Object.entries(module.classes) : [],
		),
	)
	const listed = modules.flatMap(({ parts }) => Object.entries(parts))
	const parts = new Map(listed)
	const imports = new Map(modules.flatMap((module) => Object.entries(module.imports)))
	for (const module of modules) {
		for (const [name, part] of Object.entries(module.parts))
			if (parts.get(name) !== part)
				throw new Error(
					`${module.path} declares ${name}, which another module of the page declares.`,
				)
		for (const [name, source] of Object.entries(module.imports))
			if (imports.get(name) !== source)
				throw new Error(
					`${module.path} imports ${name} from ${source}, and another module does not.`,
				)
	}
	const known = new Set([...parts.keys(), ...imports.keys(), ...Object.keys(classes)])
	const reached = new Set([
		...modules.flatMap((module) =>
			module.path.startsWith('sections/') ? Object.keys(module.parts) : [],
		),
		...Object.values(classes).flatMap(({ fields, head, members, destroy, statements }) =>
			[
				head,
				...Object.values(fields),
				...Object.values(members),
				...destroy,
				...statements,
			].flatMap(({ uses }) => uses),
		),
	])
	for (const name of reached) for (const use of parts.get(name)?.uses ?? []) reached.add(use)
	return {
		classes: Object.fromEntries(
			Object.entries(classes).map(([name, item]) => {
				const own = new Set([
					...known,
					...Object.keys({ ...item.fields, ...item.members }),
					...item.statements.flatMap(({ binds }) => binds ?? []),
				])
				// A page reads the other accessors of a component from outside, and no printed script does.
				const inner = new Set(
					[item.head, ...Object.values(item.fields), ...item.destroy, ...item.statements].flatMap(
						({ uses }) => uses,
					),
				)
				for (const use of inner) for (const next of item.members[use]?.uses ?? []) inner.add(next)
				return [
					name,
					{
						fields: trimParts(Object.entries(item.fields), own),
						head: trimPart(item.head, own),
						members: trimParts(
							Object.entries(item.members).filter(([member]) => inner.has(member)),
							own,
						),
						destroy: item.destroy.map((part) => trimPart(part, own)),
						statements: item.statements.map((part) => trimPart(part, own)),
					},
				]
			}),
		),
		imports: Object.fromEntries([...imports].filter(([name]) => reached.has(name))),
		parts: trimParts(
			listed.filter(([name]) => reached.has(name)),
			known,
		),
	}
}

function trimPart<T extends SpecimenPart>(part: T, known: ReadonlySet<string>): T {
	return { ...part, uses: part.uses.filter((name) => known.has(name)) }
}

function trimParts(
	parts: ReadonlyArray<readonly [name: string, part: SpecimenPart]>,
	known: ReadonlySet<string>,
): Readonly<Record<string, SpecimenPart>> {
	return Object.fromEntries(parts.map(([name, part]) => [name, trimPart(part, known)]))
}

// Yields the parts of the classes in `app/browser/sections` for their barrel with the query `parts`,
// so the playground prints the code that runs an example from its one source.
function createSpecimenPlugin(): PluginOption {
	const root = resolveWorkspacePath('app/browser')
	return {
		name: 'orkestrel-specimen-parts',
		enforce: 'pre',
		async load(id) {
			if (!id.endsWith('/sections/index.ts?parts')) return undefined
			const paths = listSpecimens(root)
			for (const path of paths) this.addWatchFile(resolvePath(root, path))
			return {
				code: `export default ${JSON.stringify(await cutSpecimens(root, paths))}`,
				moduleType: 'js',
			}
		},
	}
}

export function appBrowser(override?: UserConfig): UserConfig {
	const output = 'dist/app/browser'
	const project: UserConfig = {
		resolve,
		optimizeDeps,
		plugins: [
			outputBoundary(output),
			environmentBoundary('app/browser'),
			createSpecimenPlugin(),
			renderHold(),
			vue(),
		],
		root: resolveWorkspacePath('app/browser'),
		publicDir: false,
		build: {
			assetsInlineLimit: 0,
			emptyOutDir: true,
			outDir: resolveWorkspacePath(output),
			rolldownOptions: {
				onLog: enforceBuildLog,
				input: resolveWorkspacePath('app/browser/index.html'),
			},
		},
		test: {
			name: { label: 'app:browser', color: 'blue' },
			// A case can mount the whole showcase, which outlasts the 15-second default on a contended host.
			testTimeout: 60_000,
			root: resolveWorkspacePath('.'),
			dir: resolveWorkspacePath('.'),
			include: ['tests/app/browser/**/*.test.ts'],
			exclude: ['tests/app/browser/integration.test.ts'],
			setupFiles: ['./tests/setup.ts', './tests/setupBrowser.ts'],
			browser: {
				enabled: true,
				provider: playwright(browserOptions),
				commands,
				screenshotDirectory: screenshots,
				instances: [{ browser: 'chromium', headless: true }],
			},
			fileParallelism: false,
			sequence: { groupOrder: 1 },
		},
	}
	return mergeOverride(project, override)
}

const showcaseStamp: PluginOption = {
	name: 'orkestrel-showcase-html',
	enforce: 'post',
	generateBundle(_, bundle) {
		for (const file of Object.values(bundle)) {
			if (
				file.type === 'asset' &&
				typeof file.source === 'string' &&
				file.fileName.endsWith('.html')
			) {
				file.source = stampPage(hashShowcasePolicy(file.source))
			}
		}
	},
}

function createShowcaseNaming(application: string): PluginOption {
	return {
		name: 'orkestrel-showcase-name',
		enforce: 'post',
		writeBundle(options) {
			if (options.dir === undefined) throw new Error('The showcase output is absent.')
			renameSync(
				resolvePath(options.dir, 'index.html'),
				resolvePath(options.dir, application + '.html'),
			)
		},
	}
}

export function appShowcase(mode: string, override?: UserConfig): UserConfig {
	const application = resolveApplication(mode, applications)
	const output = 'showcase'
	const showcase: UserConfig = {
		plugins: [
			outputBoundary(output),
			viteSingleFile({
				removeViteModuleLoader: true,
				useRecommendedBuildConfig: true,
			}),
			showcaseStamp,
			createShowcaseNaming(application),
		],
		build: {
			// The `appBrowser` factory sets `assetsInlineLimit` to 0, so every asset becomes
			// its own file, and 4096 is Vite's own default put back. The `viteSingleFile`
			// plugin overwrites the value while the `useRecommendedBuildConfig` option stays
			// true, so this line takes effect only in a workspace that turns that option off.
			assetsInlineLimit: 4096,
			cssMinify: 'lightningcss',
			emptyOutDir: false,
			minify: 'oxc',
			modulePreload: false,
			outDir: resolveWorkspacePath(output),
			reportCompressedSize: false,
			sourcemap: false,
			target: 'esnext',
		},
	}
	return applications[application](mergeOverride(showcase, override))
}

// Replace the journey fields directly: merging would concatenate the ordinary include
// and retain the exclusion of the journey suite.
export function appJourney(
	variant: JourneyVariant,
	mode?: string,
	override?: UserConfig,
): UserConfig {
	const application = resolveApplication(mode, applications)
	const browser = applications[application]()
	const project: UserConfig = {
		...browser,
		test: {
			...browser.test,
			name: { label: `journey:${variant.name}`, color: 'green' },
			include: [`tests/app/${application}/integration.test.ts`],
			exclude: [],
			browser: {
				...browser.test?.browser,
				enabled: true,
				// The runner UI CSS-scales the tester iframe, which scales observer root bounds and margins.
				ui: false,
				viewport: { width: variant.width, height: variant.height },
				instances: (browser.test?.browser?.instances ?? []).map(
					({ name: _name, ...instance }) => instance,
				),
			},
		},
	}
	return mergeOverride(project, override)
}

export function appVue(override?: UserConfig): UserConfig {
	const output = 'dist/app/vue'
	const browser = appBrowser()
	const project: UserConfig = {
		...browser,
		optimizeDeps: { include: [...optimizeDeps.include, 'vue'] },
		plugins: [outputBoundary(output), environmentBoundary('app/vue'), renderHold(), vue()],
		root: resolveWorkspacePath('app/vue'),
		build: {
			...browser.build,
			outDir: resolveWorkspacePath(output),
			rolldownOptions: {
				...browser.build?.rolldownOptions,
				input: resolveWorkspacePath('app/vue/index.html'),
			},
		},
		test: {
			...browser.test,
			name: { label: 'app:vue', color: 'magenta' },
			browser: {
				...browser.test?.browser,
				instances: (browser.test?.browser?.instances ?? []).map(
					({ name: _name, ...instance }) => instance,
				),
			},
			include: ['tests/app/vue/**/*.test.ts'],
			exclude: ['tests/app/vue/integration.test.ts'],
		},
	}
	return mergeOverride(project, override)
}

export function policy(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'policy', color: 'white' },
			include: ['tests/policy.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

export function config(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'config', color: 'yellow' },
			include: ['tests/config.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
			// A config test validates every target wrapper, spawns the real linter twice under
			// 15-second child caps, and rolls one face up through the compiler and the extractor it
			// spawns, so this budget clears the capped pair with room for a contended host.
			testTimeout: 60_000,
		},
	}
	return mergeOverride(project, override)
}

export function setup(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'setup', color: 'white' },
			include: ['tests/setup*.test.ts'],
			exclude: ['tests/setupBrowser.test.ts', 'tests/setupStyles.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			pool: 'threads',
			isolate: false,
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

export function setupBrowser(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		optimizeDeps: { include: [...optimizeDeps.include, 'vue'] },
		plugins: [createSpecimenPlugin(), vue()],
		test: {
			name: { label: 'setup:browser', color: 'blue' },
			// A case can mount the whole showcase, which outlasts the 15-second default on a contended host.
			testTimeout: 60_000,
			include: ['tests/setupBrowser.test.ts', 'tests/setupStyles.test.ts'],
			setupFiles: ['./tests/setup.ts', './tests/setupBrowser.ts'],
			browser: {
				enabled: true,
				provider: playwright(browserOptions),
				commands,
				screenshotDirectory: screenshots,
				instances: [{ browser: 'chromium', headless: true }],
			},
		},
	}
	return mergeOverride(project, override)
}

export function guides(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		plugins: [createSpecimenPlugin()],
		test: {
			name: { label: 'guides', color: 'green' },
			include: ['tests/guides.test.ts'],
			exclude: ['tests/src/**/*.test.ts', 'tests/app/**/*.test.ts', 'tests/setup.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

// Where this package drifts from the official tooling it stays compatible with.
// The subject is this package, so the proof is hermetic and stays in `npm test`.
export function conformance(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'conformance', color: 'magenta' },
			include: ['tests/conformance.test.ts'],
			setupFiles: ['./tests/setup.ts', './tests/setupServer.ts'],
			pool: 'threads',
			isolate: false,
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

// The laws this package states about its own real tree.
// Standalone Node proof; reads the tree without a build, install, or service.
export function tree(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'tree', color: 'magenta' },
			include: ['tests/tree.test.ts'],
			setupFiles: ['./tests/setup.ts', './tests/setupServer.ts'],
			pool: 'threads',
			isolate: false,
			environment: 'node',
			browser: { enabled: false },
		},
	}
	return mergeOverride(project, override)
}

export function distribution(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'distribution', color: 'cyan' },
			include: ['tests/distribution.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			testTimeout: 120_000,
			hookTimeout: 120_000,
			fileParallelism: false,
			sequence: { groupOrder: 1 },
		},
	}
	return mergeOverride(project, override)
}

export function integration(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		test: {
			include: ['tests/integration.test.ts'],
		},
	}
	return sheetProject('integration', mergeOverride(project, override))
}

// A browser-hosted face's bench reads host APIs that Node lacks, so only `bench:browser` runs it.
const browserBenches = [
	'tests/src/styles/**/*.bench.ts',
	'tests/src/onehalf/**/*.bench.ts',
	'tests/src/highcontrast/**/*.bench.ts',
	'tests/src/bootstrap/**/*.bench.ts',
	'tests/src/browser/**/*.bench.ts',
	'tests/src/vue/**/*.bench.ts',
	'tests/app/browser/**/*.bench.ts',
	'tests/app/vue/**/*.bench.ts',
]

// A workbench, not a proof. No gate selects this project. Run in test mode by the
// `test:probe` script, it collects `tmp/probes/**/*.test.ts`. Run in benchmark mode by the
// `test:bench` script, it collects `*.bench.ts` files under `tmp/probes` and `tests`, other
// than a browser-hosted face's benches. Each benchmark is a regular test that uses its
// context's `bench` fixture and awaits `bench(name, options, fn).run()` or `bench.compare(...)`.
export function probe(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		test: {
			name: { label: 'probe', color: 'black' },
			include: ['tmp/probes/**/*.test.ts'],
			setupFiles: ['./tests/setup.ts'],
			environment: 'node',
			browser: { enabled: false },
			fileParallelism: false,
			sequence: { groupOrder: 1 },
			pool: 'threads',
			benchmark: {
				include: ['tmp/probes/**/*.bench.ts', 'tests/**/*.bench.ts'],
				// A set `exclude` replaces Vitest's default, so the default is kept.
				exclude: [...defaultExclude, ...browserBenches],
			},
		},
	}
	return mergeOverride(project, override)
}

// Runs the browser benches in Playwright Chromium beside the `probe` workbench, through the
// `test:bench` script. No gate selects this project, and it collects no test file.
export function benchBrowser(override?: UserConfig): UserConfig {
	const project: UserConfig = {
		resolve,
		optimizeDeps: { include: [...optimizeDeps.include, 'vue'] },
		plugins: [vue()],
		test: {
			name: { label: 'bench:browser', color: 'black' },
			include: [],
			setupFiles: ['./tests/setup.ts', './tests/setupBrowser.ts'],
			browser: {
				enabled: true,
				provider: playwright(browserOptions),
				commands,
				screenshotDirectory: screenshots,
				instances: [{ browser: 'chromium', headless: true }],
			},
			benchmark: { include: browserBenches },
		},
	}
	return mergeOverride(project, override)
}

export default defineConfig({
	plugins: [createProgressPlugin()],
	resolve,
	test: {
		// Keep off: Vitest fsModuleCache misses --no-save installs; saves under 7% (2026-12-05).
		fsModuleCache: false,
		projects: [
			'./configs/src/vite.styles.config.ts',
			'./configs/src/vite.onehalf.config.ts',
			'./configs/src/vite.highcontrast.config.ts',
			'./configs/src/vite.bootstrap.config.ts',
			srcCore,
			srcBrowser,
			srcVue,
			appCore,
			appBrowser,
			appVue,
			policy,
			config,
			setup,
			setupBrowser,
			guides,
			conformance,
			tree,
			distribution,
			integration,
			probe,
			benchBrowser,
		],
	},
})
