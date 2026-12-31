import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import { attempt } from '@orkestrel/contract'
import styles from '../../../dist/src/styles/index.css?raw'
import type {
	VeneerListboxInterface,
	VeneerListboxSelection,
	VeneerListboxState,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { HIGHLIGHT_NAMES } from '@src/core'
import {
	VENEER_LISTBOX_STATUS_DELAY,
	VeneerListbox,
	isHTMLElement,
	readListboxAnatomy,
	readListboxOption,
} from '@src/browser'
import { page, userEvent } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
	COMPONENT_WAIT,
	readHighlightText,
	readListboxOptions,
	readListboxState,
	renderListboxFixture,
} from '../../setupBrowser.js'
import {
	adoptSheet,
	createKeyboardEvent,
	readAccessibilityNode,
	readProtocolPoint,
	sendProtocol,
} from '@orkestrel/test/browser'

const sheets: Array<{ release(): void }> = []
const DOORS = [
	{ door: 'ArrowDown', open: () => userEvent.keyboard('{ArrowDown}') },
	{ door: 'ArrowUp', open: () => userEvent.keyboard('{ArrowUp}') },
	{ door: 'Alt+ArrowDown', open: () => userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}') },
	{ door: 'expand', open: (listbox: VeneerListbox) => listbox.show() },
]

// Each row writes hidden on an option as an author does.
const HIDDEN_WRITES: ReadonlyArray<{
	readonly write: string
	readonly apply: (option: HTMLElement) => void
}> = [
	{ write: 'attribute', apply: (option) => option.setAttribute('hidden', '') },
	{
		write: 'property',
		apply: (option) => {
			option.hidden = true
		},
	},
]

