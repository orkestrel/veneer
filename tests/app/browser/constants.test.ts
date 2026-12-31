import engineSource from '../../fixtures/bootstrap/engine.json?raw'
import * as veneer from '@src/browser'
import * as form from '@orkestrel/form'
import * as html from '@orkestrel/html'
import * as markdown from '@orkestrel/markdown'
import * as table from '@orkestrel/table'
import * as binding from '@orkestrel/table/browser'
import * as contract from '@orkestrel/contract'
import * as core from '@src/core'
import * as fields from '@orkestrel/form/browser'
import * as sections from '../../../app/browser/sections/index.js'
import * as workspace from '@orkestrel/workspace'
import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	BEHAVIORS,
	DIALOG_STATUS,
	EXAMPLE_SECTIONS,
	PAGE_SECTIONS,
	PAGE_FRAGMENTS,
	FILE_KINDS,
	DISPATCH_SHIPMENTS,
	YARD_CARRIERS,
	YARD_DOCKS,
	YARD_TRUCKS,
	MAIL_MESSAGES,
	ACCOUNT_ROWS,
	LAUNCH_PLANS,
	FILE_LIMITS,
	FILE_PANES,
	ENGINE_ROWS,
	ENGINE_SECTION,
	FRAGMENTS,
	GROUPS,
	OWNERSHIP,
	PACK_DEFAULT,
	PACKS,
	PACK_STORAGE,
	PORTRAIT_LIMIT,
	PRICE_CATEGORIES,
	PRICE_MESSAGES,
	PRICE_ROWS,
	PRICE_SCHEMA,
	SECTIONS,
	SPECIMEN_MODULE,
	SPECIMEN_HOSTS,
	THEMES,
	THEME_STORAGE,
	TITLE,
	VERSIONS,
	WORKSPACE_KEYS,
	WORKSPACE_KEY_LIMIT,
	WORKSPACE_KEY_SCHEMA,
} from '../../../app/browser/constants.js'
import { ICONS } from '../../../app/browser/templates.js'
import { collectFamilies, matchOwner } from '../../../app/browser/helpers.js'
import {
	collectLeaves,
	collectOwnerTitles,
	isEngineRecord,
	readMatrixClasses,
} from '../../setup.js'

const REGISTRY: readonly string[] = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
const REGISTERED: ReadonlySet<string> = new Set(REGISTRY)
const UTILITIES: readonly string[] = collectLeaves(CLASS_NAMES.veneer.utilities).map(
	([, name]) => name,
)
const ROUTED: readonly string[] = [...REGISTRY, ...UTILITIES]

