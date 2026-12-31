import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import type { VeneerAutocompleteEventMap, VeneerAutocompleteInterface } from '@src/browser'
import { createForm } from '@orkestrel/form'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	VENEER_AUTOCOMPLETE_EVENTS,
	VeneerAutocomplete,
	VeneerRegistry,
	createVeneerAutocomplete,
	createVeneerAutocompletePlugin,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createVeneer,
	createVeneerForm,
} from '@src/browser'
import { page, userEvent } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { COMPONENT_WAIT, readListboxOptions, renderListboxFixture } from '../../setupBrowser.js'
import {
	adoptSheet,
	releaseTouch,
	render,
	sendProtocol,
	sendTouch,
	tapTouch,
} from '@orkestrel/test/browser'

const sheets: Array<{ release(): void }> = []
const DOORS = [
	{ door: 'ArrowDown', open: () => userEvent.keyboard('{ArrowDown}') },
	{ door: 'ArrowUp', open: () => userEvent.keyboard('{ArrowUp}') },
	{ door: 'show', open: (field: VeneerAutocompleteInterface) => field.show() },
]
const AREA =
	'<div class="position-relative p-3"><label for="caret-note">Note</label><div data-vn-autocomplete data-vn-caret="@"><textarea class="form-control" id="caret-note" rows="8" autocomplete="off" spellcheck="false"></textarea><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Carriers"><div role="option" class="dropdown-item">Harborline</div><div role="option" class="dropdown-item">Northline Freight</div><div role="option" class="dropdown-item">Tern Haulage</div></div></div></div></div>'

