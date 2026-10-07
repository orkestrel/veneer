import { requireValue } from '@orkestrel/test'
import { readClasses } from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	FRAGMENTS,
	OWNERSHIP,
	SECTIONS,
	TAILWIND_CLASSES,
} from '../../../../app/browser/constants.js'
import { createSection } from '../../../../app/browser/factories.js'
import { collectFamilies, collectNames } from '../../../../app/browser/helpers.js'
import { ICONS } from '../../../../app/browser/templates.js'
import { PERCENTAGE_NAMES, PERCENTAGE_SELECTOR } from '../../../setupBrowser.js'
import { scanSheetRules } from '../../../setupStyles.js'
import { shared } from '../../../fixtures/tailwindcss/comparison.json'
import sheet from '../../../../dist/src/bootstrap/index.css?raw'
import { unexcluded } from '../../../../app/browser/recipe.json'

const REGISTRY: readonly string[] = collectNames(CLASS_NAMES.bootstrap)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)
const TAILWIND_SECTION = 'tailwindcss'
// A live section shows registry classes its static specimens own, so it owns no row itself.
const LIVE_GROUP = 'interactions'
const ICON_TOKENS: ReadonlySet<string> = new Set(
	Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
)
// The engine reads `slide` from a carousel host's markup, and no sheet rule declares it.
const ADMITTED: ReadonlySet<string> = new Set([
	...REGISTRY,
	...ICON_TOKENS,
	UNDECLARED_CLASS_NAMES.slide,
])
// A specimen drawn in an engine state the engine would otherwise move, close, or open on load.
const FROZEN_STATES =
	'.modal.show, .offcanvas.showing, .offcanvas.hiding, .collapsing, .carousel-item-next, .carousel-item-prev, .tooltip.show, .popover.show'
// The attributes the engine's click, key, and load routes select.
const ROUTES =
	'[data-bs-toggle], [data-bs-dismiss], [data-bs-target], [data-bs-slide], [data-bs-slide-to]'