describe('run labels', () => {
	it('imports every named run through its page controller or the shared scope controller', () => {
		const sources = import.meta.glob<string>('../../../app/browser/*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		for (const stage of [...PAGE_SECTIONS, ...EXAMPLE_SECTIONS]) {
			const controller =
				stage.id === 'workspace' ? 'Documents' : stage.id === 'sign-in' ? 'Access' : stage.title
			const imports = [controller, 'Reference', 'Showcase']
				.map((name) => {
					const source = requireValue(sources[`../../../app/browser/${name}.ts`])
					return source.slice(0, source.indexOf('/**'))
				})
				.join('\n')
			for (const run of stage.runs)
				expect(imports, `${stage.id}: ${run.name}`).toMatch(new RegExp(`\\b${run.name}\\b`, 'u'))
			for (const id of stage.links)
				expect(
					GROUPS.some(
						(group) => !group.area && group.sections.some((section) => section.id === id),
					),
					`${stage.id}: ${id}`,
				).toBe(true)
		}
	})

	it('orders the reference rail by the approved information architecture', () => {
		expect(GROUPS.map((group) => group.id)).toEqual([
			'showcase',
			'examples',
			'pages',
			'getting-started',
			'customize',
			'layout',
			'content',
			'forms',
			'search-selection',
			'components',
			'blocks',
			'helpers',
			'utilities',
			'platform',
		])
		expect(SECTIONS[0]?.id).toBe('stylesheets')
		expect(SECTIONS.at(-1)?.id).toBe('wake-lock')
		expect(SECTIONS.find((section) => section.id === 'state-classes')?.title).toBe('State classes')
		expect(
			Object.fromEntries(
				GROUPS.filter((group) => !group.area).map((group) => [
					group.id,
					group.sections.map((section) => section.id),
				]),
			),
		).toEqual({
			'getting-started': [
				'stylesheets',
				'environments',
				'javascript',
				'options',
				'events',
				'commands',
				'state-classes',
				'focus-management',
			],
			customize: ['tokens', 'color-modes', 'themes', 'contrast'],
			layout: ['breakpoints', 'containers', 'grid', 'columns', 'gutters', 'splitter'],
			content: [
				'reboot',
				'syntax',
				'typography',
				'rich-text',
				'keycaps',
				'images',
				'gallery',
				'image-compare',
				'map-pins',
				'tables',
				'data-tables',
				'charts',
				'log-tail',
				'relative-time',
				'clock',
				'media-player',
				'figures',
				'writing-systems',
			],
			forms: [
				'form-controls',
				'flush-controls',
				'file-drop',
				'select',
				'checks-radios',
				'range',
				'input-group',
				'floating-labels',
				'form-layout',
				'validation',
				'password-fields',
				'form-state',
				'questionnaire',
				'code-field',
				'star-rating',
				'color-swatches',
				'form-wizard',
			],
			'search-selection': [
				'suggestion-lists',
				'autocomplete',
				'combobox',
				'tags-input',
				'clear-button',
				'command-palette',
				'search-bar',
			],
			components: [
				'accordion',
				'details',
				'alerts',
				'avatars',
				'badge',
				'status-dots',
				'breadcrumb',
				'buttons',
				'button-states',
				'button-group',
				'floater',
				'calendar',
				'card',
				'carousel',
				'close-button',
				'collapse',
				'dropdowns',
				'list-group',
				'steps-timeline',
				'agenda',
				'gantt',
				'schedule',
				'sortable-list',
				'tree',
				'modal',
				'navbar',
				'navs-tabs',
				'offcanvas',
				'pagination',
				'placeholders',
				'popovers',
				'progress',
				'meters',
				'scrollspy',
				'spinners',
				'toasts',
				'toast-queue',
				'tooltips',
				'conversation',
				'notification-center',
				'todo-list',
				'page-headers',
				'sidebars',
			],
			blocks: [
				'heroes',
				'page-sections',
				'bento-grid',
				'testimonials',
				'pricing',
				'cart',
				'newsletter',
				'prelaunch',
				'error-pages',
			],
			helpers: [
				'clearfix',
				'color-background',
				'colored-links',
				'focus-ring',
				'icon-link',
				'position-helpers',
				'sticky-offset',
				'ratio',
				'stacks',
				'stretched-link',
				'text-truncation',
				'vertical-rule',
				'visually-hidden',
			],
			utilities: [
				'background',
				'borders',
				'colors',
				'display',
				'flex',
				'float',
				'interactions',
				'link-utilities',
				'object-fit',
				'opacity',
				'overflow',
				'position-utilities',
				'resize',
				'shadows',
				'sizing',
				'spacing',
				'text',
				'vertical-align',
				'visibility',
				'z-index',
			],
			platform: ['clipboard-copy', 'fullscreen', 'print', 'wake-lock'],
		})
	})

	it('names the tags and toaster implementations already used by the page controllers', () => {
		for (const id of ['dispatch', 'mail', 'accounts']) {
			const page = requireValue(PAGE_SECTIONS.find((section) => section.id === id))
			expect(page.runs.some((run) => run.name === 'createVeneerToaster')).toBe(true)
		}
		const mail = requireValue(PAGE_SECTIONS.find((section) => section.id === 'mail'))
		expect(mail.runs.some((run) => run.name === 'createVeneerTagger')).toBe(true)
		expect(mail.links).toContain('tags-input')
		expect(Object.hasOwn(FRAGMENTS, 'workspace')).toBe(false)
	})

	it('names every run in the reader vocabulary, with no engine term and no repeat on one stage', () => {
		const stages = [...PAGE_SECTIONS, ...EXAMPLE_SECTIONS]
		const runs = stages.flatMap((stage) => stage.runs)
		const engine = /binding|intake|splitter/iu
		expect(runs.map((run) => run.label).filter((label) => engine.test(label))).toStrictEqual([])
		for (const stage of stages)
			expect([stage.id, new Set(stage.runs.map((run) => run.label)).size]).toStrictEqual([
				stage.id,
				stage.runs.length,
			])
		// Each export keeps one label wherever it runs, so the summary reads the same on every stage.
		const labels = new Map<string, Set<string>>()
		for (const run of runs) {
			const key = `${run.source}/${run.name}`
			labels.set(key, (labels.get(key) ?? new Set<string>()).add(run.label))
		}
		expect([...labels.values()].filter((set) => set.size > 1)).toStrictEqual([])
		expect(labels.get('veneer/createVeneerForm')).toStrictEqual(
			new Set(['Form fields and feedback']),
		)
		expect(labels.get('form/Form')).toStrictEqual(new Set(['Form validation']))
		expect(labels.get('veneer/createVeneerTable')).toStrictEqual(new Set(['Table controls']))
		expect(labels.get('table/createGrid')).toStrictEqual(new Set(['Table rows']))
		expect(labels.get('veneer/createVeneerIntake')).toStrictEqual(new Set(['File checks']))
		expect(labels.get('veneer/createVeneerSplitter')).toStrictEqual(new Set(['Resizable panes']))
		// Control: the engine terms the rule refuses are found where planted.
		expect(
			['Form binding', 'Table binding', 'Intake', 'Splitter', 'Tab'].filter((label) =>
				engine.test(label),
			),
		).toStrictEqual(['Form binding', 'Table binding', 'Intake', 'Splitter'])
	})
})

