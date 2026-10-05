import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import guide from '../guides/veneer.md?raw'
import {
	TOKEN_EXEMPTIONS,
	TOKEN_PAIRINGS,
	computePairingFloor,
	buildCaseMatcher,
	describeUnresolvedCases,
	filterUnresolvedCases,
	CASE_ESCAPES,
	readCaseCitations,
	readCaseToken,
	scanCaseGroup,
	readCaseRegistrations,
} from './setup.js'
import { createDepartureFamilies, matchesDepartureProof } from './setup.js'
import { readCuration } from './setup.js'
import tokenFixture from './fixtures/tailwindcss/tokens.json'
import paletteFixture from './fixtures/tailwindcss/palette.json'
import {
	isTokenRecord,
	isPaletteRecord,
	readTokenRecord,
	readPaletteRecord,
	readTokenChannels,
	encodeTokenHex,
	collectTokenColors,
	convertTokenColor,
	measureTokenGamut,
	readTokenLinear,
	compareTokenColors,
	resolveTokenPalette,
	evaluateTokenOrigin,
	readTokenBases,
	readTokenCoverage,
	readTokenFunctions,
	scanStyleLoads,
	inferStyleFace,
	STYLE_LOAD_SAMPLE,
	STYLE_LOAD_CONTROLS,
	STYLE_LOAD_EDGES,
} from './setup.js'
import { readStyleSources } from './setupServer.js'

describe('token pairing policy', () => {
	it('shares the inherited exemptions and the text and separation floors', () => {
		expect(TOKEN_EXEMPTIONS).toEqual([
			'focus-ring-dark@blue',
			'btn-outline-light@gray',
			'light-bg-subtle-page-light',
		])
		expect(TOKEN_EXEMPTIONS.every((id) => TOKEN_PAIRINGS.some((row) => row.id === id))).toBe(true)
		expect(TOKEN_PAIRINGS.filter((row) => row.group !== 'separation')).toHaveLength(159)
		expect(TOKEN_PAIRINGS.filter((row) => row.group === 'separation')).toHaveLength(64)
		for (const group of new Set(TOKEN_PAIRINGS.map((row) => row.group))) {
			expect(computePairingFloor(group, 3)).toBe(group === 'separation' ? 1.05 : 3)
			expect(computePairingFloor(group, 4.5)).toBe(group === 'separation' ? 1.05 : 4.5)
			expect(computePairingFloor(group, 7)).toBe(group === 'separation' ? 1.05 : 4.5)
		}
	})
})

describe('styles face load reader', () => {
	it('admits the shipped Sass reuse and preserves its locations', () => {
		const result = scanStyleLoads(STYLE_LOAD_SAMPLE)
		expect(result.violations).toEqual([])
		expect(result.admitted).toEqual([
			{
				file: 'src/tailwindcss/index.scss',
				line: 2,
				statement: '@use',
				target: '../bootstrap/reset',
			},
			{
				file: 'src/tailwindcss/index.scss',
				line: 3,
				statement: '@use',
				target: '../bootstrap/elements',
			},
			{
				file: 'src/tailwindcss/index.scss',
				line: 4,
				statement: '@use',
				target: '../bootstrap/components',
			},
			{
				file: 'src/tailwindcss/index.scss',
				line: 5,
				statement: '@use',
				target: '../bootstrap/utilities',
			},
			{
				file: 'src/tailwindcss/_tokens.scss',
				line: 422,
				statement: '@use',
				target: '../bootstrap/tokens',
			},
		])
		expect(scanStyleLoads(new Map())).toEqual({ admitted: [], violations: [] })
	})

	it('refuses each planted cross-face control without changing the source map', () => {
		const files = readStyleSources()
		const before = [...files]
		for (const control of STYLE_LOAD_CONTROLS) {
			const text = requireValue(files.get(control.file), 'Missing control source: ' + control.file)
			const changed = new Map(files)
			changed.set(control.file, `${text}\n${control.statement} '${control.target}';\n`)
			const snapshot = [...changed]
			const result = scanStyleLoads(changed)
			expect([...changed]).toEqual(snapshot)
			expect(result.violations).toEqual([{ ...control, line: text.split(/\r\n|\n/u).length + 1 }])
			const messages = result.violations.map(
				(load) => `${load.file}:${load.line} ${load.statement} -> ${load.target}`,
			)
			expect(messages).toEqual([
				`${control.file}:${text.split(/\r\n|\n/u).length + 1} ${control.statement} -> ${control.target}`,
			])
			console.info(JSON.stringify({ violations: messages }))
		}
		expect([...files]).toEqual(before)
	})

	it('refuses every edge that omits a Sass admission conjunct', () => {
		for (const { file, text, statement, target } of STYLE_LOAD_EDGES) {
			const result = scanStyleLoads(new Map([[file, text]]))
			expect(result.admitted).toEqual([])
			expect(result.violations).toEqual([{ file, line: 1, statement, target }])
			console.info(JSON.stringify({ violations: [`${file}:1 ${statement} -> ${target}`] }))
		}
	})

	it('reads Sass import lists and load-css calls while ignoring comments and quoted prose', () => {
		const result = scanStyleLoads(
			new Map([
				[
					'src/styles/index.scss',
					[
						"// @use '../tailwindcss/tokens';",
						"/* @forward '../bootstrap/mixins'; */",
						`$example: "@use '../bootstrap/tokens';";`,
						"@use 'sass:meta'; @use './tokens'; @use 'bootstrap';",
						"@import './tokens', '../bootstrap/reset', '../tailwindcss/mixins';",
						"@include meta.load-css(\n '../bootstrap/components');",
						"@import url('../bootstrap/index.css');",
						"@import './tokens' screen, url(../bootstrap/reset.css), '../tailwindcss/index' print;",
						"@import url(//cdn.example/reset.css), '../bootstrap/reset';",
					].join('\r\n'),
				],
			]),
		)
		expect(result.admitted).toEqual([])
		expect(result.violations).toEqual([
			{
				file: 'src/styles/index.scss',
				line: 5,
				statement: '@import',
				target: '../bootstrap/reset',
			},
			{
				file: 'src/styles/index.scss',
				line: 5,
				statement: '@import',
				target: '../tailwindcss/mixins',
			},
			{
				file: 'src/styles/index.scss',
				line: 6,
				statement: 'meta.load-css()',
				target: '../bootstrap/components',
			},
			{
				file: 'src/styles/index.scss',
				line: 8,
				statement: '@import',
				target: '../bootstrap/index.css',
			},
			{
				file: 'src/styles/index.scss',
				line: 9,
				statement: '@import',
				target: '../bootstrap/reset.css',
			},
			{
				file: 'src/styles/index.scss',
				line: 9,
				statement: '@import',
				target: '../tailwindcss/index',
			},
			{
				file: 'src/styles/index.scss',
				line: 10,
				statement: '@import',
				target: '../bootstrap/reset',
			},
		])
	})

	it('infers normalized relative targets and excludes other faces and file extensions', () => {
		expect(inferStyleFace('src/tailwindcss/../bootstrap/tokens')).toBe('bootstrap')
		expect(inferStyleFace('src/styles/./themes/index.scss')).toBe('styles')
		expect(inferStyleFace('src/browser/index.ts')).toBeUndefined()
		expect(inferStyleFace('src/bootstrap-other/index.ts')).toBeUndefined()
		expect(inferStyleFace('app/styles/index.ts')).toBeUndefined()
		const result = scanStyleLoads(
			new Map([
				['src/styles/themes/index.scss', "@use '../../styles/tokens'; @use '../../core/tokens';"],
				['src/browser/index.ts', "import '../bootstrap/sheet.js';"],
				['src/tailwindcss/index.ts', "import '../bootstrap/sheet.js';"],
				['src/styles/index.css', "@import '../bootstrap/index.css';"],
			]),
		)
		expect(result.admitted).toEqual([])
		expect(result.violations).toEqual([])
	})
})

