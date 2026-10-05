import type { Guard } from '@orkestrel/contract'
import type { __unstable__loadDesignSystem } from 'tailwindcss'
import {
	arrayOf,
	isArray,
	isBoolean,
	isNumber,
	isNullableString,
	isRecord,
	isString,
	recordOf,
	whereOf,
} from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'
import { escapeRegExp } from '@orkestrel/guide'

/** Records an admitted guide citation and its location. */
export interface CaseCitation {
	readonly span: string
	readonly line: number
	readonly rule: 'word' | 'column'
}

/** Records a registration title, its modifiers, its matcher, and its optional disk location. */
export interface CaseTitle {
	readonly title: string
	readonly line: number
	readonly modifiers: readonly string[]
	readonly file?: string
	readonly matcher: RegExp | undefined
}

/** Maps quoted escape letters to their decoded values. */
export const CASE_ESCAPES: Readonly<Record<string, string>> = Object.freeze({
	n: '\n',
	r: '\r',
	t: '\t',
	b: '\b',
	f: '\f',
	v: '\v',
	'0': '\0',
})

/**
 * Reads one lexical token, preserving literal values and hiding comments and string contents.
 * @param source - TypeScript source text.
 * @param offset - Offset at which to start reading, including trivia.
 * @param previous - Preceding token, used to distinguish division from a regular expression. Default: an empty string.
 * @returns Token bounds and text, with a decoded title for string tokens.
 * @example
 * readCaseToken(" 'panel'", 0).title // 'panel'
 */
export function readCaseToken(
	source: string,
	offset: number,
	previous = '',
): {
	readonly start: number
	readonly end: number
	readonly text: string
	readonly title?: string
} {
	let start = offset
	while (start < source.length) {
		const trivia = /^(?:\s+|\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$))/u.exec(source.slice(start))
		if (trivia === null) break
		start += trivia[0].length
	}
	const quote = source[start]
	if (quote === "'" || quote === '"' || quote === '`') {
		let title = ''
		let end = start + 1
		while (end < source.length) {
			const character = source[end]
			if (character === quote)
				return { start, end: end + 1, text: source.slice(start, end + 1), title }
			if (quote === '`' && source.startsWith('${', end)) {
				const closing = scanCaseGroup(source, end + 1)
				if (closing === undefined) break
				title += '${...}'
				end = closing
			} else if (character === '\\') {
				const escape =
					/^\\(?:u\{([\da-fA-F]+)\}|u([\da-fA-F]{4})|x([\da-fA-F]{2})|(\r\n|[\s\S]))/u.exec(
						source.slice(end),
					)
				if (escape === null) break
				const hex = escape[1] ?? escape[2] ?? escape[3]
				const value = escape[4] ?? ''
				if (hex !== undefined) {
					const point = Number.parseInt(hex, 16)
					if (point > 0x10ffff) break
					title += String.fromCodePoint(point)
				} else if (!/^[\r\n\u2028\u2029]/u.test(value)) {
					title += CASE_ESCAPES[value] ?? value
				}
				end += escape[0].length
			} else {
				if (quote !== '`' && /[\r\n\u2028\u2029]/u.test(character ?? ''))
					return { start, end, text: source.slice(start, end) }
				if (character === '\r') {
					title += '\n'
					end += source[end + 1] === '\n' ? 2 : 1
				} else {
					title += character
					end += 1
				}
			}
		}
		return { start, end: source.length, text: source.slice(start) }
	}
	const identifier = /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(previous)
	const keyword =
		/^(?:await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|false|finally|for|function|if|import|in|instanceof|let|new|null|return|super|switch|this|throw|true|try|typeof|var|void|while|with|yield|implements|interface|package|private|protected|public|static)$/u.test(
			previous,
		)
	const division =
		(identifier && !keyword) ||
		/^\d/u.test(previous) ||
		/^["'`]/u.test(previous) ||
		previous === ')' ||
		previous === ']'
	if (quote === '/' && !division) {
		const expression = /^\/(?:\\[^\r\n]|\[(?:\\[^\r\n]|[^\]\\\r\n])*\]|[^/\\[\r\n])+\/[a-z]*/u.exec(
			source.slice(start),
		)
		if (expression !== null)
			return { start, end: start + expression[0].length, text: expression[0] }
	}
	const text = /^[\w$]+|=>|&&|\|\||\?\?|[^\s]/u.exec(source.slice(start))?.[0] ?? ''
	return { start, end: start + text.length, text }
}

/**
 * Skips a balanced bracket group while ignoring brackets in comments and literals.
 * @param source - TypeScript source text.
 * @param offset - Opening parenthesis, brace, bracket, or type-argument angle offset.
 * @returns Offset after the matching close, or undefined for malformed groups.
 * @example
 * scanCaseGroup('(false)', 0) // 7
 */
export function scanCaseGroup(source: string, offset: number): number | undefined {
	const opening = source[offset]
	if (opening === undefined || !'([{<'.includes(opening)) return undefined
	const pending = [opening]
	let end = offset + 1
	let previous = opening
	while (end < source.length) {
		const token = readCaseToken(source, end, previous)
		if (token.end <= end || token.text === '') return undefined
		if ('([{'.includes(token.text) || (opening === '<' && token.text === '<'))
			pending.push(token.text)
		else if (')]}'.includes(token.text) || (opening === '<' && token.text === '>')) {
			if ('([{<'.indexOf(pending.pop() ?? '') !== ')]}>'.indexOf(token.text)) return undefined
			if (pending.length === 0) return token.end
		}
		previous = token.text
		end = token.end
	}
	return undefined
}

/**
 * Reads literal titles from bounded Vitest registration forms outside comments and strings.
 * @param source - TypeScript source text.
 * @returns Decoded title records and the number of registration heads encountered.
 * @remarks Reads only the registration grammar and never evaluates code.
 * @example
 * readCaseRegistrations("it('opens', () => {})").titles[0]?.title // 'opens'
 */
export function readCaseRegistrations(source: string): {
	readonly titles: readonly CaseTitle[]
	readonly heads: number
} {
	const titles: CaseTitle[] = []
	let heads = 0
	let offset = 0
	let previous = ''
	while (offset < source.length) {
		const head = readCaseToken(source, offset, previous)
		if (head.end <= offset) break
		if (['it', 'test', 'describe'].includes(head.text) && previous !== '.') {
			let next = readCaseToken(source, head.end, head.text)
			const modifiers: string[] = []
			if (
				next.text === '(' ||
				(next.text === '.' &&
					/^(?:skip|only|todo|concurrent|each|skipIf|runIf)$/u.test(
						readCaseToken(source, next.end, '.').text,
					))
			)
				heads += 1
			while (next.text === '.') {
				const modifier = readCaseToken(source, next.end, '.')
				modifiers.push(modifier.text)
				next = readCaseToken(source, modifier.end, modifier.text)
				if (next.text === '<') {
					const end = scanCaseGroup(source, next.start)
					if (end === undefined) {
						next = modifier
						break
					}
					next = readCaseToken(source, end, '>')
				}
				if (['each', 'skipIf', 'runIf'].includes(modifier.text) && next.text === '(') {
					const end = scanCaseGroup(source, next.start)
					if (end === undefined) {
						next = modifier
						break
					}
					next = readCaseToken(source, end, ')')
				} else if (!['skip', 'only', 'todo', 'concurrent'].includes(modifier.text)) {
					next = modifier
					break
				}
			}
			if (next.text === '(') {
				const argument = readCaseToken(source, next.end, '(')
				const following = readCaseToken(source, argument.end, argument.text)
				if (argument.title !== undefined && [',', ')'].includes(following.text)) {
					titles.push({
						title: argument.title,
						line: source.slice(0, argument.start).split(/\r\n|[\r\n\u2028\u2029]/u).length,
						modifiers,
						matcher: buildCaseMatcher(argument.title),
					})
				}
			}
		}
		previous = head.text
		offset = head.end
	}
	return { titles, heads }
}

/**
 * Reads case citations outside fenced examples with their opening line and admission rule.
 * @param guide - Markdown guide text.
 * @returns Word citations and single-span cells under Case or Cases headers.
 * @example
 * readCaseCitations('The `opens a panel` case')[0]?.line // 1
 */