describe('page metadata', () => {
	it('declares eight session pages with installed icons, exported engines, and resolving reference links', () => {
		const ids = PAGE_SECTIONS.map((page) => page.id)
		expect(ids).toEqual([
			'dispatch',
			'yard',
			'shipment',
			'mail',
			'accounts',
			'launch',
			'sign-in',
			'article',
		])
		expect(Object.keys(PAGE_FRAGMENTS).sort()).toEqual([...ids].sort())
		const population = [
			...ids,
			...EXAMPLE_SECTIONS.map((page) => page.id),
			...SECTIONS.map((page) => page.id),
		]
		expect(new Set(population).size).toBe(population.length)
		for (const page of PAGE_SECTIONS) {
			expect(page.group).toBe('pages')
			expect(page.scope).toBe('session')
			expect(ICONS[page.icon]).toBeDefined()
			expect(Object.isFrozen(page)).toBe(true)
			expect(Object.isFrozen(page.runs)).toBe(true)
			expect(Object.isFrozen(page.links)).toBe(true)
			for (const run of page.runs)
				expect(run.name in { veneer, form, table, workspace }[run.source]).toBe(true)
			expect(page.links.filter((id) => !SECTIONS.some((section) => section.id === id))).toEqual([])
		}
		// Control: neither a page route nor a fabricated route is a reference section.
		expect(
			['dispatch', 't1-absent'].filter((id) => SECTIONS.some((section) => section.id === id)),
		).toEqual([])
		expect('t1AbsentEngine' in veneer).toBe(false)
		for (const rows of [
			DISPATCH_SHIPMENTS,
			YARD_CARRIERS,
			YARD_DOCKS,
			YARD_TRUCKS,
			MAIL_MESSAGES,
			ACCOUNT_ROWS,
			LAUNCH_PLANS,
		]) {
			expect(Object.isFrozen(rows)).toBe(true)
			for (const row of rows) expect(Object.isFrozen(row)).toBe(true)
		}
	})

	it('maps four supported file types and an unknown fallback to named icons', () => {
		const kinds = structuredClone(FILE_KINDS.types)
		expect(kinds).toEqual({
			'application/pdf': { label: 'PDF', icon: 'file-earmark-pdf' },
			'image/png': { label: 'PNG', icon: 'file-earmark-image' },
			'image/jpeg': { label: 'JPEG', icon: 'file-earmark-image' },
			'text/plain': { label: 'Text', icon: 'file-earmark-text' },
		})
		expect(FILE_KINDS.types['application/x-t1'] ?? FILE_KINDS.unknown).toEqual({
			label: 'Unknown type',
			icon: 'file-earmark',
		})
		for (const kind of [...Object.values(FILE_KINDS.types), FILE_KINDS.unknown]) {
			expect(Object.isFrozen(kind)).toBe(true)
			expect(ICONS[kind.icon]).toBeDefined()
		}
	})
})