describe('guide case readers', () => {
	it('reads lexical tokens with escapes and hides comments and literal contents', () => {
		expect(Object.isFrozen(CASE_ESCAPES)).toBe(true)
		const source = '// ignored\n/* ignored */ "panel\\\" title"'
		expect(readCaseToken(source, 0)).toEqual({
			start: 25,
			end: source.length,
			text: '"panel\\\" title"',
			title: 'panel" title',
		})
		expect(readCaseToken("'\\x41\\u0042\\u{1f600}\\n\\t\\\\\\\'\\q\\0\\b\\f\\v\\r'", 0).title).toBe(
			"AB😀\n\t\\'q\0\b\f\v\r",
		)
		expect(readCaseToken("'joined\\\r\nline'", 0).title).toBe('joinedline')
		expect(readCaseToken('`first\r\nsecond\rthird`', 0).title).toBe('first\nsecond\nthird')
		expect(readCaseToken('`reads ${choose({ value: `nested ${1}` })} result`', 0).title).toBe(
			'reads ${...} result',
		)
		expect(readCaseToken('/["\']it\\(/u', 0, '=')).toEqual({
			start: 0,
			end: 11,
			text: '/["\']it\\(/u',
		})
		expect(readCaseToken('/ 2', 0, 'value').text).toBe('/')
		expect(readCaseToken('/* unfinished', 0).text).toBe('')
		expect(readCaseToken('', 0).text).toBe('')
		expect(readCaseToken("'unfinished", 0).title).toBeUndefined()
		expect(readCaseToken("'invalid\nline'", 0).title).toBeUndefined()
		expect(readCaseToken("'\\u{110000}'", 0).title).toBeUndefined()
	})
	it('balances modifier arguments and template substitutions through nested literals', () => {
		const source =
			'({ values: [")", `text ${choose({ brace: "}" })}`, /[)]/], /* ) */ ready: true })'
		expect(scanCaseGroup(source, 0)).toBe(source.length)
		expect(scanCaseGroup('(// )\ntrue)', 0)).toBe(11)
		expect(scanCaseGroup('([)]', 0)).toBeUndefined()
		expect(scanCaseGroup('(true', 0)).toBeUndefined()
		expect(scanCaseGroup('("unfinished)', 0)).toBeUndefined()
		expect(scanCaseGroup('word', 0)).toBeUndefined()
		expect(scanCaseGroup('', 0)).toBeUndefined()
		const generic = '<Record<string, { value: readonly string[] }>>'
		expect(scanCaseGroup(generic, 0)).toBe(generic.length)
	})
	it('reads the bounded registration grammar and opening lines without literal impostors', () => {
		const source = [
			"describe.only('suite', () => {",
			"it.skip('skipped title', () => {})",
			'test.todo("pending title")',
			'it.concurrent.each(',
			'  [{ value: `nested ${choose({ text: ")" })}` }],',
			') /* between calls */ (',
			"  'parameter %s', () => {})",
			'test.skipIf((() => [false, ")"])()[0])("conditional", () => {})',
			'describe.runIf(true)(`first line',
			'${choose({ value: `nested ${1}` })} last line`, () => {})',
			"it.only.concurrent.runIf(true)('chained', () => {})",
			"// it('line comment impostor', () => {})",
			"/* test('block comment impostor', () => {}) */",
			'const text = "it(\'string impostor\', () => {})"',
			'const template = `it("template impostor", () => {}) ${"test(\\"nested impostor\\")"}`',
			'const pattern = /it\\(["\']regex impostor["\']/u',
			"object.it('property impostor', () => {})",
			"it.extend('unsupported modifier', () => {})",
			"it('dynamic ' + suffix, () => {})",
			'it(dynamic, () => {})',
			"it /* comment */ .runIf(/* ) */ true)(/* title */ 'spaced', () => {})",
			"it.each<Scenario>([{ name: 'value' }])('$name', () => {})",
			'})',
		].join('\n')
		expect(
			readCaseRegistrations(source).titles.map(({ title, line, modifiers }) => ({
				title,
				line,
				modifiers,
			})),
		).toEqual([
			{ title: 'suite', line: 1, modifiers: ['only'] },
			{ title: 'skipped title', line: 2, modifiers: ['skip'] },
			{ title: 'pending title', line: 3, modifiers: ['todo'] },
			{ title: 'parameter %s', line: 7, modifiers: ['concurrent', 'each'] },
			{ title: 'conditional', line: 8, modifiers: ['skipIf'] },
			{ title: 'first line\n${...} last line', line: 9, modifiers: ['runIf'] },
			{ title: 'chained', line: 11, modifiers: ['only', 'concurrent', 'runIf'] },
			{ title: 'spaced', line: 21, modifiers: ['runIf'] },
			{ title: '$name', line: 22, modifiers: ['each'] },
		])
		expect(readCaseRegistrations("it(\r\n'opening quote', () => {})").titles).toMatchObject([
			{ title: 'opening quote', line: 2, modifiers: [] },
		])
		expect(readCaseRegistrations('')).toEqual({ titles: [], heads: 0 })
		expect(readCaseRegistrations('it.each(["unfinished"]')).toEqual({ titles: [], heads: 1 })
	})
	it('distinguishes regex literals after operators from division after values', () => {
		expect(readCaseRegistrations("x && /it('ghost')/")).toEqual({ titles: [], heads: 0 })
		expect(
			readCaseRegistrations("ok || /'/\nit('real registration', () => {})").titles.map(
				({ title }) => title,
			),
		).toEqual(['real registration'])
		for (const previous of ['value', '12', "'value'", '`value`', ')', ']'])
			expect(readCaseToken('/ 2', 0, previous).text).toBe('/')
		for (const previous of ['&&', '||', '??', '+', 'return', 'throw', 'typeof', 'yield'])
			expect(readCaseToken("/it('ghost')/", 0, previous).text).toBe("/it('ghost')/")
	})
	it('recovers the next registration after an unterminated quoted line', () => {
		const source = "it('broken\nit('after bad line', () => {})"
		expect(readCaseToken(source, 3)).toEqual({ start: 3, end: 10, text: "'broken" })
		expect(
			readCaseRegistrations(source).titles.map(({ title, line }) => ({ title, line })),
		).toEqual([{ title: 'after bad line', line: 2 }])
	})
	it('admits word citations and lists with punctuation across line endings', () => {
		expect(
			readCaseCitations('The (`first`), `second` and `third`\r\ncases; `fourth` case.'),
		).toEqual([
			{ span: 'first', line: 1, rule: 'word' },
			{ span: 'second', line: 1, rule: 'word' },
			{ span: 'third', line: 1, rule: 'word' },
			{ span: 'fourth', line: 2, rule: 'word' },
		])
		expect(readCaseCitations('`first`\ncase\n`second` case')).toEqual([
			{ span: 'first', line: 1, rule: 'word' },
			{ span: 'second', line: 3, rule: 'word' },
		])
	})
	it('ignores examples and prose inside case columns', () => {
		expect(readCaseCitations('```ts\n`example` case\n```\n~~~text\n`other` case\n~~~')).toEqual([])
		expect(
			readCaseCitations(
				'| Cases |\n| --- |\n| prose with `CAPTURE=1` |\n| `light-390` and `dark-1280` |',
			),
		).toEqual([])
		expect(readCaseCitations('| Reading |\n| --- |\n| `1280px` |\n\n`ordinary`')).toEqual([])
		expect(readCaseCitations('')).toEqual([])
	})
	it('anchors literals and widens only declared title placeholders', () => {
		const literal = buildCaseMatcher('reads [a.b] (x+y)? ^z$ {2} | \\ path')
		expect(literal?.test('reads [a.b] (x+y)? ^z$ {2} | \\ path')).toBe(true)
		expect(literal?.test('prefix reads [a.b] (x+y)? ^z$ {2} | \\ path')).toBe(false)
		expect(buildCaseMatcher('literal')?.test('literal suffix')).toBe(false)
		expect(buildCaseMatcher('literal')?.test('literal\n')).toBe(false)
		expect(
			buildCaseMatcher('reads %s at %d with $name and ${value}')?.test(
				'reads panels at 42 with night and anything',
			),
		).toBe(true)
		expect(buildCaseMatcher('reads %s')?.test('reads ')).toBe(true)
		expect(buildCaseMatcher('reads %s')?.test('reads first\nsecond')).toBe(true)
		expect(buildCaseMatcher('reads %f')?.test('reads 1.5')).toBe(false)
		expect(buildCaseMatcher('reads %f')?.test('reads %f')).toBe(true)
		expect(buildCaseMatcher('$name')).toBeUndefined()
		expect(buildCaseMatcher('%s%d${value}$name')).toBeUndefined()
		expect(buildCaseMatcher('')).toBeUndefined()
		expect(buildCaseMatcher('$plugin-$motion')).toBeUndefined()
		expect(buildCaseMatcher(' -- ')).toBeUndefined()
		expect(buildCaseMatcher('é %s')?.test('é anything')).toBe(true)
		expect(buildCaseMatcher('1 %s')?.test('1 anything')).toBe(true)
	})
	it('reports every unresolved span with its line', () => {
		const citations = readCaseCitations('`first` case\n`second` case\n`third` case')
		const unresolved = filterUnresolvedCases(citations, [
			{ title: 'second', line: 1, modifiers: [], matcher: /^second$/u },
		])
		expect(unresolved).toEqual([citations[0], citations[2]])
		expect(describeUnresolvedCases(unresolved)).toBe('1: first\n3: third')
		expect(
			describeUnresolvedCases(
				filterUnresolvedCases(citations, [
					{ title: 'first', line: 1, modifiers: [], matcher: /^first$/u },
					{ title: 'second', line: 1, modifiers: [], matcher: /^second$/u },
					{ title: 'third', line: 1, modifiers: [], matcher: /^third$/u },
				]),
			),
		).toBe('')
		expect(
			filterUnresolvedCases(citations, [
				{ title: 'first', line: 1, modifiers: [], matcher: /^second$/u },
			]),
		).toEqual([citations[0], citations[2]])
	})
	it('names a planted unresolved word citation', () => {
		const source = 'the `an existing title` case'
		const planted = readCaseCitations(source + '\n\nthe `walks the moon on a Tuesday` case')
		const message = describeUnresolvedCases(
			filterUnresolvedCases(planted, [
				{
					title: 'an existing title',
					line: 1,
					modifiers: [],
					matcher: buildCaseMatcher('an existing title'),
				},
			]),
		)
		expect(message).toBe('3: walks the moon on a Tuesday')
	})
	it('does not read a planted CSS value as a citation', () => {
		const citations = readCaseCitations(guide)
		expect(readCaseCitations(guide + '\n\n`1280px`')).toHaveLength(citations.length)
	})
	it('resolves a single-span case column when its title exists', () => {
		const column = readCaseCitations('| Case |\n| --- |\n| `walks the moon on a Tuesday` |')
		expect(column).toEqual([{ span: 'walks the moon on a Tuesday', line: 3, rule: 'column' }])
		expect(
			describeUnresolvedCases(
				filterUnresolvedCases(column, [
					{
						title: 'walks the moon on a Tuesday',
						line: 1,
						modifiers: [],
						matcher: buildCaseMatcher('walks the moon on a Tuesday'),
					},
				]),
			),
		).toBe('')
	})
	it('refuses a single-span cases column when its title is absent', () => {
		const column = readCaseCitations('| Cases |\n| --- |\n| `walks the moon on a Tuesday` |')
		expect(describeUnresolvedCases(filterUnresolvedCases(column, []))).toBe(
			'3: walks the moon on a Tuesday',
		)
	})
	it('refuses a planted citation despite a catch-all title', () => {
		const planted = readCaseCitations('the `walks the moon on a Tuesday` case')
		expect(
			describeUnresolvedCases(
				filterUnresolvedCases(planted, [
					{ title: '$name', line: 1, modifiers: [], matcher: buildCaseMatcher('$name') },
				]),
			),
		).toBe('1: walks the moon on a Tuesday')
	})
	it('refuses a planted citation despite punctuation between placeholders', () => {
		const planted = readCaseCitations('the `walks-the-moon` case')
		const titles = [
			{
				title: '$plugin-$motion',
				line: 1,
				modifiers: [],
				matcher: buildCaseMatcher('$plugin-$motion'),
			},
		]
		expect(describeUnresolvedCases(filterUnresolvedCases(planted, titles))).toBe(
			'1: walks-the-moon',
		)
	})
	it('refuses a planted citation backed only by a todo title', () => {
		const planted = readCaseCitations('the `walks the moon on a Tuesday` case')
		const titles = readCaseRegistrations("it.only.todo('walks the moon on a Tuesday')").titles
		expect(describeUnresolvedCases(filterUnresolvedCases(planted, titles))).toBe(
			'1: walks the moon on a Tuesday',
		)
	})
})