describe('Listbox', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap), adoptSheet(styles))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it.each([
		{ event: 'collapse', act: (listbox: VeneerListboxInterface) => void listbox.hide() },
		{ event: 'blur', act: ({ input }: VeneerListboxInterface) => input.blur() },
	])('clears an option made active before the list opens on $event', ({ act }) => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			listbox.filter('gd')
			expect(listbox.activate(requireValue(fixture.options[1]))).toBe(true)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).not.toStrictEqual([])
			act(listbox)
			expect(listbox.current).toBeUndefined()
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual([])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([true, false])(
		'commits nothing and keeps the list on an Enter another listener prevented: popup=%s',
		(popup) => {
			const fixture = renderListboxFixture({ popup })
			const commits = createRecorder<readonly [HTMLElement, string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: commits.handler,
			})
			const stop = new AbortController()
			const option = requireValue(fixture.options[1])
			try {
				listbox.show()
				listbox.activate(option)
				window.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
				expect(commits.count).toBe(0)
				expect(listbox.shown).toBe(true)
				expect(listbox.current).toBe(option)
				stop.abort()
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
				expect(commits.calls).toStrictEqual([[option, 'keyboard']])
			} finally {
				stop.abort()
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each([
		{ key: 'ArrowDown' },
		{ key: 'ArrowUp' },
		{ key: 'ArrowUp', altKey: true },
		{ key: 'Home' },
		{ key: 'End' },
		{ key: 'Tab' },
		{ key: 'Escape' },
	])('keeps a shown list and commits nothing on a key another listener prevented: %o', (press) => {
		const fixture = renderListboxFixture()
		const commits = createRecorder<readonly [HTMLElement, string]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: commits.handler,
		})
		const stop = new AbortController()
		const option = requireValue(fixture.options[1])
		try {
			listbox.show()
			listbox.activate(option)
			window.addEventListener('keydown', (event) => event.preventDefault(), {
				capture: true,
				signal: stop.signal,
			})
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', press))
			expect([listbox.shown, listbox.current === option, commits.count]).toEqual([true, true, 0])
			stop.abort()
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', press))
			expect([listbox.shown, listbox.current === option, commits.count]).not.toEqual([
				true,
				true,
				0,
			])
		} finally {
			stop.abort()
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('opens with no option active on Alt+ArrowDown under automatic activation', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(listbox.shown).toBe(true)
			expect(listbox.current).toBeUndefined()
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('closes when the author empties the shown list', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			expect(listbox.show()).toBe(true)
			fixture.listbox.replaceChildren()
			await Promise.resolve()
			expect(listbox.shown).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each(['hidden', 'aria-disabled'])(
		'clears the active option when the author writes %s on it',
		async (name) => {
			const fixture = renderListboxFixture()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: () => undefined,
			})
			const option = requireValue(fixture.options[1])
			try {
				fixture.input.focus()
				listbox.show()
				expect(listbox.activate(option)).toBe(true)
				option.setAttribute(name, 'true')
				await Promise.resolve()
				expect(listbox.current).toBeUndefined()
				expect(listbox.shown).toBe(true)
				listbox.destroy()
				expect(option.getAttribute(name)).toBe('true')
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('clears the active descendant after option replacement and retains the expanded author hook', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			listbox.show()
			listbox.next()
			expect(fixture.host.hasAttribute('data-vn-shown')).toBe(true)
			expect(listbox.current).toBeDefined()
			fixture.listbox.replaceChildren()
			await waitForCondition('removed active option cleared', () => listbox.current === undefined)
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			const reading = await readAccessibilityNode(fixture.input)
			expect(reading.properties.activedescendant).toBeUndefined()
			listbox.hide()
			expect(fixture.host.hasAttribute('data-vn-shown')).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('projects the combobox contract on the input and restores every authored attribute on destroy', () => {
		const fixture = renderListboxFixture()
		const authored = requireValue(fixture.options[1])
		authored.id = 'authored-gdynia'
		fixture.input.setAttribute('spellcheck', 'true')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(listbox.element).toBe(fixture.host)
			expect(listbox.input).toBe(fixture.input)
			expect(listbox.frame).toBe(fixture.frame)
			expect(listbox.listbox).toBe(fixture.listbox)
			expect(fixture.listbox.id).toMatch(/^vn-listbox-\d+$/u)
			expect(
				['role', 'aria-autocomplete', 'aria-controls', 'aria-expanded'].map((name) =>
					fixture.input.getAttribute(name),
				),
			).toEqual(['combobox', 'list', fixture.listbox.id, 'false'])
			expect(
				['autocomplete', 'spellcheck', 'autocapitalize', 'enterkeyhint', 'inputmode'].map((name) =>
					fixture.input.getAttribute(name),
				),
			).toEqual(['off', 'true', null, null, null])
			const output = requireValue(fixture.host.querySelector('output'))
			expect(output.className).toBe('visually-hidden')
			expect([output.getAttribute('aria-live'), output.getAttribute('aria-atomic')]).toEqual([
				'polite',
				'true',
			])
			expect(listbox.filter('g')).toBe(6)
			for (const option of fixture.options.slice(0, 3)) listbox.activate(option)
			expect(fixture.options.map(({ id }) => id).filter(Boolean)).toEqual([
				expect.stringMatching(new RegExp(`^${fixture.listbox.id}-\\d+$`, 'u')),
				'authored-gdynia',
			])
			expect(listbox.current).toBe(authored)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe('authored-gdynia')
			fixture.input.setAttribute('aria-controls', 'author-list')
			listbox.destroy()
			expect(listbox.destroyed).toBe(true)
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			expect(
				['role', 'aria-autocomplete', 'aria-controls', 'aria-expanded', 'spellcheck'].map((name) =>
					fixture.input.getAttribute(name),
				),
			).toEqual([null, null, 'author-list', null, 'true'])
			expect(fixture.listbox.hasAttribute('id')).toBe(false)
			expect(fixture.options.map(({ id }) => id).filter(Boolean)).toEqual(['authored-gdynia'])
			expect(fixture.options.some((option) => option.hidden)).toBe(false)
			expect(output.isConnected).toBe(false)
			expect(listbox.filter('kiel')).toBe(0)
			expect(fixture.options.some((option) => option.hidden)).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('filters options and emptied groups by folded tokens and shows the empty row only when nothing matches', () => {
		const fixture = renderListboxFixture({ groups: true, empty: true })
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		const groups = Array.from(fixture.listbox.querySelectorAll<HTMLElement>('[role="group"]'))
		const empty = requireValue(fixture.empty)
		try {
			expect(listbox.filter('HAM')).toBe(1)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Hamburg'])
			expect(groups.map(({ hidden }) => hidden)).toEqual([true, false])
			expect(empty.hidden).toBe(true)
			expect(listbox.filter('klaip')).toBe(1)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Klaipėda'])
			expect(groups.map(({ hidden }) => hidden)).toEqual([false, true])
			expect(listbox.filter('baltic')).toBe(0)
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(groups.map(({ hidden }) => hidden)).toEqual([true, true])
			expect(empty.hidden).toBe(false)
			expect(listbox.filter('  ')).toBe(16)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
			expect(groups.map(({ hidden }) => hidden)).toEqual([false, false])
			expect(empty.hidden).toBe(true)
			requireValue(fixture.options[11]).setAttribute('aria-disabled', 'true')
			expect(listbox.filter('burg')).toBe(0)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Hamburg'])
			expect(empty.hidden).toBe(true)
			expect(listbox.count).toBe(0)
			const late = document.createElement('div')
			late.setAttribute('role', 'option')
			late.textContent = 'Hamburg Waltershof'
			requireValue(groups[1]).append(late)
			expect(listbox.filter('burg w')).toBe(1)
			expect(late.hidden).toBe(false)
			expect(Array.from(fixture.listbox.querySelectorAll('[role="option"]'))).toEqual([
				...fixture.options,
				late,
			])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each(['', 'Port'])(
		'filters "%s" without reading an unused throwing text node',
		async (query) => {
			const fixture = renderListboxFixture()
			const option = requireValue(fixture.options[0])
			const first = document.createTextNode('Port')
			const trailing = document.createTextNode(' terminal')
			option.replaceChildren(first, trailing, document.createTextNode(' berth'))
			fixture.listbox.replaceChildren(option)
			Object.defineProperty(query === '' ? first : trailing, 'textContent', {
				get() {
					throw new TypeError('Unused text node')
				},
			})
			const descriptions = createRecorder<readonly [number, string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: true,
				describe: (count, text) => {
					descriptions.handler(count, text)
					return 'ready'
				},
				select: () => undefined,
			})
			try {
				expect(option.textContent).toBe('Port terminal berth')
				expect(listbox.filter(query)).toBe(1)
				expect(listbox.count).toBe(1)
				expect(listbox.current).toBe(option)
				expect(option.getAttribute('aria-selected')).toBe('true')
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
				expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(query === '' ? [] : ['Port'])
				const output = requireValue(fixture.host.querySelector('output'))
				await waitForCondition('the filter status settles', () => output.textContent === 'ready')
				expect(descriptions.calls).toEqual([[1, query]])
				expect(() => listbox.filter(query === '' ? 'Port' : 'terminal')).toThrow(TypeError)
				expect(option.hasAttribute('hidden')).toBe(false)
				expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual([])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('paints disjoint matches across nested and empty text nodes', () => {
		const fixture = renderListboxFixture()
		const option = requireValue(fixture.options[0])
		const first = document.createTextNode('Po')
		const label = document.createElement('strong')
		label.textContent = 'rt'
		option.replaceChildren(
			first,
			label,
			document.createTextNode(' ter'),
			document.createTextNode(''),
		)
		option.append(document.createTextNode('minal be'), document.createTextNode('rth'))
		fixture.listbox.replaceChildren(option)
		Object.defineProperty(first, 'textContent', { get: () => first.data })
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(listbox.filter('ort terminal berth')).toBe(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['berth', 'ort', 'terminal'])
			expect(listbox.filter('p o')).toBe(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Po'])
			expect(listbox.filter('unmatched')).toBe(0)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual([])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('hides the empty row for a match whose own hidden getter excludes the candidate', () => {
		const fixture = renderListboxFixture({ empty: true })
		const option = requireValue(fixture.options[0])
		const empty = requireValue(fixture.empty)
		option.textContent = 'Port'
		fixture.listbox.replaceChildren(option)
		Object.defineProperty(option, 'hidden', { get: () => true })
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
		})
		try {
			fixture.input.value = 'Port'
			expect(listbox.filter('Port')).toBe(0)
			expect(option.hasAttribute('hidden')).toBe(false)
			expect(option.hidden).toBe(true)
			expect(listbox.count).toBe(0)
			expect(listbox.current).toBeUndefined()
			expect(empty.hidden).toBe(true)
			expect(listbox.show()).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('leaves an author-hidden option out of matching, paint, counts, traversal, activation, and the empty row under every query, and hidden after destroy', async () => {
		const fixture = renderListboxFixture({ empty: true })
		const gdynia = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdynia'))
		const gdansk = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdańsk'))
		gdynia.hidden = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk'])
			expect(gdynia.hidden).toBe(true)
			expect(listbox.count).toBe(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Gd'])
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.current).toBe(gdansk)
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.current).toBe(gdansk)
			await userEvent.keyboard('{ArrowUp}')
			expect(listbox.current).toBe(gdansk)
			expect(listbox.activate(gdynia)).toBe(false)
			await userEvent.keyboard('{Backspace}{Backspace}gdy')
			expect(listbox.count).toBe(0)
			expect(fixture.empty?.hidden).toBe(false)
			await userEvent.keyboard('{Backspace}{Backspace}{Backspace}')
			expect(gdynia.hidden).toBe(true)
			expect(listbox.count).toBe(fixture.options.length - 1)
			listbox.destroy()
			expect(fixture.options.filter((option) => option.hidden)).toEqual([gdynia])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps an author-hidden group hidden and its options out of the candidates without writing on them, and includes them once the author shows the group', async () => {
		const fixture = renderListboxFixture({ groups: true })
		const north = requireValue(
			Array.from(fixture.listbox.querySelectorAll<HTMLElement>('[role="group"]'))[1],
		)
		north.hidden = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			// "r" matches Rīga, Göteborg, Århus, Aalborg, Hamburg, Bremerhaven, Rotterdam, and Antwerp.
			await userEvent.keyboard('r')
			expect(north.hidden).toBe(true)
			expect(listbox.count).toBe(1)
			expect(readListboxOptions(fixture.listbox)).toContain('Rīga')
			expect(
				Array.from(north.querySelectorAll('[role="option"]')).some((option) =>
					option.hasAttribute('hidden'),
				),
			).toBe(false)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['R'])
			north.hidden = false
			await userEvent.keyboard('{Backspace}r')
			expect(listbox.count).toBe(8)
			listbox.destroy()
			expect(north.hidden).toBe(false)
			expect(fixture.options.some((option) => option.hasAttribute('hidden'))).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('returns query-hidden options while the author-hidden one stays, and includes it again after the author shows it', async () => {
		const fixture = renderListboxFixture()
		const gdynia = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdynia'))
		const gdansk = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdańsk'))
		gdynia.hidden = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			await userEvent.keyboard('szcz')
			expect(gdansk.hidden).toBe(true)
			await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}gd')
			expect(gdansk.hidden).toBe(false)
			expect(gdynia.hidden).toBe(true)
			gdynia.hidden = false
			await userEvent.keyboard('{Backspace}d')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(listbox.count).toBe(2)
			listbox.destroy()
			expect(gdynia.hidden).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each(HIDDEN_WRITES)(
		'hands a query-hidden option to the author on a same-value $write write of hidden',
		async ({ apply }) => {
			const fixture = renderListboxFixture()
			const gdynia = requireValue(
				fixture.options.find(({ textContent }) => textContent === 'Gdynia'),
			)
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: () => undefined,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('szcz')
				expect(gdynia.hidden).toBe(true)
				apply(gdynia)
				await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}gd')
				expect(gdynia.hidden).toBe(true)
				expect(listbox.count).toBe(1)
				listbox.destroy()
				expect(gdynia.hidden).toBe(true)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('leaves a same-value author write of hidden made just before destroy as the author set it', async () => {
		const fixture = renderListboxFixture()
		const gdynia = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdynia'))
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			await userEvent.keyboard('szcz')
			expect(gdynia.hidden).toBe(true)
			gdynia.setAttribute('hidden', '')
			listbox.destroy()
			expect(gdynia.hidden).toBe(true)
			expect(fixture.options.filter((option) => option.hidden)).toEqual([gdynia])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('reads a same-value author write of hidden between two filters in one task', () => {
		const fixture = renderListboxFixture()
		const gdynia = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdynia'))
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			listbox.filter('szcz')
			expect(gdynia.hidden).toBe(true)
			gdynia.setAttribute('hidden', '')
			expect(listbox.filter('gd')).toBe(1)
			expect(gdynia.hidden).toBe(true)
			expect(listbox.count).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('opens no list when every match sits in an author-hidden group and no empty row exists', () => {
		const fixture = renderListboxFixture({ groups: true })
		const north = requireValue(
			Array.from(fixture.listbox.querySelectorAll<HTMLElement>('[role="group"]'))[1],
		)
		north.hidden = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			fixture.input.value = 'hamb'
			expect(listbox.show()).toBe(false)
			expect(listbox.shown).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			// The control: a match outside the hidden group opens the list.
			fixture.input.value = 'kiel'
			expect(listbox.show()).toBe(true)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('counts and activates options under a listbox element the author hid, which conceals none of them', async () => {
		const fixture = renderListboxFixture()
		const gdansk = requireValue(fixture.options.find(({ textContent }) => textContent === 'Gdańsk'))
		fixture.listbox.hidden = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			expect(listbox.count).toBe(2)
			expect(listbox.activate(gdansk)).toBe(true)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([true, false])(
		'clears an invalid active option on collapsed refresh with automatic %s',
		async (automatic) => {
			const fixture = renderListboxFixture()
			const active = requireValue(fixture.options[1])
			const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic,
				select: selections.handler,
			})
			try {
				fixture.input.value = 'gd'
				expect(listbox.filter('gd')).toBe(2)
				expect(listbox.activate(active)).toBe(true)
				expect(listbox.shown).toBe(false)
				expect(active.getAttribute('aria-selected')).toBe('true')
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(active.id)
				active.setAttribute('aria-disabled', 'true')
				active.textContent = 'Lisbon'
				await waitForCondition(
					'the collapsed refresh clears the invalid active option',
					() => listbox.current === undefined,
				)
				expect(active.hidden).toBe(true)
				expect(active.hasAttribute('aria-selected')).toBe(false)
				expect(active.hasAttribute('data-vn-current')).toBe(false)
				expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk'])
				expect(readListboxOptions(fixture.listbox, '[data-vn-current]')).toEqual([])
				expect(fixture.options.some((option) => option.hasAttribute('aria-selected'))).toBe(false)
				expect(listbox.count).toBe(1)
				expect([listbox.shown, ...readListboxState(fixture)]).toEqual([
					false,
					false,
					'false',
					false,
				])
				expect(fixture.input.value).toBe('gd')
				expect(selections.count).toBe(0)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('keeps the first visible option active under automatic selection and none otherwise', async () => {
		for (const automatic of [true, false]) {
			const fixture = renderListboxFixture()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic,
				select: () => undefined,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('g')
				expect(listbox.shown).toBe(true)
				expect(listbox.current?.textContent).toBe(automatic ? 'Gdańsk' : undefined)
				await userEvent.keyboard('o')
				expect(listbox.current?.textContent).toBe(automatic ? 'Göteborg' : undefined)
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(
					automatic ? requireValue(listbox.current).id : null,
				)
				expect(
					fixture.options
						.filter((option) => option.getAttribute('aria-selected') === 'true')
						.map(({ textContent }) => textContent),
				).toEqual(automatic ? ['Göteborg'] : [])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
	})

	it('keeps the active option through a mutation refresh while it remains a candidate', async () => {
		for (const automatic of [true, false]) {
			const fixture = renderListboxFixture()
			const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic,
				select: selections.handler,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('gd')
				const active = requireValue(fixture.options[1])
				expect(listbox.activate(active)).toBe(true)
				const unmatched = document.createElement('div')
				unmatched.setAttribute('role', 'option')
				unmatched.textContent = 'Lisbon'
				fixture.listbox.append(unmatched)
				await waitForCondition(
					'the mutation refresh filters the added option',
					() => unmatched.hidden === true,
				)
				expect(listbox.current).toBe(active)
				expect(active.getAttribute('aria-selected')).toBe('true')
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(active.id)
				expect(readListboxOptions(fixture.listbox, '[data-vn-current]')).toEqual(['Gdynia'])
				expect(fixture.input.value).toBe('gd')
				expect(listbox.shown).toBe(true)
				expect(selections.count).toBe(0)
				active.remove()
				await waitForCondition(
					'the mutation refresh clears a removed active option',
					() => listbox.current === undefined,
				)
				expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk'])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
	})

	it('moves the active option with wrapping arrows, skips hidden and disabled options, and clears it on Home and End', async () => {
		const fixture = renderListboxFixture()
		requireValue(fixture.options[5]).setAttribute('aria-disabled', 'true')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })

		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowUp}')
			expect(listbox.shown).toBe(true)
			expect(listbox.current?.textContent).toBe('Felixstowe')
			expect(fixture.frame.scrollTop).toBeGreaterThan(0)
			const last = requireValue(listbox.current).getBoundingClientRect()
			const frame = fixture.frame.getBoundingClientRect()
			expect(last.bottom).toBeLessThanOrEqual(frame.bottom)
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.current?.textContent).toBe('Gdańsk')
			expect(requireValue(listbox.current).getBoundingClientRect().top).toBeGreaterThanOrEqual(
				fixture.frame.getBoundingClientRect().top,
			)
			await userEvent.keyboard('{Escape}g')
			expect(listbox.current?.textContent).toBeUndefined()
			const seen: unknown[] = []
			for (const _ of [0, 1, 2, 3, 4, 5]) {
				await userEvent.keyboard('{ArrowDown}')
				seen.push(listbox.current?.textContent)
			}
			expect(seen).toEqual(['Gdańsk', 'Gdynia', 'Göteborg', 'Aalborg', 'Hamburg', 'Gdańsk'])
			expect(readListboxOptions(fixture.listbox, '[data-vn-current]')).toEqual(['Gdańsk'])
			await userEvent.keyboard('{ArrowUp}{ArrowUp}')
			expect(listbox.current?.textContent).toBe('Aalborg')
			expect(
				fixture.options.filter((option) => option.getAttribute('aria-selected') === 'true'),
			).toEqual([listbox.current])
			await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}')
			expect(listbox.current?.textContent).toBe('Aalborg')
			await userEvent.keyboard('{Home}')
			expect(listbox.current?.textContent).toBeUndefined()
			expect(readListboxOptions(fixture.listbox, '[data-vn-current]')).toEqual([])
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			expect(fixture.input.selectionStart).toBe(0)
			await userEvent.keyboard('{ArrowDown}{End}')
			expect(listbox.current?.textContent).toBeUndefined()
			expect(fixture.input.selectionStart).toBe(1)
			expect(listbox.shown).toBe(true)
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(listbox.shown).toBe(false)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(listbox.shown).toBe(true)
			expect(listbox.current?.textContent).toBeUndefined()
			expect(listbox.next()).toBe(true)
			expect(listbox.current?.textContent).toBe('Gdańsk')
			expect(listbox.previous()).toBe(true)
			expect(listbox.current?.textContent).toBe('Hamburg')
			expect(listbox.activate(fixture.options[5])).toBe(false)
			expect(listbox.activate(fixture.options[2])).toBe(false)
			expect(listbox.activate(fixture.options[1])).toBe(true)
			expect(listbox.activate(fixture.options[1])).toBe(false)
			expect(listbox.activate(undefined)).toBe(true)
			listbox.hide()
			expect(listbox.next()).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('reads the active option through activedescendant and selected in the accessibility tree', async () => {
		const fixture = renderListboxFixture()
		const option = requireValue(fixture.options[0])
		const before = await readAccessibilityNode(fixture.input)
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(before.role).toBe('textbox')
			expect(before.properties).not.toHaveProperty('expanded')
			const projected = await readAccessibilityNode(fixture.input)
			expect([projected.role, projected.name]).toEqual(['combobox', 'Destination port'])
			expect(projected.properties).toMatchObject({ expanded: false, autocomplete: 'list' })
			expect(projected.properties).not.toHaveProperty('activedescendant')
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			const open = await readAccessibilityNode(fixture.input)
			expect(open.properties).toMatchObject({ expanded: true, activedescendant: [option.id] })
			const selected = await readAccessibilityNode(option)
			expect([selected.role, selected.name]).toEqual(['option', 'Gdańsk'])
			expect(selected.properties).toMatchObject({ selected: true })
			const list = await readAccessibilityNode(fixture.listbox)
			expect([list.role, list.name]).toEqual(['listbox', 'Ports'])
			await userEvent.keyboard('{ArrowDown}')
			expect((await readAccessibilityNode(option)).properties).not.toMatchObject({ selected: true })
			await userEvent.keyboard('{Escape}')
			const closed = await readAccessibilityNode(fixture.input)
			expect(closed.properties).toMatchObject({ expanded: false })
			expect(closed.properties).not.toHaveProperty('activedescendant')
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('selects on a mouse click without moving focus from the input', async () => {
		const fixture = renderListboxFixture()
		const outside = document.createElement('div')
		outside.className = 'dropdown-item'
		outside.textContent = 'Outside the frame'
		document.body.prepend(outside)
		const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: selections.handler,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			const option = requireValue(fixture.options[1])
			await userEvent.click(option)
			expect(selections.calls).toEqual([[option, 'pointer']])
			expect(document.activeElement).toBe(fixture.input)
			expect(listbox.shown).toBe(true)
			const padding = readProtocolPoint(fixture.frame, { x: 4, y: 2 })
			try {
				for (const type of ['mousePressed', 'mouseReleased'])
					await sendProtocol('Input.dispatchMouseEvent', {
						type,
						...padding,
						button: 'left',
						buttons: type === 'mousePressed' ? 1 : 0,
						clickCount: 1,
					})
			} finally {
				await sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 })
			}
			expect(selections.count).toBe(1)
			expect(document.activeElement).toBe(fixture.input)
			await userEvent.click(outside)
			expect(document.activeElement).not.toBe(fixture.input)
			expect(listbox.shown).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
			outside.remove()
		}
	})

	it('ignores keys during composition and filters before the composition ends', async () => {
		const fixture = renderListboxFixture()
		const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: selections.handler,
		})
		try {
			fixture.input.focus()
			await sendProtocol('Input.imeSetComposition', {
				text: 'gd',
				selectionStart: 2,
				selectionEnd: 2,
			})
			expect(fixture.input.value).toBe('gd')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(listbox.shown).toBe(true)
			await sendProtocol('Input.insertText', { text: 'gd' })
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(listbox.next()).toBe(true)
			const enter = new KeyboardEvent('keydown', {
				key: 'Enter',
				isComposing: true,
				bubbles: true,
				cancelable: true,
			})
			fixture.input.dispatchEvent(enter)
			expect(enter.defaultPrevented).toBe(false)
			expect(selections.count).toBe(0)
			await userEvent.keyboard('{Enter}')
			expect(selections.count).toBe(1)
			await userEvent.keyboard('{Backspace}{Backspace}k')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Klaipėda', 'Kiel'])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('paints matched text through the vn-match highlight and releases only its own ranges', async () => {
		const first = renderListboxFixture()
		const second = renderListboxFixture()
		const one = new VeneerListbox(readListboxAnatomy(first.host), { select: () => undefined })
		const two = new VeneerListbox(readListboxAnatomy(second.host), { select: () => undefined })

		try {
			one.filter('gd')
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Gd', 'Gd'])
			two.filter('ie')
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Gd', 'Gd', 'ie', 'ie'])
			one.filter('dan')
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['dań', 'ie', 'ie'])
			one.filter('')
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['ie', 'ie'])
			first.input.focus()
			await userEvent.keyboard('rot')
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Rot', 'ie', 'ie'])
			await userEvent.keyboard('{Escape}')
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['ie', 'ie'])
			two.destroy()
			expect(CSS.highlights.has(HIGHLIGHT_NAMES.match)).toBe(false)
		} finally {
			one.destroy()
			two.destroy()
			first.root.remove()
			second.root.remove()
		}
	})

	it('opens the frame as a manual popover and closes it on collapse, blur, reset, focus leaving, and a hidden input', async () => {
		const fixture = renderListboxFixture({ form: true })
		const inflow = renderListboxFixture({ popup: false })
		const button = document.createElement('button')
		button.textContent = 'Next field'
		document.body.append(button)
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		const list = new VeneerListbox(readListboxAnatomy(inflow.host), { select: () => undefined })

		try {
			expect([listbox.shown, ...readListboxState(fixture)]).toEqual([false, false, 'false', false])
			expect(listbox.show()).toBe(true)
			expect([listbox.shown, ...readListboxState(fixture)]).toEqual([true, true, 'true', true])
			expect(listbox.show()).toBe(false)
			expect(listbox.hide()).toBe(true)
			expect([listbox.shown, ...readListboxState(fixture)]).toEqual([false, false, 'false', false])
			expect(listbox.hide()).toBe(false)
			fixture.input.value = 'zz'
			expect(listbox.show()).toBe(false)
			fixture.input.value = ''
			expect(list.show()).toBe(true)
			expect(inflow.frame.hasAttribute('popover')).toBe(false)
			expect(inflow.input.getAttribute('aria-expanded')).toBe('true')
			listbox.show()
			window.dispatchEvent(new Event('blur'))
			expect(listbox.shown).toBe(false)
			expect(list.shown).toBe(true)
			listbox.show()
			requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined).reset()
			expect(listbox.shown).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.shown).toBe(true)
			button.focus()
			expect(listbox.shown).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			fixture.input.style.display = 'none'
			await waitForCondition('a hidden input closes the popup', () => !listbox.shown)
			expect([listbox.shown, ...readListboxState(fixture)]).toEqual([false, false, 'false', false])
			expect(listbox.show()).toBe(false)
			fixture.input.style.display = ''
			fixture.input.disabled = true
			expect(listbox.show()).toBe(false)
			fixture.input.disabled = false
			expect(listbox.show()).toBe(true)
			fixture.root.remove()
			await waitForCondition('a removed host closes the popup', () => !listbox.shown)
		} finally {
			listbox.destroy()
			list.destroy()
			fixture.root.remove()
			inflow.root.remove()
			button.remove()
		}
	})

	it('writes the status sentence once after the input settles and never after destroy', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			describe: (count, query) => `${count} ports for ${query}`,
			select: () => undefined,
		})
		const output = requireValue(fixture.host.querySelector('output'))
		const writes = createRecorder<readonly [string]>()
		const observer = new MutationObserver(() => writes.handler(output.textContent))
		observer.observe(output, { childList: true, characterData: true, subtree: true })
		try {
			fixture.input.focus()
			const started = performance.now()
			await userEvent.keyboard('gda')
			expect(output.textContent).toBe('')
			await waitForCondition('the status sentence settles', () => output.textContent !== '')
			expect(performance.now() - started).toBeGreaterThanOrEqual(VENEER_LISTBOX_STATUS_DELAY)
			expect(output.textContent).toBe('1 ports for gda')
			await waitForDelay(VENEER_LISTBOX_STATUS_DELAY)
			expect(writes.calls.filter(([text]) => text !== '')).toEqual([['1 ports for gda']])
			await userEvent.keyboard('{Backspace}')
			listbox.destroy()
			await waitForDelay(VENEER_LISTBOX_STATUS_DELAY + 100)
			expect(output.isConnected).toBe(false)
			expect(writes.calls.filter(([text]) => text !== '')).toEqual([['1 ports for gda']])
		} finally {
			observer.disconnect()
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('releases listeners, the timer, ranges, the output, and projections', async () => {
		const fixture = renderListboxFixture()
		const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: selections.handler,
		})
		fixture.input.focus()
		await userEvent.keyboard('kl')
		expect(CSS.highlights.has(HIGHLIGHT_NAMES.match)).toBe(true)
		listbox.destroy()
		try {
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			expect(CSS.highlights.has(HIGHLIGHT_NAMES.match)).toBe(false)
			expect(fixture.host.querySelector('output')).toBeNull()
			expect(fixture.options.some((option) => option.hidden)).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('{Backspace}{Backspace}zz{ArrowDown}')
			expect(fixture.options.some((option) => option.hidden)).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			await userEvent.keyboard('{Enter}')
			fixture.frame.showPopover()
			await userEvent.click(requireValue(fixture.options[0]))
			expect(selections.count).toBe(0)
			expect(document.activeElement).not.toBe(fixture.input)
			expect(fixture.input.attributes).toHaveLength(5)
			expect(listbox.show()).toBe(false)
			expect(listbox.write('Kiel')).toBe(false)
			expect(listbox.activate(fixture.options[0])).toBe(false)
		} finally {
			fixture.root.remove()
		}
	})

	it('keeps a pinned row shown, unpainted, and uncounted under every query, beside the empty row when nothing matches', async () => {
		const fixture = renderListboxFixture({ groups: true, empty: true })
		const pinned = requireValue(fixture.options[3])
		pinned.setAttribute('data-vn-pinned', '')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		const output = requireValue(fixture.host.querySelector('output'))
		try {
			expect(listbox.count).toBe(15)
			expect(listbox.filter('gd')).toBe(2)
			expect(listbox.count).toBe(2)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia', 'Świnoujście'])
			expect(fixture.empty?.hidden).toBe(true)
			expect(listbox.filter('swin')).toBe(0)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Świnoujście'])
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual([])
			expect(fixture.empty?.hidden).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('zz')
			expect(readListboxState(fixture)).toEqual([true, 'true', true])
			expect(readListboxOptions(fixture.listbox)).toEqual(['Świnoujście'])
			await waitForCondition('the empty count settles', () => output.textContent === 'No results')
			listbox.destroy()
			expect(fixture.options.some((option) => option.hidden)).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('shows a list that holds a pinned row alone and leaves it closed when the show handler refuses', async () => {
		const gate = createRecorder<readonly [number, string]>()
		for (const shown of [true, false]) {
			const fixture = renderListboxFixture()
			requireValue(fixture.options[3]).setAttribute('data-vn-pinned', '')
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				when: (count, query) => {
					gate.handler(count, query)
					return shown
				},
				select: () => undefined,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('q')
				expect(gate.calls.at(-1)).toEqual([0, 'q'])
				expect(listbox.shown).toBe(shown)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
	})

	it('moves to, activates, and commits an enabled pinned row and refuses a disabled one', async () => {
		const fixture = renderListboxFixture()
		const pinned = requireValue(fixture.options[3])
		pinned.setAttribute('data-vn-pinned', '')
		const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: selections.handler,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('zz{ArrowDown}')
			expect(listbox.current).toBe(pinned)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(pinned.id)
			await userEvent.keyboard('{Enter}')
			await userEvent.click(pinned)
			expect(selections.calls).toEqual([
				[pinned, 'keyboard'],
				[pinned, 'pointer'],
			])
			expect(listbox.activate(undefined)).toBe(true)
			expect(listbox.activate(pinned)).toBe(true)
			pinned.setAttribute('aria-disabled', 'true')
			await Promise.resolve()
			expect(listbox.current).toBeUndefined()
			expect(listbox.next()).toBe(false)
			expect(listbox.activate(pinned)).toBe(false)
			expect(pinned.hidden).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('activates the first match before a pinned row that precedes it, and the pinned row only when nothing matches', async () => {
		const fixture = renderListboxFixture()
		const pinned = requireValue(fixture.options[0])
		pinned.setAttribute('data-vn-pinned', '')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			expect(listbox.current?.textContent).toBe('Gdynia')
			await userEvent.keyboard('zz')
			expect(listbox.current).toBe(pinned)
			await userEvent.keyboard('{Backspace}{Backspace}')
			expect(listbox.current?.textContent).toBe('Gdynia')
			await userEvent.keyboard('{ArrowUp}')
			expect(listbox.current).toBe(pinned)
			await userEvent.keyboard('{Escape}{ArrowDown}')
			expect(listbox.current?.textContent).toBe('Gdynia')
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('unhides an option the filter hid after the author pins it', async () => {
		const fixture = renderListboxFixture()
		const pinned = requireValue(fixture.options[3])
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			expect(pinned.hidden).toBe(true)
			pinned.setAttribute('data-vn-pinned', '')
			await Promise.resolve()
			expect(pinned.hidden).toBe(false)
			expect(listbox.count).toBe(2)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([true, false])(
		'keeps a remote pinned row shown and uncounted through a request and its empty answer: automatic=%s',
		async (automatic) => {
			const fixture = renderListboxFixture({ empty: true })
			fixture.host.setAttribute('data-vn-filter', 'none')
			const pinned = requireValue(fixture.options[0])
			const queries = createRecorder<readonly [string]>()
			pinned.setAttribute('data-vn-pinned', '')
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic,
				query: ({ query }) => queries.handler(query),
				select: () => undefined,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('r')
				expect(fixture.host.getAttribute('aria-busy')).toBe('true')
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk'])
				expect(listbox.shown).toBe(true)
				expect(listbox.count).toBe(0)
				expect(listbox.current).toBeUndefined()
				await waitForCondition('the query is asked', () => queries.count === 1)
				fixture.listbox.replaceChildren(pinned)
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk'])
				expect(fixture.empty?.hidden).toBe(false)
				expect([listbox.shown, listbox.count]).toEqual([true, 0])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('leaves the text of an aside out of matching and the paint and keeps it in the accessible name', async () => {
		const fixture = renderListboxFixture()
		const option = requireValue(fixture.options[0])
		option.innerHTML =
			'<small data-vn-aside>Closed <b>Monday</b></small>Gda<span data-vn-aside>7 berths</span>ńsk <i>terminal</i>'
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			for (const query of ['closed', 'monday', 'berths', '7', 'gdansk'])
				expect([query, listbox.filter(query)]).toEqual([query, 0])
			expect(listbox.filter('nsk gda term')).toBe(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Gda', 'term', 'ńsk'])
			expect(readListboxOption(option).label).toBe('Closed MondayGda7 berthsńsk terminal')
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect((await readAccessibilityNode(option)).name).toContain('7 berths')
			option.setAttribute('data-vn-aside', '')
			expect(listbox.filter('terminal')).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('moves the active option to the replacement that reads the same value in the same refresh', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		const active = requireValue(fixture.options[1])
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			expect(listbox.activate(active)).toBe(true)
			const rows = fixture.options.map((option) => option.cloneNode(true)).filter(isHTMLElement)
			for (const row of rows)
				for (const name of ['id', 'aria-selected', 'data-vn-current', 'hidden'])
					row.removeAttribute(name)
			const successor = requireValue(rows[1])
			fixture.listbox.replaceChildren(...rows)
			await Promise.resolve()
			expect(listbox.current).toBe(successor)
			expect(successor.id).not.toBe('')
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(successor.id)
			expect(
				readListboxOptions(fixture.listbox, '[data-vn-current][aria-selected="true"]'),
			).toEqual(['Gdynia'])
			// The control: a removal that leaves no row with the value clears the active option.
			successor.remove()
			await Promise.resolve()
			expect(listbox.current).toBeUndefined()
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each(['Enter', 'Tab'])(
		'commits nothing on %s while a debounce waits for the text in the field, whatever an earlier answer writes',
		async (key) => {
			const fixture = renderListboxFixture()
			const option = requireValue(fixture.options[0])
			fixture.host.setAttribute('data-vn-filter', 'none')
			const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
			const queries = createRecorder<readonly [string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				query: ({ query }) => queries.handler(query),
				select: selections.handler,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('g')
				await waitForCondition('the first query is asked', () => queries.count === 1)
				fixture.host.setAttribute('data-vn-debounce', '60000')
				await userEvent.keyboard('d')
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				listbox.show()
				listbox.activate(option)
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key }))
				expect(selections.count).toBe(0)
				expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['Enter', 'Tab'])(
		'commits a pinned row on %s only after the answer for the text in the field',
		async (key) => {
			const fixture = renderListboxFixture()
			const pinned = requireValue(fixture.options[0])
			pinned.setAttribute('data-vn-pinned', '')
			fixture.host.setAttribute('data-vn-filter', 'none')
			const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
			const queries = createRecorder<readonly [string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				query: ({ query }) => queries.handler(query),
				select: selections.handler,
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('g')
				await waitForCondition('the query is asked', () => queries.count === 1)
				expect(listbox.activate(pinned)).toBe(true)
				const press = createKeyboardEvent('keydown', { key })
				fixture.input.dispatchEvent(press)
				expect([press.defaultPrevented, selections.count]).toEqual([false, 0])
				expect(listbox.shown).toBe(key === 'Tab')
				// Enter closed the list and ended the query, so the opening asks for the same text again.
				listbox.show()
				await waitForCondition(
					'the query stands',
					() => queries.count === (key === 'Enter' ? 2 : 1),
				)
				fixture.host.setAttribute('aria-busy', 'false')
				listbox.activate(pinned)
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key }))
				expect(selections.calls).toEqual([[pinned, 'keyboard']])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('filters composing text at 390 before the composition ends and one time for each text', async () => {
		const viewport = { width: innerWidth, height: innerHeight }
		await page.viewport(390, 844)
		const fixture = renderListboxFixture()
		const gate = createRecorder<readonly [number, string]>()
		const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
		const ends = createRecorder<readonly [Event]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			when: (count, query) => {
				gate.handler(count, query)
				return true
			},
			select: selections.handler,
		})
		fixture.input.addEventListener('compositionend', ends.handler)
		try {
			fixture.input.focus()
			for (const text of ['g', 'gd'])
				await sendProtocol('Input.imeSetComposition', {
					text,
					selectionStart: text.length,
					selectionEnd: text.length,
				})
			expect(ends.count).toBe(0)
			expect(readListboxState(fixture)).toEqual([true, 'true', true])
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(listbox.next()).toBe(true)
			fixture.input.dispatchEvent(
				createKeyboardEvent('keydown', { key: 'Enter', isComposing: true }),
			)
			expect(selections.count).toBe(0)
			await sendProtocol('Input.insertText', { text: 'gd' })
			await waitForCondition('the composition ends', () => ends.count === 1)
			expect(gate.calls).toEqual([
				[6, 'g'],
				[2, 'gd'],
			])
		} finally {
			listbox.destroy()
			fixture.root.remove()
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it('reports the expansion, active option, and count one time for the changes of one task', async () => {
		const fixture = renderListboxFixture()
		const reports = createRecorder<readonly [VeneerListboxState]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			state: reports.handler,
			select: () => undefined,
		})
		const [first, second] = fixture.options
		try {
			// Absence windows: a report waits one task, and these cover several.
			await waitForDelay(30)
			expect(reports.count).toBe(0)
			listbox.show()
			listbox.hide()
			await waitForDelay(30)
			expect(reports.count).toBe(0)
			fixture.input.value = 'gd'
			listbox.show()
			expect(reports.count).toBe(0)
			listbox.next()
			await waitForCondition('the first report arrives', () => reports.count === 1)
			expect(reports.calls[0]).toEqual([{ shown: true, current: second, count: 2 }])
			expect(Object.isFrozen(reports.calls[0]?.[0])).toBe(true)
			listbox.filter('gd')
			listbox.next()
			await waitForDelay(30)
			expect(reports.count).toBe(1)
			second?.setAttribute('aria-disabled', 'true')
			await waitForCondition('the author change reports', () => reports.count === 2)
			expect(reports.calls[1]).toEqual([{ shown: true, current: undefined, count: 1 }])
			listbox.activate(first)
			await waitForCondition('the activation reports', () => reports.count === 3)
			listbox.hide()
			await waitForCondition('the collapse reports', () => reports.count === 4)
			expect(reports.calls[3]).toEqual([{ shown: false, current: undefined, count: 1 }])
			first?.remove()
			await waitForCondition('a count change while collapsed reports', () => reports.count === 5)
			expect(reports.calls[4]).toEqual([{ shown: false, current: undefined, count: 0 }])
			fixture.input.value = ''
			listbox.show()
			listbox.destroy()
			await waitForDelay(30)
			expect(reports.count).toBe(5)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('hides the frame again and reports no expansion when a beforetoggle listener destroys the listbox', () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			select: () => undefined,
		})
		try {
			fixture.frame.addEventListener('beforetoggle', () => listbox.destroy(), { once: true })
			expect.soft(listbox.show()).toBe(false)
			expect(listbox.destroyed).toBe(true)
			expect.soft(fixture.frame.matches(':popover-open')).toBe(false)
			expect.soft(listbox.shown).toBe(false)
			expect(fixture.input.hasAttribute('aria-expanded')).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('reads the text of an option one time for a query that limits and ranks the options', () => {
		const fixture = renderListboxFixture()
		const second = requireValue(fixture.options[1])
		const readings = createRecorder<readonly []>()
		Object.defineProperty(second, 'textContent', {
			get() {
				readings.handler()
				return 'Gdynia'
			},
		})
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			limit: 1,
			select: () => undefined,
		})
		try {
			expect(listbox.filter('gd')).toBe(1)
			expect(listbox.current).toBe(fixture.options[0])
			expect(readings.count).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('stays closed and paints nothing when a beforetoggle listener prevents the opening, and opens on the next request', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
		})
		try {
			fixture.frame.addEventListener('beforetoggle', (event) => event.preventDefault(), {
				once: true,
			})
			fixture.input.value = 'gd'
			expect(listbox.show()).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			expect([listbox.shown, listbox.current]).toStrictEqual([false, undefined])
			expect(
				['aria-expanded', 'aria-activedescendant'].map((name) => fixture.input.getAttribute(name)),
			).toStrictEqual(['false', null])
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual([])
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.shown).toBe(true)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('refuses to open in a disabled fieldset, and opens after the fieldset is enabled', () => {
		const fixture = renderListboxFixture()
		const fieldset = document.createElement('fieldset')
		fixture.host.before(fieldset)
		fieldset.append(fixture.host)
		fieldset.disabled = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect([listbox.show(), listbox.shown]).toStrictEqual([false, false])
			fieldset.disabled = false
			expect([listbox.show(), listbox.shown]).toStrictEqual([true, true])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('shows the row it activates past the height of the frame, on the letter that opens the list and after a deletion brings the rows before it back', async () => {
		const fixture = renderListboxFixture()
		fixture.frame.style.maxBlockSize = '6rem'
		fixture.frame.style.overflowY = 'auto'
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
		})
		const best = requireValue(
			fixture.options.find((option) => readListboxOption(option).label === 'Århus'),
		)
		try {
			fixture.input.focus()
			await userEvent.keyboard('a')
			expect(listbox.current).toBe(best)
			const frame = fixture.frame.getBoundingClientRect()
			expect(best.getBoundingClientRect().bottom).toBeLessThanOrEqual(frame.bottom)
			await userEvent.keyboard('rh')
			expect(readListboxOptions(fixture.listbox)).toStrictEqual(['Århus'])
			await userEvent.keyboard('{Backspace}{Backspace}')
			expect(listbox.current).toBe(best)
			expect(best.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				fixture.frame.getBoundingClientRect().bottom,
			)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('writes an id on the active option alone and reads the words of an option again after they change', () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		const [first, second] = [
			requireValue(fixture.options[0]),
			requireValue(fixture.options[1]),
		] as const
		try {
			expect(listbox.filter('gd')).toBe(2)
			expect(fixture.options.filter(({ id }) => id !== '')).toEqual([])
			expect(listbox.activate(first)).toBe(true)
			expect(fixture.options.filter(({ id }) => id !== '')).toEqual([first])
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(first.id)
			second.textContent = 'Bremen'
			expect(listbox.filter('gd')).toBe(1)
			expect(listbox.filter('brem')).toBe(2)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Bremen', 'Bremerhaven'])
			listbox.destroy()
			expect(fixture.options.filter(({ id }) => id !== '')).toEqual([])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('shows and announces the failed row in place of the options and the empty row, and clears it on the next query', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow', 'failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const queries = createRecorder<readonly [string]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: ({ query }) => queries.handler(query),
			select: () => undefined,
		})
		const output = requireValue(fixture.host.querySelector('output'))
		try {
			expect(listbox.fail()).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('g')
			await waitForCondition('the query is asked', () => queries.count === 1)
			expect(listbox.fail()).toBe(true)
			expect([failed.hidden, fixture.empty?.hidden]).toEqual([false, true])
			expect([listbox.shown, listbox.count, listbox.failed]).toEqual([true, 0, true])
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(fixture.host.getAttribute('aria-busy')).toBe('false')
			expect(listbox.fail()).toBe(false)
			await waitForCondition(
				'the failure is announced',
				() => output.textContent === 'The port search failed.',
			)
			await userEvent.keyboard('{Escape}')
			expect(listbox.show()).toBe(true)
			expect(failed.hidden).toBe(false)
			await userEvent.keyboard('d')
			expect([failed.hidden, listbox.failed]).toEqual([true, false])
			await waitForCondition('the next query is asked', () => queries.count === 2)
			fixture.host.setAttribute('aria-busy', 'false')
			await Promise.resolve()
			expect([failed.hidden, listbox.count]).toEqual([true, 16])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('sends the last text again on retry from a control of the failed row and keeps the list open', async () => {
		const fixture = renderListboxFixture({ rows: ['slow', 'failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '60')
		const button = requireValue(fixture.frame.querySelector('button'))
		const loading = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-slow]'))
		const queries = createRecorder<readonly [string]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: ({ query }) => queries.handler(query),
			select: () => undefined,
		})
		button.addEventListener('click', () => listbox.retry())
		try {
			expect(listbox.retry()).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('ga')
			await waitForCondition('the query is asked', () => queries.count === 1)
			expect(listbox.fail()).toBe(true)
			button.focus()
			await userEvent.keyboard('{Enter}')
			expect(queries.calls).toEqual([['ga'], ['ga']])
			expect(document.activeElement).toBe(fixture.input)
			expect([listbox.shown, loading.hidden]).toEqual([true, false])
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			fixture.host.setAttribute('aria-busy', 'false')
			await Promise.resolve()
			expect([listbox.shown, listbox.count]).toEqual([true, 16])
			listbox.destroy()
			expect(listbox.retry()).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{ step: 'a Retry', late: false },
		{ step: 'a Retry whose loading row showed', late: true },
	])(
		'makes the first match active on the answer after a failure and $step, and the pinned row where the answer holds none',
		async ({ late }) => {
			const fixture = renderListboxFixture({ rows: ['slow', 'failed'] })
			const pinned = requireValue(fixture.options[0])
			const loading = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-slow]'))
			pinned.setAttribute('data-vn-pinned', '')
			fixture.host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: true,
				delay: late ? 0 : 60_000,
				query: ({ query }) => queries.handler(query),
				select: () => undefined,
			})
			const answers = [
				{ rows: fixture.options, lead: fixture.options[1], keys: [] },
				{ rows: [pinned], lead: pinned, keys: [] },
				// A row the person chose while the answer was on its way stays theirs.
				{ rows: fixture.options, lead: pinned, keys: ['{ArrowDown}'] },
			]
			try {
				fixture.input.focus()
				for (const { rows, lead, keys } of answers) {
					queries.clear()
					await userEvent.keyboard('g')
					await waitForCondition('the query is asked', () => queries.count === 1)
					expect(listbox.fail()).toBe(true)
					expect(listbox.current).toBe(pinned)
					expect(listbox.retry()).toBe(true)
					await waitForCondition('the wait reads as it stands', () => loading.hidden !== late)
					for (const key of keys) await userEvent.keyboard(key)
					fixture.listbox.replaceChildren(...rows)
					fixture.host.setAttribute('aria-busy', 'false')
					await Promise.resolve()
					expect(listbox.current).toBe(lead)
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('fails the query whose promise rejects and leaves the query that replaced it running', async () => {
		const fixture = renderListboxFixture({ rows: ['failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const answers: Array<PromiseWithResolvers<void>> = []
		const requests = createRecorder<readonly [string, AbortSignal]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: ({ query, signal }) => {
				requests.handler(query, signal)
				const answer = Promise.withResolvers<void>()
				answers.push(answer)
				return answer.promise
			},
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			await waitForCondition('the first query is asked', () => answers.length === 1)
			await userEvent.keyboard('d')
			await waitForCondition('the second query is asked', () => answers.length === 2)
			expect(requests.calls.map(([query, signal]) => [query, signal.aborted])).toEqual([
				['g', true],
				['gd', false],
			])
			requireValue(answers[0]).reject(new Error('The first source failed'))
			await waitForDelay(10)
			expect([failed.hidden, fixture.host.getAttribute('aria-busy')]).toEqual([true, 'true'])
			requireValue(answers[1]).reject(new Error('The second source failed'))
			await waitForCondition('the failed row shows', () => !failed.hidden)
			expect(fixture.host.getAttribute('aria-busy')).toBe('false')
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{
			bar: 'aria-disabled',
			apply: (option: HTMLElement) => option.setAttribute('aria-disabled', 'true'),
		},
		{ bar: 'disabled', apply: (option: HTMLElement) => option.setAttribute('disabled', '') },
	])(
		'keeps an option barred by $bar out of movement, commits, and the count, and says that it is not available',
		async ({ apply }) => {
			const fixture = renderListboxFixture({ empty: true })
			const option = document.createElement('button')
			option.type = 'button'
			option.className = 'dropdown-item'
			option.setAttribute('role', 'option')
			option.textContent = 'Hamburg'
			apply(option)
			requireValue(fixture.options[11]).replaceWith(option)
			const selections = createRecorder<readonly [HTMLElement]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: true,
				select: (chosen) => selections.handler(chosen),
			})
			const output = requireValue(fixture.host.querySelector('output'))
			try {
				fixture.input.focus()
				await userEvent.keyboard('hamb')
				expect([listbox.shown, listbox.count, listbox.current]).toEqual([true, 0, undefined])
				expect([option.hidden, fixture.empty?.hidden]).toEqual([false, true])
				expect(listbox.activate(option)).toBe(false)
				option.dispatchEvent(new MouseEvent('click', { bubbles: true }))
				await userEvent.keyboard('{ArrowDown}{Enter}')
				expect(selections.count).toBe(0)
				listbox.show()
				await waitForCondition(
					'the status names the disabled match',
					() => output.textContent === '1 result, not available',
				)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('prevents a held Enter and commits nothing on it while a held arrow goes on moving', async () => {
		const fixture = renderListboxFixture({ form: true })
		const selections = createRecorder<readonly [HTMLElement]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: (option) => selections.handler(option),
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			const held = createKeyboardEvent('keydown', { key: 'Enter', repeat: true })
			fixture.input.dispatchEvent(held)
			expect([held.defaultPrevented, selections.count, listbox.shown]).toEqual([true, 0, true])
			const arrow = createKeyboardEvent('keydown', { key: 'ArrowDown', repeat: true })
			fixture.input.dispatchEvent(arrow)
			expect([arrow.defaultPrevented, listbox.current]).toEqual([true, fixture.options[1]])
			listbox.hide()
			const closed = createKeyboardEvent('keydown', { key: 'Enter', repeat: true })
			fixture.input.dispatchEvent(closed)
			expect(closed.defaultPrevented).toBe(true)
			listbox.show()
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
			expect(selections.count).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('commits nothing on a composition key that names its key and reports no composition', async () => {
		const fixture = renderListboxFixture()
		const selections = createRecorder<readonly [HTMLElement]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: (option) => selections.handler(option),
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			const composed = createKeyboardEvent('keydown', { key: 'Enter', keyCode: 229 })
			expect([composed.isComposing, composed.keyCode]).toEqual([false, 229])
			fixture.input.dispatchEvent(composed)
			expect([composed.defaultPrevented, selections.count, listbox.shown]).toEqual([false, 0, true])
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter', keyCode: 13 }))
			expect(selections.count).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('moves by the whole rows in view on Page Down and Page Up, stops at each end, and prevents the scroll of the page', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			const closed = createKeyboardEvent('keydown', { key: 'PageDown' })
			fixture.input.dispatchEvent(closed)
			expect(closed.defaultPrevented).toBe(false)
			expect(listbox.show()).toBe(true)
			expect(listbox.next()).toBe(true)
			const frame = fixture.frame.getBoundingClientRect()
			const rows = fixture.options.filter(
				(option) => option.getBoundingClientRect().bottom <= frame.bottom,
			).length
			expect(rows).toBeGreaterThan(2)
			const down = createKeyboardEvent('keydown', { key: 'PageDown' })
			fixture.input.dispatchEvent(down)
			expect([down.defaultPrevented, listbox.current]).toEqual([true, fixture.options[rows]])
			await userEvent.keyboard('{PageDown}{PageDown}{PageDown}')
			expect(listbox.current).toBe(fixture.options[15])
			const end = createKeyboardEvent('keydown', { key: 'PageDown' })
			fixture.input.dispatchEvent(end)
			expect([end.defaultPrevented, listbox.current]).toEqual([true, fixture.options[15]])
			await userEvent.keyboard('{PageUp}')
			expect(listbox.current).toBe(fixture.options[15 - rows])
			await userEvent.keyboard('{PageUp}{PageUp}{PageUp}')
			expect(listbox.current).toBe(fixture.options[0])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the active option under automatic activation while Home and End move the caret', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd{Home}')
			expect([listbox.current, fixture.input.selectionStart]).toEqual([fixture.options[0], 0])
			await userEvent.keyboard('{ArrowDown}{End}')
			expect([listbox.current, fixture.input.selectionStart]).toEqual([fixture.options[1], 2])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('matches the keywords of an option, paints none of them, and finds a query split between them and its label', () => {
		const fixture = renderListboxFixture()
		const option = requireValue(fixture.options[13])
		option.setAttribute('data-vn-keywords', 'Nederland Europoort')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(listbox.filter('europ')).toBe(1)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Rotterdam'])
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual([])
			expect(listbox.filter('neder rott')).toBe(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Rott'])
			expect(listbox.filter('neder gd')).toBe(0)
			option.setAttribute('data-vn-keywords', 'Rijnmond')
			expect(listbox.filter('europ')).toBe(0)
			expect(listbox.filter('rijn')).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{ query: 'port', rank: 'whole label', labels: ['Portland', 'Airport', 'Port'], best: 'Port' },
		{
			query: 'port',
			rank: 'start of the label',
			labels: ['Airport', 'New Port', 'Portland'],
			best: 'Portland',
		},
		{
			query: 'port',
			rank: 'start of a word',
			labels: ['Airport', 'New (Port) pier', 'Seaport'],
			best: 'New (Port) pier',
		},
		{
			query: 'port',
			rank: 'first match',
			labels: ['Airport', 'Seaport', 'Carport'],
			best: 'Airport',
		},
	])(
		'activates the best match by the $rank and keeps the order of the rows',
		({ query, labels, best }) => {
			const fixture = renderListboxFixture()
			fixture.listbox.replaceChildren(
				...labels.map((label) => {
					const option = document.createElement('div')
					option.setAttribute('role', 'option')
					option.textContent = label
					return option
				}),
			)
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: true,
				select: () => undefined,
			})
			try {
				expect(listbox.filter(query)).toBe(3)
				expect(listbox.current?.textContent).toBe(best)
				expect(readListboxOptions(fixture.listbox)).toEqual(labels)
				// Control: a blank query ranks no option over the first.
				listbox.filter('')
				expect(listbox.current?.textContent).toBe(labels[0])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('keeps the rows on show while a later query runs, beside the loading row, and refuses their keys', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const loading = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-slow]'))
		const queries = createRecorder<readonly [string]>()
		const selections = createRecorder<readonly [HTMLElement, VeneerListboxSelection['by']]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: ({ query }) => queries.handler(query),
			select: selections.handler,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			expect([loading.hidden, readListboxOptions(fixture.listbox)]).toEqual([false, []])
			await waitForCondition('the first query is asked', () => queries.count === 1)
			fixture.listbox.replaceChildren(...fixture.options.slice(0, 2))
			fixture.host.setAttribute('aria-busy', 'false')
			await Promise.resolve()
			expect([loading.hidden, listbox.count]).toEqual([true, 2])
			await userEvent.keyboard('{ArrowDown}d')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect([loading.hidden, fixture.empty?.hidden]).toEqual([false, true])
			expect([listbox.count, listbox.current]).toEqual([0, undefined])
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Tab' }))
			await userEvent.keyboard('{ArrowDown}')
			expect([listbox.current, selections.count]).toEqual([undefined, 0])
			await userEvent.click(requireValue(fixture.options[1]))
			expect(selections.calls).toEqual([[fixture.options[1], 'pointer']])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('paints the matches of a remote row and hides no row that holds none', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(listbox.filter('gd')).toBe(16)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Gd', 'Gd'])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('collapses when the page scrolls the whole field out of view and stays open while a part of it shows', async () => {
		const fixture = renderListboxFixture()
		const spacer = document.createElement('div')
		spacer.style.blockSize = '3000px'
		fixture.root.append(spacer)
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			fixture.input.focus()
			expect(listbox.show()).toBe(true)
			const box = fixture.input.getBoundingClientRect()
			scrollBy(0, box.bottom - 8)
			await waitForDelay(100)
			expect(readListboxState(fixture)).toEqual([true, 'true', true])
			scrollBy(0, 40)
			await waitForCondition(
				'the list follows its field out of view',
				() => !listbox.shown,
				COMPONENT_WAIT,
			)
			expect(readListboxState(fixture)).toEqual([false, 'false', false])
		} finally {
			listbox.destroy()
			fixture.root.remove()
			scrollTo(0, 0)
		}
	})

	it('holds a text shorter than the least back, shows and announces the short row, and sends the text that reaches it', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow', 'short'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const short = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-short]'))
		const queries = createRecorder<readonly [string]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			min: 2,
			query: ({ query }) => queries.handler(query),
			select: () => undefined,
		})
		const output = requireValue(fixture.host.querySelector('output'))
		try {
			fixture.input.focus()
			await userEvent.keyboard(' g')
			expect([short.hidden, fixture.empty?.hidden]).toEqual([false, true])
			expect([listbox.shown, readListboxOptions(fixture.listbox)]).toEqual([true, []])
			await waitForCondition(
				'the least text is announced',
				() => output.textContent === 'Type two or more letters.',
			)
			expect([queries.count, fixture.host.getAttribute('aria-busy')]).toEqual([0, null])
			await userEvent.keyboard('d')
			await waitForCondition('the query is asked', () => queries.count === 1)
			expect(short.hidden).toBe(true)
			await userEvent.keyboard('{Backspace}')
			expect([short.hidden, fixture.host.getAttribute('aria-busy')]).toEqual([false, 'false'])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('refuses a missing select, an option it does not take, and a value of another form with LISTBOX_OPTIONS', () => {
		const fixture = renderListboxFixture()
		const anatomy = readListboxAnatomy(fixture.host)
		try {
			expect(() => new VeneerListbox(anatomy, JSON.parse('{}'))).toThrow(
				expect.objectContaining({ code: 'LISTBOX_OPTIONS' }),
			)
			for (const text of ['{"debounce":80}', '{"min":"2"}', '{"admit":true}', '{"select":"api"}'])
				expect(
					() => new VeneerListbox(anatomy, { select: () => undefined, ...JSON.parse(text) }),
				).toThrow(expect.objectContaining({ code: 'LISTBOX_OPTIONS' }))
			const listbox = new VeneerListbox(anatomy, {
				select: () => undefined,
				...JSON.parse('{"min":2}'),
			})
			expect(listbox.destroyed).toBe(false)
			listbox.destroy()
		} finally {
			fixture.root.remove()
		}
	})

	it('sends the last text the milliseconds of data-vn-debounce after it, and a task after it without the attribute', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		const queries = createRecorder<readonly [string]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: ({ query }) => queries.handler(query),
			select: () => undefined,
		})
		try {
			fixture.input.value = 'g'
			fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			expect(queries.count).toBe(0)
			await waitForDelay(0)
			expect(queries.calls).toEqual([['g']])
			fixture.host.setAttribute('data-vn-debounce', '250')
			fixture.input.value = 'gd'
			fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForDelay(0)
			expect(queries.count).toBe(1)
			fixture.input.value = 'gda'
			fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			const typed = performance.now()
			await waitForCondition('the last text is asked', () => queries.count > 1)
			// A timer can fire a fraction of a millisecond before its time.
			expect(performance.now() - typed).toBeGreaterThan(248)
			expect(queries.calls).toEqual([['g'], ['gda']])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('shows the loading row the milliseconds of delay after the query leaves, and at once without it', async () => {
		const fixture = renderListboxFixture({ rows: ['slow'] })
		const plain = renderListboxFixture({ rows: ['slow'] })
		const loading = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-slow]'))
		fixture.host.setAttribute('data-vn-filter', 'none')
		plain.host.setAttribute('data-vn-filter', 'none')
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			delay: 250,
			query: () => undefined,
			select: () => undefined,
		})
		const other = new VeneerListbox(readListboxAnatomy(plain.host), {
			query: () => undefined,
			select: () => undefined,
		})
		try {
			for (const { input } of [plain, fixture]) {
				input.value = 'g'
				input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			}
			const typed = performance.now()
			await waitForDelay(0)
			expect(plain.frame.querySelector('[data-vn-slow]:not([hidden])')).not.toBeNull()
			expect(loading.hidden).toBe(true)
			await waitForCondition('the loading row shows', () => !loading.hidden)
			// A timer can fire a fraction of a millisecond before its time.
			expect(performance.now() - typed).toBeGreaterThan(248)
		} finally {
			listbox.destroy()
			other.destroy()
			fixture.root.remove()
			plain.root.remove()
		}
	})

	it('lists an option that admit answers with true, hides one that it answers with false, and leaves the others to the text', () => {
		const fixture = renderListboxFixture()
		const answers = new Map([
			['Kiel', true],
			['Gdynia', false],
		])
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			admit: ({ textContent }) => answers.get(String(textContent)),
			select: () => undefined,
		})
		try {
			listbox.filter('gd')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Kiel'])
			listbox.filter('')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(15)
			expect(readListboxOptions(fixture.listbox)).not.toContain('Gdynia')
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('shows no more matches than limit, and announces the sentence that describe returns for them', async () => {
		const fixture = renderListboxFixture()
		const plain = renderListboxFixture()
		requireValue(fixture.options[1]).setAttribute('aria-disabled', 'true')
		const notices = createRecorder<readonly [number, string, number, boolean]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			limit: 2,
			describe: (count, query, disabled, more) => {
				notices.handler(count, query, disabled, more)
				return `${count} open and ${disabled} closed for ${query}`
			},
			select: () => undefined,
		})
		const other = new VeneerListbox(readListboxAnatomy(plain.host), { select: () => undefined })
		try {
			expect(other.filter('g')).toBe(6)
			fixture.input.focus()
			await userEvent.keyboard('g')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			await waitForCondition(
				'the sentence is announced',
				() => fixture.host.querySelector('output')?.textContent === '1 open and 1 closed for g',
			)
			expect(notices.calls).toEqual([[1, 'g', 1, true]])
		} finally {
			listbox.destroy()
			other.destroy()
			fixture.root.remove()
			plain.root.remove()
		}
	})

	it('keeps an option and a group that the author hid out under every query, and tells them through excludes from an option the query hid', () => {
		const fixture = renderListboxFixture({ groups: true })
		const [gdansk, gdynia] = fixture.options.map((option) => requireValue(option))
		const kiel = requireValue(fixture.options[7])
		const hamburg = requireValue(fixture.options[11])
		const north = requireValue(hamburg.closest<HTMLElement>('[role="group"]'))
		requireValue(gdynia).hidden = true
		north.hidden = true
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			for (const query of ['', 'gd', 'hamburg']) {
				listbox.filter(query)
				expect([gdynia?.hidden, north.hidden]).toEqual([true, true])
			}
			listbox.filter('gd')
			expect([gdansk?.hidden, kiel.hidden]).toEqual([false, true])
			expect(
				[gdansk, gdynia, kiel, hamburg].map((option) => listbox.excludes(requireValue(option))),
			).toEqual([false, true, false, true])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('writes a text into the field with one input and one change event', () => {
		const fixture = renderListboxFixture()
		const events = createRecorder<readonly [string, string]>()
		for (const type of ['input', 'change'])
			fixture.host.addEventListener(type, () => events.handler(type, fixture.input.value))
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(listbox.write('Kiel')).toBe(true)
			expect(fixture.input.value).toBe('Kiel')
			expect(events.calls).toEqual([
				['input', 'Kiel'],
				['change', 'Kiel'],
			])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it.each([true, false])(
		'answers a press on the closed field by the pressable option: %s',
		async (pressable) => {
			const fixture = renderListboxFixture()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				pressable,
				select: () => undefined,
			})
			try {
				await userEvent.click(fixture.input)
				expect(document.activeElement).toBe(fixture.input)
				expect(listbox.shown).toBe(pressable)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each([{ rows: ['slow'] as const }, { rows: [] as const }])(
		'asks for the blank text on a press after its query was dismissed before it left, and never shows the rows of the text before it, with the state rows $rows',
		async ({ rows }) => {
			const fixture = renderListboxFixture({ rows })
			fixture.host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				pressable: true,
				query: ({ query }) => queries.handler(query),
				// An Autocomplete keeps typed blank text closed, and a press opens past that gate.
				when: (_count, query) => query.trim() !== '',
				select: () => undefined,
			})
			try {
				// Control: rows that no source wrote answer the blank text, so the press asks nothing.
				await userEvent.click(fixture.input)
				expect([listbox.shown, queries.count]).toEqual([true, 0])
				expect(readListboxOptions(fixture.listbox)).toHaveLength(16)

				await userEvent.keyboard('gd')
				await waitForCondition('the typed text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				fixture.listbox.replaceChildren(...fixture.options.slice(0, 2))
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])

				const asked = queries.count
				fixture.host.setAttribute('data-vn-debounce', '60000')
				await userEvent.keyboard('{Backspace}{Backspace}')
				fixture.input.blur()
				expect([queries.count, listbox.shown]).toEqual([asked, false])

				fixture.host.setAttribute('data-vn-debounce', '0')
				await userEvent.click(fixture.input)
				expect(readListboxOptions(fixture.listbox)).toEqual([])
				expect(listbox.shown).toBe(rows.length > 0)
				await waitForCondition('the press asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual([''])
				fixture.listbox.replaceChildren(...fixture.options)
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect(listbox.shown).toBe(true)
				expect(readListboxOptions(fixture.listbox)).toHaveLength(16)

				// The rows answer the blank text again, so the next press asks nothing.
				await userEvent.keyboard('{Escape}')
				await userEvent.click(fixture.input)
				expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
				// Absence window: a query with no delay leaves in the task after its press.
				await waitForDelay(30)
				expect(queries.count).toBe(asked + 1)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each([
		{ door: 'ArrowDown', open: () => userEvent.keyboard('{ArrowDown}') },
		{ door: 'ArrowUp', open: () => userEvent.keyboard('{ArrowUp}') },
		{ door: 'expand', open: (listbox: VeneerListbox) => listbox.show() },
	])(
		'asks for the blank text on $door after the text before it was cleared, and never shows the rows of that text',
		async ({ open }) => {
			const fixture = renderListboxFixture({ rows: ['slow'] })
			fixture.host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				query: ({ query }) => queries.handler(query),
				select: () => undefined,
			})
			try {
				// Control: rows that no source wrote answer the blank text, so the opening asks nothing.
				fixture.input.focus()
				await open(listbox)
				expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
				await userEvent.keyboard('gd')
				await waitForCondition('the typed text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				fixture.listbox.replaceChildren(...fixture.options.slice(0, 2))
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()

				const asked = queries.count
				fixture.host.setAttribute('data-vn-debounce', '60000')
				await userEvent.keyboard('{Backspace}{Backspace}{Escape}')
				expect([queries.count, listbox.shown]).toEqual([asked, false])

				fixture.host.setAttribute('data-vn-debounce', '0')
				await open(listbox)
				expect([listbox.shown, readListboxOptions(fixture.listbox)]).toEqual([true, []])
				await waitForCondition('the opening asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual([''])
				fixture.listbox.replaceChildren(...fixture.options)
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect(readListboxOptions(fixture.listbox)).toHaveLength(16)

				await userEvent.keyboard('{Escape}')
				await open(listbox)
				expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
				// Absence window: a query with no delay leaves in the task after its opening.
				await waitForDelay(30)
				expect(queries.count).toBe(asked + 1)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(
		DOORS.flatMap((entry) => [
			{ ...entry, rows: ['slow'] as const },
			{ ...entry, rows: [] as const },
		]),
	)(
		'asks for typed text on $door after its query was dismissed, holds the caret, and never shows the rows of the text before it, with the state rows $rows',
		async ({ open, rows }) => {
			const fixture = renderListboxFixture({ rows })
			const { host, input } = fixture
			host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(host), {
				query: ({ query }) => queries.handler(query),
				select: () => undefined,
			})
			try {
				input.focus()
				await userEvent.keyboard('gd')
				await waitForCondition('the first text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				fixture.listbox.replaceChildren(...fixture.options.slice(0, 2))
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])

				const asked = queries.count
				host.setAttribute('data-vn-debounce', '60000')
				input.select()
				await userEvent.keyboard('ro')
				listbox.hide()
				expect([input.value, queries.count, listbox.shown]).toEqual(['ro', asked, false])

				host.setAttribute('data-vn-debounce', '0')
				input.setSelectionRange(1, 1)
				await open(listbox)
				expect([listbox.shown, readListboxOptions(fixture.listbox)]).toEqual([rows.length > 0, []])
				expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1])
				await waitForCondition('the opening asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual(['ro'])
				fixture.listbox.replaceChildren(...fixture.options.slice(5, 8))
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect([listbox.shown, listbox.current]).toEqual([true, undefined])
				expect(readListboxOptions(fixture.listbox)).toHaveLength(3)

				// The rows answer the typed text again, so the next opening asks nothing.
				listbox.hide()
				await open(listbox)
				expect(readListboxOptions(fixture.listbox)).toHaveLength(3)
				// Absence window: a query with no delay leaves in the task after its opening.
				await waitForDelay(30)
				expect(queries.count).toBe(asked + 1)
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('leaves the source to the container of an in-flow list that expands over a blank text', async () => {
		const fixture = renderListboxFixture({ popup: false })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const queries = createRecorder<readonly [string]>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: ({ query }) => queries.handler(query),
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			await waitForCondition('the typed text is asked', () => queries.count === 1)
			fixture.host.setAttribute('aria-busy', 'false')
			listbox.hide()
			fixture.input.value = ''
			expect(listbox.show()).toBe(true)
			// Absence window: a query with no delay leaves in the task after its opening.
			await waitForDelay(30)
			expect(queries.count).toBe(1)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('scrolls the label of a group into view with the first option that shows in it', async () => {
		const fixture = renderListboxFixture({ groups: true })
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		const label = requireValue(fixture.listbox.querySelector<HTMLElement>('[role="presentation"]'))
		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowUp}')
			expect(fixture.frame.scrollTop).toBeGreaterThan(0)
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.current).toBe(fixture.options[0])
			expect(label.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				fixture.frame.getBoundingClientRect().top,
			)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('preserves a listbox construction error when partial cleanup also throws', () => {
		const fixture = renderListboxFixture()
		const anatomy = readListboxAnatomy(fixture.host)
		const reads = createRecorder<readonly []>()
		const failure = new Error('Anatomy read failed')
		const cleanup = new Error('Anatomy cleanup failed')
		try {
			const result = attempt(
				() =>
					new VeneerListbox(
						{
							...anatomy,
							get frame(): never {
								reads.handler()
								throw reads.count === 1 ? failure : cleanup
							},
						},
						{ select: () => undefined },
					),
			)
			expect(result.success).toBe(false)
			if (result.success) throw new Error('Expected anatomy refusal')
			expect(result.error).toBe(failure)
			expect(reads.count).toBe(2)
			expect(fixture.root.querySelector('output')).toBeNull()
			const fresh = new VeneerListbox(anatomy, { select: () => undefined })
			fresh.destroy()
		} finally {
			fixture.root.remove()
		}
	})

	it('scrolls the room of three rows under a field at the foot of a short viewport into view and opens the frame there, again when the view shrinks under an open list, and leaves a field that has the room where it stands', async () => {
		const viewport = { width: innerWidth, height: innerHeight }
		await page.viewport(390, 420)
		const fixture = renderListboxFixture()
		fixture.root.style.paddingBlock = '600px 900px'
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			// Bootstrap's reboot scrolls the root smoothly, so each scroll of this case names its behavior.
			scrollTo({
				top: scrollY + fixture.input.getBoundingClientRect().bottom - innerHeight,
				behavior: 'instant',
			})
			expect(Math.round(fixture.input.getBoundingClientRect().bottom)).toBe(innerHeight)
			const foot = scrollY
			expect(listbox.show()).toBe(true)
			const field = fixture.input.getBoundingClientRect()
			const frame = fixture.frame.getBoundingClientRect()
			// Ten rem and the spacer of 2 px stand under the field after the scroll.
			expect(Math.round(scrollY - foot)).toBe(162)
			expect([Math.round(frame.top - field.bottom), Math.round(frame.bottom)]).toEqual([
				2,
				innerHeight,
			])
			listbox.hide()
			scrollTo({
				top: scrollY + fixture.input.getBoundingClientRect().top - 100,
				behavior: 'instant',
			})
			const held = scrollY
			expect(listbox.show()).toBe(true)
			expect(scrollY).toBe(held)
			expect(fixture.frame.getBoundingClientRect().top).toBeGreaterThan(
				fixture.input.getBoundingClientRect().bottom,
			)
			// A virtual keyboard shrinks the view after the press that opened the list.
			listbox.hide()
			await page.viewport(390, 844)
			scrollTo({
				top: scrollY + fixture.input.getBoundingClientRect().bottom - 420,
				behavior: 'instant',
			})
			fixture.input.focus()
			expect(listbox.show()).toBe(true)
			const tall = scrollY
			await page.viewport(390, 420)
			await waitForCondition(
				'the resize scrolls the room into view',
				() => Math.round(scrollY - tall) === 162,
			)
			await waitForCondition(
				'the frame stands under its field',
				() =>
					Math.round(
						fixture.frame.getBoundingClientRect().top -
							fixture.input.getBoundingClientRect().bottom,
					) === 2,
			)
		} finally {
			listbox.destroy()
			fixture.root.remove()
			scrollTo({ top: 0, behavior: 'instant' })
			await page.viewport(viewport.width, viewport.height)
		}
	})

	it('closes a top-layer list after its enclosing step takes hidden', async () => {
		const fixture = renderListboxFixture({ popup: true })
		const step = document.createElement('fieldset')
		fixture.root.append(step)
		step.append(fixture.host)
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), { select: () => undefined })
		try {
			expect(listbox.show()).toBe(true)
			expect([listbox.shown, fixture.frame.matches(':popover-open')]).toStrictEqual([true, true])
			step.hidden = true
			await waitForDelay(80)
			expect([
				listbox.shown,
				fixture.frame.matches(':popover-open'),
				fixture.input.getAttribute('aria-expanded'),
			]).toStrictEqual([false, false, 'false'])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('lists every option for a filter with no text under any least count, across a show and an added option, until the next text or close', async () => {
		const fixture = renderListboxFixture()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			min: 9,
			select: () => undefined,
		})
		try {
			fixture.input.value = 'zz'
			const total = fixture.listbox.querySelectorAll('[role="option"]').length
			expect(listbox.filter('zz')).toBe(0)
			const enabled = listbox.filter()
			expect(enabled).toBeGreaterThan(0)
			expect(listbox.show()).toBe(true)
			expect(listbox.count).toBe(enabled)
			const added = requireValue(fixture.listbox.querySelector('[role="option"]')).cloneNode(true)
			fixture.listbox.append(added)
			await waitForDelay(20)
			expect(fixture.listbox.querySelectorAll('[role="option"]:not([hidden])')).toHaveLength(
				total + 1,
			)
			listbox.hide()
			listbox.show()
			expect(listbox.count).toBe(0)
			listbox.filter()
			fixture.input.focus()
			await userEvent.keyboard('z')
			expect(listbox.count).toBe(0)
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('lists every option for a filter with no text after a blank query failed, and shows the failed row for no other text', async () => {
		const fixture = renderListboxFixture({ rows: ['failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			query: () => undefined,
			select: () => undefined,
		})
		try {
			fixture.input.focus()
			await userEvent.fill(fixture.input, 'a')
			await waitForCondition('the first query leaves', () => listbox.fail())
			await userEvent.fill(fixture.input, '')
			await waitForCondition('the blank query leaves', () => listbox.fail())
			listbox.filter('')
			expect([listbox.failed, failed.hidden]).toStrictEqual([true, false])
			expect(listbox.filter()).toBeGreaterThan(0)
			expect(failed.hidden).toBe(true)
			fixture.input.value = 'Oslo'
			expect(listbox.filter('')).toBeGreaterThan(0)
			expect([listbox.failed, failed.hidden]).toStrictEqual([false, true])
		} finally {
			listbox.destroy()
			fixture.root.remove()
		}
	})

	it('refuses a min option that is not a nonnegative safe integer with LISTBOX_OPTIONS', () => {
		const fixture = renderListboxFixture()
		try {
			for (const min of [Number.NaN, -1, 1.5, Number.POSITIVE_INFINITY]) {
				expect(
					() =>
						new VeneerListbox(readListboxAnatomy(fixture.host), {
							min,
							select: () => undefined,
						}),
				).toThrow(
					expect.objectContaining({
						code: 'LISTBOX_OPTIONS',
						message: expect.stringContaining('a nonnegative safe integer'),
					}),
				)
			}
		} finally {
			fixture.root.remove()
		}
	})

	it('clears aria-busy when a query promise resolves, leaves a void hook to the page, avoids a second status when cleared early, and ignores a late older promise', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow', 'failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '0')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const source = document.createElement('div')
		source.hidden = true
		fixture.root.append(source)
		const mirror = new MutationObserver(() => {
			const option = document.createElement('div')
			option.setAttribute('role', 'option')
			option.textContent = source.textContent ?? ''
			fixture.listbox.replaceChildren(option)
		})
		mirror.observe(source, { childList: true, characterData: true, subtree: true })
		const mode = [
			'promise',
			'reject',
			'void',
			'early',
			'first',
			'second',
			'escape',
			'focusout',
		].values()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
			automatic: true,
			select: () => undefined,
			query: ({ query }) => {
				const step = requireValue(mode.next().value)
				const gate = Promise.withResolvers<void>()
				gates.set(step, gate)
				return step === 'void'
					? undefined
					: step === 'early'
						? gate.promise
						: step === 'promise'
							? gate.promise.then(() => {
									source.textContent = `Port ${query}`
								})
							: gate.promise.then(() => {
									const option = document.createElement('div')
									option.setAttribute('role', 'option')
									option.textContent = `Port ${query}`
									fixture.listbox.replaceChildren(option)
								})
			},
		})
		const output = requireValue(fixture.host.querySelector('output'))
		const atClear = createRecorder<readonly [readonly string[]]>()
		const busyWrites = createRecorder<readonly [string | null]>()
		const spoken = createRecorder<readonly [string]>()
		const busyWatch = new MutationObserver(() => {
			const value = fixture.host.getAttribute('aria-busy')
			busyWrites.handler(value)
			for (const cleared of value === 'false' ? [true] : []) {
				expect(cleared).toBe(true)
				atClear.handler(readListboxOptions(fixture.listbox))
			}
		})
		const statusWatch = new MutationObserver(() => {
			const text = output.textContent?.trim() ?? ''
			for (const line of text ? [text] : []) spoken.handler(line)
		})
		busyWatch.observe(fixture.host, { attributes: true, attributeFilter: ['aria-busy'] })
		statusWatch.observe(output, { childList: true, characterData: true, subtree: true })
		const outside = document.createElement('button')
		outside.type = 'button'
		fixture.root.append(outside)
		try {
			fixture.input.focus()
			await userEvent.fill(fixture.input, 'os')
			await waitForCondition('promise query leaves', () => gates.has('promise'))
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			requireValue(gates.get('promise')).resolve()
			await waitForCondition(
				'aria-busy clears on resolution',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
			expect(atClear.calls.map(([rows]) => rows)).toStrictEqual([['Port os']])
			expect([readListboxOptions(fixture.listbox), listbox.current?.textContent]).toStrictEqual([
				['Port os'],
				'Port os',
			])

			await userEvent.fill(fixture.input, 'zz')
			await waitForCondition('reject query leaves', () => gates.has('reject'))
			requireValue(gates.get('reject')).reject(new Error('Down'))
			await waitForCondition('failed row shows', () => !failed.hidden)
			expect([listbox.failed, fixture.host.getAttribute('aria-busy')]).toStrictEqual([
				true,
				'false',
			])

			await userEvent.fill(fixture.input, 'ki')
			await waitForCondition('void query leaves', () => gates.has('void'))
			// Absence window: confirms a void callback leaves aria-busy true past promise settlement.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			fixture.host.setAttribute('aria-busy', 'false')

			await userEvent.fill(fixture.input, 'be')
			await waitForCondition('early query leaves', () => gates.has('early'))
			busyWrites.clear()
			spoken.clear()
			const earlyOption = document.createElement('div')
			earlyOption.setAttribute('role', 'option')
			earlyOption.textContent = 'Bergen'
			fixture.listbox.replaceChildren(earlyOption)
			fixture.host.removeAttribute('aria-busy')
			await waitForCondition('status speaks once', () => spoken.count === 1)
			requireValue(gates.get('early')).resolve()
			// Absence window: confirms promise resolution after manual clear writes no attribute or status sentence.
			await waitForDelay(VENEER_LISTBOX_STATUS_DELAY + 80)
			expect([
				busyWrites.calls.map(([value]) => value),
				spoken.calls.map(([line]) => line),
			]).toStrictEqual([[null], ['1 result']])

			await userEvent.fill(fixture.input, 'ri')
			await waitForCondition('first request leaves', () => gates.has('first'))
			await userEvent.fill(fixture.input, 'rig')
			await waitForCondition('second request leaves', () => gates.has('second'))
			requireValue(gates.get('first')).resolve()
			// Absence window: confirms an older resolved promise keeps aria-busy true for the newer request.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			requireValue(gates.get('second')).resolve()
			await waitForCondition(
				'newer request clears aria-busy',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)

			await userEvent.fill(fixture.input, 'es')
			await waitForCondition('escape request leaves', () => gates.has('escape'))
			await userEvent.keyboard('{Escape}')
			busyWatch.takeRecords()
			busyWrites.clear()
			requireValue(gates.get('escape')).resolve()
			// Absence window: confirms a promise resolving after Escape writes no aria-busy and keeps list closed.
			await waitForDelay(30)
			expect([listbox.shown, busyWrites.calls]).toStrictEqual([false, []])

			await userEvent.fill(fixture.input, 'fo')
			await waitForCondition('focusout request leaves', () => gates.has('focusout'))
			outside.focus()
			busyWatch.takeRecords()
			busyWrites.clear()
			requireValue(gates.get('focusout')).resolve()
			// Absence window: confirms a promise resolving after focusout writes no aria-busy and keeps list closed.
			await waitForDelay(30)
			expect([listbox.shown, busyWrites.calls]).toStrictEqual([false, []])
		} finally {
			mirror.disconnect()
			busyWatch.disconnect()
			statusWatch.disconnect()
			listbox.destroy()
			fixture.root.remove()
		}
	})
})
