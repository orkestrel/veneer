import type { InventoryNode } from './setup.js'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { requireValue } from '@orkestrel/test'
import { createScratch } from '@orkestrel/test/server'
import { compileString } from 'sass'
import { bench, describe, expect, it } from 'vitest'
import {
	BOOTSTRAP_LAYER_CONTROL,
	INVENTORY_SAMPLE,
	LAYER_STATEMENT,
	collectInventoryImportant,
	scanBootstrapSources,
} from './setup.js'
import {
	BOOTSTRAP_CONTRAST,
	readContrastDefaults,
	BOOTSTRAP_LUMINANCE,
	divideContrast,
	luminance,
	contrastRatio,
	contrastColor,
	TAILWIND_ROOT,
	readCaseTitles,
	TAILWIND_INPUT,
	digestPackage,
	readTailwindStylesheet,
	loadTailwindSystem,
	compileTailwind,
	renderTailwindNodes,
	collectTailwindInventory,
	readTailwindInventory,
	WORKSPACE_ROOT,
	compileSass,
	loadSheet,
	readBootstrapVersion,
	readBootstrapEngine,
	readBootstrapSamples,
	readModuleKeys,
	readSheet,
	roundTrip,
	BOOTSTRAP_DIGEST,
	readBootstrapInventory,
	readInventoryRegion,
	renderNodes,
	compileEntry,
	collectUtilityPasses,
	collectBootstrapPartials,
	collectStatements,
	diffStatements,
	readStyleSources,
} from './setupServer.js'

describe('Bootstrap contrast arithmetic', () => {
	it('matches Sass printed ratios and text choices and refuses malformed hex', () => {
		for (const [background, foreground] of [
			['#0d6efd', '#fff'],
			['#ffc107', '#000'],
		] as const) {
			const css = compileString(
				`@import 'bootstrap/scss/functions'; @import 'bootstrap/scss/variables'; a { ratio: contrast-ratio(${background}, ${foreground}); luminance: luminance(${background}); color: color-contrast(${background}); light: $color-contrast-light; dark: $color-contrast-dark; minimum: $min-contrast-ratio; }`,
				{
					loadPaths: ['node_modules'],
					silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'],
				},
			).css
			const ratio = requireValue(/ratio: ([\d.]+);/u.exec(css)?.[1])
			const light = requireValue(/luminance: ([\d.]+);/u.exec(css)?.[1])
			const defaults = {
				light: requireValue(/light: ([^;]+);/u.exec(css)?.[1]),
				dark: requireValue(/dark: ([^;]+);/u.exec(css)?.[1]),
				minimum: Number(requireValue(/minimum: ([\d.]+);/u.exec(css)?.[1])),
			}
			expect(BOOTSTRAP_CONTRAST).toEqual(defaults)
			console.info('Bootstrap contrast reference', {
				defaults,
				background,
				foreground,
				ratio,
				luminance: light,
			})
			expect(contrastRatio(background, foreground).toFixed(ratio.split('.')[1]?.length ?? 0)).toBe(
				ratio,
			)
			expect(luminance(background).toFixed(light.split('.')[1]?.length ?? 0)).toBe(light)
			expect(contrastColor(background)).toBe(foreground)
			expect(css).toContain('color: ' + foreground)
		}
		expect(BOOTSTRAP_LUMINANCE).toHaveLength(256)
		expect(divideContrast(0, 255)).toBe(0)
		expect(divideContrast(1, 2)).toBeCloseTo(0.5, 10)
		for (const [dividend, divisor] of [
			[-1, 1],
			[1, 0],
			[1, -1],
			[NaN, 1],
			[1, Infinity],
		] as const)
			expect(() => divideContrast(dividend, divisor)).toThrow('Invalid contrast division:')
		expect(luminance('#000')).toBe(0)
		expect(luminance('#fff')).toBe(1)
		expect(contrastColor('#fff', { light: '#123', dark: '#456' })).toBe('#123')
		expect(contrastColor('#000', { light: '#123', dark: '#456', minimum: 22 })).toBe('#fff')
		expect(contrastColor('#000', { light: '#ffffff', minimum: 22 })).toBe('#ffffff')
		expect(contrastColor('#fff', { light: '#eee', dark: '#ddd', minimum: 22 })).toBe('#000')
		for (const color of ['#12', '#ggg', 'rgb(0, 0, 0)', '#12345678']) {
			expect(() => luminance(color)).toThrow('Invalid contrast hex: ' + color)
			expect(() => contrastRatio('#fff', color)).toThrow('Invalid contrast hex: ' + color)
			expect(() => contrastColor(color)).toThrow('Invalid contrast hex: ' + color)
		}
	})
	it('uses the installed minimum for a background between four and four and a half', () => {
		const background = requireValue(
			Array.from(
				{ length: 256 },
				(_value, channel) => '#' + channel.toString(16).padStart(2, '0').repeat(3),
			).find((color) => contrastRatio(color, '#fff') > 4 && contrastRatio(color, '#fff') < 4.5),
		)
		console.info('Bootstrap minimum control', {
			background,
			ratio: contrastRatio(background, '#fff'),
		})
		expect(contrastColor(background, { minimum: 4 })).toBe('#fff')
		expect(contrastColor(background)).toBe('#000')
	})
	it('reads installed defaults and refuses missing or cyclic variable references', () => {
		const source = readFileSync(
			resolve(WORKSPACE_ROOT, 'node_modules/bootstrap/scss/_variables.scss'),
			'utf8',
		)
		expect(readContrastDefaults(source)).toEqual(BOOTSTRAP_CONTRAST)
		expect(() => readContrastDefaults('')).toThrow(
			'Missing contrast variable: $color-contrast-light',
		)
		expect(() =>
			readContrastDefaults(
				source.replace(
					'$color-contrast-light:     $white',
					'$color-contrast-light:     $color-contrast-light',
				),
			),
		).toThrow('Cyclic contrast variable: $color-contrast-light')
	})
})