describe('OWNERSHIP', () => {
	it('routes every registry leaf to a first-matching row', () => {
		expect(REGISTRY).toHaveLength(2025)
		expect(ROUTED.filter((name) => matchOwner(name, OWNERSHIP) === undefined)).toStrictEqual([])
		expect(
			[...ROUTED, 'veneer-unknown'].filter((name) => matchOwner(name, OWNERSHIP) === undefined),
		).toStrictEqual(['veneer-unknown'])
		const sized = requireValue(OWNERSHIP.find((owner) => owner.prefix === 'svh'))
		expect(sized.section).toBe('sizing')
		expect(UTILITIES).toStrictEqual([
			'bg-page',
			'bg-purple-subtle',
			'border-dashed',
			'border-purple-subtle',
			...['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) =>
				['top', 'end', 'bottom', 'start'].map((side) => `border-${breakpoint}-${side}`),
			),
			'text-purple-emphasis',
			'text-balance',
			'text-pretty',
			'text-pre-wrap',
			'text-trim',
			'text-fit',
			'text-indent-hanging',
			'text-upright',
			'text-emphasis-dot',
			'font-tabular',
			'font-slashed-zero',
			'font-small-caps',
			'font-ligatures-none',
			'hyphens-auto',
			'hyphens-none',
			...['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-'].flatMap((breakpoint) =>
				[2, 3].map((count) => `columns-${breakpoint}${count}`),
			),
			'column-span-all',
			'box-decoration-clone',
			'list-check',
			'list-dash',
			'list-multilevel',
			'writing-mode-vertical-rl',
			...['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) => [
				...['auto', 'hidden', 'scroll', 'visible'].map(
					(value) => `overflow-${breakpoint}-${value}`,
				),
				...['x', 'y'].flatMap((axis) =>
					['auto', 'hidden', 'scroll', 'visible'].map(
						(value) => `overflow-${axis}-${breakpoint}-${value}`,
					),
				),
			]),
			'min-w-0',
			'min-w-12',
			'min-w-18',
			'min-w-24',
			'min-w-30',
			'min-w-36',
			'min-w-max',
			'min-w-sm-0',
			'min-w-md-0',
			'min-w-lg-0',
			'min-w-xl-0',
			'min-w-xxl-0',
			'min-h-0',
			'min-lh-1',
			'min-lh-2',
			'min-lh-3',
			'max-lh-2',
			'max-lh-3',
			'max-lh-6',
			...[25, 50, 75, 100].map((height) => `max-svh-${height}`),
			'max-svh-offset',
			...['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) =>
				[25, 50, 75, 100].map((height) => `max-svh-${breakpoint}-${height}`),
			),
			'mw-measure',
			'hit-area',
			'touch-target',
			'd-touch-none',
			...['sm', 'md', 'lg', 'xl', 'xxl'].flatMap((breakpoint) =>
				[1, 2, 3, 4, 5, 6].map((size) => `fs-${breakpoint}-${size}`),
			),
			'field-sizing-content',
			'content-visibility-auto',
			'reading-flow-visual',
			'break-inside-avoid',
			'break-before-page',
			'break-after-page',
			'flex-wrap-balance',
			'scrollbar-width-thin',
			'scrollbar-gutter-stable',
			'link-underline-dotted',
			'link-underline-thick',
			'link-external',
			'link-visited',
			'object-position-top',
			'object-position-end',
			'object-position-bottom',
			'object-position-start',
			'image-rendering-pixelated',
			'scroll-snap-type-x',
			'scroll-snap-align-start',
			'appearance-textfield',
			'resize-none',
			'resize-y',
			...['', 'sm-', 'md-', 'lg-', 'xl-', 'xxl-'].flatMap((breakpoint) =>
				[25, 50, 75, 100].map((height) => `svh-${breakpoint}${height}`),
			),
		])
		const heights = UTILITIES.filter((name) => name.startsWith('svh-'))
		expect(collectFamilies(ROUTED, OWNERSHIP).get(sized)).toStrictEqual(heights)
		// Control: without the row, no owner takes a viewport-height utility.
		const without = OWNERSHIP.filter((owner) => owner !== sized)
		expect(UTILITIES.filter((name) => matchOwner(name, without) === undefined)).toStrictEqual(
			heights,
		)
	})

	it('shows the minimum widths and the zero minimum height as their own Sizing matrices beside the viewport minimums', () => {
		const [width, height, viewport] = [
			'Minimum width',
			'Minimum height',
			'Minimum viewport size',
		].map((title) => requireValue(OWNERSHIP.find((owner) => owner.title === title)))
		expect([width, height, viewport].map((owner) => owner?.section)).toStrictEqual([
			'sizing',
			'sizing',
			'sizing',
		])
		const names = ['min-w-0', 'min-w-max', 'min-w-24', 'min-w-lg-0']
		expect(names.map((name) => matchOwner(name, OWNERSHIP))).toStrictEqual(names.map(() => width))
		expect(matchOwner('min-h-0', OWNERSHIP)).toBe(height)
		expect(['min-vw-100', 'min-vh-100'].map((name) => matchOwner(name, OWNERSHIP))).toStrictEqual([
			viewport,
			viewport,
		])
		// Control: the viewport row alone, with no row for the minimums, leaves them unrouted.
		const without = OWNERSHIP.filter((owner) => owner !== width && owner !== height)
		expect([...names, 'min-h-0'].map((name) => matchOwner(name, without))).toStrictEqual(
			[...names, 'min-h-0'].map(() => undefined),
		)
	})

	it('shows the line caps as a Text matrix and the viewport caps as a Sizing matrix, and leaves the growing text area to the Resize fragment', () => {
		const owners = ['max-lh', 'max-svh', 'field-sizing'].map((prefix) =>
			requireValue(OWNERSHIP.find((owner) => owner.prefix === prefix)),
		)
		expect(owners.map((owner) => [owner.section, owner.title])).toStrictEqual([
			['text', 'Line cap'],
			['sizing', 'Maximum small viewport height'],
			['resize', undefined],
		])
		const families = collectFamilies(ROUTED, OWNERSHIP)
		expect(
			owners.map((owner) =>
				UTILITIES.filter((name) => matchOwner(name, [owner]) !== undefined).filter(
					(name) => !requireValue(families.get(owner)).includes(name),
				),
			),
		).toStrictEqual([[], [], []])
		// Control: without the rows, no owner takes a cap or the growing text area.
		const without = OWNERSHIP.filter((owner) => !owners.includes(owner))
		expect(UTILITIES.filter((name) => matchOwner(name, without) === undefined)).toStrictEqual(
			UTILITIES.filter((name) => /^(?:max-|field-)/u.test(name)),
		)
	})

	it('gives every row at least one leaf it wins', () => {
		const registry = collectLeaves(CLASS_NAMES).map(([, name]) => name)
		expect(
			[...collectFamilies(registry, OWNERSHIP)]
				.filter(([, names]) => names.length === 0)
				.map(([owner]) => owner.prefix),
		).toStrictEqual([])
		const planted = [
			...OWNERSHIP,
			{ prefix: 'veneer-dead', section: 'buttons' },
			{ prefix: 'btn', section: 'card' },
		]
		expect(
			[...collectFamilies(registry, planted)]
				.filter(([, names]) => names.length === 0)
				.map(([owner]) => `${owner.prefix} in ${owner.section}`),
		).toStrictEqual(['veneer-dead in buttons', 'btn in card'])
	})

	it('gives every composable to the engine section and no other category there', () => {
		const composables = collectLeaves(CLASS_NAMES.bootstrap.composables).map(([, name]) => name)
		expect(composables).toHaveLength(8)
		expect(composables.map((name) => matchOwner(name, OWNERSHIP)?.section)).toStrictEqual(
			composables.map(() => ENGINE_SECTION),
		)
		expect(
			REGISTRY.filter((name) => matchOwner(name, OWNERSHIP)?.section === ENGINE_SECTION),
		).toStrictEqual(composables)
		expect(matchOwner('btn', OWNERSHIP)?.section).not.toBe(ENGINE_SECTION)
	})

	it('titles every matrix row for its concept, uniquely within its section, and no fragment row', () => {
		expect(
			OWNERSHIP.filter((owner) => (owner.template === undefined) !== (owner.title === undefined)),
		).toStrictEqual([])
		const keys = OWNERSHIP.flatMap((owner) =>
			owner.title === undefined ? [] : [`${owner.section} ${owner.title}`],
		)
		expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toStrictEqual([])
		expect(
			OWNERSHIP.filter((owner) => owner.values !== undefined && owner.title === undefined),
		).toStrictEqual([])
	})

	it('names a tab of its section on every row that stands in a tab, and fills every tab', () => {
		const tabbed = SECTIONS.filter((section) => section.tabs !== undefined)
		expect(tabbed.map((section) => section.id)).toStrictEqual(['spacing'])
		for (const section of tabbed) {
			const tabs = requireValue(section.tabs)
			expect(new Set(tabs).size).toBe(tabs.length)
			const owners = OWNERSHIP.filter((owner) => owner.section === section.id)
			// Every matrix of a tabbed section stands in a tab, and no tab stands empty.
			expect(
				owners.filter((owner) => owner.template !== undefined && owner.tab === undefined),
			).toStrictEqual([])
			expect(
				owners.filter((owner) => owner.tab !== undefined && !tabs.includes(owner.tab)),
			).toStrictEqual([])
			expect(tabs.filter((tab) => !owners.some((owner) => owner.tab === tab))).toStrictEqual([])
		}
		// Control: no row outside a tabbed section names a tab.
		expect(
			OWNERSHIP.filter(
				(owner) =>
					owner.tab !== undefined && !tabbed.some((section) => section.id === owner.section),
			),
		).toStrictEqual([])
	})

	it('splits borders, corners, text, and flex into one concept per matrix', () => {
		expect(collectOwnerTitles(OWNERSHIP, 'borders')).toStrictEqual([
			'Dashed borders',
			'Border opacity',
			'Border widths',
			'Border sides',
			'Fixed border colors',
			'Purple border',
			'Subtle border colors',
			'Corner sizes',
			'Top corners',
			'End corners',
			'Bottom corners',
			'Start corners',
		])
		expect(collectOwnerTitles(OWNERSHIP, 'text')).toStrictEqual([
			'Text alignment',
			'Text transform',
			'Text decoration',
			'Wrapping and breaking',
			'Font styles',
			'Line heights',
			'Line reservation',
			'Line cap',

			'Font sizes',
			'Font weights',
			'Reset color',
			'Font family',
		])
		expect(collectOwnerTitles(OWNERSHIP, 'colors')).toStrictEqual([
			'Text opacity',
			'Fixed text colors',
			'Purple text',
			'Adaptive text colors',
		])
		expect(collectOwnerTitles(OWNERSHIP, 'flex')).toStrictEqual([
			'Flex direction',
			'Flex wrap',
			'Grow, shrink, and fill',
			'Justify content',
			'Align items',
			'Align content',
			'Align self',
			'Order',
		])
		const families = collectFamilies(REGISTRY, OWNERSHIP)
		expect(readMatrixClasses(families, 'borders', 'Border widths')).toStrictEqual([
			'border-1',
			'border-2',
			'border-3',
			'border-4',
			'border-5',
		])
		expect([...readMatrixClasses(families, 'borders', 'Border sides')].sort()).toStrictEqual(
			[
				'border',
				'border-0',
				'border-top',
				'border-top-0',
				'border-end',
				'border-end-0',
				'border-bottom',
				'border-bottom-0',
				'border-start',
				'border-start-0',
			].sort(),
		)
		expect(
			readMatrixClasses(families, 'borders', 'Subtle border colors').every((name) =>
				name.endsWith('-subtle'),
			),
		).toBe(true)
		expect(
			readMatrixClasses(families, 'text', 'Text alignment').every((name) =>
				/-(?:start|center|end)$/u.test(name),
			),
		).toBe(true)
		expect(readMatrixClasses(families, 'text', 'Text alignment')).toHaveLength(18)
		expect([...readMatrixClasses(families, 'text', 'Wrapping and breaking')].sort()).toStrictEqual([
			'text-break',
			'text-nowrap',
			'text-wrap',
		])
		expect(readMatrixClasses(families, 'colors', 'Adaptive text colors')).toContain(
			'text-body-secondary',
		)
		expect(readMatrixClasses(families, 'colors', 'Adaptive text colors')).not.toContain(
			'text-white',
		)
		expect(readMatrixClasses(families, 'colors', 'Fixed text colors')).toContain('text-white-50')
		expect(
			[
				['background', 'Page color'],
				['background', 'Purple background'],
				['borders', 'Purple border'],
				['colors', 'Purple text'],
			].map(([section, title]) =>
				readMatrixClasses(collectFamilies(ROUTED, OWNERSHIP), section ?? '', title ?? ''),
			),
		).toStrictEqual([
			['bg-page'],
			['bg-purple-subtle'],
			['border-purple-subtle'],
			['text-purple-emphasis'],
		])
		expect(readMatrixClasses(families, 'colors', 'Text opacity')).toEqual([
			'text-opacity-25',
			'text-opacity-50',
			'text-opacity-75',
			'text-opacity-100',
		])
	})

	it('names only declared sections, and never mixes matrix and fragment rows in one section', () => {
		const ids = new Set(SECTIONS.map((section) => section.id))
		expect(OWNERSHIP.filter((owner) => !ids.has(owner.section))).toStrictEqual([])
		const planted = [...OWNERSHIP, { prefix: 'veneer-mixed', section: 'display' }]
		expect(
			[OWNERSHIP, planted].map((owners) =>
				SECTIONS.map((section) => section.id).filter(
					(id) =>
						owners.some((owner) => owner.section === id && owner.template === undefined) &&
						owners.some((owner) => owner.section === id && owner.template !== undefined),
				),
			),
		).toStrictEqual([[], ['display']])
	})
})

