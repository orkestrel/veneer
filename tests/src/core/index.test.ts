import type { ClassMap, ClassName, RegistryLeaf, TokenMap, TokenName } from '@src/core'
import { isRecord } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'
import { CLASS_NAMES, HIGHLIGHT_NAMES, TOKEN_NAMES } from '@src/core'
import * as entry from '@src/core'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { collectInventoryClasses, collectInventoryNames, collectLeaves } from '../../setup.js'
import { readBootstrapEngine, readBootstrapInventory } from '../../setupServer.js'

describe('src core entry', () => {
	it('pins the components leaf count independently', () => {
		expect(collectLeaves(CLASS_NAMES.bootstrap.components)).toHaveLength(608)
	})
	it('pins the utilities leaf count independently', () => {
		expect(collectLeaves(CLASS_NAMES.bootstrap.utilities)).toHaveLength(1265)
	})
	it('pins the modifiers leaf count independently', () => {
		expect(collectLeaves(CLASS_NAMES.bootstrap.modifiers)).toHaveLength(144)
	})
	it('pins the composables leaf count independently', () => {
		expect(collectLeaves(CLASS_NAMES.bootstrap.composables)).toHaveLength(8)
	})
	it('pins the total class leaf count independently', () => {
		expect(collectLeaves(CLASS_NAMES.bootstrap)).toHaveLength(2025)
	})
	it('pins the complete composables group independently', () => {
		expect(CLASS_NAMES.bootstrap.composables).toStrictEqual({
			active: 'active',
			collapsed: 'collapsed',
			collapsing: 'collapsing',
			fade: 'fade',
			hiding: 'hiding',
			pointer: { event: 'pointer-event' },
			show: 'show',
			showing: 'showing',
		})
	})
	it('excludes number leaves from the registry union', () => {
		expectTypeOf<
			RegistryLeaf<{ readonly good: 'btn'; readonly bad: number }>
		>().toEqualTypeOf<'btn'>()
	})
	it('excludes boolean leaves from the registry union', () => {
		expectTypeOf<
			RegistryLeaf<{ readonly good: 'btn'; readonly bad: boolean }>
		>().toEqualTypeOf<'btn'>()
	})
	it('exports the registries and coded error contract', () => {
		expect(Object.keys(entry).sort()).toStrictEqual([
			'ATTRIBUTE_NAMES',
			'CLASS_NAMES',
			'HIGHLIGHT_NAMES',
			'LISTBOX_NAMES',
			'OVERLAY_ATTRIBUTES',
			'TAGS_ATTRIBUTES',
			'TIP_ATTRIBUTES',
			'TOASTER_ATTRIBUTES',
			'TOKEN_NAMES',
			'TREE_ATTRIBUTES',
			'VeneerError',
			'isVeneerError',
		])
		expectTypeOf<ClassMap>().toEqualTypeOf<typeof CLASS_NAMES>()
		expectTypeOf<ClassName>().toEqualTypeOf<RegistryLeaf<ClassMap>>()
		expectTypeOf<TokenMap>().toEqualTypeOf<typeof TOKEN_NAMES>()
		expectTypeOf<TokenName>().toEqualTypeOf<RegistryLeaf<TokenMap>>()
		expect(TOKEN_NAMES.bootstrap.primary.base).toBe('--bs-primary')
		expect(TOKEN_NAMES.bootstrap.primary.bg.subtle).toBe('--bs-primary-bg-subtle')
		expect(TOKEN_NAMES.bootstrap.breakpoint.md).toBe('--bs-breakpoint-md')
		expect(TOKEN_NAMES.bootstrap.btn.padding.x).toBe('--bs-btn-padding-x')
		expect(TOKEN_NAMES.bootstrap.carousel.caption.color).toBe('--bs-carousel-caption-color')
		expect(Object.keys(TOKEN_NAMES)).toStrictEqual(['bootstrap', 'veneer'])
		expect(TOKEN_NAMES.veneer.drag.color).toBe('--vn-drag-color')
		expect(TOKEN_NAMES.veneer.splitter).toStrictEqual({
			size: '--vn-splitter-size',
			handle: '--vn-splitter-handle',
		})
		expectTypeOf(TOKEN_NAMES.veneer.splitter.size).toEqualTypeOf<'--vn-splitter-size'>()
		expectTypeOf(TOKEN_NAMES.veneer.splitter.handle).toEqualTypeOf<'--vn-splitter-handle'>()
		expect(TOKEN_NAMES.veneer.btn.primary.hover.bg).toBe('--vn-btn-primary-hover-bg')
		expect(TOKEN_NAMES.veneer.btn.dark.focus.rgb).toBe('--vn-btn-dark-focus-rgb')
		expect(TOKEN_NAMES.veneer.btn.outline.warning.ink).toBe('--vn-btn-outline-warning-ink')
		expect(TOKEN_NAMES.veneer.table.dark.striped.bg).toBe('--vn-table-dark-striped-bg')
		expect(TOKEN_NAMES.veneer.table.info.ink).toBe('--vn-table-info-ink')
		expect(TOKEN_NAMES.veneer.form).toStrictEqual({
			focus: { border: '--vn-form-focus-border' },
			range: { active: { bg: '--vn-form-range-active-bg' } },
			valid: { icon: '--vn-form-valid-icon' },
			invalid: { icon: '--vn-form-invalid-icon' },
		})
		expect(TOKEN_NAMES.veneer.listbox).toStrictEqual({ height: '--vn-listbox-height' })
		expectTypeOf(TOKEN_NAMES.veneer.listbox.height).toEqualTypeOf<'--vn-listbox-height'>()
		expect(TOKEN_NAMES.veneer.tree).toStrictEqual({ indent: '--vn-tree-indent' })
		expect(collectLeaves(TOKEN_NAMES.veneer)).toHaveLength(107)
		expect(HIGHLIGHT_NAMES).toStrictEqual({ match: 'vn-match' })
		expectTypeOf(HIGHLIGHT_NAMES.match).toEqualTypeOf<'vn-match'>()
		expectTypeOf(
			TOKEN_NAMES.veneer.btn.primary.hover.bg,
		).toEqualTypeOf<'--vn-btn-primary-hover-bg'>()
		expect(Object.keys(CLASS_NAMES)).toStrictEqual(['bootstrap', 'veneer'])
		expect(Object.keys(CLASS_NAMES.veneer)).toStrictEqual([
			'components',
			'composables',
			'modifiers',
			'utilities',
		])
		expect(CLASS_NAMES.veneer.modifiers.drag.success).toBe('drag-success')
		expect(CLASS_NAMES.veneer.modifiers.contrast).toStrictEqual({
			check: 'contrast-check',
			focus: 'contrast-focus',
		})
		expect(CLASS_NAMES.veneer.utilities).toStrictEqual({
			svh: { '25': 'svh-25', '50': 'svh-50', '75': 'svh-75', '100': 'svh-100' },
		})
		expect(CLASS_NAMES.veneer.components.btn.outline.primary).toBe('btn-outline-primary')
		expect(CLASS_NAMES.veneer.components.btn.close.base).toBe(
			CLASS_NAMES.bootstrap.components.btn.close.base,
		)
		expect(CLASS_NAMES.veneer.components.dropdown.menu).toStrictEqual({
			base: CLASS_NAMES.bootstrap.components.dropdown.menu.base,
			dark: CLASS_NAMES.bootstrap.components.dropdown.menu.dark,
		})
		expect(CLASS_NAMES.veneer.components.was.validated).toBe('was-validated')
		const paths = new Map(
			collectLeaves(CLASS_NAMES.bootstrap.components).map(([path, name]) => [path.join('.'), name]),
		)
		const leaves = collectLeaves(CLASS_NAMES.veneer.components)
		expect(leaves).toHaveLength(58)
		expect(leaves.filter(([path, name]) => paths.get(path.join('.')) !== name)).toEqual([
			[['chip', 'base'], 'chip'],
			[['chip', 'remove'], 'chip-remove'],
			[['tags', 'base'], 'tags'],
			[['tags', 'input'], 'tags-input'],
		])
		expect(paths.get('btn.close')).toBeUndefined()
		expect(Object.keys(CLASS_NAMES.bootstrap).sort()).toStrictEqual([
			'components',
			'composables',
			'modifiers',
			'utilities',
		])
		expect(CLASS_NAMES.bootstrap.components.btn.base).toBe('btn')
		expect(CLASS_NAMES.bootstrap.components.btn.primary).toBe('btn-primary')
		expect(CLASS_NAMES.bootstrap.components.h1).toBe('h1')
		expect(CLASS_NAMES.bootstrap.utilities.d.md.none).toBe('d-md-none')
		expect(CLASS_NAMES.bootstrap.utilities.lh.base.base).toBe('lh-base')
		expect(CLASS_NAMES.bootstrap.modifiers.bg.opacity['50']).toBe('bg-opacity-50')
		expect(CLASS_NAMES.bootstrap.composables.show).toBe('show')
		expect(CLASS_NAMES.bootstrap.composables.active).toBe('active')
		expect(CLASS_NAMES.bootstrap.components.collapse.base).toBe('collapse')
		expect(CLASS_NAMES.bootstrap.composables.collapsing).toBe('collapsing')
		expect(CLASS_NAMES.bootstrap.composables.collapsed).toBe('collapsed')
		expect(CLASS_NAMES.bootstrap.components.modal.static).toBe('modal-static')
		expect(CLASS_NAMES.bootstrap.components.modal.backdrop).toBe('modal-backdrop')
		expect(CLASS_NAMES.bootstrap.components.bs.tooltip.auto).toBe('bs-tooltip-auto')
		expect(CLASS_NAMES.bootstrap.components.bs.popover.auto).toBe('bs-popover-auto')
		expect(CLASS_NAMES.bootstrap.components.accordion.base).toBe('accordion')
	})

	it('freezes every group and matches the declared inventory population', () => {
		const record = readBootstrapInventory()
		expect(collectLeaves(TOKEN_NAMES.bootstrap)).toHaveLength(collectInventoryNames(record).length)
		expect(collectLeaves(CLASS_NAMES.bootstrap)).toHaveLength(
			collectInventoryClasses(record, readBootstrapEngine()).length,
		)
		const pending: unknown[] = [TOKEN_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES]
		while (pending.length > 0) {
			const group = requireValue(pending.pop())
			expect(Object.isFrozen(group)).toBe(true)
			if (isRecord(group)) pending.push(...Object.values(group).filter(isRecord))
		}
	})
})