describe('test title inventory', () => {
	it('reads nested TypeScript registrations and excludes placeholder-only titles', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write(
				'tests/nested/cases.ts',
				[
					"describe('suite', () => {",
					'  it("double quoted", () => {})',
					'  test(`plain template`, () => {})',
					"  it.each(['value'])('reads %s at %d', () => {})",
					"  it.skipIf(false)('conditional', () => {})",
					'  it(`reads ${choose({ value: 1 })} result`, () => {})',
					"  it.each([{ name: 'value' }])('$name', () => {})",
					"  it('%s%d', () => {})",
					'  test(`${value}`, () => {})',
					"  // it('comment impostor', () => {})",
					'  const source = "it(\'string impostor\', () => {})"',
					"  other('non-test', () => {})",
					'  it(title, () => {})',
					'})',
				].join('\n'),
			)
			scratch.write('tests/root.ts', "test('root title', () => {})")
			scratch.write('tests/conditional.ts', "it.runIf(true)('enabled title', () => {})")
			scratch.write('tests/ignored.js', "it('wrong extension', () => {})")
			scratch.write('outside.ts', "it('outside tree', () => {})")
			scratch.write('tests/punctuation.ts', "it.each([])('$plugin-$motion', () => {})")
			scratch.write('tests/pending.ts', "it.only.todo('pending title')")
			const { titles, excluded, todo } = readCaseTitles(scratch.path)
			expect(
				titles
					.map(({ title, file, line }) => ({ title, file, line }))
					.sort((first, second) => first.line - second.line),
			).toEqual([
				{ title: 'enabled title', file: 'tests/conditional.ts', line: 1 },
				{ title: 'suite', file: 'tests/nested/cases.ts', line: 1 },
				{ title: 'root title', file: 'tests/root.ts', line: 1 },
				{ title: 'double quoted', file: 'tests/nested/cases.ts', line: 2 },
				{ title: 'plain template', file: 'tests/nested/cases.ts', line: 3 },
				{ title: 'reads %s at %d', file: 'tests/nested/cases.ts', line: 4 },
				{ title: 'conditional', file: 'tests/nested/cases.ts', line: 5 },
				{ title: 'reads ${...} result', file: 'tests/nested/cases.ts', line: 6 },
			])
			expect(
				excluded
					.toSorted((first, second) => first.line - second.line)
					.map(({ title, file, line }) => ({ title, file, line })),
			).toEqual([
				{ title: '$plugin-$motion', file: 'tests/punctuation.ts', line: 1 },
				{ title: '$name', file: 'tests/nested/cases.ts', line: 7 },
				{ title: '%s%d', file: 'tests/nested/cases.ts', line: 8 },
				{ title: '${...}', file: 'tests/nested/cases.ts', line: 9 },
			])
			expect(
				titles
					.find(({ title }) => title === 'reads ${...} result')
					?.matcher?.test('reads a nested value result'),
			).toBe(true)
			expect(titles.some(({ matcher }) => matcher?.test('walks the moon on a Tuesday'))).toBe(false)
			expect(todo).toMatchObject([
				{ title: 'pending title', file: 'tests/pending.ts', line: 1, modifiers: ['only', 'todo'] },
			])
		} finally {
			scratch.destroy()
		}
	})
	it('returns no titles for an empty test tree and reports missing roots', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.ensure('tests')
			expect(readCaseTitles(scratch.path)).toEqual({ titles: [], excluded: [], todo: [] })
			expect(() => readCaseTitles(resolve(scratch.path, 'missing'))).toThrow('ENOENT')
		} finally {
			scratch.destroy()
		}
	})
	it('reports a lexed failure for a registration file without titles', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write('tests/literals.ts', '// it(\nconst source = "test.todo(ghost)"')
			expect(readCaseTitles(scratch.path)).toEqual({ titles: [], excluded: [], todo: [] })
			scratch.write('tests/broken.ts', "it('unterminated\n")
			expect(() => readCaseTitles(scratch.path)).toThrow(
				'lexed: tests/broken.ts: registration heads yielded no titles',
			)
			scratch.write('tests/broken.ts', 'test.skipIf(true)(dynamic)')
			expect(() => readCaseTitles(scratch.path)).toThrow('lexed: tests/broken.ts')
		} finally {
			scratch.destroy()
		}
	})
})

describe('styles face disk inventory', () => {
	it('reads every Sass and TypeScript file in the styles faces and nothing else', () => {
		const files = readStyleSources()
		const expected = globSync('src/{bootstrap,tailwindcss,styles}/**/*.{scss,ts}', {
			cwd: WORKSPACE_ROOT,
		})
			.map((file) => file.replaceAll('\\', '/'))
			.sort()
		expect([...files.keys()].sort()).toEqual(expected)
		for (const face of ['bootstrap', 'tailwindcss', 'styles']) {
			expect(files.has(`src/${face}/index.scss`)).toBe(true)
			expect(files.has(`src/${face}/index.ts`)).toBe(true)
		}
		expect(files.has('src/styles/themes/sheet.ts')).toBe(true)
		expect(files.has('src/bootstrap/components/_accordion.scss')).toBe(true)
		for (const [file, text] of files)
			expect(text).toBe(readFileSync(resolve(WORKSPACE_ROOT, file), 'utf8'))
		console.info(JSON.stringify({ files: files.size }))
	})

	it('excludes other extensions and faces from a supplied root', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write('src/bootstrap/index.scss', "@use 'tokens';\n")
			scratch.write('src/tailwindcss/sheet.ts', "import './index.scss'\n")
			scratch.write('src/styles/themes/_tokens.scss', '$accent: blue;\n')
			scratch.write('src/styles/index.css', '.surface { color: blue; }\n')
			scratch.write('src/styles/README.md', '# Styles\n')
			scratch.write('src/browser/index.ts', 'export {}\n')
			expect([...readStyleSources(scratch.path)].sort()).toEqual([
				['src/bootstrap/index.scss', "@use 'tokens';\n"],
				['src/styles/themes/_tokens.scss', '$accent: blue;\n'],
				['src/tailwindcss/sheet.ts', "import './index.scss'\n"],
			])
		} finally {
			scratch.destroy()
		}
	})
})