describe('section census', () => {
	it('spells the percentage names only in the sizing matrix and the position section', () => {
		const stylesheet = new CSSStyleSheet()
		stylesheet.replaceSync(sheet)
		const rules = scanSheetRules(stylesheet)
		const tailwind = new CSSStyleSheet()
		tailwind.replaceSync(unexcluded)
		// Grid and component widths also declare percentages; the disputed names map to spacing.
		const spacing = new Set(
			scanSheetRules(tailwind).flatMap(({ rule }) =>
				rule instanceof CSSStyleRule &&
				Array.from(rule.style).some((property) =>
					rule.style.getPropertyValue(property).includes('var(--spacing)'),
				)
					? rule.selectorText.split(',').map((selector) => selector.trim())
					: [],
			),
		)
		expect([...PERCENTAGE_NAMES].sort()).toStrictEqual(
			shared
				.filter(
					(name) =>
						spacing.has(`.${CSS.escape(name)}`) &&
						rules.some(
							({ rule }) =>
								rule instanceof CSSStyleRule &&
								rule.selectorText
									.split(',')
									.map((selector) => selector.trim())
									.includes(`.${CSS.escape(name)}`) &&
								Array.from(rule.style).some((property) =>
									rule.style.getPropertyValue(property).includes('%'),
								),
						),
				)
				.sort(),
		)
		const elements = SECTIONS.filter(
			(section) => section.id !== 'sizing' && section.id !== 'position-utilities',
		).map((section) => createSection(document, section, FAMILIES))
		const escaped = elements.flatMap((element) =>
			[...element.querySelectorAll(PERCENTAGE_SELECTOR)].map((subject) => ({
				section: element.id,
				names: [...subject.classList].filter((name) => PERCENTAGE_NAMES.includes(name)),
			})),
		)
		console.info('Percentage inventory', JSON.stringify(escaped))
		expect.soft(escaped).toStrictEqual([])
		const alerts = requireValue(elements.find((element) => element.id === 'alerts'))
		const alert = requireValue(alerts.querySelector('[role="alert"]'))
		const classes = alert.className
		try {
			alert.classList.add('w-100')
			expect([...alerts.querySelectorAll(PERCENTAGE_SELECTOR)]).toContain(alert)
		} finally {
			alert.className = classes
		}
		expect
			.soft(elements.flatMap((element) => [...element.querySelectorAll(PERCENTAGE_SELECTOR)]))
			.toStrictEqual([])
	})
	it.each(SECTIONS.map((section) => [section.title, section] as const))(
		'%s shows every class it owns and only admitted classes',
		(_title, section) => {
			const owned = [...FAMILIES]
				.filter(([owner]) => owner.section === section.id)
				.flatMap(([, names]) => names)
			const required = section.id === TAILWIND_SECTION ? [...owned, ...TAILWIND_CLASSES] : owned
			expect(required.length > 0).toBe(
				section.group !== LIVE_GROUP &&
					section.group !==
						Object.values(
							import.meta.glob<string>('../../../../app/browser/constants.ts', {
								eager: true,
								import: 'NATIVE_GROUP',
							}),
						)[0],
			)
			const matrix = OWNERSHIP.some(
				(owner) => owner.section === section.id && owner.template !== undefined,
			)
			expect(
				matrix || Object.hasOwn(FRAGMENTS, section.id),
				`app/browser/sections/${section.id}.html is absent`,
			).toBe(true)
			const element = createSection(document, section, FAMILIES)
			const tokens = readClasses(element)
			expect(required.filter((name) => !tokens.has(name))).toStrictEqual([])
			const admitted = new Set([
				...ADMITTED,
				...(section.id === TAILWIND_SECTION ? TAILWIND_CLASSES : []),
			])
			expect([...tokens].filter((token) => !admitted.has(token))).toStrictEqual([])
			expect(element.querySelectorAll('[style]')).toHaveLength(0)
			expect(
				[...element.querySelectorAll('figure.card')].filter(
					(figure) =>
						figure.className !==
						(figure.parentElement?.matches('.row > .col.d-flex, .row > .col-xl-12.d-flex') === true
							? 'card flex-fill mb-0'
							: 'card mb-0'),
				),
			).toStrictEqual([])
			expect(
				section.id === TAILWIND_SECTION ? 0 : element.querySelectorAll('[hidden]').length,
			).toBe(0)
		},
	)

	it('places each documented specimen directly after the figure it complements', () => {
		for (const [id, slug, title, preceding] of [
			[
				'alerts',
				'alerts-documented',
				"Alert heading in Bootstrap's markup",
				'Heading and additional content',
			],
			[
				'card',
				'card-documented-titles',
				"Card titles in Bootstrap's markup",
				'Image, title, subtitle, and links',
			],
			[
				'card',
				'card-documented-header',
				"Card header heading in Bootstrap's markup",
				'Header and footer with icons',
			],
			[
				'dropdowns',
				'dropdowns-documented-header',
				"Dropdown header in Bootstrap's markup",
				'Menu content',
			],
			[
				'typography',
				'typography-documented-display',
				"Display headings in Bootstrap's markup",
				'Display headings',
			],
			[
				'typography',
				'typography-documented-inline',
				"Inline list in Bootstrap's markup",
				'Unstyled and inline lists',
			],
			[
				'typography',
				'typography-documented-description',
				"Description list in Bootstrap's markup",
				"Inline list in Bootstrap's markup",
			],
			['figures', 'figures-documented', "Figure in Bootstrap's markup", 'Figure with a caption'],
			[
				'placeholders',
				'placeholders-documented-animation',
				"Placeholder animations in Bootstrap's markup",
				'Glow and wave',
			],
			[
				'images',
				'images-documented-thumbnail',
				"Image thumbnail in Bootstrap's markup",
				'Image thumbnails',
			],
			[
				'navbar',
				'navbar-documented-text',
				'Navbar text with a link',
				'Open menu with a dropdown and text',
			],
			[
				'accordion',
				'accordion-documented',
				"Accordion in Bootstrap's markup",
				'One item open, two closed',
			],
		] as const) {
			const section = requireValue(SECTIONS.find((entry) => entry.id === id))
			const element = createSection(document, section, FAMILIES)
			const figures = element.querySelectorAll(`figure[aria-labelledby="${slug}-title"]`)
			expect(figures).toHaveLength(1)
			const figure = requireValue(figures[0])
			expect(
				requireValue(
					figure.querySelector(':scope > figcaption > span:first-child'),
				).textContent.trim(),
			).toBe(title)
			const column = requireValue(figure.parentElement)
			const previous = requireValue(column.previousElementSibling)
			expect(
				column.previousElementSibling
					?.querySelector(':scope > figure > figcaption > span:first-child')
					?.textContent.trim(),
			).toBe(preceding)
			previous.before(column)
			try {
				expect(() =>
					expect(
						column.previousElementSibling
							?.querySelector(':scope > figure > figcaption > span:first-child')
							?.textContent.trim(),
					).toBe(preceding),
				).toThrow('to be')
			} finally {
				previous.after(column)
			}
		}
	})

	it('places each Tailwind specimen in the copy order with its caption title', () => {
		const section = requireValue(SECTIONS.find((entry) => entry.id === TAILWIND_SECTION))
		const element = createSection(document, section, FAMILIES)
		const expected = [
			"Bootstrap card on Tailwind's reset",
			'Bare heading beside a heading class',
			'Bare image and list',
			'Bare inline code and small text',
			'Hidden attribute with a display utility',
			'Icon in a Bootstrap button',
			'Image in a Bootstrap figure',
			'Bootstrap modal and offcanvas titles',
			'Link in a Bootstrap alert',
			'Bootstrap pagination list',
			'Bootstrap table with bare cells',
			'Bootstrap checkbox',
			'Collapse, a name both systems declare',
			'Container, a name both systems declare',
			'Tailwind padding on a Bootstrap button',
			'Tailwind grid in a card body',
			'Tailwind variant at the md breakpoint',
			'Arbitrary margin value',
			'Tailwind color, ring, shadow, and size',
			'Tailwind dividers and vertical spacing',
			'Shared spacing, border, and radius',
			'Border width without a border style',
			'Pill radius beside rounded-full',
			'Responsive alignment at the md breakpoint',
			'Primary button, page link, and focus ring',
			'Primary table colors',
			'Radius and shadow scales',
			'Mapped sm breakpoint',
		]
		expect(
			Array.from(element.querySelectorAll('figure.card > figcaption > span:first-child'), (title) =>
				title.textContent.trim(),
			),
		).toStrictEqual(expected)
		const columns = Array.from(element.querySelectorAll(':scope > .row > div'))
		requireValue(columns[0]).before(requireValue(columns[1]))
		expect(
			Array.from(element.querySelectorAll('figure.card > figcaption > span:first-child'), (title) =>
				title.textContent.trim(),
			),
		).not.toStrictEqual(expected)
	})

	it('keeps chrome classes off every replaced name', () => {
		const elements = SECTIONS.map((section) => createSection(document, section, FAMILIES))
		const figures = elements.flatMap((element) =>
			Array.from(element.querySelectorAll('figure.card[aria-labelledby]')),
		)
		expect(figures.length).toBeGreaterThan(0)
		const chrome = figures.flatMap((figure) => [
			figure,
			requireValue(figure.parentElement),
			...figure.querySelectorAll(':scope > .card-body'),
		])
		for (const name of new Set(['h-100', 'rounded', 'border', 'gap-3', ...PERCENTAGE_NAMES])) {
			const population =
				name === 'gap-3' || (name !== 'h-100' && PERCENTAGE_NAMES.includes(name))
					? figures.flatMap((figure) => Array.from(figure.querySelectorAll(':scope > .card-body')))
					: chrome
			expect(population.filter((element) => element.classList.contains(name))).toStrictEqual([])
			const planted = requireValue(population[0])
			planted.classList.add(name)
			try {
				expect(() =>
					expect(population.filter((element) => element.classList.contains(name))).toStrictEqual(
						[],
					),
				).toThrow('to strictly equal')
			} finally {
				planted.classList.remove(name)
			}
			expect(population.filter((element) => element.classList.contains(name))).toStrictEqual([])
		}
	})

	it('reports a removed owned class, a planted class, a style attribute, and a hidden element', () => {
		const display = requireValue(SECTIONS.find((section) => section.id === 'display'))
		const element = createSection(document, display, FAMILIES)
		const owned = FAMILIES.get(requireValue(OWNERSHIP.find((owner) => owner.prefix === 'd'))) ?? []
		expect(owned.length).toBeGreaterThan(0)
		requireValue(element.querySelector('.d-md-none')).classList.remove('d-md-none')
		const planted = element.appendChild(document.createElement('div'))
		planted.className = 'veneer-planted px-8'
		planted.setAttribute('style', 'color: red')
		planted.hidden = true
		const tokens = readClasses(element)
		expect(owned.filter((name) => !tokens.has(name))).toStrictEqual(['d-md-none'])
		expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([
			'veneer-planted',
			'px-8',
		])
		expect(element.querySelectorAll('[style]')).toHaveLength(1)
		expect(element.querySelectorAll('[hidden]')).toHaveLength(1)
	})

	it('keeps every frozen-state specimen off the engine routes, and reports a planted route', () => {
		const frozen = SECTIONS.flatMap((section) => [
			...createSection(document, section, FAMILIES).querySelectorAll(FROZEN_STATES),
		])
		expect(frozen.length).toBeGreaterThan(0)
		expect(
			frozen.filter((element) => element.matches('.offcanvas, .modal')).length,
		).toBeGreaterThan(0)
		expect(
			frozen.filter(
				(element) => element.matches('.offcanvas.show') || element.querySelector(ROUTES) !== null,
			),
		).toStrictEqual([])
		const planted = requireValue(frozen.find((element) => element.matches('.modal')))
		requireValue(planted.querySelector('button')).setAttribute('data-bs-dismiss', 'modal')
		expect(planted.querySelector(ROUTES)).not.toBeNull()
	})

	it('admits the icon tokens the icon templates name, and no other bi- token', () => {
		expect([...ICON_TOKENS].sort()).toStrictEqual(
			['bi', ...Object.keys(ICONS).map((name) => `bi-${name}`)].sort(),
		)
		expect(ADMITTED.has('bi-house')).toBe(true)
		expect(ADMITTED.has('bi-veneer-absent')).toBe(false)
	})
})
