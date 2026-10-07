import { requireValue } from '@orkestrel/test'
import { readClasses } from '@orkestrel/test/browser'
import { UNDECLARED_CLASS_NAMES } from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { FRAGMENTS, OWNERSHIP, SECTIONS } from '../../../../app/browser/constants.js'
import { createSection } from '../../../../app/browser/factories.js'
import { collectFamilies, collectNames } from '../../../../app/browser/helpers.js'
import { ICONS } from '../../../../app/browser/templates.js'

const REGISTRY: readonly string[] = collectNames(CLASS_NAMES.bootstrap)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)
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
	it.each(SECTIONS.map((section) => [section.title, section] as const))(
		'%s shows every class it owns and only admitted classes',
		(_title, section) => {
			const owned = [...FAMILIES]
				.filter(([owner]) => owner.section === section.id)
				.flatMap(([, names]) => names)
			expect(owned.length > 0).toBe(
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
			expect(owned.filter((name) => !tokens.has(name))).toStrictEqual([])
			expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([])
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
			expect(element.querySelectorAll('[hidden]')).toHaveLength(0)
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