describe('SECTIONS', () => {
	it('closes the rail with the platform sections, each read from its fragment', () => {
		const platform = requireValue(GROUPS.find((group) => group.id === 'platform')).sections
		expect(platform.map((section) => section.id)).toEqual([
			'clipboard-copy',
			'fullscreen',
			'print',
			'wake-lock',
		])
		expect(SECTIONS.slice(-platform.length)).toEqual(platform)
		expect(platform.filter((section) => !Object.hasOwn(FRAGMENTS, section.id))).toEqual([])
	})

	it('carries unique ids and unique titles', () => {
		const ids = SECTIONS.map((section) => section.id)
		const titles = SECTIONS.map((section) => section.title)
		const planted = [...titles, 'Position helpers']
		expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toStrictEqual([])
		expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toStrictEqual([])
		expect(planted.filter((title, index) => planted.indexOf(title) !== index)).toStrictEqual([
			'Position helpers',
		])
		expect(titles).toEqual(expect.arrayContaining(['Position helpers', 'Position utilities']))
	})

	it('defines each destination in one sentence without hints or lead cross-pointers', () => {
		for (const section of GROUPS.flatMap((group) => group.sections)) {
			expect(section.lead).toMatch(/^[A-Z].*\.$/u)
			expect(section.lead.split(/\s+/u).length).toBeGreaterThanOrEqual(5)
			expect(section.lead.split(/\s+/u).length).toBeLessThanOrEqual(22)
			expect(section).not.toHaveProperty('hint')
		}
	})

	it('derives destinations from their owning groups without duplicate ids or titles', () => {
		const destinations = GROUPS.flatMap((group) => group.sections)
		expect(SECTIONS).toEqual(
			GROUPS.filter((group) => !group.area).flatMap((group) => group.sections),
		)
		for (const group of GROUPS) {
			expect(group.sections.every((section) => section.group === group.id)).toBe(true)
			expect(destinations.some((section) => section.id === group.id)).toBe(false)
			expect(ICONS[group.icon]).toBeDefined()
		}
		expect(new Set(destinations.map((section) => section.id)).size).toBe(destinations.length)
		expect(new Set(destinations.map((section) => section.title)).size).toBe(destinations.length)
	})

	it('routes no registry class but the reading order to a section of the interactions group', () => {
		const live = SECTIONS.filter((section) =>
			['javascript', 'focus-management'].includes(section.id),
		).map((section) => section.id)
		expect(live).toStrictEqual(['javascript', 'focus-management'])
		expect(live.every((id) => Object.hasOwn(FRAGMENTS, id))).toBe(true)
		expect(OWNERSHIP.filter((owner) => live.includes(owner.section))).toStrictEqual([
			{ prefix: 'reading-flow', section: 'focus-management' },
		])
	})

	it('lists sections group by group, in group order', () => {
		const order = SECTIONS.map((section) => GROUPS.findIndex((group) => group.id === section.group))
		expect(order).toStrictEqual([...order].sort((left, right) => left - right))
	})

	it('reads fragments only for declared destinations that own no matrix row', () => {
		const matrix = new Set(
			OWNERSHIP.filter((owner) => owner.template !== undefined).map((owner) => owner.section),
		)
		const keys = Object.keys(FRAGMENTS)
		expect(
			[keys, [...keys, 'display', 'veneer-stray']].map((candidates) =>
				candidates.filter(
					(key) =>
						matrix.has(key) ||
						![...SECTIONS, ...EXAMPLE_SECTIONS].some((section) => section.id === key),
				),
			),
		).toStrictEqual([[], ['display', 'veneer-stray']])
	})
})