describe('Tailwind disk inventory', () => {
	it('hashes sorted package paths and changes when one byte changes', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write('package/nested/style.css', 'a')
			scratch.write('package/index.css', 'b')
			const root = resolve(path, '..', '..')
			const before = digestPackage(root)
			expect(before.files).toEqual(['index.css', 'nested/style.css'])
			expect(before.digest).toMatch(/^[a-f0-9]{64}$/u)
			scratch.write('package/nested/style.css', 'c')
			expect(digestPackage(root).digest).not.toBe(before.digest)
		} finally {
			scratch.destroy()
		}
	})
	it('loads package and relative imports and generates real utilities', async () => {
		const index = readTailwindStylesheet(TAILWIND_ROOT, 'tailwindcss', TAILWIND_ROOT)
		expect(index.content).toBe(readFileSync(resolve(TAILWIND_ROOT, 'index.css'), 'utf8'))
		expect(readTailwindStylesheet(TAILWIND_ROOT, './theme.css', index.base)).toEqual(
			readTailwindStylesheet(TAILWIND_ROOT, 'tailwindcss/theme.css', TAILWIND_ROOT),
		)
		const system = await loadTailwindSystem()
		expect(system.candidatesToCss(['flex', 'not-a-tailwind-class'])).toEqual([
			'.flex {\n  display: flex;\n}\n',
			null,
		])
		expect(await compileTailwind(TAILWIND_INPUT, ['flex'])).toContain('display: flex;')
		expect(await compileTailwind(TAILWIND_INPUT, [])).not.toContain('display: flex;')
		expect(() => readTailwindStylesheet(TAILWIND_ROOT, './missing.css', TAILWIND_ROOT)).toThrow(
			'ENOENT',
		)
	})
	it('resolves recursive imports relative to each real stylesheet', async () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write('index.css', '@import "./nested/theme.css";\n@tailwind utilities;')
			scratch.write('nested/theme.css', '@import "./tokens.css";')
			scratch.write('nested/tokens.css', '@theme { --color-evidence: red; }')
			expect((await loadTailwindSystem(scratch.path)).candidatesToCss(['bg-evidence'])).toEqual([
				'.bg-evidence {\n  background-color: var(--color-evidence);\n}\n',
			])
			scratch.write('nested/tokens.css', '@theme { --color-other: red; }')
			expect((await loadTailwindSystem(scratch.path)).candidatesToCss(['bg-evidence'])).toEqual([
				null,
			])
		} finally {
			scratch.destroy()
		}
	})
	it('resolves exported extensionless stylesheet subpaths and permits relative imports outside the root', () => {
		for (const name of ['index', 'theme', 'preflight', 'utilities']) {
			const actual = readTailwindStylesheet(TAILWIND_ROOT, `tailwindcss/${name}`, TAILWIND_ROOT)
			expect(actual).toEqual(
				readTailwindStylesheet(TAILWIND_ROOT, `tailwindcss/${name}.css`, TAILWIND_ROOT),
			)
			expect(actual.path).toBe(resolve(TAILWIND_ROOT, `${name}.css`))
		}
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write('outside.css', 'img { display: block }')
			expect(
				readTailwindStylesheet(
					resolve(scratch.path, 'nested'),
					'../outside.css',
					resolve(scratch.path, 'nested'),
				).path,
			).toBe(path)
		} finally {
			scratch.destroy()
		}
	})
	it('serializes keyframe AST declarations independently of compiler rendering', () => {
		expect(
			renderTailwindNodes([
				{
					kind: 'at-rule',
					name: '@keyframes',
					params: 'sample',
					nodes: [
						{
							kind: 'rule',
							selector: 'to',
							nodes: [{ kind: 'declaration', property: 'opacity', value: '1', important: true }],
						},
					],
				},
			]),
		).toBe('@keyframes sample {\n  to {\n    opacity: 1 !important;\n  }\n}\n')
		expect(
			renderTailwindNodes([
				{
					kind: 'context',
					context: {},
					nodes: [
						{
							kind: 'at-root',
							nodes: [
								{ kind: 'comment', value: 'kept' },
								{ kind: 'at-rule', name: '@layer', params: 'empty', nodes: [] },
								{ kind: 'declaration', property: '--absent', value: undefined, important: false },
							],
						},
					],
				},
			]),
		).toBe('/*kept*/\n@layer empty;\n')
		expect(renderTailwindNodes([])).toBe('')
	})
	it('projects the complete compact record from the installed package', async () => {
		expect(await collectTailwindInventory()).toEqual(readTailwindInventory())
	}, 20000)
	it('refuses a changed digest', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() =>
				readTailwindInventory(
					scratch.write(
						'digest.json',
						JSON.stringify({ ...readTailwindInventory(), digest: '0'.repeat(64) }),
					),
				),
			).toThrow('digest')
		} finally {
			scratch.destroy()
		}
	})
	it('refuses a changed version', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() =>
				readTailwindInventory(
					scratch.write(
						'version.json',
						JSON.stringify({ ...readTailwindInventory(), version: '0.0.0' }),
					),
				),
			).toThrow('version')
		} finally {
			scratch.destroy()
		}
	})
	it('refuses a changed integrity', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() =>
				readTailwindInventory(
					scratch.write(
						'integrity.json',
						JSON.stringify({ ...readTailwindInventory(), integrity: 'changed' }),
					),
				),
			).toThrow('integrity')
		} finally {
			scratch.destroy()
		}
	})
	it('refuses a malformed record', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() => readTailwindInventory(scratch.write('malformed.json', '{}'))).toThrow(
				'malformed',
			)
		} finally {
			scratch.destroy()
		}
	})
})

describe('statement projections', () => {
	it('drops comments, keeps duplicate statements, and splits nested blocks', () => {
		expect(
			collectStatements(
				'/* omitted; { } */ @media print {\n .sample { color: red; color: red; } }',
			),
		).toEqual(['@media print {', '.sample {', 'color: red;', 'color: red;'])
		expect(collectStatements(' \n /* empty */ } ')).toEqual([])
	})

	it('reads index-aligned changes, swaps, and both length directions', () => {
		expect(diffStatements('.sample { color: red; }', '.sample { color: blue; }')).toEqual([
			{ index: 1, before: 'color: red;', after: 'color: blue;' },
		])
		expect(diffStatements('color: red; width: 1px;', 'width: 1px; color: red;')).toEqual([
			{ index: 0, before: 'color: red;', after: 'width: 1px;' },
			{ index: 1, before: 'width: 1px;', after: 'color: red;' },
		])
		expect(diffStatements('color: red;', '')).toEqual([
			{ index: 0, before: 'color: red;', after: '' },
		])
		expect(diffStatements('', 'color: red;')).toEqual([
			{ index: 0, before: '', after: 'color: red;' },
		])
		expect(diffStatements('color: red; color: red;', 'color: red; color: red;')).toEqual([])
		expect(diffStatements('', '')).toEqual([])
	})
})

