import {
	adoptSheet,
	readLayerNames,
	readRootToken,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import sheet from '../../../dist/src/styles/index.css?raw'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import guide from '../../../guides/veneer.md?raw'
import skill from '../../../skills/enterprise-veneer/references/classes.md?raw'
import { collectSelectorClasses, requireValue } from '@orkestrel/test'
import { ATTRIBUTE_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES, TOKEN_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	collectSkillNames,
	readGuideRows,
	readSkillSpans,
	readSkillTables,
	readSkillTokens,
	readTokenDefaults,
} from '../../setup.js'
import {
	collectMisplacedAtRules,
	collectMisplacedNames,
	collectSheetClasses,
	collectSheetNames,
	collectSheetRootNames,
	extractSelectors,
	flattenRules,
	readAtPlacement,
	readPlacement,
	readRedeclarations,
	scanSheetRules,
} from '../../setupStyles.js'

const OWNED: readonly string[] = Object.freeze([
	'theme',
	'reset',
	'elements',
	'components',
	'surfaces',
	'composables',
	'modifiers',
	'utilities',
])
// Every Bootstrap surface that carries `.fade`, in its shown and hidden states.
const FADES =
	'<div class="fade"></div><div class="fade show"></div><div class="alert fade show"></div><div class="tab-pane fade"></div><div class="toast fade show"></div><div class="modal fade"></div><div class="modal-backdrop fade show"></div><div class="offcanvas-backdrop fade show"></div><div class="tooltip fade show"></div><div class="popover fade show"></div>'
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'
// The modal dialog's slide and every carousel-fade item state, which the `.fade` sample leaves out.
const SLIDES =
	'<div class="modal fade"><div class="modal-dialog"></div></div><div class="modal fade show"><div class="modal-dialog"></div></div><div class="carousel slide carousel-fade"><div class="carousel-inner"><div class="carousel-item active"></div><div class="carousel-item"></div><div class="carousel-item active carousel-item-start"></div><div class="carousel-item carousel-item-next carousel-item-start"></div></div></div>'
// Bootstrap's modal as its script leaves it before `.show`, displayed so its dialog renders, and after, with its backdrop in both states and a bare open dialog.
const MODALS =
	'<div class="modal fade" style="display: block"><div class="modal-dialog"><div class="modal-content"></div></div></div><div class="modal fade show"><div class="modal-dialog"><div class="modal-content"></div></div></div><div class="modal-backdrop fade"></div><div class="modal-backdrop fade show"></div><dialog open></dialog>'
// Every property a scale, a slide, a blur, or a fade of a dialog would write.
const MOTION: readonly string[] = Object.freeze([
	'opacity',
	'transform',
	'translate',
	'scale',
	'filter',
	'transition-property',
	'transition-duration',
	'transition-timing-function',
	'transition-delay',
	'animation-name',
])
// A plain striped, hoverable table, whose first body row is an odd, striped row.
const STRIPES =
	'<table class="table table-striped table-hover"><tbody><tr><td>One</td></tr><tr><td>Two</td></tr></tbody></table>'
// Bootstrap's card navigation as the Card section draws it, under a sentinel card fill.
const CARD =
	'<div class="card" style="--bs-card-bg: rgb(1, 2, 3)"><div class="card-header"><ul class="nav nav-tabs card-header-tabs"><li class="nav-item"><a class="nav-link active" aria-current="true" href="#">Overview</a></li><li class="nav-item"><a class="nav-link" href="#">Files</a></li></ul></div></div>'
// Every Bootstrap focus selector that declares a zero outline and draws its ring as a shadow, as the
// CSSOM serializes the forced-colors ring rule's selector list.
const FORCED_RINGS =
	'.form-control:focus, .form-select:focus, .form-check-input:focus, .form-range:focus, .btn:focus-visible, .btn-check:focus-visible + .btn, .nav-link:focus-visible, .navbar-toggler:focus, .accordion-button:focus, .page-link:focus, .btn-close:focus, .focus-ring:focus'

describe('styles entry', () => {
	it('ships its declared order and writes no foreign layer or Bootstrap declarations', () => {
		const adopted = adoptSheet(sheet)
		try {
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			expect(
				scanSheetRules(adopted.sheet)
					.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
					.every(({ rule }) => rule instanceof CSSLayerBlockRule && OWNED.includes(rule.name)),
			).toBe(true)
			expect(
				readPlacement(adopted.sheet).every(
					(entry) => entry.layer !== undefined && OWNED.includes(entry.layer),
				),
			).toBe(true)
		} finally {
			adopted.release()
		}
	})

	it('places every at-rule inside an owned layer and nests no layer, beside planted controls', () => {
		const adopted = adoptSheet(sheet)
		try {
			expect(readAtPlacement(adopted.sheet)).toContainEqual({
				keyword: '@layer',
				name: 'composables',
				layer: undefined,
			})
			expect(collectMisplacedAtRules(adopted.sheet, OWNED)).toEqual([])
			const end = adopted.sheet.cssRules.length
			adopted.sheet.insertRule(
				'@layer composables { @keyframes vn-owned { to { opacity: 0 } } }',
				end,
			)
			expect(collectMisplacedAtRules(adopted.sheet, OWNED)).toEqual([])
			for (const [control, entry] of [
				[
					'@keyframes vn-control { to { opacity: 0 } }',
					{ keyword: '@keyframes', name: 'vn-control', layer: undefined },
				],
				[
					'@layer composables { @layer bootstrap { .vn-control { opacity: 0 } } }',
					{ keyword: '@layer', name: 'composables.bootstrap', layer: 'composables' },
				],
			] as const) {
				const index = adopted.sheet.insertRule(control, adopted.sheet.cssRules.length)
				expect(collectMisplacedAtRules(adopted.sheet, OWNED)).toEqual([entry])
				adopted.sheet.deleteRule(index)
			}
		} finally {
			adopted.release()
		}
	})

	it('pins every Veneer token leaf to the built styles sheet both ways', () => {
		const adopted = adoptSheet(sheet)
		try {
			const declared = collectSheetNames(adopted.sheet).filter(({ name }) =>
				name.startsWith('--vn-'),
			)
			const names = collectLeaves(TOKEN_NAMES.veneer)
				.map(([, name]) => name)
				.sort()
			expect(declared.map(({ name }) => name)).toEqual(names)
			for (const name of Object.values(TOKEN_NAMES.veneer.splitter))
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{ selector: '[data-vn-splitter]', context: '', layer: 'surfaces' },
				])
			for (const name of [
				TOKEN_NAMES.veneer.floater.gap,
				TOKEN_NAMES.veneer.floater.top,
				TOKEN_NAMES.veneer.floater.bottom,
				TOKEN_NAMES.veneer.floater.start,
				TOKEN_NAMES.veneer.floater.end,
			])
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{ selector: '[data-vn-floater]', context: '', layer: 'surfaces' },
				])
			for (const name of [TOKEN_NAMES.veneer.floater.inline, TOKEN_NAMES.veneer.floater.block])
				expect(
					requireValue(declared.find((entry) => entry.name === name)).sites.every(
						({ selector, context, layer }) =>
							selector.startsWith('[data-vn-floater]') && context === '' && layer === 'surfaces',
					),
				).toBe(true)
			for (const name of Object.values(TOKEN_NAMES.veneer.listbox))
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{ selector: '[data-vn-autocomplete]', context: '', layer: 'surfaces' },
					{ selector: '.listbox-sm', context: '', layer: 'modifiers' },
					{ selector: '.listbox-lg', context: '', layer: 'modifiers' },
				])
			expect(
				requireValue(declared.find(({ name }) => name === TOKEN_NAMES.veneer.syntax.gutter)).sites,
			).toEqual([
				{
					selector: `.${CLASS_NAMES.veneer.components.syntax.numbered}`,
					context: '',
					layer: 'components',
				},
			])
			// The avatar declares its size on itself, so the square follows its own font size.
			for (const name of Object.values(TOKEN_NAMES.veneer.avatar))
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{
						selector: `.${CLASS_NAMES.veneer.components.avatar.base}`,
						context: '',
						layer: 'components',
					},
				])
			const paint = collectLeaves(TOKEN_NAMES.veneer)
				.filter(([path]) =>
					['btn', 'caret', 'carousel', 'form', 'navbar', 'table'].includes(path[0] ?? ''),
				)
				.map(([, name]) => name)
				.sort()
			expect(paint).toHaveLength(116)
			// The purple, page, code family, and toast background tokens differ by color mode, so each
			// mode's rule declares them all.
			const modes = collectLeaves(TOKEN_NAMES.veneer)
				.filter(
					([path]) =>
						['page', 'purple'].includes(path[0] ?? '') ||
						(path[0] === 'syntax' && path[1] !== 'gutter') ||
						path.join('.') === 'toast.bg',
				)
				.map(([, name]) => name)
			expect(modes).toHaveLength(17)
			for (const name of modes)
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{
						selector: ':where(:root), :where([data-bs-theme="light"])',
						context: '',
						layer: 'theme',
					},
					{ selector: ':where([data-bs-theme="dark"])', context: '', layer: 'theme' },
				])
			expect(
				declared
					.filter(({ sites }) =>
						sites.every(
							(site) =>
								site.selector === ':where(:root)' && site.context === '' && site.layer === 'theme',
						),
					)
					.map(({ name, sites }) => [name, sites.length]),
			).toEqual(paint.map((name) => [name, 1]))
			const rootless = adoptSheet(sheet.replace(/:where\(:root\)\s*\{[^}]*\}/u, ''))
			try {
				const remaining = collectSheetNames(rootless.sheet).map(({ name }) => name)
				expect(names.filter((name) => !remaining.includes(name))).toEqual(paint)
			} finally {
				rootless.release()
			}
			const incomplete = adoptSheet(sheet.replace('--vn-splitter-size: 50;', ''))
			try {
				const remaining = collectSheetNames(incomplete.sheet).map(({ name }) => name)
				expect(names.filter((name) => !remaining.includes(name))).toEqual(['--vn-splitter-size'])
			} finally {
				incomplete.release()
			}
			const modifiers = collectLeaves(CLASS_NAMES.veneer.modifiers).map(([, name]) => name)
			// The words of a refusal have one role, so their component declares both of their colors.
			const tooltip: readonly string[] = Object.values(TOKEN_NAMES.veneer.status.tooltip)
			for (const name of tooltip)
				expect(requireValue(declared.find((entry) => entry.name === name)).sites).toEqual([
					{
						selector: `.${CLASS_NAMES.veneer.components.status.tooltip}`,
						context: '',
						layer: 'components',
					},
				])
			const colors = declared.filter(
				({ name }) => /^--vn-.*-color$/u.test(name) && !tooltip.includes(name),
			)
			expect(colors.length).toBeGreaterThan(0)
			for (const { sites } of colors)
				expect(
					sites.every(
						({ layer, selector }) =>
							layer === 'modifiers' &&
							(collectSelectorClasses(selector).some((name) => modifiers.includes(name)) ||
								selector.includes(`[${ATTRIBUTE_NAMES.veneer.tone}=`)),
					),
				).toBe(true)
			const planted = adopted.sheet.insertRule(
				'@layer surfaces { [data-vn-drag] { --vn-drag-planted: initial; } }',
				adopted.sheet.cssRules.length,
			)
			expect(
				collectSheetNames(adopted.sheet)
					.map(({ name }) => name)
					.filter((name) => name.startsWith('--vn-')),
			).not.toEqual(names)
			adopted.sheet.deleteRule(planted)
			const late = adopted.sheet.insertRule(
				'@layer composables { [data-vn-drag] { --vn-drag-color: var(--bs-list-group-active-bg); } }',
				adopted.sheet.cssRules.length,
			)
			expect(
				collectSheetNames(adopted.sheet)
					.filter(({ name }) => /^--vn-.*-color$/u.test(name) && !tooltip.includes(name))
					.flatMap(({ sites }) => sites)
					.every(
						({ layer, selector }) =>
							layer === 'modifiers' &&
							(collectSelectorClasses(selector).some((name) => modifiers.includes(name)) ||
								selector.includes(`[${ATTRIBUTE_NAMES.veneer.tone}=`)),
					),
			).toBe(false)
			adopted.sheet.deleteRule(late)
			const foreign = adopted.sheet.insertRule(
				'@layer modifiers { [data-vn-planted="primary"] { --vn-status-color: var(--bs-primary-text-emphasis); } }',
				adopted.sheet.cssRules.length,
			)
			expect(
				collectSheetNames(adopted.sheet)
					.filter(({ name }) => /^--vn-.*-color$/u.test(name) && !tooltip.includes(name))
					.flatMap(({ sites }) => sites)
					.every(
						({ layer, selector }) =>
							layer === 'modifiers' &&
							(collectSelectorClasses(selector).some((name) => modifiers.includes(name)) ||
								selector.includes(`[${ATTRIBUTE_NAMES.veneer.tone}=`)),
					),
			).toBe(false)
			adopted.sheet.deleteRule(foreign)
			const missing = adoptSheet(
				sheet.replace(/\[data-vn-drag\]\.drag-[^{}]+\{\s*--vn-drag-color:[^}]+\}/gu, ''),
			)
			try {
				const remaining = collectSheetNames(missing.sheet)
					.map(({ name }) => name)
					.filter((name) => name.startsWith('--vn-'))
				expect(remaining).not.toEqual(names)
				expect(names.filter((name) => !remaining.includes(name))).toEqual([
					'--vn-drag-color',
					'--vn-drag-tint',
				])
			} finally {
				missing.release()
			}
		} finally {
			adopted.release()
		}
	})

	it('declares Bootstrap component properties on registered components or native meters and never a root name, beside planted controls', () => {
		const adopted = adoptSheet(sheet)
		const stock = adoptSheet(bootstrap)
		try {
			const roots = collectSheetRootNames(stock.sheet)
			const leaves = collectLeaves(TOKEN_NAMES.bootstrap).map(([, name]) => name)
			const components = collectLeaves(CLASS_NAMES.veneer.components).map(([, name]) => name)
			const attributes = collectLeaves(ATTRIBUTE_NAMES).map(([, name]) => name)
			expect(
				collectSheetNames(adopted.sheet)
					.map(({ name }) => name)
					.filter((name) => !name.startsWith('--vn-')),
			).toEqual(
				expect.arrayContaining(['--bs-btn-hover-bg', '--bs-table-bg', '--bs-progress-bar-bg']),
			)
			expect(collectMisplacedNames(adopted.sheet, leaves, roots, components, attributes)).toEqual(
				[],
			)
			for (const [control, name] of [
				['@layer components { .btn-primary { --bs-primary: red; } }', '--bs-primary'],
				['@layer components { .vn-planted { --bs-invented: 1; } }', '--bs-invented'],
				['@layer surfaces { .btn-primary { --bs-btn-color: red; } }', '--bs-btn-color'],
				[
					'@layer modifiers { .contrast-disabled .btn { --bs-btn-disabled-opacity: 1; } }',
					'--bs-btn-disabled-opacity',
				],
				['@layer elements { :where(meter) { --bs-btn-color: red; } }', '--bs-btn-color'],
				['@layer elements { :where(div) { --bs-progress-bg: red; } }', '--bs-progress-bg'],
				['@layer composables { [data-planted] { --bs-toast-bg: red; } }', '--bs-toast-bg'],
				[
					"@layer composables { [data-vn-toaster] > .planted[data-vn-severity='alert'] { --bs-toast-bg: red; } }",
					'--bs-toast-bg',
				],
			] as const) {
				const index = adopted.sheet.insertRule(control, adopted.sheet.cssRules.length)
				expect(collectMisplacedNames(adopted.sheet, leaves, roots, components, attributes)).toEqual(
					[name],
				)
				adopted.sheet.deleteRule(index)
			}
		} finally {
			stock.release()
			adopted.release()
		}
	})

	it('pins every highlight name to the built styles sheet both ways, beside planted controls', () => {
		const names = Object.values(HIGHLIGHT_NAMES).sort()
		const readings = [
			sheet,
			sheet.replaceAll('::highlight(vn-selection)', '::highlight(vn-planted)'),
			sheet.replace(/[^{}]*::highlight\([^)]+\)\s*\{[^}]*\}/gu, ''),
		].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return [
					...new Set(
						scanSheetRules(adopted.sheet).flatMap(({ selector, layer }) =>
							Array.from(
								(selector ?? '').matchAll(/::highlight\(([^)]+)\)/gu),
								(match) => `${layer}:${match[1]}`,
							),
						),
					),
				].sort()
			} finally {
				adopted.release()
			}
		})
		expect(readings[0]).toEqual(names.map((name) => `composables:${name}`))
		expect(readings[1]).not.toEqual(readings[0])
		expect(readings[2]).toEqual([])
		expect(names).toEqual(['vn-match', 'vn-selection'])
	})

	it('writes every engine attribute the built styles sheet selects through its registry leaf, beside planted controls', () => {
		const leaves = new Map(
			collectLeaves(ATTRIBUTE_NAMES).map(([path, name]) => [
				['ATTRIBUTE_NAMES', ...path].join('.'),
				name,
			]),
		)
		const sources = import.meta.glob<string>('../../../src/browser/**/*.ts', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const engines = Object.values(sources)
		const toaster = requireValue(sources['../../../src/browser/VeneerToaster.ts'])
		const readings = (
			[
				[engines, sheet],
				[
					engines.map((source) =>
						source.replace(
							'setAttribute(ATTRIBUTE_NAMES.veneer.drag.grabbed,',
							"setAttribute('data-vn-grabbed',",
						),
					),
					sheet,
				],
				[
					[...engines, "element.setAttribute('data-vn-planted', '')"],
					`${sheet}\n@layer composables { [data-vn-planted] { opacity: 0 } }`,
				],
				[engines, sheet.replace(/[^{}]*\[data-vn-insert[\]=][^{}]*\{[^}]*\}/gu, '')],
				[engines.filter((source) => source !== toaster), sheet],
			] satisfies ReadonlyArray<readonly [readonly string[], string]>
		).map(([texts, text]) => {
			const adopted = adoptSheet(text)
			try {
				const selected = new Set(
					scanSheetRules(adopted.sheet).flatMap(({ selector }) =>
						Array.from((selector ?? '').matchAll(/\[(data-vn-[\w-]+)/gu), (match) => match[1]),
					),
				)
				return [
					...new Set(
						texts.flatMap((source) =>
							Array.from(
								source.matchAll(
									/(?:\.setAttribute|\.toggleAttribute|\.removeAttribute|\.#(?:write|set)|projectVeneerProperty)\(\s*(?:[^,()]+,\s*){0,2}(?:(ATTRIBUTE_NAMES(?:\.\w+)+)|['"`](data-vn-[\w-]+)['"`])/gu,
								),
								(match) =>
									match[2] === undefined
										? `${leaves.get(match[1] ?? '')}:constant`
										: `${match[2]}:literal`,
							),
						),
					),
				]
					.filter((entry) => selected.has(entry.slice(0, entry.indexOf(':'))))
					.sort()
			} finally {
				adopted.release()
			}
		})
		const written = [
			'data-vn-block',
			'data-vn-changed',
			'data-vn-chosen',
			'data-vn-copier-copied',
			'data-vn-copier-failed',
			'data-vn-grabbed',
			'data-vn-editor-empty',
			'data-vn-inline',
			'data-vn-insert',
			'data-vn-place',
			'data-vn-slow',
			'data-vn-over',
			'data-vn-paused',
			'data-vn-captured',
			'data-vn-severity',
			'data-vn-swipeable',
			'data-vn-vertical',
		]
		const names = [...leaves.values()]
		expect(readings[0]).toEqual([...written].sort().map((name) => `${name}:constant`))
		expect(written.every((name) => names.includes(name))).toBe(true)
		expect(readings[1]).not.toEqual(readings[0])
		expect(readings[1]?.filter((entry) => entry.endsWith(':literal'))).toEqual([
			'data-vn-grabbed:literal',
		])
		expect(readings[2]?.filter((entry) => entry.endsWith(':literal'))).toEqual([
			'data-vn-planted:literal',
		])
		expect(names).not.toContain('data-vn-planted')
		expect(readings[3]).toEqual(readings[0]?.filter((entry) => entry !== 'data-vn-insert:constant'))
		const stack = [
			'data-vn-paused:constant',
			'data-vn-severity:constant',
			'data-vn-swipeable:constant',
		]
		expect(readings[4]).toEqual(readings[0]?.filter((entry) => !stack.includes(entry)))
	})

	it('pins every Veneer class leaf to the built styles sheet both ways', () => {
		const adopted = adoptSheet(sheet)
		try {
			const names = [...new Set(collectLeaves(CLASS_NAMES.veneer).map(([, name]) => name))].sort()
			expect(collectSheetClasses(adopted.sheet)).toEqual(names)
			const planted = adopted.sheet.insertRule(
				'@layer modifiers { [data-vn-drag].drag-planted { --vn-drag-color: initial; } }',
				adopted.sheet.cssRules.length,
			)
			expect(collectSheetClasses(adopted.sheet)).not.toEqual(names)
			adopted.sheet.deleteRule(planted)
			expect(collectSheetClasses(adopted.sheet)).not.toEqual(
				names.filter((name) => name !== CLASS_NAMES.veneer.modifiers.drag.success),
			)
			expect(collectSheetClasses(adopted.sheet)).toEqual(names)
		} finally {
			adopted.release()
		}
	})

	it("routes no root Bootstrap radius or shadow name through a factor, so each resolves to Bootstrap's value in light and dark, beside a planted route (D-2)", () => {
		const stock = adoptSheet(bootstrap)
		const dark = render('<div data-bs-theme="dark"></div>')
		try {
			const names = collectSheetRootNames(stock.sheet).filter((name) => /radius|shadow/u.test(name))
			expect(names).toEqual(
				expect.arrayContaining([
					'--bs-border-radius',
					'--bs-border-radius-sm',
					'--bs-border-radius-lg',
					'--bs-border-radius-pill',
					'--bs-box-shadow',
					'--bs-box-shadow-sm',
					'--bs-box-shadow-lg',
					'--bs-box-shadow-inset',
				]),
			)
			const route =
				'@layer theme { :where(:root) { --bs-border-radius: calc(0.375rem * var(--vn-radius, 1)); } }'
			const declared = [sheet, `${sheet}\n${route}`].map((text) => {
				const adopted = adoptSheet(text)
				try {
					return collectSheetNames(adopted.sheet)
						.map(({ name }) => name)
						.filter((name) => names.includes(name))
				} finally {
					adopted.release()
				}
			})
			expect(declared).toEqual([[], ['--bs-border-radius']])
			// Bootstrap stays adopted throughout, so each reading adds only the styles layers over it.
			const added: ReadonlyArray<readonly string[]> = [[], [sheet], [sheet, route]]
			const readings = added.map((texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				try {
					return names.flatMap((name) => [
						`light ${name} ${readRootToken(name)}`,
						`dark ${name} ${readToken(dark, name)}`,
					])
				} finally {
					for (const adopted of sheets) adopted.release()
				}
			})
			const alone = requireValue(readings[0])
			expect(alone.every((reading) => !reading.endsWith(' '))).toBe(true)
			expect(alone).toContain('light --bs-border-radius 0.375rem')
			expect(readings[1]).toEqual(alone)
			expect(
				requireValue(readings[2])
					.filter((reading, index) => reading !== alone[index])
					.map((reading) => reading.split(' ').slice(0, 2).join(' ')),
			).toEqual(['light --bs-border-radius', 'dark --bs-border-radius'])
		} finally {
			dark.remove()
			stock.release()
		}
	})

	it("leaves Bootstrap's linear fade on every .fade surface, beside a planted Veneer ease (I-2)", () => {
		const fixture = render(FADES)
		try {
			const planted = `@layer components { .fade { transition-timing-function: ${EASE}; } }`
			const readings = [[bootstrap], [bootstrap, sheet], [bootstrap, sheet, planted]].map(
				(texts) => {
					const sheets = texts.map((text) => adoptSheet(text))
					try {
						return Array.from(fixture.children, (element) =>
							['transition-property', 'transition-duration', 'transition-timing-function']
								.map((property) => readStyle(element, property))
								.join(' '),
						)
					} finally {
						for (const adopted of sheets) adopted.release()
					}
				},
			)
			expect(readings[0]).toEqual(Array.from(fixture.children, () => 'opacity 0.15s linear'))
			expect(readings[1]).toEqual(readings[0])
			expect(readings[2]).toEqual(Array.from(fixture.children, () => `opacity 0.15s ${EASE}`))
		} finally {
			fixture.remove()
		}
	})

	it("routes no component Bootstrap radius or shadow name through a factor, so each resolves to Bootstrap's value on its component in light and dark, beside a planted route (D-2)", () => {
		const stock = adoptSheet(bootstrap)
		try {
			// Each lone class Bootstrap's built sheet declares a component radius or shadow name on.
			const rows = [
				...new Set(
					flattenRules(stock.sheet).flatMap(({ selector, declarations }) =>
						selector
							.split(',')
							.map((part) => part.trim())
							.filter((part) => /^\.[a-z][\w-]*$/u.test(part))
							.flatMap((part) =>
								declarations
									.filter(({ property }) => /^--bs-[\w-]*(?:radius|shadow)/u.test(property))
									.map(({ property }) => `${part.slice(1)} ${property}`),
							),
					),
				),
			].map((row) => row.split(' '))
			const names = [...new Set(rows.map(([, name]) => requireValue(name)))]
			expect(names).toEqual(
				expect.arrayContaining([
					'--bs-accordion-border-radius',
					'--bs-accordion-btn-focus-box-shadow',
					'--bs-accordion-inner-border-radius',
					'--bs-alert-border-radius',
					'--bs-badge-border-radius',
					'--bs-breadcrumb-border-radius',
					'--bs-btn-active-shadow',
					'--bs-btn-border-radius',
					'--bs-btn-box-shadow',
					'--bs-btn-close-focus-shadow',
					'--bs-btn-focus-box-shadow',
					'--bs-btn-focus-shadow-rgb',
					'--bs-card-border-radius',
					'--bs-card-box-shadow',
					'--bs-card-inner-border-radius',
					'--bs-dropdown-border-radius',
					'--bs-dropdown-box-shadow',
					'--bs-dropdown-inner-border-radius',
					'--bs-list-group-border-radius',
					'--bs-modal-border-radius',
					'--bs-modal-box-shadow',
					'--bs-modal-inner-border-radius',
					'--bs-nav-pills-border-radius',
					'--bs-nav-tabs-border-radius',
					'--bs-navbar-toggler-border-radius',
					'--bs-offcanvas-box-shadow',
					'--bs-pagination-border-radius',
					'--bs-pagination-focus-box-shadow',
					'--bs-popover-border-radius',
					'--bs-popover-box-shadow',
					'--bs-popover-inner-border-radius',
					'--bs-progress-border-radius',
					'--bs-progress-box-shadow',
					'--bs-toast-border-radius',
					'--bs-toast-box-shadow',
					'--bs-tooltip-border-radius',
				]),
			)
			expect(rows.map((row) => row.join(' '))).toEqual(
				expect.arrayContaining([
					'btn --bs-btn-border-radius',
					'btn-lg --bs-btn-border-radius',
					'btn-sm --bs-btn-border-radius',
					'card --bs-card-border-radius',
					'pagination-lg --bs-pagination-border-radius',
				]),
			)
			const route =
				'@layer components { .card { --bs-card-border-radius: calc(var(--bs-border-radius) * var(--vn-radius, 1)); } }'
			const declared = [sheet, `${sheet}\n${route}`].map((text) => {
				const adopted = adoptSheet(text)
				try {
					return collectSheetNames(adopted.sheet)
						.map(({ name }) => name)
						.filter((name) => names.includes(name))
				} finally {
					adopted.release()
				}
			})
			// The paint partial points only the focus paint at the root focus-ring tokens, and the native
			// meter carries the progress radius, and the outer button sizes their own; none reads a factor.
			const owned = [
				'--bs-accordion-btn-focus-box-shadow',
				'--bs-btn-border-radius',
				'--bs-btn-close-focus-shadow',
				'--bs-btn-focus-box-shadow',
				'--bs-btn-focus-shadow-rgb',
				'--bs-pagination-focus-box-shadow',
				'--bs-progress-border-radius',
			]
			expect(declared).toEqual([owned, [...owned, '--bs-card-border-radius'].sort()])
			const classes = [...new Set(rows.map(([name]) => requireValue(name)))]
			const markup = `${classes.map((name) => `<div class="${name}"></div>`).join('')}<meter value="0.5"></meter>`
			const fixture = render(
				`<div data-bs-theme="light">${markup}</div><div data-bs-theme="dark">${markup}</div>`,
			)
			try {
				// Bootstrap stays adopted throughout, so each reading adds only the styles layers over it.
				const added: ReadonlyArray<readonly string[]> = [[], [sheet], [sheet, route]]
				const readings = added.map((texts) => {
					const sheets = texts.map((text) => adoptSheet(text))
					try {
						return Array.from(fixture.children).flatMap((root) =>
							rows.map(
								([name, property]) =>
									`${root.getAttribute('data-bs-theme')} .${name} ${property} ${readToken(requireValue(root.children[classes.indexOf(requireValue(name))]), requireValue(property))}`,
							),
						)
					} finally {
						for (const adopted of sheets) adopted.release()
					}
				})
				const alone = requireValue(readings[0])
				expect(alone).toHaveLength(rows.length * 2)
				expect(alone).toContain('light .btn --bs-btn-border-radius 0.375rem')
				expect(alone).toContain('dark .card --bs-card-border-radius 0.375rem')
				expect(readings[1]).toEqual(alone)
				expect(
					requireValue(readings[2])
						.filter((reading, index) => reading !== alone[index])
						.map((reading) => reading.split(' ').slice(0, 3).join(' ')),
				).toEqual(['light .card --bs-card-border-radius', 'dark .card --bs-card-border-radius'])
				const styled = adoptSheet(sheet)
				try {
					expect(
						Array.from(fixture.children).flatMap((root) =>
							['meter', ':scope > .progress'].map((selector) =>
								readToken(
									requireValue(root.querySelector(selector)),
									'--bs-progress-border-radius',
								),
							),
						),
					).toEqual(['0.375rem', '0.375rem', '0.375rem', '0.375rem'])
				} finally {
					styled.release()
				}
			} finally {
				fixture.remove()
			}
		} finally {
			stock.release()
		}
	})

	it("keeps Bootstrap's own transform and fade transitions on the modal dialog and the carousel fade, beside a planted Veneer ease (I-2)", () => {
		const fixture = render(SLIDES)
		try {
			const targets = Array.from(fixture.querySelectorAll('.modal-dialog, .carousel-item'))
			const planted = `@layer components { .modal-dialog, .carousel-item { transition-timing-function: ${EASE}; } }`
			const readings = [[bootstrap], [bootstrap, sheet], [bootstrap, sheet, planted]].map(
				(texts) => {
					const sheets = texts.map((text) => adoptSheet(text))
					try {
						return targets.map((element) =>
							[
								'transition-property',
								'transition-duration',
								'transition-timing-function',
								'transition-delay',
							]
								.map((property) => readStyle(element, property))
								.join(' '),
						)
					} finally {
						for (const adopted of sheets) adopted.release()
					}
				},
			)
			expect(readings[0]).toEqual([
				'transform 0.3s ease-out 0s',
				'transform 0.3s ease-out 0s',
				'opacity 0.6s ease-in-out 0s',
				'opacity 0.6s ease-in-out 0s',
				'opacity 0s ease 0.6s',
				'opacity 0.6s ease-in-out 0s',
			])
			expect(readings[1]).toEqual(readings[0])
			expect(readings[2]).toEqual(
				requireValue(readings[0]).map((reading) =>
					reading.replace(/ (?:ease-out|ease-in-out|ease) /u, ` ${EASE} `),
				),
			)
		} finally {
			fixture.remove()
		}
	})

	it("leaves a bare dialog Bootstrap's opacity fade only, before and after .show and under reduced motion, beside a planted scale and blur (I-1)", async () => {
		const planted =
			'@layer components { .modal, .modal-dialog, .modal-backdrop, dialog { transition: transform 0.2s ease; transform: scale(0.96); filter: blur(2px); } }'
		try {
			const looks: string[][][] = []
			for (const motion of [true, false]) {
				await stageMedia({ motion })
				// Each reading adopts its sheets before the fixture exists, so no fade is mid-flight when it reads.
				looks.push(
					[[bootstrap], [bootstrap, sheet], [bootstrap, sheet, planted]].map((texts) => {
						const sheets = texts.map((text) => adoptSheet(text))
						const fixture = render(MODALS)
						try {
							return Array.from(
								fixture.querySelectorAll('.modal, .modal-dialog, .modal-backdrop, dialog'),
								(element) =>
									`${element.className || element.localName} | ${MOTION.map((property) => readStyle(element, property)).join(' | ')}`,
							)
						} finally {
							fixture.remove()
							for (const adopted of sheets) adopted.release()
						}
					}),
				)
			}
			const [full, reduced] = looks
			expect(requireValue(full)[0]).toEqual([
				'modal fade | 0 | none | none | none | none | opacity | 0.15s | linear | 0s | none',
				'modal-dialog | 1 | matrix(1, 0, 0, 1, 0, -50) | none | none | none | transform | 0.3s | ease-out | 0s | none',
				'modal fade show | 1 | none | none | none | none | opacity | 0.15s | linear | 0s | none',
				'modal-dialog | 1 | none | none | none | none | transform | 0.3s | ease-out | 0s | none',
				'modal-backdrop fade | 0 | none | none | none | none | opacity | 0.15s | linear | 0s | none',
				'modal-backdrop fade show | 0.5 | none | none | none | none | opacity | 0.15s | linear | 0s | none',
				'dialog | 1 | none | none | none | none | all | 0s | ease | 0s | none',
			])
			// Reduced motion keeps Bootstrap's transforms and opacities and drops only its transitions.
			expect(requireValue(reduced)[0]).toEqual([
				'modal fade | 0 | none | none | none | none | none | 0s | ease | 0s | none',
				'modal-dialog | 1 | matrix(1, 0, 0, 1, 0, -50) | none | none | none | none | 0s | ease | 0s | none',
				'modal fade show | 1 | none | none | none | none | none | 0s | ease | 0s | none',
				'modal-dialog | 1 | none | none | none | none | none | 0s | ease | 0s | none',
				'modal-backdrop fade | 0 | none | none | none | none | none | 0s | ease | 0s | none',
				'modal-backdrop fade show | 0.5 | none | none | none | none | none | 0s | ease | 0s | none',
				'dialog | 1 | none | none | none | none | all | 0s | ease | 0s | none',
			])
			for (const look of looks) {
				const [stock, styled, scaled] = look
				expect(requireValue(styled)).toEqual(requireValue(stock))
				expect(
					requireValue(scaled)
						.filter((reading, index) => reading !== requireValue(stock)[index])
						.map((reading) => requireValue(reading.split(' | ')[0])),
				).toEqual(requireValue(stock).map((reading) => requireValue(reading.split(' | ')[0])))
			}
		} finally {
			await releaseMedia()
		}
	})

	it("keeps Bootstrap's base 5% stripe, 10% press, and 7.5% hover on a plain striped table in light and dark, beside a planted 12% stripe (I-3)", () => {
		const fixture = render(
			`<div data-bs-theme="light">${STRIPES}</div><div data-bs-theme="dark">${STRIPES}</div>`,
		)
		try {
			const planted =
				'@layer components { .table { --bs-table-striped-bg: color-mix(in srgb, var(--bs-border-color) 12%, transparent); } }'
			const readings = [[bootstrap], [bootstrap, sheet], [bootstrap, sheet, planted]].map(
				(texts) => {
					const sheets = texts.map((text) => adoptSheet(text))
					try {
						return Array.from(fixture.children).flatMap((root) => {
							const table = requireValue(root.querySelector('table'))
							const cell = requireValue(root.querySelector('td'))
							const mode = root.getAttribute('data-bs-theme')
							return [
								`${mode} striped ${readToken(table, '--bs-table-striped-bg')}`,
								`${mode} active ${readToken(table, '--bs-table-active-bg')}`,
								`${mode} hover ${readToken(table, '--bs-table-hover-bg')}`,
								`${mode} cell ${readToken(cell, '--bs-table-bg-type')}`,
							]
						})
					} finally {
						for (const adopted of sheets) adopted.release()
					}
				},
			)
			expect(readings[0]).toEqual([
				'light striped rgba(0, 0, 0, 0.05)',
				'light active rgba(0, 0, 0, 0.1)',
				'light hover rgba(0, 0, 0, 0.075)',
				'light cell rgba(0, 0, 0, 0.05)',
				'dark striped rgba(255, 255, 255, 0.05)',
				'dark active rgba(255, 255, 255, 0.1)',
				'dark hover rgba(255, 255, 255, 0.075)',
				'dark cell rgba(255, 255, 255, 0.05)',
			])
			expect(readings[1]).toEqual(readings[0])
			expect(
				requireValue(readings[2])
					.filter((reading, index) => reading !== requireValue(readings[0])[index])
					.map((reading) => reading.split(' ').slice(0, 2).join(' ')),
			).toEqual(['light striped', 'light cell', 'dark striped', 'dark cell'])
		} finally {
			fixture.remove()
		}
	})

	it('declares !important only in the utilities layer and only on a property a Bootstrap utility declares !important, beside planted declarations in another layer, outside every layer, and on another property (D-4)', () => {
		const stock = adoptSheet(bootstrap)
		try {
			// Bootstrap writes every utility's important declaration outside every layer.
			const utility = new Set(
				readPlacement(stock.sheet)
					.filter(({ important, layered }) => important && !layered)
					.map(({ property }) => property),
			)
			expect([...utility]).toEqual(
				expect.arrayContaining(['border-top-style', 'overflow-x', 'overflow-y']),
			)
			const readings = [
				sheet,
				`${sheet}\n@layer components { .vn-planted { color: red !important; } }`,
				`${sheet}\n.vn-planted { color: red !important; }`,
				`${sheet}\n@layer utilities { .vn-planted { scroll-snap-type: x mandatory !important; } }`,
			].map((text) => {
				const adopted = adoptSheet(text)
				try {
					const declared = readPlacement(adopted.sheet).filter(({ important }) => important)
					return {
						sites: declared.map(({ selector, property }) => `${selector} ${property}`),
						strays: declared
							.filter(({ layer, property }) => layer !== 'utilities' || !utility.has(property))
							.map(({ selector, property, layer }) => `${layer} ${selector} ${property}`),
					}
				} finally {
					adopted.release()
				}
			})
			// Today's sites: the dashed border over Bootstrap's border shorthand, the responsive
			// border sides over Bootstrap's border-0, the hidden attribute over the display utilities,
			// and the responsive overflow classes over Bootstrap's overflow utilities.
			expect(requireValue(readings[0]).sites).toEqual(
				expect.arrayContaining([
					'.border-dashed border-top-style',
					'.border-dashed border-left-style',
					'.border-lg-end border-right-width',
					'[hidden] display',
					'.overflow-md-auto overflow-x',
					'.overflow-y-xxl-scroll overflow-y',
				]),
			)
			expect(readings.map(({ strays }) => strays)).toEqual([
				[],
				['components .vn-planted color'],
				['undefined .vn-planted color'],
				['utilities .vn-planted scroll-snap-type'],
			])
		} finally {
			stock.release()
		}
	})

	it('declares no root scrollbar-gutter, so the root keeps its own gutter, beside a planted root gutter and a planted gutter off the root (D-5)', () => {
		const readings = [
			[],
			[sheet],
			[`${sheet}\n@layer components { .vn-planted { scrollbar-gutter: stable; } }`],
			[`${sheet}\n@layer reset { html { scrollbar-gutter: stable; } }`],
		].map((texts) => {
			const sheets = texts.map((text) => adoptSheet(text))
			try {
				return {
					declared: sheets.flatMap(({ sheet: adopted }) =>
						scanSheetRules(adopted).flatMap(({ rule, layer }) =>
							rule instanceof CSSStyleRule &&
							rule.style.getPropertyValue('scrollbar-gutter') !== '' &&
							document.documentElement.matches(rule.selectorText)
								? [`${layer} ${rule.selectorText}`]
								: [],
						),
					),
					resolved: readStyle(document.documentElement, 'scrollbar-gutter'),
				}
			} finally {
				for (const adopted of sheets) adopted.release()
			}
		})
		expect(readings).toEqual([
			{ declared: [], resolved: 'auto' },
			{ declared: [], resolved: 'auto' },
			{ declared: [], resolved: 'auto' },
			{ declared: ['reset html'], resolved: 'stable' },
		])
	})

	it('gives each token the value that the enterprise-veneer skill states for a page without it, beside a planted value', () => {
		const files = import.meta.glob<string>('../../../skills/enterprise-veneer/**/*.md', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		const tokens = Object.values(files).flatMap(readSkillTokens)
		const stated = Object.values(files)
			.flatMap(readSkillTables)
			.flat()
			.filter(
				({ Token, Effect = '' }) => Token !== undefined && / without (?:it|them)\b/u.test(Effect),
			)
			.flatMap(({ Token = '' }) => readSkillSpans(Token))
		expect(tokens.map(({ token }) => token)).toEqual(stated)
		expect(tokens.length).toBeGreaterThan(0)
		expect(
			[...tokens, { token: '--vn-tree-indent', value: '9rem' }].flatMap(({ token, value }) => {
				const held = readTokenDefaults(sheet, token)
				return held.length === 1 && held[0] === value ? [] : [[token, value, ...held]]
			}),
		).toEqual([['--vn-tree-indent', '9rem', '1.25rem']])
	})

	it('holds a name for every value that the enterprise-veneer skill gives an uppercase word of a class or a token, beside a planted value', () => {
		const words = Array.from(
			skill.matchAll(/`([A-Z]+)` (?:is|with) (`[^.]+)\./gu),
			([, word = '', values = '']) => [word, readSkillSpans(values)] as const,
		)
		expect(words.map(([word]) => word)).toEqual(['KEY', 'BREAKPOINT', 'SIDE', 'FAMILY'])
		const held = new Set(
			[CLASS_NAMES.veneer, CLASS_NAMES.bootstrap, TOKEN_NAMES.veneer].flatMap((registry) =>
				collectLeaves(registry).map(([, name]) => name),
			),
		)
		const { class: cells, token } = collectSkillNames(skill)
		// A class with a word stands in the other cells too. The `Class` cells give each `N` its numbers.
		const names = new Set([
			...cells,
			...readSkillSpans(skill).filter((span) => /^[a-z](?!.*-N\b)[\w-]*$/u.test(span)),
		])
		const [stated, planted] = [
			words,
			words.map(([word, values]) => [word, [...values, 'planted']] as const),
		].map((entries) =>
			[...names, ...token]
				.filter((name) => entries.some(([word]) => name.includes(word)))
				.flatMap((name) =>
					entries.reduce(
						(forms, [word, values]) =>
							forms.flatMap((form) =>
								form.includes(word) ? values.map((value) => form.replace(word, value)) : [form],
							),
						[name],
					),
				)
				.filter((name) => !held.has(name)),
		)
		expect(stated).toEqual([])
		expect(planted).toEqual(
			expect.arrayContaining([
				'callout-planted',
				'svh-planted-25',
				'border-lg-planted',
				'syntax-planted',
				'text-planted-emphasis',
				'border-planted',
				'd-planted-none',
			]),
		)
	})

	it('records every rule that redeclares Bootstrap selectors in the additions table both ways, beside a planted row and a planted rule (D-7)', () => {
		const stock = adoptSheet(bootstrap)
		try {
			const columns = ['Selector', 'Layer', 'Condition', 'Admission']
			const planted = guide.replace(
				/(\|\s*Selector\s*\|\s*Layer\s*\|\s*Condition\s*\|\s*Admission\s*\|\n[^\n]*\n)/u,
				'$1| `.badge` | `components` | all | `token` |\n',
			)
			const rule = '@layer components { .badge { --bs-badge-color: var(--bs-white); } }'
			const readings = [
				[sheet, guide],
				[sheet, planted],
				[`${sheet}\n${rule}`, guide],
			].map(([text, markdown]) => {
				const adopted = adoptSheet(requireValue(text))
				try {
					// The D-6 case reads the admission cell.
					const recorded = readGuideRows(
						requireValue(markdown),
						'Additions',
						columns,
						'additions record',
					).map((row) => row.slice(0, 3).join(' | '))
					const redeclared = readRedeclarations(adopted.sheet, stock.sheet).map(
						({ selector, layer, condition }) => `${selector} | ${layer} | ${condition}`,
					)
					return {
						recorded,
						redeclared,
						covered: redeclared.every((entry) => recorded.includes(entry)),
						present: recorded.every((entry) => redeclared.includes(entry)),
					}
				} finally {
					adopted.release()
				}
			})
			const [baseline] = readings
			expect(new Set(baseline?.recorded).size).toBe(baseline?.recorded.length)
			expect(baseline?.redeclared).toEqual(
				expect.arrayContaining([
					'.btn-primary | components | all',
					'.form-range::-webkit-slider-thumb | components | all',
					'.placeholder-wave | components | @media (prefers-reduced-motion: reduce)',
					'.placeholder, .spinner-grow | components | @media (forced-colors: active)',
					'.vr | components | @media (forced-colors: active)',
					`${FORCED_RINGS} | components | @media (forced-colors: active)`,
					':where(.dropdown-item, .list-group-item):where(:not([class~="list-group-item-primary"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-secondary"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-success"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-info"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-warning"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-danger"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-light"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-dark"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])))):where(:focus-visible) | reset | all',
				]),
			)
			// An opt-in class, a scope bound, or an engine attribute keeps a rule out of the record.
			expect(
				baseline?.redeclared.filter((entry) =>
					/\blevel\b|\bsteps\b|\btimeline\b|form-control-flush|data-vn-/u.test(entry),
				),
			).toEqual([])
			expect(readings.map(({ covered, present }) => ({ covered, present }))).toEqual([
				{ covered: true, present: true },
				{ covered: true, present: false },
				{ covered: false, present: true },
			])
		} finally {
			stock.release()
		}
	})

	it("admits every rule on Bootstrap classes alone as a token, state, motion, or forced addition recorded with its admission, keeps each token's Bootstrap value in light and dark, and leaves the card's active tab its card fill (D-6)", () => {
		const parsed = new CSSStyleSheet()
		parsed.replaceSync(sheet)
		const stock = adoptSheet(bootstrap)
		try {
			const redeclared = readRedeclarations(parsed, stock.sheet)
			expect
				.soft(
					redeclared.flatMap(({ selector, refusals }) =>
						refusals.map((refusal) => `${selector}: ${refusal}`),
					),
				)
				.toEqual([])
			// Each custom property a token rule declares on a selector of classes alone, as `selector property`.
			const rows = [
				...new Set(
					redeclared
						.filter(({ admission, condition }) => admission === 'token' && condition === 'all')
						.flatMap(({ selector, declarations }) =>
							extractSelectors(selector)
								.filter((complex) => /^\.[\w-]+(?:(?:\s*>\s*|\s+)?\.[\w-]+)*$/u.test(complex))
								.flatMap((complex) =>
									declarations
										.filter(({ property }) => property.startsWith('--'))
										.map(({ property }) => `${complex} ${property}`),
								),
						),
				),
			].map((row) => row.split(' '))
			const subjects = [...new Set(rows.map(([complex]) => requireValue(complex)))]
			const markup = subjects
				.map((complex) =>
					complex
						.split(/\s*>\s*|\s+/u)
						.reduceRight(
							(inner, compound, index, compounds) =>
								`<div class="${compound.split('.').join(' ').trim()}"${index === compounds.length - 1 ? ` data-subject="${complex}"` : ''}>${inner}</div>`,
							'',
						),
				)
				.join('')
			// Bootstrap stays adopted throughout, so each reading adds only the styles layers over it. Each
			// reading renders its own fixture, because a rendered tab would transition to the added paint.
			const readings = [[], [sheet]].map((texts) => {
				const sheets = texts.map((text) => adoptSheet(text))
				const fixture = render(
					`<div data-bs-theme="light">${markup}${CARD}</div><div data-bs-theme="dark">${markup}${CARD}</div>`,
				)
				try {
					return Array.from(fixture.children).map((root) => ({
						tokens: rows.map(
							([complex, property]) =>
								`${root.getAttribute('data-bs-theme')} ${complex} ${property} ${readToken(requireValue(Array.from(root.querySelectorAll('[data-subject]')).find((element) => element.getAttribute('data-subject') === complex)), requireValue(property))}`,
						),
						tab: ['background-color', 'border-bottom-color'].map((property) =>
							readStyle(requireValue(root.querySelector('.card .nav-link.active')), property),
						),
					}))
				} finally {
					fixture.remove()
					for (const adopted of sheets) adopted.release()
				}
			})
			const [alone, added] = readings
			expect(rows.map((row) => row.join(' '))).toEqual(
				expect.arrayContaining([
					'.btn-primary --bs-btn-hover-bg',
					'.btn-outline-danger --bs-btn-color',
					'.table-dark --bs-table-hover-bg',
					'.pagination --bs-pagination-focus-box-shadow',
					'.progress-stacked --bs-progress-bar-bg',
					'.btn --bs-btn-focus-box-shadow',
					'.btn-outline-dark --bs-btn-focus-shadow-rgb',
					'.navbar --bs-navbar-toggler-focus-width',
				]),
			)
			expect(requireValue(alone).flatMap(({ tokens }) => tokens)).toContain(
				'light .btn-primary --bs-btn-hover-bg #0b5ed7',
			)
			// A bare `.btn` carries no variant channels, so Bootstrap's own ring resolves to nothing there; the
			// paint cases read that ring on `btn-primary`.
			expect(
				requireValue(alone)
					.flatMap(({ tokens }) => tokens)
					.filter((reading) => !/ .btn --bs-btn-focus-box-shadow $/u.test(reading))
					.every((reading) => !reading.endsWith(' ')),
			).toBe(true)
			expect(requireValue(added).map(({ tokens }) => tokens)).toEqual(
				requireValue(alone).map(({ tokens }) => tokens),
			)
			expect(requireValue(alone).map(({ tab }) => tab)).toEqual([
				['rgb(1, 2, 3)', 'rgb(1, 2, 3)'],
				['rgb(1, 2, 3)', 'rgb(1, 2, 3)'],
			])
			expect
				.soft(requireValue(added).map(({ tab }) => tab))
				.toEqual(requireValue(alone).map(({ tab }) => tab))
			const derived = redeclared.map(
				({ selector, layer, condition, admission }) =>
					`${selector} | ${layer} | ${condition} | ${admission}`,
			)
			const recorded = readGuideRows(
				guide,
				'Additions',
				['Selector', 'Layer', 'Condition', 'Admission'],
				'additions record',
			).map((row) => row.join(' | '))
			expect(derived).toEqual(
				expect.arrayContaining([
					'.btn-primary | components | all | token',
					'.nav-tabs .nav-link[aria-current]:not([aria-current="false"], [aria-current=""], .disabled, :disabled, .active) | components | all | state',
					'.placeholder-wave | components | @media (prefers-reduced-motion: reduce) | motion',
					'.placeholder, .spinner-grow | components | @media (forced-colors: active) | forced',
					'.vr | components | @media (forced-colors: active) | forced',
					`${FORCED_RINGS} | components | @media (forced-colors: active) | forced`,
					'.btn | components | all | token',
					'.navbar-toggler:focus | components | all | token',
					'.blockquote-footer::before | components | all | token',
					':where(.dropdown-item, .list-group-item):where(:not([class~="list-group-item-primary"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-secondary"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-success"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-info"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-warning"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-danger"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-light"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-dark"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])))):where(:focus-visible) | reset | all | focus',
					':where(.dropdown-item, .list-group-item):where(:not([class~="list-group-item-primary"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-secondary"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-success"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-info"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-warning"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-danger"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-light"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])), [class~="list-group-item-dark"]:is(.active, [aria-current]:not([aria-current="false"], [aria-current=""])))):where(.active:focus-visible, [aria-current]:not([aria-current="false"], [aria-current=""]):focus-visible) | reset | all | focus',
				]),
			)
			expect({
				unrecorded: derived.filter((entry) => !recorded.includes(entry)),
				underived: recorded.filter((entry) => !derived.includes(entry)),
			}).toEqual({ unrecorded: [], underived: [] })
		} finally {
			stock.release()
		}
	})
})