describe('ENGINE_ROWS', () => {
	const parsed: unknown = JSON.parse(engineSource)
	if (!isEngineRecord(parsed)) throw new Error('The engine fixture does not match its record shape')
	const written = new Set(
		parsed.writes.map((write) => write.name).filter((name) => REGISTERED.has(name)),
	)
	const union = new Set(ENGINE_ROWS.flatMap((row) => row.classes))

	it('writes exactly the registry classes the engine fixture records, in both directions', () => {
		expect(written.size).toBeGreaterThan(0)
		expect([...union].filter((name) => !written.has(name))).toStrictEqual([])
		expect([...written].filter((name) => !union.has(name))).toStrictEqual([])
		const appended = new Set([...union, 'veneer-appended'])
		expect([...appended].filter((name) => !written.has(name))).toStrictEqual(['veneer-appended'])
		const dropped = new Set([...union].filter((name) => name !== 'pointer-event'))
		expect([...written].filter((name) => !dropped.has(name))).toStrictEqual(['pointer-event'])
	})

	it('names written classes no registry rule reacts to only in the engine lead', () => {
		const unstyled = parsed.writes
			.map((write) => write.name)
			.filter((name) => !REGISTERED.has(name))
		expect(unstyled).toStrictEqual(['hide', 'modal-open'])
		const lead = SECTIONS.find((section) => section.id === ENGINE_SECTION)?.lead ?? ''
		expect(unstyled.filter((name) => lead.includes(name))).toStrictEqual([])
	})

	it('covers every module the proposal names and shows each in declared sections', () => {
		expect(ENGINE_ROWS.map((row) => row.module)).toStrictEqual([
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
			'Backdrop',
			'Swipe',
			'Lock',
			'Placement',
			'Hold',
		])
		const ids = new Set(SECTIONS.map((section) => section.id))
		expect(ENGINE_ROWS.flatMap((row) => row.sections).filter((id) => !ids.has(id))).toStrictEqual(
			[],
		)
	})
})