describe('inventory oracle', () => {
	it('projects literal regions by authored module and excludes the utilities API', () => {
		const synthetic = collectBootstrapPartials({
			...INVENTORY_SAMPLE,
			regions: [
				{ partial: 'scss/mixins/_banner.scss', firstLine: 1, lastLine: 2, important: 0 },
				{ partial: 'scss/_root.scss', firstLine: 3, lastLine: 4, important: 0 },
				{ partial: 'scss/_reboot.scss', firstLine: 5, lastLine: 6, important: 0 },
				{ partial: 'scss/_type.scss', firstLine: 7, lastLine: 8, important: 0 },
				{ partial: 'scss/forms/_labels.scss', firstLine: 9, lastLine: 10, important: 0 },
				{ partial: 'scss/utilities/_api.scss', firstLine: 11, lastLine: 12, important: 1 },
			],
		})
		expect(synthetic).toEqual([
			{
				module: 'src/bootstrap/_tokens.scss',
				partials: ['scss/mixins/_banner.scss', 'scss/_root.scss'],
			},
			{ module: 'src/bootstrap/_reset.scss', partials: ['scss/_reboot.scss'] },
			{ module: 'src/bootstrap/components/_type.scss', partials: ['scss/_type.scss'] },
			{ module: 'src/bootstrap/components/_labels.scss', partials: ['scss/forms/_labels.scss'] },
		])
		expect(synthetic.flatMap(({ partials }) => partials)).not.toContain('scss/utilities/_api.scss')
		expect(collectBootstrapPartials({ ...INVENTORY_SAMPLE, regions: [] })).toEqual([])
		const record = readBootstrapInventory()
		const modules = collectBootstrapPartials(record)
		expect(modules).toHaveLength(51)
		expect(modules.flatMap(({ partials }) => partials)).toEqual(
			record.regions
				.filter(({ partial }) => partial !== 'scss/utilities/_api.scss')
				.map(({ partial }) => partial),
		)
		for (const entry of modules) {
			expect(existsSync(resolve(WORKSPACE_ROOT, entry.module))).toBe(true)
			expect(Object.isFrozen(entry)).toBe(true)
			expect(Object.isFrozen(entry.partials)).toBe(true)
		}
		expect(Object.isFrozen(modules)).toBe(true)
	})

	it('binds every node line and every comment record to bundled text without a parser', () => {
		const record = readBootstrapInventory()
		const lines = readSheet(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'npm ci',
		).split(/\r\n|\n/u)
		const comment = requireValue(
			record.nodes.find((node) => node.kind === 'comment' && node.text.startsWith('/* rtl:')),
		)
		const shifted = requireValue(record.nodes.find((node) => node.kind === 'rule'))
		const print = requireValue(
			record.nodes.find((node) => node.kind === 'group' && node.params === 'print'),
		)
		if (print.kind !== 'group') throw new Error('Expected the print group')
		const inline = requireValue(
			print.nodes.find((node) => node.kind === 'rule' && node.selector === '.d-print-inline'),
		)
		const block = requireValue(
			print.nodes.find((node) => node.kind === 'rule' && node.selector === '.d-print-inline-block'),
		)
		const multiline = requireValue(
			record.nodes.find((node) => node.kind === 'comment' && /\r\n|\n/u.test(node.text)),
		)
		if (multiline.kind !== 'comment') throw new Error('Expected a multiline comment')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const readings = [
				record,
				{
					...record,
					nodes: record.nodes.map((node) =>
						node === shifted ? { ...node, line: node.line + 1 } : node,
					),
				},
				{ ...record, nodes: record.nodes.filter((node) => node !== comment) },
				{
					...record,
					nodes: record.nodes.map((node) =>
						node === print
							? {
									...print,
									nodes: print.nodes.map((child) =>
										child === inline ? { ...child, line: block.line } : child,
									),
								}
							: node,
					),
				},
				{
					...record,
					nodes: record.nodes.map((node) =>
						node === multiline
							? { ...multiline, text: requireValue(multiline.text.split(/\r\n|\n/u)[0]) }
							: node,
					),
				},
			].map((copy, index) => {
				const path = scratch.write(`record-${index}.json`, JSON.stringify(copy))
				const pending: InventoryNode[] = [...readBootstrapInventory(path).nodes].reverse()
				const mismatches: number[] = []
				const order: number[] = []
				const text: number[] = []
				let previous = 0
				let comments = 0
				while (pending.length > 0) {
					const node = requireValue(pending.pop())
					if (node.line <= previous) order.push(node.line)
					previous = node.line
					const opening =
						node.kind === 'comment' || node.kind === 'statement'
							? requireValue(node.text.split(/\r\n|\n/u)[0])
							: node.kind === 'rule'
								? requireValue(node.selector.split(',')[0])
								: node.kind === 'group'
									? `@${node.name}`
									: '@keyframes'
					if (
						!requireValue(lines[node.line - 1])
							.trim()
							.startsWith(opening)
					)
						mismatches.push(node.line)
					if (node.kind === 'comment') comments += 1
					if (node.kind === 'comment' || node.kind === 'statement') {
						const end = lines.findIndex(
							(line, position) =>
								position >= node.line - 1 &&
								(node.kind === 'comment' ? line.includes('*/') : line.trim().endsWith(';')),
						)
						const expected = lines
							.slice(node.line - 1, end + 1)
							.map((line) => line.trim())
							.join('\n')
						if (
							end < node.line - 1 ||
							node.text
								.split(/\r\n|\n/u)
								.map((line) => line.trim())
								.join('\n') !== expected
						)
							text.push(node.line)
					}
					const children =
						node.kind === 'group' ? node.nodes : node.kind === 'keyframes' ? node.frames : []
					pending.push(...[...children].reverse())
				}
				return { mismatches, comments, order, text }
			})
			expect(readings.map(({ mismatches }) => mismatches)).toEqual([
				[],
				[shifted.line + 1],
				[],
				[],
				[],
			])
			const count = lines.filter((line) => line.trim().startsWith('/*')).length
			expect(readings.map(({ comments }) => comments)).toEqual([
				count,
				count,
				count - 1,
				count,
				count,
			])
			expect(readings.map(({ order }) => order)).toEqual([[], [], [], [block.line], []])
			expect(readings.map(({ text }) => text)).toEqual([[], [], [], [], [multiline.line]])
		} finally {
			scratch.destroy()
		}
	})
	it('projects utilities passes from inventory groups and keeps repeated media headers distinct', () => {
		const record = readBootstrapInventory()
		const passes = collectUtilityPasses(record)
		expect(passes.map(({ name, first, last }) => [name, first, last])).toEqual([
			['base', 7194, 9192],
			['@media (min-width: 576px)', 9193, 9753],
			['@media (min-width: 768px)', 9754, 10314],
			['@media (min-width: 992px)', 10315, 10875],
			['@media (min-width: 1200px)', 10876, 11436],
			['@media (min-width: 1400px)', 11437, 11997],
			['@media (min-width: 1200px) #2', 11998, 12011],
			['@media print', 12012, 12047],
		])
		expect(roundTrip(passes.map((pass) => renderNodes(pass.nodes)).join('\n'))).toBe(
			roundTrip(readInventoryRegion(record, 'scss/utilities/_api.scss')),
		)
		expect(() => collectUtilityPasses({ ...record, regions: [] })).toThrow('missing')
		expect(() => collectUtilityPasses({ ...record, nodes: [] })).toThrow('missing')
		const group = requireValue(record.nodes.find((node) => node.line === 9193))
		const changed = collectUtilityPasses({
			...record,
			nodes: record.nodes.map((node) => (node === group ? { ...node, line: node.line + 1 } : node)),
		})
		expect(changed[0]?.last).toBe(9193)
		expect(changed[1]?.first).toBe(9194)
		expect(changed).not.toEqual(passes)
	})

	it('loads the committed pin once and refuses malformed or mismatched scratch inventories', () => {
		const record = readBootstrapInventory()
		expect(record).toBe(readBootstrapInventory())
		expect(record.digest).toBe(BOOTSTRAP_DIGEST)
		expect(Object.isFrozen(record.nodes)).toBe(true)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const wrong = scratch.write(
				'wrong.json',
				JSON.stringify({ ...record, digest: '0'.repeat(64) }),
			)
			const malformed = scratch.write(
				'malformed.json',
				JSON.stringify({
					...record,
					nodes: [{ kind: 'rule', line: 1, selector: '.bad', declarations: [{}] }],
				}),
			)
			expect(() => readBootstrapInventory(wrong)).toThrow('bundled source pin')
			expect(() => readBootstrapInventory(malformed)).toThrow('malformed')
			scratch.write('malformed.json', JSON.stringify(record))
			const loaded = readBootstrapInventory(malformed)
			expect(loaded).toEqual(record)
			scratch.write('malformed.json', '{}')
			expect(readBootstrapInventory(malformed)).toBe(loaded)
		} finally {
			scratch.destroy()
		}
	})

	it('serializes all node kinds, duplicate declarations, empty values, and nesting without parsing', () => {
		expect(renderNodes(INVENTORY_SAMPLE.nodes)).toBe(
			[
				'@charset "UTF-8";',
				'/*! sample */',
				':root, [data-bs-theme="light"] {',
				'  --bs-zeta: ;',
				'  --bs-alpha: red !important;',
				'  --bs-alpha: blue !important;',
				'  --other: 1;',
				'}',
				'',
				"[data-bs-theme='dark'] {",
				'  --bs-dark: 1;',
				'}',
				'',
				'[data-bs-theme=dark] .child {',
				'  --bs-child: 1;',
				'}',
				'',
				'@media (min-width: 10px) {',
				'  :root {',
				'    --bs-conditional: 1;',
				'  }',
				'  @keyframes pulse {',
				'    from {',
				'      opacity: 0 !important;',
				'    }',
				'  }',
				'}',
			].join('\n'),
		)
		expect(renderNodes([])).toBe('')
		expect(renderNodes([{ kind: 'group', line: 1, name: 'layer', params: '', nodes: [] }])).toBe(
			'@layer {\n}',
		)
	})

	it.each(readBootstrapInventory().regions)(
		'renders $partial equal after one round trip per side',
		(region) => {
			const record = readBootstrapInventory()
			const nodes = record.nodes.filter(
				(node) => node.line >= region.firstLine && node.line <= region.lastLine,
			)
			const rendered = renderNodes(nodes)
			const raw = readInventoryRegion(record, region.partial)
			expect(roundTrip(rendered)).toBe(roundTrip(raw))
			expect(collectInventoryImportant({ ...record, nodes })).toHaveLength(region.important)
		},
	)

	it('covers contiguous spans, region census, exact renderings, and whole-sheet equality', () => {
		const record = readBootstrapInventory()
		const original = readSheet(
			createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css'),
			'npm ci',
		)
		const exact: string[] = []
		let next = 1
		for (const region of record.regions) {
			expect(region.firstLine).toBe(next)
			next = region.lastLine + 1
			const rendered = renderNodes(
				record.nodes.filter(
					(node) => node.line >= region.firstLine && node.line <= region.lastLine,
				),
			)
			const raw = readInventoryRegion(record, region.partial)
			if (rendered === raw) exact.push(region.partial)
		}
		expect(next).toBe(12049)
		expect(record.regions).toHaveLength(53)
		expect(record.regions.reduce((sum, region) => sum + region.important, 0)).toBe(
			record.census.important,
		)
		// The fixture collapses selector whitespace and omits inter-region blank lines from its nodes.
		expect(exact).toEqual([
			'scss/mixins/_banner.scss',
			'scss/forms/_labels.scss',
			'scss/helpers/_clearfix.scss',
			'scss/helpers/_stacks.scss',
		])
		expect(roundTrip(renderNodes(record.nodes))).toBe(roundTrip(original))
	})

	it('refuses a missing region, invalid span, and changed bundled digest', () => {
		const record = readBootstrapInventory()
		expect(() => readInventoryRegion(record, 'absent')).toThrow('missing')
		expect(() =>
			readInventoryRegion({ ...record, digest: '0'.repeat(64) }, 'scss/_root.scss'),
		).toThrow('bundled digest')
		expect(() =>
			readInventoryRegion(
				{ ...record, regions: [{ partial: 'bad', firstLine: 0, lastLine: 1, important: 0 }] },
				'bad',
			),
		).toThrow('bounds')
	})

	it('detects a changed value, removed importance, moved rule, and changed media parameter in inventory copies', () => {
		const record = readBootstrapInventory()
		const original = roundTrip(renderNodes(record.nodes))
		const rule = requireValue(
			record.nodes.find(
				(node) =>
					node.kind === 'rule' && node.declarations.some((declaration) => declaration.important),
			),
		)
		if (rule.kind !== 'rule') throw new Error('Expected an important style rule')
		const group = requireValue(record.nodes.find((node) => node.kind === 'group'))
		if (group.kind !== 'group') throw new Error('Expected a media group')
		const first = requireValue(record.nodes.find((node) => node.kind === 'rule'))
		for (const nodes of [
			record.nodes.map((node) =>
				node === rule
					? {
							...rule,
							declarations: rule.declarations.map((declaration, index) =>
								index === 0 ? { ...declaration, value: 'initial' } : declaration,
							),
						}
					: node,
			),
			record.nodes.map((node) =>
				node === rule
					? {
							...rule,
							declarations: rule.declarations.map((declaration) => ({
								...declaration,
								important: false,
							})),
						}
					: node,
			),
			[...record.nodes.filter((node) => node !== first), first],
			record.nodes.map((node) =>
				node === group ? { ...group, params: '(min-width: 123px)' } : node,
			),
		])
			expect(roundTrip(renderNodes(nodes))).not.toBe(original)
	})

	it('compiles a two-line scratch entry with workspace load paths and refuses a missing module', () => {
		expect(
			roundTrip(compileEntry('@use "tests/fixtures/styles/compiled";\n.sample { opacity: 0.5; }')),
		).toBe('@layer fixture{.sample{color:red}}.sample{opacity:.5}')
		expect(() => compileEntry('@use "tests/fixtures/missing";')).toThrow("Can't find stylesheet")
	})
})