describe('token record readers', () => {
	it('accepts the written records and refuses malformed fields and rows', () => {
		const tokens = readTokenRecord(tokenFixture)
		const palette = readPaletteRecord(paletteFixture)
		expect(isTokenRecord(tokens)).toBe(true)
		expect(isPaletteRecord(palette)).toBe(true)
		for (const field of ['palette', 'scale', 'kept', 'amounts', 'unjoined'])
			expect(isTokenRecord({ ...tokens, [field]: null })).toBe(false)
		for (const field of ['lifted', 'spellings', 'token', 'light', 'dark', 'origin'])
			expect(isTokenRecord({ ...tokens, palette: [{ ...tokens.palette[0], [field]: 123 }] })).toBe(
				false,
			)
		expect(
			isTokenRecord({ ...tokens, palette: [{ ...tokens.palette[0], context: 'light' }] }),
		).toBe(false)
		expect(
			isTokenRecord({ ...tokens, scale: [{ role: 'radius', literal: 5, value: '1rem' }] }),
		).toBe(false)
		expect(isTokenRecord({ ...tokens, amounts: [{ ...tokens.amounts[0], tuned: 'red' }] })).toBe(
			false,
		)
		for (const chromium of [0, -1, 1.5, NaN, Infinity, '141'])
			expect(isPaletteRecord({ ...palette, chromium })).toBe(false)
		for (const field of ['name', 'raw', 'hex', 'rounding'])
			expect(isPaletteRecord({ ...palette, rows: [{ ...palette.rows[0], [field]: 12 }] })).toBe(
				false,
			)
		expect(isPaletteRecord({ ...palette, rows: [palette.rows[0], palette.rows[0]] })).toBe(false)
		for (const invalid of [
			null,
			{},
			[],
			{
				get rows() {
					throw new Error('hostile')
				},
			},
		]) {
			expect(isTokenRecord(invalid)).toBe(false)
			expect(isPaletteRecord(invalid)).toBe(false)
			expect(() => readTokenRecord(invalid)).toThrow('The token record is malformed')
			expect(() => readPaletteRecord(invalid)).toThrow('The palette record is malformed')
		}
	})
	it('reads all color spellings and ignores comments and unrelated triplets', () => {
		const text =
			"a { color: #123; --color: #112233; --color-rgb: 17, 34, 51; c: rgb(17, 34, 51); a: rgba(17, 34, 51, .5); b: RGBA(17, 34, 51, var(--alpha, 1)); image: url(\"data:<svg fill='%23123' stroke='rgba%2817, 34, 51, 0.5%29'/>\"); clip: rect(0, 0, 0, 0); } /* #bad */"
		const rows = collectTokenColors(text)
		expect(rows).toHaveLength(8)
		expect(new Set(rows.map((row) => row.lifted))).toEqual(new Set(['#112233']))
		expect(rows.map((row) => text.slice(row.offset, row.offset + row.literal.length))).toEqual(
			rows.map((row) => row.literal),
		)
		expect(collectTokenColors(text + ' .planted { color: #123456 }').at(-1)?.lifted).toBe('#123456')
		expect(readTokenChannels('RGBA(18, 52, 86, var(--alpha, 1))')).toEqual([18, 52, 86])
		expect(readTokenChannels('rgb(100%, 0%, 50%)')).toEqual([
			254.99999999999997, 0, 127.49999999999999,
		])
		expect(encodeTokenHex([-3, 127.5, 300])).toBe('#0080ff')
		expect(compareTokenColors('#123456', '#143656')).toBe(2)
		expect(() => readTokenChannels('transparent')).toThrow('Invalid token color')
	})
	it('reads linear channels and measures gamut membership and the clip distance of an OKLCH value', () => {
		const inside = measureTokenGamut('oklch(54.6% 0.245 262.881)')
		const outside = measureTokenGamut('oklch(79.5% 0.184 86.047)')
		expect(inside.outside).toBe(false)
		expect(inside.distance).toBeLessThan(0.001)
		expect(outside.outside).toBe(true)
		expect(outside.distance.toFixed(4)).toBe('0.0225')
		expect(readTokenLinear('oklch(79.5% 0.184 86.047)').some((channel) => channel < 0)).toBe(true)
		expect(measureTokenGamut('oklch(75% 0.183 55.934)').outside).toBe(true)
		expect(readTokenLinear('oklch(75% 0.183 55.934)').some((channel) => channel > 1)).toBe(true)
		expect(readTokenLinear('oklch(0% 0 none)').map(Math.abs)).toEqual([0, 0, 0])
		expect(measureTokenGamut('oklch(0% 0 none)')).toEqual({ outside: false, distance: 0 })
		expect(() => measureTokenGamut('#fff')).toThrow('Unsupported palette value')
		expect(() => readTokenLinear('hsl(0 0% 0%)')).toThrow('Unsupported palette value')
	})
	it('reads recorded Chromium hexes and refuses changed raw values and conversion defects', () => {
		const record = readPaletteRecord(paletteFixture)
		const theme = new Map(record.rows.map((row) => [row.name, row.raw]))
		expect(resolveTokenPalette(record, theme).get('--color-blue-950')).toBe('#162556')
		expect(convertTokenColor('oklch(28.2% 0.091 267.935)')).toBe('#162456')
		expect(convertTokenColor('#fff')).toBe('#ffffff')
		expect(convertTokenColor('oklch(0% 0 none)')).toBe('#000000')
		expect(() => convertTokenColor('hsl(0 0% 0%)')).toThrow('Unsupported palette value')
		const changed = new Map(theme)
		changed.set('--color-blue-950', 'oklch(0% 0 none)')
		expect(() => resolveTokenPalette(record, changed)).toThrow(
			'Palette raw differs: --color-blue-950',
		)
		expect(() =>
			resolveTokenPalette(
				{
					...record,
					rows: record.rows.map((row) =>
						row.name === '--color-blue-950' ? { ...row, hex: '#162558' } : row,
					),
				},
				theme,
			),
		).toThrow('Palette conversion differs: --color-blue-950')
		expect(() =>
			resolveTokenPalette(
				{ ...record, rows: record.rows.map(({ name, raw, hex }) => ({ name, raw, hex })) },
				theme,
			),
		).toThrow('Palette rounding differs')
	})
	it('evaluates integer amounts over independent bases and rejects reversed weights and invalid origins', () => {
		const bases = new Map([
			['black', '#000000'],
			['primary', '#155dfc'],
		])
		expect(evaluateTokenOrigin('base(primary)', bases)).toBe('#155dfc')
		expect(evaluateTokenOrigin('step(primary)', bases)).toBe('#155dfc')
		expect(evaluateTokenOrigin('mix(black, primary, 15)', bases)).toBe('#124fd6')
		expect(evaluateTokenOrigin('mix(primary, black, 15)', bases)).not.toBe('#124fd6')
		expect(() => evaluateTokenOrigin('shade-color(primary, 16%)', bases)).toThrow(
			'Invalid token origin',
		)
		expect(() => evaluateTokenOrigin('mix(black, primary, 101)', bases)).toThrow(
			'Invalid token origin',
		)
		expect(() => evaluateTokenOrigin('base(missing)', bases)).toThrow('Missing token origin')
	})
	it('reads the declared bases and identifies orphan, conflicting, and changed kept rows', () => {
		const record = readTokenRecord(tokenFixture)
		const palette = readPaletteRecord(paletteFixture)
		const declarations = [
			{ selector: ':root, [data-bs-theme=light]', property: '--bs-blue', value: '#0d6efd' },
			{ selector: '.btn-primary', property: '--bs-btn-color', value: '#fff' },
			{ selector: '.table-primary', property: '--bs-table-bg', value: '#cfe2ff' },
			{ selector: '.table-primary', property: '--bs-table-color', value: '#000' },
		]
		expect(readTokenBases(declarations, record, palette, false).get('blue')).toBe('#0d6efd')
		expect(readTokenBases(declarations, record, palette, true).get('blue')).toBe('#155dfc')
		expect(readTokenBases(declarations, record, palette, true).get('table-primary')).toBe('#dbeafe')
		expect(readTokenCoverage(record, [], [])).toContain('Orphan palette row: #0d6efd')
		expect(readTokenFunctions(record)).toEqual([])
		expect(
			readTokenFunctions({ ...record, palette: record.palette.filter((row) => !row.context) }),
		).toContain('Missing context: #dee2e6@dark')
		expect(
			readTokenFunctions({ ...record, palette: [...record.palette, ...record.palette] }).length,
		).toBeGreaterThan(0)
		expect(
			readTokenCoverage(
				{ ...record, kept: [{ role: 'color', literal: '#fff', value: '#fafafa' }] },
				declarations,
				declarations,
			),
		).toContain('Changed kept value: #fff')
	})
})

