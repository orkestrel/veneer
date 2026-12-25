import { requireValue } from '@orkestrel/test'
import { readClasses } from '@orkestrel/test/browser'
import {
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	VENEER_SPLITTER_EVENTS,
	UNDECLARED_CLASS_NAMES,
} from '@src/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { FRAGMENTS, OWNERSHIP, SECTIONS } from '../../../../app/browser/constants.js'
import { createSection } from '../../../../app/browser/factories.js'
import { collectFamilies, collectNames } from '../../../../app/browser/helpers.js'
import { ICONS } from '../../../../app/browser/templates.js'
import { renderCatalogSection, readTableCells } from '../../../setupBrowser.js'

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
