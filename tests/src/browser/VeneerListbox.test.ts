import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import { attempt } from '@orkestrel/contract'
import styles from '../../../dist/src/styles/index.css?raw'
import type { VeneerListboxInterface, VeneerListboxSelection } from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { HIGHLIGHT_NAMES } from '@src/core'
import { VENEER_LISTBOX_SETTLE, VeneerListbox, readListboxAnatomy } from '@src/browser'
import { userEvent } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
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
		{ event: 'collapse', act: (listbox: VeneerListboxInterface) => void listbox.collapse() },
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
			expect(listbox.active).toBeUndefined()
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
				listbox.expand()
				listbox.activate(option)
				window.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
				expect(commits.count).toBe(0)
				expect(listbox.expanded).toBe(true)
				expect(listbox.active).toBe(option)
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
			listbox.expand()
			listbox.activate(option)
			window.addEventListener('keydown', (event) => event.preventDefault(), {
				capture: true,
				signal: stop.signal,
			})
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', press))
			expect([listbox.expanded, listbox.active === option, commits.count]).toEqual([true, true, 0])
			stop.abort()
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', press))
			expect([listbox.expanded, listbox.active === option, commits.count]).not.toEqual([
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
			expect(listbox.expanded).toBe(true)
			expect(listbox.active).toBeUndefined()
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
			expect(listbox.expand()).toBe(true)
			fixture.listbox.replaceChildren()
			await Promise.resolve()
			expect(listbox.expanded).toBe(false)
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
				listbox.expand()
				expect(listbox.activate(option)).toBe(true)
				option.setAttribute(name, 'true')
				await Promise.resolve()
				expect(listbox.active).toBeUndefined()
				expect(listbox.expanded).toBe(true)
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
			listbox.expand()
			listbox.next()
			expect(fixture.host.hasAttribute('data-vn-expanded')).toBe(true)
			expect(listbox.active).toBeDefined()
			fixture.listbox.replaceChildren()
			await waitForCondition('removed active option cleared', () => listbox.active === undefined)
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			const reading = await readAccessibilityNode(fixture.input)
			expect(reading.properties.activedescendant).toBeUndefined()
			listbox.collapse()
			expect(fixture.host.hasAttribute('data-vn-expanded')).toBe(false)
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
			expect(fixture.options.filter((option) => !option.hidden).map(({ id }) => id)).toEqual([
				expect.stringMatching(new RegExp(`^${fixture.listbox.id}-\\d+$`, 'u')),
				'authored-gdynia',
				expect.stringMatching(new RegExp(`^${fixture.listbox.id}-\\d+$`, 'u')),
				expect.stringMatching(new RegExp(`^${fixture.listbox.id}-\\d+$`, 'u')),
				expect.stringMatching(new RegExp(`^${fixture.listbox.id}-\\d+$`, 'u')),
				expect.stringMatching(new RegExp(`^${fixture.listbox.id}-\\d+$`, 'u')),
			])
			expect(new Set(fixture.options.map(({ id }) => id)).size).toBe(fixture.options.length)
			fixture.input.setAttribute('aria-controls', 'author-list')
			listbox.destroy()
			expect(listbox.destroyed).toBe(true)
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
			expect(late.id).not.toBe('')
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
				expect(listbox.active).toBe(option)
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
			expect(listbox.active).toBeUndefined()
			expect(empty.hidden).toBe(true)
			expect(listbox.expand()).toBe(false)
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
			expect(listbox.active).toBe(gdansk)
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.active).toBe(gdansk)
			await userEvent.keyboard('{ArrowUp}')
			expect(listbox.active).toBe(gdansk)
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
			expect(listbox.expand()).toBe(false)
			expect(listbox.expanded).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			// The control: a match outside the hidden group opens the list.
			fixture.input.value = 'kiel'
			expect(listbox.expand()).toBe(true)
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
				expect(listbox.expanded).toBe(false)
				expect(active.getAttribute('aria-selected')).toBe('true')
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(active.id)
				active.setAttribute('aria-disabled', 'true')
				active.textContent = 'Lisbon'
				await waitForCondition(
					'the collapsed refresh clears the invalid active option',
					() => listbox.active === undefined,
				)
				expect(active.hidden).toBe(true)
				expect(active.hasAttribute('aria-selected')).toBe(false)
				expect(active.hasAttribute('data-vn-active')).toBe(false)
				expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
				expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk'])
				expect(readListboxOptions(fixture.listbox, '[data-vn-active]')).toEqual([])
				expect(fixture.options.some((option) => option.hasAttribute('aria-selected'))).toBe(false)
				expect(listbox.count).toBe(1)
				expect([listbox.expanded, ...readListboxState(fixture)]).toEqual([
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
				expect(listbox.expanded).toBe(true)
				expect(listbox.active?.textContent).toBe(automatic ? 'Gdańsk' : undefined)
				await userEvent.keyboard('o')
				expect(listbox.active?.textContent).toBe(automatic ? 'Göteborg' : undefined)
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(
					automatic ? requireValue(listbox.active).id : null,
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
				expect(listbox.active).toBe(active)
				expect(active.getAttribute('aria-selected')).toBe('true')
				expect(fixture.input.getAttribute('aria-activedescendant')).toBe(active.id)
				expect(readListboxOptions(fixture.listbox, '[data-vn-active]')).toEqual(['Gdynia'])
				expect(fixture.input.value).toBe('gd')
				expect(listbox.expanded).toBe(true)
				expect(selections.count).toBe(0)
				active.remove()
				await waitForCondition(
					'the mutation refresh clears a removed active option',
					() => listbox.active === undefined,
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
			expect(listbox.expanded).toBe(true)
			expect(listbox.active?.textContent).toBe('Felixstowe')
			expect(fixture.frame.scrollTop).toBeGreaterThan(0)
			const last = requireValue(listbox.active).getBoundingClientRect()
			const frame = fixture.frame.getBoundingClientRect()
			expect(last.bottom).toBeLessThanOrEqual(frame.bottom)
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.active?.textContent).toBe('Gdańsk')
			expect(requireValue(listbox.active).getBoundingClientRect().top).toBeGreaterThanOrEqual(
				fixture.frame.getBoundingClientRect().top,
			)
			await userEvent.keyboard('{Escape}g')
			expect(listbox.active?.textContent).toBeUndefined()
			const seen: unknown[] = []
			for (const _ of [0, 1, 2, 3, 4, 5]) {
				await userEvent.keyboard('{ArrowDown}')
				seen.push(listbox.active?.textContent)
			}
			expect(seen).toEqual(['Gdańsk', 'Gdynia', 'Göteborg', 'Aalborg', 'Hamburg', 'Gdańsk'])
			expect(readListboxOptions(fixture.listbox, '[data-vn-active]')).toEqual(['Gdańsk'])
			await userEvent.keyboard('{ArrowUp}{ArrowUp}')
			expect(listbox.active?.textContent).toBe('Aalborg')
			expect(
				fixture.options.filter((option) => option.getAttribute('aria-selected') === 'true'),
			).toEqual([listbox.active])
			await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}')
			expect(listbox.active?.textContent).toBe('Aalborg')
			await userEvent.keyboard('{Home}')
			expect(listbox.active?.textContent).toBeUndefined()
			expect(readListboxOptions(fixture.listbox, '[data-vn-active]')).toEqual([])
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			expect(fixture.input.selectionStart).toBe(0)
			await userEvent.keyboard('{ArrowDown}{End}')
			expect(listbox.active?.textContent).toBeUndefined()
			expect(fixture.input.selectionStart).toBe(1)
			expect(listbox.expanded).toBe(true)
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			expect(listbox.expanded).toBe(false)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(listbox.expanded).toBe(true)
			expect(listbox.active?.textContent).toBeUndefined()
			expect(listbox.next()).toBe(true)
			expect(listbox.active?.textContent).toBe('Gdańsk')
			expect(listbox.previous()).toBe(true)
			expect(listbox.active?.textContent).toBe('Hamburg')
			expect(listbox.activate(fixture.options[5])).toBe(false)
			expect(listbox.activate(fixture.options[2])).toBe(false)
			expect(listbox.activate(fixture.options[1])).toBe(true)
			expect(listbox.activate(fixture.options[1])).toBe(false)
			expect(listbox.activate(undefined)).toBe(true)
			listbox.collapse()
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
			expect(listbox.expanded).toBe(true)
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
			expect(listbox.expanded).toBe(false)
		} finally {
			listbox.destroy()
			fixture.root.remove()
			outside.remove()
		}
	})

	it('ignores keys during composition and filters on compositionend', async () => {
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
			expect(fixture.options.some((option) => option.hidden)).toBe(false)
			expect(listbox.expanded).toBe(false)
			await sendProtocol('Input.insertText', { text: 'gd' })
			await waitForCondition('composition commits', () => listbox.expanded)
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
			expect([listbox.expanded, ...readListboxState(fixture)]).toEqual([
				false,
				false,
				'false',
				false,
			])
			expect(listbox.expand()).toBe(true)
			expect([listbox.expanded, ...readListboxState(fixture)]).toEqual([true, true, 'true', true])
			expect(listbox.expand()).toBe(false)
			expect(listbox.collapse()).toBe(true)
			expect([listbox.expanded, ...readListboxState(fixture)]).toEqual([
				false,
				false,
				'false',
				false,
			])
			expect(listbox.collapse()).toBe(false)
			fixture.input.value = 'zz'
			expect(listbox.expand()).toBe(false)
			fixture.input.value = ''
			expect(list.expand()).toBe(true)
			expect(inflow.frame.hasAttribute('popover')).toBe(false)
			expect(inflow.input.getAttribute('aria-expanded')).toBe('true')
			listbox.expand()
			window.dispatchEvent(new Event('blur'))
			expect(listbox.expanded).toBe(false)
			expect(list.expanded).toBe(true)
			listbox.expand()
			requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined).reset()
			expect(listbox.expanded).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(listbox.expanded).toBe(true)
			button.focus()
			expect(listbox.expanded).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			fixture.input.style.display = 'none'
			await waitForCondition('a hidden input closes the popup', () => !listbox.expanded)
			expect([listbox.expanded, ...readListboxState(fixture)]).toEqual([
				false,
				false,
				'false',
				false,
			])
			expect(listbox.expand()).toBe(false)
			fixture.input.style.display = ''
			fixture.input.disabled = true
			expect(listbox.expand()).toBe(false)
			fixture.input.disabled = false
			expect(listbox.expand()).toBe(true)
			fixture.root.remove()
			await waitForCondition('a removed host closes the popup', () => !listbox.expanded)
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
			expect(performance.now() - started).toBeGreaterThanOrEqual(VENEER_LISTBOX_SETTLE)
			expect(output.textContent).toBe('1 ports for gda')
			await waitForDelay(VENEER_LISTBOX_SETTLE)
			expect(writes.calls.filter(([text]) => text !== '')).toEqual([['1 ports for gda']])
			await userEvent.keyboard('{Backspace}')
			listbox.destroy()
			await waitForDelay(VENEER_LISTBOX_SETTLE + 100)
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
			expect(listbox.expand()).toBe(false)
			expect(listbox.write('Kiel')).toBe(false)
			expect(listbox.activate(fixture.options[0])).toBe(false)
		} finally {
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
})
