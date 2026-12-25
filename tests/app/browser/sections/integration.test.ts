import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { readClasses, readRootToken, readStyle, sendTouch } from '@orkestrel/test/browser'
import {
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	VENEER_SPLITTER_EVENTS,
	UNDECLARED_CLASS_NAMES,
} from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { FRAGMENTS, OWNERSHIP, SECTIONS } from '../../../../app/browser/constants.js'
import { createSection } from '../../../../app/browser/factories.js'
import { collectFamilies, collectNames } from '../../../../app/browser/helpers.js'
import { ICONS } from '../../../../app/browser/templates.js'
import {
	buildShowcase,
	enterShowcaseRegion,
	readTableCells,
	renderCatalogSection,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const REGISTRY: readonly string[] = collectNames(CLASS_NAMES)
const FAMILIES = collectFamilies(REGISTRY, OWNERSHIP)

const ICON_TOKENS: ReadonlySet<string> = new Set(
	Object.values(ICONS).flatMap((markup) => {
		const template = document.createElement('template')
		template.innerHTML = markup
		return [...readClasses(template.content)]
	}),
)
// The engine reads `slide` from a carousel host's markup and writes `modal-open` to the body and
// `hide` to a closed toast, and no sheet rule declares any of the three.
const ADMITTED: ReadonlySet<string> = new Set([
	...REGISTRY,
	...ICON_TOKENS,
	UNDECLARED_CLASS_NAMES.slide,
	UNDECLARED_CLASS_NAMES.modal.open,
	UNDECLARED_CLASS_NAMES.hide,
])
// The Combobox host ships its text input hidden so the select stands as the field until the
// engine reveals the input; no other element of a section is hidden.
const PROGRESSIVE_INPUT = '[data-vn-combobox] > input[type="text"]'
const UNADMITTED_HIDDEN = `[hidden]:not(${PROGRESSIVE_INPUT})`
// The Combobox hosts each section holds: its own searchable, grouped, and avatar figures, and the
// Clear button's combobox figure.
const COMBOBOX_SECTIONS: ReadonlyMap<string, number> = new Map([
	['combobox', 3],
	['clear-button', 1],
])

describe('section census', () => {
	it.each(SECTIONS.map((section) => [section.title, section] as const))(
		'shows every owned class and only admitted classes in %s',
		(_title, section) => {
			const owned = [...FAMILIES]
				.filter(([owner]) => owner.section === section.id)
				.flatMap(([, names]) => names)
			expect(owned.length > 0).toBe(OWNERSHIP.some((owner) => owner.section === section.id))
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
			expect(element.querySelectorAll(UNADMITTED_HIDDEN)).toHaveLength(0)
			expect(element.querySelectorAll(`${PROGRESSIVE_INPUT}[hidden]`)).toHaveLength(
				COMBOBOX_SECTIONS.get(section.id) ?? 0,
			)
		},
	)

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
		const host = element.appendChild(document.createElement('div'))
		host.setAttribute('data-vn-combobox', '')
		const progressive = host.appendChild(document.createElement('input'))
		progressive.type = 'text'
		progressive.hidden = true
		const stray = element.appendChild(document.createElement('input'))
		stray.type = 'text'
		stray.hidden = true
		const tokens = readClasses(element)
		expect(owned.filter((name) => !tokens.has(name))).toStrictEqual(['d-md-none'])
		expect([...tokens].filter((token) => !ADMITTED.has(token))).toStrictEqual([
			'veneer-planted',
			'px-8',
		])
		expect(element.querySelectorAll('[style]')).toHaveLength(1)
		expect([...element.querySelectorAll(UNADMITTED_HIDDEN)]).toStrictEqual([planted, stray])
		expect([...element.querySelectorAll(`${PROGRESSIVE_INPUT}[hidden]`)]).toStrictEqual([
			progressive,
		])
	})

	it.each([
		['Splitter', 'splitter', '#splitter-events', VENEER_SPLITTER_EVENTS],
		[
			'File drop',
			'file-drop',
			'#file-drop-events',
			{ ...VENEER_INTAKE_EVENTS, ...VENEER_ATTACH_EVENTS },
		],
	] as const)('lists every %s event in the order of its map', (_title, id, selector, events) => {
		const element = renderCatalogSection(id, createSection, SECTIONS, FAMILIES)
		const rows = readTableCells(element, selector)
		expect(rows.map((row) => row[0])).toStrictEqual(Object.values(events))
		expect(rows.every((row) => row[2] === 'Yes' || row[2] === 'No')).toBe(true)
	})
})