describe('server loaders', () => {
	it('loads the committed engine record and refuses malformed records and changed digests', () => {
		const record = readBootstrapEngine()
		expect(record.version).toBe('5.3.8')
		expect(record.writes.map(({ name }) => name)).toContain('bs-popover-auto')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() => readBootstrapEngine(scratch.write('malformed.json', '{}'))).toThrow('malformed')
			const file = requireValue(Object.keys(record.files)[0])
			expect(() =>
				readBootstrapEngine(
					scratch.write(
						'digest.json',
						JSON.stringify({ ...record, files: { ...record.files, [file]: '0'.repeat(64) } }),
					),
				),
			).toThrow('digest does not match')
			expect(() =>
				readBootstrapEngine(
					scratch.write('version.json', JSON.stringify({ ...record, version: '0.0.0' })),
				),
			).toThrow('version does not match')
			expect(readBootstrapEngine(scratch.write('valid.json', JSON.stringify(record)))).toEqual(
				record,
			)
		} finally {
			scratch.destroy()
		}
	})
	it('certifies the Sass round trip on comments, an empty property, and duplicate declarations', () => {
		const fixture = '\uFEFF' + readSheet('tests/fixtures/styles/instrument.css', 'fixture')
		const normalized = roundTrip(fixture)
		expect(normalized).toBe(
			'/*! retained banner */.sample{--empty: ;color:red;color:blue;-unsupported-probe:1;margin-top:1px !important}@media(min-width: 10px){.inside{display:grid}}.last{opacity:.5}',
		)
		expect(normalized).toContain('/*! retained banner */')
		expect(normalized).not.toContain('ordinary comment')
		expect(normalized).not.toContain('sourceMappingURL')
		expect(normalized).toContain('--empty: ')
		expect(normalized).toContain('color:red;color:blue')
		expect(normalized).toContain('-unsupported-probe:1')
	})

	it('distinguishes changed values, importance, rule order, and media conditions in CSS text', () => {
		const fixture = readSheet('tests/fixtures/styles/instrument.css', 'fixture')
		const last = requireValue(/\.last\s*\{[^}]*\}/u.exec(fixture)?.[0])
		const moved = last + fixture.replace(last, '')
		expect(moved).not.toBe(fixture)
		expect(moved).toHaveLength(fixture.length)
		for (const control of [
			fixture.replace('color: red', 'color: green'),
			fixture.replace('!important', ''),
			moved,
			fixture.replace('min-width: 10px', 'min-width: 11px'),
		])
			expect(roundTrip(control)).not.toBe(roundTrip(fixture))
		expect(roundTrip('.sample { color: red; color: blue; -unsupported-probe: 1 }')).not.toBe(
			roundTrip('.sample { color: blue }'),
		)
	})

	it('reads the sample outputs from their JSON fixture and refuses a malformed one', () => {
		const samples = readBootstrapSamples()
		expect(samples.dropin).toContain('.hazards {')
		expect(samples.dropin).not.toContain('@layer')
		expect(samples.layered).toContain('@layer bootstrap {')
		expect(samples.layered).toContain('content: "" !important;')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(() => readBootstrapSamples(scratch.write('samples.json', '{"dropin":"a"}'))).toThrow(
				'malformed',
			)
		} finally {
			scratch.destroy()
		}
	})

	it('compares Bootstrap with one pass per side and records the second-pass banner difference as a limit', () => {
		const path = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
		const original = readSheet(path, 'npm ci')
		const first = roundTrip(original)
		const second = roundTrip(first)
		expect(second).not.toBe(first)
		// Compressed output opens with a byte-order mark in place of `@charset`, ahead of the banner.
		const banner = requireValue(/^﻿?\/\*![\s\S]*?\*\//u.exec(first)?.[0])
		expect(banner).toBe(
			'\uFEFF/*!\n * Bootstrap  v5.3.8 (https://getbootstrap.com/)\n * Copyright 2011-2025 The Bootstrap Authors\n * Licensed under MIT (https://github.com/twbs/bootstrap/blob/main/LICENSE)\n */',
		)
		const changed = requireValue(/^﻿?\/\*![\s\S]*?\*\//u.exec(second)?.[0])
		expect(banner.startsWith('﻿/*!')).toBe(true)
		expect(changed).toBe(banner.replace(/^ (\*)/gmu, '$1'))
		expect(second.slice(changed.length)).toBe(first.slice(banner.length))
	})

	it('refuses an unused foreign-layer mixin in a scratch tokens copy whose compile is unchanged', () => {
		const original = readSheet('src/bootstrap/_tokens.scss', 'source')
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			scratch.write('_mixins.scss', readSheet('src/bootstrap/_mixins.scss', 'source'))
			const path = scratch.write('_tokens.scss', original + BOOTSTRAP_LAYER_CONTROL)
			expect(compileSass(path)).toBe(compileSass('src/bootstrap/_tokens.scss'))
			expect(scanBootstrapSources({ '_tokens.scss': original })).toEqual([])
			expect(scanBootstrapSources({ '_tokens.scss': readSheet(path, 'fixture') })).toEqual([
				'_tokens.scss',
			])
		} finally {
			scratch.destroy()
		}
	})

	it('compiles a Sass fixture with its layer and reports an absent entry', () => {
		expect(roundTrip(compileSass('tests/fixtures/styles/compiled.scss'))).toBe(
			'@layer fixture{.sample{color:red}}',
		)
		expect(() => compileSass('tests/fixtures/styles/missing.scss')).toThrow(/missing\.scss/u)
	})
	it('reads fresh text and caches each sheet independently', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write('sheet.css', ':root { --control: before; }')
			const other = scratch.write('other.css', ':root { --control: other; }')
			expect(readSheet(path, 'build:fixture')).toBe(':root { --control: before; }')
			expect(loadSheet(path, 'build:fixture')).toBe(':root { --control: before; }')
			scratch.write('sheet.css', ':root { --control: after; }')
			expect(loadSheet(path, 'build:fixture')).toBe(':root { --control: before; }')
			expect(readSheet(path, 'build:fixture')).toBe(':root { --control: after; }')
			expect(loadSheet(other, 'build:fixture')).toBe(':root { --control: other; }')
		} finally {
			scratch.destroy()
		}
	})

	it('names the missing sheet build command and permits a later successful load', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = resolve(scratch.path, 'missing.css')
			expect(() => readSheet(path, 'npm run build:fixture')).toThrow('npm run build:fixture')
			expect(() => loadSheet(path, 'npm run build:fixture')).toThrow('npm run build:fixture')
			scratch.write('missing.css', '@layer fixture;')
			expect(loadSheet(path, 'npm run build:fixture')).toBe('@layer fixture;')
		} finally {
			scratch.destroy()
		}
	})

	it('drives a scratch module in a child Node process and keeps the first export list', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write(
				'module with spaces.mjs',
				'export const value = 17\nexport function run() {}\n',
			)
			const keys = readModuleKeys(path, 'build:fixture')
			expect(keys).toEqual(['run', 'value'])
			scratch.write('module with spaces.mjs', 'export const later = 29\n')
			expect(readModuleKeys(path, 'build:fixture')).toBe(keys)
			const other = scratch.write('other.mjs', 'export const other = 31\n')
			expect(readModuleKeys(other, 'build:fixture')).toEqual(['other'])
		} finally {
			scratch.destroy()
		}
	})

	it('names the missing module build command and reports a module that fails to load', () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = resolve(scratch.path, 'missing.mjs')
			expect(() => readModuleKeys(path, 'npm run build:fixture')).toThrow('npm run build:fixture')
			scratch.write('missing.mjs', 'export const ready = true\n')
			expect(readModuleKeys(path, 'npm run build:fixture')).toEqual(['ready'])
			const broken = scratch.write('broken.mjs', 'export const = \n')
			expect(() => readModuleKeys(broken, 'build:fixture')).toThrow('failed to load in Node')
		} finally {
			scratch.destroy()
		}
	})

	it('reads the Bootstrap 5.3.8 pin', () => {
		expect(readBootstrapVersion()).toBe('5.3.8')
	})
})

