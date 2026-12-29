import type { GuideModule } from '@orkestrel/guide'
import type * as Browser from '@src/browser'
import { GuideCommand } from '@orkestrel/guide/server'
import { readInventory } from '@orkestrel/test/server'
import { basename, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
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
	const { createGuide, createSourceManager, extractFenceImports, findDrift, findMissing } =
		await import('@orkestrel/guide')
	const { requireValue } = await import('@orkestrel/test')
	const { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES, VENEER_ERROR_CODES } =
		await import('@src/core')
	const { computeDragSlot } = await import('@src/browser')
	const { default: maps } = await import('./fixtures/bootstrap/maps.json')
	const { default: modules } = await import('./fixtures/styles/modules.json')
	const { default: consumer } = await import('./fixtures/browser/consumer.json')
	const browser = await import('@src/browser')
	const { describe, expect, expectTypeOf, it } = await import('vitest')
	const {
		collectEngineCommands,
		collectEventRegistries,
		collectLeaves,
		collectSkillCells,
		collectSkillNames,
		countSkillCells,
		describeUnresolvedCases,
		filterUnresolvedCases,
		inspectSkillCitations,
		matchesSkillName,
		readCaseCitations,
		readSkillCards,
		readSkillCommands,
		readSkillDefaults,
		readSkillEvents,
		readSkillFences,
		readSkillHeadings,
		readSkillLayers,
		readSkillRoutes,
		readSkillSpans,
		readSkillTables,
		readSkillVeto,
		resolveSkillDefault,
		scanOptionDefaults,
		scanSelectionLayers,
		SKILL_DEFAULTS,
		SKILL_EXCEPTIONS,
		SKILL_NAME_KINDS,
		SKILL_SECTIONS,
	} = await import('./setup.js')
	const {
		createWorkspaceScratch,
		readCaseTitles,
		compilePublicSass,
		collectEventEmissions,
		collectOptionDefaults,
		collectSkillSymbols,
		readSkill,
		renderSkillSymbol,
		roundTrip,
		WORKSPACE_ROOT,
	} = await import('./setupServer.js')
	const { readNativeDiagnostics } = await import('./setupPolicy.js')

	const entries = createSourceManager({ files, modules: MODULES })
	const skill = readSkill(WORKSPACE_ROOT)
	const cards = Object.entries(skill).flatMap(([path, text]) => readSkillCards(path, text))
	const selection = readSkillTables(requireValue(skill['references/selection.md']))
		.flat()
		.filter(({ Task }) => Task !== undefined)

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
					span: 'places every registered state and writes the variant artifact',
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
		}, 60_000)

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
			const fences = [
				...Object.entries(skill),
				// Control: a name the entry lacks, beside one it exports and a package outside the map.
				[
					'planted.md',
					"```ts\nimport { createVeneer, createVeneerMood } from '@orkestrel/veneer/browser'\nimport { createForm } from '@orkestrel/form'\n```\n",
				] as const,
			].flatMap(([path, text]) =>
				readSkillFences(text)
					.filter(({ language }) => language === EXAMPLE_LANGUAGE)
					.map(({ code }) => [path, extractFenceImports(code)] as const),
			)
			expect(fences.length).toBeGreaterThan(1)
			expect(
				fences.flatMap(([path, imports]) =>
					imports.flatMap(({ specifier, names }) => {
						const exported = entries
							.source(specifier)
							?.surface()
							.map(({ name }) => name)
						return findMissing(names, exported ?? names).map((name) => `${path} ${name}`)
					}),
				),
			).toEqual(['planted.md createVeneerMood'])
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
		it('documents every collaborator getter with its readonly interface contract', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const section = requireValue(
				/### Collaborator properties\r?\n([\s\S]*?)\r?\n## /u.exec(guide)?.[1],
			)
			const documented = Array.from(
				section.matchAll(/^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gmu),
				(match) => [match[1], match[2], requireValue(match[3]).replaceAll('\\|', '|')],
			)
			expect(documented).toEqual(consumer.getters)
			expectTypeOf<
				Pick<Browser.BootstrapModalInterface, 'backdrop' | 'trap' | 'lock'>
			>().toEqualTypeOf<{
				readonly backdrop: Browser.BootstrapBackdropInterface
				readonly trap: Browser.BootstrapTrapInterface
				readonly lock: Browser.BootstrapLockInterface
			}>()
			expectTypeOf<
				Pick<Browser.BootstrapOffcanvasInterface, 'backdrop' | 'trap' | 'lock'>
			>().toEqualTypeOf<Pick<Browser.BootstrapModalInterface, 'backdrop' | 'trap' | 'lock'>>()
			expectTypeOf<Pick<Browser.BootstrapDropdownInterface, 'position'>>().toEqualTypeOf<{
				readonly position: Browser.BootstrapPlacementInterface | undefined
			}>()
			expectTypeOf<Pick<Browser.BootstrapTooltipInterface, 'position' | 'hold'>>().toEqualTypeOf<{
				readonly position: Browser.BootstrapPlacementInterface | undefined
				readonly hold: Browser.VeneerHoldInterface
			}>()
			expectTypeOf<Pick<Browser.BootstrapPopoverInterface, 'position' | 'hold'>>().toEqualTypeOf<
				Pick<Browser.BootstrapTooltipInterface, 'position' | 'hold'>
			>()
			expectTypeOf<Pick<Browser.BootstrapCarouselInterface, 'swipe' | 'hold'>>().toEqualTypeOf<{
				readonly swipe: Browser.BootstrapSwipeInterface | undefined
				readonly hold: Browser.VeneerHoldInterface
			}>()
			expectTypeOf<Pick<Browser.BootstrapCollapseInterface, 'hold'>>().toEqualTypeOf<{
				readonly hold: Browser.VeneerHoldInterface
			}>()
			expectTypeOf<Pick<Browser.BootstrapTabInterface, 'hold'>>().toEqualTypeOf<
				Pick<Browser.BootstrapCollapseInterface, 'hold'>
			>()
			expectTypeOf<Pick<Browser.BootstrapSwipeInterface, 'hold'>>().toEqualTypeOf<
				Pick<Browser.BootstrapCollapseInterface, 'hold'>
			>()
			expectTypeOf<Pick<Browser.BootstrapLockInterface, 'hold'>>().toEqualTypeOf<
				Pick<Browser.BootstrapCollapseInterface, 'hold'>
			>()
			expectTypeOf<Pick<Browser.BootstrapToastInterface, 'hold'>>().toEqualTypeOf<
				Pick<Browser.BootstrapCollapseInterface, 'hold'>
			>()
			expectTypeOf<Pick<Browser.VeneerAutocompleteInterface, 'choices'>>().toEqualTypeOf<{
				readonly choices: Browser.VeneerListboxInterface | undefined
			}>()
			expectTypeOf<Pick<Browser.VeneerComboboxInterface, 'choices'>>().toEqualTypeOf<
				Pick<Browser.VeneerAutocompleteInterface, 'choices'>
			>()
			expectTypeOf<Pick<Browser.VeneerPaletteInterface, 'choices'>>().toEqualTypeOf<
				Pick<Browser.VeneerAutocompleteInterface, 'choices'>
			>()
			expectTypeOf<Pick<Browser.VeneerTaggerInterface, 'choices'>>().toEqualTypeOf<
				Pick<Browser.VeneerAutocompleteInterface, 'choices'>
			>()
			expectTypeOf<Pick<Browser.VeneerFollowInterface, 'hold'>>().toEqualTypeOf<
				Pick<Browser.BootstrapCollapseInterface, 'hold'>
			>()
			expectTypeOf<Pick<Browser.VeneerConfirmInterface, 'hold'>>().toEqualTypeOf<{
				readonly hold: Browser.VeneerHoldInterface | undefined
			}>()
			expectTypeOf<
				Pick<Browser.VeneerToasterInterface, 'hold' | 'room' | 'toasts' | 'holds' | 'swipes'>
			>().toEqualTypeOf<{
				readonly hold: Browser.VeneerHoldInterface
				readonly room: Browser.VeneerHoldInterface
				readonly toasts: ReadonlyMap<HTMLElement, Browser.BootstrapToastInterface>
				readonly holds: ReadonlyMap<HTMLElement, Browser.VeneerHoldInterface>
				readonly swipes: ReadonlyMap<HTMLElement, Browser.BootstrapSwipeInterface>
			}>()
			expectTypeOf<Pick<Browser.VeneerCopierInterface, 'alerts' | 'buttons'>>().toEqualTypeOf<{
				readonly alerts: ReadonlyMap<HTMLOutputElement, Browser.VeneerHoldInterface>
				readonly buttons: ReadonlyMap<HTMLButtonElement, Browser.VeneerHoldInterface>
			}>()
			expectTypeOf<Pick<Browser.VeneerTableInterface, 'collapses'>>().toEqualTypeOf<{
				readonly collapses: ReadonlyMap<HTMLElement, Browser.BootstrapCollapseInterface>
			}>()
		})

		it('documents the interface-typed Bootstrap plugin factories', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const section = requireValue(
				/### Compose browser plugins\r?\n([\s\S]*?)\r?\n### /u.exec(guide)?.[1],
			)
			const documented = Array.from(
				section.matchAll(/^\|\s*`(createBootstrap\w+Plugin)`\s*\|\s*`([^`]+)`\s*\|/gmu),
				(match) => [match[1], match[2]],
			)
			const expected = consumer.plugins.map((name) => [
				`createBootstrap${name}Plugin`,
				`PluginInterface<Bootstrap${name}Interface>`,
			])
			expect(documented).toEqual(expected)
			expectTypeOf(browser.createBootstrapAlertPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapAlertInterface>
			>()
			expectTypeOf(browser.createBootstrapButtonPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapButtonInterface>
			>()
			expectTypeOf(browser.createBootstrapCarouselPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapCarouselInterface>
			>()
			expectTypeOf(browser.createBootstrapCollapsePlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapCollapseInterface>
			>()
			expectTypeOf(browser.createBootstrapDropdownPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapDropdownInterface>
			>()
			expectTypeOf(browser.createBootstrapModalPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapModalInterface>
			>()
			expectTypeOf(browser.createBootstrapOffcanvasPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapOffcanvasInterface>
			>()
			expectTypeOf(browser.createBootstrapPopoverPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapPopoverInterface>
			>()
			expectTypeOf(browser.createBootstrapScrollspyPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapScrollspyInterface>
			>()
			expectTypeOf(browser.createBootstrapTabPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapTabInterface>
			>()
			expectTypeOf(browser.createBootstrapToastPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapToastInterface>
			>()
			expectTypeOf(browser.createBootstrapTooltipPlugin).returns.toEqualTypeOf<
				Browser.PluginInterface<Browser.BootstrapTooltipInterface>
			>()
		})

		it('documents every Sass module side effect and executes its package import fence', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const section = requireValue(/## Sass modules\r?\n([\s\S]*?)\r?\n## /u.exec(guide)?.[1])
			const callables = Array.from(
				section.matchAll(
					/The `([^`]+)` module exports the ([\s\S]+?) (functions|mixins)\.(?: Its mixins are ([\s\S]+?)\.)?/gu,
				),
				(match) => ({
					route: match[1],
					functions: Array.from(
						(match[3] === 'functions' ? requireValue(match[2]) : '').matchAll(/`([^`]+)`/gu),
						(name) => name[1],
					).sort(),
					mixins: Array.from(
						(match[3] === 'mixins' ? requireValue(match[2]) : (match[4] ?? '')).matchAll(
							/`([^`]+)`/gu,
						),
						(name) => name[1],
					).sort(),
				}),
			)
			const documented = Array.from(
				section.matchAll(/^\|\s*`@orkestrel\/veneer\/([^`]+)`\s*\|\s*([^|]+)\|\s*([^|]+)\|/gmu),
				(match) => ({
					route: match[1],
					emits: match[2]?.trim() !== 'None',
					variables: Array.from(
						requireValue(match[3]).matchAll(/`\$([^`]+)`/gu),
						(name) => name[1],
					).sort(),
					functions: callables.find(({ route }) => route === match[1])?.functions ?? [],
					mixins: callables.find(({ route }) => route === match[1])?.mixins ?? [],
				}),
			)
			expect(documented).toEqual(
				modules.map(({ route, emits, variables, functions, mixins }) => ({
					route,
					emits,
					variables: [...variables].sort(),
					functions: [...functions].sort(),
					mixins: [...mixins].sort(),
				})),
			)
			const fence = requireValue(/```scss\r?\n([\s\S]*?)\r?\n```/u.exec(section)?.[1])
			expect(roundTrip(compilePublicSass(fence))).toBe(
				roundTrip('.custom-meter { background: var(--bs-success); }'),
			)
		})

		it('resolves the grouped slot fence after excluding every source member', () => {
			expect(
				computeDragSlot({
					boxes: [
						{ top: 0, left: 0, width: 80, height: 40 },
						{ top: 60, left: 0, width: 80, height: 40 },
						{ top: 120, left: 0, width: 80, height: 40 },
						{ top: 180, left: 0, width: 80, height: 40 },
					],
					point: { x: 10, y: 230 },
					axis: { horizontal: false, reversed: false },
					sources: [0, 2],
				}),
			).toEqual({ index: 2, edge: 'bottom' })
		})

		it('refuses invalid source indexes and leaves complete-order no-ops to Drag', () => {
			const boxes = [
				{ top: 0, left: 0, width: 80, height: 40 },
				{ top: 60, left: 0, width: 80, height: 40 },
			]
			for (const sources of [[0, 0], [0.5], [-1], [2]]) {
				expect(
					computeDragSlot({
						boxes,
						point: { x: 10, y: 0 },
						axis: { horizontal: false, reversed: false },
						sources,
					}),
				).toBeUndefined()
			}
			expect(
				computeDragSlot({
					boxes,
					point: { x: 10, y: 0 },
					axis: { horizontal: false, reversed: false },
					sources: [0],
				}),
			).toEqual({ index: 0, edge: 'top' })
			expect(
				computeDragSlot({
					boxes,
					point: { x: 10, y: 110 },
					axis: { horizontal: false, reversed: false },
					sources: [],
				}),
			).toEqual({ index: 2, edge: 'bottom' })
		})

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

	describe('guide claims', () => {
		it('names every error the copier reports in the veneer guide copier result row', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const source = requireValue(files['src/browser/VeneerCopier.ts'])
			const row = requireValue(/^\| `result\.vn\.copier` .*$/mu.exec(guide)?.[0])
			const names = [...source.matchAll(/'(\w+Error)',?\s*\)/gu)].map((match) => match[1])
			expect(names.toSorted()).toEqual(['NotAllowedError', 'NotSupportedError', 'UnknownError'])
			expect(row).toContain('`NotAllowedError`')
			expect(row).toContain('`NotSupportedError`')
			expect(row).toContain('`UnknownError`')
			expect(row).not.toContain('only on rejection')
		})

		it('names each drag engine with one term in the sortable section', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const section = requireValue(/\n### Sortable list\r?\n([\s\S]*?)\r?\n### /u.exec(guide)?.[1])
			const paragraphs = section
				.split(/\r?\n\r?\n/u)
				.map((paragraph) => paragraph.replace(/\s+/gu, ' ').trim())
			const native = requireValue(
				paragraphs.find(
					(paragraph) =>
						paragraph.includes('transfer effects') && paragraph.includes('native dragging'),
				),
			)
			expect(native).toMatch(/^The native path /u)
			expect(paragraphs.join(' ').replaceAll('single-pointer path', '')).not.toMatch(
				/pointer path/iu,
			)
			expect(paragraphs.join(' ')).toMatch(/touch and pen path/iu)
		})

		it('lists every theme-color key as a sortable variant class in map order', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const expected = maps['theme-colors'].keys.map((key) => 'drag-' + key)
			const planted = guide.replace(
				/^(\| `drag-dark` .*\r?\n)/mu,
				'$1| `drag-harbor` | `modifiers` | `var(--planted-harbor)` |\n',
			)
			expect(planted).not.toBe(guide)
			const [listed, control] = [guide, planted].map((text) => {
				const section = requireValue(/\n## Styles sheet\r?\n([\s\S]*?)\r?\n## /u.exec(text)?.[1])
				const table = requireValue(
					/^\| Class +\|[^\n]*\r?\n\|[\s:|-]+\|\r?\n((?:\|[^\n]*(?:\r?\n|$))+)/mu.exec(
						section,
					)?.[1],
				)
				return table
					.trim()
					.split(/\r?\n/u)
					.map((row) => requireValue(/^\| `([^`]+)` /u.exec(row)?.[1]))
			})
			expect(listed).toEqual(expected)
			expect(control).not.toEqual(expected)
		})

		it('lists every small viewport height class in map order', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const expected = Object.entries(CLASS_NAMES.veneer.utilities.svh).flatMap(([key, name]) =>
				typeof name === 'string' ? [[name, 'utilities', key + 'svh']] : [],
			)
			const planted = guide.replace(
				/^(\| `svh-100` .*\r?\n)/mu,
				'$1| `svh-90` | `utilities` | `90svh` |\n',
			)
			expect(planted).not.toBe(guide)
			const [listed, control] = [guide, planted].map((text) => {
				const section = requireValue(
					/\n### Viewport heights\r?\n([\s\S]*?)\r?\n### /u.exec(text)?.[1],
				)
				const table = requireValue(
					/^\| Class +\|[^\n]*\r?\n\|[\s:|-]+\|\r?\n((?:\|[^\n]*(?:\r?\n|$))+)/mu.exec(
						section,
					)?.[1],
				)
				return table
					.trim()
					.split(/\r?\n/u)
					.map((row) => {
						const cells = requireValue(/^\| `([^`]+)` +\| `([^`]+)` +\| `([^`]+)` +\|/u.exec(row))
						return cells.slice(1, 4)
					})
			})
			expect(listed).toEqual(expected)
			expect(control).not.toEqual(expected)
		})

		it('lists every responsive small viewport height class in registry order', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const expected = Object.entries(CLASS_NAMES.veneer.utilities.svh).flatMap(([key, group]) =>
				typeof group === 'string'
					? []
					: Object.entries(group).map(([size, name]) => [name, 'utilities', key, size + 'svh']),
			)
			const planted = guide.replace(
				/^(\| `svh-xxl-100` .*\r?\n)/mu,
				'$1| `svh-xxl-90` | `utilities` | `xxl` | `90svh` |\n',
			)
			expect(planted).not.toBe(guide)
			const [listed, control] = [guide, planted].map((text) => {
				const section = requireValue(
					/\n### Viewport heights\r?\n([\s\S]*?)\r?\n### /u.exec(text)?.[1],
				)
				const table = requireValue(
					/^\| Class +\| Layer +\| Breakpoint +\| Sets `height` to +\|\r?\n\|[\s:|-]+\|\r?\n((?:\|[^\n]*(?:\r?\n|$))+)/mu.exec(
						section,
					)?.[1],
				)
				return table
					.trim()
					.split(/\r?\n/u)
					.map((row) => {
						const cells = requireValue(
							/^\| `([^`]+)` +\| `([^`]+)` +\| `([^`]+)` +\| `([^`]+)` +\|/u.exec(row),
						)
						return cells.slice(1, 5)
					})
			})
			expect(listed).toEqual(expected)
			expect(control).not.toEqual(expected)
		})

		it('lists every responsive overflow class in registry order', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const expected = Object.entries(CLASS_NAMES.veneer.utilities.overflow).flatMap(
				([key, group]) => [
					...Object.entries(group).flatMap(([value, name]) =>
						typeof name === 'string' ? [[name, 'utilities', key, 'overflow: ' + value]] : [],
					),
					...(['x', 'y'] as const).flatMap((axis) =>
						Object.entries(group[axis]).map(([value, name]) => [
							name,
							'utilities',
							key,
							'overflow-' + axis + ': ' + value,
						]),
					),
				],
			)
			const planted = guide.replace(
				/^(\| `overflow-y-xxl-visible` .*\r?\n)/mu,
				'$1| `overflow-y-xxl-clip` | `utilities` | `xxl` | `overflow-y: clip` |\n',
			)
			expect(planted).not.toBe(guide)
			const [listed, control] = [guide, planted].map((text) => {
				const section = requireValue(
					/\n### Viewport heights\r?\n([\s\S]*?)\r?\n### /u.exec(text)?.[1],
				)
				const table = requireValue(
					/^\| Class +\| Layer +\| Breakpoint +\| Declaration +\|\r?\n\|[\s:|-]+\|\r?\n((?:\|[^\n]*(?:\r?\n|$))+)/mu.exec(
						section,
					)?.[1],
				)
				return table
					.trim()
					.split(/\r?\n/u)
					.map((row) => {
						const cells = requireValue(
							/^\| `([^`]+)` +\| `([^`]+)` +\| `([^`]+)` +\| `([^`]+)` +\|/u.exec(row),
						)
						return cells.slice(1, 5)
					})
			})
			expect(listed).toEqual(expected)
			expect(control).not.toEqual(expected)
		})

		it('lists every styles partial in its folder layer both ways, beside planted rows', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const folders = [
				'elements',
				'components',
				'surfaces',
				'composables',
				'modifiers',
				'utilities',
			]
			const expected = Object.keys(
				readInventory(
					new URL('../', import.meta.url),
					folders.map((folder) => 'src/styles/' + folder),
					{ extensions: ['.scss'] },
				),
			)
				.map((path) => path.slice('src/styles/'.length))
				.filter((partial) => !partial.endsWith('/_index.scss'))
				.map((partial) => [partial, partial.slice(0, partial.indexOf('/'))])
				.sort()
			const plants = [
				guide.replace(
					/^(\| `surfaces\/_follow\.scss` .*\r?\n)/mu,
					'$1| `surfaces/_planted.scss` | `surfaces` | Planted |\n',
				),
				guide.replace(/^\| `surfaces\/_follow\.scss` .*\r?\n/mu, ''),
				guide.replace(
					/^\| `modifiers\/_drag\.scss`( +)\| `modifiers` /mu,
					'| `modifiers/_drag.scss`$1| `composables` ',
				),
			]
			for (const plant of plants) expect(plant).not.toBe(guide)
			const [listed, ...controls] = [guide, ...plants].map((text) => {
				const section = requireValue(/\n## Styles sheet\r?\n([\s\S]*?)\r?\n## /u.exec(text)?.[1])
				const table = requireValue(
					/^The sheet holds the following partials:\r?\n\r?\n\| Partial +\| Layer +\| Rules +\|\r?\n\|[\s:|-]+\|\r?\n((?:\|[^\n]*(?:\r?\n|$))+)/mu.exec(
						section,
					)?.[1],
				)
				return table
					.trim()
					.split(/\r?\n/u)
					.map((row) => requireValue(/^\| `([^`]+)` +\| `([^`]+)` +\|/u.exec(row)).slice(1, 3))
					.sort()
			})
			expect(expected.length).toBeGreaterThan(0)
			expect(listed).toEqual(expected)
			for (const control of controls) expect(control).not.toEqual(expected)
		})

		it('calls no blocking dialog: no alert, confirm, or prompt in the script or markup the showcase runs', () => {
			const sources = Object.keys(
				readInventory(WORKSPACE_ROOT, ['app', 'src'], { extensions: ['.ts'] }),
			)
			expect(sources).toEqual(
				expect.arrayContaining([
					'app/browser/main.ts',
					'app/browser/Showcase.ts',
					'src/browser/index.ts',
				]),
			)
			const scratch = createWorkspaceScratch()
			try {
				// The linter's own rule reads every call through the parser: a bare call, and one through
				// `window` or `globalThis`, where a method of the same name on another object is not one.
				scratch.write(
					'.oxlintrc.json',
					JSON.stringify({ categories: { correctness: 'off' }, rules: { 'no-alert': 'error' } }),
				)
				// Control: a planted module makes each call a page could, linted in the same run.
				const planted = scratch.write(
					'planted.ts',
					"alert('Saved')\nglobalThis.confirm('Delete?')\nwindow.prompt('Name')\nconst notice = { alert() {} }\nnotice.alert()\n",
				)
				const calls = readNativeDiagnostics(scratch.path, [
					planted,
					...sources.map((path) => resolve(WORKSPACE_ROOT, path)),
				])
					.filter(({ code }) => code === 'eslint(no-alert)')
					.map(({ filename }) => (typeof filename === 'string' ? basename(filename) : ''))
				expect(calls).toStrictEqual(['planted.ts', 'planted.ts', 'planted.ts'])
			} finally {
				scratch.destroy()
			}
			// The markup runs no script of its own: no inline script and no inline event handler.
			const markup: ReadonlyArray<readonly [string, string]> = [
				...Object.entries(readInventory(WORKSPACE_ROOT, ['app'], { extensions: ['.html'] })),
				// Control: a planted handler that confirms.
				['planted.html', '<button type="button" onclick="confirm()">Delete</button>'],
			]
			expect(markup.length).toBeGreaterThan(100)
			expect(
				markup
					.filter(([, text]) => /<script\b(?![^>]*\bsrc=)|\son[a-z]+\s*=/iu.test(text))
					.map(([path]) => path),
			).toStrictEqual(['planted.html'])
		})
	})

	describe('enterprise-veneer skill', () => {
		it('routes a task to every reference of the enterprise-veneer skill from its Load table, beside a planted file', () => {
			const routes = readSkillRoutes(requireValue(skill['SKILL.md']))
			expect(routes.filter((file) => skill[file] === undefined)).toEqual([])
			// The main file holds the table, so it is the one file that no row names.
			expect(
				[...Object.keys(skill), 'references/planted.md'].filter((file) => !routes.includes(file)),
			).toEqual(['SKILL.md', 'references/planted.md'])
		})

		it('holds the symbol of every icon that a card or a fence names, as Bootstrap Icons draws it', () => {
			const { 'references/symbols.md': symbols, ...rest } = skill
			const names = collectSkillSymbols(rest)
			// The two sources of a name: a row that names it, and a picture that draws it.
			expect(names).toEqual(expect.arrayContaining(['eye', 'box-seam']))
			expect(
				requireValue(symbols)
					.split('\n')
					.filter((line) => line.includes('<symbol')),
			).toEqual(names.map(renderSkillSymbol))
		})

		it('resolves every reference heading and enterprise-bootstrap title the skill routes to, beside a planted heading', () => {
			const bootstrap =
				'node_modules/@orkestrel/scaffold/dist/host/agents/skills/enterprise-bootstrap'
			const companion = readInventory(WORKSPACE_ROOT, [bootstrap], { extensions: ['.md'] })
			const operate = requireValue(companion[`${bootstrap}/SKILL.md`])
			const headings: Readonly<Record<string, readonly string[]>> = {
				'enterprise-bootstrap': readSkillHeadings(operate),
				...Object.fromEntries(
					readSkillLayers(operate).map(({ title, file }) => [
						title,
						readSkillHeadings(requireValue(companion[`${bootstrap}/${file}`])),
					]),
				),
				...Object.fromEntries(
					Object.entries(skill).flatMap(([path, text]) => [
						[path, readSkillHeadings(text)],
						[basename(path), readSkillHeadings(text)],
					]),
				),
			}
			const readings = Object.entries(skill).map(([path, text]) =>
				inspectSkillCitations(path, text, headings),
			)
			// Every row of the selection table opens a file, and a file of this skill at a heading.
			const opened = selection.map(({ Open = '' }) => Open)
			expect(opened.length).toBeGreaterThan(0)
			expect(opened.filter((cell) => !cell.includes('§ '))).toEqual([])
			expect(readings.reduce((sum, { total }) => sum + total, 0)).toBeGreaterThan(opened.length)
			expect(readings.flatMap(({ unresolved }) => unresolved)).toEqual([])
			// Control: a reference heading, a second heading of one cell, a companion title, and the guide,
			// which no installed skill can open.
			expect(
				inspectSkillCitations(
					'references/planted.md',
					[
						'| `scope.md` § Boot a planet |',
						'| `classes.md` § Components, § Modifiers of the moon |',
						'| Bootstrap deep § RTL | Bootstrap deeper § RTL |',
						'| `guides/veneer.md` § Clock |',
					].join('\n'),
					headings,
				),
			).toEqual({
				total: 6,
				unresolved: [
					'references/planted.md: scope.md § Boot a planet',
					'references/planted.md: classes.md § Modifiers of the moon',
					'references/planted.md: Bootstrap deeper § RTL',
					'references/planted.md: guides/veneer.md § Clock',
				],
			})
			// A bare span names a file of the skill, so a file that left it leaves no route behind.
			const spans = Object.values(skill).flatMap(readSkillSpans)
			expect(
				[...spans, 'planted.md'].filter(
					(span) => /^(?:references\/)?[a-z-]+\.md$/u.test(span) && headings[span] === undefined,
				),
			).toEqual(['planted.md'])
		})

		it('resolves every attribute, token, class, event, code, and export the skill names in its registry, beside a planted name of each kind', async () => {
			const form = await import('@orkestrel/form')
			const table = await import('@orkestrel/table')
			const html = await import('@orkestrel/html')
			const markdown = await import('@orkestrel/markdown')
			const {
				'node_modules/bootstrap/dist/css/bootstrap.css': sheet = '',
				'node_modules/bootstrap/dist/js/bootstrap.js': script = '',
			} = readInventory(WORKSPACE_ROOT, [
				'node_modules/bootstrap/dist/css/bootstrap.css',
				'node_modules/bootstrap/dist/js/bootstrap.js',
			])
			const engines = Object.entries(files)
				.filter(([path]) => path.startsWith('src/browser/'))
				.map(([, text]) => text)
			const registries = {
				attribute: new Set([
					...collectLeaves(ATTRIBUTE_NAMES).map(([, name]) => name),
					...[...engines, script].flatMap((text) => text.match(/\bdata-bs-[a-z-]+/gu) ?? []),
					// Bootstrap reads each option key of a component from the attribute of its kebab-case name.
					...Array.from(script.matchAll(/const Default\S* = \{([\s\S]*?)\n {2}\}/gu)).flatMap(
						([, keys = '']) =>
							Array.from(
								keys.matchAll(/^ {4}(\w+):/gmu),
								([, key = '']) =>
									`data-bs-${key.replaceAll(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`)}`,
							),
					),
				]),
				token: new Set([
					...collectLeaves(TOKEN_NAMES).map(([, name]) => name),
					...(sheet.match(/--bs-[\w-]+/gu) ?? []),
				]),
				class: new Set(
					[CLASS_NAMES, browser.UNDECLARED_CLASS_NAMES].flatMap((names) =>
						collectLeaves(names).map(([, name]) => name),
					),
				),
				event: new Set(
					Object.entries(browser)
						.filter(([name]) => name.endsWith('_EVENTS'))
						.flatMap(([, events]) => collectLeaves(events).map(([, name]) => name)),
				),
				code: new Set<string>(VENEER_ERROR_CODES),
				export: new Set([
					...requireValue(entries.source('@orkestrel/veneer/browser'))
						.surface()
						.map(({ name }) => name),
					...Object.keys(form),
					...Object.keys(table),
					...Object.keys(html),
					...Object.keys(markdown),
				]),
			}
			const planted = [
				'| Class | Token |',
				'| --- | --- |',
				'| `svh-N`, `btn-KEY` | `N`: 25, 33 |',
				'',
				'`data-vn-mood`, `data-bs-mood`, `data-vn-*`, `--vn-mood`, `--bs-mood-KEY`, `--bs-KEY-rgb`',
				'`change.vn.mood`, `mood.bs.FAMILY`, `NAME.vn.ENGINE`, `MOOD_ANATOMY`, `TREE_CHILDREN`',
				'`createVeneerMood()`, `VeneerMood`, `document.createElement()`, `class="btn mood"`',
			].join('\n')
			const readings = [...Object.entries(skill), ['planted.md', planted] as const].map(
				([path, text]) => {
					const names = collectSkillNames(text)
					return [
						path,
						Object.values(names).flat().length,
						Object.fromEntries(
							SKILL_NAME_KINDS.map((kind) => [
								kind,
								names[kind].filter((name) => !matchesSkillName(name, registries[kind])),
							]),
						),
					] as const
				},
			)
			expect(readings.reduce((sum, [, total]) => sum + total, 0)).toBeGreaterThan(500)
			expect(
				readings
					.flatMap(([path, , missing]) =>
						Object.entries(missing).flatMap(([kind, names]) =>
							names.map((name) => `${path}: ${kind} ${name}`),
						),
					)
					.sort(),
			).toEqual([
				'planted.md: attribute data-bs-mood',
				'planted.md: attribute data-vn-mood',
				'planted.md: class mood',
				'planted.md: class svh-33',
				'planted.md: code MOOD_ANATOMY',
				'planted.md: event change.vn.mood',
				'planted.md: event mood.bs.FAMILY',
				'planted.md: export VeneerMood',
				'planted.md: export createVeneerMood',
				'planted.md: token --bs-mood-KEY',
				'planted.md: token --vn-mood',
			])
		})

		it('holds a task in the selection table for every reference section and every screen of the showcase, beside a planted section and a planted task', async () => {
			const { EXAMPLE_SECTIONS, PAGE_SECTIONS, SECTIONS } =
				await import('../app/browser/constants.js')
			const sections = [...SECTIONS, ...EXAMPLE_SECTIONS, ...PAGE_SECTIONS].map(({ id }) => id)
			const tasks = selection.map(({ Task }) => Task)
			const shown = Object.keys(SKILL_SECTIONS)
			expect(sections.length).toBeGreaterThan(0)
			expect([...sections, 'planted'].filter((id) => !shown.includes(id))).toEqual(['planted'])
			expect([...shown, 'planted'].filter((id) => !sections.includes(id))).toEqual(['planted'])
			expect(
				[...Object.values(SKILL_SECTIONS), 'Planted'].filter((task) => !tasks.includes(task)),
			).toEqual(['Planted'])
			// The index gives each task one line.
			expect(tasks.filter((task, index) => tasks.indexOf(task) !== index)).toEqual([])
		})

		it('states in every Layer cell of the selection table the layer of the part that the row opens, beside a planted cell, a planted route, and an exception that serves no row', () => {
			const classes = {
				bootstrap: new Set(collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)),
				veneer: new Set(collectLeaves(CLASS_NAMES.veneer).map(([, name]) => name)),
			}
			expect(selection.length).toBeGreaterThan(0)
			expect(selection.filter(({ Layer }) => Layer === undefined)).toEqual([])
			expect(scanSelectionLayers(selection, classes)).toEqual([])
			expect(
				scanSelectionLayers(
					selection.flatMap((row) => {
						if (row.Task === 'Change the whole palette') return [{ ...row, Layer: 'engine' }]
						if (row.Task === 'Draw a chart')
							return [{ ...row, Open: '`engines-content.md` § VeneerTable' }]
						return row.Task === 'Go to one place' ? [] : [row]
					}),
					classes,
				),
			).toEqual([
				'Change the whole palette: reads engine, and opens class',
				'Draw a chart: reads class, and opens engine',
				'Go to one place: the exception serves no row',
			])
		})

		it('holds one card for each Veneer engine, in the file its selection row opens, beside a planted engine', () => {
			// Every engine is a class with the members that no card lists; the scope and the registry have none.
			const engines = Object.entries(browser)
				.filter(
					([name, value]) =>
						/^Veneer[A-Z]/u.test(name) &&
						typeof value === 'function' &&
						['element', 'destroyed', 'destroy'].every((member) =>
							Object.hasOwn(value.prototype ?? {}, member),
						),
				)
				.map(([name]) => name)
			const held = cards.map(({ engine, path }) => `${path} ${engine}`).sort()
			const named = new Set(
				selection.flatMap(({ Open = '' }) =>
					Array.from(
						Open.matchAll(/`([a-z-]+\.md)` § (Veneer[A-Z]\w*)/gu),
						([, file = '', engine = '']) => `references/${file} ${engine}`,
					),
				),
			)
			expect(engines.length).toBeGreaterThan(0)
			expect(held).toEqual([...named].sort())
			expect(cards.map(({ engine }) => engine).sort()).toEqual(engines.sort())
			// A card names no guide section, so the guide's own heading for the engine proves that one stands.
			const documented = readSkillHeadings(requireValue(files['guides/veneer.md']))
			expect(
				[...cards.map(({ engine }) => engine), 'VeneerPlanted'].filter(
					(engine) => !documented.includes(`\`${engine}Interface\``),
				),
			).toEqual(['VeneerPlanted'])
			expect(
				[...engines, 'VeneerPlanted'].filter(
					(engine) => cards.filter((card) => card.engine === engine).length !== 1,
				),
			).toEqual(['VeneerPlanted'])
		})

		it('states in every Default cell of a card the value or the function that the engine reads, beside a planted value', () => {
			const surface: Readonly<Record<string, unknown>> = { ...browser }
			const cells = collectSkillCells(cards, 'Default')
			const clock = requireValue(
				cells.find(({ label, row }) => label.startsWith('VeneerClock ') && row.Option === '`unit`'),
			)
			expect(cells.length).toBe(countSkillCells(skill, 'Default'))
			// The map names a registry for each engine that exports one, and for no other engine.
			expect(SKILL_DEFAULTS).toStrictEqual(
				Object.fromEntries(
					cards.map(({ engine }) => {
						const name = `VENEER_${engine.slice(6).toUpperCase()}_DEFAULTS`
						return [engine, Object.hasOwn(surface, name) ? name : undefined]
					}),
				),
			)
			expect(
				Object.keys({ ...surface, VENEER_MOOD_DEFAULTS: {} }).filter(
					(name) =>
						/^VENEER_\w+_DEFAULTS$/u.test(name) && !Object.values(SKILL_DEFAULTS).includes(name),
				),
			).toEqual(['VENEER_MOOD_DEFAULTS'])
			const defaults = Object.fromEntries(
				cards.map(({ engine }) => {
					const path = `src/browser/${engine}.ts`
					return [engine, collectOptionDefaults(path, requireValue(files[path]))]
				}),
			)
			expect(
				[
					...Object.entries(defaults),
					['VeneerClock', { unit: ['VENEER_TIMER_DEFAULTS.unit'] }] as const,
				].flatMap(([engine, sources]) => scanOptionDefaults(engine, sources, surface)),
			).toEqual(['VeneerClock unit: VENEER_TIMER_DEFAULTS.unit'])
			// An exception that its engine no longer reads hides the next default at that option.
			expect(
				SKILL_EXCEPTIONS.filter(
					({ engine, option, source }) =>
						defaults[engine]?.[option]?.includes(source) !== true &&
						!(
							Object.hasOwn(surface, source) &&
							files[`src/browser/${engine}.ts`]?.includes(`?? ${source})`) === true
						),
				),
			).toEqual([])
			const planted = { ...clock, label: 'planted', text: "`'second'`" }
			expect(
				[...cells, planted].flatMap(({ card, label, text, row }) => {
					const options = readSkillSpans(row.Option ?? '')
					const stated = readSkillDefaults(text, options)
					return options
						.filter((option, index) => {
							const held = stated[index]
							const read = resolveSkillDefault(
								card.engine,
								option,
								defaults[card.engine]?.[option] ?? [],
								surface,
							)
							// The types decide whether the caller owes an option, so here `required` reads as none.
							const said = held?.form === 'required' ? { form: 'none' } : held
							return !isDeepStrictEqual(said, read)
						})
						.map((option) => `${label} ${option}`)
				}),
			).toEqual(['planted unit'])
			// A leaf that no engine reads proves nothing, and one that no row names stays hidden.
			expect(
				cards.flatMap(({ engine, options }) => {
					const name = SKILL_DEFAULTS[engine]
					if (name === undefined) return []
					const code = requireValue(files[`src/browser/${engine}.ts`])
					return Object.keys(surface[name] ?? {})
						.filter(
							(leaf) =>
								!options.includes(leaf) ||
								(!code.includes(`${name}.${leaf}`) && !code.includes(`...${name}`)),
						)
						.map((leaf) => `${name}.${leaf}`)
				}),
			).toEqual([])
		})

		it('answers in every Cancelable cell as the source sends the event and reads its veto, beside a planted answer, a planted call, and a planted event sent both ways', () => {
			const registries = collectEventRegistries({ ...browser })
			const source = Object.fromEntries(
				Object.entries(files).filter(([path]) => path.startsWith('src/browser/')),
			)
			const planted = [
				'emitVeneerEvent(host, name(), null, true)',
				'emitVeneerEvent(host, VENEER_CLOCK_EVENTS.tick, null, vetoed)',
				'emitVeneerEvent(host, VENEER_CLOCK_EVENTS.tick, null, true)',
			]
			const emissions = collectEventEmissions(
				{ ...source, 'planted.ts': planted.join('\n') },
				registries,
			)
			expect(
				emissions
					.filter(({ event, cancelable }) => event === undefined || cancelable === undefined)
					.map(({ file, line }) => `${file}:${String(line)}`),
			).toEqual(['planted.ts:1', 'planted.ts:2'])
			const read = emissions.filter(({ cancelable }) => cancelable !== undefined)
			expect(
				[...Map.groupBy(read, ({ event }) => event)].flatMap(([event, calls]) =>
					new Set(calls.map(({ cancelable }) => cancelable)).size > 1 ? [event] : [],
				),
			).toEqual(['tick.vn.clock'])
			const sent = new Map(
				read
					.filter(({ file }) => file !== 'planted.ts')
					.map(({ event = '', cancelable }) => [event, cancelable]),
			)
			const answers = Object.values(skill).flatMap(readSkillEvents)
			expect(answers.length).toBe(countSkillCells(skill, 'Cancelable'))
			expect(
				[...answers, { events: ['change.vn.calendar'], text: 'Yes' }].flatMap(({ events, text }) =>
					events.flatMap((event) =>
						sent.get(event) === readSkillVeto(text) ? [] : [`${event} ${text}`],
					),
				),
			).toEqual(['change.vn.calendar Yes'])
			expect(
				[...sent.keys()].filter((event) => !answers.some(({ events }) => events.includes(event))),
			).toEqual([])
			// Outside a card, an Event cell is read only beside a Cancelable cell.
			const outside = answers.length - collectSkillCells(cards, 'Cancelable').length
			const named = collectSkillCells(cards, 'Event').length + outside
			const unread = { ...skill, 'planted.md': '| Event |\n| --- |\n| `tick.vn.clock` |\n' }
			expect([skill, unread].map((texts) => countSkillCells(texts, 'Event'))).toEqual([
				named,
				named + 1,
			])
			// A card names the events of its own engine alone.
			expect(
				collectSkillCells(cards, 'Event').flatMap(({ card, text }) =>
					readSkillSpans(text).filter(
						(event) =>
							!Object.values(
								registries[`VENEER_${card.engine.slice(6).toUpperCase()}_EVENTS`] ?? {},
							).includes(event),
					),
				),
			).toEqual([])
		})

		it('names in every command row a command that its engine or the plugin of its engine answers, beside a planted command', () => {
			const plugins = requireValue(files['src/browser/plugins.ts'])
			const answered = new Map<string, readonly string[]>(
				cards.map(({ engine }) => [
					engine,
					engine === 'VeneerEditor'
						? browser.VENEER_EDITOR_COMMANDS
						: collectEngineCommands(
								requireValue(files[`src/browser/${engine}.ts`]),
								plugins,
								engine,
							),
				]),
			)
			const members = collectSkillCells(cards, 'Member')
				.filter(({ text }) => text.includes('command='))
				.map(({ card, text }) => ({ engines: [card.engine], text }))
			const table = requireValue(
				readSkillTables(requireValue(skill['references/scope.md'])).find(
					([row]) => row?.Command !== undefined,
				),
			).map(({ Command = '', Needs = '' }) => ({
				engines: Needs.match(/Veneer[A-Z][a-z]+/gu) ?? [],
				text: Command,
			}))
			const commands = [...members, ...table]
			expect(members.length).toBeGreaterThan(0)
			expect(commands.filter(({ engines }) => engines.length === 0)).toEqual([])
			expect(
				[
					...commands,
					{ engines: ['VeneerWake'], text: '`--wake`, `--doze`' },
					{ engines: ['VeneerCalendar'], text: '`command="--next-month"`' },
				].flatMap(({ engines, text }) =>
					engines.flatMap((engine) =>
						readSkillCommands(text)
							.filter((command) => answered.get(engine)?.includes(command) !== true)
							.map((command) => `${engine} ${command}`),
					),
				),
			).toEqual(['VeneerWake --doze', 'VeneerCalendar --next-month'])
		})

		it('names in every Code cell one code of the registry, beside a planted code', () => {
			const codes = Object.values(skill)
				.flatMap(readSkillTables)
				.flat()
				.flatMap(({ Code }) => (Code === undefined ? [] : [Code]))
			const registry: readonly string[] = VENEER_ERROR_CODES
			expect(codes.length).toBe(countSkillCells(skill, 'Code'))
			expect(codes.length).toBeGreaterThan(0)
			expect(
				[...codes, '`CLOCK_MOOD`'].filter(
					(cell) => !registry.some((code) => cell === `\`${code}\``),
				),
			).toEqual(['`CLOCK_MOOD`'])
		})
	})
})
