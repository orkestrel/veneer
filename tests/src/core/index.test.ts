import type {
	AttributeMap,
	AttributeName,
	ClassMap,
	ClassName,
	RegistryLeaf,
	TokenMap,
	TokenName,
} from '@src/core'
import { isRecord } from '@orkestrel/contract'
import { requireValue } from '@orkestrel/test'
import { ATTRIBUTE_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES, TOKEN_NAMES } from '@src/core'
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
			'TOKEN_NAMES',
			'VENEER_ERROR_BRAND',
			'VENEER_ERROR_CODES',
			'VeneerError',
			'isVeneerError',
		])
		expectTypeOf<keyof ClassMap['veneer']>().toEqualTypeOf<keyof (typeof CLASS_NAMES)['veneer']>()
		expectTypeOf<Extract<ClassName, 'calendar-day'>>().toEqualTypeOf<'calendar-day'>()
		expectTypeOf<Extract<ClassName, 'calendar-dawn'>>().toBeNever()
		expectTypeOf<keyof TokenMap['veneer']>().toEqualTypeOf<keyof (typeof TOKEN_NAMES)['veneer']>()
		expectTypeOf<Extract<TokenName, '--bs-primary'>>().toEqualTypeOf<'--bs-primary'>()
		expectTypeOf<Extract<TokenName, '--bs-primarily'>>().toBeNever()
		expect(TOKEN_NAMES.bootstrap.primary.base).toBe('--bs-primary')
		expect(TOKEN_NAMES.bootstrap.primary.bg.subtle).toBe('--bs-primary-bg-subtle')
		expect(TOKEN_NAMES.bootstrap.breakpoint.md).toBe('--bs-breakpoint-md')
		expect(TOKEN_NAMES.bootstrap.btn.padding.x).toBe('--bs-btn-padding-x')
		expect(TOKEN_NAMES.bootstrap.carousel.caption.color).toBe('--bs-carousel-caption-color')
		expect(Object.keys(TOKEN_NAMES)).toStrictEqual(['bootstrap', 'veneer'])
		expect(TOKEN_NAMES.veneer.drag.color).toBe('--vn-drag-color')
		expect(TOKEN_NAMES.veneer.drag.tint).toBe('--vn-drag-tint')
		expect(TOKEN_NAMES.veneer.splitter).toStrictEqual({
			size: '--vn-splitter-size',
			handle: '--vn-splitter-handle',
		})
		expectTypeOf(TOKEN_NAMES.veneer.splitter.size).toEqualTypeOf<'--vn-splitter-size'>()
		expectTypeOf(TOKEN_NAMES.veneer.splitter.handle).toEqualTypeOf<'--vn-splitter-handle'>()
		expect(TOKEN_NAMES.veneer.floater).toStrictEqual({
			gap: '--vn-floater-gap',
			top: '--vn-floater-top',
			bottom: '--vn-floater-bottom',
			start: '--vn-floater-start',
			end: '--vn-floater-end',
			inline: '--vn-floater-inline',
			block: '--vn-floater-block',
		})
		expectTypeOf(TOKEN_NAMES.veneer.floater.gap).toEqualTypeOf<'--vn-floater-gap'>()
		expectTypeOf(TOKEN_NAMES.veneer.floater.inline).toEqualTypeOf<'--vn-floater-inline'>()
		expect(TOKEN_NAMES.veneer.interval).toStrictEqual({
			start: '--vn-interval-start',
			end: '--vn-interval-end',
		})
		expectTypeOf(TOKEN_NAMES.veneer.interval.start).toEqualTypeOf<'--vn-interval-start'>()
		expectTypeOf(TOKEN_NAMES.veneer.interval.end).toEqualTypeOf<'--vn-interval-end'>()
		expect(TOKEN_NAMES.veneer.btn.primary.hover.bg).toBe('--vn-btn-primary-hover-bg')
		expect(TOKEN_NAMES.veneer.btn.dark.focus.rgb).toBe('--vn-btn-dark-focus-rgb')
		expect(TOKEN_NAMES.veneer.btn.outline.warning.ink).toBe('--vn-btn-outline-warning-ink')
		expect(TOKEN_NAMES.veneer.btn.outline.dark.focus.rgb).toBe('--vn-btn-outline-dark-focus-rgb')
		expect(TOKEN_NAMES.veneer.btn.focus.opacity).toBe('--vn-btn-focus-opacity')
		expect(TOKEN_NAMES.veneer.table.dark.striped.bg).toBe('--vn-table-dark-striped-bg')
		expect(TOKEN_NAMES.veneer.table.info.ink).toBe('--vn-table-info-ink')
		expect(TOKEN_NAMES.veneer.form).toStrictEqual({
			contrast: { focus: { border: '--vn-form-contrast-focus-border' } },
			focus: { border: '--vn-form-focus-border' },
			floating: { label: { opacity: '--vn-form-floating-label-opacity' } },
			range: { active: { bg: '--vn-form-range-active-bg' } },
			valid: { icon: '--vn-form-valid-icon', focus: { ring: '--vn-form-valid-focus-ring' } },
			invalid: { icon: '--vn-form-invalid-icon', focus: { ring: '--vn-form-invalid-focus-ring' } },
		})
		expectTypeOf(
			TOKEN_NAMES.veneer.form.contrast.focus.border,
		).toEqualTypeOf<'--vn-form-contrast-focus-border'>()
		expect(TOKEN_NAMES.veneer.svh).toStrictEqual({
			min: '--vn-svh-min',
			offset: '--vn-svh-offset',
		})
		expectTypeOf(TOKEN_NAMES.veneer.svh.min).toEqualTypeOf<'--vn-svh-min'>()
		expectTypeOf(TOKEN_NAMES.veneer.svh.offset).toEqualTypeOf<'--vn-svh-offset'>()
		expect(TOKEN_NAMES.veneer.progress).toStrictEqual({
			transition: '--vn-progress-transition',
		})
		expectTypeOf(TOKEN_NAMES.veneer.progress.transition).toEqualTypeOf<'--vn-progress-transition'>()
		expect(TOKEN_NAMES.veneer.navbar).toStrictEqual({
			opacity: '--vn-navbar-opacity',
			toggler: { focus: { ring: '--vn-navbar-toggler-focus-ring' } },
		})
		expectTypeOf(TOKEN_NAMES.veneer.navbar.opacity).toEqualTypeOf<'--vn-navbar-opacity'>()
		expect(TOKEN_NAMES.veneer.carousel).toStrictEqual({ opacity: '--vn-carousel-opacity' })
		expectTypeOf(TOKEN_NAMES.veneer.carousel.opacity).toEqualTypeOf<'--vn-carousel-opacity'>()
		expect(TOKEN_NAMES.veneer.listbox).toStrictEqual({ height: '--vn-listbox-height' })
		expectTypeOf(TOKEN_NAMES.veneer.listbox.height).toEqualTypeOf<'--vn-listbox-height'>()
		expect(TOKEN_NAMES.veneer.palette).toStrictEqual({ height: '--vn-palette-height' })
		expectTypeOf(TOKEN_NAMES.veneer.palette.height).toEqualTypeOf<'--vn-palette-height'>()
		expect(TOKEN_NAMES.veneer.tree).toStrictEqual({ indent: '--vn-tree-indent' })
		expect(TOKEN_NAMES.veneer.caret).toStrictEqual({ gap: '--vn-caret-gap' })
		expectTypeOf(TOKEN_NAMES.veneer.caret.gap).toEqualTypeOf<'--vn-caret-gap'>()
		expect(TOKEN_NAMES.veneer.toast).toStrictEqual({
			bg: '--vn-toast-bg',
			lines: '--vn-toast-lines',
			delay: '--vn-toast-delay',
		})
		expect(TOKEN_NAMES.veneer.toaster).toStrictEqual({ size: '--vn-toaster-size' })
		expect(TOKEN_NAMES.veneer.avatar).toStrictEqual({ size: '--vn-avatar-size' })
		expectTypeOf(TOKEN_NAMES.veneer.avatar.size).toEqualTypeOf<'--vn-avatar-size'>()
		expect(TOKEN_NAMES.veneer.row).toStrictEqual({ cols: { min: '--vn-row-cols-min' } })
		expectTypeOf(TOKEN_NAMES.veneer.row.cols.min).toEqualTypeOf<'--vn-row-cols-min'>()
		expect(TOKEN_NAMES.veneer.content).toStrictEqual({
			visibility: { size: '--vn-content-visibility-size' },
		})
		expectTypeOf(
			TOKEN_NAMES.veneer.content.visibility.size,
		).toEqualTypeOf<'--vn-content-visibility-size'>()
		expect(TOKEN_NAMES.veneer.inset).toStrictEqual({
			top: '--vn-inset-top',
			right: '--vn-inset-right',
			bottom: '--vn-inset-bottom',
			left: '--vn-inset-left',
			keyboard: '--vn-inset-keyboard',
		})
		expectTypeOf(TOKEN_NAMES.veneer.inset.keyboard).toEqualTypeOf<'--vn-inset-keyboard'>()
		expect(TOKEN_NAMES.veneer.heading[1]).toStrictEqual({ size: '--vn-heading-1-size' })
		expectTypeOf(TOKEN_NAMES.veneer.heading[6].size).toEqualTypeOf<'--vn-heading-6-size'>()
		expect(TOKEN_NAMES.veneer.link).toStrictEqual({
			external: { text: '--vn-link-external-text' },
		})
		expectTypeOf(TOKEN_NAMES.veneer.link.external.text).toEqualTypeOf<'--vn-link-external-text'>()
		expect(TOKEN_NAMES.veneer.blockquote).toStrictEqual({
			footer: { dash: '--vn-blockquote-footer-dash' },
		})
		expectTypeOf(
			TOKEN_NAMES.veneer.blockquote.footer.dash,
		).toEqualTypeOf<'--vn-blockquote-footer-dash'>()
		expect(
			collectLeaves(TOKEN_NAMES.veneer)
				.map(([, name]) => name)
				.sort(),
		).toStrictEqual([
			'--vn-avatar-size',
			'--vn-blockquote-footer-dash',
			'--vn-btn-danger-active-bg',
			'--vn-btn-danger-active-border',
			'--vn-btn-danger-focus-rgb',
			'--vn-btn-danger-hover-bg',
			'--vn-btn-danger-hover-border',
			'--vn-btn-dark-active-bg',
			'--vn-btn-dark-active-border',
			'--vn-btn-dark-focus-rgb',
			'--vn-btn-dark-hover-bg',
			'--vn-btn-dark-hover-border',
			'--vn-btn-focus-opacity',
			'--vn-btn-info-active-bg',
			'--vn-btn-info-active-border',
			'--vn-btn-info-focus-rgb',
			'--vn-btn-info-hover-bg',
			'--vn-btn-info-hover-border',
			'--vn-btn-light-active-bg',
			'--vn-btn-light-active-border',
			'--vn-btn-light-focus-rgb',
			'--vn-btn-light-hover-bg',
			'--vn-btn-light-hover-border',
			'--vn-btn-outline-danger-focus-rgb',
			'--vn-btn-outline-danger-ink',
			'--vn-btn-outline-dark-focus-rgb',
			'--vn-btn-outline-dark-ink',
			'--vn-btn-outline-info-focus-rgb',
			'--vn-btn-outline-info-ink',
			'--vn-btn-outline-light-focus-rgb',
			'--vn-btn-outline-light-ink',
			'--vn-btn-outline-primary-focus-rgb',
			'--vn-btn-outline-primary-ink',
			'--vn-btn-outline-secondary-focus-rgb',
			'--vn-btn-outline-secondary-ink',
			'--vn-btn-outline-success-focus-rgb',
			'--vn-btn-outline-success-ink',
			'--vn-btn-outline-warning-focus-rgb',
			'--vn-btn-outline-warning-ink',
			'--vn-btn-primary-active-bg',
			'--vn-btn-primary-active-border',
			'--vn-btn-primary-focus-rgb',
			'--vn-btn-primary-hover-bg',
			'--vn-btn-primary-hover-border',
			'--vn-btn-secondary-active-bg',
			'--vn-btn-secondary-active-border',
			'--vn-btn-secondary-focus-rgb',
			'--vn-btn-secondary-hover-bg',
			'--vn-btn-secondary-hover-border',
			'--vn-btn-success-active-bg',
			'--vn-btn-success-active-border',
			'--vn-btn-success-focus-rgb',
			'--vn-btn-success-hover-bg',
			'--vn-btn-success-hover-border',
			'--vn-btn-warning-active-bg',
			'--vn-btn-warning-active-border',
			'--vn-btn-warning-focus-rgb',
			'--vn-btn-warning-hover-bg',
			'--vn-btn-warning-hover-border',
			'--vn-caret-gap',
			'--vn-carousel-opacity',
			'--vn-content-visibility-size',
			'--vn-drag-color',
			'--vn-drag-empty',
			'--vn-drag-opacity',
			'--vn-drag-size',
			'--vn-drag-tint',
			'--vn-floater-block',
			'--vn-floater-bottom',
			'--vn-floater-end',
			'--vn-floater-gap',
			'--vn-floater-inline',
			'--vn-floater-start',
			'--vn-floater-top',
			'--vn-form-contrast-focus-border',
			'--vn-form-floating-label-opacity',
			'--vn-form-focus-border',
			'--vn-form-invalid-focus-ring',
			'--vn-form-invalid-icon',
			'--vn-form-range-active-bg',
			'--vn-form-valid-focus-ring',
			'--vn-form-valid-icon',
			'--vn-heading-1-size',
			'--vn-heading-2-size',
			'--vn-heading-3-size',
			'--vn-heading-4-size',
			'--vn-heading-5-size',
			'--vn-heading-6-size',
			'--vn-inset-bottom',
			'--vn-inset-keyboard',
			'--vn-inset-left',
			'--vn-inset-right',
			'--vn-inset-top',
			'--vn-interval-end',
			'--vn-interval-start',
			'--vn-link-external-text',
			'--vn-listbox-height',
			'--vn-navbar-opacity',
			'--vn-navbar-toggler-focus-ring',
			'--vn-page-bg',
			'--vn-palette-height',
			'--vn-progress-transition',
			'--vn-purple-bg-subtle',
			'--vn-purple-border-subtle',
			'--vn-purple-text-emphasis',
			'--vn-row-cols-min',
			'--vn-splitter-handle',
			'--vn-splitter-size',
			'--vn-status-color',
			'--vn-status-icon',
			'--vn-status-ink',
			'--vn-status-shape',
			'--vn-status-tooltip-bg',
			'--vn-status-tooltip-color',
			'--vn-sticky-size',
			'--vn-svh-min',
			'--vn-svh-offset',
			'--vn-syntax-attribute',
			'--vn-syntax-comment',
			'--vn-syntax-constant',
			'--vn-syntax-escape',
			'--vn-syntax-function',
			'--vn-syntax-gutter',
			'--vn-syntax-keyword',
			'--vn-syntax-property',
			'--vn-syntax-punctuation',
			'--vn-syntax-string',
			'--vn-syntax-tag',
			'--vn-syntax-type',
			'--vn-syntax-variable',
			'--vn-table-danger-active-bg',
			'--vn-table-danger-bg',
			'--vn-table-danger-border',
			'--vn-table-danger-hover-bg',
			'--vn-table-danger-ink',
			'--vn-table-danger-striped-bg',
			'--vn-table-dark-active-bg',
			'--vn-table-dark-bg',
			'--vn-table-dark-border',
			'--vn-table-dark-hover-bg',
			'--vn-table-dark-ink',
			'--vn-table-dark-striped-bg',
			'--vn-table-info-active-bg',
			'--vn-table-info-bg',
			'--vn-table-info-border',
			'--vn-table-info-hover-bg',
			'--vn-table-info-ink',
			'--vn-table-info-striped-bg',
			'--vn-table-light-active-bg',
			'--vn-table-light-bg',
			'--vn-table-light-border',
			'--vn-table-light-hover-bg',
			'--vn-table-light-ink',
			'--vn-table-light-striped-bg',
			'--vn-table-primary-active-bg',
			'--vn-table-primary-bg',
			'--vn-table-primary-border',
			'--vn-table-primary-hover-bg',
			'--vn-table-primary-ink',
			'--vn-table-primary-striped-bg',
			'--vn-table-secondary-active-bg',
			'--vn-table-secondary-bg',
			'--vn-table-secondary-border',
			'--vn-table-secondary-hover-bg',
			'--vn-table-secondary-ink',
			'--vn-table-secondary-striped-bg',
			'--vn-table-success-active-bg',
			'--vn-table-success-bg',
			'--vn-table-success-border',
			'--vn-table-success-hover-bg',
			'--vn-table-success-ink',
			'--vn-table-success-striped-bg',
			'--vn-table-warning-active-bg',
			'--vn-table-warning-bg',
			'--vn-table-warning-border',
			'--vn-table-warning-hover-bg',
			'--vn-table-warning-ink',
			'--vn-table-warning-striped-bg',
			'--vn-toast-bg',
			'--vn-toast-delay',
			'--vn-toast-lines',
			'--vn-toaster-size',
			'--vn-tree-indent',
		])
		expect(HIGHLIGHT_NAMES).toStrictEqual({ match: 'vn-match', selection: 'vn-selection' })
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
		expect(Object.keys(CLASS_NAMES.veneer.modifiers)).toStrictEqual([
			'carousel',
			'contrast',
			'drag',
			'level',
			'tile',
			'listbox',
			'sticky',
			'status',
		])
		expect(collectLeaves(CLASS_NAMES.veneer.modifiers)).toHaveLength(39)
		expect(CLASS_NAMES.veneer.modifiers.level).toBe('level')
		expect(CLASS_NAMES.veneer.modifiers.tile).toBe('tile')
		expectTypeOf(CLASS_NAMES.veneer.modifiers.tile).toEqualTypeOf<'tile'>()
		expect(CLASS_NAMES.veneer.modifiers.drag.success).toBe('drag-success')
		expect(CLASS_NAMES.veneer.modifiers.status.dot.purple).toBe('status-dot-purple')
		expect(CLASS_NAMES.veneer.modifiers.carousel).toStrictEqual({
			body: { emphasis: 'carousel-body-emphasis' },
		})
		expect(CLASS_NAMES.veneer.modifiers.contrast).toStrictEqual({
			check: 'contrast-check',
			code: 'contrast-code',
			disabled: 'contrast-disabled',
			field: 'contrast-field',
			none: 'contrast-none',
			outline: 'contrast-outline',
			progress: 'contrast-progress',
		})
		expect(CLASS_NAMES.veneer.utilities).toStrictEqual({
			bg: { page: 'bg-page', purple: { subtle: 'bg-purple-subtle' } },
			text: {
				purple: { emphasis: 'text-purple-emphasis' },
				balance: 'text-balance',
				pretty: 'text-pretty',
				pre: { wrap: 'text-pre-wrap' },
				trim: 'text-trim',
				fit: 'text-fit',
				indent: { hanging: 'text-indent-hanging' },
				upright: 'text-upright',
				emphasis: { dot: 'text-emphasis-dot' },
			},
			d: { touch: { none: 'd-touch-none' } },
			fs: Object.fromEntries(
				['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => [
					breakpoint,
					Object.fromEntries(
						['1', '2', '3', '4', '5', '6'].map((level) => [level, `fs-${breakpoint}-${level}`]),
					),
				]),
			),
			font: {
				tabular: 'font-tabular',
				slashed: { zero: 'font-slashed-zero' },
				small: { caps: 'font-small-caps' },
				ligatures: { none: 'font-ligatures-none' },
			},
			hit: { area: 'hit-area' },
			hyphens: { auto: 'hyphens-auto', none: 'hyphens-none' },
			columns: {
				'2': 'columns-2',
				'3': 'columns-3',
				...Object.fromEntries(
					['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => [
						breakpoint,
						{ '2': `columns-${breakpoint}-2`, '3': `columns-${breakpoint}-3` },
					]),
				),
			},
			column: { span: { all: 'column-span-all' } },
			box: { decoration: { clone: 'box-decoration-clone' } },
			list: { check: 'list-check', dash: 'list-dash', multilevel: 'list-multilevel' },
			writing: { mode: { vertical: { rl: 'writing-mode-vertical-rl' } } },
			border: {
				purple: { subtle: 'border-purple-subtle' },
				dashed: 'border-dashed',
				...Object.fromEntries(
					['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => [
						breakpoint,
						Object.fromEntries(
							['top', 'end', 'bottom', 'start'].map((side) => [
								side,
								`border-${breakpoint}-${side}`,
							]),
						),
					]),
				),
			},
			mw: { measure: 'mw-measure' },
			resize: { none: 'resize-none', y: 'resize-y' },
			overflow: Object.fromEntries(
				['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => [
					breakpoint,
					{
						...Object.fromEntries(
							['auto', 'hidden', 'scroll', 'visible'].map((value) => [
								value,
								`overflow-${breakpoint}-${value}`,
							]),
						),
						...Object.fromEntries(
							['x', 'y'].map((axis) => [
								axis,
								Object.fromEntries(
									['auto', 'hidden', 'scroll', 'visible'].map((value) => [
										value,
										`overflow-${axis}-${breakpoint}-${value}`,
									]),
								),
							]),
						),
					},
				]),
			),
			min: {
				w: {
					'0': 'min-w-0',
					'12': 'min-w-12',
					'18': 'min-w-18',
					'24': 'min-w-24',
					'30': 'min-w-30',
					'36': 'min-w-36',
					max: 'min-w-max',
					sm: { '0': 'min-w-sm-0' },
					md: { '0': 'min-w-md-0' },
					lg: { '0': 'min-w-lg-0' },
					xl: { '0': 'min-w-xl-0' },
					xxl: { '0': 'min-w-xxl-0' },
				},
				h: { '0': 'min-h-0' },
				lh: { '1': 'min-lh-1', '2': 'min-lh-2', '3': 'min-lh-3' },
			},
			max: {
				lh: { '2': 'max-lh-2', '3': 'max-lh-3', '6': 'max-lh-6' },
				svh: {
					'25': 'max-svh-25',
					'50': 'max-svh-50',
					'75': 'max-svh-75',
					'100': 'max-svh-100',
					offset: 'max-svh-offset',
					...Object.fromEntries(
						['sm', 'md', 'lg', 'xl', 'xxl'].map((breakpoint) => [
							breakpoint,
							Object.fromEntries(
								['25', '50', '75', '100'].map((key) => [key, `max-svh-${breakpoint}-${key}`]),
							),
						]),
					),
				},
			},
			touch: { target: 'touch-target' },
			field: { sizing: { content: 'field-sizing-content' } },
			content: { visibility: { auto: 'content-visibility-auto' } },
			reading: { flow: { visual: 'reading-flow-visual' } },
			break: {
				inside: { avoid: 'break-inside-avoid' },
				before: { page: 'break-before-page' },
				after: { page: 'break-after-page' },
			},
			flex: { wrap: { balance: 'flex-wrap-balance' } },
			scrollbar: {
				width: { thin: 'scrollbar-width-thin' },
				gutter: { stable: 'scrollbar-gutter-stable' },
			},
			link: {
				underline: { dotted: 'link-underline-dotted', thick: 'link-underline-thick' },
				external: 'link-external',
				visited: 'link-visited',
			},
			object: {
				position: {
					top: 'object-position-top',
					end: 'object-position-end',
					bottom: 'object-position-bottom',
					start: 'object-position-start',
				},
			},
			image: { rendering: { pixelated: 'image-rendering-pixelated' } },
			scroll: {
				snap: { type: { x: 'scroll-snap-type-x' }, align: { start: 'scroll-snap-align-start' } },
			},
			appearance: { textfield: 'appearance-textfield' },
			svh: {
				'25': 'svh-25',
				'50': 'svh-50',
				'75': 'svh-75',
				'100': 'svh-100',
				sm: { '25': 'svh-sm-25', '50': 'svh-sm-50', '75': 'svh-sm-75', '100': 'svh-sm-100' },
				md: { '25': 'svh-md-25', '50': 'svh-md-50', '75': 'svh-md-75', '100': 'svh-md-100' },
				lg: { '25': 'svh-lg-25', '50': 'svh-lg-50', '75': 'svh-lg-75', '100': 'svh-lg-100' },
				xl: { '25': 'svh-xl-25', '50': 'svh-xl-50', '75': 'svh-xl-75', '100': 'svh-xl-100' },
				xxl: { '25': 'svh-xxl-25', '50': 'svh-xxl-50', '75': 'svh-xxl-75', '100': 'svh-xxl-100' },
			},
		})
		expect(CLASS_NAMES.veneer.components.btn.body).toBe('btn-body')
		expect(TOKEN_NAMES.veneer.purple).toStrictEqual({
			text: { emphasis: '--vn-purple-text-emphasis' },
			bg: { subtle: '--vn-purple-bg-subtle' },
			border: { subtle: '--vn-purple-border-subtle' },
		})
		expect(TOKEN_NAMES.veneer.page).toStrictEqual({ bg: '--vn-page-bg' })
		expectTypeOf(TOKEN_NAMES.veneer.page.bg).toEqualTypeOf<'--vn-page-bg'>()
		expect(CLASS_NAMES.veneer.components.btn.outline.primary).toBe('btn-outline-primary')
		expect(CLASS_NAMES.veneer.components.btn.close.base).toBe(
			CLASS_NAMES.bootstrap.components.btn.close.base,
		)
		expect(CLASS_NAMES.veneer.components.dropdown.menu).toStrictEqual({
			base: CLASS_NAMES.bootstrap.components.dropdown.menu.base,
			dark: CLASS_NAMES.bootstrap.components.dropdown.menu.dark,
		})
		expect(CLASS_NAMES.veneer.components.dropdown.toggle).toStrictEqual({
			base: CLASS_NAMES.bootstrap.components.dropdown.toggle.base,
			split: CLASS_NAMES.bootstrap.components.dropdown.toggle.split,
		})
		expect(CLASS_NAMES.veneer.components.dropstart).toBe(CLASS_NAMES.bootstrap.components.dropstart)
		expect(CLASS_NAMES.veneer.components.was.validated).toBe('was-validated')
		// The forced-colors partial restores a fill and a focus ring on these Bootstrap classes.
		expect([
			CLASS_NAMES.veneer.components.vr,
			CLASS_NAMES.veneer.components.accordion.button,
			CLASS_NAMES.veneer.components.focus.ring.base,
			CLASS_NAMES.veneer.components.navbar.toggler.base,
			CLASS_NAMES.veneer.components.spinner.grow.base,
		]).toStrictEqual([
			CLASS_NAMES.bootstrap.components.vr,
			CLASS_NAMES.bootstrap.components.accordion.button,
			CLASS_NAMES.bootstrap.components.focus.ring.base,
			CLASS_NAMES.bootstrap.components.navbar.toggler.base,
			CLASS_NAMES.bootstrap.components.spinner.grow.base,
		])
		const paths = new Map(
			collectLeaves(CLASS_NAMES.bootstrap.components).map(([path, name]) => [path.join('.'), name]),
		)
		const leaves = collectLeaves(CLASS_NAMES.veneer.components)
		expect(leaves).toHaveLength(248)
		expect(leaves.filter(([path, name]) => paths.get(path.join('.')) !== name)).toEqual([
			[['avatar', 'base'], 'avatar'],
			[['avatar', 'group'], 'avatar-group'],
			[['avatar', 'ring'], 'avatar-ring'],
			[['callout', 'base'], 'callout'],
			[['callout', 'primary'], 'callout-primary'],
			[['callout', 'secondary'], 'callout-secondary'],
			[['callout', 'success'], 'callout-success'],
			[['callout', 'info'], 'callout-info'],
			[['callout', 'warning'], 'callout-warning'],
			[['callout', 'danger'], 'callout-danger'],
			[['callout', 'light'], 'callout-light'],
			[['callout', 'dark'], 'callout-dark'],
			[['prose'], 'prose'],
			[['range', 'vertical'], 'range-vertical'],
			[['card', 'subgrid'], 'card-subgrid'],
			[['row', 'cols', 'fit'], 'row-cols-fit'],
			[['row', 'cols', 'pane', 'sm', '2'], 'row-cols-pane-sm-2'],
			[['row', 'cols', 'pane', 'md', '3'], 'row-cols-pane-md-3'],
			[['row', 'cols', 'pane', 'lg', '4'], 'row-cols-pane-lg-4'],
			[['pane'], 'pane'],
			[['bento', 'base'], 'bento'],
			[['bento', 'tall'], 'bento-tall'],
			[['bento', 'wide'], 'bento-wide'],
			[['calendar', 'base'], 'calendar'],
			[['calendar', 'day', 'base'], 'calendar-day'],
			[['calendar', 'day', 'between'], 'calendar-day-between'],
			[['calendar', 'day', 'marked'], 'calendar-day-marked'],
			[['calendar', 'day', 'outside'], 'calendar-day-outside'],
			[['gap', 'rule'], 'gap-rule'],
			[['sticky', 'raised'], 'sticky-raised'],
			[['keycap'], 'keycap'],
			[['syntax', 'base'], 'syntax'],
			[['syntax', 'field'], 'syntax-field'],
			[['syntax', 'line'], 'syntax-line'],
			[['syntax', 'numbered'], 'syntax-numbered'],
			[['syntax', 'marked'], 'syntax-marked'],
			[['syntax', 'inserted'], 'syntax-inserted'],
			[['syntax', 'deleted'], 'syntax-deleted'],
			[['syntax', 'match'], 'syntax-match'],
			[['syntax', 'danger'], 'syntax-danger'],
			[['syntax', 'warning'], 'syntax-warning'],
			[['syntax', 'info'], 'syntax-info'],
			[['syntax', 'comment'], 'syntax-comment'],
			[['syntax', 'keyword'], 'syntax-keyword'],
			[['syntax', 'string'], 'syntax-string'],
			[['syntax', 'escape'], 'syntax-escape'],
			[['syntax', 'constant'], 'syntax-constant'],
			[['syntax', 'function'], 'syntax-function'],
			[['syntax', 'type'], 'syntax-type'],
			[['syntax', 'tag'], 'syntax-tag'],
			[['syntax', 'attribute'], 'syntax-attribute'],
			[['syntax', 'property'], 'syntax-property'],
			[['syntax', 'variable'], 'syntax-variable'],
			[['syntax', 'punctuation'], 'syntax-punctuation'],
			[['steps'], 'steps'],
			[['timeline', 'base'], 'timeline'],
			[['timeline', 'alternate'], 'timeline-alternate'],
			[['timeline', 'horizontal'], 'timeline-horizontal'],
			[['tree', 'lines'], 'tree-lines'],
			[['org', 'chart'], 'org-chart'],
			[['chart', 'base'], 'chart'],
			[['chart', 'bar', 'base'], 'chart-bar'],
			[['chart', 'bar', 'sm'], 'chart-bar-sm'],
			[['image', 'compare', 'base'], 'image-compare'],
			[['image', 'compare', 'grip'], 'image-compare-grip'],
			[['image', 'compare', 'pane'], 'image-compare-pane'],
			[['image', 'compare', 'range'], 'image-compare-range'],
			[['video', 'caption'], 'video-caption'],
			[['paper', 'base'], 'paper'],
			[['paper', 'alone'], 'paper-alone'],
			[['paper', 'links'], 'paper-links'],
			[['status', 'dot'], 'status-dot'],
			[['status', 'tooltip'], 'status-tooltip'],
			[['chip', 'base'], 'chip'],
			[['chip', 'remove'], 'chip-remove'],
			[['tags', 'base'], 'tags'],
			[['tags', 'input'], 'tags-input'],
			[['drop', 'zone'], 'drop-zone'],
			[['accordion', 'plus'], 'accordion-plus'],
			[['breadcrumb', 'chevron'], 'breadcrumb-chevron'],
			[['btn', 'body'], 'btn-body'],
			[['btn', 'icon'], 'btn-icon'],
			[['btn', 'xl'], 'btn-xl'],
			[['btn', 'xs'], 'btn-xs'],
			[['form', 'check', 'default'], 'form-check-default'],
			[['form', 'control', 'code'], 'form-control-code'],
			[['form', 'control', 'flush'], 'form-control-flush'],
			[['form', 'rating'], 'form-rating'],
			[['form', 'rule'], 'form-rule'],
			[['form', 'swatch'], 'form-swatch'],
			[['form', 'touch'], 'form-touch'],
			[['list', 'group', 'rows'], 'list-group-rows'],
			[['list', 'group', 'subgrid'], 'list-group-subgrid'],
			[['nav', 'body'], 'nav-body'],
			[['nav', 'indicator'], 'nav-indicator'],
			[['navbar', 'nav'], 'navbar-nav'],
			[['offcanvas', 'titled'], 'offcanvas-titled'],
			[['progress', 'label'], 'progress-label'],
			[['progress', 'ring', 'base'], 'progress-ring'],
			[['progress', 'ring', 'bar'], 'progress-ring-bar'],
			[['progress', 'scroll'], 'progress-scroll'],
			[['rating'], 'rating'],
			[['table', 'schedule'], 'table-schedule'],
			[['table', 'sticky', 'base'], 'table-sticky'],
			[['table', 'sticky', 'start'], 'table-sticky-start'],
			[['popover', 'scrollable'], 'popover-scrollable'],
			[['popover', 'sm'], 'popover-sm'],
			[['popover', 'lg'], 'popover-lg'],
			[['popover', 'primary'], 'popover-primary'],
			[['popover', 'secondary'], 'popover-secondary'],
			[['popover', 'success'], 'popover-success'],
			[['popover', 'info'], 'popover-info'],
			[['popover', 'warning'], 'popover-warning'],
			[['popover', 'danger'], 'popover-danger'],
			[['popover', 'light'], 'popover-light'],
			[['popover', 'dark'], 'popover-dark'],
			[['tooltip', 'primary'], 'tooltip-primary'],
			[['tooltip', 'secondary'], 'tooltip-secondary'],
			[['tooltip', 'success'], 'tooltip-success'],
			[['tooltip', 'info'], 'tooltip-info'],
			[['tooltip', 'warning'], 'tooltip-warning'],
			[['tooltip', 'danger'], 'tooltip-danger'],
			[['tooltip', 'light'], 'tooltip-light'],
			[['tooltip', 'dark'], 'tooltip-dark'],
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

	it('names every attribute in one frozen tree keyed by face, engine, and role', () => {
		expectTypeOf<keyof AttributeMap['veneer']>().toEqualTypeOf<
			keyof (typeof ATTRIBUTE_NAMES)['veneer']
		>()
		expectTypeOf<Extract<AttributeName, 'data-vn-calendar'>>().toEqualTypeOf<'data-vn-calendar'>()
		expectTypeOf<Extract<AttributeName, 'data-vn-calender'>>().toBeNever()
		expectTypeOf(ATTRIBUTE_NAMES.veneer.follow.host).toEqualTypeOf<'data-vn-follow'>()
		expect(Object.keys(ATTRIBUTE_NAMES)).toStrictEqual(['veneer', 'bootstrap'])
		expect(Object.keys(ATTRIBUTE_NAMES.bootstrap)).toStrictEqual([
			'toast',
			'tip',
			'overlay',
			'collapse',
			'scrollspy',
		])
		expect(ATTRIBUTE_NAMES.bootstrap.collapse.searchable).toBe('data-bs-searchable')
		expect(ATTRIBUTE_NAMES.bootstrap.scrollspy.edges).toBe('data-bs-edges')
		expect(ATTRIBUTE_NAMES.bootstrap.tip.persistent).toBe('data-bs-persistent')
		expect(ATTRIBUTE_NAMES.bootstrap.overlay.returnFocus).toBe('data-bs-return-focus')
		expect(ATTRIBUTE_NAMES.bootstrap.toast.overlay).toBe('data-bs-overlay')
		expect(Object.keys(ATTRIBUTE_NAMES.veneer)).toStrictEqual([
			'follow',
			'sticky',
			'copier',
			'confirm',
			'listbox',
			'toaster',
			'tagger',
			'tree',
			'drag',
			'resizer',
			'splitter',
			'floater',
			'interval',
			'intake',
			'attach',
			'time',
			'clock',
			'timer',
			'password',
			'calendar',
			'wizard',
			'player',
			'form',
			'table',
			'autocomplete',
			'combobox',
			'palette',
			'menu',
			'rove',
			'overflow',
			'mode',
			'popover',
			'chart',
			'editor',
			'theme',
			'tone',
		])
		expect(ATTRIBUTE_NAMES.veneer.theme).toBe('data-vn-theme')
		expect(ATTRIBUTE_NAMES.veneer.tone).toBe('data-vn-tone')
		expect(ATTRIBUTE_NAMES.veneer.table).toStrictEqual({
			host: 'data-vn-table',
			empty: 'data-vn-empty',
		})
		expect(ATTRIBUTE_NAMES.veneer.chart).toStrictEqual({ share: 'data-vn-share' })
		expect(ATTRIBUTE_NAMES.veneer.editor).toStrictEqual({
			host: 'data-vn-editor',
			region: 'data-vn-editor-region',
			control: 'data-vn-editor-control',
			level: 'data-vn-editor-level',
			empty: 'data-vn-editor-empty',
		})
		expect(ATTRIBUTE_NAMES.veneer.confirm).toStrictEqual({
			host: 'data-vn-confirm',
			armed: 'data-vn-armed',
			kept: 'data-vn-confirm-kept',
			guarded: 'data-vn-confirm-guarded',
		})
		expect(ATTRIBUTE_NAMES.veneer.mode).toStrictEqual({
			host: 'data-vn-mode',
			print: 'data-vn-mode-print',
		})
		expect(ATTRIBUTE_NAMES.veneer.menu).toStrictEqual({
			host: 'data-vn-menu',
			targets: 'data-vn-targets',
			detached: 'data-vn-detached',
		})
		expect(ATTRIBUTE_NAMES.veneer.rove).toStrictEqual({
			host: 'data-vn-rove',
			wrap: 'data-vn-rove-wrap',
		})
		expect(ATTRIBUTE_NAMES.veneer.overflow).toStrictEqual({
			host: 'data-vn-overflow',
			more: 'data-vn-overflow-more',
			pinned: 'data-vn-overflow-pinned',
		})
		expect(ATTRIBUTE_NAMES.veneer.drag).toStrictEqual({
			host: 'data-vn-drag',
			limited: 'data-vn-limited',
			layout: 'data-vn-layout',
			key: 'data-vn-key',
			grabbed: 'data-vn-grabbed',
			over: 'data-vn-over',
			insert: 'data-vn-insert',
			hint: 'data-vn-hint',
		})
		// The hint is authored, and Listbox keeps `data-vn-empty` alone.
		expect(ATTRIBUTE_NAMES.veneer.drag.hint).not.toBe(ATTRIBUTE_NAMES.veneer.listbox.empty)
		expect(ATTRIBUTE_NAMES.veneer.splitter).toStrictEqual({
			host: 'data-vn-splitter',
			pane: 'data-vn-pane',
			separator: 'data-vn-separator',
			size: 'data-vn-size',
			min: 'data-vn-min',
			max: 'data-vn-max',
			step: 'data-vn-step',
			vertical: 'data-vn-vertical',
			collapsible: 'data-vn-collapsible',
			captured: 'data-vn-captured',
		})
		expect(ATTRIBUTE_NAMES.veneer.floater).toStrictEqual({
			host: 'data-vn-floater',
			grip: 'data-vn-grip',
			place: 'data-vn-place',
			places: 'data-vn-places',
			inline: 'data-vn-inline',
			block: 'data-vn-block',
			free: 'data-vn-free',
			step: 'data-vn-step',
			captured: 'data-vn-captured',
		})
		expect(ATTRIBUTE_NAMES.veneer.interval).toStrictEqual({
			host: 'data-vn-interval',
			gap: 'data-vn-gap',
			start: 'data-vn-start',
			end: 'data-vn-end',
		})
		expect(ATTRIBUTE_NAMES.veneer.intake).toStrictEqual({
			host: 'data-vn-intake',
			over: 'data-vn-over',
			size: 'data-vn-limit-size',
			count: 'data-vn-limit-count',
		})
		expect(ATTRIBUTE_NAMES.veneer.attach).toStrictEqual({
			host: 'data-vn-attach',
			files: 'data-vn-files',
			limit: 'data-vn-limit',
		})
		expect(ATTRIBUTE_NAMES.veneer.attach.limit).toBe(ATTRIBUTE_NAMES.veneer.toaster.limit)
		expect(ATTRIBUTE_NAMES.veneer.toaster).toStrictEqual({
			host: 'data-vn-toaster',
			limit: 'data-vn-limit',
			template: 'data-vn-toast',
			title: 'data-vn-toast-title',
			text: 'data-vn-toast-text',
			arrivals: 'data-vn-toast-arrivals',
			time: 'data-vn-toast-time',
			more: 'data-vn-toaster-more',
			queued: 'data-vn-toaster-queued',
			severity: 'data-vn-severity',
			silent: 'data-vn-silent',
			delay: 'data-vn-delay',
			order: 'data-vn-order',
			swipeable: 'data-vn-swipeable',
			shortcut: 'data-vn-shortcut',
			overlay: 'data-vn-overlay',
			paused: 'data-vn-paused',
		})
		expect(ATTRIBUTE_NAMES.veneer.tagger.host).toBe('data-vn-tagger')
		expect(ATTRIBUTE_NAMES.veneer.tagger.strict).toBe('data-vn-strict')
		expect(ATTRIBUTE_NAMES.veneer.tagger.limit).toBe('data-vn-limit')
		expect(ATTRIBUTE_NAMES.veneer.form).toStrictEqual({
			host: 'data-vn-form',
			changed: 'data-vn-changed',
			feedback: 'data-vn-feedback',
			summary: 'data-vn-summary',
			reserved: 'data-vn-reserved',
		})
		expect(ATTRIBUTE_NAMES.veneer.drag.layout).toBe('data-vn-layout')
		expect(ATTRIBUTE_NAMES.veneer.tree.reorder).toBe('data-vn-reorder')
		expect(ATTRIBUTE_NAMES.veneer.tree.container).toBe('data-vn-container')
		expect(ATTRIBUTE_NAMES.veneer.tree.checkable).toBe('data-vn-checkable')
		const leaves = collectLeaves(ATTRIBUTE_NAMES)
		expect(ATTRIBUTE_NAMES.veneer.combobox).toStrictEqual({
			host: 'data-vn-combobox',
			chosen: 'data-vn-chosen',
		})
		expect(ATTRIBUTE_NAMES.veneer.listbox.caret).toBe('data-vn-caret')
		expect(ATTRIBUTE_NAMES.veneer.listbox.keywords).toBe('data-vn-keywords')
		expect(ATTRIBUTE_NAMES.veneer.listbox.failed).toBe('data-vn-failed')
		expect(ATTRIBUTE_NAMES.veneer.listbox.short).toBe('data-vn-short')
		expect(ATTRIBUTE_NAMES.veneer.autocomplete).toStrictEqual({
			host: 'data-vn-autocomplete',
			pressable: 'data-vn-pressable',
			min: 'data-vn-min',
		})
		expect(ATTRIBUTE_NAMES.veneer.palette).toStrictEqual({
			host: 'data-vn-palette',
			recent: 'data-vn-recent',
			shortcut: 'data-vn-shortcut',
			limit: 'data-vn-limit',
			page: 'data-vn-page',
			placeholder: 'data-vn-placeholder',
			opens: 'data-vn-opens',
			stay: 'data-vn-stay',
			query: 'data-vn-query',
			more: 'data-vn-more',
		})
		expect(ATTRIBUTE_NAMES.veneer.popover).toStrictEqual({ template: 'data-vn-popover' })
		expect(ATTRIBUTE_NAMES.veneer.time).toStrictEqual({
			host: 'data-vn-time',
		})
		expect(ATTRIBUTE_NAMES.veneer.clock).toStrictEqual({
			host: 'data-vn-clock',
			unit: 'data-vn-clock-unit',
			zone: 'data-vn-clock-zone',
			dial: 'data-vn-clock-dial',
			hand: 'data-vn-clock-hand',
		})
		expect(ATTRIBUTE_NAMES.veneer.timer).toStrictEqual({
			host: 'data-vn-timer',
			duration: 'data-vn-timer-duration',
			deadline: 'data-vn-timer-deadline',
			marks: 'data-vn-timer-marks',
			next: 'data-vn-timer-next',
			text: 'data-vn-timer-text',
			value: 'data-vn-timer-value',
			word: 'data-vn-timer-word',
			progress: 'data-vn-timer-progress',
		})
		expect(ATTRIBUTE_NAMES.veneer.password).toStrictEqual({
			host: 'data-vn-password',
			duration: 'data-vn-password-duration',
			rule: 'data-vn-password-rule',
			field: 'data-vn-password-field',
			required: 'data-vn-password-required',
			word: 'data-vn-password-word',
			meter: 'data-vn-password-meter',
			level: 'data-vn-password-level',
			caps: 'data-vn-password-caps',
		})
		expect(ATTRIBUTE_NAMES.veneer.calendar).toStrictEqual({
			host: 'data-vn-calendar',
			month: 'data-vn-calendar-month',
			min: 'data-vn-calendar-min',
			max: 'data-vn-calendar-max',
			ranged: 'data-vn-calendar-ranged',
			refuse: 'data-vn-calendar-refuse',
			marks: 'data-vn-calendar-marks',
		})
		expect(ATTRIBUTE_NAMES.veneer.wizard).toStrictEqual({
			host: 'data-vn-wizard',
			step: 'data-vn-wizard-step',
			markers: 'data-vn-wizard-markers',
			status: 'data-vn-wizard-status',
		})
		expect(ATTRIBUTE_NAMES.veneer.player).toStrictEqual({
			host: 'data-vn-player',
			seek: 'data-vn-player-seek',
			volume: 'data-vn-player-volume',
			elapsed: 'data-vn-player-elapsed',
			duration: 'data-vn-player-duration',
			tracks: 'data-vn-player-tracks',
			captions: 'data-vn-player-captions',
			exclusive: 'data-vn-player-exclusive',
		})
		expect(ATTRIBUTE_NAMES.bootstrap.tip).toStrictEqual({
			persistent: 'data-bs-persistent',
			autoClose: 'data-bs-auto-close',
			padding: 'data-bs-padding',
			role: 'data-bs-role',
		})
		expect(leaves).toHaveLength(189)
		expect(ATTRIBUTE_NAMES.veneer.copier).toStrictEqual({
			format: 'data-vn-copier-format',
			copied: 'data-vn-copier-copied',
			failed: 'data-vn-copier-failed',
		})
		// The pack and the tone belong to no engine, so each leaf stands on the face itself.
		expect(leaves.filter(([path]) => path.length !== 3)).toStrictEqual([
			[['veneer', 'theme'], 'data-vn-theme'],
			[['veneer', 'tone'], 'data-vn-tone'],
		])
		for (const [path, name] of leaves) {
			expect(name.startsWith(path[0] === 'veneer' ? 'data-vn-' : 'data-bs-')).toBe(true)
			expect(name).toMatch(/^data-(?:vn|bs)(?:-[a-z]+)+$/u)
		}
		const pending: unknown[] = [ATTRIBUTE_NAMES]
		while (pending.length > 0) {
			const node = requireValue(pending.pop())
			// A string leaf reads as frozen, so one assertion covers leaves and groups.
			expect(Object.isFrozen(node)).toBe(true)
			pending.push(...Object.values(isRecord(node) ? node : {}))
		}
	})

	it('freezes every group and matches the declared inventory population', () => {
		const record = readBootstrapInventory()
		expect(collectLeaves(TOKEN_NAMES.bootstrap)).toHaveLength(collectInventoryNames(record).length)
		expect(collectLeaves(CLASS_NAMES.bootstrap)).toHaveLength(
			collectInventoryClasses(record, readBootstrapEngine()).length,
		)
		const pending: unknown[] = [TOKEN_NAMES, CLASS_NAMES, HIGHLIGHT_NAMES, ATTRIBUTE_NAMES]
		while (pending.length > 0) {
			const group = requireValue(pending.pop())
			expect(Object.isFrozen(group)).toBe(true)
			pending.push(...Object.values(isRecord(group) ? group : {}).filter(isRecord))
		}
	})
})