// The cache underwrites the loader's shape: on 2026-09-30 a cached load of the full Bootstrap sheet
// ran about 340 times faster than a cold read (0.0014 ms against 0.47 ms per call).
if (import.meta.env.MODE === 'benchmark') {
	const fullSheet = createRequire(import.meta.url).resolve('bootstrap/dist/css/bootstrap.css')
	bench('readSheet reads the full sheet on every call', () => {
		readSheet(fullSheet, 'npm ci')
	})
	bench('loadSheet returns the cached full sheet', () => {
		loadSheet(fullSheet, 'npm ci')
	})
}

import { TAILWIND_SAMPLE, COMPARISON_BINDINGS } from './setup.js'
import {
	collectSharedNames,
	collectCorrespondences,
	readComparison,
	readSimilar,
} from './setupServer.js'

describe('Tailwind comparison loaders', () => {
	it('requires census membership and selector identity for shared names', () => {
		expect(collectSharedNames(TAILWIND_SAMPLE, ['collapse', 'flex', 'missing'])).toEqual([
			'collapse',
			'flex',
		])
		expect(collectSharedNames(TAILWIND_SAMPLE, [])).toEqual([])
		const altered = {
			...TAILWIND_SAMPLE,
			bootstrap: [{ name: 'flex', css: '.different {\n display: flex;\n}\n' }],
		}
		expect(collectSharedNames(altered, ['flex'])).toEqual([])
	})
	it('canonicalizes eligible declarations and rejects unsupported rule contexts', async () => {
		const system = await loadTailwindSystem()
		const rule = {
			kind: 'rule',
			line: 1,
			selector: '.d-flex',
			declarations: [{ property: 'display', value: 'flex', important: true }],
		} as const
		expect(collectCorrespondences({ ...INVENTORY_SAMPLE, nodes: [rule] }, system)).toEqual([
			{ bootstrap: 'd-flex', candidates: ['flex'] },
		])
		expect(collectCorrespondences({ ...INVENTORY_SAMPLE, nodes: [] }, system)).toEqual([])
		expect(
			collectCorrespondences(
				{
					...INVENTORY_SAMPLE,
					nodes: [
						{ ...rule, declarations: [{ property: '--control', value: 'flex', important: false }] },
					],
				},
				system,
			),
		).toEqual([])
		expect(
			collectCorrespondences(
				{
					...INVENTORY_SAMPLE,
					nodes: [
						{
							...rule,
							declarations: [{ property: 'display', value: 'var(--display)', important: false }],
						},
					],
				},
				system,
			),
		).toEqual([])
		expect(
			collectCorrespondences(
				{
					...INVENTORY_SAMPLE,
					nodes: [
						{
							...rule,
							declarations: [
								{ property: 'display', value: 'comparison-unknown', important: false },
							],
						},
					],
				},
				system,
			),
		).toEqual([])
		expect(
			collectCorrespondences(
				{
					...INVENTORY_SAMPLE,
					nodes: [
						{ kind: 'group', line: 1, name: 'media', params: '(min-width: 768px)', nodes: [rule] },
					],
				},
				system,
			),
		).toEqual([])
		expect(
			collectCorrespondences(
				{
					...INVENTORY_SAMPLE,
					nodes: [
						{ kind: 'group', line: 1, name: 'supports', params: '(display: grid)', nodes: [rule] },
					],
				},
				system,
			),
		).toEqual([])
		expect(
			collectCorrespondences(
				{
					...INVENTORY_SAMPLE,
					nodes: [
						rule,
						rule,
						{ ...rule, declarations: [{ property: 'display', value: 'block', important: false }] },
					],
				},
				system,
			),
		).toEqual([{ bootstrap: 'd-flex', candidates: ['block', 'flex'] }])
	})
	it('reads both committed tables and refuses malformed scratch tables', async () => {
		expect(readComparison().shared).toContain('collapse')
		expect((await readSimilar()).rows.length).toBeGreaterThan(0)
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const path = scratch.write('malformed.json', '{}')
			expect(() => readComparison(path)).toThrow('The comparison is malformed')
			await expect(readSimilar(path)).rejects.toThrow('The similar table is malformed')
		} finally {
			scratch.destroy()
		}
	})
	it.each(COMPARISON_BINDINGS)('refuses changed $package $field independently', (binding) => {
		const record = readComparison()
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const source = binding.package === 'bootstrap' ? record.bootstrap : record.tailwindcss
			const path = scratch.write(
				'binding.json',
				JSON.stringify({
					...record,
					[binding.package]: {
						...source,
						[binding.field]: binding.field === 'digest' ? '0'.repeat(64) : 'changed',
					},
				}),
			)
			expect(() => readComparison(path)).toThrow(binding.error)
		} finally {
			scratch.destroy()
		}
	})
})
import {
	collectUtilityClasses,
	compileUnexcluded,
	collectRecipeClasses,
	compileRecipe,
	readRecipe,
	RECIPE_INPUT,
} from './setupServer.js'

