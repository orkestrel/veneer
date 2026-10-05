import type { GuideModule } from '@orkestrel/guide'
import { GuideCommand } from '@orkestrel/guide/server'
import { readInventory } from '@orkestrel/test/server'
import { createVitest } from 'vitest/node'

const PATTERNS: readonly string[] = ['src/**/*.ts', 'tests/**/*.ts', 'guides/*.md', '*.md']
const FENCE_LANGUAGES: readonly string[] = Object.freeze(['sh', 'text', 'ts', 'css', 'scss'])
const EXAMPLE_LANGUAGE = 'ts'
const MODULES: Readonly<Record<string, GuideModule>> = Object.freeze({
	'@orkestrel/veneer': 'src/core',
	'@orkestrel/veneer/browser': 'src/browser',
	'@orkestrel/veneer/vue': 'src/vue',
})

await new GuideCommand({
	root: new URL('../', import.meta.url),
	patterns: PATTERNS,
	modules: MODULES,
	languages: FENCE_LANGUAGES,
	language: EXAMPLE_LANGUAGE,
	reader: readInventory,
	runner: createVitest,
}).execute(async ({ files, report, root, rows }) => {
	const { createGuide, findDrift } = await import('@orkestrel/guide')
	const { requireValue } = await import('@orkestrel/test')
	const { CLASS_NAMES, TOKEN_NAMES } = await import('@src/core')
	const { describe, expect, it } = await import('vitest')
	const { resolve } = await import('node:path')
	const { createScratch } = await import('@orkestrel/test/server')
	const {
		LAYER_STATEMENT,
		measureTokenGamut,
		readPaletteRecord,
		readTokenRecord,
		readCaseCitations,
		filterUnresolvedCases,
		describeUnresolvedCases,
	} = await import('./setup.js')
	const {
		RECIPE_INPUT,
		WORKSPACE_ROOT,
		compileRecipe,
		compileSass,
		compileTailwind,
		readCaseTitles,
	} = await import('./setupServer.js')
	const { default: tokenFixture } = await import('./fixtures/tailwindcss/tokens.json')
	const { default: paletteFixture } = await import('./fixtures/tailwindcss/palette.json')

	describe('guides', () => {
		it('resolves every cited case span to a test title', () => {
			const citations = readCaseCitations(requireValue(files['guides/veneer.md']))
			const { titles, excluded, todo } = readCaseTitles()
			const unresolved = filterUnresolvedCases(citations, titles)
			const message = describeUnresolvedCases(unresolved)
			console.info(
				JSON.stringify({
					spans: citations.length,
					titles: titles.length,
					resolved: citations.length - unresolved.length,
					excluded: excluded.length,
					todo: todo.length,
				}),
			)
			expect(citations.length).toBeGreaterThan(0)
			expect(citations).toContainEqual(
				expect.objectContaining({
					span: 'partitions shared names, pins raw-composition incompatibility, and gives utilities to Tailwind and components to Bootstrap',
					rule: 'column',
				}),
			)
			expect(citations).toContainEqual(
				expect.objectContaining({
					span: 'places every registered state and writes the variant artifact',
					rule: 'word',
				}),
			)
			expect(new Set(citations.map(({ rule }) => rule))).toEqual(new Set(['word', 'column']))
			expect(titles.length).toBeGreaterThan(0)
			expect(unresolved, message).toEqual([])
		})

		it('indexes every manifest input', () => {
			expect(root.length).toBeGreaterThan(0)
			expect(report.input).toEqual([])
			expect(rows.length).toBeGreaterThan(0)
		})

		it('keeps direct, barrel, and documented surfaces aligned', () => {
			expect(report.surface).toEqual([])
		})

		it('carries every required section', () => {
			expect(report.sections).toEqual([])
		})

		it('documents every behavioural declaration and exact named class contract', () => {
			expect(report.declarations).toEqual([])
		})

		it('resolves every relative link to a real file', () => {
			expect(report.links).toEqual([])
		})

		it('links a non-vacuous test population', () => {
			expect(report.tests).toEqual([])
		})

		it('uses only admitted fence languages', () => {
			expect(report.fences).toEqual([])
		})

		it('carries an example fence in the configured language', () => {
			expect(report.examples.fences).toEqual([])
		})

		it('imports only real exports in its code fences', () => {
			expect(report.imports).toEqual([])
		})

		it('keeps every compared summary and example equal to its source', () => {
			expect(report.drift).toEqual([])
			for (const { guide, source } of rows) expect(findDrift(guide, source)).toEqual([])
		})

		it('opens the README with the guide tagline', () => {
			expect(report.pitch).toEqual([])
			const readme = createGuide(requireValue(files['README.md']))
			const documented = requireValue(rows.find(({ entry }) => entry.spec === 'guides/veneer.md'))
			expect(readme.tagline()).toBe(documented.guide.tagline())
		})
	})

	describe('guide examples', () => {
		it('pins the Bootstrap boot fence to its browser transcription', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const fence = /### Boot a Bootstrap page\r?\n[\s\S]*?```ts\r?\n([\s\S]*?)\r?\n```/u.exec(
				guide,
			)
			const source = requireValue(files['tests/src/browser/factories.test.ts'])
			const transcription =
				/it\('executes the Bootstrap boot guide fence', \(\) => \{\r?\n([\s\S]*?)\r?\n\t\texpect/u.exec(
					source,
				)
			const body = requireValue(transcription?.[1]).replaceAll('\r\n', '\n').replace(/^\t\t/gmu, '')
			expect(requireValue(fence?.[1]).replaceAll('\r\n', '\n')).toBe(
				"import { createVeneer, createBootstrapPlugins } from '@orkestrel/veneer/browser'\n\n" +
					body,
			)
		})
		it('pins the Tailwind recipe fence to the compiler input', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const fence = /### Load real Tailwind\r?\n[\s\S]*?```css\r?\n([\s\S]*?)\r?\n```/u.exec(guide)
			expect(requireValue(fence?.[1]).replaceAll('\r\n', '\n')).toBe(RECIPE_INPUT)
		})
		it('pins the guide token table to the token record', () => {
			const record = readTokenRecord(tokenFixture)
			const roles = Map.groupBy(
				record.palette.filter(({ token }) => token !== ''),
				({ origin }) =>
					'--bs-' +
					requireValue(/^(?:base|step)\((?:light:|dark:)?([a-z0-9-]+)\)$/u.exec(origin)?.[1]),
			)
			const expected = [
				...[...roles]
					.toSorted(([first], [second]) => (first < second ? -1 : 1))
					.map(([name, members]) => {
						const ordered = members.toSorted(
							(first, second) =>
								Number(first.origin.includes('(dark:')) - Number(second.origin.includes('(dark:')),
						)
						const light = ordered.find(({ origin }) => !origin.includes('(dark:'))
						const dark = ordered.find(({ origin }) => !origin.includes('(light:'))
						return [
							`\`${name}\``,
							[...new Set(ordered.map(({ token }) => `\`${token}\``))].join(', '),
							light === undefined ? '—' : `\`${light.light}\``,
							dark === undefined ? '—' : `\`${dark.dark}\``,
							ordered.map(({ origin }) => `\`${origin}\``).join(', '),
						]
					}),
				...record.scale.map(({ role, token, value, literal }) => [
					`\`${role}\``,
					`\`${requireValue(token)}\``,
					`\`${value}\``,
					`\`${value}\``,
					`\`${literal}\``,
				]),
			]
			const lines = requireValue(files['guides/veneer.md']).split(/\r?\n/u)
			const header =
				/^\|\s*Bootstrap\s*\|\s*Tailwind token\s*\|\s*Light\s*\|\s*Dark\s*\|\s*Origin\s*\|$/u
			expect(lines.filter((line) => header.test(line))).toHaveLength(1)
			const start = lines.findIndex((line) => header.test(line)) + 2
			expect(lines[start - 1]).toMatch(/^\|(?:\s*-+\s*\|){5}$/u)
			const [live, planted, removed] = [
				lines,
				lines.toSpliced(
					start,
					0,
					'| `--bs-planted` | `--color-planted` | `#123456` | `#123456` | `base(planted)` |',
				),
				lines.toSpliced(start, 1),
			].map((source) =>
				source
					.slice(start, start + source.slice(start).findIndex((line) => !line.startsWith('|')))
					.map((line) =>
						line
							.split('|')
							.slice(1, -1)
							.map((cell) => cell.trim()),
					),
			)
			expect(live).toEqual(expected)
			expect(live).toHaveLength(67)
			expect(planted).not.toEqual(expected)
			expect(removed).not.toEqual(expected)
		})
		it('reaches the sheet from a consumer theme through font, radius, and shadow references and never through a color', async () => {
			const theme =
				"@theme { --font-sans: 'Harbor Sans', sans-serif; --radius-md: 0.75rem; --shadow-md: 0 2px 8px rgb(1 2 3 / 0.4); --color-blue-600: #ff0000; }"
			const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
			try {
				const sheet = scratch.write('tailwindcss.css', compileSass('src/tailwindcss/index.scss'))
				const [themed, prefixed] = await Promise.all(
					[
						RECIPE_INPUT,
						RECIPE_INPUT.replace("@import 'tailwindcss';", "@import 'tailwindcss' prefix(tw);"),
					].map((input) => compileRecipe(`${input}\n${theme}`, ['btn-primary'], sheet)),
				)
				for (const declaration of [
					"--font-sans: 'Harbor Sans', sans-serif;",
					'--radius-md: 0.75rem;',
					'--shadow-md: 0 2px 8px rgb(1 2 3 / 0.4);',
					'--bs-font-sans-serif: var(--font-sans,',
					'--bs-border-radius: var(--radius-md, 0.375rem);',
					'--bs-box-shadow: var(--shadow-md,',
					'--bs-btn-bg: #155dfc;',
				])
					expect(themed).toContain(declaration)
				expect(themed).not.toContain('var(--color-blue-600')
				expect(themed).not.toMatch(/var\(--color-/u)
				expect(themed).not.toContain('#ff0000')
				expect(prefixed).toContain("--tw-font-sans: 'Harbor Sans', sans-serif;")
				expect(prefixed).toContain('--bs-font-sans-serif: var(--font-sans,')
				expect(prefixed).not.toMatch(/^\s*--(?:font-sans|radius-md|shadow-md):/mu)
			} finally {
				scratch.destroy()
			}
		})
		it('reads seven hue bases outside sRGB and the farthest clip on yellow-500', () => {
			const raws = new Map(
				readPaletteRecord(paletteFixture).rows.map(({ name, raw }) => [name, raw]),
			)
			const readings = readTokenRecord(tokenFixture)
				.palette.filter(({ origin }) => /^base\((?!gray|black|white)[a-z]+\)$/u.test(origin))
				.map(({ token }) => ({ token, ...measureTokenGamut(requireValue(raws.get(token))) }))
			expect(readings).toHaveLength(10)
			expect(
				readings
					.filter(({ outside }) => outside)
					.map(({ token }) => token)
					.toSorted(),
			).toEqual([
				'--color-cyan-500',
				'--color-green-700',
				'--color-orange-400',
				'--color-pink-600',
				'--color-red-600',
				'--color-teal-400',
				'--color-yellow-500',
			])
			const farthest = requireValue(
				readings.toSorted((first, second) => second.distance - first.distance)[0],
			)
			expect(farthest.token).toBe('--color-yellow-500')
			expect(farthest.distance.toFixed(4)).toBe('0.0225')
		})
		it('compiles the dark variant fence onto the Bootstrap color mode attribute', async () => {
			const guide = requireValue(files['guides/veneer.md'])
			const fence = /### Color mode limit\r?\n[\s\S]*?```css\r?\n([\s\S]*?)\r?\n```/u.exec(guide)
			const line = requireValue(fence?.[1]).replaceAll('\r\n', '\n')
			expect(line).toBe(
				'@custom-variant dark (&:where([data-bs-theme=dark], [data-bs-theme=dark] *));',
			)
			const [variant, plain] = await Promise.all(
				[`\n${line}`, ''].map((addition) =>
					compileTailwind(`${LAYER_STATEMENT}\n@import 'tailwindcss';${addition}`, [
						'dark:bg-black',
					]),
				),
			)
			expect(variant).toContain(
				'.dark\\:bg-black:where([data-bs-theme=dark], [data-bs-theme=dark] *) {',
			)
			expect(variant).not.toContain('prefers-color-scheme')
			expect(plain).toContain('@media (prefers-color-scheme: dark) {\n    .dark\\:bg-black {')
			expect(plain).not.toContain('[data-bs-theme=dark]')
		})
		it('reads the registry names claimed by the flagship fence', () => {
			expect(TOKEN_NAMES.bootstrap.primary.base).toBe('--bs-primary')
			expect(TOKEN_NAMES.bootstrap.primary.bg.subtle).toBe('--bs-primary-bg-subtle')
			expect(TOKEN_NAMES.bootstrap.btn.padding.x).toBe('--bs-btn-padding-x')
		})

		it('reads the class names claimed by the class fence', () => {
			expect(CLASS_NAMES.bootstrap.components.btn.base).toBe('btn')
			expect(CLASS_NAMES.bootstrap.components.btn.primary).toBe('btn-primary')
			expect(CLASS_NAMES.bootstrap.utilities.d.md.none).toBe('d-md-none')
			expect(CLASS_NAMES.bootstrap.modifiers.bg.opacity['50']).toBe('bg-opacity-50')
			expect(CLASS_NAMES.bootstrap.composables.show).toBe('show')
			expect(CLASS_NAMES.bootstrap.utilities.lh.base.base).toBe('lh-base')
		})
	})
})