it('reads only the unique curation table and rejects planted, removed, and malformed rows', () => {
	const header =
		'| Form | Class or selector | Longhands | Witness | Reading |\n| --- | --- | --- | --- | --- |\n'
	const prefix = '## Tailwind compatibility sheet\n' + header
	const row =
		'| reboot | `card-text` | `margin-bottom` | `<p class="card-text">Archive note</p>` | Keeps paragraph margin |\n'
	const expected = [
		{
			form: 'reboot',
			selector: 'card-text',
			longhands: ['margin-bottom'],
			witness: '<p class="card-text">Archive note</p>',
			reading: 'Keeps paragraph margin',
		},
	]
	const text = prefix + row
	expect(readCuration(text)).toEqual(expected)
	expect(
		readCuration(
			prefix +
				'| scoped | `:where(.table) td` | `border-top-color` | `<table class="table"><tbody><tr><td>Archive row</td></tr></tbody></table>` | Keeps cell border color |\n',
		),
	).toEqual([
		{
			form: 'scoped',
			selector: ':where(.table) td',
			longhands: ['border-top-color'],
			witness: '<table class="table"><tbody><tr><td>Archive row</td></tr></tbody></table>',
			reading: 'Keeps cell border color',
		},
	])
	expect(readCuration(text.replaceAll('\n', '\r\n'))).toEqual(expected)
	expect(readCuration(prefix)).toEqual([])
	expect(readCuration(prefix)).not.toEqual(expected)
	expect(
		readCuration(
			text +
				'| restore | `svg:where(.bi)` | `display` | `<svg class="bi"></svg>` | Keeps inline display |\n',
		),
	).not.toEqual(expected)
	expect(readCuration(text + '\n## Other\n' + header)).toEqual(expected)
	expect(() => readCuration('')).toThrow('Missing Tailwind compatibility sheet heading')
	expect(() => readCuration(text + '\n' + header)).toThrow('Expected one curation table')
	expect(() => readCuration(text + row)).toThrow('Duplicate curation row')
	expect(() => readCuration(prefix + row.replace('reboot', 'unknown'))).toThrow(
		'Malformed curation row',
	)
	expect(() => readCuration(prefix + row.replace('margin-bottom', ''))).toThrow(
		'Malformed curation row',
	)
	expect(() => readCuration(prefix + row.replace('|\n', '\n'))).toThrow('Malformed curation row')
	expect(() => readCuration(text.replace('| --- |', '| invalid |'))).toThrow(
		'Malformed curation separator',
	)
})

it('matches departure proof titles to consumers and rejects missing or unrelated titles', () => {
	const row = {
		scenario: 'proof',
		path: '$::title',
		bootstrap: 'Before',
		engine: 'After',
		reason: 'Title control',
		proof: 'Tip.test.ts: preserves the title, profile=%s',
	}
	expect(matchesDepartureProof(row, 'preserves the title, profile=tooltip')).toBe(true)
	expect(matchesDepartureProof(row, 'removes the title, profile=tooltip')).toBe(false)
	expect(matchesDepartureProof({ ...row, proof: 'Tip.test.ts: $name' }, 'anything')).toBe(false)
	expect(matchesDepartureProof({ ...row, proof: 'Tip.test.ts:' }, 'anything')).toBe(false)
	expect(
		matchesDepartureProof(
			{ ...row, proof: 'Tip.test.ts: preserves the title' },
			'preserves the title',
		),
	).toBe(true)
})

it('assigns every Engine departure to exactly one proof family', () => {
	const families = createDepartureFamilies()
	const rows = readDepartures(guide, 'Engine departures')
	expect(rows.length).toBeGreaterThan(0)
	for (const row of rows)
		expect(
			Object.values(families).filter((select) => select(row)),
			`${row.scenario} ${row.path}`,
		).toHaveLength(1)
	const planted = {
		scenario: 'unclaimed',
		path: '$::title',
		bootstrap: '<unset>',
		engine: 'Title',
		reason: 'Control',
		proof: 'unknown.test.ts: no family',
	}
	expect(Object.values(families).filter((select) => select(planted))).toHaveLength(0)
})
import {
	TAILWIND_SAMPLE,
	isTailwindRecord,
	collectTailwindNames,
	collectTailwindProperties,
	CLASS_SAMPLE,
	CLASS_EXPECTATIONS,
	ENGINE_SAMPLE,
	isEngineRecord,
	collectSelectorClasses,
	joinKeys,
	collectPaths,
	collectInventoryClasses,
	collectEngineLiterals,
	scanEngineEvidence,
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	scanBootstrapSources,
	INVENTORY_SAMPLE,
	collectInventoryRules,
	collectInventoryImportant,
	collectInventoryNames,
	collectInventoryRootNames,
	isInventoryRecord,
	matchesBootstrapRoot,
	stripCharset,
	readDepartures,
	collectPriorityCollisions,
	collectFallbackGroups,
	isSassPassRecord,
} from './setup.js'
import { readBootstrapEngine, readBootstrapInventory } from './setupServer.js'

describe('Tailwind record guards', () => {
	it('reads custom-property declarations without counting references', () => {
		expect(
			collectTailwindProperties(
				':root {\n --spacing: var(--absent);\n --tone: red;\n --spacing: 2px;\n}\n@property --registered {\n syntax: "<number>";\n}',
			),
		).toEqual(['--registered', '--spacing', '--tone'])
		expect(collectTailwindProperties('color: var(--reference);')).toEqual([])
	})
	it('accepts the handwritten record and refuses missing fields, wrong types, and functions', () => {
		expect(isTailwindRecord(TAILWIND_SAMPLE)).toBe(true)
		for (const key of Object.keys(TAILWIND_SAMPLE)) {
			const missing = Object.fromEntries(
				Object.entries(TAILWIND_SAMPLE).filter(([name]) => name !== key),
			)
			expect(isTailwindRecord(missing)).toBe(false)
			expect(isTailwindRecord({ ...TAILWIND_SAMPLE, [key]: 123 })).toBe(false)
			expect(isTailwindRecord({ ...TAILWIND_SAMPLE, [key]: () => [] })).toBe(false)
		}
		expect(
			isTailwindRecord({
				...TAILWIND_SAMPLE,
				variants: [{ ...TAILWIND_SAMPLE.variants[0], selectors: () => [] }],
			}),
		).toBe(false)
		expect(
			isTailwindRecord({
				...TAILWIND_SAMPLE,
				classes: [{ name: 'flex', order: '0', css: '', suffixes: 2 }],
			}),
		).toBe(false)
		expect(
			isTailwindRecord({ ...TAILWIND_SAMPLE, classes: [{ name: 'flex', order: 0, css: '' }] }),
		).toBe(false)
		expect(
			isTailwindRecord({
				...TAILWIND_SAMPLE,
				theme: {
					entries: [{ name: '--spacing', value: '1px', options: ['UNKNOWN'] }],
					keyframes: '',
				},
			}),
		).toBe(false)
		expect(isTailwindRecord(null)).toBe(false)
	})
	it('selects exact selector identities and accepted Bootstrap names without duplicates', () => {
		expect(collectTailwindNames(TAILWIND_SAMPLE)).toEqual(['collapse', 'flex'])
		expect(collectTailwindNames({ ...TAILWIND_SAMPLE, classes: [], bootstrap: [] })).toEqual([])
		expect(
			collectTailwindNames({
				...TAILWIND_SAMPLE,
				classes: [{ name: 'w-1/2', order: '0', css: '.w-1\\/2 {\n width: 50%;\n}\n' }],
				bootstrap: [],
			}),
		).toEqual(['w-1/2'])
		expect(
			collectTailwindNames({
				...TAILWIND_SAMPLE,
				classes: [{ name: 'flex', order: '0', css: '.flex.other {\n display: flex;\n}\n' }],
				bootstrap: [],
			}),
		).toEqual([])
	})
})