describe('section specimens', () => {
	afterEach(() => resetShowcase(VIEWPORT))

	it('lands each stage of the Scrollspy list group under the sticky header in the upper half of a phone view', async () => {
		await page.viewport(390, 700)
		await buildShowcase()
		await enterShowcaseRegion('Scrollspy')
		const links = [...resolveSpecimen('List group').querySelectorAll('a.list-group-item')]
		expect(links.map((link) => link.textContent)).toStrictEqual([
			'Booked',
			'Loaded',
			'At sea',
			'Berthed',
		])
		const banner = Number.parseFloat(readRootToken(TOKEN_NAMES.veneer.sticky.size))
		expect(banner).toBeLessThan(innerHeight / 2)
		for (const link of links) {
			link.scrollIntoView({ block: 'center', behavior: 'instant' })
			await waitForPaint()
			const heading = requireValue(
				document.querySelector(`${requireValue(link.getAttribute('href'))} > h2`),
			)
			expect(heading.getBoundingClientRect().top).toBeGreaterThan(innerHeight / 2)
			await userEvent.click(link)
			await waitForCondition(
				`the ${link.textContent} heading stands under the sticky header`,
				() => Math.abs(heading.getBoundingClientRect().top - banner) <= 1,
				{ budget: 5000 },
			)
		}
	})

	it('moves a section of the Reorderable outline by a finger on its grip while the page holds its scroll', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Tree')
		const outline = requireValue(
			resolveSpecimen('Reorderable outline').querySelector('[role="tree"]'),
		)
		const [, briefing, checks] = [...outline.children]
		const grip = requireValue(briefing?.querySelector('[draggable="true"]'))
		outline.scrollIntoView({ block: 'center', behavior: 'instant' })
		await waitForPaint()
		const start = grip.getBoundingClientRect()
		const target = requireValue(checks).getBoundingClientRect()
		const x = start.width / 2
		const y = start.height / 2
		const travel = target.top + target.height * 0.75 - (start.top + y)
		const scroll = window.scrollY
		const cancels = createRecorder<readonly [Event]>()
		document.addEventListener('pointercancel', cancels.handler)
		try {
			await sendTouch('touchStart', grip, { x, y })
			for (const step of [0.25, 0.5, 0.75, 1])
				await sendTouch('touchMove', grip, { x, y: y + travel * step })
			await sendTouch('touchEnd')
		} finally {
			document.removeEventListener('pointercancel', cancels.handler)
		}
		await waitForPaint()
		expect([...outline.children].map((row) => row.textContent.trim())).toStrictEqual([
			'Departure',
			'Cargo checks',
			'Crew briefing',
			'At sea',
			'Watch rota',
			'Arrival',
		])
		expect(cancels.count).toBe(0)
		expect(window.scrollY).toBe(scroll)
	})

	it('stands every grip of the Reorderable outline in one column at the row end, in the box of a Sortable list grip, and leaves the press on the text to the row', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterShowcaseRegion('Sortable list')
		const model = requireValue(
			resolveSpecimen('Returns queue').querySelector('[draggable="true"]'),
		).getBoundingClientRect()
		await enterShowcaseRegion('Tree')
		const outline = requireValue(
			resolveSpecimen('Reorderable outline').querySelector('[role="tree"]'),
		)
		const rows = [...outline.children]
		outline.scrollIntoView({ block: 'center', behavior: 'instant' })
		await waitForPaint()
		const grips = rows.map((row) => requireValue(row.lastElementChild))
		expect(grips.map((grip) => grip.getAttribute('draggable'))).toStrictEqual(
			rows.map(() => 'true'),
		)
		const boxes = grips.map((grip) => grip.getBoundingClientRect())
		expect(boxes.map(({ width, height }) => [width, height])).toStrictEqual(
			rows.map(() => [model.width, model.height]),
		)
		expect(new Set(boxes.map(({ right }) => right)).size).toBe(1)
		// The grip alone sets the row's height, as it does in a Sortable list row.
		for (const row of rows) {
			const frame = ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']
				.map((property) => Number.parseFloat(readStyle(row, property)))
				.reduce((sum, length) => sum + length, 0)
			expect(row.getBoundingClientRect().height).toBeCloseTo(model.height + frame, 1)
		}
		const row = requireValue(rows[4])
		const text = document.createRange()
		text.selectNodeContents(
			requireValue([...row.childNodes].find((node) => node.textContent?.trim() === 'Watch rota')),
		)
		const place = text.getBoundingClientRect()
		const box = row.getBoundingClientRect()
		await userEvent.click(row, {
			position: {
				x: place.left - box.left + place.width / 2,
				y: place.top - box.top + place.height / 2,
			},
		})
		expect(row.hasAttribute(ATTRIBUTE_NAMES.veneer.tree.active)).toBe(true)
		expect(document.activeElement).toBe(row)
	})

	it('gives every row of each Theme colors lane of the Sortable list the role its drag class names', () => {
		const element = renderCatalogSection('sortable-list', createSection, SECTIONS, FAMILIES)
		const figure = requireValue(element.querySelector('[aria-labelledby="sortable-roles-title"]'))
		const lanes = [...figure.querySelectorAll('ul')].map((lane) => [
			Object.entries(CLASS_NAMES.veneer.modifiers.drag).flatMap(([role, name]) =>
				lane.classList.contains(name) ? [role] : [],
			),
			[...lane.children].map((row) =>
				Object.entries(CLASS_NAMES.bootstrap.components.list.group.item).flatMap(([role, name]) =>
					role !== 'base' && row.classList.contains(name) ? [role] : [],
				),
			),
		])
		expect(lanes).toStrictEqual(
			['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'].map(
				(role) => [[role], [[role], [role]]],
			),
		)
	})
})