describe('choices', () => {
	it('keeps Files and Workspace separate in the example navigation census', () => {
		expect(EXAMPLE_SECTIONS.map((section) => section.id)).toEqual([
			'board',
			'settings',
			'records',
			'prices',
			'files',
			'workspace',
		])
		expect(EXAMPLE_SECTIONS.find((section) => section.id === 'workspace')).toEqual({
			id: 'workspace',
			title: 'Workspace',
			group: 'examples',
			lead: 'A document editor that saves drafts, renames and removes documents, and searches saved text.',
			heading: 'Write session documents',
			icon: 'journal-text',
			scope: 'session',
			note: 'Documents live in this page session. Closing the page clears them.',
			runs: [
				{
					name: 'createWorkspace',
					label: 'Workspace',
					source: 'workspace',
					role: 'Saved text for this page session.',
				},
				{
					name: 'createVeneerForm',
					label: 'Form fields and feedback',
					source: 'veneer',
					role: 'The draft and its last saved text.',
				},
				{
					name: 'createBootstrapModal',
					label: 'Modal',
					source: 'veneer',
					role: 'New, rename, and remove dialogs.',
				},
			],
			links: ['modal', 'form-state'],
		})
	})
	it('declares the Files destination and its independent file and pane policy', () => {
		expect(EXAMPLE_SECTIONS.find(({ id }) => id === 'files')).toEqual({
			id: 'files',
			title: 'Files',
			group: 'examples',
			lead: 'A file list with type, size, and count limits and resizable, collapsible panes.',
			heading: 'Files',
			icon: 'layout-split',
			scope: 'session',
			note: 'Files stay on this page. Nothing is uploaded.',
			runs: [
				{
					name: 'createVeneerIntake',
					label: 'File checks',
					source: 'veneer',
					role: 'Checks chosen and dropped files before any are added.',
				},
				{
					name: 'createVeneerSplitter',
					label: 'Resizable panes',
					source: 'veneer',
					role: 'Resizes and collapses the panes by pointer and keyboard.',
				},
			],
			links: ['form-controls', 'file-drop', 'splitter', 'list-group'],
		})
		expect(FILE_LIMITS).toEqual({ size: 5242880, count: 5, held: 10 })
		expect(FILE_PANES).toEqual({ size: 45, min: 25, max: 55, step: 5 })
	})
	it('declares the Prices destination over a sample the price table admits', () => {
		const pricesEntry = requireValue(EXAMPLE_SECTIONS.find(({ id }) => id === 'prices'))
		expect(pricesEntry).toMatchObject({
			title: 'Prices',
			group: 'examples',
			heading: 'Update the price list',
			icon: 'tags',
			scope: 'session',
			links: ['flush-controls', 'tables', 'validation', 'data-tables'],
		})
		expect(pricesEntry.runs).toContainEqual({
			name: 'createVeneerInterval',
			label: 'Price filter',
			source: 'veneer',
			role: 'Keeps the lowest price of the filter from passing the highest.',
		})
		expect(pricesEntry.runs).toContainEqual({
			name: 'createGrid',
			label: 'Table rows',
			source: 'table',
			role: 'The saved prices, with search, a price filter, sort, and paging.',
		})
		expect(PRICE_ROWS.map((row) => row.sku)).toStrictEqual([
			'PL-101',
			'PL-102',
			'PL-103',
			'PL-104',
			'PL-105',
			'PL-106',
			'PL-107',
			'PL-108',
		])
		expect(PRICE_CATEGORIES).toStrictEqual(['Mailers', 'Boxes', 'Labels', 'Tape', 'Protection'])
		expect(PRICE_SCHEMA.columns.map((column) => column.label)).toStrictEqual([
			'SKU',
			'Product',
			'Category',
			'Price',
			'Pack size',
			'Effective',
			'On hand',
		])
		for (const value of [PRICE_ROWS, PRICE_CATEGORIES, PRICE_SCHEMA, PRICE_MESSAGES])
			expect(Object.isFrozen(value)).toBe(true)
		const prices = table.createGrid(PRICE_SCHEMA, { rows: PRICE_ROWS })
		try {
			expect(prices.count).toBe(8)
		} finally {
			prices.destroy()
		}
		// Control: a category the schema does not offer is refused.
		expect(() =>
			table.createGrid(PRICE_SCHEMA, {
				rows: [{ ...requireValue(PRICE_ROWS[0]), category: 'Pallets' }],
			}),
		).toThrow(table.GridError)
	})
	it('labels the color-mode and theme buttons, keys each choice apart, and titles the page', () => {
		expect(THEMES).toStrictEqual([
			{ value: 'light', label: 'Light' },
			{ value: 'dark', label: 'Dark' },
			{ value: 'system', label: 'System' },
		])
		expect(PACK_DEFAULT).toStrictEqual({
			value: '',
			label: 'Default',
			description: 'The colors of Bootstrap.',
		})
		expect(Object.isFrozen(PACK_DEFAULT)).toBe(true)
		expect(PACKS).toStrictEqual([
			{
				value: 'onehalf',
				label: 'One Half',
				description: 'A second color palette that works with Light or Dark.',
			},
			{
				value: 'highcontrast',
				label: 'High contrast',
				description: 'Text on every surface at 7:1, with visible borders.',
			},
		])
		expect(Object.isFrozen(PACKS)).toBe(true)
		expect(Object.isFrozen(PACKS[0])).toBe(true)
		expect(Object.isFrozen(PACKS[1])).toBe(true)
		expect(THEME_STORAGE).toBe('veneer.workbench.theme')
		expect(PACK_STORAGE).toBe('veneer.workbench.pack')
		expect(TITLE).toBe('Veneer showcase')
		expect(DIALOG_STATUS).toStrictEqual({ open: 'Dialog is open.', close: 'Dialog is closed.' })
		expect(Object.isFrozen(DIALOG_STATUS)).toBe(true)
	})
})

