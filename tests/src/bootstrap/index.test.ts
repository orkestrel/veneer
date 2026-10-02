import sheet from '../../../dist/src/bootstrap/index.css?raw'
import bundled from '../../fixtures/bootstrap/bundled.scss?inline'
import layered from '../../fixtures/bootstrap/alone-layered.scss?inline'
import inventory from '../../fixtures/bootstrap/oracle.json?raw'
import engine from '../../fixtures/bootstrap/engine.json?raw'
import pass from '../../fixtures/bootstrap/pass.json?raw'
import guide from '../../../guides/veneer.md?raw'
import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	BOOTSTRAP_LAYER_CONTROL,
	LAYER_ORDER,
	LAYER_STATEMENT,
	collectLeaves,
	collectPaths,
	joinKeys,
	collectInventoryNames,
	collectInventoryRootNames,
	collectInventoryRules,
	isInventoryRecord,
	isEngineRecord,
	collectInventoryClasses,
	scanBootstrapSources,
	readDepartures,
	isSassPassRecord,
} from '../../setup.js'
import {
	adoptSheet,
	collectSheetNames,
	collectSheetClasses,
	collectSheetRootNames,
	flattenRules,
	readLayerNames,
	readPlacement,
	readKeyframes,
	readSequences,
	readLayerExceptions,
	scanSheetRules,
} from '../../setupStyles.js'

