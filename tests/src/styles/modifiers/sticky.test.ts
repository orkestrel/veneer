import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import composable from '../../../../src/styles/composables/_sticky.scss?inline'
import partial from '../../../../src/styles/modifiers/_sticky.scss?inline'
import overflow from '../../../../src/styles/utilities/_overflow.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const SIZE = `var(${TOKEN_NAMES.veneer.sticky.size})`
const BELOW = [
	{ property: 'position', value: 'sticky', important: false },
	{ property: 'top', value: SIZE, important: false },
	{ property: 'z-index', value: '1020', important: false },
	{ property: 'max-height', value: `calc(100svh - ${SIZE})`, important: false },
]
const BREAKPOINTS = [
	['sm', 576],
	['md', 768],
	['lg', 992],
	['xl', 1200],
	['xxl', 1400],
] as const

describe('sticky modifiers', () => {
	afterEach(() => teardown.destroy())

	it.each(BREAKPOINTS)(
		'keeps the height of the page banner off a part in a region that scrolls from %s up, and on it under that width',
		async (breakpoint, width) => {
			const original = { width: innerWidth, height: innerHeight }
			const root = document.documentElement
			const prior = root.getAttribute('style')
			const sheets = [composable, overflow, partial].map((text) => adoptSheet(text))
			teardown.add(async () => {
				if (prior === null) root.removeAttribute('style')
				else root.setAttribute('style', prior)
				for (const adopted of sheets) adopted.release()
				await page.viewport(original.width, original.height)
			})
			root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, '43px')
			const { overflow: classes } = CLASS_NAMES.veneer.utilities
			const regions = [
				classes[breakpoint].auto,
				classes[breakpoint].scroll,
				classes[breakpoint].y.auto,
				classes[breakpoint].y.scroll,
			]
			const fixture = render(
				regions
					.map(
						(region) =>
							`<div class="${region}"><div class="sticky-below"></div><div class="progress-scroll"></div></div>`,
					)
					.join(''),
			)
			teardown.add(() => fixture.remove())
			const parts = [...fixture.querySelectorAll<HTMLElement>('.sticky-below, .progress-scroll')]
			const readings: Array<readonly string[]> = []
			for (const wide of [width - 1, width]) {
				await page.viewport(wide, 800)
				readings.push([
					...new Set(
						parts.map((part) =>
							getComputedStyle(part).getPropertyValue(TOKEN_NAMES.veneer.sticky.size),
						),
					),
					...new Set(
						[...fixture.querySelectorAll('.sticky-below')].map((part) => readStyle(part, 'top')),
					),
				])
			}
			expect(parts).toHaveLength(8)
			expect(readings).toStrictEqual([
				['43px', '43px'],
				['0px', '0px'],
			])
		},
	)

	it.each(BREAKPOINTS)(
		'restores inherited sticky size when block-axis scroll ends at %s while keeping inline-only and hidden resets',
		async (breakpoint, width) => {
			const original = { width: innerWidth, height: innerHeight }
			const root = document.documentElement
			const prior = root.getAttribute('style')
			const custom = '.inner-sticky-size { --vn-sticky-size: 19px; }'
			const sheets = [composable, overflow, partial, custom].map((text) => adoptSheet(text))
			teardown.add(async () => {
				root.setAttribute('style', prior ?? '')
				for (const adopted of sheets) adopted.release()
				await page.viewport(original.width, original.height)
			})
			root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, '43px')
			const { overflow: classes } = CLASS_NAMES.veneer.utilities
			const restored = [
				`overflow-auto ${classes[breakpoint].visible}`,
				`overflow-y-auto ${classes[breakpoint].y.visible}`,
				`overflow-scroll ${classes[breakpoint].visible}`,
				`overflow-y-scroll ${classes[breakpoint].y.visible}`,
			]
			const sameWidth = `${classes[breakpoint].auto} ${classes[breakpoint].visible}`
			const kept = [
				`overflow-auto ${classes[breakpoint].x.visible}`,
				`overflow-auto ${classes[breakpoint].hidden}`,
				`overflow-y-auto ${classes[breakpoint].y.hidden}`,
			]
			const fixture = render(
				restored
					.map(
						(pair) => `<div class="${pair}" data-restored><div class="sticky-below"></div></div>`,
					)
					.join('') +
					`<div class="${sameWidth}" data-same><div class="sticky-below"></div></div>` +
					`<div style="--vn-sticky-size: 27px"><div class="overflow-auto ${classes[breakpoint].visible}" data-scoped><div class="sticky-below"></div></div></div>` +
					`<div class="overflow-auto"><div class="overflow-auto ${classes[breakpoint].visible}" data-nested><div class="sticky-below"></div></div></div>` +
					`<div class="overflow-auto ${classes[breakpoint].visible}" data-inner><div class="sticky-below inner-sticky-size"></div></div>` +
					kept
						.map((pair) => `<div class="${pair}" data-kept><div class="sticky-below"></div></div>`)
						.join(''),
			)
			teardown.add(() => fixture.remove())
			const token = TOKEN_NAMES.veneer.sticky.size
			const snapshots: Array<Readonly<Record<string, readonly string[]>>> = []
			for (const wide of [width - 1, width]) {
				await page.viewport(wide, 800)
				snapshots.push({
					restored: [...fixture.querySelectorAll('[data-restored] > .sticky-below')].map((part) =>
						getComputedStyle(part).getPropertyValue(token),
					),
					same: [
						getComputedStyle(
							requireValue(fixture.querySelector('[data-same] > .sticky-below')),
						).getPropertyValue(token),
					],
					scoped: [
						getComputedStyle(
							requireValue(fixture.querySelector('[data-scoped] > .sticky-below')),
						).getPropertyValue(token),
					],
					nested: [
						getComputedStyle(
							requireValue(fixture.querySelector('[data-nested] > .sticky-below')),
						).getPropertyValue(token),
					],
					inner: [
						getComputedStyle(
							requireValue(fixture.querySelector('[data-inner] > .sticky-below')),
						).getPropertyValue(token),
					],
					kept: [...fixture.querySelectorAll('[data-kept] > .sticky-below')].map((part) =>
						getComputedStyle(part).getPropertyValue(token),
					),
				})
			}
			expect(snapshots).toStrictEqual([
				{
					restored: ['0px', '0px', '0px', '0px'],
					same: ['43px'],
					scoped: ['0px'],
					nested: ['0px'],
					inner: ['19px'],
					kept: ['0px', '0px', '0px'],
				},
				{
					restored: ['43px', '43px', '43px', '43px'],
					same: ['43px'],
					scoped: ['27px'],
					nested: ['0px'],
					inner: ['19px'],
					kept: ['0px', '0px', '0px'],
				},
			])
		},
	)

	it('restores inherited sticky size for non-breakpoint block-axis visible classes over base resets', () => {
		const root = document.documentElement
		const prior = root.getAttribute('style')
		const sheets = [composable, partial].map((text) => adoptSheet(text))
		teardown.add(() => {
			root.setAttribute('style', prior ?? '')
			for (const adopted of sheets) adopted.release()
		})
		root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, '43px')
		const fixture = render(
			'<div class="overflow-auto overflow-visible" data-restored><div class="sticky-below"></div></div>' +
				'<div class="overflow-y-auto overflow-y-visible" data-restored><div class="sticky-below"></div></div>' +
				'<div class="overflow-auto overflow-x-visible" data-kept><div class="sticky-below"></div></div>' +
				'<div class="overflow-auto overflow-hidden" data-kept><div class="sticky-below"></div></div>',
		)
		teardown.add(() => fixture.remove())
		const token = TOKEN_NAMES.veneer.sticky.size
		expect(
			[...fixture.querySelectorAll('[data-restored] > .sticky-below')].map((part) =>
				getComputedStyle(part).getPropertyValue(token),
			),
		).toStrictEqual(['43px', '43px'])
		expect(
			[...fixture.querySelectorAll('[data-kept] > .sticky-below')].map((part) =>
				getComputedStyle(part).getPropertyValue(token),
			),
		).toStrictEqual(['0px', '0px'])
	})

	it('writes the sticky partial in one modifiers block with a below class at every breakpoint, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet),
				}
			} finally {
				adopted.release()
			}
		})
		const { sticky } = CLASS_NAMES.veneer.modifiers
		const rules = [
			{ selector: `.${sticky.below}`, context: '', declarations: BELOW },
			...BREAKPOINTS.map(([breakpoint, width]) => ({
				selector: `.${sticky[breakpoint].below}`,
				context: `@media (min-width: ${width}px)`,
				declarations: BELOW,
			})),
			{
				selector: `.${sticky.offset}`,
				context: '',
				declarations: [{ property: 'margin-top', value: SIZE, important: false }],
			},
			{
				selector: `.${sticky.target}`,
				context: '',
				declarations: [{ property: 'scroll-margin-top', value: '1.5rem', important: false }],
			},
			...[
				{
					names:
						'[class~="table-responsive"], [class~="modal"], [class~="modal-body"], [class~="offcanvas-body"]',
					context: '',
					value: '0px',
				},
				...BREAKPOINTS.flatMap(([breakpoint, width]) => [
					{
						names: `[class~="table-responsive-${breakpoint}"]`,
						context: `@media (max-width: ${width - 0.02}px)`,
						value: '0px',
					},
					{
						names: `[class~="offcanvas-${breakpoint}"] [class~="offcanvas-body"]`,
						context: `@media (min-width: ${width}px)`,
						value: 'inherit',
					},
				]),
				...[
					{ infix: '', context: '' },
					...BREAKPOINTS.map(([breakpoint, width]) => ({
						infix: `-${breakpoint}`,
						context: `@media (min-width: ${width}px)`,
					})),
				].flatMap(({ infix, context }) => [
					{
						names: `[class~="overflow${infix}-auto"], [class~="overflow${infix}-hidden"], [class~="overflow${infix}-scroll"]`,
						context,
						value: '0px',
					},
					{ names: `[class~="overflow${infix}-visible"]`, context, value: 'inherit' },
					{
						names: `[class~="overflow-x${infix}-auto"], [class~="overflow-x${infix}-hidden"], [class~="overflow-x${infix}-scroll"], [class~="overflow-y${infix}-auto"], [class~="overflow-y${infix}-hidden"], [class~="overflow-y${infix}-scroll"]`,
						context,
						value: '0px',
					},
					{
						names: `[class~="overflow-x${infix}-visible"]:not([class*="overflow-y-"], [class~="overflow-auto"], [class~="overflow-hidden"], [class~="overflow-scroll"]), [class~="overflow-y${infix}-visible"]:not([class*="overflow-x-"], [class*="table-responsive"], [class~="overflow-auto"], [class~="overflow-hidden"], [class~="overflow-scroll"])`,
						context,
						value: 'inherit',
					},
				]),
			].map(({ names, context, value }) => ({
				selector: `:where(${names}) > *`,
				context,
				declarations: [{ property: TOKEN_NAMES.veneer.sticky.size, value, important: false }],
			})),
		]
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'modifiers', layer: undefined }],
				layers: ['modifiers'],
				rules,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				rules,
			},
		])
	})

	it('sticks a below class flush under the sticky size and stops it at the viewport bottom, starts offset content at the size, and lands a target one spacer under it, beside the zero default', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const root = document.documentElement
		const prior = root.getAttribute('style')
		teardown.add(async () => {
			if (prior === null) root.removeAttribute('style')
			else root.setAttribute('style', prior)
			scrollTo({ top: 0, behavior: 'instant' })
			await page.viewport(original.width, original.height)
		})
		const readings: Array<Readonly<Record<string, unknown>>> = []
		for (const [label, width, size] of [
			['sized 1280', 1280, '43px'],
			['sized 390', 390, '40px'],
			['default 1280', 1280, undefined],
		] as const) {
			await page.viewport(width, 800)
			const sheets = [composable, partial].map((text) => adoptSheet(text))
			// A null value removes the property, which leaves the sheet's zero default.
			root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, size ?? null)
			const fixture = render(
				'<div class="sticky-offset" data-offset>' +
					'<div class="sticky-below" data-below></div><div class="sticky-lg-below" data-responsive></div>' +
					'<div style="height: 1200px"></div><p class="sticky-target" data-target>Target</p>' +
					'<div style="height: 3000px"></div></div>',
			)
			try {
				const below = requireValue(fixture.querySelector<HTMLElement>('[data-below]'))
				const responsive = requireValue(fixture.querySelector<HTMLElement>('[data-responsive]'))
				const target = requireValue(fixture.querySelector<HTMLElement>('[data-target]'))
				scrollTo({ top: 0, behavior: 'instant' })
				target.scrollIntoView({ block: 'start', behavior: 'instant' })
				readings.push({
					label,
					offset: readStyle(
						requireValue(fixture.querySelector<HTMLElement>('[data-offset]')),
						'margin-top',
					),
					below: [readStyle(below, 'position'), readStyle(below, 'top')],
					height: readStyle(below, 'max-height'),
					responsive: readStyle(responsive, 'position'),
					landing: Math.round(target.getBoundingClientRect().top),
				})
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		}
		expect(readings).toEqual([
			{
				label: 'sized 1280',
				offset: '43px',
				below: ['sticky', '43px'],
				height: '757px',
				responsive: 'sticky',
				landing: 67,
			},
			{
				label: 'sized 390',
				offset: '40px',
				below: ['sticky', '40px'],
				height: '760px',
				responsive: 'static',
				landing: 64,
			},
			{
				label: 'default 1280',
				offset: '0px',
				below: ['sticky', '0px'],
				height: '800px',
				responsive: 'sticky',
				landing: 24,
			},
		])
	})

	it('resets sticky size on every base scroll-container class and keeps inherited size on overflow-clip', () => {
		const root = document.documentElement
		const prior = root.getAttribute('style')
		const clipRule = '.overflow-clip { overflow: clip !important; }'
		const sheets = [bootstrap, composable, overflow, partial, clipRule].map((text) =>
			adoptSheet(text),
		)
		teardown.add(() => {
			root.setAttribute('style', prior ?? '')
			for (const adopted of sheets) adopted.release()
		})
		root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, '43px')
		const scrollClasses = [
			'overflow-auto',
			'overflow-x-auto',
			'overflow-y-auto',
			'overflow-scroll',
			'overflow-x-scroll',
			'overflow-y-scroll',
			'overflow-hidden',
			'overflow-x-hidden',
			'overflow-y-hidden',
			'table-responsive',
		] as const
		const restoredClasses = [
			'overflow-x-auto overflow-x-visible',
			'overflow-hidden overflow-visible',
			'table-responsive overflow-visible',
		] as const
		const fixture = render(
			scrollClasses
				.map(
					(name) =>
						`<div class="${name}" data-scroll="${name}"><div class="sticky-below"></div></div>`,
				)
				.join('') +
				'<div class="overflow-clip" data-clip><div class="sticky-below"></div></div>' +
				restoredClasses
					.map(
						(pair) => `<div class="${pair}" data-restored><div class="sticky-below"></div></div>`,
					)
					.join(''),
		)
		teardown.add(() => fixture.remove())
		const token = TOKEN_NAMES.veneer.sticky.size
		const measured = [...fixture.querySelectorAll<HTMLElement>('[data-scroll]')].map((box) => {
			const child = requireValue(box.firstElementChild)
			const overflowY = readStyle(box, 'overflow-y')
			return {
				name: box.getAttribute('data-scroll'),
				scrollContainer: overflowY !== 'visible' && overflowY !== 'clip',
				size: getComputedStyle(child).getPropertyValue(token),
				top: readStyle(child, 'top'),
			}
		})
		const clipBox = requireValue(fixture.querySelector<HTMLElement>('[data-clip]'))
		const clipChild = requireValue(clipBox.firstElementChild)
		expect(measured).toStrictEqual(
			scrollClasses.map((name) => ({
				name,
				scrollContainer: true,
				size: '0px',
				top: '0px',
			})),
		)
		expect({
			overflowY: readStyle(clipBox, 'overflow-y'),
			size: getComputedStyle(clipChild).getPropertyValue(token),
			top: readStyle(clipChild, 'top'),
		}).toStrictEqual({
			overflowY: 'clip',
			size: '43px',
			top: '43px',
		})
		expect(
			[...fixture.querySelectorAll('[data-restored] > .sticky-below')].map((part) =>
				getComputedStyle(part).getPropertyValue(token),
			),
		).toStrictEqual(['43px', '43px', '43px'])
	})

	it.each(BREAKPOINTS)(
		'resets sticky size on every scroll-container breakpoint class at %s and restores visible forms of the same width',
		async (breakpoint, width) => {
			const original = { width: innerWidth, height: innerHeight }
			const root = document.documentElement
			const prior = root.getAttribute('style')
			const sheets = [bootstrap, composable, overflow, partial].map((text) => adoptSheet(text))
			teardown.add(async () => {
				root.setAttribute('style', prior ?? '')
				for (const adopted of sheets) adopted.release()
				await page.viewport(original.width, original.height)
			})
			root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, '43px')
			const { overflow: classes } = CLASS_NAMES.veneer.utilities
			const minClasses = [
				classes[breakpoint].auto,
				classes[breakpoint].x.auto,
				classes[breakpoint].y.auto,
				classes[breakpoint].scroll,
				classes[breakpoint].x.scroll,
				classes[breakpoint].y.scroll,
				classes[breakpoint].hidden,
				classes[breakpoint].x.hidden,
				classes[breakpoint].y.hidden,
			]
			const maxClass = `table-responsive-${breakpoint}`
			const fixture = render(
				minClasses
					.map(
						(name) =>
							`<div class="${name}" data-min="${name}"><div class="sticky-below"></div></div>`,
					)
					.join('') +
					`<div class="${maxClass}" data-max><div class="sticky-below"></div></div>` +
					`<div class="${maxClass} overflow-visible" data-max-restored><div class="sticky-below"></div></div>` +
					`<div class="${classes[breakpoint].hidden} ${classes[breakpoint].visible}" data-min-restored><div class="sticky-below"></div></div>` +
					`<div class="${classes[breakpoint].x.auto} ${classes[breakpoint].x.visible}" data-min-restored><div class="sticky-below"></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const token = TOKEN_NAMES.veneer.sticky.size
			const snapshots: Array<Readonly<Record<string, unknown>>> = []
			for (const wide of [width - 1, width]) {
				await page.viewport(wide, 800)
				const maxBox = requireValue(fixture.querySelector<HTMLElement>('[data-max]'))
				const maxOverflowY = readStyle(maxBox, 'overflow-y')
				snapshots.push({
					minScroll: [
						...new Set(
							[...fixture.querySelectorAll<HTMLElement>('[data-min]')].map((box) => {
								const overflowY = readStyle(box, 'overflow-y')
								return overflowY !== 'visible' && overflowY !== 'clip'
							}),
						),
					],
					minSize: [
						...new Set(
							[...fixture.querySelectorAll('[data-min] > .sticky-below')].map((part) =>
								getComputedStyle(part).getPropertyValue(token),
							),
						),
					],
					maxScroll: maxOverflowY !== 'visible' && maxOverflowY !== 'clip',
					maxSize: getComputedStyle(requireValue(maxBox.firstElementChild)).getPropertyValue(token),
					maxRestored: getComputedStyle(
						requireValue(fixture.querySelector('[data-max-restored] > .sticky-below')),
					).getPropertyValue(token),
					minRestored: [...fixture.querySelectorAll('[data-min-restored] > .sticky-below')].map(
						(part) => getComputedStyle(part).getPropertyValue(token),
					),
				})
			}
			expect(snapshots).toStrictEqual([
				{
					minScroll: [false],
					minSize: ['43px'],
					maxScroll: true,
					maxSize: '0px',
					maxRestored: '43px',
					minRestored: ['43px', '43px'],
				},
				{
					minScroll: [true],
					minSize: ['0px'],
					maxScroll: false,
					maxSize: '43px',
					maxRestored: '43px',
					minRestored: ['43px', '43px'],
				},
			])
		},
	)

	it('matches sticky size resets and restores to computed overflow across modal, offcanvas, and mixed overflow utilities at two widths', async () => {
		const original = { width: innerWidth, height: innerHeight }
		const root = document.documentElement
		const prior = root.getAttribute('style')
		const custom = '.inner-sticky-size { --vn-sticky-size: 19px; }'
		const sheets = [bootstrap, composable, overflow, partial, custom].map((text) =>
			adoptSheet(text),
		)
		teardown.add(async () => {
			root.setAttribute('style', prior ?? '')
			for (const adopted of sheets) adopted.release()
			await page.viewport(original.width, original.height)
		})
		root.style.setProperty(TOKEN_NAMES.veneer.sticky.size, '43px')
		const table = [
			{ label: 'modal', wrapper: '', classes: 'modal' },
			{ label: 'modal overflow-visible', wrapper: '', classes: 'modal overflow-visible' },
			{ label: 'offcanvas-lg offcanvas-body', wrapper: 'offcanvas-lg', classes: 'offcanvas-body' },
			{
				label: 'offcanvas-lg offcanvas-body overflow-y-lg-auto',
				wrapper: 'offcanvas-lg',
				classes: 'offcanvas-body overflow-y-lg-auto',
			},
			{
				label: 'offcanvas-lg offcanvas-body overflow-y-auto',
				wrapper: 'offcanvas-lg',
				classes: 'offcanvas-body overflow-y-auto',
			},
			{ label: 'offcanvas offcanvas-body', wrapper: 'offcanvas', classes: 'offcanvas-body' },
			{
				label: 'overflow-visible overflow-y-auto',
				wrapper: '',
				classes: 'overflow-visible overflow-y-auto',
			},
			{
				label: 'overflow-visible overflow-x-auto',
				wrapper: '',
				classes: 'overflow-visible overflow-x-auto',
			},
			{
				label: 'overflow-visible overflow-lg-auto',
				wrapper: '',
				classes: 'overflow-visible overflow-lg-auto',
			},
			{
				label: 'overflow-visible overflow-y-lg-auto',
				wrapper: '',
				classes: 'overflow-visible overflow-y-lg-auto',
			},
			{
				label: 'overflow-visible overflow-x-lg-auto',
				wrapper: '',
				classes: 'overflow-visible overflow-x-lg-auto',
			},
			{
				label: 'overflow-lg-visible overflow-y-lg-auto',
				wrapper: '',
				classes: 'overflow-lg-visible overflow-y-lg-auto',
			},
			{
				label: 'overflow-lg-visible overflow-x-lg-auto',
				wrapper: '',
				classes: 'overflow-lg-visible overflow-x-lg-auto',
			},
			{
				label: 'overflow-x-auto overflow-x-lg-visible',
				wrapper: '',
				classes: 'overflow-x-auto overflow-x-lg-visible',
			},
			{
				label: 'overflow-x-auto overflow-x-visible',
				wrapper: '',
				classes: 'overflow-x-auto overflow-x-visible',
			},
			{
				label: 'overflow-auto overflow-x-lg-visible',
				wrapper: '',
				classes: 'overflow-auto overflow-x-lg-visible',
			},
			{
				label: 'overflow-auto overflow-y-visible',
				wrapper: '',
				classes: 'overflow-auto overflow-y-visible',
			},
			{
				label: 'overflow-x-auto overflow-y-visible',
				wrapper: '',
				classes: 'overflow-x-auto overflow-y-visible',
			},
			{
				label: 'overflow-x-md-auto overflow-x-lg-visible',
				wrapper: '',
				classes: 'overflow-x-md-auto overflow-x-lg-visible',
			},
			{
				label: 'overflow-x-auto overflow-y-md-auto overflow-x-lg-visible',
				wrapper: '',
				classes: 'overflow-x-auto overflow-y-md-auto overflow-x-lg-visible',
			},
			{
				label: 'table-responsive-lg overflow-y-visible',
				wrapper: '',
				classes: 'table-responsive-lg overflow-y-visible',
			},
			{
				label: 'table-responsive overflow-x-visible',
				wrapper: '',
				classes: 'table-responsive overflow-x-visible',
			},
		] as const
		const fixture = render(
			table
				.map(({ label, wrapper, classes }) => {
					const inner = `<div class="${classes}" data-box="${label}"><div class="sticky-below" data-part></div><div class="sticky-below inner-sticky-size" data-custom></div></div>`
					return wrapper ? `<div class="${wrapper}">${inner}</div>` : inner
				})
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const token = TOKEN_NAMES.veneer.sticky.size
		const boxes = [...fixture.querySelectorAll<HTMLElement>('[data-box]')]
		const readings: Array<{
			readonly width: number
			readonly label: string
			readonly overflowX: string
			readonly overflowY: string
			readonly expected: string
			readonly actual: string
			readonly customSize: string
		}> = []
		for (const width of [991, 992]) {
			await page.viewport(width, 800)
			for (const box of boxes) {
				const label = requireValue(box.dataset.box)
				const overflowX = readStyle(box, 'overflow-x')
				const overflowY = readStyle(box, 'overflow-y')
				const free =
					(overflowX === 'visible' || overflowX === 'clip') &&
					(overflowY === 'visible' || overflowY === 'clip')
				readings.push({
					width,
					label,
					overflowX,
					overflowY,
					expected: free ? '43px' : '0px',
					actual: getComputedStyle(requireValue(box.querySelector('[data-part]'))).getPropertyValue(
						token,
					),
					customSize: getComputedStyle(
						requireValue(box.querySelector('[data-custom]')),
					).getPropertyValue(token),
				})
			}
		}
		expect(
			readings
				.filter(({ actual, expected }) => actual !== expected)
				.map(
					({ width, label, overflowX, overflowY, actual, expected }) =>
						`${String(width)}px ${label} (${overflowX}/${overflowY}): ${actual} !== ${expected}`,
				),
		).toStrictEqual([])
		expect(
			readings
				.filter(({ customSize }) => customSize !== '19px')
				.map(({ width, label, customSize }) => `${String(width)}px ${label}: ${customSize}`),
		).toStrictEqual([])
	})
})
