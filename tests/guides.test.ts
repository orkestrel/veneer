import type { GuideModule } from '@orkestrel/guide'
import type * as Browser from '@src/browser'
import { GuideCommand } from '@orkestrel/guide/server'
import { createScratch, readInventory } from '@orkestrel/test/server'
import { basename, resolve } from 'node:path'
import { createVitest } from 'vitest/node'

const PATTERNS: readonly string[] = [
	'src/**/*.ts',
	'tests/**/*.ts',
	'guides/*.md',
	'*.md',
	'.orkestrel/veneer/**/*.md',
]
const FENCE_LANGUAGES: readonly string[] = Object.freeze(['sh', 'text', 'ts', 'css', 'scss'])
const EXAMPLE_LANGUAGE = 'ts'
const MODULES: Readonly<Record<string, GuideModule>> = Object.freeze({
	'@orkestrel/veneer': 'src/core',
	'@orkestrel/veneer/browser': 'src/browser',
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
	const { findSlot } = await import('@src/browser')
	const { default: maps } = await import('./fixtures/bootstrap/maps.json')
	const { default: modules } = await import('./fixtures/styles/modules.json')
	const { default: consumer } = await import('./fixtures/browser/consumer.json')
	const browser = await import('@src/browser')
	const { describe, expect, expectTypeOf, it } = await import('vitest')
	const { readCaseCitations, filterUnresolvedCases, describeUnresolvedCases } =
		await import('./setup.js')
	const { readCaseTitles, compilePublicSass, roundTrip, WORKSPACE_ROOT } =
		await import('./setupServer.js')
	const { readNativeDiagnostics } = await import('./setupPolicy.js')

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
			expectTypeOf<Pick<Browser.BootstrapTipInterface, 'position'>>().toEqualTypeOf<
				Pick<Browser.BootstrapDropdownInterface, 'position'>
			>()
			expectTypeOf<Pick<Browser.BootstrapTooltipInterface, 'position'>>().toEqualTypeOf<
				Pick<Browser.BootstrapTipInterface, 'position'>
			>()
			expectTypeOf<Pick<Browser.BootstrapPopoverInterface, 'position'>>().toEqualTypeOf<
				Pick<Browser.BootstrapTipInterface, 'position'>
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
				Pick<Browser.VeneerToasterInterface, 'hold' | 'toasts' | 'holds'>
			>().toEqualTypeOf<{
				readonly hold: Browser.VeneerHoldInterface
				readonly toasts: ReadonlyMap<HTMLElement, Browser.BootstrapToastInterface>
				readonly holds: ReadonlyMap<HTMLElement, Browser.VeneerHoldInterface>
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
				findSlot({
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
					findSlot({
						boxes,
						point: { x: 10, y: 0 },
						axis: { horizontal: false, reversed: false },
						sources,
					}),
				).toBeUndefined()
			}
			expect(
				findSlot({
					boxes,
					point: { x: 10, y: 0 },
					axis: { horizontal: false, reversed: false },
					sources: [0],
				}),
			).toEqual({ index: 0, edge: 'top' })
			expect(
				findSlot({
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
			expect(names).toEqual(['NotAllowedError', 'NotSupportedError', 'UnknownError'])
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

		it('resolves every heading and factory the skill routes a task to, beside a planted heading and factory', () => {
			const guide = requireValue(files['guides/veneer.md'])
			const path = 'skills/enterprise-veneer/SKILL.md'
			const skill = requireValue(
				readInventory(new URL('../', import.meta.url), ['skills'], { extensions: ['.md'] })[path],
			)
			const surface = requireValue(/\n## Surface\r?\n([\s\S]*?)\r?\n## /u.exec(guide)?.[1])
			const exported = [...surface.matchAll(/^\| `(\w+)`/gmu)].map((match) => match[1])
			const headings = [
				['Veneer', 'guides/veneer.md'] as const,
				['Form', 'guides/form.md'] as const,
				['Table', 'guides/table.md'] as const,
			].flatMap(([name, file]) =>
				[...requireValue(files[file]).matchAll(/^#{2,6} (.+?)\r?$/gmu)].map(
					(match) => `${name} § ${match[1]}`,
				),
			)
			const plants = [
				skill.replace('§ Copy button', '§ Copy knob'),
				skill.replace('`createVeneerMode`: read', '`createVeneerMood`: read'),
			]
			for (const plant of plants) expect(plant).not.toBe(skill)
			const [routes, ...controls] = [skill, ...plants].map((text) => {
				const section = requireValue(
					/\n## Read the installed contracts\r?\n([\s\S]*?)\r?\n## /u.exec(text)?.[1],
				)
				const tasks = [...section.matchAll(/^- [\s\S]*?(?=\r?\n(?:- |\r?\n))/gmu)].map((match) =>
					match[0].replace(/\s+/gu, ' '),
				)
				const named = [
					...section.replace(/\s+/gu, ' ').matchAll(/the (\w+) guide's § ([^,.]+)[,.]/gu),
				].map((match) => `${match[1]} § ${match[2]}`)
				const factories = [...section.matchAll(/`(create\w+)`/gu)].map((match) => match[1])
				return {
					tasks,
					named,
					missing: [
						...named.filter((heading) => !headings.includes(heading)),
						...factories.filter((factory) => !exported.includes(factory)),
					],
				}
			})
			const { tasks, named, missing } = requireValue(routes)
			expect(tasks.length).toBeGreaterThan(0)
			for (const task of tasks) expect(task).toMatch(/`create\w+`: read the Veneer guide's § /u)
			expect(named).toEqual(
				expect.arrayContaining([
					'Veneer § Build a common page',
					'Form § Native binding',
					'Table § Identity',
				]),
			)
			expect(missing).toEqual([])
			expect(controls.map((control) => control.missing)).toEqual([
				['Veneer § Copy knob'],
				['createVeneerMood'],
			])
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
			const scratch = createScratch({ parent: resolve(WORKSPACE_ROOT, 'tmp') })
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
})