export function readCaseCitations(guide: string): readonly CaseCitation[] {
	const citations: CaseCitation[] = []
	const lines = guide.split(/\r?\n/u)
	let offset = 0
	let columns: readonly number[] = []
	let fence = ''
	for (const [index, line] of lines.entries()) {
		const marker = /^\s*(`{3,}|~{3,})/u.exec(line)?.[1]
		if (marker !== undefined) {
			if (fence === '') fence = marker
			else if (marker[0] === fence[0] && marker.length >= fence.length) fence = ''
		} else if (fence === '') {
			const cells = line.split('|')
			if (!line.startsWith('|')) columns = []
			if (line.startsWith('|') && /^\|[\s:|-]+\|\s*$/u.test(lines[index + 1] ?? '')) {
				columns = cells.flatMap((cell, column) => (/^Cases?$/u.test(cell.trim()) ? [column] : []))
			}
			for (const match of line.matchAll(/`([^`]+)`/gu)) {
				const span = match[1]
				if (span === undefined) continue
				const column = line.slice(0, match.index).split('|').length - 1
				const suffix = guide.slice(offset + match.index + match[0].length)
				if (columns.includes(column) && cells[column]?.trim() === match[0]) {
					citations.push({ span, line: index + 1, rule: 'column' })
				} else if (/^(?:\s|[),]|and\b|`[^`]+`)*cases?\b/u.test(suffix)) {
					citations.push({ span, line: index + 1, rule: 'word' })
				}
			}
		}
		offset += line.length + (guide[offset + line.length] === '\r' ? 2 : 1)
	}
	return citations
}

/**
 * Builds an anchored literal title matcher with Vitest fields widened to arbitrary text.
 * @param title - A parsed title with template expressions represented as placeholder fields.
 * @returns The matcher, or undefined when the literal text has no letter or digit.
 * @example
 * buildCaseMatcher('opens %s panels')?.test('opens three panels') // true
 */
export function buildCaseMatcher(title: string): RegExp | undefined {
	let pattern = ''
	let literal = ''
	let offset = 0
	for (const match of title.matchAll(/%[sd]|\$[\w]+|\$\{[^}]*\}/gu)) {
		const part = title.slice(offset, match.index)
		literal += part
		pattern += escapeRegExp(part) + '[\\s\\S]*'
		offset = match.index + match[0].length
	}
	literal += title.slice(offset)
	if (!/[\p{L}\p{N}]/u.test(literal)) return undefined
	pattern += escapeRegExp(title.slice(offset))
	return new RegExp(`^(?:${pattern})$`, 'u')
}

/**
 * Filters citations without a stored matcher from a non-todo title.
 * @param citations - Admitted guide spans.
 * @param titles - Title records with stored matchers; neither collection is modified.
 * @returns Unresolved citation records.
 * @example
 * filterUnresolvedCases(readCaseCitations('`missing` case'), [])[0]?.span // 'missing'
 */
export function filterUnresolvedCases(
	citations: readonly CaseCitation[],
	titles: readonly CaseTitle[],
): readonly CaseCitation[] {
	return citations.filter(
		({ span }) =>
			!titles.some(({ matcher, modifiers }) => !modifiers.includes('todo') && matcher?.test(span)),
	)
}

/**
 * Describes unresolved citations with their guide lines.
 * @param unresolved - Unresolved citation records.
 * @returns One line per unresolved span, or an empty string when every span resolves.
 * @example
 * describeUnresolvedCases(readCaseCitations('`missing` case')) // '1: missing'
 */
export function describeUnresolvedCases(unresolved: readonly CaseCitation[]): string {
	return unresolved.map(({ line, span }) => `${line}: ${span}`).join('\n')
}

/** Carries a relative load between styles faces at its source location. */
export interface StyleLoad {
	readonly file: string
	readonly line: number
	readonly statement: string
	readonly target: string
}

/** Separates the permitted Sass reuse from forbidden cross-face loads. */
export interface StyleLoadResult {
	readonly admitted: readonly StyleLoad[]
	readonly violations: readonly StyleLoad[]
}

/** Pins the shipped Sass reuse locations independently of disk discovery. */
export const STYLE_LOAD_SAMPLE: ReadonlyMap<string, string> = Object.freeze(
	new Map([
		[
			'src/tailwindcss/index.scss',
			"@use 'tokens';\n@use '../bootstrap/reset';\n@use '../bootstrap/elements' as bootstrap-elements;\n@use '../bootstrap/components' as bootstrap-components;\n@use '../bootstrap/utilities' as bootstrap-utilities;",
		],
		[
			'src/tailwindcss/_tokens.scss',
			'\n'.repeat(421) + "@use '../bootstrap/tokens' with ($reset: true);",
		],
	]),
)

/** Names the forbidden edges planted into independent source copies. */
export const STYLE_LOAD_CONTROLS = Object.freeze([
	{ file: 'src/styles/_tokens.scss', statement: '@use', target: '../tailwindcss/tokens' },
	{ file: 'src/styles/_tokens.scss', statement: '@forward', target: '../bootstrap/mixins' },
	{
		file: 'src/bootstrap/components/_index.scss',
		statement: '@use',
		target: '../../tailwindcss/mixins',
	},
])

/** Isolates each required conjunct of the Sass reuse admission rule. */
export const STYLE_LOAD_EDGES = Object.freeze([
	{
		file: 'src/styles/index.scss',
		text: "@use '../bootstrap/tokens';",
		statement: '@use',
		target: '../bootstrap/tokens',
	},
	{
		file: 'src/tailwindcss/index.scss',
		text: "@forward '../bootstrap/mixins';",
		statement: '@forward',
		target: '../bootstrap/mixins',
	},
	{
		file: 'src/tailwindcss/index.scss',
		text: "@import '../bootstrap/reset';",
		statement: '@import',
		target: '../bootstrap/reset',
	},
	{
		file: 'src/tailwindcss/index.scss',
		text: "@include meta.load-css('../bootstrap/components');",
		statement: 'meta.load-css()',
		target: '../bootstrap/components',
	},
	{
		file: 'src/tailwindcss/index.scss',
		text: "@use '../styles/tokens';",
		statement: '@use',
		target: '../styles/tokens',
	},
])

/**
 * Infers a workspace path key's styles face after collapsing dot segments.
 * @param path - A slash-separated workspace path key.
 * @returns The styles face, or undefined outside the styles population.
 * @example
 * inferStyleFace('src/tailwindcss/../bootstrap/tokens') // 'bootstrap'
 */
export function inferStyleFace(path: string): string | undefined {
	const segments: string[] = []
	for (const segment of path.split('/')) {
		if (segment === '..') segments.pop()
		else if (segment !== '.' && segment !== '') segments.push(segment)
	}
	const face = segments[1]
	return segments[0] === 'src' &&
		face !== undefined &&
		['bootstrap', 'tailwindcss', 'styles'].includes(face)
		? face
		: undefined
}

/**
 * Scans literal Sass loads for forbidden crossings between styles faces.
 * @param files - Workspace path keys and unchanged source text.
 * @returns Source locations admitted only for Tailwind Sass uses of Bootstrap, and violations.
 * @example
 * scanStyleLoads(new Map([['src/styles/index.scss', "@use '../bootstrap/tokens';"]])).violations
 */
export function scanStyleLoads(files: ReadonlyMap<string, string>): StyleLoadResult {
	const admitted: StyleLoad[] = []
	const violations: StyleLoad[] = []
	for (const [file, text] of files) {
		const face = inferStyleFace(file)
		if (face === undefined || !file.endsWith('.scss')) continue
		// Preserve offsets and quoted comment markers so diagnostics refer to the original text.
		const source = text.replace(
			/'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|`(?:\\[\s\S]|[^`\\])*`|\/\*[\s\S]*?\*\/|url\(\s*[^'"\s)]*\)|\/\/[^\r\n]*/gu,
			(fragment) => (fragment.startsWith('/') ? fragment.replace(/[^\r\n]/gu, ' ') : fragment),
		)
		const quoted = String.raw`(?:'(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*"|\x60(?:\\[\s\S]|[^\x60\\])*\x60)`
		const pattern = String.raw`@import\b\s*(?<imports>(?:${quoted}|[^;])*)|(?<statement>@(?:use|forward)\b|\bmeta\.load-css\s*\()\s*(?:\$url\s*:\s*)?(?<targets>${quoted})|${quoted}`
		for (const match of source.matchAll(new RegExp(pattern, 'gu'))) {
			const targets = match.groups?.imports ?? match.groups?.targets
			const statement =
				match.groups?.imports !== undefined
					? '@import'
					: match.groups?.statement?.replace(/\s*\($/u, '()')
			if (statement === undefined || targets === undefined) continue
			for (const literal of targets.matchAll(
				new RegExp(String.raw`${quoted}|url\(\s*(?<url>[^'"\s)]+)\s*\)`, 'gu'),
			)) {
				const target = literal.groups?.url ?? literal[0].slice(1, -1)
				if (!/^\.\.?\//u.test(target)) continue
				const destination = inferStyleFace(file.slice(0, file.lastIndexOf('/') + 1) + target)
				if (destination === undefined || destination === face) continue
				const load = {
					file,
					line: source.slice(0, match.index).split(/\r\n|\n/u).length,
					statement,
					target,
				}
				if (face === 'tailwindcss' && statement === '@use' && destination === 'bootstrap')
					admitted.push(load)
				else violations.push(load)
			}
		}
	}
	return {
		admitted,
		violations: violations.sort(
			(left, right) => left.file.localeCompare(right.file) || left.line - right.line,
		),
	}
}

/** Carries a Chromium palette serialization and its rounding provenance. */
export interface PaletteRow {
	readonly name: string
	readonly raw: string
	readonly hex: string
	readonly rounding?: 'chromium'
}

/** Pins palette serializations to the Chromium major that produced them. */
export interface PaletteRecord {
	readonly chromium: number
	readonly rows: readonly PaletteRow[]
}

/** Carries a lifted color's spellings, mapped values, and evaluable origin. */
export interface TokenColor {
	readonly lifted: string
	readonly spellings: readonly string[]
	readonly token: string
	readonly light: string
	readonly dark: string
	readonly origin: string
	readonly context?: 'dark'
}

/** Carries an OKLCH color's sRGB gamut membership and how far its per-channel clip moves it. */
export interface TokenGamut {
	readonly outside: boolean
	readonly distance: number
}

/** Carries a role-keyed scale substitution or an explicitly kept literal. */
export interface TokenMeasure {
	readonly role: string
	readonly literal: string
	readonly value: string
	readonly token?: string
}

/** Carries an amount derivation at its Bootstrap selector and property. */
export interface TokenAmount {
	readonly selector: string
	readonly property: string
	readonly original: string
	readonly tuned: string
	readonly origin: string
}

/** Carries the token map and the declared gaps in its Sass oracle join. */
export interface TokenRecord {
	readonly palette: readonly TokenColor[]
	readonly scale: readonly TokenMeasure[]
	readonly kept: readonly TokenMeasure[]
	readonly amounts: readonly TokenAmount[]
	readonly unjoined: readonly string[]
}

/** Carries one bounded color occurrence in a lifted declaration. */
export interface TokenOccurrence {
	readonly literal: string
	readonly lifted: string
	readonly offset: number
}

/** Carries a declaration's identity for the Node token proofs. */
export interface TokenDeclaration {
	readonly selector: string
	readonly property: string
	readonly value: string
}

/**
 * Reads Bootstrap's role bases or their mapped palette counterparts.
 * @param declarations - Parsed lifted declarations.
 * @param record - The token record whose origins name roles.
 * @param palette - The independent Chromium palette.
 * @param mapped - If true, reads mapped bases; if false, reads Bootstrap bases.
 * @returns Role colors used by the origin evaluator.
 * @example
 * readTokenBases(declarations, record, palette, false).get('primary')
 */
export function readTokenBases(
	declarations: readonly TokenDeclaration[],
	record: TokenRecord,
	palette: PaletteRecord,
	mapped: boolean,
): ReadonlyMap<string, string> {
	const bases = new Map<string, string>()
	for (const row of declarations) {
		const selector = row.selector.replace(/["'\s]/gu, '')
		if (
			(selector.includes(':root') || selector === '[data-bs-theme=dark]') &&
			/^(?:#[\da-f]+|rgba?\(|\d+,)/iu.test(row.value)
		) {
			const name = row.property.replace(/^--bs-/u, '')
			const color = encodeTokenHex(readTokenChannels(row.value))
			bases.set((selector === '[data-bs-theme=dark]' ? 'dark:' : 'light:') + name, color)
			if (selector.includes(':root')) bases.set(name, color)
		}
		const button = /^\.btn-([a-z]+)$/u.exec(selector)
		if (button && row.property === '--bs-btn-color' && row.value.startsWith('#'))
			bases.set('button-' + requireValue(button[1]), encodeTokenHex(readTokenChannels(row.value)))
		const table = /^\.table-([a-z]+)$/u.exec(selector)
		if (table && row.property === '--bs-table-bg')
			bases.set('table-' + requireValue(table[1]), encodeTokenHex(readTokenChannels(row.value)))
		if (table && row.property === '--bs-table-color')
			bases.set(
				'table-text-' + requireValue(table[1]),
				encodeTokenHex(readTokenChannels(row.value)),
			)
	}
	if (!mapped) return bases
	const colors = new Map(palette.rows.map((row) => [row.name, row.hex]))
	const mappedBases = new Map<string, string>()
	for (const [name, literal] of bases) {
		const row = record.palette.find(
			(entry) => entry.lifted === literal && entry.context === undefined,
		)
		if (row && row.token !== '')
			mappedBases.set(
				name,
				requireValue(colors.get(row.token), 'Missing palette token: ' + row.token),
			)
		else mappedBases.set(name, literal)
	}
	for (const row of record.palette) {
		const named = /^(?:base|step)\(([^)]+)\)$/u.exec(row.origin)
		if (named)
			mappedBases.set(
				requireValue(named[1]),
				requireValue(colors.get(row.token), 'Missing palette token: ' + row.token),
			)
	}
	return mappedBases
}

/**
 * Reads the two-way lifted population and identity constraints.
 * @param record - The candidate token record.
 * @param declarations - All lifted declarations.
 * @param kept - The output declarations against which kept values are compared.
 * @returns Diagnostics for unrecorded sites, orphan rows, or changed kept values.
 * @example
 * readTokenCoverage(record, declarations, declarations) // []
 */
export function readTokenCoverage(
	record: TokenRecord,
	declarations: readonly TokenDeclaration[],
	kept: readonly TokenDeclaration[],
): readonly string[] {
	const errors: string[] = []
	const seen = new Set<string>()
	for (const declaration of declarations) {
		for (const occurrence of collectTokenColors(
			declaration.property + ': ' + declaration.value + ';',
		)) {
			const context =
				declaration.selector.replace(/["'\s]/gu, '') === '[data-bs-theme=dark]' &&
				/^--bs-(body-color|secondary-color|tertiary-color)(-rgb)?$/u.test(declaration.property) &&
				occurrence.lifted === '#dee2e6'
					? 'dark'
					: undefined
			const row = record.palette.find(
				(entry) => entry.lifted === occurrence.lifted && entry.context === context,
			)
			if (!row || !row.spellings.includes(occurrence.literal))
				errors.push('Unrecorded literal: ' + occurrence.literal)
			else seen.add(row.lifted + (row.context ?? ''))
		}
	}
	for (const row of record.palette)
		if (!seen.has(row.lifted + (row.context ?? '')))
			errors.push('Orphan palette row: ' + row.lifted)
	for (const row of record.kept) {
		if (row.literal !== row.value) errors.push('Changed kept value: ' + row.literal)
		const spelling = new RegExp(
			row.literal.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&') +
				(row.literal.startsWith('#') ? '(?![\\da-f])' : ''),
			'gu',
		)
		const sources = declarations.filter((declaration) =>
			row.role === 'color'
				? [...declaration.value.matchAll(spelling)].length > 0
				: row.role === 'radius-pill'
					? declaration.property === '--bs-border-radius-pill'
					: row.role.startsWith('.modal')
						? declaration.selector.replace(/\s/gu, '') === row.role.replace(/\s/gu, '') &&
							declaration.property === '--bs-modal-width'
						: false,
		)
		for (const source of sources) {
			const target = kept.find(
				(declaration) =>
					declaration.selector.replace(/["'\s]/gu, '') ===
						source.selector.replace(/["'\s]/gu, '') &&
					declaration.property === source.property &&
					[...declaration.value.matchAll(spelling)].length ===
						[...source.value.matchAll(spelling)].length,
			)
			if (!target)
				errors.push('Changed kept declaration: ' + source.selector + ' / ' + source.property)
		}
	}
	return errors
}

/**
 * Reads the map as a function with its sole admitted dark-body exception.
 * @param record - The candidate token record.
 * @returns Conflicting or undeclared context keys.
 * @example
 * readTokenFunctions(record) // []
 */
export function readTokenFunctions(record: TokenRecord): readonly string[] {
	const seen = new Set<string>()
	const errors: string[] = []
	for (const row of record.palette) {
		const key = row.lifted + (row.context ? '@' + row.context : '')
		if (seen.has(key) || row.light !== row.dark) errors.push('Conflicting token: ' + key)
		if (row.context && (key !== '#dee2e6@dark' || row.token !== '--color-gray-200'))
			errors.push('Unexpected context: ' + key)
		seen.add(key)
	}
	if (!seen.has('#dee2e6@dark')) errors.push('Missing context: #dee2e6@dark')
	return errors
}

/**
 * Checks the versioned palette and each serialized row.
 * @param value - The parsed fixture.
 * @returns True if every row has the recorded shape; false otherwise.
 * @example
 * isPaletteRecord({}) // false
 */
export function isPaletteRecord(value: unknown): value is PaletteRecord {
	try {
		if (
			!isRecord(value) ||
			!isNumber(value.chromium) ||
			!Number.isSafeInteger(value.chromium) ||
			value.chromium <= 0 ||
			!isArray(value.rows) ||
			value.rows.length === 0
		)
			return false
		const names = new Set<string>()
		for (const row of value.rows) {
			if (
				!isRecord(row) ||
				!isString(row.name) ||
				!/^--color-[\w-]+$/u.test(row.name) ||
				!isString(row.raw) ||
				row.raw.length === 0 ||
				!isString(row.hex) ||
				!/^#[\da-f]{6}$/u.test(row.hex) ||
				(row.rounding !== undefined && row.rounding !== 'chromium') ||
				names.has(row.name)
			)
				return false
			names.add(row.name)
		}
		return true
	} catch {
		return false
	}
}

/**
 * Checks color, scale, kept, and amount rows without coercing their values.
 * @param value - The parsed fixture.
 * @returns True if every required field is valid; false otherwise.
 * @example
 * isTokenRecord({}) // false
 */
export function isTokenRecord(value: unknown): value is TokenRecord {
	try {
		if (
			!isRecord(value) ||
			!isArray(value.palette) ||
			value.palette.length === 0 ||
			!isArray(value.scale) ||
			!isArray(value.kept) ||
			!isArray(value.amounts) ||
			!arrayOf(isString)(value.unjoined)
		)
			return false
		for (const row of value.palette) {
			if (
				!isRecord(row) ||
				!isString(row.lifted) ||
				!/^#[\da-f]{6}$/u.test(row.lifted) ||
				!arrayOf(isString)(row.spellings) ||
				row.spellings.length === 0 ||
				!isString(row.token) ||
				!isString(row.origin) ||
				row.origin.length === 0 ||
				!isString(row.light) ||
				!/^#[\da-f]{6}$/u.test(row.light) ||
				!isString(row.dark) ||
				!/^#[\da-f]{6}$/u.test(row.dark) ||
				(row.context !== undefined && row.context !== 'dark')
			)
				return false
		}
		for (const row of [...value.scale, ...value.kept]) {
			if (
				!isRecord(row) ||
				!isString(row.role) ||
				row.role.length === 0 ||
				!isString(row.literal) ||
				!isString(row.value) ||
				(row.token !== undefined && !isString(row.token))
			)
				return false
		}
		for (const row of value.amounts) {
			if (
				!isRecord(row) ||
				!isString(row.selector) ||
				!isString(row.property) ||
				!isString(row.original) ||
				!isString(row.tuned) ||
				!/^#[\da-f]{6}$/u.test(row.tuned) ||
				!isString(row.origin)
			)
				return false
		}
		return true
	} catch {
		return false
	}
}

/**
 * Reads a token fixture through its total guard.
 * @param value - The parsed fixture.
 * @returns The validated token record.
 * @throws Thrown when a row is malformed.
 * @example
 * readTokenRecord(fixture).palette
 */
export function readTokenRecord(value: unknown): TokenRecord {
	if (!isTokenRecord(value)) throw new Error('The token record is malformed')
	return value
}

/**
 * Reads a palette fixture through its version and row guard.
 * @param value - The parsed fixture.
 * @returns The validated palette record.
 * @throws Thrown when a row or the Chromium major is malformed.
 * @example
 * readPaletteRecord(fixture).rows
 */
export function readPaletteRecord(value: unknown): PaletteRecord {
	if (!isPaletteRecord(value)) throw new Error('The palette record is malformed')
	return value
}

/**
 * Reads RGB channels from the lifted hex, triplet, or functional spelling.
 * @param literal - A color literal, including encoded data URI colors.
 * @returns The three channels before byte rounding.
 * @throws Thrown when the spelling has no three channels.
 * @example
 * readTokenChannels('#123456') // [18, 52, 86]
 */
export function readTokenChannels(literal: string): readonly number[] {
	const hex = /^(?:#|%23)([\da-f]{3}|[\da-f]{6})$/iu.exec(literal)
	if (hex) {
		const short = requireValue(hex[1])
		const digits = short.length === 3 ? [...short].map((digit) => digit + digit).join('') : short
		return [0, 2, 4].map((offset) => Number.parseInt(digits.slice(offset, offset + 2), 16))
	}
	const content = literal.replace(/^(?:rgba?\(|rgba%28)/iu, '')
	const match = /^\s*([\d.]+%?)\s*,\s*([\d.]+%?)\s*,\s*([\d.]+%?)/u.exec(content)
	if (!match) throw new Error('Invalid token color: ' + literal)
	return match
		.slice(1, 4)
		.map((channel) => Number.parseFloat(channel) * (channel.endsWith('%') ? 2.55 : 1))
}

/**
 * Encodes clipped and rounded sRGB channels as a normalized hex.
 * @param channels - Three sRGB channels in byte units.
 * @returns The six-digit lowercase hex.
 * @example
 * encodeTokenHex([18, 52, 86]) // '#123456'
 */
export function encodeTokenHex(channels: readonly number[]): string {
	return (
		'#' +
		channels
			.slice(0, 3)
			.map((channel) =>
				Math.round(Math.max(0, Math.min(255, channel)) + 1e-10)
					.toString(16)
					.padStart(2, '0'),
			)
			.join('')
	)
}

/**
 * Reads bounded occurrences with the T0 lexer's color-position rule.
 * @param css - A compiled stylesheet or declaration value.
 * @returns Every hex, escape, and color-position triplet in source order.
 * @example
 * collectTokenColors('color: RGBA(18, 52, 86, var(--alpha, 1))')[0]?.lifted
 */
export function collectTokenColors(css: string): readonly TokenOccurrence[] {
	const source = css.replace(/\/\*[\s\S]*?\*\//gu, (comment) => ' '.repeat(comment.length))
	return [
		...source.matchAll(
			/%23[\da-f]{6}(?![\da-f])|%23[\da-f]{3}(?![\da-f])|(?<![\w%&])#[\da-f]{6}(?![\w-])|(?<![\w%&])#[\da-f]{3}(?![\w-])|(?<=(?:rgba|rgb)\(|rgba%28|-rgb:\s*)\d{1,3},\s*\d{1,3},\s*\d{1,3}(?=[,;)%])/giu,
		),
	].map((match) => ({
		literal: match[0],
		lifted: encodeTokenHex(readTokenChannels(match[0])),
		offset: match.index,
	}))
}

/**
 * Computes the ported OKLCH conversion for comparison with Chromium's record.
 * @param raw - The installed theme's raw hex or OKLCH value.
 * @returns A clipped sRGB hex with Node's byte rounding.
 * @throws Thrown when the theme uses an unsupported color spelling.
 * @example
 * convertTokenColor('#fff') // '#ffffff'
 */
export function convertTokenColor(raw: string): string {
	if (raw.startsWith('#')) return encodeTokenHex(readTokenChannels(raw))
	return encodeTokenHex(
		readTokenLinear(raw).map(
			(channel) =>
				Math.sign(channel) *
				(Math.abs(channel) <= 0.0031308
					? Math.abs(channel) * 12.92
					: 1.055 * Math.abs(channel) ** (1 / 2.4) - 0.055) *
				255,
		),
	)
}

/**
 * Reads an OKLCH value's linear sRGB channels before any clip.
 * @param raw - The installed theme's raw OKLCH value.
 * @returns The red, green, and blue linear channels, each outside [0, 1] where sRGB cannot hold it.
 * @throws Thrown when the value is not an OKLCH spelling.
 * @example
 * readTokenLinear('oklch(0% 0 none)') // [0, 0, 0]
 */
export function readTokenLinear(raw: string): readonly number[] {
	const match = /^oklch\(([\d.]+)% ([\d.]+) ([\d.]+|none)\)$/u.exec(raw)
	if (!match) throw new Error('Unsupported palette value: ' + raw)
	const lightness = Number(match[1]) / 100
	const chroma = Number(match[2])
	const hue = match[3] === 'none' ? 0 : (Number(match[3]) * Math.PI) / 180
	const a = chroma * Math.cos(hue)
	const b = chroma * Math.sin(hue)
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]
}

/**
 * Measures whether an OKLCH value lies outside sRGB and how far the emitted hex moves it.
 * @param raw - The installed theme's raw OKLCH value.
 * @returns Whether a linear channel lies outside [0, 1] before the clip, and the OKLab distance
 * from the source to the hex the `convertTokenColor` function emits.
 * @throws Thrown when the value is not an OKLCH spelling.
 * @example
 * measureTokenGamut('oklch(79.5% 0.184 86.047)').outside // true
 */
export function measureTokenGamut(raw: string): TokenGamut {
	const linear = readTokenLinear(raw)
	const clipped = readTokenChannels(convertTokenColor(raw)).map((channel) =>
		channel / 255 <= 0.04045 ? channel / 255 / 12.92 : ((channel / 255 + 0.055) / 1.055) ** 2.4,
	)
	const [source, target] = [linear, clipped].map((channels) => {
		const red = requireValue(channels[0])
		const green = requireValue(channels[1])
		const blue = requireValue(channels[2])
		const l = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue)
		const m = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue)
		const s = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue)
		return [
			0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
			1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
			0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
		]
	})
	return {
		outside: linear.some((channel) => channel < 0 || channel > 1),
		distance: Math.hypot(
			...requireValue(source).map((value, index) => value - requireValue(target?.[index])),
		),
	}
}

/**
 * Measures the largest byte-channel difference between two colors.
 * @param first - The first color.
 * @param second - The second color.
 * @returns The largest absolute difference after rounding each channel.
 * @example
 * compareTokenColors('#123456', '#123457') // 1
 */
export function compareTokenColors(first: string, second: string): number {
	const back = readTokenChannels(second)
	return Math.max(
		...readTokenChannels(first).map((channel, index) =>
			Math.abs(Math.round(channel + 1e-10) - Math.round(requireValue(back[index]) + 1e-10)),
		),
	)
}

/**
 * Reads a recorded palette against the installed raw values and conversion tolerance.
 * @param record - Chromium's recorded palette.
 * @param theme - The installed theme declarations.
 * @returns The recorded hexes, keyed by full custom-property name.
 * @throws Thrown when a raw value, rounding label, or conversion tolerance differs.
 * @example
 * resolveTokenPalette(record, theme).get('--color-blue-600')
 */
export function resolveTokenPalette(
	record: PaletteRecord,
	theme: ReadonlyMap<string, string>,
): ReadonlyMap<string, string> {
	const result = new Map<string, string>()
	for (const row of record.rows) {
		if (theme.get(row.name) !== row.raw) throw new Error('Palette raw differs: ' + row.name)
		const converted = convertTokenColor(row.raw)
		if (compareTokenColors(converted, row.hex) > 1)
			throw new Error('Palette conversion differs: ' + row.name)
		if ((converted !== row.hex) !== (row.rounding === 'chromium'))
			throw new Error('Palette rounding differs: ' + row.name)
		result.set(row.name, row.hex)
	}
	return result
}

/**
 * Evaluates a recorded base, step, or integer mix over independently supplied bases.
 * @param origin - The record's expression.
 * @param bases - The Bootstrap or mapped role values.
 * @returns The normalized result.
 * @throws Thrown when the expression or one of its inputs is missing.
 * @example
 * evaluateTokenOrigin('mix(black, primary, 15)', bases)
 */
export function evaluateTokenOrigin(origin: string, bases: ReadonlyMap<string, string>): string {
	const named = /^(?:base|step)\(([^)]+)\)$/u.exec(origin)
	if (named)
		return encodeTokenHex(
			readTokenChannels(
				requireValue(bases.get(requireValue(named[1])), 'Missing token origin: ' + origin),
			),
		)
	const mix = /^mix\(([^,]+), ([^,]+), ([\d.]+)\)$/u.exec(origin)
	if (!mix || Number(mix[3]) > 100) throw new Error('Invalid token origin: ' + origin)
	const first = readTokenChannels(
		requireValue(bases.get(requireValue(mix[1])), 'Missing token origin: ' + origin),
	)
	const second = readTokenChannels(
		requireValue(bases.get(requireValue(mix[2])), 'Missing token origin: ' + origin),
	)
	const weight = Number(mix[3]) / 100
	return encodeTokenHex(
		first.map((channel, index) => channel * weight + requireValue(second[index]) * (1 - weight)),
	)
}

/** Describes the installed Tailwind design-system contract. */
export type TailwindSystem = Awaited<ReturnType<typeof __unstable__loadDesignSystem>>

/** Describes a node returned by Tailwind's keyframe API. */
export type TailwindNode = ReturnType<
	TailwindSystem['theme']['getKeyframes']
>[number]['nodes'][number]

/** Carries one enumerated utility and its exact generated text. */
export interface TailwindClass {
	readonly name: string
	readonly order: string | null
	readonly suffixes?: number
	readonly css: string | null
}

/** Carries a theme value and the names of its option flags. */
export interface TailwindTheme {
	readonly name: string
	readonly value: string
	readonly options: readonly string[]
}

/** Carries Tailwind's variant metadata and evaluated selector outputs. */
export interface TailwindVariant {
	readonly name: string
	/** Mirrors Tailwind's isArbitrary field. */
	readonly isArbitrary: boolean
	/** Mirrors Tailwind's hasDash field. */
	readonly hasDash: boolean
	readonly values: readonly string[]
	readonly selectors: ReadonlyArray<{
		readonly value?: string
		readonly selectors: readonly string[]
	}>
}

/** Pins the enumerable Tailwind population to its installed package and whole build. */
export interface TailwindRecord {
	readonly package: string
	readonly version: string
	readonly integrity: string
	readonly digest: string
	readonly files: readonly string[]
	readonly input: string
	readonly built: string
	readonly preflight: string
	readonly theme: { readonly entries: readonly TailwindTheme[]; readonly keyframes: string }
	readonly variants: readonly TailwindVariant[]
	readonly sets: ReadonlyArray<readonly string[]>
	readonly classes: readonly TailwindClass[]
	readonly bootstrap: ReadonlyArray<{ readonly name: string; readonly css: string | null }>
}

/**
 * Checks the complete serialized Tailwind record, including suffix references.
 * @param value - The unknown parsed fixture.
 * @returns True if every field has its serialized shape; false otherwise.
 * @example
 * ```ts
 * isTailwindRecord({}) // false
 * ```
 */
export const isTailwindRecord: Guard<TailwindRecord> = whereOf(
	recordOf({
		package: whereOf(isString, (value) => value === 'tailwindcss'),
		version: isString,
		integrity: isString,
		digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		files: arrayOf(isString),
		input: isString,
		built: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		preflight: isString,
		theme: recordOf({
			entries: arrayOf(
				recordOf({
					name: isString,
					value: isString,
					options: arrayOf(
						whereOf(isString, (flag) =>
							['INLINE', 'REFERENCE', 'DEFAULT', 'STATIC', 'USED'].includes(flag),
						),
					),
				}),
			),
			keyframes: isString,
		}),
		variants: arrayOf(
			recordOf({
				name: isString,
				isArbitrary: isBoolean,
				hasDash: isBoolean,
				values: arrayOf(isString),
				selectors: arrayOf(recordOf({ value: isString, selectors: arrayOf(isString) }, ['value'])),
			}),
		),
		sets: arrayOf(arrayOf(isString)),
		classes: arrayOf(
			recordOf(
				{
					name: isString,
					order: whereOf(isNullableString, (value) => value === null || /^\d+$/u.test(value)),
					suffixes: whereOf(isNumber, (value) => Number.isSafeInteger(value) && value >= 0),
					css: isNullableString,
				},
				['suffixes'],
			),
		),
		bootstrap: arrayOf(recordOf({ name: isString, css: isNullableString })),
	}),
	(record) =>
		record.classes.every(({ suffixes }) => suffixes === undefined || suffixes < record.sets.length),
)

/** Supplies a handwritten record independent of the Tailwind compiler. */
export const TAILWIND_SAMPLE: TailwindRecord = Object.freeze<TailwindRecord>({
	package: 'tailwindcss',
	version: 'sample',
	integrity: 'sample',
	digest: '0'.repeat(64),
	files: ['index.css'],
	input: "@import 'tailwindcss';",
	built: '1'.repeat(64),
	preflight: '*, ::before, ::after {\n  box-sizing: border-box;\n}\n',
	theme: { entries: [{ name: '--spacing', value: '1px', options: ['DEFAULT'] }], keyframes: '' },
	variants: [
		{
			name: 'hover',
			isArbitrary: false,
			hasDash: true,
			values: [],
			selectors: [{ selectors: ['&:hover'] }],
		},
	],
	sets: [['50']],
	classes: [
		{ name: 'flex', order: '0', suffixes: 0, css: '.flex {\n  display: flex;\n}\n' },
		{ name: 'empty', order: null, css: '' },
		{ name: 'absent', order: null, css: null },
		{ name: 'wrong', order: '1', css: '.other {\n  display: block;\n}\n' },
	],
	bootstrap: [
		{ name: 'collapse', css: '.collapse {\n  visibility: collapse;\n}\n' },
		{ name: 'missing', css: null },
		{ name: 'flex', css: '.flex {\n  display: flex;\n}\n' },
	],
})

/**
 * Collects utilities whose generated selectors declare exactly their candidate name.
 * @param record - The guarded compiler record.
 * @returns Unique listed and accepted Bootstrap names sorted by code unit.
 * @remarks Reads selector headers from Tailwind's line-formatted output; declarations and at-rule headers contribute no classes.
 * @example
 * ```ts
 * collectTailwindNames(TAILWIND_SAMPLE) // ['collapse', 'flex']
 * ```
 */
export function collectTailwindNames(record: TailwindRecord): readonly string[] {
	const names = new Set<string>()
	for (const { name, css } of [...record.classes, ...record.bootstrap]) {
		if (css === null || css.trim() === '') continue
		const declared = new Set<string>()
		for (const header of css.matchAll(/^\s*([^@{}\r\n][^{}\r\n]*)\{\s*$/gmu)) {
			const selector = requireValue(header[1]).trim()
			if (selector.startsWith('@') || !selector.includes('.')) continue
			for (const candidate of collectSelectorClasses(selector)) declared.add(candidate)
		}
		if (declared.size === 1 && declared.has(name)) names.add(name)
	}
	return [...names].sort()
}

/**
 * Collects custom-property declarations and registrations from Tailwind's line-formatted CSS.
 * @param css - The compiler text or installed theme stylesheet.
 * @returns Unique declared names sorted by code unit, excluding variable references.
 * @example
 * ```ts
 * collectTailwindProperties('  --spacing: 1px;') // ['--spacing']
 * ```
 */
export function collectTailwindProperties(css: string): readonly string[] {
	return [
		...new Set([
			...[...css.matchAll(/^\s*(--[\w-]+)\s*:/gmu)].map((match) => requireValue(match[1])),
			...[...css.matchAll(/^\s*@property\s+(--[\w-]+)\s*\{/gmu)].map((match) =>
				requireValue(match[1]),
			),
		]),
	].sort()
}

/** Carries a Bootstrap JavaScript write citation and its optional literal binding. */
export interface EngineSite {
	readonly file: string
	readonly line: number
	readonly text: string
	readonly source?: { readonly file: string; readonly line: number }
}

/** Carries a fixed class name and the operation witnessed by its citations. */
export interface EngineWrite {
	readonly name: string
	readonly operation: 'add' | 'remove' | 'toggle' | 'assign'
	readonly sites: readonly EngineSite[]
	/** Records an engine name absent from the pinned sheet when false. */
	readonly declared?: boolean
}

/** Pins Bootstrap's engine writes to a version and the SHA-256 of each cited file. */
export interface EngineRecord {
	readonly version: string
	readonly files: Readonly<Record<string, string>>
	readonly writes: readonly EngineWrite[]
}

/** Carries a declared selector class, its category, and every declaring rule's region. */
export interface InventoryClass {
	readonly name: string
	readonly category: 'components' | 'utilities' | 'modifiers' | 'composables'
	readonly sites: ReadonlyArray<InventorySite & { readonly region: string }>
}

/** Supplies handwritten engine evidence for category and guard proofs. */
export const ENGINE_SAMPLE: EngineRecord = Object.freeze<EngineRecord>({
	version: 'sample',
	files: { 'node_modules/bootstrap/js/src/sample.js': '0'.repeat(64) },
	writes: ['root', 'state'].map((name) => ({
		name,
		operation: 'add',
		sites: [
			{
				file: 'node_modules/bootstrap/js/src/sample.js',
				line: 1,
				text: `element.classList.add('${name}')`,
			},
		],
	})),
})

/**
 * Checks the shape and citation pins of an engine fixture without reading files.
 * @param value - The candidate fixture.
 * @returns True if the record has valid writes and pinned citation paths; false otherwise.
 * @example
 * ```ts
 * isEngineRecord({}) // false
 * ```
 */
export const isEngineRecord: Guard<EngineRecord> = whereOf(
	recordOf({
		version: isString,
		files: whereOf(isRecord, (files): files is Record<string, string> =>
			Object.entries(files).every(
				([path, digest]) =>
					/^node_modules\/bootstrap\/js\/src\/(?:[\w-]+\/)*[\w-]+\.js$/u.test(path) &&
					isString(digest) &&
					/^[a-f0-9]{64}$/u.test(digest),
			),
		),
		writes: arrayOf(
			recordOf(
				{
					name: whereOf(isString, (name) => name.length > 0 && !/\s/u.test(name)),
					operation: whereOf(
						isString,
						(operation): operation is EngineWrite['operation'] =>
							operation === 'add' ||
							operation === 'remove' ||
							operation === 'toggle' ||
							operation === 'assign',
					),
					declared: isBoolean,
					sites: whereOf(
						arrayOf(
							recordOf(
								{
									file: isString,
									line: whereOf(isNumber, (line) => Number.isSafeInteger(line) && line > 0),
									text: whereOf(isString, (text) => text.length > 0 && text === text.trim()),
									source: recordOf({
										file: isString,
										line: whereOf(isNumber, (line) => Number.isSafeInteger(line) && line > 0),
									}),
								},
								['source'],
							),
						),
						(sites) => sites.length > 0,
					),
				},
				['declared'],
			),
		),
	}),
	(record) =>
		new Set(record.writes.map(({ name }) => name)).size === record.writes.length &&
		record.writes.every(({ sites }) =>
			sites.every(
				(site) =>
					Object.hasOwn(record.files, site.file) &&
					(site.source === undefined || Object.hasOwn(record.files, site.source.file)),
			),
		),
)

/** Names each built face's layer ownership from the roadmap's cascade contract. */
export const SHEET_LAYERS: ReadonlyArray<readonly string[]> = Object.freeze([
	Object.freeze(['bootstrap']),
	Object.freeze(['reset', 'bootstrap']),
	Object.freeze([
		'theme',
		'reset',
		'elements',
		'components',
		'surfaces',
		'composables',
		'modifiers',
		'utilities',
	]),
	Object.freeze(['theme']),
])

/** Carries a declaration departure with its selector, condition, and reason. */
export interface Departure {
	readonly selector: string
	readonly property: string
	readonly condition: string
	readonly reason: string
}

/** Carries a Bootstrap collision witness and its resolved-style mutation control. */
export interface BootstrapWitness {
	readonly name: string
	readonly selector: string
	readonly widths: readonly number[]
	readonly properties: readonly string[]
	readonly control: string
}

/** Supplies breakpoint and helper collisions whose resolutions the lift preserves. */
export const BOOTSTRAP_WITNESSES: readonly BootstrapWitness[] = Object.freeze([
	{
		name: 'navbar offcanvas resets',
		selector: '.navbar-expand-lg .offcanvas',
		widths: [991, 992],
		properties: [
			'position',
			'z-index',
			'width',
			'height',
			'visibility',
			'background-color',
			'border-top-width',
			'transform',
		],
		control: '.navbar-expand-lg .offcanvas { position: relative !important }',
	},
	{
		name: 'navbar collapse',
		selector: '.navbar-expand-lg .navbar-collapse',
		widths: [991, 992],
		properties: ['display', 'flex-basis'],
		control: '.navbar-expand-lg .navbar-collapse { display: grid !important }',
	},
	{
		name: 'responsive offcanvas background',
		selector: '.offcanvas-sm',
		widths: [575, 576],
		properties: ['background-color'],
		control: '.offcanvas-sm { background-color: red !important }',
	},
	{
		name: 'hidden helper and display utility',
		selector: '.visually-hidden.d-block',
		widths: [992],
		properties: ['display', 'position', 'width', 'height', 'overflow', 'clip'],
		control: '.visually-hidden.d-block { display: none !important }',
	},
	{
		name: 'text background helper and color utility',
		selector: '.text-bg-primary.text-white',
		widths: [992],
		properties: ['color'],
		control: '.text-bg-primary.text-white { color: red !important }',
	},
])

/** Creates the family predicates shared by the Node coverage proof and browser ledgers.
 * @returns Predicates keyed by the proof file that owns each departure.
 */
export function createDepartureFamilies(): Readonly<
	Record<string, (row: EngineDeparture) => boolean>
> {
	return Object.freeze(
		Object.fromEntries(
			[
				'Alert',
				'Button',
				'Carousel',
				'Collapse',
				'Dropdown',
				'Veneer',
				'helpers',
				'integration',
				'Lock',
				'Offcanvas',
				'Modal',
				'Placement',
				'Scrollspy',
				'Tab',
				'Tip',
				'Toast',
			].map((family) => [
				family,
				(row: EngineDeparture) => row.proof.startsWith(`${family}.test.ts:`),
			]),
		),
	)
}

/** Matches a guide's case title against the consuming test's expanded title.
 * @param row - Departure whose Proof cell names a file and case.
 * @param title - Running test title after parameter expansion.
 * @returns True if the case's literal prefix names the consumer; false otherwise.
 */
export function matchesDepartureProof(row: EngineDeparture, title: string): boolean {
	const proof = row.proof.split('.test.ts: ')[1]
	const prefix = proof?.split(/%[sdifjoO#]|\$[\w#]/u)[0]?.trimEnd()
	return Boolean(prefix && title.startsWith(prefix))
}

/** Carries a proven browser transcript departure and its evidence. */
export interface EngineDeparture {
	readonly scenario: string
	readonly path: string
	readonly bootstrap: string
	readonly engine: string
	readonly reason: string
	readonly proof: string
}

/**
 * Reads the departure table under the named guide heading.
 * @param markdown - The complete guide or a fixture carrying the same table.
 * @param section - The exact heading text, without Markdown heading markers.
 * @param label - The table named in row errors. Default: Bootstrap departure table.
 * @returns Recorded rows in table order, or an empty collection for the baseline table.
 * @throws Thrown when the heading, table columns, separator, or a complete row is missing.
 * @remarks Cells use the guide's pipe-delimited table form without escaped pipes.
 * @example
 * ```ts
 * readDepartures('## Departures\n\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |', 'Departures') // []
 * ```
 */
export function readDepartures(
	markdown: string,
	section: 'Engine departures',
	label?: string,
): readonly EngineDeparture[]
export function readDepartures(
	markdown: string,
	section: 'Departures',
	label?: string,
): readonly Departure[]
export function readDepartures(
	markdown: string,
	section: string,
	label?: string,
): readonly Departure[] | readonly EngineDeparture[]
export function readDepartures(
	markdown: string,
	section: string,
	label = 'Bootstrap departure table',
): readonly Departure[] | readonly EngineDeparture[] {
	const lines = markdown.split(/\r?\n/u)
	const heading = lines.findIndex(
		(line) => /^#{1,6}\s/u.test(line.trim()) && line.trim().replace(/^#{1,6}\s+/u, '') === section,
	)
	if (heading < 0) throw new Error(`Missing ${section} heading`)
	const remaining = lines.slice(heading + 1)
	const end = remaining.findIndex((line) => /^#{1,6}\s/u.test(line.trim()))
	const table = (end < 0 ? remaining : remaining.slice(0, end)).filter((line) =>
		line.trim().startsWith('|'),
	)
	if (table.some((line) => !line.trim().endsWith('|')))
		throw new Error(`Unterminated row in the ${label}`)
	const cells = table.map((line) =>
		line
			.trim()
			.slice(1, -1)
			.split('|')
			.map((cell) => cell.trim().replace(/^`(.*)`$/u, '$1')),
	)
	const columns =
		section === 'Engine departures'
			? ['Scenario', 'Path', 'Bootstrap', 'Engine', 'Reason', 'Proof']
			: ['Selector', 'Property', 'Condition', 'Reason']
	if (JSON.stringify(cells[0]) !== JSON.stringify(columns))
		throw new Error(`Missing ${section} table columns`)
	const separator = cells[1]
	if (separator?.length !== columns.length || !separator.every((cell) => /^:?-{3,}:?$/u.test(cell)))
		throw new Error(`Missing ${section} table separator`)
	const rows = cells.slice(2)
	for (const row of rows) {
		if (JSON.stringify(row) === JSON.stringify(cells[0])) throw new Error(`Second ${section} table`)
		if (row.length !== columns.length || row.some((cell) => cell.length === 0))
			throw new Error(`Incomplete row in the ${label}`)
	}
	if (section === 'Engine departures')
		return rows.map((row) => ({
			scenario: requireValue(row[0]),
			path: requireValue(row[1]),
			bootstrap: requireValue(row[2]),
			engine: requireValue(row[3]),
			reason: requireValue(row[4]),
			proof: requireValue(row[5]),
		}))
	return rows.map((row) => {
		return {
			selector: requireValue(row[0]),
			property: requireValue(row[1]),
			condition: requireValue(row[2]),
			reason: requireValue(row[3]),
		}
	})
}

/** Carries a declaration occurrence from the committed Bootstrap inventory JSON format. */
export interface InventoryDeclaration {
	readonly property: string
	readonly value: string
	readonly important: boolean
}

/** Carries a style or frame rule from the committed Bootstrap inventory JSON format. */
export interface InventoryRule {
	readonly kind: 'rule'
	readonly line: number
	readonly selector: string
	readonly declarations: readonly InventoryDeclaration[]
}

/** Carries a grouping node from the committed Bootstrap inventory JSON format. */
export interface InventoryGroup {
	readonly kind: 'group'
	readonly line: number
	readonly name: string
	readonly params: string
	readonly nodes: readonly InventoryNode[]
}

/** Carries an animation from the committed Bootstrap inventory JSON format. */
export interface InventoryKeyframes {
	readonly kind: 'keyframes'
	readonly line: number
	readonly name: string
	readonly frames: readonly InventoryRule[]
}

/** Carries verbatim comment text from the committed Bootstrap inventory JSON format. */
export interface InventoryComment {
	readonly kind: 'comment'
	readonly line: number
	readonly text: string
}

/** Carries verbatim statement text from the committed Bootstrap inventory JSON format. */
export interface InventoryStatement {
	readonly kind: 'statement'
	readonly line: number
	readonly text: string
}

/** Represents an ordered node in the committed Bootstrap inventory JSON format. */
export type InventoryNode =
	| InventoryRule
	| InventoryGroup
	| InventoryKeyframes
	| InventoryComment
	| InventoryStatement

/** Carries the four region fields of the committed Bootstrap inventory JSON format. */
export interface InventoryRegion {
	readonly partial: string
	readonly firstLine: number
	readonly lastLine: number
	readonly important: number
}

/** Describes the committed Bootstrap inventory JSON format, including its source pin. */
export interface InventoryRecord {
	readonly source: string
	readonly version: string
	readonly digest: string
	readonly bytes: number
	readonly lines: number
	readonly generated: string
	readonly census: { readonly rules: number; readonly important: number }
	readonly regions: readonly InventoryRegion[]
	readonly nodes: readonly InventoryNode[]
}

/** Carries a declaration's inventory selector, ancestor headers, and source line. */
export interface InventorySite {
	readonly selector: string
	readonly context: readonly string[]
	readonly line: number
}

/** Carries an important declaration occurrence and its inventory site. */
export interface InventoryImportant extends InventorySite {
	readonly property: string
	readonly value: string
}

/** Carries a declared Bootstrap name and every occurrence's inventory site. */
export interface InventoryName {
	readonly name: string
	readonly sites: readonly InventorySite[]
}

/** Supplies every inventory node variant, duplicate declarations, and root exclusion controls. */
export const INVENTORY_SAMPLE: InventoryRecord = Object.freeze<InventoryRecord>({
	source: 'sample.css',
	version: 'sample',
	digest: '0'.repeat(64),
	bytes: 0,
	lines: 30,
	generated: '2026-10-01',
	census: { rules: 4, important: 3 },
	regions: [{ partial: 'sample', firstLine: 1, lastLine: 30, important: 3 }],
	nodes: [
		{ kind: 'statement', line: 1, text: '@charset "UTF-8";' },
		{ kind: 'comment', line: 2, text: '/*! sample */' },
		{
			kind: 'rule',
			line: 3,
			selector: ':root, [data-bs-theme="light"]',
			declarations: [
				{ property: '--bs-zeta', value: '', important: false },
				{ property: '--bs-alpha', value: 'red', important: true },
				{ property: '--bs-alpha', value: 'blue', important: true },
				{ property: '--other', value: '1', important: false },
			],
		},
		{
			kind: 'rule',
			line: 9,
			selector: "[data-bs-theme='dark']",
			declarations: [{ property: '--bs-dark', value: '1', important: false }],
		},
		{
			kind: 'rule',
			line: 12,
			selector: '[data-bs-theme=dark] .child',
			declarations: [{ property: '--bs-child', value: '1', important: false }],
		},
		{
			kind: 'group',
			line: 15,
			name: 'media',
			params: '(min-width: 10px)',
			nodes: [
				{
					kind: 'rule',
					line: 16,
					selector: ':root',
					declarations: [{ property: '--bs-conditional', value: '1', important: false }],
				},
				{
					kind: 'keyframes',
					line: 19,
					name: 'pulse',
					frames: [
						{
							kind: 'rule',
							line: 20,
							selector: 'from',
							declarations: [{ property: 'opacity', value: '0', important: true }],
						},
					],
				},
			],
		},
	],
})

/**
 * Checks whether an unknown value has the complete inventory JSON shape.
 * @param value - The candidate record.
 * @returns True if every metadata field and node is valid; false otherwise.
 * @remarks Rejects cyclic or aliased node trees and contains hostile property access. Pin identity is checked by the Node loader.
 * @example
 * ```ts
 * isInventoryRecord(undefined) // false
 * ```
 */
export function isInventoryRecord(value: unknown): value is InventoryRecord {
	try {
		if (
			!isRecord(value) ||
			!isString(value.source) ||
			!isString(value.version) ||
			!isString(value.digest) ||
			!/^[a-f0-9]{64}$/u.test(value.digest) ||
			!isString(value.generated) ||
			!isNumber(value.bytes) ||
			!Number.isSafeInteger(value.bytes) ||
			value.bytes < 0 ||
			!isNumber(value.lines) ||
			!Number.isSafeInteger(value.lines) ||
			value.lines < 1 ||
			!isRecord(value.census) ||
			!isNumber(value.census.rules) ||
			!Number.isSafeInteger(value.census.rules) ||
			value.census.rules < 0 ||
			!isNumber(value.census.important) ||
			!Number.isSafeInteger(value.census.important) ||
			value.census.important < 0 ||
			!isArray(value.regions) ||
			!isArray(value.nodes)
		)
			return false
		for (const region of value.regions) {
			if (
				!isRecord(region) ||
				!isString(region.partial) ||
				!isNumber(region.firstLine) ||
				!Number.isSafeInteger(region.firstLine) ||
				region.firstLine < 1 ||
				!isNumber(region.lastLine) ||
				!Number.isSafeInteger(region.lastLine) ||
				region.lastLine < region.firstLine ||
				region.lastLine > value.lines ||
				!isNumber(region.important) ||
				!Number.isSafeInteger(region.important) ||
				region.important < 0
			)
				return false
		}
		const pending: unknown[] = [...value.nodes]
		const seen = new Set<object>()
		while (pending.length > 0) {
			const node = pending.pop()
			if (
				!isRecord(node) ||
				seen.has(node) ||
				!isNumber(node.line) ||
				!Number.isSafeInteger(node.line) ||
				node.line < 1 ||
				node.line > value.lines
			)
				return false
			seen.add(node)
			if (node.kind === 'comment' || node.kind === 'statement') {
				if (!isString(node.text)) return false
			} else if (node.kind === 'rule') {
				if (!isString(node.selector) || !isArray(node.declarations)) return false
				for (const declaration of node.declarations) {
					if (
						!isRecord(declaration) ||
						!isString(declaration.property) ||
						!isString(declaration.value) ||
						!isBoolean(declaration.important)
					)
						return false
				}
			} else if (node.kind === 'group') {
				if (!isString(node.name) || !isString(node.params) || !isArray(node.nodes)) return false
				for (const child of node.nodes) pending.push(child)
			} else if (node.kind === 'keyframes') {
				if (!isString(node.name) || !isArray(node.frames)) return false
				for (const frame of node.frames) {
					if (!isRecord(frame) || frame.kind !== 'rule') return false
					pending.push(frame)
				}
			} else return false
		}
		return true
	} catch {
		return false
	}
}

/**
 * Collects inventory rules and keyframe steps with their ordered ancestor headers.
 * @param record - The validated inventory.
 * @returns Rules in depth-first source order, including duplicate occurrences.
 * @example
 * ```ts
 * collectInventoryRules({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryRules(
	record: InventoryRecord,
): ReadonlyArray<{ readonly rule: InventoryRule; readonly context: readonly string[] }> {
	const pending: Array<{ readonly node: InventoryNode; readonly context: readonly string[] }> =
		record.nodes.map((node) => ({ node, context: [] })).reverse()
	const rules: Array<{ readonly rule: InventoryRule; readonly context: readonly string[] }> = []
	while (pending.length > 0) {
		const { node, context } = requireValue(pending.pop())
		if (node.kind === 'rule') rules.push({ rule: node, context })
		else if (node.kind === 'group' || node.kind === 'keyframes') {
			const children = node.kind === 'group' ? node.nodes : node.frames
			const header =
				node.kind === 'group' ? `@${node.name} ${node.params}` : `@keyframes ${node.name}`
			for (const child of [...children].reverse())
				pending.push({ node: child, context: [...context, header] })
		}
	}
	return rules
}

/**
 * Collects every important inventory declaration with its source site.
 * @param record - The validated inventory.
 * @returns Important occurrences in source order, retaining duplicate properties.
 * @example
 * ```ts
 * collectInventoryImportant({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryImportant(record: InventoryRecord): readonly InventoryImportant[] {
	return collectInventoryRules(record).flatMap(({ rule, context }) =>
		rule.declarations
			.filter((declaration) => declaration.important)
			.map(({ property, value }) => ({
				selector: rule.selector,
				context,
				line: rule.line,
				property,
				value,
			})),
	)
}

/**
 * Collects declared Bootstrap custom-property names and their occurrence sites.
 * @param record - The validated inventory.
 * @returns Sorted unique names with sites in source order.
 * @example
 * ```ts
 * collectInventoryNames({ ...record, nodes: [] }) // []
 * ```
 */
export function collectInventoryNames(record: InventoryRecord): readonly InventoryName[] {
	const names = new Map<string, InventorySite[]>()
	for (const { rule, context } of collectInventoryRules(record)) {
		for (const { property } of rule.declarations) {
			if (!property.startsWith('--bs-')) continue
			const sites = names.get(property) ?? []
			sites.push({ selector: rule.selector, context, line: rule.line })
			names.set(property, sites)
		}
	}
	return [...names.keys()].sort().map((name) => ({ name, sites: requireValue(names.get(name)) }))
}

/**
 * Checks whether every selector is a bare Bootstrap root or theme selector.
 * @param selector - The selector field from an inventory or CSSOM rule.
 * @returns True if the entire list selects only roots or bare theme attributes; false otherwise.
 * @example
 * ```ts
 * matchesBootstrapRoot(':root, [data-bs-theme="dark"]') // true
 * ```
 */
export function matchesBootstrapRoot(selector: string): boolean {
	return selector
		.split(',')
		.every((part) =>
			/^(?::root|\[data-bs-theme=(?:[\w-]+|"[\w-]+"|'[\w-]+')\])$/u.test(part.trim()),
		)
}

/**
 * Collects Bootstrap names declared by unconditional top-level root or theme rules.
 * @param record - The validated inventory.
 * @returns Sorted unique root names.
 * @throws Thrown when no qualifying root rule exists.
 * @example
 * ```ts
 * collectInventoryRootNames(record)
 * ```
 */
export function collectInventoryRootNames(record: InventoryRecord): readonly string[] {
	const roots = record.nodes.filter(
		(node): node is InventoryRule => node.kind === 'rule' && matchesBootstrapRoot(node.selector),
	)
	if (roots.length === 0) throw new Error('The inventory has no top-level Bootstrap root rule')
	return [
		...new Set(
			roots.flatMap((rule) =>
				rule.declarations
					.filter(({ property }) => property.startsWith('--bs-'))
					.map(({ property }) => property),
			),
		),
	].sort()
}

/** Names the cascade layers in their shared order. */
export const LAYER_ORDER = Object.freeze([
	'reset',
	'base',
	'bootstrap',
	'theme',
	'elements',
	'components',
	'surfaces',
	'composables',
	'modifiers',
	'utilities',
] as const)

/** Declares the shared cascade order used to check each compiled sheet. */
export const LAYER_STATEMENT = `@layer ${LAYER_ORDER.join(', ')};`

/**
 * Removes the one `@charset "UTF-8";` line Sass emits first when a sheet carries non-ASCII text.
 * @param css - Compiled CSS text.
 * @returns The text without that leading line; the input unchanged when it carries none.
 * @example
 * ```ts
 * stripCharset('@charset "UTF-8";\n@layer a;') // '@layer a;'
 * ```
 */
export function stripCharset(css: string): string {
	return css.replace(/^@charset "UTF-8";\r?\n/u, '')
}

/** Plants an unused layer emitter that changes source policy without changing compiled CSS. */
export const BOOTSTRAP_LAYER_CONTROL =
	'\n@mixin misplaced-layer { @layer foreign { .x { color: red } } }\n'

/**
 * Finds Bootstrap partials that bypass the centralized layer and importance emitters.
 * @param sources - Sass source text keyed by slash-separated file path.
 * @returns The paths with forbidden literals, excluding mixins and the conditional token order.
 * @remarks An escaped identifier (including a CSS escape for the flag's first letter), an interpolated flag, and an unquoted flag are beyond this textual source guard. The placement case in tests/src/bootstrap/index.test.ts refuses an important declaration inside the built sheet's layer.
 * @example
 * ```ts
 * scanBootstrapSources({ 'components/_button.scss': '.btn { color: red !important; }' })
 * // ['components/_button.scss']
 * ```
 */
export function scanBootstrapSources(sources: Readonly<Record<string, string>>): readonly string[] {
	return Object.entries(sources)
		.filter(([path, text]) => {
			if (/(?:^|\/)_mixins\.scss$/u.test(path)) return false
			const checked = /(?:^|\/)_tokens\.scss$/u.test(path)
				? text.replace(new RegExp(`@if\\s+\\$layered\\s*\\{\\s*${LAYER_STATEMENT}\\s*\\}`, 'u'), '')
				: text
			return /!(?:\s|\/\*[\s\S]*?\*\/)*important|@layer\b|@import\b[^;]*\blayer\s*\(/iu.test(
				checked,
			)
		})
		.map(([path]) => path)
}

/**
 * Collects each string leaf and its complete key path from a finite registry tree.
 *
 * @param tree - A string or an acyclic tree of plain groups and strings.
 * @returns The key path and value of every leaf, preserving duplicate values.
 * @throws Thrown when a node is neither a string nor a plain group.
 * @example
 * ```ts
 * collectLeaves({ primary: { base: '--bs-primary' } })
 * // [[['primary', 'base'], '--bs-primary']]
 * ```
 */
export function collectLeaves(tree: unknown): ReadonlyArray<readonly [readonly string[], string]> {
	const pending: Array<[readonly string[], unknown]> = [[[], tree]]
	const leaves: Array<readonly [readonly string[], string]> = []
	while (pending.length > 0) {
		const [path, value] = requireValue(pending.pop())
		if (isString(value)) leaves.push([path, value])
		else if (isRecord(value)) {
			for (const [key, child] of Object.entries(value).reverse()) {
				pending.push([[...path, key], child])
			}
		} else throw new Error('The registry contains a value that is not a token or group')
	}
	return leaves
}

/**
 * Collects class identifier tokens from a bounded, balanced selector text reading.
 * @param selector - A selector list, including functional pseudo-classes and CSS escapes.
 * @returns Unique decoded class names sorted by code unit.
 * @throws Thrown when delimiters, escapes, or text outside the supported lexical alphabet cannot be read whole.
 * @remarks This projection reads tokens, not CSS grammar. Quoted strings, comments, and attribute blocks contribute no names.
 * @example
 * ```ts
 * collectSelectorClasses('.panel.active:not(.hidden)') // ['active', 'hidden', 'panel']
 * ```
 */
export function collectSelectorClasses(selector: string): readonly string[] {
	const names = new Set<string>()
	let index = 0
	let depth = 0
	let attribute = false
	let quote: string | undefined
	while (index < selector.length) {
		const character = requireValue(selector[index])
		if (quote !== undefined) {
			if (character === '\\') {
				if (index + 1 >= selector.length) throw new Error(`Unreadable selector: ${selector}`)
				index += selector[index + 1] === '\r' && selector[index + 2] === '\n' ? 3 : 2
				continue
			}
			if (character === quote) quote = undefined
			else if (/[\r\n\f]/u.test(character)) throw new Error(`Unreadable selector: ${selector}`)
			index += 1
			continue
		}
		if (character === '"' || character === "'") {
			quote = character
			index += 1
			continue
		}
		if (selector.startsWith('/*', index)) {
			const end = selector.indexOf('*/', index + 2)
			if (end < 0) throw new Error(`Unreadable selector: ${selector}`)
			index = end + 2
			continue
		}
		if (character === '[') {
			if (attribute) throw new Error(`Unreadable selector: ${selector}`)
			attribute = true
			index += 1
			continue
		}
		if (character === ']') {
			if (!attribute) throw new Error(`Unreadable selector: ${selector}`)
			attribute = false
			index += 1
			continue
		}
		if (attribute) {
			if (character === '\\') {
				const escape = /^\\(?:[0-9a-f]{1,6}(?:\r\n|[ \t\r\n\f])?|[^\r\n\f0-9a-f])/iu.exec(
					selector.slice(index),
				)?.[0]
				if (escape === undefined) throw new Error(`Unreadable selector: ${selector}`)
				index += escape.length
			} else index += 1
			continue
		}
		if (character === '(') depth += 1
		else if (character === ')') {
			depth -= 1
			if (depth < 0) throw new Error(`Unreadable selector: ${selector}`)
		} else if (!/[\s>+~,*:#|&=]/u.test(character)) {
			const start = index + (character === '.' ? 1 : 0)
			const token =
				/^(?:\\(?:[0-9a-f]{1,6}(?:\r\n|[ \t\r\n\f])?|[^\r\n\f0-9a-f])|[-\w\u0080-\uffff])+/iu.exec(
					selector.slice(start),
				)?.[0]
			if (
				token === undefined ||
				(character === '.' && !/^(?:--|-?(?:[_a-z\u0080-\uffff]|\\))/iu.test(token))
			)
				throw new Error(`Unreadable selector: ${selector}`)
			if (character === '.') {
				names.add(
					token.replace(
						/\\([0-9a-f]{1,6})(?:\r\n|[ \t\r\n\f])?|\\([^\r\n\f])/giu,
						(_, hex: string | undefined, escaped: string | undefined) => {
							if (hex === undefined) return requireValue(escaped)
							const point = Number.parseInt(hex, 16)
							return String.fromCodePoint(
								point === 0 || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)
									? 0xfffd
									: point,
							)
						},
					),
				)
			}
			index = start + token.length
			continue
		}
		index += 1
	}
	if (quote !== undefined || attribute || depth !== 0)
		throw new Error(`Unreadable selector: ${selector}`)
	return [...names].sort()
}

/** Supplies category branches, compound-only membership, and nested rule-line attribution. */
export const CLASS_SAMPLE: InventoryRecord = Object.freeze<InventoryRecord>({
	...INVENTORY_SAMPLE,
	regions: [
		{ partial: 'scss/_sample.scss', firstLine: 1, lastLine: 20, important: 0 },
		{ partial: 'scss/utilities/_api.scss', firstLine: 21, lastLine: 30, important: 0 },
	],
	nodes: [
		{
			kind: 'rule',
			line: 2,
			selector: '.root',
			declarations: [{ property: 'display', value: 'block', important: false }],
		},
		{
			kind: 'rule',
			line: 3,
			selector: '.root-variant',
			declarations: [{ property: '--tone', value: 'red', important: false }],
		},
		{
			kind: 'rule',
			line: 4,
			selector: '.tint',
			declarations: [{ property: '--tone', value: 'blue', important: false }],
		},
		{
			kind: 'rule',
			line: 5,
			selector: '.state',
			declarations: [{ property: 'opacity', value: '1', important: false }],
		},
		{
			kind: 'rule',
			line: 6,
			selector: '.isolated.compound',
			declarations: [{ property: 'color', value: 'var(--tone)', important: false }],
		},
		{
			kind: 'group',
			line: 8,
			name: 'media',
			params: 'print',
			nodes: [
				{
					kind: 'group',
					line: 9,
					name: 'supports',
					params: '(display: grid)',
					nodes: [
						{
							kind: 'rule',
							line: 24,
							selector: '.utility',
							declarations: [{ property: 'display', value: 'grid', important: false }],
						},
					],
				},
				{
					kind: 'keyframes',
					line: 10,
					name: 'pulse',
					frames: [
						{
							kind: 'rule',
							line: 11,
							selector: '.frame-control',
							declarations: [{ property: 'opacity', value: '0', important: false }],
						},
					],
				},
			],
		},
	],
})

/** Supplies independently declared category readings for the handwritten inventory. */
export const CLASS_EXPECTATIONS: ReadonlyArray<readonly [string, InventoryClass['category']]> =
	Object.freeze([
		['compound', 'components'],
		['isolated', 'components'],
		['root', 'components'],
		['root-variant', 'components'],
		['state', 'composables'],
		['tint', 'modifiers'],
		['utility', 'utilities'],
	])

/** Supplies a nested sheet with compound names and an animation whose name is excluded. */
export const CLASS_SHEET_SAMPLE =
	'@layer outer { .root.compound { color: red; & .nested { color: blue } } @layer inner { @media print { @supports (display: grid) { .deep:not(.state) { display: grid } } } } @keyframes frame-control { from { opacity: 0 } to { opacity: 1 } } }'

/** Supplies the class names declared by the nested sheet sample. */
export const CLASS_SHEET_NAMES: readonly string[] = Object.freeze([
	'compound',
	'deep',
	'nested',
	'root',
	'state',
])

/**
 * Joins a registry path while dropping only its terminal base marker.
 * @param path - The key segments of a leaf.
 * @returns The hyphenated class or token suffix.
 * @example
 * ```ts
 * joinKeys(['lh', 'base', 'base']) // 'lh-base'
 * ```
 */
export function joinKeys(path: readonly string[]): string {
	return (path.at(-1) === 'base' ? path.slice(0, -1) : path).join('-')
}

/**
 * Collects canonical registry paths for the names of one category.
 * @param names - The unique class names in that category.
 * @returns Key paths paired with their names, sorted by name's code units.
 * @throws Thrown when names collide, contain empty segments, or require a leaf beside a group.
 * @example
 * ```ts
 * collectPaths(['btn', 'btn-primary']) // [[['btn', 'base'], 'btn'], [['btn', 'primary'], 'btn-primary']]
 * ```
 */
export function collectPaths(
	names: readonly string[],
): ReadonlyArray<readonly [readonly string[], string]> {
	const members = new Set(names)
	if (members.size !== names.length) throw new Error('Registry path collision: duplicate name')
	const paths: Array<readonly [readonly string[], string]> = []
	for (const name of [...names].sort()) {
		const path = name.split('-')
		if (path.some((segment) => segment.length === 0))
			throw new Error(`Empty registry segment: ${name}`)
		if (members.has(`${name}-base`)) throw new Error(`Registry leaf/group conflict: ${name}`)
		if (path.at(-1) === 'base' || names.some((other) => other.startsWith(`${name}-`)))
			path.push('base')
		for (const [previous] of paths) {
			if (
				previous
					.slice(0, Math.min(previous.length, path.length))
					.every((key, index) => key === path[index])
			)
				throw new Error(`Registry path collision or leaf/group conflict: ${name}`)
		}
		paths.push([path, name])
	}
	return paths
}

/**
 * Collects fixed class literals reached by a Bootstrap write expression.
 * @param expression - The arguments of a classList write or its local alias expression.
 * @param source - The complete JavaScript file supplying constant and local alias declarations.
 * @returns Unique literal names reached through the bounded constant and ternary-alias reading.
 * @remarks Reads quoted literals, CLASS_NAME constants, and const aliases; caller-configured token lists have no fixed reading.
 * @example
 * ```ts
 * collectEngineLiterals('CLASS_NAME_SHOW', "const CLASS_NAME_SHOW = 'show'") // ['show']
 * ```
 */
export function collectEngineLiterals(expression: string, source: string): readonly string[] {
	const names = new Set<string>()
	const pending = [expression]
	const seen = new Set<string>()
	while (pending.length > 0) {
		const current = requireValue(pending.pop())
		if (seen.has(current)) continue
		seen.add(current)
		for (const literal of current.matchAll(/'([\w-]+)'/gu)) names.add(requireValue(literal[1]))
		for (const identifier of current.matchAll(/\b[A-Za-z_]\w*\b/gu)) {
			const name = requireValue(identifier[0])
			const declaration = new RegExp(`^\\s*const ${name} = ([^\\r\\n]+)`, 'mu').exec(source)?.[1]
			if (
				declaration !== undefined &&
				(name.startsWith('CLASS_NAME_') || declaration.includes('?'))
			)
				pending.push(declaration.replace(/\s*\/\/.*$/u, ''))
		}
	}
	return [...names].sort()
}

/**
 * Scans engine citations and the fixed-literal write census against supplied source text.
 * @param record - The guarded engine fixture.
 * @param sources - JavaScript source text keyed by workspace-relative file path.
 * @returns Citation or missing-member diagnostics; an empty collection denotes matching text evidence.
 * @remarks File digests belong to the Node loader. This bounded text proof binds direct literals, constant aliases, backdrop configuration, and the tooltip NAME template.
 * @example
 * ```ts
 * scanEngineEvidence({ version: 'sample', files: {}, writes: [] }, {}) // []
 * ```
 */
export function scanEngineEvidence(
	record: EngineRecord,
	sources: Readonly<Record<string, string>>,
): readonly string[] {
	const issues: string[] = []
	for (const write of record.writes) {
		for (const site of write.sites) {
			const source = sources[site.file] ?? ''
			const line = source.split(/\r\n|\n/u)[site.line - 1]?.trim()
			const label = `${write.name} at ${site.file}:${site.line}`
			if (line !== site.text) issues.push(`Citation text differs: ${label}`)
			const expression =
				line === undefined
					? undefined
					: write.operation === 'assign'
						? /\.className\s*=\s*(.*)$/u.exec(line)?.[1]
						: new RegExp(`\\bclassList\\.${write.operation}\\(([^)]*)\\)`, 'u').exec(line)?.[1]
			if (expression === undefined) {
				issues.push(`Citation carries no ${write.operation} write: ${label}`)
				continue
			}
			const binding =
				site.source === undefined
					? (line ?? '')
					: ((sources[site.source.file] ?? '').split(/\r\n|\n/u)[site.source.line - 1]?.trim() ??
						'')
			const constant = /^const (\w+) = '([\w-]+)'/u.exec(binding)
			const literal = constant?.[2]
			const direct = expression.includes(`'${write.name}'`)
			const named =
				site.source?.file === site.file &&
				literal === write.name &&
				collectEngineLiterals(expression, source).includes(write.name)
			const template =
				expression === '`bs-${this.constructor.NAME}-auto`' &&
				constant?.[1] === 'NAME' &&
				`bs-${literal}-auto` === write.name
			const assigned =
				write.operation === 'assign' &&
				expression === 'this._config.className' &&
				((site.source?.file === site.file && binding === `className: '${write.name}',`) ||
					(literal === write.name &&
						constant?.[1] !== undefined &&
						(sources[site.source?.file ?? ''] ?? '').includes(`className: ${constant[1]},`)))
			if (!direct && !named && !template && !assigned)
				issues.push(`Citation does not bind the name: ${label}`)
		}
	}
	const members = new Set(record.writes.map(({ name }) => name))
	for (const [file, source] of Object.entries(sources)) {
		if (
			/\bclassList\.(?:add|remove|toggle)\(`bs-\$\{this\.constructor\.NAME\}-auto`\)/u.test(source)
		) {
			const owner = /\bclass (\w+) extends /u.exec(source)?.[1]
			const pending = owner === undefined ? [] : [owner]
			const seen = new Set<string>()
			while (pending.length > 0) {
				const parent = requireValue(pending.pop())
				if (seen.has(parent)) continue
				seen.add(parent)
				for (const plugin of Object.values(sources)) {
					const declaration = /\bclass (\w+) extends (\w+)/u.exec(plugin)
					if (declaration?.[1] !== parent) continue
					const name = /^const NAME = '([\w-]+)'/mu.exec(plugin)?.[1]
					if (
						name !== undefined &&
						/static get NAME\(\)\s*\{\s*return NAME\s*\}/u.test(plugin) &&
						!members.has(`bs-${name}-auto`)
					)
						issues.push(`Written literal missing: bs-${name}-auto in ${file}`)
				}
				for (const plugin of Object.values(sources)) {
					const declaration = /\bclass (\w+) extends (\w+)/u.exec(plugin)
					if (declaration?.[2] === parent && declaration[1] !== undefined)
						pending.push(declaration[1])
				}
			}
		}
		if (/\.className\s*=\s*this\._config\.className\b/u.test(source)) {
			const defaults = /\bconst Default = \{([\s\S]*?)\n\}/u.exec(source)?.[1] ?? ''
			const expression = /\bclassName:\s*([^,\r\n}]+)/u.exec(defaults)?.[1] ?? ''
			for (const name of collectEngineLiterals(expression, source))
				if (!members.has(name)) issues.push(`Written literal missing: ${name} in ${file}`)
			const owner = /\bclass (\w+) extends /u.exec(source)?.[1]
			if (owner === undefined) continue
			for (const [caller, text] of Object.entries(sources)) {
				for (const config of text.matchAll(
					new RegExp(`\\bnew ${owner}\\(\\{([\\s\\S]*?)\\}\\)`, 'gu'),
				)) {
					const value = /\bclassName:\s*([^,\r\n}]+)/u.exec(config[1] ?? '')?.[1] ?? ''
					for (const name of collectEngineLiterals(value, text))
						if (!members.has(name)) issues.push(`Written literal missing: ${name} in ${caller}`)
				}
			}
		}
	}
	for (const [file, source] of Object.entries(sources)) {
		const constants = new Set(
			[...source.matchAll(/\bCLASS_NAME_\w+ = '([\w-]+)'/gu)].map((match) =>
				requireValue(match[1]),
			),
		)
		for (const write of source.matchAll(/\bclassList\.(?:add|remove|toggle)\(([^)]*)\)/gu)) {
			for (const name of collectEngineLiterals(requireValue(write[1]), source)) {
				if (constants.has(name) && !members.has(name))
					issues.push(`Written literal missing: ${name} in ${file}`)
			}
		}
	}
	return [...new Set(issues)].sort()
}

/**
 * Classifies every declared selector class from its own rule lines and engine evidence.
 * @param record - The committed inventory or a handwritten inventory sample.
 * @param engine - The digest-pinned engine writes.
 * @returns Unique names sorted by code unit with category and ordered declaring sites.
 * @throws Thrown when a selector cannot be read, a rule has no unique region, or a remaining name crosses the utilities API boundary.
 * @remarks Roots and their variants precede token-only modifiers, engine states, utilities, and remaining components. Animation frames never declare classes.
 * @example
 * ```ts
 * collectInventoryClasses({ ...INVENTORY_SAMPLE, nodes: [] }, { version: 'sample', files: {}, writes: [] }) // []
 * ```
 */
export function collectInventoryClasses(
	record: InventoryRecord,
	engine: EngineRecord,
): readonly InventoryClass[] {
	const entries = new Map<
		string,
		{ sites: Array<InventorySite & { readonly region: string }>; rules: InventoryRule[] }
	>()
	for (const { rule, context } of collectInventoryRules(record)) {
		if (context.some((header) => header.startsWith('@keyframes '))) continue
		const regions = record.regions.filter(
			({ firstLine, lastLine }) => rule.line >= firstLine && rule.line <= lastLine,
		)
		if (regions.length !== 1) throw new Error(`No unique class region at line ${rule.line}`)
		const region = requireValue(regions[0]).partial
		for (const name of collectSelectorClasses(rule.selector)) {
			const entry = entries.get(name) ?? { sites: [], rules: [] }
			entry.sites.push({ selector: rule.selector, context, line: rule.line, region })
			entry.rules.push(rule)
			entries.set(name, entry)
		}
	}
	const names = [...entries.keys()].sort()
	const roots = names.filter((name) => {
		const entry = requireValue(entries.get(name))
		return (
			names.some((other) => other.startsWith(`${name}-`)) &&
			entry.sites.some(({ region }) => region !== 'scss/utilities/_api.scss')
		)
	})
	const writes = new Set(engine.writes.map(({ name }) => name))
	return names.map((name) => {
		const { sites, rules } = requireValue(entries.get(name))
		const utility = sites.some(({ region }) => region === 'scss/utilities/_api.scss')
		if (utility && sites.some(({ region }) => region !== 'scss/utilities/_api.scss'))
			throw new Error(`Mixed class regions: ${name}`)
		let category: InventoryClass['category']
		if (
			roots.includes(name) ||
			roots.some(
				(root) =>
					name.startsWith(`${root}-`) || (writes.has(name) && name.split('-').includes(root)),
			)
		)
			category = 'components'
		else if (
			rules.every((rule) => rule.declarations.every(({ property }) => property.startsWith('--')))
		)
			category = 'modifiers'
		else if (writes.has(name)) category = 'composables'
		else if (utility) category = 'utilities'
		else category = 'components'
		return { name, category, sites }
	})
}

/** Carries the indexed rewrites and SHA-256 of the bundled sheet's one Sass pass. */
export interface SassPassRecord {
	readonly digest: string
	readonly pairs: ReadonlyArray<{
		readonly index: number
		readonly before: string
		readonly after: string
	}>
}

/**
 * Checks the durable record of one Sass pass.
 * @param value - The parsed record to validate.
 * @returns True if the digest and indexed text pairs have the required shape; false otherwise.
 * @example
 * ```ts
 * isSassPassRecord({}) // false
 * ```
 */
export const isSassPassRecord: Guard<SassPassRecord> = recordOf({
	digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
	pairs: arrayOf(
		recordOf({
			index: whereOf(isNumber, (value) => Number.isSafeInteger(value) && value >= 0),
			before: isString,
			after: isString,
		}),
	),
})

/**
 * Collects important declarations whose rule also declares the property at normal priority.
 * @param rules - Inventory rule sites to inspect.
 * @returns Colliding important occurrences in encounter order.
 * @example
 * ```ts
 * collectPriorityCollisions([]) // []
 * ```
 */
export function collectPriorityCollisions(
	rules: ReadonlyArray<{ readonly rule: InventoryRule }>,
): readonly InventoryDeclaration[] {
	return rules.flatMap(({ rule }) =>
		rule.declarations.filter(
			(declaration) =>
				declaration.important &&
				rule.declarations.some(
					(other) => !other.important && other.property === declaration.property,
				),
		),
	)
}

/**
 * Collects repeated property values within each rule and priority.
 * @param rules - Inventory rule sites to inspect.
 * @returns Fallback groups in encounter order, retaining every value.
 * @example
 * ```ts
 * collectFallbackGroups([]) // []
 * ```
 */
export function collectFallbackGroups(
	rules: ReadonlyArray<{ readonly rule: InventoryRule }>,
): ReadonlyArray<{
	readonly selector: string
	readonly property: string
	readonly important: boolean
	readonly values: readonly string[]
}> {
	return rules.flatMap(({ rule }) =>
		rule.declarations.flatMap((declaration, index) => {
			const matches = rule.declarations.filter(
				(other) =>
					other.property === declaration.property && other.important === declaration.important,
			)
			return matches.length > 1 && rule.declarations.indexOf(requireValue(matches[0])) === index
				? [
						{
							selector: rule.selector,
							property: declaration.property,
							important: declaration.important,
							values: matches.map(({ value }) => value),
						},
					]
				: []
		}),
	)
}

/** Carries one independently exposed computed-style departure. */
export interface PreflightRow {
	readonly element: string
	readonly pseudo?: string
	readonly longhand: string
	readonly alone: string
	readonly preflight: string
}

/** Binds the reset reading to the installed framework inventories. */
export interface PreflightBinding {
	readonly tailwindcss: {
		readonly version: string
		readonly integrity: string
		readonly digest: string
	}
	readonly bootstrap: {
		readonly version: string
		readonly digest: string
	}
}

/** Carries the selector census and sorted computed-style departures. */
export interface PreflightRecord extends PreflightBinding {
	readonly chromium: number
	readonly elements: readonly string[]
	readonly pseudos: readonly string[]
	readonly rows: readonly PreflightRow[]
}

/**
 * Checks the pinned reset census, bindings, and moved rows.
 * @param value - The untrusted parsed record.
 * @returns True if the record has valid sorted populations and differing values; false otherwise.
 * @example
 * ```ts
 * isPreflightRecord({}) // false
 * ```
 */
export function isPreflightRecord(value: unknown): value is PreflightRecord {
	try {
		if (!isRecord(value) || !isRecord(value.tailwindcss) || !isRecord(value.bootstrap)) return false
		if (!isNumber(value.chromium) || !Number.isSafeInteger(value.chromium) || value.chromium <= 0)
			return false
		for (const binding of [value.tailwindcss, value.bootstrap]) {
			if (
				!isString(binding.version) ||
				!/^\d+\.\d+\.\d+$/u.test(binding.version) ||
				!isString(binding.digest) ||
				!/^[a-f0-9]{64}$/u.test(binding.digest)
			)
				return false
		}
		if (
			!isString(value.tailwindcss.integrity) ||
			!value.tailwindcss.integrity.startsWith('sha512-')
		)
			return false
		if (
			!arrayOf(isString)(value.elements) ||
			!arrayOf(isString)(value.pseudos) ||
			!isArray(value.rows)
		)
			return false
		for (const names of [value.elements, value.pseudos]) {
			if (names.some((name, index) => index > 0 && requireValue(names[index - 1]) >= name))
				return false
		}
		if (
			value.elements.some((name) => !/^[a-z][a-z0-9-]*$/u.test(name)) ||
			value.pseudos.some((name) => !/^::[a-z-]+$/u.test(name))
		)
			return false
		let previous: string | undefined
		for (const row of value.rows) {
			if (
				!isRecord(row) ||
				!isString(row.element) ||
				!value.elements.includes(row.element) ||
				(row.pseudo !== undefined &&
					(!isString(row.pseudo) || !value.pseudos.includes(row.pseudo))) ||
				!isString(row.longhand) ||
				!/^-?[a-z][a-z-]*$/u.test(row.longhand) ||
				!isString(row.alone) ||
				!isString(row.preflight) ||
				row.alone === row.preflight
			)
				return false
			const key = `${row.element}\0${row.pseudo ?? ''}\0${row.longhand}`
			if (previous !== undefined && previous >= key) return false
			previous = key
		}
		return true
	} catch {
		return false
	}
}

/**
 * Reads a guarded reset record against independently verified package bindings.
 * @param value - The parsed record.
 * @param binding - The installed Tailwind tree and Bootstrap source inventory bindings.
 * @returns The validated reset record.
 * @throws Thrown when the shape or either package binding differs.
 * @example
 * ```ts
 * readPreflight(record, binding).rows
 * ```
 */
export function readPreflight(value: unknown, binding: PreflightBinding): PreflightRecord {
	if (!isPreflightRecord(value)) throw new Error('The preflight record is malformed')
	if (
		value.tailwindcss.version !== binding.tailwindcss.version ||
		value.tailwindcss.integrity !== binding.tailwindcss.integrity ||
		value.tailwindcss.digest !== binding.tailwindcss.digest ||
		value.bootstrap.version !== binding.bootstrap.version ||
		value.bootstrap.digest !== binding.bootstrap.digest
	)
		throw new Error('The preflight package binding does not match')
	return value
}

/** Supplies a handwritten reset record for shape and binding controls. */
export const PREFLIGHT_SAMPLE: PreflightRecord = Object.freeze({
	tailwindcss: { version: '4.3.3', integrity: 'sha512-control', digest: 'a'.repeat(64) },
	bootstrap: { version: '5.3.8', digest: 'b'.repeat(64) },
	chromium: 141,
	elements: ['div'],
	pseudos: ['::before'],
	rows: [
		{ element: 'div', longhand: 'opacity', alone: '1', preflight: '0.5' },
		{ element: 'div', pseudo: '::before', longhand: 'opacity', alone: '1', preflight: '0.25' },
	],
})

/** Binds shared names and mechanical candidates to both installed stylesheet packages. */
export interface ComparisonRecord {
	readonly bootstrap: { readonly version: string; readonly digest: string }
	readonly tailwindcss: {
		readonly version: string
		readonly integrity: string
		readonly digest: string
	}
	readonly shared: readonly string[]
	readonly correspondences: ReadonlyArray<{
		readonly bootstrap: string
		readonly candidates: readonly string[]
	}>
}

/** Carries purpose-based pairs pinned to both sides' declaring sites. */
export interface SimilarRecord {
	readonly rows: ReadonlyArray<{
		readonly bootstrap: string
		readonly tailwindcss: string
		readonly reason: string
		readonly digest: string
	}>
}

/**
 * Checks the serialized comparison shape and its ordered, unique name collections.
 * @param value - The parsed comparison.
 * @returns True if both bindings and all rows have the required shape; false otherwise.
 * @example
 * ```ts
 * isComparisonRecord({}) // false
 * ```
 */
export const isComparisonRecord: Guard<ComparisonRecord> = whereOf(
	recordOf({
		bootstrap: recordOf({
			version: isString,
			digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		}),
		tailwindcss: recordOf({
			version: isString,
			integrity: isString,
			digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		}),
		shared: arrayOf(isString),
		correspondences: arrayOf(recordOf({ bootstrap: isString, candidates: arrayOf(isString) })),
	}),
	(record) =>
		record.shared.every(
			(name, index) => index === 0 || requireValue(record.shared[index - 1]) < name,
		) &&
		record.correspondences.every(
			(row, index) =>
				(index === 0 ||
					requireValue(record.correspondences[index - 1]).bootstrap < row.bootstrap) &&
				row.candidates.length > 0 &&
				row.candidates.every(
					(name, position) =>
						!name.includes('[') &&
						(position === 0 || requireValue(row.candidates[position - 1]) < name),
				),
		),
)

/**
 * Checks the serialized similar-pair shape before its semantic pins run.
 * @param value - The parsed pair table.
 * @returns True if every row has names, a reason, and a SHA-256 digest; false otherwise.
 * @example
 * ```ts
 * isSimilarRecord({ rows: [] }) // true
 * ```
 */
export const isSimilarRecord: Guard<SimilarRecord> = recordOf({
	rows: arrayOf(
		recordOf({
			bootstrap: whereOf(isString, (value) => value.length > 0),
			tailwindcss: whereOf(isString, (value) => value.length > 0),
			reason: whereOf(isString, (value) => value.trim().length > 0),
			digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		}),
	),
})

/**
 * Hashes ordered site statements and their directly referenced theme and root values.
 * @param sites - Bootstrap statements in inventory order, retaining importance.
 * @param text - Exact Tailwind class CSS or a theme entry's `name: value` text.
 * @param inventory - The Bootstrap inventory supplying root declarations, when references occur.
 * @param record - The Tailwind record supplying theme entries, when references occur.
 * @returns The lowercase SHA-256 digest, independent of either host's line endings.
 * @example
 * ```ts
 * (await digestSimilar(['.d-flex { display: flex !important; }'], '.flex {}')).length // 64
 * ```
 */
export async function digestSimilar(
	sites: readonly string[],
	text: string,
	inventory?: InventoryRecord,
	record?: TailwindRecord,
): Promise<string> {
	const dependencies: string[] = []
	const root = inventory
		? collectInventoryRules(inventory)
				.filter(({ rule }) =>
					rule.selector.split(',').some((selector) => selector.trim() === ':root'),
				)
				.flatMap(({ rule }) => rule.declarations)
		: []
	for (const [source, entries] of [
		[sites.join('\n'), root.map(({ property, value }) => ({ name: property, value }))],
		[text, record?.theme.entries ?? []],
	] as const) {
		const names = [
			...new Set(
				[...source.matchAll(/var\(\s*(--[\w-]+)/gu)].map((match) => requireValue(match[1])),
			),
		].sort()
		for (const name of names) {
			for (const entry of entries.filter((candidate) => candidate.name === name))
				dependencies.push(`${name}: ${entry.value}`)
		}
	}
	const bytes = new TextEncoder().encode(
		`${sites.join('\n')}\n${text}${dependencies.length ? '\n' + dependencies.join('\n') : ''}`,
	)
	const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
	return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('')
}

/**
 * Collects ordered class rules or the named token's own declarations for a similar pair.
 * @param inventory - The Bootstrap inventory.
 * @param name - The Bootstrap class or token name.
 * @returns Ordered statements outside keyframes.
 * @example
 * ```ts
 * collectSimilarSites(inventory, '--bs-blue') // ['--bs-blue: #0d6efd']
 * ```
 */
export function collectSimilarSites(inventory: InventoryRecord, name: string): readonly string[] {
	return collectInventoryRules(inventory)
		.filter(({ context }) => !context.some((header) => header.startsWith('@keyframes ')))
		.flatMap(({ rule }) =>
			name.startsWith('--bs-')
				? rule.declarations
						.filter(({ property }) => property === name)
						.map(
							({ property, value, important }) =>
								`${property}: ${value}${important ? ' !important' : ''}`,
						)
				: collectSelectorClasses(rule.selector).includes(name)
					? [
							`${rule.selector} { ${rule.declarations.map(({ property, value, important }) => `${property}: ${value}${important ? ' !important' : ''};`).join(' ')} }`,
						]
					: [],
		)
}

/** Supplies a handwritten comparison independent of package projection. */
export const COMPARISON_SAMPLE: ComparisonRecord = Object.freeze<ComparisonRecord>({
	bootstrap: { version: 'sample', digest: '0'.repeat(64) },
	tailwindcss: { version: 'sample', integrity: 'sample', digest: '1'.repeat(64) },
	shared: ['collapse', 'mt-3'],
	correspondences: [{ bootstrap: 'd-flex', candidates: ['flex'] }],
})

/** Names single-longhand correspondence witnesses for an independent declaration join. */
export const CORRESPONDENCE_SAMPLES: readonly string[] = Object.freeze([
	'd-block',
	'd-flex',
	'd-grid',
	'd-none',
	'float-end',
	'float-start',
	'mt-0',
	'mt-3',
	'position-absolute',
	'position-relative',
])

/** Names independent similar-pair violations planted in scratch tables. */
export const SIMILAR_CONTROLS = Object.freeze([
	{
		label: 'stale digest',
		bootstrap: 'd-flex',
		tailwindcss: 'block',
		error: 'Similar digest does not match',
	},
	{
		label: 'mechanical pair',
		bootstrap: 'd-flex',
		tailwindcss: 'flex',
		error: 'Similar pair is mechanical',
	},
	{
		label: 'self pair',
		bootstrap: 'mt-3',
		tailwindcss: 'mt-3',
		error: 'Similar pair is shared with itself',
	},
	{
		label: 'unknown Bootstrap name',
		bootstrap: 'comparison-unknown',
		tailwindcss: 'block',
		error: 'Similar names do not resolve',
	},
	{
		label: 'unknown Tailwind name',
		bootstrap: 'd-flex',
		tailwindcss: 'comparison-unknown',
		error: 'Similar names do not resolve',
	},
	{
		label: 'unsorted rows',
		bootstrap: 'd-grid',
		tailwindcss: 'block',
		error: 'Similar rows are not sorted and unique',
	},
	{
		label: 'duplicate row',
		bootstrap: 'd-flex',
		tailwindcss: 'block',
		error: 'Similar rows are not sorted and unique',
	},
	{
		label: 'unsorted Tailwind names',
		bootstrap: 'd-flex',
		tailwindcss: 'grid',
		error: 'Similar rows are not sorted and unique',
	},
])

/** Names each package binding whose reader refusal is proved independently. */
export const COMPARISON_BINDINGS = Object.freeze([
	{ package: 'bootstrap', field: 'version', error: 'Comparison Bootstrap version does not match' },
	{ package: 'bootstrap', field: 'digest', error: 'Comparison Bootstrap digest does not match' },
	{ package: 'tailwindcss', field: 'version', error: 'Comparison Tailwind version does not match' },
	{
		package: 'tailwindcss',
		field: 'integrity',
		error: 'Comparison Tailwind integrity does not match',
	},
	{ package: 'tailwindcss', field: 'digest', error: 'Comparison Tailwind digest does not match' },
])

/** Pins the compatibility recipe to Tailwind and the built sheet. */
export interface RecipeRecord {
	readonly tailwindcss: {
		readonly version: string
		readonly integrity: string
		readonly digest: string
	}
	readonly sheet: string
	readonly candidates: readonly string[]
	readonly recipe: string
	readonly unexcluded: string
}

/**
 * Checks the serialized compatibility recipe.
 * @param value - The unknown record.
 * @returns True if the record has every required field; false otherwise.
 * @example
 * ```ts
 * isRecipeRecord({}) // false
 * ```
 */
export const isRecipeRecord: Guard<RecipeRecord> = recordOf({
	tailwindcss: recordOf({
		version: isString,
		integrity: isString,
		digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
	}),
	sheet: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
	candidates: arrayOf(isString),
	recipe: isString,
	unexcluded: isString,
})

/** Carries every non-custom computed longhand for one class at one viewport width. */
export interface ClassReading {
	readonly name: string
	readonly width: number
	readonly values: ReadonlyMap<string, string>
	readonly baseline: ReadonlyMap<string, string>
}

/** Describes value equality and longhand membership across the measured widths. */
export interface ClassRelationship {
	readonly relationship: 'repeated' | 'drift'
	readonly overlap: readonly string[]
}

/** Carries a computed longhand changed by an unexcluded shared class. */
export interface IncompatibleRow {
	readonly name: string
	readonly longhand: string
	readonly width: number
	readonly alone: string
	readonly unexcluded: string
}

/** Binds sorted incompatible readings and viewport widths to both package inventories. */
export interface IncompatibleRecord extends PreflightBinding {
	readonly widths: readonly number[]
	readonly rows: readonly IncompatibleRow[]
}

/** Lists both frameworks' breakpoints and the pixel before each positive breakpoint. */
export const RELATION_WIDTHS: readonly number[] = Object.freeze([
	0, 575, 576, 639, 640, 767, 768, 991, 992, 1023, 1024, 1199, 1200, 1279, 1280, 1399, 1400, 1535,
	1536,
])

/**
 * Checks package bindings, sorted widths, and uniquely addressed incompatible rows.
 * @param value - The parsed untrusted record.
 * @returns True if the record has the required shape and ordering; false otherwise.
 * @example
 * ```ts
 * isIncompatibleRecord({}) // false
 * ```
 */
export const isIncompatibleRecord: Guard<IncompatibleRecord> = whereOf(
	recordOf({
		bootstrap: recordOf({
			version: isString,
			digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		}),
		tailwindcss: recordOf({
			version: isString,
			integrity: whereOf(isString, (value) => value.startsWith('sha512-')),
			digest: whereOf(isString, (value) => /^[a-f0-9]{64}$/u.test(value)),
		}),
		widths: arrayOf(whereOf(isNumber, (value) => Number.isSafeInteger(value) && value >= 0)),
		rows: arrayOf(
			recordOf({
				name: whereOf(isString, (value) => value.length > 0),
				longhand: whereOf(isString, (value) => /^-?[a-z][a-z-]*$/u.test(value)),
				width: isNumber,
				alone: isString,
				unexcluded: isString,
			}),
		),
	}),
	(value) =>
		value.widths.every(
			(width, index) => index === 0 || requireValue(value.widths[index - 1]) < width,
		) &&
		value.rows.every((row, index) => {
			if (!value.widths.includes(row.width)) return false
			const previous = value.rows[index - 1]
			if (previous === undefined) return true
			const before = `${previous.name}\0${previous.longhand}`
			const after = `${row.name}\0${row.longhand}`
			return before < after || (before === after && previous.width < row.width)
		}),
)

/** Carries one class repair and its independently readable witness. */
export interface CurationRow {
	readonly form: 'reboot' | 'restore' | 'scoped'
	readonly selector: string
	readonly longhands: readonly string[]
	readonly witness: string
	readonly reading: string
}

/**
 * Reads the unique curation table in the Tailwind compatibility section.
 * @param markdown - The complete guide or a section fixture.
 * @returns The repair forms, selectors, longhands, markup, and readings in table order.
 * @throws Thrown when the section, unique table, or a complete row is missing or malformed.
 * @example
 * ```ts
 * readCuration('## Tailwind compatibility sheet\n| Form | Class or selector | Longhands | Witness | Reading |\n| --- | --- | --- | --- | --- |') // []
 * ```
 */
export function readCuration(markdown: string): readonly CurationRow[] {
	const lines = markdown.split(/\r\n|\n/u)
	const start = lines.findIndex((line) => line.trim() === '## Tailwind compatibility sheet')
	if (start < 0) throw new Error('Missing Tailwind compatibility sheet heading')
	const remaining = lines.slice(start + 1)
	const end = remaining.findIndex((line) => /^#{1,2}\s/u.test(line))
	const section = end < 0 ? remaining : remaining.slice(0, end)
	const headers = section.flatMap((line, index) =>
		/^\|\s*Form\s*\|\s*Class or selector\s*\|\s*Longhands\s*\|\s*Witness\s*\|\s*Reading\s*\|\s*$/u.test(
			line.trim(),
		)
			? [index]
			: [],
	)
	if (headers.length !== 1) throw new Error('Expected one curation table')
	const table = section.slice(requireValue(headers[0]) + 1)
	if (!/^\|(?:\s*:?-+:?\s*\|){5}\s*$/u.test(table[0] ?? ''))
		throw new Error('Malformed curation separator')
	const rows: CurationRow[] = []
	for (const line of table.slice(1)) {
		if (!line.trim().startsWith('|')) break
		const cells = line
			.trim()
			.split('|')
			.slice(1, -1)
			.map((cell) => cell.trim().replace(/^`([^`]*)`$/u, '$1'))
		const [form, selector, properties, witness, reading] = cells
		if (
			!line.trim().endsWith('|') ||
			cells.length !== 5 ||
			(form !== 'reboot' && form !== 'restore' && form !== 'scoped') ||
			!selector ||
			!properties ||
			!witness ||
			!reading
		)
			throw new Error('Malformed curation row')
		const longhands = properties.split(',').map((property) => property.trim())
		if (longhands.some((property) => !/^[a-z][a-z-]*$/u.test(property)) || !witness.startsWith('<'))
			throw new Error('Malformed curation row')
		if (rows.some((row) => row.form === form && row.selector === selector))
			throw new Error('Duplicate curation row')
		rows.push({ form, selector, longhands, witness, reading })
	}
	return rows
}

/** Carries a declared foreground and background pairing in the token contrast population. */
export interface TokenPairing {
	readonly id: string
	readonly mode: string
	readonly group: string
	readonly fg: readonly string[]
	readonly bg: readonly string[]
}

/** Lists the inherited pairing failures exempted by the token design verdict. */
export const TOKEN_EXEMPTIONS: readonly string[] = Object.freeze([
	'focus-ring-dark@blue',
	'btn-outline-light@gray',
	'light-bg-subtle-page-light',
])

/**
 * Computes the token verdict's floor for a pairing group.
 * @param group - The declared pairing group.
 * @param bootstrap - The pairing's contrast ratio under Bootstrap.
 * @returns The separation floor or the lesser of Bootstrap's ratio and the text minimum.
 * @example
 * computePairingFloor('separation', 1) // 1.05
 */
export function computePairingFloor(group: string, bootstrap: number): number {
	return group === 'separation' ? 1.05 : Math.min(bootstrap, 4.5)
}

/** Lists the T0 M1 union of shipped pairings, judge additions, and adjacent surfaces. */
export const TOKEN_PAIRINGS: readonly TokenPairing[] = Object.freeze([
	{
		id: 'btn-primary@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-primary', '--bs-btn-color'],
		bg: ['.btn-primary', '--bs-btn-bg'],
	},
	{
		id: 'btn-primary-hover@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-primary', '--bs-btn-hover-color'],
		bg: ['.btn-primary', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-primary-active@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-primary', '--bs-btn-active-color'],
		bg: ['.btn-primary', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-primary@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-primary', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-primary-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-primary', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-primary@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-primary', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-primary'],
	},
	{
		id: 'alert-primary@blue',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-primary-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-primary-bg-subtle'],
	},
	{
		id: 'alert-primary-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-primary-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-primary-bg-subtle'],
	},
	{
		id: 'list-group-primary@blue',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-primary-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-primary-bg-subtle'],
	},
	{
		id: 'list-group-primary-action@blue',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-primary-border-subtle'],
	},
	{
		id: 'list-group-primary-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-primary-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-primary-bg-subtle'],
	},
	{
		id: 'list-group-primary-action-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-primary-border-subtle'],
	},
	{
		id: 'table-primary@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.table-primary', '--bs-table-color'],
		bg: ['.table-primary', '--bs-table-bg'],
	},
	{
		id: 'table-primary-striped@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.table-primary', '--bs-table-striped-color'],
		bg: ['.table-primary', '--bs-table-striped-bg'],
	},
	{
		id: 'table-primary-active@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.table-primary', '--bs-table-active-color'],
		bg: ['.table-primary', '--bs-table-active-bg'],
	},
	{
		id: 'table-primary-hover@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.table-primary', '--bs-table-hover-color'],
		bg: ['.table-primary', '--bs-table-hover-bg'],
	},
	{
		id: 'link@blue',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-link-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'link-hover@blue',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-link-hover-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'link-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-link-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'link-hover-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-link-hover-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'focus-ring@blue',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-focus-ring-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'focus-ring-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-focus-ring-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'focus-border@blue',
		mode: 'light',
		group: 'prior',
		fg: ['.form-control:focus', 'border-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'focus-border-dark@blue',
		mode: 'dark',
		group: 'prior',
		fg: ['.form-control:focus', 'border-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'btn-secondary@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-secondary', '--bs-btn-color'],
		bg: ['.btn-secondary', '--bs-btn-bg'],
	},
	{
		id: 'btn-secondary-hover@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-secondary', '--bs-btn-hover-color'],
		bg: ['.btn-secondary', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-secondary-active@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-secondary', '--bs-btn-active-color'],
		bg: ['.btn-secondary', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-secondary@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-secondary', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-secondary-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-secondary', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-secondary@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-secondary', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-secondary'],
	},
	{
		id: 'alert-secondary@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-secondary-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-secondary-bg-subtle'],
	},
	{
		id: 'alert-secondary-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-secondary-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-secondary-bg-subtle'],
	},
	{
		id: 'list-group-secondary@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-secondary-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-secondary-bg-subtle'],
	},
	{
		id: 'list-group-secondary-action@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-secondary-border-subtle'],
	},
	{
		id: 'list-group-secondary-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-secondary-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-secondary-bg-subtle'],
	},
	{
		id: 'list-group-secondary-action-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-secondary-border-subtle'],
	},
	{
		id: 'table-secondary@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-secondary', '--bs-table-color'],
		bg: ['.table-secondary', '--bs-table-bg'],
	},
	{
		id: 'table-secondary-striped@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-secondary', '--bs-table-striped-color'],
		bg: ['.table-secondary', '--bs-table-striped-bg'],
	},
	{
		id: 'table-secondary-active@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-secondary', '--bs-table-active-color'],
		bg: ['.table-secondary', '--bs-table-active-bg'],
	},
	{
		id: 'table-secondary-hover@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-secondary', '--bs-table-hover-color'],
		bg: ['.table-secondary', '--bs-table-hover-bg'],
	},
	{
		id: 'btn-success@green',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-success', '--bs-btn-color'],
		bg: ['.btn-success', '--bs-btn-bg'],
	},
	{
		id: 'btn-success-hover@green',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-success', '--bs-btn-hover-color'],
		bg: ['.btn-success', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-success-active@green',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-success', '--bs-btn-active-color'],
		bg: ['.btn-success', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-success@green',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-success', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-success-dark@green',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-success', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-success@green',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-success', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-success'],
	},
	{
		id: 'alert-success@green',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-success-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-success-bg-subtle'],
	},
	{
		id: 'alert-success-dark@green',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-success-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-success-bg-subtle'],
	},
	{
		id: 'list-group-success@green',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-success-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-success-bg-subtle'],
	},
	{
		id: 'list-group-success-action@green',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-success-border-subtle'],
	},
	{
		id: 'list-group-success-dark@green',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-success-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-success-bg-subtle'],
	},
	{
		id: 'list-group-success-action-dark@green',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-success-border-subtle'],
	},
	{
		id: 'table-success@green',
		mode: 'light',
		group: 'prior',
		fg: ['.table-success', '--bs-table-color'],
		bg: ['.table-success', '--bs-table-bg'],
	},
	{
		id: 'table-success-striped@green',
		mode: 'light',
		group: 'prior',
		fg: ['.table-success', '--bs-table-striped-color'],
		bg: ['.table-success', '--bs-table-striped-bg'],
	},
	{
		id: 'table-success-active@green',
		mode: 'light',
		group: 'prior',
		fg: ['.table-success', '--bs-table-active-color'],
		bg: ['.table-success', '--bs-table-active-bg'],
	},
	{
		id: 'table-success-hover@green',
		mode: 'light',
		group: 'prior',
		fg: ['.table-success', '--bs-table-hover-color'],
		bg: ['.table-success', '--bs-table-hover-bg'],
	},
	{
		id: 'valid@green',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-form-valid-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'valid-dark@green',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-form-valid-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'btn-danger@red',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-danger', '--bs-btn-color'],
		bg: ['.btn-danger', '--bs-btn-bg'],
	},
	{
		id: 'btn-danger-hover@red',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-danger', '--bs-btn-hover-color'],
		bg: ['.btn-danger', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-danger-active@red',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-danger', '--bs-btn-active-color'],
		bg: ['.btn-danger', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-danger@red',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-danger', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-danger-dark@red',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-danger', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-danger@red',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-danger', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-danger'],
	},
	{
		id: 'alert-danger@red',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-danger-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-danger-bg-subtle'],
	},
	{
		id: 'alert-danger-dark@red',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-danger-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-danger-bg-subtle'],
	},
	{
		id: 'list-group-danger@red',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-danger-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-danger-bg-subtle'],
	},
	{
		id: 'list-group-danger-action@red',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-danger-border-subtle'],
	},
	{
		id: 'list-group-danger-dark@red',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-danger-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-danger-bg-subtle'],
	},
	{
		id: 'list-group-danger-action-dark@red',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-danger-border-subtle'],
	},
	{
		id: 'table-danger@red',
		mode: 'light',
		group: 'prior',
		fg: ['.table-danger', '--bs-table-color'],
		bg: ['.table-danger', '--bs-table-bg'],
	},
	{
		id: 'table-danger-striped@red',
		mode: 'light',
		group: 'prior',
		fg: ['.table-danger', '--bs-table-striped-color'],
		bg: ['.table-danger', '--bs-table-striped-bg'],
	},
	{
		id: 'table-danger-active@red',
		mode: 'light',
		group: 'prior',
		fg: ['.table-danger', '--bs-table-active-color'],
		bg: ['.table-danger', '--bs-table-active-bg'],
	},
	{
		id: 'table-danger-hover@red',
		mode: 'light',
		group: 'prior',
		fg: ['.table-danger', '--bs-table-hover-color'],
		bg: ['.table-danger', '--bs-table-hover-bg'],
	},
	{
		id: 'invalid@red',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-form-invalid-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'invalid-dark@red',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-form-invalid-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'btn-warning@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-warning', '--bs-btn-color'],
		bg: ['.btn-warning', '--bs-btn-bg'],
	},
	{
		id: 'btn-warning-hover@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-warning', '--bs-btn-hover-color'],
		bg: ['.btn-warning', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-warning-active@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-warning', '--bs-btn-active-color'],
		bg: ['.btn-warning', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-warning@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-warning', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-warning-dark@yellow',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-warning', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-warning@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-warning', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-warning'],
	},
	{
		id: 'alert-warning@yellow',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-warning-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-warning-bg-subtle'],
	},
	{
		id: 'alert-warning-dark@yellow',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-warning-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-warning-bg-subtle'],
	},
	{
		id: 'list-group-warning@yellow',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-warning-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-warning-bg-subtle'],
	},
	{
		id: 'list-group-warning-action@yellow',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-warning-border-subtle'],
	},
	{
		id: 'list-group-warning-dark@yellow',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-warning-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-warning-bg-subtle'],
	},
	{
		id: 'list-group-warning-action-dark@yellow',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-warning-border-subtle'],
	},
	{
		id: 'table-warning@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.table-warning', '--bs-table-color'],
		bg: ['.table-warning', '--bs-table-bg'],
	},
	{
		id: 'table-warning-striped@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.table-warning', '--bs-table-striped-color'],
		bg: ['.table-warning', '--bs-table-striped-bg'],
	},
	{
		id: 'table-warning-active@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.table-warning', '--bs-table-active-color'],
		bg: ['.table-warning', '--bs-table-active-bg'],
	},
	{
		id: 'table-warning-hover@yellow',
		mode: 'light',
		group: 'prior',
		fg: ['.table-warning', '--bs-table-hover-color'],
		bg: ['.table-warning', '--bs-table-hover-bg'],
	},
	{
		id: 'btn-info@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-info', '--bs-btn-color'],
		bg: ['.btn-info', '--bs-btn-bg'],
	},
	{
		id: 'btn-info-hover@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-info', '--bs-btn-hover-color'],
		bg: ['.btn-info', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-info-active@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-info', '--bs-btn-active-color'],
		bg: ['.btn-info', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-info@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-info', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-info-dark@cyan',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-info', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-info@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-info', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-info'],
	},
	{
		id: 'alert-info@cyan',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-info-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-info-bg-subtle'],
	},
	{
		id: 'alert-info-dark@cyan',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-info-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-info-bg-subtle'],
	},
	{
		id: 'list-group-info@cyan',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-info-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-info-bg-subtle'],
	},
	{
		id: 'list-group-info-action@cyan',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-info-border-subtle'],
	},
	{
		id: 'list-group-info-dark@cyan',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-info-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-info-bg-subtle'],
	},
	{
		id: 'list-group-info-action-dark@cyan',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-info-border-subtle'],
	},
	{
		id: 'table-info@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.table-info', '--bs-table-color'],
		bg: ['.table-info', '--bs-table-bg'],
	},
	{
		id: 'table-info-striped@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.table-info', '--bs-table-striped-color'],
		bg: ['.table-info', '--bs-table-striped-bg'],
	},
	{
		id: 'table-info-active@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.table-info', '--bs-table-active-color'],
		bg: ['.table-info', '--bs-table-active-bg'],
	},
	{
		id: 'table-info-hover@cyan',
		mode: 'light',
		group: 'prior',
		fg: ['.table-info', '--bs-table-hover-color'],
		bg: ['.table-info', '--bs-table-hover-bg'],
	},
	{
		id: 'btn-light@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-light', '--bs-btn-color'],
		bg: ['.btn-light', '--bs-btn-bg'],
	},
	{
		id: 'btn-light-hover@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-light', '--bs-btn-hover-color'],
		bg: ['.btn-light', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-light-active@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-light', '--bs-btn-active-color'],
		bg: ['.btn-light', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-light@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-light', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-light-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-light', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-light@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-light', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-light'],
	},
	{
		id: 'alert-light@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-light-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-light-bg-subtle'],
	},
	{
		id: 'alert-light-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-light-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-light-bg-subtle'],
	},
	{
		id: 'list-group-light@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-light-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-light-bg-subtle'],
	},
	{
		id: 'list-group-light-action@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-light-border-subtle'],
	},
	{
		id: 'list-group-light-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-light-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-light-bg-subtle'],
	},
	{
		id: 'list-group-light-action-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-light-border-subtle'],
	},
	{
		id: 'table-light@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-light', '--bs-table-color'],
		bg: ['.table-light', '--bs-table-bg'],
	},
	{
		id: 'table-light-striped@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-light', '--bs-table-striped-color'],
		bg: ['.table-light', '--bs-table-striped-bg'],
	},
	{
		id: 'table-light-active@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-light', '--bs-table-active-color'],
		bg: ['.table-light', '--bs-table-active-bg'],
	},
	{
		id: 'table-light-hover@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-light', '--bs-table-hover-color'],
		bg: ['.table-light', '--bs-table-hover-bg'],
	},
	{
		id: 'btn-dark@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-dark', '--bs-btn-color'],
		bg: ['.btn-dark', '--bs-btn-bg'],
	},
	{
		id: 'btn-dark-hover@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-dark', '--bs-btn-hover-color'],
		bg: ['.btn-dark', '--bs-btn-hover-bg'],
	},
	{
		id: 'btn-dark-active@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-dark', '--bs-btn-active-color'],
		bg: ['.btn-dark', '--bs-btn-active-bg'],
	},
	{
		id: 'btn-outline-dark@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.btn-outline-dark', '--bs-btn-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'btn-outline-dark-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['.btn-outline-dark', '--bs-btn-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'badge-dark@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.text-bg-dark', 'color'],
		bg: [':root, [data-bs-theme=light]', '--bs-dark'],
	},
	{
		id: 'alert-dark@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-dark-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-dark-bg-subtle'],
	},
	{
		id: 'alert-dark-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-dark-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-dark-bg-subtle'],
	},
	{
		id: 'list-group-dark@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-dark-text-emphasis'],
		bg: [':root, [data-bs-theme=light]', '--bs-dark-bg-subtle'],
	},
	{
		id: 'list-group-dark-action@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-dark-border-subtle'],
	},
	{
		id: 'list-group-dark-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-dark-text-emphasis'],
		bg: ['[data-bs-theme=dark]', '--bs-dark-bg-subtle'],
	},
	{
		id: 'list-group-dark-action-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-dark-border-subtle'],
	},
	{
		id: 'table-dark@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-dark', '--bs-table-color'],
		bg: ['.table-dark', '--bs-table-bg'],
	},
	{
		id: 'table-dark-striped@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-dark', '--bs-table-striped-color'],
		bg: ['.table-dark', '--bs-table-striped-bg'],
	},
	{
		id: 'table-dark-active@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-dark', '--bs-table-active-color'],
		bg: ['.table-dark', '--bs-table-active-bg'],
	},
	{
		id: 'table-dark-hover@gray',
		mode: 'light',
		group: 'prior',
		fg: ['.table-dark', '--bs-table-hover-color'],
		bg: ['.table-dark', '--bs-table-hover-bg'],
	},
	{
		id: 'body@gray',
		mode: 'light',
		group: 'prior',
		fg: [':root, [data-bs-theme=light]', '--bs-body-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'body-dark@gray',
		mode: 'dark',
		group: 'prior',
		fg: ['[data-bs-theme=dark]', '--bs-body-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'secondary-color-light',
		mode: 'light',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-secondary-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'tertiary-color-light',
		mode: 'light',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-tertiary-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'code-color-light',
		mode: 'light',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-code-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'mark-light',
		mode: 'light',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-highlight-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-highlight-bg'],
	},
	{
		id: 'form-control-border-light',
		mode: 'light',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-border-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'header-unpressed-light',
		mode: 'light',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-emphasis-color'],
		bg: [':root, [data-bs-theme=light]', '--bs-tertiary-bg'],
	},
	{
		id: 'header-pressed-light',
		mode: 'light',
		group: 'judge',
		fg: ['.btn-outline-secondary', '--bs-btn-active-color'],
		bg: ['.btn-outline-secondary', '--bs-btn-active-bg'],
	},
	{
		id: 'primary-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-primary-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'primary-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-primary-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'secondary-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-secondary-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'secondary-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-secondary-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'success-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-success-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'success-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-success-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'info-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-info-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'info-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-info-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'warning-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-warning-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'warning-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-warning-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'danger-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-danger-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'danger-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-danger-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'light-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-light-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'light-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-light-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'dark-bg-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-dark-bg-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'dark-border-subtle-page-light',
		mode: 'light',
		group: 'separation',
		fg: [':root, [data-bs-theme=light]', '--bs-dark-border-subtle'],
		bg: [':root, [data-bs-theme=light]', '--bs-body-bg'],
	},
	{
		id: 'secondary-color-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['[data-bs-theme=dark]', '--bs-secondary-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'tertiary-color-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['[data-bs-theme=dark]', '--bs-tertiary-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'code-color-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['[data-bs-theme=dark]', '--bs-code-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'mark-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['[data-bs-theme=dark]', '--bs-highlight-color'],
		bg: ['[data-bs-theme=dark]', '--bs-highlight-bg'],
	},
	{
		id: 'form-control-border-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['[data-bs-theme=dark]', '--bs-border-color'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'header-unpressed-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['[data-bs-theme=dark]', '--bs-emphasis-color'],
		bg: ['[data-bs-theme=dark]', '--bs-tertiary-bg'],
	},
	{
		id: 'header-pressed-dark',
		mode: 'dark',
		group: 'judge',
		fg: ['.btn-outline-secondary', '--bs-btn-active-color'],
		bg: ['.btn-outline-secondary', '--bs-btn-active-bg'],
	},
	{
		id: 'primary-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-primary-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'primary-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-primary-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'secondary-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-secondary-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'secondary-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-secondary-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'success-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-success-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'success-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-success-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'info-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-info-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'info-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-info-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'warning-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-warning-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'warning-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-warning-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'danger-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-danger-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'danger-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-danger-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'light-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-light-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'light-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-light-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'dark-bg-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-dark-bg-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'dark-border-subtle-page-dark',
		mode: 'dark',
		group: 'separation',
		fg: ['[data-bs-theme=dark]', '--bs-dark-border-subtle'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'text-secondary-dark',
		mode: 'dark',
		group: 'judge',
		fg: [':root, [data-bs-theme=light]', '--bs-secondary'],
		bg: ['[data-bs-theme=dark]', '--bs-body-bg'],
	},
	{
		id: 'dropdown-dark---bs-dropdown-header-color',
		mode: 'dark',
		group: 'judge',
		fg: ['.dropdown-menu-dark', '--bs-dropdown-header-color'],
		bg: ['.dropdown-menu-dark', '--bs-dropdown-bg'],
	},
	{
		id: 'dropdown-dark---bs-dropdown-link-color',
		mode: 'dark',
		group: 'judge',
		fg: ['.dropdown-menu-dark', '--bs-dropdown-link-color'],
		bg: ['.dropdown-menu-dark', '--bs-dropdown-bg'],
	},
	{
		id: 'button-hover-separation-primary',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-primary', '--bs-btn-hover-bg'],
		bg: ['.btn-primary', '--bs-btn-bg'],
	},
	{
		id: 'table-primary-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-primary', '--bs-table-striped-bg'],
		bg: ['.table-primary', '--bs-table-bg'],
	},
	{
		id: 'table-primary-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-primary', '--bs-table-hover-bg'],
		bg: ['.table-primary', '--bs-table-bg'],
	},
	{
		id: 'table-primary-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-primary', '--bs-table-active-bg'],
		bg: ['.table-primary', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-secondary',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-secondary', '--bs-btn-hover-bg'],
		bg: ['.btn-secondary', '--bs-btn-bg'],
	},
	{
		id: 'table-secondary-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-secondary', '--bs-table-striped-bg'],
		bg: ['.table-secondary', '--bs-table-bg'],
	},
	{
		id: 'table-secondary-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-secondary', '--bs-table-hover-bg'],
		bg: ['.table-secondary', '--bs-table-bg'],
	},
	{
		id: 'table-secondary-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-secondary', '--bs-table-active-bg'],
		bg: ['.table-secondary', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-success',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-success', '--bs-btn-hover-bg'],
		bg: ['.btn-success', '--bs-btn-bg'],
	},
	{
		id: 'table-success-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-success', '--bs-table-striped-bg'],
		bg: ['.table-success', '--bs-table-bg'],
	},
	{
		id: 'table-success-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-success', '--bs-table-hover-bg'],
		bg: ['.table-success', '--bs-table-bg'],
	},
	{
		id: 'table-success-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-success', '--bs-table-active-bg'],
		bg: ['.table-success', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-info',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-info', '--bs-btn-hover-bg'],
		bg: ['.btn-info', '--bs-btn-bg'],
	},
	{
		id: 'table-info-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-info', '--bs-table-striped-bg'],
		bg: ['.table-info', '--bs-table-bg'],
	},
	{
		id: 'table-info-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-info', '--bs-table-hover-bg'],
		bg: ['.table-info', '--bs-table-bg'],
	},
	{
		id: 'table-info-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-info', '--bs-table-active-bg'],
		bg: ['.table-info', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-warning',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-warning', '--bs-btn-hover-bg'],
		bg: ['.btn-warning', '--bs-btn-bg'],
	},
	{
		id: 'table-warning-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-warning', '--bs-table-striped-bg'],
		bg: ['.table-warning', '--bs-table-bg'],
	},
	{
		id: 'table-warning-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-warning', '--bs-table-hover-bg'],
		bg: ['.table-warning', '--bs-table-bg'],
	},
	{
		id: 'table-warning-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-warning', '--bs-table-active-bg'],
		bg: ['.table-warning', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-danger',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-danger', '--bs-btn-hover-bg'],
		bg: ['.btn-danger', '--bs-btn-bg'],
	},
	{
		id: 'table-danger-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-danger', '--bs-table-striped-bg'],
		bg: ['.table-danger', '--bs-table-bg'],
	},
	{
		id: 'table-danger-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-danger', '--bs-table-hover-bg'],
		bg: ['.table-danger', '--bs-table-bg'],
	},
	{
		id: 'table-danger-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-danger', '--bs-table-active-bg'],
		bg: ['.table-danger', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-light',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-light', '--bs-btn-hover-bg'],
		bg: ['.btn-light', '--bs-btn-bg'],
	},
	{
		id: 'table-light-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-light', '--bs-table-striped-bg'],
		bg: ['.table-light', '--bs-table-bg'],
	},
	{
		id: 'table-light-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-light', '--bs-table-hover-bg'],
		bg: ['.table-light', '--bs-table-bg'],
	},
	{
		id: 'table-light-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-light', '--bs-table-active-bg'],
		bg: ['.table-light', '--bs-table-bg'],
	},
	{
		id: 'button-hover-separation-dark',
		mode: 'light',
		group: 'separation',
		fg: ['.btn-dark', '--bs-btn-hover-bg'],
		bg: ['.btn-dark', '--bs-btn-bg'],
	},
	{
		id: 'table-dark-striped-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-dark', '--bs-table-striped-bg'],
		bg: ['.table-dark', '--bs-table-bg'],
	},
	{
		id: 'table-dark-hover-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-dark', '--bs-table-hover-bg'],
		bg: ['.table-dark', '--bs-table-bg'],
	},
	{
		id: 'table-dark-active-separation',
		mode: 'light',
		group: 'separation',
		fg: ['.table-dark', '--bs-table-active-bg'],
		bg: ['.table-dark', '--bs-table-bg'],
	},
])