describe('bootstrap entry', () => {
	it('pins every Bootstrap class leaf to the inventory both ways', () => {
		const parsed: unknown = JSON.parse(inventory)
		const writes: unknown = JSON.parse(engine)
		const record = requireValue(isInventoryRecord(parsed) ? parsed : undefined)
		const evidence = requireValue(isEngineRecord(writes) ? writes : undefined)
		const declared = collectInventoryClasses(record, evidence).map(({ name }) => name)
		const names = collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => name)
			.sort()
		expect(names).toEqual(declared)
		const renamed = {
			...CLASS_NAMES.bootstrap,
			components: { ...CLASS_NAMES.bootstrap.components, h1: 'renamed-control' },
		}
		const control = collectLeaves(renamed)
			.map(([, name]) => name)
			.sort()
		expect(control).not.toEqual(declared)
		const appended = collectInventoryClasses(
			{
				...record,
				nodes: [
					...record.nodes,
					{
						kind: 'rule',
						line: requireValue(record.regions.find(({ partial }) => partial === 'scss/_type.scss'))
							.firstLine,
						selector: '.appended-control',
						declarations: [{ property: 'color', value: 'red', important: false }],
					},
				],
			},
			evidence,
		).map(({ name }) => name)
		expect(appended).toContain('appended-control')
		expect(names).not.toEqual(appended)
	})

	it('derives every Bootstrap class category and key path from the inventory', () => {
		const parsed: unknown = JSON.parse(inventory)
		const writes: unknown = JSON.parse(engine)
		const record = requireValue(isInventoryRecord(parsed) ? parsed : undefined)
		const evidence = requireValue(isEngineRecord(writes) ? writes : undefined)
		const declared = collectInventoryClasses(record, evidence)
		const categories = new Map(declared.map(({ name, category }) => [name, category]))
		const paths = new Map(
			Object.keys(CLASS_NAMES.bootstrap).flatMap((category) =>
				collectPaths(
					declared.filter((entry) => entry.category === category).map(({ name }) => name),
				).map(([path, name]) => [name, path] as const),
			),
		)
		const { show, ...composables } = CLASS_NAMES.bootstrap.composables
		const { h1, ...components } = CLASS_NAMES.bootstrap.components
		const { primary, ...btn } = components.btn
		const registries = [
			CLASS_NAMES.bootstrap,
			{ ...CLASS_NAMES.bootstrap, components: { ...components, misplaced: h1 } },
			{ ...CLASS_NAMES.bootstrap, components: { ...components, h1: { base: h1 } } },
			{
				...CLASS_NAMES.bootstrap,
				composables,
				components: { ...CLASS_NAMES.bootstrap.components, show },
			},
			{
				...CLASS_NAMES.bootstrap,
				components: { ...CLASS_NAMES.bootstrap.components, btn, 'btn-primary': primary },
			},
			{ ...CLASS_NAMES.bootstrap, components: { ...components, '': h1 } },
		]
		const results = registries.map((registry) => {
			const leaves = collectLeaves(registry)
			expect(leaves.map(([, name]) => name).sort()).toEqual(declared.map(({ name }) => name))
			return leaves.filter(
				([path, name]) =>
					path[0] !== categories.get(name) ||
					name !== joinKeys(path.slice(1)) ||
					JSON.stringify(path.slice(1)) !== JSON.stringify(paths.get(name)) ||
					path.some((key) => key.length === 0 || key.includes('-')),
			)
		})
		expect(requireValue(results[0])).toEqual([])
		for (const result of results.slice(1)) expect(result).not.toEqual([])
		const leaves = collectLeaves(CLASS_NAMES.bootstrap)
		expect(new Set(leaves.map(([, name]) => name)).size).toBe(leaves.length)
		const conflict = [
			...declared.filter(({ category }) => category === 'utilities').map(({ name }) => name),
			'lh',
		]
		expect(() => collectPaths(conflict)).toThrow('Registry leaf/group conflict: lh')
	})

	it('pins every Bootstrap class leaf to the built sheet and the bundled sheet both ways', () => {
		const names = collectLeaves(CLASS_NAMES.bootstrap)
			.map(([, name]) => name)
			.sort()
		for (const text of [sheet, bundled]) {
			const parsed = new CSSStyleSheet()
			parsed.replaceSync(text)
			expect(collectSheetClasses(parsed)).toEqual(names)
			parsed.insertRule('.appended-control { color: red }', parsed.cssRules.length)
			expect(collectSheetClasses(parsed)).not.toEqual(names)
			expect(collectSheetClasses(parsed)).toContain('appended-control')
		}
	})

	it('reads every inventory class name from the built and the bundled sheets', () => {
		const record: unknown = JSON.parse(inventory)
		const writes: unknown = JSON.parse(engine)
		if (!isInventoryRecord(record) || !isEngineRecord(writes))
			throw new Error('Malformed class evidence')
		const names = collectInventoryClasses(record, writes).map(({ name }) => name)
		for (const text of [sheet, bundled]) {
			const parsed = new CSSStyleSheet()
			parsed.replaceSync(text)
			expect(collectSheetClasses(parsed)).toEqual(names)
			parsed.insertRule('.appended-control { color: red }', parsed.cssRules.length)
			expect(collectSheetClasses(parsed)).not.toEqual(names)
			expect(collectSheetClasses(parsed)).toContain('appended-control')
		}
	})
	it('opens with the shared order and confines layer blocks to Bootstrap', () => {
		const adopted = adoptSheet(sheet)
		try {
			expect(
				scanSheetRules(adopted.sheet).filter(({ rule }) => rule instanceof CSSLayerStatementRule),
			).toHaveLength(1)
			expect(requireValue(adopted.sheet.cssRules[0]).cssText).toBe(LAYER_STATEMENT)
			expect(readLayerNames(adopted.sheet).slice(0, LAYER_ORDER.length)).toEqual(LAYER_ORDER)
			expect(
				scanSheetRules(adopted.sheet)
					.filter(({ rule }) => rule instanceof CSSLayerBlockRule)
					.every(({ rule }) => rule instanceof CSSLayerBlockRule && rule.name === 'bootstrap'),
			).toBe(true)
		} finally {
			adopted.release()
		}
		expect(/veneer/iu.test(sheet)).toBe(false)
		expect(/tailwind/iu.test(sheet)).toBe(false)
	})

	it('enforces placement on the built sheet and real mixins and refuses layered importance', () => {
		const built = adoptSheet(sheet)
		try {
			expect(
				readPlacement(built.sheet)
					.filter((entry) => !entry.important)
					.every((entry) => entry.layer === 'bootstrap'),
			).toBe(true)
			const animation = requireValue(
				scanSheetRules(built.sheet).find(({ rule }) => rule instanceof CSSKeyframesRule),
			).rule
			const control = adoptSheet(sheet + '\n' + animation.cssText)
			try {
				const animations = [built.sheet, control.sheet].map(readKeyframes)
				expect(requireValue(animations[0]).length).toBeGreaterThan(0)
				expect(
					animations.map((entries) => entries.every(({ layer }) => layer === 'bootstrap')),
				).toEqual([true, false])
			} finally {
				control.release()
			}
		} finally {
			built.release()
		}
		const sample = adoptSheet(layered)
		try {
			expect(
				flattenRules(sample.sheet).find(({ selector }) => selector === '.empty')?.declarations,
			).toEqual([{ property: 'content', value: '""', important: true }])
		} finally {
			sample.release()
		}
		const results = [layered, '@layer bootstrap { .x { display: none !important } }'].map(
			(text) => {
				const adopted = adoptSheet(text)
				try {
					return readPlacement(adopted.sheet)
				} finally {
					adopted.release()
				}
			},
		)
		expect(requireValue(results[0])).toEqual([
			{
				selector: '.before',
				property: 'display',
				important: false,
				layered: true,
				layer: 'bootstrap',
			},
			{
				selector: '.responsive',
				property: 'display',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.responsive',
				property: 'visibility',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.mixed',
				property: 'color',
				important: false,
				layered: true,
				layer: 'bootstrap',
			},
			{
				selector: '.mixed',
				property: 'opacity',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.hazards',
				property: 'position',
				important: true,
				layered: false,
				layer: undefined,
			},
			...[
				'font-family',
				'aspect-ratio',
				'color',
				'--empty',
				'content',
				'--quoted',
				'background-image',
				'margin-left',
			].map((property) => ({
				selector: '.hazards',
				property,
				important: true,
				layered: false,
				layer: undefined,
			})),
			{
				selector: '.empty',
				property: 'content',
				important: true,
				layered: false,
				layer: undefined,
			},
			{
				selector: '.after',
				property: 'width',
				important: false,
				layered: true,
				layer: 'bootstrap',
			},
		])
		expect(requireValue(results[1])).toEqual([
			{ selector: '.x', property: 'display', important: true, layered: true, layer: 'bootstrap' },
		])
		expect(
			results.map((entries) =>
				entries.every((entry) => (entry.important ? !entry.layered : entry.layer === 'bootstrap')),
			),
		).toEqual([true, false])
	})

	it('lifts important declarations in priority order without losing media conditions', () => {
		const adopted = adoptSheet(layered)
		try {
			expect(flattenRules(adopted.sheet)).toEqual([
				{
					selector: '.before',
					context: '',
					declarations: [{ property: 'display', value: 'block', important: false }],
				},
				{
					selector: '.responsive',
					context: '@media (min-width: 40rem)',
					declarations: [
						{ property: 'display', value: 'none', important: true },
						{ property: 'visibility', value: 'hidden', important: true },
					],
				},
				{
					selector: '.mixed',
					context: '',
					declarations: [
						{ property: 'color', value: 'red', important: false },
						{ property: 'opacity', value: '0.5', important: true },
					],
				},
				{
					selector: '.hazards',
					context: '',
					declarations: [
						{ property: 'position', value: 'sticky', important: true },
						{ property: 'font-family', value: 'Georgia, serif', important: true },
						{ property: 'aspect-ratio', value: '16 / 9', important: true },
						{ property: 'color', value: 'RGBA(var(--x-rgb), 0.5)', important: true },
						{ property: '--empty', value: '', important: true },
						{ property: 'content', value: '"—\u00a0"', important: true },
						{ property: '--quoted', value: '"a"', important: true },
						{
							property: 'background-image',
							value: 'url("data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\"/>")',
							important: true,
						},
						{ property: 'margin-left', value: 'calc(-1 * var(--border-width))', important: true },
					],
				},
				{
					selector: '.empty',
					context: '',
					declarations: [{ property: 'content', value: '""', important: true }],
				},
				{
					selector: '.after',
					context: '',
					declarations: [{ property: 'width', value: '1px', important: false }],
				},
			])
		} finally {
			adopted.release()
		}
	})

	it('refuses literal importance and layer blocks outside the centralized Sass files', () => {
		const sources = import.meta.glob<string>('../../../src/bootstrap/**/*.scss', {
			query: '?raw',
			import: 'default',
			eager: true,
		})
		expect(Object.keys(sources)).toEqual(
			expect.arrayContaining([
				'../../../src/bootstrap/_tokens.scss',
				'../../../src/bootstrap/_mixins.scss',
				'../../../src/bootstrap/_reset.scss',
				'../../../src/bootstrap/index.scss',
				'../../../src/bootstrap/_utilities.scss',
				'../../../src/bootstrap/elements/_index.scss',
				'../../../src/bootstrap/components/_buttons.scss',
				'../../../src/bootstrap/components/_navbar.scss',
			]),
		)
		expect(scanBootstrapSources(sources)).toEqual([])
		expect(
			scanBootstrapSources({ ...sources, 'control.scss': '.x { display: none !important; }' }),
		).toEqual(['control.scss'])
		expect(scanBootstrapSources({ ...sources, 'control.scss': '@layer bootstrap { }' })).toEqual([
			'control.scss',
		])
		const tokens = '../../../src/bootstrap/_tokens.scss'
		expect(
			scanBootstrapSources({
				...sources,
				[tokens]: requireValue(sources[tokens]) + BOOTSTRAP_LAYER_CONTROL,
			}),
		).toEqual([tokens])
	})

	it('pins every Bootstrap registry leaf to the inventory both ways', () => {
		const parsed: unknown = JSON.parse(inventory)
		const record = requireValue(isInventoryRecord(parsed) ? parsed : undefined)
		const declared = collectInventoryNames(record).map(({ name }) => name)
		const renamed = {
			...TOKEN_NAMES.bootstrap,
			blue: '--bs-renamed-control',
		}
		const populations = [TOKEN_NAMES.bootstrap, renamed].map((registry) =>
			collectLeaves(registry)
				.map(([, value]) => value)
				.sort(),
		)
		const original = requireValue(populations[0])
		const control = requireValue(populations[1])
		expect(original).toHaveLength(449)
		expect(original).toEqual(
			expect.arrayContaining(['--bs-primary', '--bs-body-bg', '--bs-border-radius-2xl']),
		)
		expect(original).toEqual(declared)
		expect(control).not.toEqual(declared)
		const appended = collectInventoryNames({
			...record,
			nodes: [
				...record.nodes,
				{
					kind: 'rule',
					line: record.lines + 1,
					selector: '.appended-control',
					declarations: [{ property: '--bs-appended-control', value: '1', important: false }],
				},
			],
		}).map(({ name }) => name)
		expect(appended).toContain('--bs-appended-control')
		expect(original).not.toEqual(appended)
		const miskeyed = {
			...TOKEN_NAMES.bootstrap,
			primary: {
				...TOKEN_NAMES.bootstrap.primary,
				bg: { misplaced: TOKEN_NAMES.bootstrap.primary.bg.subtle },
			},
		}
		expect(
			collectLeaves(miskeyed)
				.map(([, name]) => name)
				.sort(),
		).toEqual(declared)
		const mismatches = [TOKEN_NAMES.bootstrap, miskeyed].map((registry) =>
			collectLeaves(registry).filter(([path, value]) => value !== `--bs-${joinKeys(path)}`),
		)
		expect(requireValue(mismatches[0])).toEqual([])
		expect(requireValue(mismatches[1])).toEqual([
			[['primary', 'bg', 'misplaced'], '--bs-primary-bg-subtle'],
		])
		const { bg, ...primary } = TOKEN_NAMES.bootstrap.primary
		const hyphenated = { ...TOKEN_NAMES.bootstrap, primary: { ...primary, 'bg-subtle': bg.subtle } }
		const { blue, ...group } = TOKEN_NAMES.bootstrap
		const empty = { ...group, '': blue }
		expect(
			[TOKEN_NAMES.bootstrap, hyphenated, empty].map((registry) =>
				collectLeaves(registry).every(([path]) =>
					path.every((key) => key.length > 0 && !key.includes('-')),
				),
			),
		).toEqual([true, false, false])
		expect(
			collectLeaves(hyphenated)
				.map(([, value]) => value)
				.sort(),
		).toEqual(declared)
	})

	it('pins every Bootstrap registry leaf to the built sheet both ways', () => {
		const adopted = adoptSheet(sheet)
		try {
			const declared = collectSheetNames(adopted.sheet).map(({ name }) => name)
			const names = collectLeaves(TOKEN_NAMES.bootstrap)
				.map(([, name]) => name)
				.sort()
			expect(
				declared,
				`Missing declarations: ${names.filter((name) => !declared.includes(name)).join(', ')}; unexpected declarations: ${declared.filter((name) => !names.includes(name)).join(', ')}`,
			).toEqual(names)
			expect(declared).toHaveLength(449)
		} finally {
			adopted.release()
		}
	})

	it('pins the root subset separately', () => {
		const parsed: unknown = JSON.parse(inventory)
		const record = requireValue(isInventoryRecord(parsed) ? parsed : undefined)
		const roots = collectInventoryRootNames(record)
		const adopted = adoptSheet(sheet)
		try {
			expect(roots).toHaveLength(127)
			expect(collectSheetRootNames(adopted.sheet)).toEqual(roots)
			expect(
				collectLeaves(TOKEN_NAMES.bootstrap)
					.map(([, name]) => name)
					.filter((name) => roots.includes(name))
					.sort(),
			).toEqual(roots)
			const declaration = requireValue(
				collectInventoryRules(record)
					.flatMap(({ rule }) => rule.declarations)
					.find(({ property }) => property === '--bs-blue'),
			)
			const moved = {
				...record,
				nodes: [
					...record.nodes.map((node) =>
						node.kind === 'rule'
							? {
									...node,
									declarations: node.declarations.filter(
										({ property }) => property !== declaration.property,
									),
								}
							: node,
					),
					{
						kind: 'rule' as const,
						line: record.lines + 1,
						selector: '.moved-control',
						declarations: [declaration],
					},
				],
			}
			expect(collectInventoryNames(moved).map(({ name }) => name)).toEqual(
				collectInventoryNames(record).map(({ name }) => name),
			)
			expect(collectInventoryRootNames(moved)).toHaveLength(126)
			expect(collectInventoryRootNames(moved)).not.toContain('--bs-blue')
			expect(collectInventoryRootNames(moved)).not.toEqual(collectSheetRootNames(adopted.sheet))
		} finally {
			adopted.release()
		}
	})

	it('recreates Bootstrap 5.3.8 as whole-sheet priority sequences after one Sass pass on the bundled side (link 3)', async () => {
		const parsed: unknown = JSON.parse(pass)
		const record = requireValue(isSassPassRecord(parsed) ? parsed : undefined)
		const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(bundled))
		expect(
			Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''),
		).toBe(record.digest)
		const sequences = [sheet, bundled].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return readSequences(adopted.sheet)
			} finally {
				adopted.release()
			}
		})
		const built = requireValue(sequences[0])
		const original = requireValue(sequences[1])
		for (const priority of ['normal', 'important'] as const) {
			const index = Array.from(
				{ length: Math.max(built[priority].length, original[priority].length) },
				(_, position) => position,
			).find(
				(position) =>
					JSON.stringify(built[priority][position]) !==
					JSON.stringify(original[priority][position]),
			)
			expect(
				built[priority],
				`${priority} first difference at ${index}: built ${JSON.stringify(index === undefined ? undefined : built[priority][index])}; bundled ${JSON.stringify(index === undefined ? undefined : original[priority][index])}`,
			).toEqual(original[priority])
		}
		expect(
			original.normal.find(
				({ selector, property }) => selector === '.form-control-sm' && property === 'min-height',
			)?.value,
		).toBe('calc(1.5em + 0.5rem + var(--bs-border-width) * 2)')
		const moved = requireValue(/\.lead\s*\{[^}]*\}/u.exec(sheet)?.[0])
		const anchor = requireValue(/\.display-1\s*\{[^}]*\}/u.exec(sheet)?.[0])
		for (const [text, priorities] of [
			[sheet.replace('--bs-blue: #0d6efd', '--bs-blue: #123456'), ['normal']],
			[sheet.replace('display: none !important', 'display: none'), ['normal', 'important']],
			[sheet.replace(moved, '').replace(anchor, anchor + '\n' + moved), ['normal']],
			[sheet.replace('min-width: 576px', 'min-width: 577px'), ['normal']],
			[sheet.replace('@media (min-width: 576px)', '@container (min-width: 576px)'), ['normal']],
			[
				sheet.replaceAll('@media (min-width: 576px)', '@container (min-width: 576px)'),
				['normal', 'important'],
			],
		] as const) {
			expect(text).not.toBe(sheet)
			const control = adoptSheet(text)
			try {
				const changed = readSequences(control.sheet)
				for (const priority of priorities) expect(changed[priority]).not.toEqual(original[priority])
			} finally {
				control.release()
			}
		}
	})

	it('preserves bundled keyframe names, contexts, and frames and detects a deleted step', () => {
		const built = adoptSheet(sheet)
		const original = adoptSheet(bundled)
		try {
			const animations = readKeyframes(built.sheet)
			expect(animations.length).toBeGreaterThan(0)
			expect(animations.every(({ layer }) => layer === 'bootstrap')).toBe(true)
			expect(readKeyframes(original.sheet).every(({ layer }) => layer === undefined)).toBe(true)
			const expected = readKeyframes(original.sheet).map(({ name, context, frames }) => ({
				name,
				context,
				frames,
			}))
			expect(animations.map(({ name, context, frames }) => ({ name, context, frames }))).toEqual(
				expected,
			)
			const step = requireValue(/to\s*\{\s*transform: rotate\(360deg\);\s*\}/u.exec(sheet)?.[0])
			const control = adoptSheet(sheet.replace(step, ''))
			try {
				expect(
					readKeyframes(control.sheet).map(({ name, context, frames }) => ({
						name,
						context,
						frames,
					})),
				).not.toEqual(expected)
			} finally {
				control.release()
			}
		} finally {
			built.release()
			original.release()
		}
	})

	it('matches important layer exceptions to the departure record in both directions', () => {
		const planted = guide.replace(
			/(\|\s*Selector\s*\|[^\n]*\n[^\n]*\n)/u,
			'$1| .control | color | all | planted proof |\n',
		)
		expect(readDepartures(guide, 'Departures')).toEqual([])
		expect(readDepartures(planted, 'Departures')).toHaveLength(1)
		const baseline = adoptSheet(sheet)
		let moved = ''
		let exemption = ''
		try {
			const target = requireValue(
				scanSheetRules(baseline.sheet).find(
					({ rule, layer, context }) =>
						rule instanceof CSSStyleRule &&
						layer === undefined &&
						context === '' &&
						Array.from(rule.style).some(
							(property) => rule.style.getPropertyPriority(property) === 'important',
						),
				),
			).rule
			if (!(target instanceof CSSStyleRule)) throw new Error('Expected a style rule')
			const property = requireValue(
				Array.from(target.style).find(
					(name) => target.style.getPropertyPriority(name) === 'important',
				),
			)
			const value = target.style.getPropertyValue(property)
			exemption = guide.replace(
				/(\|\s*Selector\s*\|[^\n]*\n[^\n]*\n)/u,
				'$1| ' + target.selectorText + ' | ' + property + ' | all | scratch placement proof |\n',
			)
			target.style.removeProperty(property)
			moved =
				Array.from(baseline.sheet.cssRules, (rule) => rule.cssText).join('\n') +
				'\n@layer bootstrap { ' +
				target.selectorText +
				' { ' +
				property +
				': ' +
				value +
				' !important } }'
		} finally {
			baseline.release()
		}
		const results = [
			{ text: sheet, markdown: guide },
			{ text: sheet, markdown: planted },
			{ text: moved, markdown: guide },
			{ text: moved, markdown: exemption },
		].map(({ text: css, markdown }) => {
			const adopted = adoptSheet(css)
			try {
				const recorded = readDepartures(markdown, 'Departures')
				const exceptions = readLayerExceptions(adopted.sheet)
				return {
					covered: exceptions.every(
						(entry) =>
							entry.layer === 'bootstrap' &&
							recorded.some(
								(row) =>
									row.selector === entry.selector &&
									row.property === entry.property &&
									row.condition === entry.condition,
							),
					),
					present: recorded.every((row) =>
						exceptions.some(
							(entry) =>
								entry.layer === 'bootstrap' &&
								row.selector === entry.selector &&
								row.property === entry.property &&
								row.condition === entry.condition,
						),
					),
					exceptions,
				}
			} finally {
				adopted.release()
			}
		})
		expect(results.map(({ covered, present }) => ({ covered, present }))).toEqual([
			{ covered: true, present: true },
			{ covered: true, present: false },
			{ covered: false, present: true },
			{ covered: true, present: true },
		])
		expect(requireValue(results[2]).exceptions).toHaveLength(1)
	})
})