describe('Autocomplete', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap), adoptSheet(styles))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it('dispatches the listbox state on its host as state.vn.autocomplete and through the state hook', async () => {
		const fixture = renderListboxFixture()
		const hooks = createRecorder<readonly [VeneerAutocompleteEventMap['state']]>()
		const events = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('state.vn.autocomplete', events.handler)
		const autocomplete = createVeneerAutocomplete(fixture.host, { on: { state: hooks.handler } })
		try {
			// Absence window: a report waits one task, and this covers several.
			await waitForDelay(30)
			expect(hooks.count).toBe(0)
			fixture.input.focus()
			await userEvent.keyboard('gd')
			await waitForCondition(
				'the typed state reports',
				() => hooks.calls.at(-1)?.[0].detail.count === 2,
			)
			const event = requireValue(hooks.calls.at(-1)?.[0])
			expect(event.detail).toEqual({ shown: true, current: undefined, count: 2 })
			expect([event.target, event.bubbles, event.cancelable]).toEqual([fixture.host, true, false])
			expect(events.calls.at(-1)?.[0]).toBe(event)
			await userEvent.keyboard('{ArrowDown}')
			await waitForCondition(
				'the active option reports',
				() => hooks.calls.at(-1)?.[0].detail.current === fixture.options[0],
			)
			const reported = hooks.count
			autocomplete.hide()
			autocomplete.destroy()
			await waitForDelay(30)
			expect(hooks.count).toBe(reported)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('writes a suggestion picked while its text still composes and stays closed', async () => {
		const fixture = renderListboxFixture()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			fixture.input.focus()
			await sendProtocol('Input.imeSetComposition', {
				text: 'gd',
				selectionStart: 2,
				selectionEnd: 2,
			})
			expect(autocomplete.shown).toBe(true)
			await userEvent.click(requireValue(fixture.options[1]))
			expect(fixture.input.value).toBe('gdynia')
			// Absence window: a late composition event would reopen the popup within a few tasks.
			await waitForDelay(30)
			expect([fixture.input.value, autocomplete.shown]).toEqual(['gdynia', false])
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('opens the list at the word the caret of a text area stands in, completes that word alone, and leaves the field as authored on destroy', async () => {
		const viewport = [innerWidth, innerHeight] as const
		await page.viewport(390, 844)
		const root = render(AREA)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const field = requireValue(host.querySelector('textarea'))
		const frame = requireValue(host.querySelector<HTMLElement>('[popover]'))
		const authored = host.outerHTML
		const autocomplete = createVeneerAutocomplete(host)
		try {
			expect(autocomplete.input).toBe(field)
			expect(
				['role', 'aria-expanded', 'aria-autocomplete', 'aria-haspopup'].map((name) =>
					field.getAttribute(name),
				),
			).toStrictEqual([null, null, 'list', 'listbox'])
			field.focus()
			await userEvent.keyboard('Offer to ')
			expect(autocomplete.shown).toBe(false)
			await userEvent.keyboard('@')
			expect([autocomplete.shown, autocomplete.choices?.count]).toStrictEqual([true, 3])
			const line = Number.parseFloat(getComputedStyle(field).lineHeight)
			const first = frame.getBoundingClientRect()
			const box = field.getBoundingClientRect()
			expect(first.left).toBeGreaterThan(box.left + 40)
			expect(first.right).toBeLessThanOrEqual(box.right + 1)
			expect(first.width).toBeCloseTo(256, 0)
			expect(first.top - box.top).toBeGreaterThan(line)
			expect(first.top - box.top).toBeLessThan(line * 2)

			await userEvent.keyboard('te')
			expect(autocomplete.choices?.count).toBe(1)
			expect(frame.getBoundingClientRect().left).toBeCloseTo(first.left, 1)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(field.value).toBe('Offer to Tern Haulage ')
			expect(autocomplete.shown).toBe(false)

			await userEvent.keyboard('{Enter}{Enter}Then @har')
			expect(field.value).toBe('Offer to Tern Haulage \n\nThen @har')
			const third = frame.getBoundingClientRect()
			expect(third.top - first.top).toBeCloseTo(line * 2, 0)
			await userEvent.keyboard(' first')
			expect(autocomplete.shown).toBe(false)
			field.setSelectionRange(31, 31)
			expect(autocomplete.show()).toBe(true)
			expect(autocomplete.select(requireValue(autocomplete.listbox.querySelector('div')))).toBe(
				true,
			)
			expect(field.value).toBe('Offer to Tern Haulage \n\nThen Harborline first')
			expect([field.selectionStart, field.selectionEnd]).toStrictEqual([40, 40])
			autocomplete.destroy()
			field.value = ''
			expect(host.outerHTML.replace(' style=""', '')).toBe(authored)
		} finally {
			autocomplete.destroy()
			root.remove()
			await page.viewport(...viewport)
		}
	})

	it('leaves the keys of a text area alone away from a marked word, and closes when the caret leaves the word', async () => {
		const root = render(AREA)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const field = requireValue(host.querySelector('textarea'))
		const autocomplete = createVeneerAutocomplete(host)
		try {
			field.focus()
			await userEvent.keyboard('desk@tern{Enter}Ask @ha{Enter}{ArrowUp}{ArrowUp}')
			expect(autocomplete.shown).toBe(false)
			expect(field.selectionStart).toBe(0)
			await userEvent.keyboard('{ArrowDown}{End}')
			expect([field.selectionStart, autocomplete.shown]).toStrictEqual([17, false])
			expect(autocomplete.show()).toBe(true)
			await userEvent.keyboard('{Escape}')
			expect(autocomplete.shown).toBe(false)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('{ArrowLeft}')
			await waitForDelay(30)
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('{Home}')
			await waitForCondition('the list closes', () => !autocomplete.shown)
			await userEvent.keyboard('{End}{Alt>}{ArrowDown}{/Alt}{ArrowDown}{Tab}')
			expect(field.value).toBe('desk@tern\nAsk Harborline \n')
			expect(document.activeElement).toBe(field)
			expect(host.querySelector('[style]')).toBeNull()
		} finally {
			autocomplete.destroy()
			root.remove()
		}
	})

	it('leaves no anchor in the host when a text area scrolls over its closed list', async () => {
		const root = render(AREA)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const field = requireValue(host.querySelector('textarea'))
		const frame = requireValue(host.querySelector<HTMLElement>('[popover]'))
		const autocomplete = createVeneerAutocomplete(host)
		field.value = `${'Bay\n'.repeat(40)}Ask @ha`
		field.focus()
		field.setSelectionRange(field.value.length, field.value.length)
		try {
			expect(autocomplete.show()).toBe(true)
			expect(host.querySelectorAll('span[aria-hidden]')).toHaveLength(1)
			await userEvent.keyboard('{Escape}')
			expect(host.querySelectorAll('span[aria-hidden]')).toHaveLength(0)
			field.scrollTop = 0
			await waitForDelay(50)
			expect(host.querySelectorAll('span[aria-hidden]')).toHaveLength(0)
			frame.addEventListener('beforetoggle', (event) => event.preventDefault(), { once: true })
			expect(autocomplete.show()).toBe(false)
			expect(host.querySelectorAll('span[aria-hidden]')).toHaveLength(0)
		} finally {
			autocomplete.destroy()
			root.remove()
		}
	})

	it.each([
		{ name: 'disabled', block: (input: HTMLInputElement) => (input.disabled = true) },
		{ name: 'read-only', block: (input: HTMLInputElement) => (input.readOnly = true) },
	])(
		'writes nothing from a click on a row of an open list whose field turned $name',
		async ({ block }) => {
			const fixture = renderListboxFixture()
			const autocomplete = createVeneerAutocomplete(fixture.host)
			const inputs = createRecorder<readonly [Event]>()
			try {
				fixture.input.focus()
				await userEvent.keyboard('gd')
				expect(autocomplete.shown).toBe(true)
				block(fixture.input)
				fixture.input.addEventListener('input', inputs.handler)
				fixture.input.addEventListener('change', inputs.handler)
				requireValue(fixture.options[0]).click()
				expect([fixture.input.value, inputs.calls.length]).toStrictEqual(['gd', 0])
			} finally {
				autocomplete.destroy()
				fixture.root.remove()
			}
		},
	)

	it('opens the list of a text area under the field in a browser that gives no range over its text', async () => {
		const root = render(AREA)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const field = requireValue(host.querySelector('textarea'))
		const frame = requireValue(host.querySelector<HTMLElement>('[popover]'))
		Object.defineProperty(field, 'createValueRange', { value: undefined })
		const autocomplete = createVeneerAutocomplete(host)
		try {
			field.focus()
			await userEvent.keyboard('@')
			expect(autocomplete.shown).toBe(true)
			expect(frame.getBoundingClientRect().top).toBeGreaterThanOrEqual(
				field.getBoundingClientRect().bottom,
			)
		} finally {
			autocomplete.destroy()
			root.remove()
		}
	})

	it.each([
		['no mark', AREA.replace('data-vn-caret="@"', 'data-vn-caret=" "')],
		['no text area', AREA.replace(/<textarea.*<\/textarea>/u, '')],
		['a text area the browser fills in', AREA.replace('autocomplete="off"', 'autocomplete="on"')],
		['a frame in flow', AREA.replace('popover="manual"', '')],
		[
			'an input group around its list',
			AREA.replace('popover="manual">', 'popover="manual"><div class="input-group">').replace(
				'</div></div></div></div>',
				'</div></div></div></div></div>',
			),
		],
		[
			'two empty rows',
			AREA.replace(
				'popover="manual">',
				'popover="manual"><div data-vn-empty>None</div><div data-vn-empty>Nothing</div>',
			),
		],
		[
			'an empty row inside its list',
			AREA.replace('aria-label="Carriers">', 'aria-label="Carriers"><div data-vn-empty>None</div>'),
		],
	])(
		'refuses a data-vn-caret host with %s with LISTBOX_ANATOMY and writes nothing',
		(_, markup) => {
			const root = render(markup)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
			const authored = host.outerHTML
			try {
				expect(() => createVeneerAutocomplete(host)).toThrow(
					expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
				)
				expect(host.outerHTML).toBe(authored)
			} finally {
				root.remove()
			}
		},
	)

	it('adopts a data-vn-caret host that stands inside an input group', () => {
		const root = render(`<div class="input-group">${AREA}</div>`)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const autocomplete = createVeneerAutocomplete(host)
		try {
			expect(autocomplete.input).toBe(host.querySelector('textarea'))
		} finally {
			autocomplete.destroy()
			root.remove()
		}
	})

	it('empties the field through clear with one input and one change event, and refuses a clear made during a commit', () => {
		const fixture = renderListboxFixture()
		const events = createRecorder<readonly [string, string]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			on: { select: () => autocomplete.clear() },
		})
		try {
			fixture.input.value = 'gd'
			for (const name of ['input', 'change'])
				fixture.input.addEventListener(name, (event) =>
					events.handler(event.type, fixture.input.value),
				)
			expect(autocomplete.select(requireValue(fixture.options[0]))).toBe(true)
			const chosen = fixture.input.value
			expect(events.calls).toStrictEqual([
				['input', chosen],
				['change', chosen],
			])
			autocomplete.clear()
			expect(events.calls.slice(2)).toStrictEqual([
				['input', ''],
				['change', ''],
			])
			fixture.input.value = 'gd'
			autocomplete.destroy()
			autocomplete.clear()
			expect([fixture.input.value, events.count]).toStrictEqual(['gd', 4])
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the text through clear on a disabled or read-only field, without an event, and closes an open list', () => {
		const fixture = renderListboxFixture()
		const fieldset = document.createElement('fieldset')
		fixture.host.before(fieldset)
		fieldset.append(fixture.host)
		const events = createRecorder<readonly [string]>()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			fixture.input.value = 'gd'
			for (const name of ['input', 'change'])
				fixture.input.addEventListener(name, () => events.handler(name))
			for (const [element, state] of [
				[fixture.input, 'disabled'],
				[fixture.input, 'readonly'],
				[fieldset, 'disabled'],
			] as const) {
				expect(autocomplete.show()).toBe(true)
				element.setAttribute(state, '')
				autocomplete.clear()
				expect([fixture.input.value, autocomplete.shown, events.count]).toStrictEqual([
					'gd',
					false,
					0,
				])
				element.removeAttribute(state)
			}
			autocomplete.clear()
			expect([fixture.input.value, events.count]).toStrictEqual(['', 2])
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('accepts a call made from the change event that ends a commit', () => {
		const fixture = renderListboxFixture()
		const field = createVeneerAutocomplete(fixture.host)
		const answers = createRecorder<readonly [string, boolean, boolean]>()
		try {
			fixture.host.addEventListener(
				engines.VENEER_AUTOCOMPLETE_EVENTS.change,
				() => answers.handler(fixture.input.value, field.shown, field.show()),
				{ once: true },
			)
			expect(field.show()).toBe(true)
			expect(field.select(requireValue(fixture.options[1]))).toBe(true)
			expect(answers.calls).toStrictEqual([['gdynia', false, true]])
			expect(field.shown).toBe(true)
		} finally {
			field.destroy()
			fixture.root.remove()
		}
	})

	it('exposes its live choices and clears them after parent cleanup', () => {
		const fixture = renderListboxFixture()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			const choices = requireValue(autocomplete.choices)
			expect(choices.listbox).toBe(autocomplete.listbox)
			fixture.input.value = 'Gda'
			expect(autocomplete.show()).toBe(true)
			expect(choices.shown).toBe(true)
			const option = requireValue(
				fixture.listbox.querySelector<HTMLElement>('[role="option"]:not([hidden])'),
			)
			choices.activate(option)
			expect(autocomplete.current).toBe(option)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
			expect(choices.hide()).toBe(true)
			expect(autocomplete.shown).toBe(false)
			autocomplete.show()
			expect(autocomplete.choices).toBe(choices)
			autocomplete.destroy()
			expect(autocomplete.choices).toBeUndefined()
			expect(choices.destroyed).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})
	it.each(['+400', '400.', '0x190', ' 400', 'Infinity'])(
		'delays zero for the debounce text %j, which the HTML number grammar refuses',
		async (text) => {
			const fixture = renderListboxFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.host.setAttribute('data-vn-debounce', text)
			const queries = createRecorder<readonly [VeneerAutocompleteEventMap['query']]>()
			const autocomplete = createVeneerAutocomplete(fixture.host, {
				on: { query: queries.handler },
			})
			try {
				fixture.input.focus()
				await userEvent.keyboard('g')
				await waitForDelay(100)
				expect(queries.count).toBe(1)
			} finally {
				autocomplete.destroy()
				fixture.root.remove()
			}
		},
	)
	it('cancels remote debounce on teardown and active work on dismissal or composition', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '80')
		const queries = createRecorder<readonly [VeneerAutocompleteEventMap['query']]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, { on: { query: queries.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			autocomplete.destroy()
			await waitForDelay(100)
			expect(queries.count).toBe(0)
			expect(fixture.host.hasAttribute('aria-busy')).toBe(false)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
		const active = renderListboxFixture({ empty: true })
		active.host.setAttribute('data-vn-filter', 'none')
		active.host.setAttribute('data-vn-debounce', 'invalid')
		const field = createVeneerAutocomplete(active.host, { on: { query: queries.handler } })
		try {
			active.input.focus()
			await userEvent.keyboard('g')
			await waitForCondition('query before composition', () => queries.count === 1)
			await sendProtocol('Input.imeSetComposition', {
				text: 'gd',
				selectionStart: 2,
				selectionEnd: 2,
			})
			expect(queries.calls[0]?.[0].detail.signal.aborted).toBe(true)
			await waitForDelay(20)
			expect(queries.count).toBe(1)
			await sendProtocol('Input.insertText', { text: 'gd' })
			await waitForCondition('query after composition', () => queries.count === 2)
			field.hide()
			expect(queries.calls[1]?.[0].detail.signal.aborted).toBe(true)
			expect(active.host.getAttribute('aria-busy')).toBe('false')
			await waitForDelay(20)
			expect(field.shown).toBe(false)
		} finally {
			field.destroy()
			active.root.remove()
		}
	})

	it('debounces remote queries, aborts superseded work, and suppresses counts until completion', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '40')
		fixture.listbox.replaceChildren()
		const loading = document.createElement('p')
		loading.setAttribute('data-vn-slow', '')
		loading.textContent = 'Loading ports'
		loading.hidden = true
		fixture.frame.append(loading)
		const queries = createRecorder<readonly [VeneerAutocompleteEventMap['query']]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, { on: { query: queries.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			expect(autocomplete.shown).toBe(true)
			expect(loading.hidden).toBe(false)
			await waitForCondition('first remote query', () => queries.count === 1)
			const first = requireValue(queries.calls[0]?.[0])
			expect(first.detail.query).toBe('g')
			expect(first.cancelable).toBe(false)
			await userEvent.keyboard('d')
			expect(first.detail.signal.aborted).toBe(true)
			await waitForCondition('replacement query', () => queries.count === 2)
			await waitForDelay(550)
			expect(fixture.host.querySelector('output')?.textContent).toBe('')
			const option = document.createElement('div')
			option.setAttribute('role', 'option')
			option.textContent = 'Remote recommendation'
			fixture.listbox.replaceChildren(option)
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition(
				'remote result announced',
				() => fixture.host.querySelector('output')?.textContent === '1 result',
			)
			expect(loading.hidden).toBe(true)
			expect(option.hidden).toBe(false)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(fixture.input.value).toBe('Remote recommendation')
			expect(queries.count).toBe(2)
			await userEvent.keyboard('x')
			await waitForCondition('query before empty response', () => queries.count === 3)
			fixture.listbox.replaceChildren()
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition(
				'empty remote popup closes without an empty row',
				() => !autocomplete.shown,
			)
			autocomplete.destroy()
			expect(queries.calls[2]?.[0].detail.signal.aborted).toBe(true)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('opens on typed matches, stays closed on a blank query, and closes when nothing matches', async () => {
		const fixture = renderListboxFixture()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			expect(autocomplete.element).toBe(fixture.host)
			expect(autocomplete.input).toBe(fixture.input)
			expect(autocomplete.listbox).toBe(fixture.listbox)
			fixture.input.focus()
			await userEvent.keyboard('{Space}')
			expect(autocomplete.shown).toBe(false)
			await userEvent.keyboard('{Backspace}gd')
			expect(autocomplete.shown).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(autocomplete.current).toBeUndefined()
			await userEvent.keyboard('x')
			expect(autocomplete.shown).toBe(false)
			expect(fixture.input.value).toBe('gdx')
			await userEvent.keyboard('{Backspace}')
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('{Backspace}{Backspace}')
			expect(autocomplete.shown).toBe(false)
			expect(autocomplete.show()).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
			expect(autocomplete.show()).toBe(false)
			expect(autocomplete.hide()).toBe(true)
			expect(autocomplete.hide()).toBe(false)
			fixture.input.value = 'zz'
			expect(autocomplete.show()).toBe(false)
			fixture.input.value = 'gd'
			expect(autocomplete.show()).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect([autocomplete.hide(), autocomplete.shown, fixture.input.value]).toEqual([
				true,
				false,
				'gd',
			])
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('opens on show() with blank typed text while typing alone keeps the popup closed', async () => {
		const fixture = renderListboxFixture()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Space}')
			expect(autocomplete.shown).toBe(false)
			expect(autocomplete.show()).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
			expect(autocomplete.current).toBeUndefined()
			expect(fixture.input.value).toBe(' ')
			await userEvent.keyboard('{Backspace}')
			expect(autocomplete.shown).toBe(false)
			expect(autocomplete.show()).toBe(true)
			expect(fixture.input.value).toBe('')
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('opens every option on ArrowDown from a blank field and none active on Alt+ArrowDown', async () => {
		const fixture = renderListboxFixture()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(autocomplete.shown).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
			expect(autocomplete.current?.textContent).toBe('Gdańsk')
			await userEvent.keyboard('{Escape}')
			expect(autocomplete.shown).toBe(false)
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(autocomplete.shown).toBe(true)
			expect(autocomplete.current).toBeUndefined()
			await userEvent.keyboard('{Escape}{ArrowUp}')
			expect(autocomplete.current?.textContent).toBe('Felixstowe')
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('commits the active option on Enter without submitting its form and lets Enter submit with none active', async () => {
		const fixture = renderListboxFixture({ form: true })
		const submits = createRecorder<readonly [Event]>()
		const order: string[] = []
		fixture.root.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		for (const name of [
			'input',
			'change',
			VENEER_AUTOCOMPLETE_EVENTS.select,
			VENEER_AUTOCOMPLETE_EVENTS.change,
		])
			fixture.root.addEventListener(name, (event) =>
				order.push(event instanceof InputEvent ? `${name}:${event.inputType}` : name),
			)
		const changes = createRecorder<readonly [VeneerAutocompleteEventMap['change']]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, { on: { change: changes.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('klai{ArrowDown}')
			order.length = 0
			await userEvent.keyboard('{Enter}')
			expect(submits.count).toBe(0)
			expect(fixture.input.value).toBe('klaipeda')
			expect(autocomplete.shown).toBe(false)
			expect(order).toEqual([
				VENEER_AUTOCOMPLETE_EVENTS.select,
				'input:insertReplacementText',
				'change',
				VENEER_AUTOCOMPLETE_EVENTS.change,
			])
			expect(changes.calls[0]?.[0].detail).toEqual({
				option: fixture.options[4],
				value: 'klaipeda',
				label: 'Klaipėda',
				by: 'keyboard',
			})
			expect(changes.calls[0]?.[0].cancelable).toBe(false)
			expect(document.activeElement).toBe(fixture.input)
			expect(fixture.input.selectionStart).toBe('klaipeda'.length)
			await userEvent.keyboard('{Enter}')
			expect(submits.count).toBe(1)
			await userEvent.keyboard('{Backspace}{ArrowDown}{Alt>}{ArrowUp}{/Alt}{Alt>}{ArrowDown}{/Alt}')
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('{Enter}')
			expect(autocomplete.shown).toBe(false)
			expect(submits.count).toBe(2)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('writes the value through insertReplacementText input and change events the form binding reads', async () => {
		const fixture = renderListboxFixture({ form: true })
		const next = document.createElement('input')
		next.name = 'note'
		next.setAttribute('aria-label', 'Note')
		fixture.root.append(next)
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const model = createForm({
			fields: [
				{ name: 'port', control: 'text' },
				{ name: 'note', control: 'text' },
			],
		})
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('rot')
			expect(model.values.port).toBe('rot')
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(fixture.input.value).toBe('rotterdam')
			expect(model.values.port).toBe('rotterdam')
			expect(model.dirty).toBe(true)
			expect(model.touched.has('port')).toBe(false)
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(next)
			expect(model.touched.has('port')).toBe(true)
			expect(model.values.port).toBe('rotterdam')
		} finally {
			autocomplete.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
		}
	})

	it('commits on Tab, keeps the text on Escape, and closes on blur and form reset', async () => {
		const fixture = renderListboxFixture({ form: true })
		const next = document.createElement('button')
		next.type = 'button'
		next.textContent = 'Next field'
		fixture.root.append(next)
		const changes = createRecorder<readonly [Event]>()
		fixture.host.addEventListener('change.vn.autocomplete', changes.handler)
		const autocomplete = createVeneerAutocomplete(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('hel{ArrowDown}')
			expect(autocomplete.shown).toBe(false)
			await userEvent.keyboard('{Backspace}{Backspace}{Backspace}ham{ArrowDown}{Tab}')
			expect(fixture.input.value).toBe('hamburg')
			expect(document.activeElement).toBe(next)
			expect(autocomplete.shown).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}ki')
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('{Escape}')
			expect(autocomplete.shown).toBe(false)
			expect(fixture.input.value).toBe('ki')
			await userEvent.keyboard('{Escape}')
			expect(fixture.input.value).toBe('ki')
			await userEvent.keyboard('e')
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('{Tab}')
			expect(autocomplete.shown).toBe(false)
			expect(fixture.input.value).toBe('kie')
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(autocomplete.shown).toBe(true)
			expect(changes.count).toBe(1)
			requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined).reset()
			expect([autocomplete.shown, fixture.input.value]).toEqual([false, ''])
			// Absence window: a report of the restored text would wait one task at most.
			await waitForDelay(30)
			expect(changes.count).toBe(1)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('vetoes a selection through the select hook and keeps the text and the popup', async () => {
		const fixture = renderListboxFixture()
		const changes = createRecorder<readonly [VeneerAutocompleteEventMap['change']]>()
		const proposals = createRecorder<readonly [VeneerAutocompleteEventMap['select']]>()
		const lifted = new AbortController()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			on: {
				select: (event) => {
					proposals.handler(event)
					if (!lifted.signal.aborted) event.preventDefault()
				},
				change: changes.handler,
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('tal{ArrowDown}{Enter}')
			expect(proposals.count).toBe(1)
			expect(proposals.calls[0]?.[0].cancelable).toBe(true)
			expect(fixture.input.value).toBe('tal')
			expect(autocomplete.shown).toBe(true)
			expect(autocomplete.current?.textContent).toBe('Tallinn')
			expect(changes.count).toBe(0)
			expect(autocomplete.select(requireValue(fixture.options[0]))).toBe(false)
			lifted.abort()
			const disabled = requireValue(fixture.options[1])
			disabled.setAttribute('aria-disabled', 'true')
			expect(autocomplete.select(disabled)).toBe(false)
			expect(autocomplete.select(document.createElement('div'))).toBe(false)
			expect(autocomplete.select(requireValue(fixture.options[0]))).toBe(true)
			expect(fixture.input.value).toBe('gdansk')
			expect(changes.calls[0]?.[0].detail.by).toBe('api')
			expect(proposals.count).toBe(3)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('selects on the first touch tap at 390 while the input keeps focus, and a touch drag scrolls without a pick', async () => {
		const width = innerWidth
		const height = innerHeight
		await page.viewport(390, 844)
		const fixture = renderListboxFixture()
		const changes = createRecorder<readonly [VeneerAutocompleteEventMap['change']]>()
		const blurs = createRecorder<readonly [FocusEvent]>()
		fixture.input.addEventListener('blur', blurs.handler)
		const autocomplete = createVeneerAutocomplete(fixture.host, { on: { change: changes.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}')
			expect(fixture.frame.getBoundingClientRect().width).toBe(
				fixture.host.getBoundingClientRect().width,
			)
			expect(requireValue(fixture.options[0]).getBoundingClientRect().height).toBe(44)
			await sendProtocol('Emulation.setTouchEmulationEnabled', {
				enabled: true,
				maxTouchPoints: 1,
			})
			const option = requireValue(fixture.options[3])
			await sendTouch('touchStart', option, { x: 40, y: 20 })
			for (const y of [10, -10, -30]) await sendTouch('touchMove', option, { x: 40, y })
			const resting = {
				x: option.getBoundingClientRect().left + 40,
				y: option.getBoundingClientRect().top - 50,
			}
			await sendTouch('touchMove', option, { x: 40, y: -50 })
			// Rest before lifting so the next tap does not stop a fling instead of clicking.
			for (const _ of Array.from({ length: 6 })) {
				await waitForDelay(30)
				await sendTouch('touchMove', option, {
					x: resting.x - option.getBoundingClientRect().left,
					y: resting.y - option.getBoundingClientRect().top,
				})
			}
			await sendTouch('touchEnd')
			await waitForCondition('the touch drag scrolls the frame', () => fixture.frame.scrollTop > 0)
			expect(changes.count).toBe(0)
			expect(autocomplete.shown).toBe(true)
			expect(document.activeElement).toBe(fixture.input)
			const target = requireValue(fixture.options[4])
			await tapTouch(target, COMPONENT_WAIT)
			await waitForCondition('the first tap commits', () => changes.count === 1)
			expect(changes.calls[0]?.[0].detail).toMatchObject({ value: 'klaipeda', by: 'pointer' })
			expect(fixture.input.value).toBe('klaipeda')
			expect(document.activeElement).toBe(fixture.input)
			expect(blurs.count).toBe(0)
			expect(autocomplete.shown).toBe(false)
		} finally {
			await releaseTouch()
			autocomplete.destroy()
			fixture.root.remove()
			await page.viewport(width, height)
		}
	})

	it('stays above an open modal and offcanvas panel and stops Escape at its open popup', async () => {
		for (const family of ['modal', 'offcanvas'] as const) {
			const fixture = renderListboxFixture()
			const panel = document.createElement('div')
			panel.className = family === 'modal' ? 'modal' : 'offcanvas offcanvas-start'
			panel.tabIndex = -1
			panel.setAttribute('aria-label', 'Dispatch')
			panel.innerHTML =
				family === 'modal'
					? '<div class="modal-dialog"><div class="modal-content"><div class="modal-body"></div></div></div>'
					: '<div class="offcanvas-body"></div>'
			requireValue(panel.querySelector('.modal-body, .offcanvas-body')).append(fixture.root)
			document.body.append(panel)
			const overlay =
				family === 'modal' ? createBootstrapModal(panel) : createBootstrapOffcanvas(panel)
			const autocomplete = createVeneerAutocomplete(fixture.host)
			try {
				overlay.show()
				await waitForCondition(`the ${family} shows`, () => overlay.phase === 'shown')
				fixture.input.focus()
				await userEvent.keyboard('{ArrowDown}')
				expect(autocomplete.shown).toBe(true)
				const option = requireValue(fixture.options[0]).getBoundingClientRect()
				expect(
					document.elementFromPoint(option.x + option.width / 2, option.y + option.height / 2),
				).toBe(fixture.options[0])
				await userEvent.keyboard('{Escape}')
				expect(autocomplete.shown).toBe(false)
				expect(overlay.phase).toBe('shown')
				expect(document.activeElement).toBe(fixture.input)
				await userEvent.keyboard('{Escape}')
				await waitForCondition(`the ${family} hides`, () => overlay.phase === 'hidden')
			} finally {
				autocomplete.destroy()
				overlay.dispose()
				panel.remove()
			}
		}
	})

	it('boots and recreates through the actual scope, factory, and shared registry', () => {
		const fixture = renderListboxFixture()
		const scope = createVeneer(fixture.root, { plugins: [createVeneerAutocompletePlugin()] })
		try {
			const first = requireValue(
				new VeneerRegistry(document).component(createVeneerAutocompletePlugin(), fixture.host),
			)
			expect(first).toBeInstanceOf(VeneerAutocomplete)
			expect(fixture.input.getAttribute('role')).toBe('combobox')
			expect(createVeneerAutocomplete(fixture.host)).toBe(first)
			scope.destroy()
			expect(first.destroyed).toBe(true)
			expect(fixture.input.hasAttribute('role')).toBe(false)
			const replacement = createVeneerAutocomplete(fixture.host)
			expect(replacement).not.toBe(first)
			replacement.destroy()
		} finally {
			scope.destroy()
			fixture.root.remove()
		}
	})

	it('reports AUTOCOMPLETE_MARKER for an unmarked host', () => {
		const fixture = renderListboxFixture({ marker: 'data-port' })
		try {
			expect(() => createVeneerAutocomplete(fixture.host)).toThrow(
				expect.objectContaining({ code: 'AUTOCOMPLETE_MARKER' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('reports AUTOCOMPLETE_PRESENTATION for an in-flow listbox', () => {
		const fixture = renderListboxFixture({ popup: false })
		try {
			expect(() => createVeneerAutocomplete(fixture.host)).toThrow(
				expect.objectContaining({ code: 'AUTOCOMPLETE_PRESENTATION' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('refuses an option it does not take and a value of another form with AUTOCOMPLETE_OPTIONS', () => {
		const fixture = renderListboxFixture()
		try {
			for (const text of ['{"delay":80}', '{"min":"2"}', '{"pressable":"yes"}', '{"on":true}'])
				expect(() => createVeneerAutocomplete(fixture.host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'AUTOCOMPLETE_OPTIONS' }),
				)
			const autocomplete = createVeneerAutocomplete(fixture.host, JSON.parse('{"min":2}'))
			expect(autocomplete.destroyed).toBe(false)
			autocomplete.destroy()
		} finally {
			fixture.root.remove()
		}
	})

	it('lists no option and asks nothing under the least characters, and announces the sentence that describe returns', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		requireValue(fixture.options[1]).setAttribute('aria-disabled', 'true')
		const queries = createRecorder<readonly [string]>()
		const notices = createRecorder<readonly [number, string, number, boolean]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			min: 2,
			describe: (count, query, disabled, more) => {
				notices.handler(count, query, disabled, more)
				return `${count} open and ${disabled} closed for ${query}`
			},
			on: { query: ({ detail }) => queries.handler(detail.query) },
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			// Absence window: a query of no delay waits one task.
			await waitForDelay(30)
			expect([queries.count, readListboxOptions(fixture.listbox)]).toEqual([0, []])
			await userEvent.keyboard('d')
			await waitForCondition('the least text is asked', () => queries.count === 1)
			expect(queries.calls).toEqual([['gd']])
			fixture.listbox.replaceChildren(...fixture.options.slice(0, 2))
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition(
				'the sentence is announced',
				() => fixture.host.querySelector('output')?.textContent === '1 open and 1 closed for gd',
			)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(notices.calls.at(-1)).toEqual([1, 'gd', 1, false])
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('calls each listener of on for its own event alone', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		const calls = createRecorder<readonly [string, string]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			on: {
				query: ({ type }) => calls.handler('query', type),
				select: ({ type }) => calls.handler('select', type),
				change: ({ type }) => calls.handler('change', type),
				state: ({ type }) => calls.handler('state', type),
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('g')
			await waitForCondition('the text is asked', () => calls.count > 0)
			fixture.host.setAttribute('aria-busy', 'false')
			expect(autocomplete.select(requireValue(fixture.options[0]))).toBe(true)
			await waitForCondition('the state reports', () =>
				calls.calls.some(([hook]) => hook === 'state'),
			)
			expect(
				[...new Set(calls.calls.map((call) => call.join(' ')))].toSorted((left, right) =>
					left.localeCompare(right, 'en'),
				),
			).toEqual([
				'change change.vn.autocomplete',
				'query query.vn.autocomplete',
				'select select.vn.autocomplete',
				'state state.vn.autocomplete',
			])
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('rejects invalid anatomy and rolls back registry construction failures', () => {
		const fixture = renderListboxFixture()
		const inflow = renderListboxFixture({ popup: false })
		const unmarked = renderListboxFixture({ marker: 'data-port' })
		try {
			expect(() => createVeneerAutocomplete(inflow.host)).toThrow(
				expect.objectContaining({ code: 'AUTOCOMPLETE_PRESENTATION' }),
			)
			expect(() => createVeneerAutocomplete(unmarked.host)).toThrow(
				expect.objectContaining({ code: 'AUTOCOMPLETE_MARKER' }),
			)
			fixture.input.removeAttribute('autocomplete')
			expect(() => createVeneerAutocomplete(fixture.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
			fixture.input.setAttribute('autocomplete', 'off')
			const context = new VeneerRegistry(document).context(createVeneerAutocompletePlugin())
			const first = new VeneerAutocomplete(fixture.host, context)
			expect(() => new VeneerAutocomplete(fixture.host, context)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(fixture.host)).toBe(first)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			expect(fixture.input.getAttribute('role')).toBe('combobox')
			first.destroy()
			expect(fixture.input.hasAttribute('role')).toBe(false)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
			expect(inflow.input.hasAttribute('role')).toBe(false)
		} finally {
			new VeneerRegistry(document)
				.component(createVeneerAutocompletePlugin(), fixture.host)
				?.destroy()
			fixture.root.remove()
			inflow.root.remove()
			unmarked.root.remove()
		}
	})

	it('opens the matches of the text on a press where the host asks for it, and every option over an empty field', async () => {
		const fixture = renderListboxFixture()
		fixture.host.setAttribute('data-vn-pressable', '')
		const plain = renderListboxFixture()
		const autocomplete = createVeneerAutocomplete(fixture.host)
		const control = createVeneerAutocomplete(plain.host)
		try {
			await userEvent.click(plain.input)
			expect(control.shown).toBe(false)
			await userEvent.click(fixture.input)
			expect([autocomplete.shown, autocomplete.current]).toEqual([true, undefined])
			expect(readListboxOptions(fixture.listbox)).toHaveLength(16)
			await userEvent.click(fixture.input)
			expect(autocomplete.shown).toBe(true)
			await userEvent.keyboard('gd{Escape}')
			expect(autocomplete.shown).toBe(false)
			await userEvent.click(fixture.input)
			expect(autocomplete.shown).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
		} finally {
			autocomplete.destroy()
			control.destroy()
			fixture.root.remove()
			plain.root.remove()
		}
	})

	it('asks a remote source on a press for a text its rows do not answer, and shows the rows that answer it', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.listbox.replaceChildren()
		fixture.input.value = 'gd'
		const queries = createRecorder<readonly [VeneerAutocompleteEventMap['query']]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			pressable: true,
			on: { query: queries.handler },
		})
		try {
			await userEvent.click(fixture.input)
			await waitForCondition('the press asks', () => queries.count === 1)
			expect(queries.calls[0]?.[0].detail.query).toBe('gd')
			expect([autocomplete.shown, fixture.empty?.hidden]).toEqual([true, true])
			fixture.listbox.replaceChildren(...fixture.options.slice(0, 2))
			fixture.host.setAttribute('aria-busy', 'false')
			await Promise.resolve()
			await userEvent.keyboard('{Escape}')
			await userEvent.click(fixture.input)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			// Absence window: a debounced query of no delay waits one task.
			await waitForDelay(30)
			expect(queries.count).toBe(1)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it.each(
		DOORS.flatMap((entry) => [
			{ ...entry, rows: ['slow'] as const },
			{ ...entry, rows: [] as const },
		]),
	)(
		'asks for the blank text on $door after the text before it was cleared, and opens on the answer, with the state rows $rows',
		async ({ open, rows }) => {
			const fixture = renderListboxFixture({ rows })
			const { host, input, listbox } = fixture
			host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const field = createVeneerAutocomplete(host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				input.focus()
				await userEvent.keyboard('gd')
				await waitForCondition('the typed text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				listbox.replaceChildren(...fixture.options.slice(0, 2))
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()

				const asked = queries.count
				host.setAttribute('data-vn-debounce', '60000')
				await userEvent.keyboard('{Backspace}{Backspace}')
				input.blur()
				input.focus()
				expect([queries.count, field.shown]).toEqual([asked, false])

				host.setAttribute('data-vn-debounce', '0')
				await open(field)
				expect([field.shown, readListboxOptions(listbox)]).toEqual([rows.length > 0, []])
				await waitForCondition('the opening asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual([''])
				listbox.replaceChildren(...fixture.options)
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect([field.shown, field.current]).toEqual([true, undefined])
				expect(readListboxOptions(listbox)).toHaveLength(16)
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(DOORS)(
		'asks for typed text on $door after its query was dismissed, and never lists the rows of the text before it',
		async ({ open }) => {
			const fixture = renderListboxFixture({ rows: ['slow'] })
			const { host, input, listbox } = fixture
			host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const field = createVeneerAutocomplete(host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				input.focus()
				await userEvent.keyboard('gd')
				await waitForCondition('the first text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				listbox.replaceChildren(...fixture.options.slice(0, 2))
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()

				const asked = queries.count
				host.setAttribute('data-vn-debounce', '60000')
				input.select()
				await userEvent.keyboard('ro{Escape}')
				expect([input.value, queries.count, field.shown]).toEqual(['ro', asked, false])

				host.setAttribute('data-vn-debounce', '0')
				await open(field)
				expect([field.shown, readListboxOptions(listbox)]).toEqual([true, []])
				await waitForCondition('the opening asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual(['ro'])
				listbox.replaceChildren(...fixture.options.slice(5, 8))
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect([field.shown, field.current]).toEqual([true, undefined])
				expect(readListboxOptions(listbox)).toHaveLength(3)
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each([
		{ name: 'the default', plugin: undefined, markup: false, factory: undefined, set: false },
		{
			name: 'the plugin option',
			plugin: { pressable: true, min: 2 },
			markup: false,
			factory: undefined,
			set: true,
		},
		{
			name: 'the markup over the plugin option',
			plugin: { pressable: false, min: 9 },
			markup: true,
			factory: undefined,
			set: true,
		},
		{
			name: 'the instance option over the markup',
			plugin: undefined,
			markup: true,
			factory: { pressable: false, min: 0 },
			set: false,
		},
	])('resolves pressable and min from $name', async ({ plugin: options, markup, factory, set }) => {
		const fixture = renderListboxFixture({ rows: ['short'] })
		fixture.host.toggleAttribute('data-vn-pressable', markup)
		fixture.host.setAttribute('data-vn-min', markup ? '2' : 'two')
		const plugin = createVeneerAutocompletePlugin(options ?? {})
		const booted = createVeneer(fixture.root, { plugins: [plugin] })
		const autocomplete = factory
			? createVeneerAutocomplete(fixture.host, factory)
			: requireValue(new VeneerRegistry(document).component(plugin, fixture.host))
		try {
			await userEvent.click(fixture.input)
			expect(autocomplete.shown).toBe(set)
			await userEvent.keyboard('g')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(set ? 0 : 6)
			await userEvent.keyboard('d')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(2)
		} finally {
			autocomplete.destroy()
			booted.destroy()
			fixture.root.remove()
		}
	})

	it('fails the query whose hook rejects and sends its text again on retry', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow', 'failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const asked = createRecorder<readonly [string]>()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			on: {
				query: async ({ detail }) => {
					asked.handler(detail.query)
					await Promise.resolve()
					throw new Error('The port source is down')
				},
			},
		})
		try {
			expect([autocomplete.choices?.fail(), autocomplete.choices?.retry()]).toEqual([false, false])
			fixture.input.focus()
			await userEvent.keyboard('g')
			await waitForCondition('the failed row shows', () => !failed.hidden)
			expect([autocomplete.shown, fixture.empty?.hidden]).toEqual([true, true])
			expect(autocomplete.choices?.fail()).toBe(false)
			expect(autocomplete.choices?.retry()).toBe(true)
			expect([failed.hidden, asked.calls]).toEqual([true, [['g'], ['g']]])
			expect(autocomplete.choices?.fail()).toBe(true)
			expect(failed.hidden).toBe(false)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it('writes one space after a completed word where none follows and leaves the caret after it', async () => {
		const root = render(AREA)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const field = requireValue(host.querySelector('textarea'))
		const autocomplete = createVeneerAutocomplete(host)
		try {
			field.focus()
			await userEvent.keyboard('Call @har{ArrowDown}{Enter}today')
			expect(field.value).toBe('Call Harborline today')
			field.value = '@har\nnext'
			field.setSelectionRange(4, 4)
			expect(autocomplete.show()).toBe(true)
			await userEvent.keyboard('{ArrowDown}{Enter}now')
			expect(field.value).toBe('Harborline now\nnext')
			field.value = '@har next'
			field.setSelectionRange(4, 4)
			expect(autocomplete.show()).toBe(true)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect([field.value, field.selectionStart]).toEqual(['Harborline next', 11])
		} finally {
			autocomplete.destroy()
			root.remove()
		}
	})

	it('borrows the datalist its input names, renders its options, follows their changes, and returns the list on destroy', async () => {
		const root = render(
			'<label for="dock-port">Port</label><div data-vn-autocomplete><input class="form-control" id="dock-port" list="dock-ports" autocomplete="off"><datalist id="dock-ports"><option value="Gdańsk"></option><option value="Gdynia" label="Poland"></option><option value=""></option><option value="Hamburg" disabled></option></datalist><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports"></div></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]'))
		const input = requireValue(host.querySelector('input'))
		const source = requireValue(host.querySelector('datalist'))
		const authored = host.cloneNode(true)
		const autocomplete = createVeneerAutocomplete(host)
		try {
			expect(input.hasAttribute('list')).toBe(false)
			expect(readListboxOptions(autocomplete.listbox)).toEqual([
				'Gdańsk',
				'Gdynia Poland',
				'Hamburg',
			])
			input.focus()
			await userEvent.keyboard('pol')
			expect(readListboxOptions(autocomplete.listbox)).toEqual(['Gdynia Poland'])
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(input.value).toBe('Gdynia')
			const barred = autocomplete.listbox.querySelector<HTMLElement>('[aria-disabled="true"]')
			expect(autocomplete.select(requireValue(barred))).toBe(false)
			const late = document.createElement('option')
			late.value = 'Gotland'
			source.append(late)
			await Promise.resolve()
			input.select()
			await userEvent.keyboard('got')
			expect([autocomplete.shown, readListboxOptions(autocomplete.listbox)]).toEqual([
				true,
				['Gotland'],
			])
			late.remove()
			autocomplete.destroy()
			expect(host.isEqualNode(authored)).toBe(true)
			expect([autocomplete.listbox.childElementCount, input.value]).toEqual([0, 'got'])
		} finally {
			autocomplete.destroy()
			root.remove()
		}
	})

	it('reports AUTOCOMPLETE_PRESENTATION for authored options beside a borrowed datalist', () => {
		const fixture = renderListboxFixture()
		const source = document.createElement('datalist')
		source.id = 'second-ports'
		fixture.host.append(source)
		fixture.input.setAttribute('list', 'second-ports')
		try {
			expect(() => createVeneerAutocomplete(fixture.host)).toThrow(
				expect.objectContaining({ code: 'AUTOCOMPLETE_PRESENTATION' }),
			)
			expect(fixture.input.getAttribute('list')).toBe('second-ports')
		} finally {
			fixture.root.remove()
		}
	})

	it('suppresses selection and change events after teardown inside a select hook', async () => {
		const fixture = renderListboxFixture()
		const changes = createRecorder<readonly [VeneerAutocompleteEventMap['change']]>()
		const inputs = createRecorder<readonly [Event]>()
		fixture.input.addEventListener('input', inputs.handler)
		const autocomplete: VeneerAutocompleteInterface = createVeneerAutocomplete(fixture.host, {
			on: { select: () => autocomplete.destroy(), change: changes.handler },
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('rig{ArrowDown}')
			inputs.clear()
			await userEvent.keyboard('{Enter}')
			expect(autocomplete.destroyed).toBe(true)
			expect(fixture.input.value).toBe('rig')
			expect(inputs.count).toBe(0)
			expect(changes.count).toBe(0)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			expect(fixture.input.hasAttribute('aria-expanded')).toBe(false)
			expect(autocomplete.select(requireValue(fixture.options[0]))).toBe(false)
			expect(autocomplete.show()).toBe(false)
		} finally {
			autocomplete.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{
			order: 'form first',
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Enter a port.' },
				})
				const autocomplete = createVeneerAutocomplete(host)
				return { adapter, autocomplete }
			},
		},
		{
			order: 'autocomplete first',
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const autocomplete = createVeneerAutocomplete(host)
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Enter a port.' },
				})
				return { adapter, autocomplete }
			},
		},
	])(
		'keeps the form required message on its own input immediately when built $order',
		({ build }) => {
			const fixture = renderListboxFixture({ form: true })
			fixture.input.required = true
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const { adapter, autocomplete } = build(fixture.host, form)
			try {
				expect([
					fixture.input.validity.valueMissing,
					fixture.input.validity.customError,
					fixture.input.validationMessage,
				]).toStrictEqual([true, true, 'Enter a port.'])
			} finally {
				autocomplete.destroy()
				adapter.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back autocomplete hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderListboxFixture()
			const host = fixture.host
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerAutocompletePlugin(),
					(context, failure) =>
						new engines.VeneerAutocomplete(host, context, {
							on: {
								get query() {
									if (failure) throw failure
									return () => undefined
								},
							},
						}),
					throwing,
				)
				expect(result).toEqual({
					original: true,
					destroyed: [true],
					released: [[true]],
					retained: undefined,
					restored: true,
					recovered: true,
				})
			} finally {
				fixture.root.remove()
			}
		},
	)

	it('refuses a min option that is not a nonnegative safe integer with AUTOCOMPLETE_OPTIONS', () => {
		const fixture = renderListboxFixture()
		try {
			for (const min of [Number.NaN, -1, 1.5, Number.POSITIVE_INFINITY]) {
				expect(() => createVeneerAutocomplete(fixture.host, { min })).toThrow(
					expect.objectContaining({
						code: 'AUTOCOMPLETE_OPTIONS',
						message: expect.stringContaining('a nonnegative safe integer'),
					}),
				)
			}
		} finally {
			fixture.root.remove()
		}
	})

	it('clears aria-busy when an autocomplete query promise resolves, leaves a void hook to the page, avoids a second clear, and ignores a late older promise', async () => {
		const fixture = renderListboxFixture({ empty: true, rows: ['slow', 'failed'] })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '0')
		const steps = ['promise', 'void', 'early', 'first', 'second'].values()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const autocomplete = createVeneerAutocomplete(fixture.host, {
			on: {
				query: ({ detail }) => {
					const step = requireValue(steps.next().value)
					const gate = Promise.withResolvers<void>()
					gates.set(step, gate)
					return step === 'void'
						? undefined
						: step === 'early'
							? gate.promise
							: gate.promise.then(() => {
									const option = document.createElement('div')
									option.setAttribute('role', 'option')
									option.textContent = `Port ${detail.query}`
									fixture.listbox.replaceChildren(option)
								})
				},
			},
		})
		const busyWrites = createRecorder<readonly [string | null]>()
		const watch = new MutationObserver(() => {
			busyWrites.handler(fixture.host.getAttribute('aria-busy'))
		})
		watch.observe(fixture.host, { attributes: true, attributeFilter: ['aria-busy'] })
		try {
			fixture.input.focus()
			await userEvent.fill(fixture.input, 'os')
			await waitForCondition('promise query leaves', () => gates.has('promise'))
			requireValue(gates.get('promise')).resolve()
			await waitForCondition(
				'aria-busy clears on resolution',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
			expect(readListboxOptions(fixture.listbox)).toStrictEqual(['Port os'])

			await userEvent.fill(fixture.input, 'ki')
			await waitForCondition('void query leaves', () => gates.has('void'))
			// Absence window: confirms a void hook leaves aria-busy true past promise settlement.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			fixture.host.setAttribute('aria-busy', 'false')

			await userEvent.fill(fixture.input, 'be')
			await waitForCondition('early query leaves', () => gates.has('early'))
			busyWrites.clear()
			fixture.host.removeAttribute('aria-busy')
			await Promise.resolve()
			requireValue(gates.get('early')).resolve()
			// Absence window: confirms promise resolution after manual clear writes no aria-busy attribute.
			await waitForDelay(30)
			expect(busyWrites.calls.map(([value]) => value)).toStrictEqual([null])

			await userEvent.fill(fixture.input, 'ri')
			await waitForCondition('first request leaves', () => gates.has('first'))
			await userEvent.fill(fixture.input, 'rig')
			await waitForCondition('second request leaves', () => gates.has('second'))
			requireValue(gates.get('first')).resolve()
			// Absence window: confirms the overtaken promise leaves aria-busy true for the newer request.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			requireValue(gates.get('second')).resolve()
			await waitForCondition(
				'newer request clears aria-busy',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
		} finally {
			watch.disconnect()
			autocomplete.destroy()
			fixture.root.remove()
		}
	})
})