describe('class projections', () => {
	it('excludes event and selector className literals that do not reach a class write', () => {
		expect(
			scanEngineEvidence(
				{ ...ENGINE_SAMPLE, writes: [] },
				{
					'node_modules/bootstrap/js/src/sample.js':
						"const Default = { className: 'event-name' }\nconst selector = { className: '.selector' }\nEventHandler.trigger(element, Default.className)\nelement.querySelector(selector.className)",
				},
			),
		).toEqual([])
	})
	it.each(['root', 'root-variant', 'tint', 'state'])(
		'refuses mixed API regions before classifying %s',
		(name) => {
			const record = {
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule' as const,
						line: 25,
						selector: `.${name}`,
						declarations: [{ property: '--tone', value: 'red', important: false }],
					},
				],
			}
			expect(() => collectInventoryClasses(record, ENGINE_SAMPLE)).toThrow(
				new Error(`Mixed class regions: ${name}`),
			)
		},
	)
	it('admits container across distinct non-API regions', () => {
		const member = collectInventoryClasses(readBootstrapInventory(), readBootstrapEngine()).find(
			({ name }) => name === 'container',
		)
		expect(member?.category).toBe('components')
		expect([...new Set(member?.sites.map(({ region }) => region))].sort()).toEqual([
			'scss/_containers.scss',
			'scss/_navbar.scss',
		])
	})
	it.each([
		{ names: ['x', 'x'], message: 'Registry path collision: duplicate name' },
		{ names: ['x', 'x-base'], message: 'Registry leaf/group conflict: x' },
		{
			names: ['x', 'x-base-tone'],
			message: 'Registry path collision or leaf/group conflict: x-base-tone',
		},
		{ names: ['x-base', 'x-base-base'], message: 'Registry leaf/group conflict: x-base' },
		{ names: [''], message: 'Empty registry segment: ' },
		{ names: ['-x'], message: 'Empty registry segment: -x' },
		{ names: ['x-'], message: 'Empty registry segment: x-' },
		{ names: ['x--y'], message: 'Empty registry segment: x--y' },
	])('pins the exact path refusal %#', ({ names, message }) => {
		expect(() => collectPaths(names)).toThrow(new Error(message))
	})
	it('files a namespaced root segment as a component on its own path', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 7,
						selector: '.ns-root-auto',
						declarations: [{ property: '--tone', value: 'red', important: false }],
					},
				],
			},
			{
				...ENGINE_SAMPLE,
				writes: [...ENGINE_SAMPLE.writes, { name: 'ns-root-auto', operation: 'add', sites: [] }],
			},
		)
		expect(classes.find(({ name }) => name === 'ns-root-auto')?.category).toBe('components')
		expect(collectPaths(['ns-root-auto'])).toEqual([[['ns', 'root', 'auto'], 'ns-root-auto']])
	})
	it('keeps a non-engine namespaced root segment in the utilities API a utility', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 25,
						selector: '.ns-root-auto',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			ENGINE_SAMPLE,
		)
		expect(classes.find(({ name }) => name === 'ns-root-auto')?.category).toBe('utilities')
	})
	it('keeps an engine-written inflection without a root segment composable', () => {
		const classes = collectInventoryClasses(
			{
				...CLASS_SAMPLE,
				nodes: [
					...CLASS_SAMPLE.nodes,
					{
						kind: 'rule',
						line: 7,
						selector: '.rooting',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			{
				...ENGINE_SAMPLE,
				writes: [...ENGINE_SAMPLE.writes, { name: 'rooting', operation: 'add', sites: [] }],
			},
		)
		expect(classes.find(({ name }) => name === 'rooting')?.category).toBe('composables')
	})
	it('keeps a custom-property-only root with its parts under a terminal base', () => {
		const record = {
			...CLASS_SAMPLE,
			nodes: [
				{
					kind: 'rule' as const,
					line: 2,
					selector: '.root',
					declarations: [{ property: '--tone', value: 'red', important: false }],
				},
				{
					kind: 'rule' as const,
					line: 3,
					selector: '.root-part',
					declarations: [{ property: 'color', value: 'red', important: false }],
				},
			],
		}
		const classes = collectInventoryClasses(record, ENGINE_SAMPLE)
		expect(classes.map(({ name, category }) => [name, category])).toEqual([
			['root', 'components'],
			['root-part', 'components'],
		])
		expect(
			collectPaths(
				classes.filter(({ category }) => category === 'components').map(({ name }) => name),
			),
		).toEqual([
			[['root', 'base'], 'root'],
			[['root', 'part'], 'root-part'],
		])
	})
	it('binds direct and aliased engine literals and refuses unrelated writes', () => {
		expect(
			collectEngineLiterals(
				'orderClassName',
				"const CLASS_NAME_NEXT = 'next'\nconst CLASS_NAME_PREV = 'prev'\nconst orderClassName = forward ? CLASS_NAME_NEXT : CLASS_NAME_PREV",
			),
		).toEqual(['next', 'prev'])
		expect(
			collectEngineLiterals("'literal', CLASS_NAME_SHOW", "const CLASS_NAME_SHOW = 'show'"),
		).toEqual(['literal', 'show'])
		expect(collectEngineLiterals('extraClass', '')).toEqual([])
		const record = { ...ENGINE_SAMPLE, writes: ENGINE_SAMPLE.writes.slice(0, 1) }
		expect(
			scanEngineEvidence(record, {
				'node_modules/bootstrap/js/src/sample.js': "element.classList.add('root')",
			}),
		).toEqual([])
		expect(
			scanEngineEvidence(record, {
				'node_modules/bootstrap/js/src/sample.js': "element.classList.add('other')",
			}),
		).toEqual([
			'Citation does not bind the name: root at node_modules/bootstrap/js/src/sample.js:1',
			'Citation text differs: root at node_modules/bootstrap/js/src/sample.js:1',
		])
		expect(
			scanEngineEvidence(
				{ ...ENGINE_SAMPLE, writes: [] },
				{
					'node_modules/bootstrap/js/src/sample.js':
						"const CLASS_NAME_LOST = 'lost'\nelement.classList.remove(CLASS_NAME_LOST)",
				},
			),
		).toEqual(['Written literal missing: lost in node_modules/bootstrap/js/src/sample.js'])
		expect(scanEngineEvidence(record, {})).toEqual([
			'Citation carries no add write: root at node_modules/bootstrap/js/src/sample.js:1',
			'Citation text differs: root at node_modules/bootstrap/js/src/sample.js:1',
		])
	})
	it('reads every selector token, excludes quoted and attribute text, and decodes escapes', () => {
		expect(
			collectSelectorClasses(
				'.panel.active:is(.child, .other):not([title=".false"]) > .-offset, .panel',
			),
		).toEqual(['-offset', 'active', 'child', 'other', 'panel'])
		expect(
			collectSelectorClasses(
				String.raw`.\31 0, .a\:b, .\000061 lpha, .x\00002e y, .café, .\0 , .\110000 `,
			),
		).toEqual(['10', 'a:b', 'alpha', 'café', 'x.y', '�'])
		expect(
			collectSelectorClasses(
				String.raw`[title='escaped\' .false'][data-value=\.ignored] .real /* .comment */ :lang('.string')`,
			),
		).toEqual(['real'])
		expect(collectSelectorClasses(String.raw`type\.not-a-class #id\.not-a-class .actual`)).toEqual([
			'actual',
		])
		expect(collectSelectorClasses('')).toEqual([])
		for (const selector of [
			'.valid { color: red }',
			'.valid[',
			'.valid]',
			'.valid:not(',
			'.valid)',
			'.valid\\',
			'.1bad',
			'.valid/*',
			'.valid[title="x]',
			'.valid[[]]',
		])
			expect(() => collectSelectorClasses(selector)).toThrow('Unreadable selector')
	})

	it('derives canonical paths and refuses duplicate, empty, and base-conflicting names', () => {
		expect(collectPaths(['btn-primary', 'lh-base', 'btn', 'w-25', 'base'])).toEqual([
			[['base', 'base'], 'base'],
			[['btn', 'base'], 'btn'],
			[['btn', 'primary'], 'btn-primary'],
			[['lh', 'base', 'base'], 'lh-base'],
			[['w', '25'], 'w-25'],
		])
		expect(joinKeys(['lh', 'base', 'base'])).toBe('lh-base')
		expect(joinKeys(['base', 'tone'])).toBe('base-tone')
		expect(joinKeys(['btn', 'base'])).toBe('btn')
		expect(joinKeys([])).toBe('')
		expect(collectPaths([])).toEqual([])
	})

	it('classifies handwritten rules in precedence order and uses each nested rule line', () => {
		const classes = collectInventoryClasses(CLASS_SAMPLE, ENGINE_SAMPLE)
		expect(classes.map(({ name, category }) => [name, category])).toEqual(CLASS_EXPECTATIONS)
		expect(classes.find(({ name }) => name === 'utility')?.sites).toEqual([
			{
				selector: '.utility',
				context: ['@media print', '@supports (display: grid)'],
				line: 24,
				region: 'scss/utilities/_api.scss',
			},
		])
		expect(classes.map(({ name }) => name)).not.toContain('frame-control')
		const direct = {
			...CLASS_SAMPLE,
			nodes: CLASS_SAMPLE.nodes.map((node) =>
				node.kind === 'rule' && node.selector === '.tint'
					? { ...node, declarations: [{ property: 'color', value: 'red', important: false }] }
					: node,
			),
		}
		expect(
			collectInventoryClasses(direct, ENGINE_SAMPLE).find(({ name }) => name === 'tint')?.category,
		).toBe('components')
		const planted = {
			...ENGINE_SAMPLE,
			writes: [...ENGINE_SAMPLE.writes, { name: 'isolated', operation: 'add' as const, sites: [] }],
		}
		expect(
			collectInventoryClasses(CLASS_SAMPLE, planted).find(({ name }) => name === 'isolated')
				?.category,
		).toBe('composables')
		expect(
			collectInventoryClasses(CLASS_SAMPLE, planted).find(({ name }) => name === 'root')?.category,
		).toBe('components')
		expect(() =>
			collectInventoryClasses(
				{
					...CLASS_SAMPLE,
					nodes: [
						...CLASS_SAMPLE.nodes,
						{
							kind: 'rule',
							line: 25,
							selector: '.isolated',
							declarations: [{ property: 'color', value: 'red', important: false }],
						},
					],
				},
				ENGINE_SAMPLE,
			),
		).toThrow('Mixed class regions: isolated')
		expect(() => collectInventoryClasses({ ...CLASS_SAMPLE, regions: [] }, ENGINE_SAMPLE)).toThrow(
			'No unique class region',
		)
		expect(collectInventoryClasses({ ...CLASS_SAMPLE, nodes: [] }, ENGINE_SAMPLE)).toEqual([])
	})

	it('guards engine records without throwing on malformed or hostile input', () => {
		expect(isEngineRecord(ENGINE_SAMPLE)).toBe(true)
		expect(isEngineRecord(readBootstrapEngine())).toBe(true)
		for (const value of [
			null,
			{},
			{ ...ENGINE_SAMPLE, files: { bad: '0'.repeat(64) } },
			{ ...ENGINE_SAMPLE, writes: Array(1) },
			{ ...ENGINE_SAMPLE, writes: [{ name: 'x', operation: 'contains', sites: [] }] },
			{ ...ENGINE_SAMPLE, writes: [...ENGINE_SAMPLE.writes, ...ENGINE_SAMPLE.writes] },
			{
				...ENGINE_SAMPLE,
				get files() {
					throw new Error('hostile')
				},
			},
		])
			expect(isEngineRecord(value)).toBe(false)
	})

	it('reads the committed class census under the category law', () => {
		const classes = collectInventoryClasses(readBootstrapInventory(), readBootstrapEngine())
		expect(classes).toHaveLength(2025)
		expect(new Set(classes.map(({ name }) => name)).size).toBe(2025)
	})
})

describe('inventory projections', () => {
	it('projects priority collisions and same-priority fallback groups from handwritten rules', () => {
		const rules = collectInventoryRules(INVENTORY_SAMPLE)
		expect(collectPriorityCollisions(rules)).toEqual([])
		const collision = rules.map(({ rule }) => ({
			rule: {
				...rule,
				declarations: [
					...rule.declarations,
					{ property: '--bs-alpha', value: 'green', important: false },
				],
			},
		}))
		expect(collectPriorityCollisions(collision)).toEqual([
			{ property: '--bs-alpha', value: 'red', important: true },
			{ property: '--bs-alpha', value: 'blue', important: true },
		])
		expect(collectFallbackGroups(rules)).toEqual([
			{
				selector: ':root, [data-bs-theme="light"]',
				property: '--bs-alpha',
				important: true,
				values: ['red', 'blue'],
			},
		])
		expect(collectPriorityCollisions([])).toEqual([])
		expect(collectFallbackGroups([])).toEqual([])
	})
	it('validates the indexed Sass pass record and refuses malformed pairs or digest', () => {
		const record = { digest: 'a'.repeat(64), pairs: [{ index: 0, before: 'a;', after: 'b;' }] }
		expect(isSassPassRecord(record)).toBe(true)
		expect(isSassPassRecord({ ...record, pairs: [] })).toBe(true)
		for (const value of [
			null,
			{},
			{ ...record, digest: 'bad' },
			{ ...record, pairs: [{}] },
			{ ...record, pairs: [{ index: -1, before: '', after: '' }] },
			{ ...record, pairs: [{ index: 0, before: 1, after: '' }] },
			{ ...record, pairs: Array(1) },
			{
				...record,
				get pairs() {
					throw new Error('hostile')
				},
			},
		])
			expect(isSassPassRecord(value)).toBe(false)
	})
	it('validates every inventory variant and refuses malformed metadata, nodes, cycles, and hostile access', () => {
		expect(isInventoryRecord(INVENTORY_SAMPLE)).toBe(true)
		expect(isInventoryRecord(readBootstrapInventory())).toBe(true)
		for (const value of [
			undefined,
			null,
			[],
			{},
			{ ...INVENTORY_SAMPLE, lines: NaN },
			{ ...INVENTORY_SAMPLE, bytes: Infinity },
			{ ...INVENTORY_SAMPLE, census: { rules: -1, important: 0 } },
			{
				...INVENTORY_SAMPLE,
				regions: [{ partial: 'bad', firstLine: 2, lastLine: 1, important: 0 }],
			},
			{ ...INVENTORY_SAMPLE, nodes: [{ kind: 'unknown', line: 1 }] },
			{
				...INVENTORY_SAMPLE,
				nodes: [
					{
						kind: 'rule',
						line: 1,
						selector: '.x',
						declarations: [{ property: 'color', value: 'red', important: 'yes' }],
					},
				],
			},
			{
				...INVENTORY_SAMPLE,
				nodes: [
					{
						kind: 'keyframes',
						line: 1,
						name: 'bad',
						frames: [{ kind: 'comment', line: 2, text: '' }],
					},
				],
			},
			{ ...INVENTORY_SAMPLE, nodes: Array(1) },
		])
			expect(isInventoryRecord(value)).toBe(false)
		const cyclic: unknown[] = []
		cyclic.push({ kind: 'group', line: 1, name: 'media', params: 'print', nodes: cyclic })
		expect(isInventoryRecord({ ...INVENTORY_SAMPLE, nodes: cyclic })).toBe(false)
		expect(
			isInventoryRecord({
				get source() {
					throw new Error('hostile')
				},
			}),
		).toBe(false)
	})

	it('retains declaration occurrences, nested contexts, and frame sites in source order', () => {
		expect(
			collectInventoryRules(INVENTORY_SAMPLE).map(({ rule, context }) => [rule.selector, context]),
		).toEqual([
			[':root, [data-bs-theme="light"]', []],
			["[data-bs-theme='dark']", []],
			['[data-bs-theme=dark] .child', []],
			[':root', ['@media (min-width: 10px)']],
			['from', ['@media (min-width: 10px)', '@keyframes pulse']],
		])
		expect(collectInventoryImportant(INVENTORY_SAMPLE)).toEqual([
			{
				selector: ':root, [data-bs-theme="light"]',
				context: [],
				line: 3,
				property: '--bs-alpha',
				value: 'red',
			},
			{
				selector: ':root, [data-bs-theme="light"]',
				context: [],
				line: 3,
				property: '--bs-alpha',
				value: 'blue',
			},
			{
				selector: 'from',
				context: ['@media (min-width: 10px)', '@keyframes pulse'],
				line: 20,
				property: 'opacity',
				value: '0',
			},
		])
		expect(collectInventoryRules({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
		expect(collectInventoryImportant({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
	})

	it('sorts declared names, preserves every site, and excludes conditional and descendant roots', () => {
		expect(collectInventoryNames(INVENTORY_SAMPLE)).toEqual([
			{
				name: '--bs-alpha',
				sites: [
					{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 },
					{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 },
				],
			},
			{
				name: '--bs-child',
				sites: [{ selector: '[data-bs-theme=dark] .child', context: [], line: 12 }],
			},
			{
				name: '--bs-conditional',
				sites: [{ selector: ':root', context: ['@media (min-width: 10px)'], line: 16 }],
			},
			{ name: '--bs-dark', sites: [{ selector: "[data-bs-theme='dark']", context: [], line: 9 }] },
			{
				name: '--bs-zeta',
				sites: [{ selector: ':root, [data-bs-theme="light"]', context: [], line: 3 }],
			},
		])
		expect(collectInventoryRootNames(INVENTORY_SAMPLE)).toEqual([
			'--bs-alpha',
			'--bs-dark',
			'--bs-zeta',
		])
		expect(collectInventoryNames({ ...INVENTORY_SAMPLE, nodes: [] })).toEqual([])
		expect(() => collectInventoryRootNames({ ...INVENTORY_SAMPLE, nodes: [] })).toThrow(
			'no top-level',
		)
		expect(
			collectInventoryRootNames({
				...INVENTORY_SAMPLE,
				nodes: [{ kind: 'rule', line: 1, selector: ':root', declarations: [] }],
			}),
		).toEqual([])
		for (const selector of [
			':root',
			':root, [data-bs-theme=light]',
			"[data-bs-theme='dark']",
			'[data-bs-theme="dark"]',
		])
			expect(matchesBootstrapRoot(selector)).toBe(true)
		for (const selector of [
			'',
			':root, .child',
			'[data-bs-theme=dark] .child',
			':root:hover',
			'[data-bs-theme]',
		])
			expect(matchesBootstrapRoot(selector)).toBe(false)
	})

	it('pins the bundled census, all declared names, and roots beyond the legacy light block', () => {
		const record = readBootstrapInventory()
		const roots = collectInventoryRootNames(record)
		expect(record.census.rules).toBe(2550)
		expect(record.census.important).toBe(1716)
		expect(collectInventoryImportant(record)).toHaveLength(1716)
		expect(collectInventoryNames(record)).toHaveLength(449)
		expect(
			collectInventoryRules(record).filter(
				({ context }) => !context.some((header) => header.startsWith('@keyframes ')),
			),
		).toHaveLength(record.census.rules)
		expect(roots).toHaveLength(127)
		expect(roots).toEqual(
			expect.arrayContaining([
				'--bs-breakpoint-lg',
				'--bs-breakpoint-md',
				'--bs-breakpoint-sm',
				'--bs-breakpoint-xl',
				'--bs-breakpoint-xs',
				'--bs-breakpoint-xxl',
				'--bs-btn-close-filter',
				'--bs-carousel-caption-color',
				'--bs-carousel-control-icon-filter',
				'--bs-carousel-indicator-active-bg',
			]),
		)
	})
})

describe('pure CSS text helpers', () => {
	it('selects the sheet and engine tables independently and refuses an unknown section', () => {
		const markdown =
			'## Departures\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n| .alert | color | all | Sheet proof |\n## Browser entry\n### Engine departures\n| Scenario | Path | Bootstrap | Engine | Reason | Proof |\n| --- | --- | --- | --- | --- | --- |\n| 1:click | $::class | <absent> | ["active"] | Button event | button proof |\n### Next\n| ignored |'
		expect(readDepartures(markdown, 'Departures')).toEqual([
			{ selector: '.alert', property: 'color', condition: 'all', reason: 'Sheet proof' },
		])
		expect(readDepartures(markdown, 'Engine departures')).toEqual([
			{
				scenario: '1:click',
				path: '$::class',
				bootstrap: '<absent>',
				engine: '["active"]',
				reason: 'Button event',
				proof: 'button proof',
			},
		])
		expect(() => readDepartures(markdown, 'Unknown')).toThrow('Missing Unknown heading')
		expect(() => readDepartures(markdown.replace('button proof', ''), 'Engine departures')).toThrow(
			'Incomplete row',
		)
	})
	it('reads populated and empty departure tables and refuses missing or incomplete records', () => {
		const empty =
			'## Departures\n\n| Selector | Property | Condition | Reason |\n| --- | --- | --- | --- |\n'
		expect(readDepartures(empty, 'Departures')).toEqual([])
		expect(
			readDepartures(
				empty +
					'| `.alpha` | `color` | `all` | `alpha proof` |\n| `.beta` | `display` | `@media print` | beta proof |\n## Next\n| ignored |',
				'Departures',
			),
		).toEqual([
			{ selector: '.alpha', property: 'color', condition: 'all', reason: 'alpha proof' },
			{ selector: '.beta', property: 'display', condition: '@media print', reason: 'beta proof' },
		])
		expect(readDepartures(empty.replaceAll('\n', '\r\n'), 'Departures')).toEqual([])
		expect(() => readDepartures('', 'Departures')).toThrow('Missing Departures heading')
		expect(() =>
			readDepartures(
				'## Departures\n## Next\n' + empty.split('\n').slice(1).join('\n'),
				'Departures',
			),
		).toThrow('Missing Departures table columns')
		expect(() =>
			readDepartures(empty.replace('| --- | --- | --- | --- |', ''), 'Departures'),
		).toThrow('Missing Departures table separator')
		expect(() => readDepartures(empty + '| .alpha | color | all | |', 'Departures')).toThrow(
			'Incomplete row in the Bootstrap departure table',
		)
		expect(() => readDepartures(empty + '| .alpha | color | all | because', 'Departures')).toThrow(
			'Unterminated row in the Bootstrap departure table',
		)
		expect(() =>
			readDepartures(empty + empty.split('\n').slice(2).join('\n'), 'Departures'),
		).toThrow('Second Departures table')
	})
	it('pins the frozen layer tuple and its order statement', () => {
		expect(Object.isFrozen(LAYER_ORDER)).toBe(true)
		expect(LAYER_ORDER).toEqual([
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
		])
		expect(LAYER_STATEMENT).toBe(
			'@layer reset, base, bootstrap, theme, elements, components, surfaces, composables, modifiers, utilities;',
		)
	})

	it('strips one leading charset line and leaves every other text alone', () => {
		expect(stripCharset(`@charset "UTF-8";\n${LAYER_STATEMENT}`)).toBe(LAYER_STATEMENT)
		expect(stripCharset(`@charset "UTF-8";\r\n${LAYER_STATEMENT}`)).toBe(LAYER_STATEMENT)
		expect(stripCharset(LAYER_STATEMENT)).toBe(LAYER_STATEMENT)
		expect(stripCharset(`/*! banner */\n@charset "UTF-8";\n`)).toBe(
			`/*! banner */\n@charset "UTF-8";\n`,
		)
		expect(stripCharset('@charset "UTF-8";\n@charset "UTF-8";\n')).toBe('@charset "UTF-8";\n')
	})

	it('exempts only mixins and the conditional shared token order from the source guard', () => {
		expect(scanBootstrapSources({ 'quoted.scss': '.x { content: "Hello!"; }' })).toEqual([])
		expect(scanBootstrapSources({ 'content.scss': '.x { content: "Layer (1)"; }' })).toEqual([])
		expect(
			scanBootstrapSources({ 'comment.scss': '// the bootstrap layer (see _mixins)' }),
		).toEqual([])
		expect(scanBootstrapSources({ 'unlayer.scss': '@include unlayer((display none,));' })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ 'flag.scss': '.x { color: red ! /* note */ important; }' }),
		).toEqual(['flag.scss'])
		expect(scanBootstrapSources({ 'space.scss': '.x { color: red ! important; }' })).toEqual([
			'space.scss',
		])
		expect(scanBootstrapSources({ 'newline.scss': '.x { color: red !\n important; }' })).toEqual([
			'newline.scss',
		])
		expect(scanBootstrapSources({ 'import.scss': "@import url('x.css') layer(foreign);" })).toEqual(
			['import.scss'],
		)
		expect(scanBootstrapSources({})).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `@if $layered { ${LAYER_STATEMENT} }` })).toEqual(
			[],
		)
		expect(
			scanBootstrapSources({ '_mixins.scss': '@layer bootstrap { color: red !important; }' }),
		).toEqual([])
		expect(scanBootstrapSources({ '_tokens.scss': `${LAYER_STATEMENT}` })).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} } @layer foreign {}`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({
				'_tokens.scss': `@if $layered { ${LAYER_STATEMENT} color: red !important; }`,
			}),
		).toEqual(['_tokens.scss'])
		expect(
			scanBootstrapSources({ 'components/_button.scss': `@if $layered { ${LAYER_STATEMENT} }` }),
		).toEqual(['components/_button.scss'])
	})

	it('collects complete leaf paths without deduplicating values and refuses invalid nodes', () => {
		expect(
			collectLeaves({
				primary: { base: '--bs-primary', bg: { subtle: '--bs-primary-bg-subtle' } },
				repeated: '--bs-primary',
				gray: { 100: '--bs-gray-100' },
				border: { radius: { '2xl': '--bs-border-radius-2xl' } },
			}),
		).toEqual([
			[['primary', 'base'], '--bs-primary'],
			[['primary', 'bg', 'subtle'], '--bs-primary-bg-subtle'],
			[['repeated'], '--bs-primary'],
			[['gray', '100'], '--bs-gray-100'],
			[['border', 'radius', '2xl'], '--bs-border-radius-2xl'],
		])
		expect(collectLeaves({})).toEqual([])
		expect(collectLeaves('--bs-primary')).toEqual([[[], '--bs-primary']])
		expect(() => collectLeaves({ primary: 1 })).toThrow('not a token or group')
		expect(() => collectLeaves(['--bs-primary'])).toThrow('not a token or group')
	})
})

import preflightRecord from './fixtures/tailwindcss/preflight.json'
import { PREFLIGHT_SAMPLE, isPreflightRecord, readPreflight } from './setup.js'
import { readTailwindInventory } from './setupServer.js'

describe('preflight record binding', () => {
	it('accepts a handwritten record and refuses malformed populations and rows', () => {
		expect(isPreflightRecord(PREFLIGHT_SAMPLE)).toBe(true)
		for (const key of Object.keys(PREFLIGHT_SAMPLE)) {
			expect(
				isPreflightRecord(
					Object.fromEntries(Object.entries(PREFLIGHT_SAMPLE).filter(([name]) => name !== key)),
				),
			).toBe(false)
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, [key]: key === 'chromium' ? '141' : 1 }),
			).toBe(false)
		}
		for (const chromium of [undefined, '141', 0, -1, 1.5, NaN, Infinity])
			expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, chromium })).toBe(false)
		expect(isPreflightRecord(null)).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, elements: ['div', 'div'] })).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, elements: ['span', 'div'] })).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, elements: ['.div'] })).toBe(false)
		expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, pseudos: [':hover'] })).toBe(false)
		expect(
			isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [...PREFLIGHT_SAMPLE.rows].reverse() }),
		).toBe(false)
		for (const row of PREFLIGHT_SAMPLE.rows) {
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, preflight: row.alone }] }),
			).toBe(false)
			expect(isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, element: 'span' }] })).toBe(
				false,
			)
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, pseudo: '::after' }] }),
			).toBe(false)
			expect(
				isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, longhand: '--custom' }] }),
			).toBe(false)
			for (const key of ['element', 'longhand', 'alone', 'preflight'])
				expect(
					isPreflightRecord({ ...PREFLIGHT_SAMPLE, rows: [{ ...row, [key]: undefined }] }),
				).toBe(false)
		}
		expect(
			isPreflightRecord({
				...PREFLIGHT_SAMPLE,
				tailwindcss: { ...PREFLIGHT_SAMPLE.tailwindcss, integrity: 'invalid' },
			}),
		).toBe(false)
		expect(
			isPreflightRecord({ ...PREFLIGHT_SAMPLE, bootstrap: { version: 'invalid', digest: 'bad' } }),
		).toBe(false)
		expect(
			isPreflightRecord({
				get tailwindcss() {
					throw new Error('getter control')
				},
			}),
		).toBe(false)
	})
	it('binds every package field and rejects each changed field independently', () => {
		expect(readPreflight(PREFLIGHT_SAMPLE, PREFLIGHT_SAMPLE)).toBe(PREFLIGHT_SAMPLE)
		expect(() => readPreflight({}, PREFLIGHT_SAMPLE)).toThrow('malformed')
		for (const field of ['version', 'integrity', 'digest'])
			expect(() =>
				readPreflight(PREFLIGHT_SAMPLE, {
					...PREFLIGHT_SAMPLE,
					tailwindcss: { ...PREFLIGHT_SAMPLE.tailwindcss, [field]: 'changed' },
				}),
			).toThrow('binding')
		for (const field of ['version', 'digest'])
			expect(() =>
				readPreflight(PREFLIGHT_SAMPLE, {
					...PREFLIGHT_SAMPLE,
					bootstrap: { ...PREFLIGHT_SAMPLE.bootstrap, [field]: 'changed' },
				}),
			).toThrow('binding')
	})
	it('binds the committed record to both independently validated installed inventories', () => {
		const record = readPreflight(preflightRecord, {
			tailwindcss: readTailwindInventory(),
			bootstrap: readBootstrapInventory(),
		})
		expect(record.tailwindcss.version).toBe('4.3.3')
		expect(record.bootstrap.version).toBe('5.3.8')
		expect(record.rows.length).toBeGreaterThan(0)
	})
})

import { createHash } from 'node:crypto'
import { createHostileValues } from '@orkestrel/test'
import {
	COMPARISON_SAMPLE,
	collectSimilarSites,
	digestSimilar,
	isComparisonRecord,
	isSimilarRecord,
} from './setup.js'

describe('Tailwind comparison shapes', () => {
	it('accepts the handwritten comparison and refuses malformed bindings and rows', () => {
		expect(isComparisonRecord(COMPARISON_SAMPLE)).toBe(true)
		expect(
			isComparisonRecord({ ...COMPARISON_SAMPLE, bootstrap: { version: 'sample', digest: 'bad' } }),
		).toBe(false)
		expect(isComparisonRecord({ ...COMPARISON_SAMPLE, shared: ['mt-3', 'collapse'] })).toBe(false)
		expect(isComparisonRecord({ ...COMPARISON_SAMPLE, shared: ['collapse', 'collapse'] })).toBe(
			false,
		)
		expect(
			isComparisonRecord({
				...COMPARISON_SAMPLE,
				correspondences: [{ bootstrap: 'd-flex', candidates: [] }],
			}),
		).toBe(false)
		expect(
			isComparisonRecord({
				...COMPARISON_SAMPLE,
				correspondences: [{ bootstrap: 'd-flex', candidates: ['[display:flex]'] }],
			}),
		).toBe(false)
		for (const value of createHostileValues()) expect(isComparisonRecord(value)).toBe(false)
	})
	it('accepts similar shapes and refuses missing reasons and invalid digests', () => {
		const row = {
			bootstrap: 'd-flex',
			tailwindcss: 'block',
			reason: 'Control pair',
			digest: '0'.repeat(64),
		}
		expect(isSimilarRecord({ rows: [] })).toBe(true)
		expect(isSimilarRecord({ rows: [row] })).toBe(true)
		expect(isSimilarRecord({ rows: [{ ...row, reason: ' ' }] })).toBe(false)
		expect(isSimilarRecord({ rows: [{ ...row, digest: 'stale' }] })).toBe(false)
		expect(isSimilarRecord({ rows: [{ ...row, tailwindcss: 3 }] })).toBe(false)
		for (const value of createHostileValues()) expect(isSimilarRecord(value)).toBe(false)
	})
	it('hashes both site projections against the independent Node digest', async () => {
		const sites = ['.d-flex { display: flex !important; }', '.d-grid { display: grid; }']
		const text = '.block {\n  display: block;\n}\n'
		const expected = createHash('sha256')
			.update(
				'.d-flex { display: flex !important; }\n.d-grid { display: grid; }\n.block {\n  display: block;\n}\n',
			)
			.digest('hex')
		expect(await digestSimilar(sites, text)).toBe(expected)
		expect(await digestSimilar([...sites].reverse(), text)).not.toBe(expected)
		expect(await digestSimilar(sites, `${text} `)).not.toBe(expected)
		expect(await digestSimilar([], '')).toBe(createHash('sha256').update('\n').digest('hex'))
	})
	it('projects token declarations separately and binds one level of referenced values', async () => {
		const inventory = {
			...INVENTORY_SAMPLE,
			nodes: [
				{
					kind: 'rule',
					line: 1,
					selector: ':root, [data-bs-theme=light]',
					declarations: [
						{ property: '--bs-radius', value: 'var(--bs-other)', important: false },
						{ property: '--bs-other', value: '2rem', important: false },
					],
				},
				{
					kind: 'rule',
					line: 2,
					selector: '.rounded',
					declarations: [{ property: 'border-radius', value: 'var(--bs-radius)', important: true }],
				},
			],
		} as const
		expect(collectSimilarSites(inventory, '--bs-radius')).toEqual(['--bs-radius: var(--bs-other)'])
		expect(collectSimilarSites(inventory, 'missing')).toEqual([])
		const sites = collectSimilarSites(inventory, 'rounded')
		expect(sites).toEqual(['.rounded { border-radius: var(--bs-radius) !important; }'])
		const record = {
			...TAILWIND_SAMPLE,
			theme: {
				...TAILWIND_SAMPLE.theme,
				entries: [
					{ name: '--radius', value: 'var(--other)', options: [] },
					{ name: '--other', value: '3rem', options: [] },
				],
			},
		}
		const text = '.round { border-radius: var(--radius); }'
		const expected = createHash('sha256')
			.update(
				'.rounded { border-radius: var(--bs-radius) !important; }\n.round { border-radius: var(--radius); }\n--bs-radius: var(--bs-other)\n--radius: var(--other)',
			)
			.digest('hex')
		expect(await digestSimilar(sites, text, inventory, record)).toBe(expected)
		expect(
			await digestSimilar(sites, text, inventory, {
				...record,
				theme: {
					...record.theme,
					entries: record.theme.entries.map((entry) =>
						entry.name === '--other' ? { ...entry, value: '99rem' } : entry,
					),
				},
			}),
		).toBe(expected)
	})
})
import { isRecipeRecord } from './setup.js'

describe('compatibility recipe guards and exclusions', () => {
	it('guards every recipe field and nested package identity', () => {
		const record = {
			tailwindcss: { version: '4.3.3', integrity: 'sha512-example', digest: 'a'.repeat(64) },
			sheet: 'b'.repeat(64),
			candidates: ['flex'],
			recipe: '.flex { display: flex }',
			unexcluded: '',
		}
		expect(isRecipeRecord(record)).toBe(true)
		for (const key of Object.keys(record)) {
			expect(
				isRecipeRecord(Object.fromEntries(Object.entries(record).filter(([name]) => name !== key))),
			).toBe(false)
			expect(isRecipeRecord({ ...record, [key]: 123 })).toBe(false)
		}
		for (const key of Object.keys(record.tailwindcss))
			expect(
				isRecipeRecord({ ...record, tailwindcss: { ...record.tailwindcss, [key]: 123 } }),
			).toBe(false)
		expect(isRecipeRecord({ ...record, candidates: [123] })).toBe(false)
		expect(isRecipeRecord({ ...record, sheet: 'bad' })).toBe(false)
		expect(
			isRecipeRecord({ ...record, tailwindcss: { ...record.tailwindcss, digest: 'bad' } }),
		).toBe(false)
	})
})
import { isIncompatibleRecord, RELATION_WIDTHS } from './setup.js'
import comparisonBinding from './fixtures/tailwindcss/comparison.json'
import incompatibleRecord from './fixtures/tailwindcss/incompatible.json'

describe('incompatible record guard', () => {
	it('accepts ordered bound rows and rejects malformed, duplicated, and out-of-population addresses', () => {
		const row = { name: 'sample', longhand: 'opacity', width: 0, alone: '1', unexcluded: '0.5' }
		const record = {
			bootstrap: comparisonBinding.bootstrap,
			tailwindcss: comparisonBinding.tailwindcss,
			widths: RELATION_WIDTHS,
			rows: [row],
		}
		expect(isIncompatibleRecord(record)).toBe(true)
		expect(isIncompatibleRecord(incompatibleRecord)).toBe(true)
		expect(isIncompatibleRecord({ ...record, rows: [] })).toBe(true)
		expect(
			isIncompatibleRecord({
				...record,
				rows: [row, { ...row, width: 575 }, { ...row, name: 'zebra' }],
			}),
		).toBe(true)
		for (const value of [
			null,
			{},
			{ ...record, bootstrap: { ...record.bootstrap, digest: 'changed' } },
			{ ...record, tailwindcss: { ...record.tailwindcss, integrity: 'changed' } },
			{ ...record, widths: [640, 0] },
			{ ...record, widths: [0, 0] },
			{ ...record, widths: [NaN] },
			{ ...record, widths: [-1] },
			{ ...record, rows: [row, row] },
			{ ...record, rows: [{ ...row, width: 1 }] },
			{ ...record, rows: [{ ...row, alone: 1 }] },
			{ ...record, rows: [{ ...row, longhand: '--custom' }] },
			{ ...record, widths: [Infinity] },
			{ ...record, widths: [0.5] },
			{ ...record, rows: [{ ...row, name: '' }] },
			{ ...record, rows: [{ ...row, width: 575 }, row] },
			{ ...record, rows: [{ ...row, name: 'zebra' }, row] },
			{ ...record, rows: [{ ...row, longhand: 'width' }, row] },
			{
				...record,
				get rows() {
					throw new Error('hostile getter')
				},
			},
		])
			expect(isIncompatibleRecord(value)).toBe(false)
		expect(() =>
			expect(isIncompatibleRecord({ ...record, rows: [{ ...row, width: 1 }] })).toBe(true),
		).toThrow('to be')
	})
})
