import engineSource from '../../fixtures/bootstrap/engine.json?raw'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import {
	DIALOG_STATUS,
	ENGINE_ROWS,
	ENGINE_SECTION,
	FACES,
	FRAGMENTS,
	GROUPS,
	OWNERSHIP,
	SECTIONS,
	TAILWIND_CLASSES,
	THEMES,
	TITLE,
} from '../../../app/browser/constants.js'
import { collectFamilies, matchOwner } from '../../../app/browser/helpers.js'
import { collectLeaves, isEngineRecord } from '../../setup.js'

const REGISTRY: readonly string[] = collectLeaves(CLASS_NAMES.bootstrap).map(([, name]) => name)
const REGISTERED: ReadonlySet<string> = new Set(REGISTRY)

describe('OWNERSHIP', () => {
	it('routes every registry leaf to a first-matching row', () => {
		expect(REGISTRY).toHaveLength(2025)
		expect(REGISTRY.filter((name) => matchOwner(name, OWNERSHIP) === undefined)).toStrictEqual([])
		expect(
			[...REGISTRY, 'veneer-unknown'].filter((name) => matchOwner(name, OWNERSHIP) === undefined),
		).toStrictEqual(['veneer-unknown'])
	})

	it('gives every row at least one leaf it wins', () => {
		expect(
			[...collectFamilies(REGISTRY, OWNERSHIP)]
				.filter(([, names]) => names.length === 0)
				.map(([owner]) => owner.prefix),
		).toStrictEqual([])
		const planted = [
			...OWNERSHIP,
			{ prefix: 'veneer-dead', section: 'buttons' },
			{ prefix: 'btn', section: 'card' },
		]
		expect(
			[...collectFamilies(REGISTRY, planted)]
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

	it('places every section in a declared group, every group holding one at least', () => {
		const groups = GROUPS.map((group) => group.id)
		expect(SECTIONS.filter((section) => !groups.includes(section.group))).toStrictEqual([])
		expect(groups.filter((id) => !SECTIONS.some((section) => section.group === id))).toStrictEqual(
			[],
		)
		expect(new Set(groups).size).toBe(groups.length)
		expect(GROUPS.map((group) => group.title)).toStrictEqual([
			'Layout',
			'Content',
			'Forms',
			'Components',
			'Helpers',
			'Utilities',
			'Engine states',
			'Interactions',
			'Bootstrap with Tailwind',
		])
		const titles = new Set(SECTIONS.map((section) => section.title))
		expect(GROUPS.filter((group) => titles.has(group.title))).toStrictEqual([])
	})

	it('routes no registry class to a section of the interactions group', () => {
		const live = SECTIONS.filter((section) => section.group === 'interactions').map(
			(section) => section.id,
		)
		expect(live).toStrictEqual(['live-components'])
		expect(Object.hasOwn(FRAGMENTS, 'live-components')).toBe(true)
		expect(OWNERSHIP.filter((owner) => live.includes(owner.section))).toStrictEqual([])
	})

	it('lists sections group by group, in group order', () => {
		const order = SECTIONS.map((section) => GROUPS.findIndex((group) => group.id === section.group))
		expect(order).toStrictEqual([...order].sort((left, right) => left - right))
	})

	it('reads fragments only for sections that own no matrix row', () => {
		const matrix = new Set(
			OWNERSHIP.filter((owner) => owner.template !== undefined).map((owner) => owner.section),
		)
		const keys = Object.keys(FRAGMENTS)
		expect(
			[keys, [...keys, 'display', 'veneer-stray']].map((candidates) =>
				candidates.filter(
					(key) => matrix.has(key) || !SECTIONS.some((section) => section.id === key),
				),
			),
		).toStrictEqual([[], ['display', 'veneer-stray']])
	})
})

describe('TAILWIND_CLASSES', () => {
	it('is sorted, unique, and disjoint from the registry', () => {
		expect(TAILWIND_CLASSES).toStrictEqual([...new Set(TAILWIND_CLASSES)].sort())
		expect(TAILWIND_CLASSES.filter((name) => REGISTERED.has(name))).toStrictEqual([])
		expect([...TAILWIND_CLASSES, 'btn'].filter((name) => REGISTERED.has(name))).toStrictEqual([
			'btn',
		])
		expect(TAILWIND_CLASSES).toEqual(expect.arrayContaining(['px-8', 'md:flex', 'mt-[1rem]']))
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
		expect(unstyled.filter((name) => !lead.includes(name))).toStrictEqual([])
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
		])
		const ids = new Set(SECTIONS.map((section) => section.id))
		expect(ENGINE_ROWS.flatMap((row) => row.sections).filter((id) => !ids.has(id))).toStrictEqual(
			[],
		)
	})
})

describe('choices', () => {
	it('labels the stylesheet and color-mode buttons and titles the page', () => {
		expect(FACES).toStrictEqual([
			{ value: 'bootstrap', label: 'Bootstrap only' },
			{ value: 'tailwindcss', label: 'Bootstrap with Tailwind' },
		])
		expect(THEMES).toStrictEqual([
			{ value: 'light', label: 'Light' },
			{ value: 'dark', label: 'Dark' },
		])
		expect(TITLE).toBe('Veneer showcase')
		expect(DIALOG_STATUS).toStrictEqual({ open: 'Dialog is open.', close: 'Dialog is closed.' })
		expect(Object.isFrozen(DIALOG_STATUS)).toBe(true)
	})
})