describe('compatibility recipe infrastructure', () => {
	it('reads only utilities selectors through nested conditions and removes the whole census with the layer', () => {
		const utilities =
			'@layer utilities { .flex { content: ".absent"; } @media (width > 1px) { .escaped\\:name {} } }'
		const outside = '@layer bootstrap { .planted {} } .outside {}'
		expect(collectUtilityClasses(outside + utilities + outside)).toEqual(['escaped:name', 'flex'])
		expect(
			collectUtilityClasses(
				'@layer utilities{.flex{}}@layer bootstrap{.planted{}}@layer utilities{.grid{}}',
			),
		).toEqual(['flex', 'grid'])
		expect(collectUtilityClasses(outside)).toEqual([])
		expect(collectUtilityClasses('')).toEqual([])
	})
	it('compiles the unexcluded face without the tuned sheet and retains collapse', async () => {
		const css = await compileUnexcluded(['collapse'])
		expect(css).toBe(
			await compileTailwind(`${LAYER_STATEMENT}\n@import 'tailwindcss';`, ['collapse']),
		)
		expect(collectUtilityClasses(css)).toEqual(['collapse'])
		expect(collectUtilityClasses(await compileRecipe(RECIPE_INPUT, ['collapse']))).toEqual([])
	})
	it('reads recipe selectors without counting declarations or directive strings', () => {
		expect(
			collectRecipeClasses(
				'@source not inline("btn"); @layer utilities { .flex, .escaped\\:name { content: ".absent"; width: 1.5px; } }',
			),
		).toEqual(['escaped:name', 'flex'])
		expect(collectRecipeClasses('.planted { color: red; }')).not.toEqual([])
	})
	it('loads a scratch compatibility sheet through the recipe import', async () => {
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			const sheet = scratch.write('sheet.css', '@source not inline("flex");')
			const css = await compileRecipe(RECIPE_INPUT, ['flex', 'px-8'], sheet)
			expect(collectRecipeClasses(css)).toEqual(['px-8'])
			scratch.write('sheet.css', '')
			expect(
				collectRecipeClasses(await compileRecipe(RECIPE_INPUT, ['flex', 'px-8'], sheet)),
			).toEqual(['flex', 'px-8'])
			await expect(
				compileRecipe(RECIPE_INPUT, [], resolve(scratch.path, 'missing.css')),
			).rejects.toThrow('ENOENT')
		} finally {
			scratch.destroy()
		}
	})
	it('refuses malformed recipes and each changed package or sheet identity', () => {
		const record = readRecipe()
		const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
		try {
			expect(readRecipe(scratch.write('valid.json', JSON.stringify(record)))).toEqual(record)
			expect(() => readRecipe(scratch.write('malformed.json', '{}'))).toThrow(
				'The Tailwind recipe is malformed',
			)
			for (const field of ['version', 'integrity', 'digest'] as const) {
				const path = scratch.write(
					`${field}.json`,
					JSON.stringify({
						...record,
						tailwindcss: { ...record.tailwindcss, [field]: '0'.repeat(64) },
					}),
				)
				expect(() => readRecipe(path)).toThrow(`Recipe Tailwind ${field} does not match`)
			}
			expect(() =>
				readRecipe(
					scratch.write('sheet.json', JSON.stringify({ ...record, sheet: '0'.repeat(64) })),
				),
			).toThrow('Recipe sheet digest does not match')
		} finally {
			scratch.destroy()
		}
	})
})