describe('showcase metadata', () => {
	it('gives every group a nonblank lead and a shipped icon', () => {
		expect(GROUPS.filter((group) => group.lead.trim() === '').map(({ id }) => id)).toStrictEqual([])
		expect(
			GROUPS.filter((group) => !Object.hasOwn(ICONS, group.icon)).map(({ id }) => id),
		).toStrictEqual([])
		expect(() => expect(Object.hasOwn(ICONS, 'veneer-absent')).toBe(true)).toThrow(
			'expected false to be true',
		)
	})

	it('names real example exports, section links, icons, and storage boundaries', () => {
		const sources = { veneer, form, table, workspace }
		const ids = SECTIONS.map((section) => section.id)
		expect(
			EXAMPLE_SECTIONS.filter((example) => !Object.hasOwn(ICONS, example.icon)).map(({ id }) => id),
		).toStrictEqual([])
		for (const example of EXAMPLE_SECTIONS) {
			expect(example.scope).toBe(example.id === 'settings' ? 'device' : 'session')
			expect(example.runs.length).toBeGreaterThan(0)
			expect(
				example.runs
					.filter((run) => !Object.hasOwn(sources[run.source], run.name))
					.map(({ name }) => name),
			).toStrictEqual([])
			for (const run of example.runs)
				expect(Reflect.get(sources[run.source], run.name)).toBeTypeOf('function')
			expect(example.links.length).toBeGreaterThan(0)
			expect(example.links.filter((id) => !ids.includes(id))).toStrictEqual([])
		}
		expect(() => expect(Object.hasOwn(sources.veneer, 'veneerAbsent')).toBe(true)).toThrow(
			'expected false to be true',
		)
		expect(() => expect(ids).toContain('veneer-absent')).toThrow("to include 'veneer-absent'")
	})

	it('pins the visible versions to the installed manifests', () => {
		const bootstrap = import.meta.glob<string>('../../../node_modules/bootstrap/package.json', {
			eager: true,
			import: 'version',
		})
		const icons = import.meta.glob<string>('../../../node_modules/bootstrap-icons/package.json', {
			eager: true,
			import: 'version',
		})
		expect(Object.keys(bootstrap)).toStrictEqual(['../../../node_modules/bootstrap/package.json'])
		expect(Object.keys(icons)).toStrictEqual(['../../../node_modules/bootstrap-icons/package.json'])
		expect(VERSIONS).toStrictEqual({
			bootstrap: requireValue(bootstrap['../../../node_modules/bootstrap/package.json']),
			icons: requireValue(icons['../../../node_modules/bootstrap-icons/package.json']),
		})
		expect(() => expect({ ...VERSIONS, bootstrap: '0.0.0' }).toStrictEqual(VERSIONS)).toThrow(
			'to strictly equal',
		)
	})

	it('lists the declared engine behaviors in module order without the shared utilities', () => {
		const utilities = ['Backdrop', 'Swipe', 'Lock', 'Placement', 'Hold']
		const modules = ENGINE_ROWS.filter((row) => !utilities.includes(row.module)).map((row) =>
			row.module.toLowerCase(),
		)
		expect(BEHAVIORS).toStrictEqual(modules)
		expect(Object.isFrozen(BEHAVIORS)).toBe(true)
		expect(() => expect([...BEHAVIORS, 'veneer-absent']).toStrictEqual(modules)).toThrow(
			'to strictly equal',
		)
	})

	it('pairs each class of the sections with a host that stands in the page and with the parts of its code', () => {
		const template = document.createElement('template')
		template.innerHTML = Object.entries(FRAGMENTS)
			.map(([id, markup]) => `<section id="${id}">${markup}</section>`)
			.join('')
		const names = SPECIMEN_HOSTS.map(([name]) => name)
		expect(
			SPECIMEN_HOSTS.filter(([, host]) => template.content.querySelector(host) === null),
		).toStrictEqual([])
		expect(names).toStrictEqual(
			Object.entries(sections)
				.filter(([name]) => /^[A-Z]/u.test(name) && name !== 'Remote')
				.map(([name]) => name)
				.toSorted(),
		)
		expect(Object.keys(SPECIMEN_MODULE.classes).toSorted()).toStrictEqual(
			[...names, 'Remote'].toSorted(),
		)
		for (const [name, { statements }] of Object.entries(SPECIMEN_MODULE.classes))
			expect([name, statements.length > 0]).toStrictEqual([name, true])
	})

	it('pairs each import of a printed part with an export of its package', () => {
		const modules: Readonly<Record<string, object>> = {
			'@orkestrel/contract': contract,
			'@orkestrel/form': form,
			'@orkestrel/form/browser': fields,
			'@orkestrel/html': html,
			'@orkestrel/markdown': markdown,
			'@orkestrel/table': table,
			'@orkestrel/table/browser': binding,
			'@src/browser': veneer,
			'@src/core': core,
		}
		for (const [name, module] of Object.entries(SPECIMEN_MODULE.imports))
			expect(Object.keys(requireValue(modules[module]))).toContain(name)
		expect(Object.values(SPECIMEN_MODULE.imports)).toContain('@src/browser')
	})

	it('freezes the initial workspace keys, picture limit, key length cap, and key schema', () => {
		expect(PORTRAIT_LIMIT).toBe(1024 * 1024)
		expect(WORKSPACE_KEY_LIMIT).toBe(40)
		expect(Object.isFrozen(WORKSPACE_KEYS)).toBe(true)
		expect(WORKSPACE_KEYS.map((key) => [key.name, key.used ?? 'never'])).toStrictEqual([
			['Warehouse scanner', '2026-12-27'],
			['Nightly export', 'never'],
		])
		for (const key of WORKSPACE_KEYS) expect(Object.isFrozen(key)).toBe(true)
		expect(WORKSPACE_KEY_SCHEMA.fields.map((field) => field.name)).toStrictEqual(['name'])
	})
})
