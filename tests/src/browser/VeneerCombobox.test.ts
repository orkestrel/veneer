import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import type { FormSubmission } from '@orkestrel/form'
import type { MatrixCase } from '@orkestrel/test'
import type { VeneerComboboxEventMap, VeneerComboboxInterface } from '@src/browser'
import matrix from '../../fixtures/matrices/combobox.md?raw'
import {
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrix,
	scanMatrixCases,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	VENEER_COMBOBOX_EVENTS,
	VENEER_LISTBOX_STATUS_DELAY,
	VeneerCombobox,
	VeneerRegistry,
	createVeneerCombobox,
	createVeneerComboboxPlugin,
	createVeneer,
	createVeneerForm,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
	COMPONENT_WAIT,
	LISTBOX_PORTS,
	createPortFormDocument,
	readListboxOptions,
	renderComboboxFixture,
} from '../../setupBrowser.js'
import {
	adoptSheet,
	createKeyboardEvent,
	matchesColor,
	parseColor,
	readAccessibilityNode,
	readStyle,
	readToken,
	releaseTouch,
	sendProtocol,
	tapTouch,
} from '@orkestrel/test/browser'

const sheets: Array<{ release(): void }> = []
const DOORS = [
	{ door: 'a press', open: ({ input }: VeneerComboboxInterface) => userEvent.click(input) },
	{ door: 'ArrowDown', open: () => userEvent.keyboard('{ArrowDown}') },
	{ door: 'ArrowUp', open: () => userEvent.keyboard('{ArrowUp}') },
	{ door: 'Alt+ArrowDown', open: () => userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}') },
	{ door: 'show', open: (combobox: VeneerComboboxInterface) => combobox.show() },
]

describe('Combobox', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap), adoptSheet(styles))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it('dispatches the listbox state on its host as state.vn.combobox and through the state hook', async () => {
		const fixture = renderComboboxFixture()
		const hooks = createRecorder<readonly [VeneerComboboxEventMap['state']]>()
		const events = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('state.vn.combobox', events.handler)
		const combobox = createVeneerCombobox(fixture.host, { on: { state: hooks.handler } })
		try {
			// Absence window: a report waits one task, and this covers several.
			await waitForDelay(30)
			expect(hooks.count).toBe(0)
			fixture.input.focus()
			await userEvent.keyboard('gdy')
			await waitForCondition(
				'the typed state reports',
				() => hooks.calls.at(-1)?.[0].detail.count === 1,
			)
			const event = requireValue(hooks.calls.at(-1)?.[0])
			expect(event.detail).toEqual({ shown: true, current: combobox.current, count: 1 })
			expect(event.detail.current?.textContent).toBe('Gdynia')
			expect([event.target, event.bubbles, event.cancelable]).toEqual([fixture.host, true, false])
			expect(events.calls.at(-1)?.[0]).toBe(event)
			await userEvent.keyboard('{Backspace}')
			await waitForCondition(
				'the wider text reports',
				() => hooks.calls.at(-1)?.[0].detail.count === 2,
			)
			const before = hooks.count
			await userEvent.keyboard('{ArrowDown}')
			await waitForCondition('the active option reports', () => hooks.count > before)
			expect(hooks.calls.at(-1)?.[0].detail).toEqual({
				shown: true,
				current: fixture.listbox.querySelector('[data-vn-value="gdynia"]'),
				count: 2,
			})
			const reported = hooks.count
			combobox.hide()
			combobox.destroy()
			await waitForDelay(30)
			expect(hooks.count).toBe(reported)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('calls each listener of on for its own event alone', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		const calls = createRecorder<readonly [string, string]>()
		const combobox = createVeneerCombobox(fixture.host, {
			on: {
				query: ({ type }) => calls.handler('query', type),
				select: ({ type }) => calls.handler('select', type),
				change: ({ type }) => calls.handler('change', type),
				refuse: ({ type }) => calls.handler('refuse', type),
				state: ({ type }) => calls.handler('state', type),
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('zz')
			await waitForCondition('the text is asked', () => calls.count > 0)
			await userEvent.keyboard('{Enter}')
			expect(
				combobox.select(
					requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
				),
			).toBe(true)
			await waitForCondition('the state reports', () =>
				calls.calls.some(([hook]) => hook === 'state'),
			)
			expect(
				[...new Set(calls.calls.map((call) => call.join(' ')))].toSorted((left, right) =>
					left.localeCompare(right, 'en'),
				),
			).toEqual([
				'change change.vn.combobox',
				'query query.vn.combobox',
				'refuse refuse.vn.combobox',
				'select select.vn.combobox',
				'state state.vn.combobox',
			])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('announces the sentence that describe returns for the matches of the text', async () => {
		const fixture = renderComboboxFixture()
		requireValue(
			fixture.control.querySelector<HTMLOptionElement>('option[value="gdynia"]'),
		).disabled = true
		const notices = createRecorder<readonly [number, string, number, boolean]>()
		const combobox = createVeneerCombobox(fixture.host, {
			describe: (count, query, disabled, more) => {
				notices.handler(count, query, disabled, more)
				return `${count} open and ${disabled} closed for ${query}`
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			await waitForCondition(
				'the sentence is announced',
				() => fixture.host.querySelector('output')?.textContent === '1 open and 1 closed for gd',
			)
			expect(notices.calls).toEqual([[1, 'gd', 1, false]])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('refuses an option it does not take and a value of another form with COMBOBOX_OPTIONS', () => {
		const fixture = renderComboboxFixture()
		try {
			for (const text of [
				'{"max":2}',
				'{"min":"2"}',
				'{"message":1}',
				'{"describe":"count"}',
				'{"on":true}',
			])
				expect(() => createVeneerCombobox(fixture.host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'COMBOBOX_OPTIONS' }),
				)
			const combobox = createVeneerCombobox(fixture.host, JSON.parse('{"message":"Pick a port."}'))
			expect(combobox.destroyed).toBe(false)
			combobox.destroy()
		} finally {
			fixture.root.remove()
		}
	})

	it('renders the elements an option holds, and matches, shows, and settles it by its text outside its asides', async () => {
		const fixture = renderComboboxFixture()
		fixture.control.innerHTML =
			'<option value="">Choose a carrier</option><option value="TERN"><span class="avatar" data-vn-aside aria-hidden="true">TH</span> Tern\n Haulage <small data-vn-aside>Reefer, Gdynia</small></option><option value="HARB" label="Harborline Bulk"><span>Harborline <small data-vn-aside>Bulk, Riga</small></span></option>'
		const combobox = createVeneerCombobox(fixture.host)
		try {
			// The `label` names an option in the field alone: the list shows the elements.
			expect(combobox.listbox.querySelector('[data-vn-value="HARB"]')?.textContent).toBe(
				'Harborline Bulk, Riga',
			)
			const option = requireValue(combobox.listbox.querySelector('[data-vn-value="TERN"]'))
			expect(option.querySelector('.avatar')?.textContent).toBe('TH')
			expect(option.querySelector('small')?.textContent).toBe('Reefer, Gdynia')
			expect(fixture.control.querySelectorAll('.avatar')).toHaveLength(1)
			fixture.input.focus()
			await userEvent.keyboard('gdynia')
			expect(combobox.choices?.count).toBe(0)
			fixture.input.select()
			await userEvent.keyboard('tern h')
			expect(combobox.current).toBe(option)
			await userEvent.keyboard('{Enter}')
			expect([combobox.value, fixture.input.value]).toStrictEqual(['TERN', 'Tern Haulage'])
			expect(combobox.option).toBe(option)
			fixture.input.select()
			await userEvent.keyboard('harborline{Tab}')
			expect([combobox.value, fixture.input.value]).toStrictEqual(['HARB', 'Harborline Bulk'])
			fixture.input.focus()
			fixture.input.select()
			await userEvent.keyboard('tern haulage{Escape}{Enter}')
			expect([combobox.value, fixture.input.value]).toStrictEqual(['TERN', 'Tern Haulage'])
			requireValue(fixture.control.querySelector('small')).textContent = 'Bulk, Gdynia'
			await waitForCondition(
				'the changed line renders',
				() => combobox.option?.querySelector('small')?.textContent === 'Bulk, Gdynia',
			)
			expect(fixture.input.value).toBe('Tern Haulage')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('renders a pinned native option as a pinned row that shows and commits when nothing matches', async () => {
		const fixture = renderComboboxFixture()
		const other = new Option('Another port', 'other')
		other.setAttribute('data-vn-pinned', '')
		fixture.control.add(other)
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('zz')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Another port'])
			expect(fixture.empty.hidden).toBe(false)
			expect(combobox.choices?.count).toBe(0)
			expect(combobox.current?.textContent).toBe('Another port')
			await userEvent.keyboard('{Enter}')
			expect([combobox.value, fixture.input.value]).toEqual(['other', 'Another port'])
			other.removeAttribute('data-vn-pinned')
			await waitForCondition(
				'the unpinned option renders again',
				() => fixture.listbox.querySelector('[data-vn-pinned]') === null,
			)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the active option by its value when late remote options replace the rows', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
			const active = requireValue(combobox.current)
			expect(active.textContent).toBe('Gdynia')
			fixture.control.replaceChildren(
				new Option('Gdańsk', 'gdansk'),
				new Option('Gdynia', 'gdynia'),
			)
			await waitForCondition(
				'the replacement is active',
				() => combobox.current !== undefined && combobox.current !== active,
			)
			expect(combobox.current?.textContent).toBe('Gdynia')
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(combobox.current?.id)
			await userEvent.keyboard('{Enter}')
			expect(combobox.value).toBe('gdynia')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('finds a native option by its keywords, and reads them again after they change', async () => {
		const fixture = renderComboboxFixture()
		const other = new Option('Another port', 'other')
		other.setAttribute('data-vn-keywords', 'harbor quay')
		other.setAttribute('data-vn-value', 'berth')
		other.setAttribute('data-vn-label', 'Berth')
		fixture.control.add(other)
		const combobox = createVeneerCombobox(fixture.host)
		try {
			const row = requireValue(fixture.listbox.querySelector('[data-vn-keywords]'))
			expect(['data-vn-value', 'data-vn-label'].map((name) => row.getAttribute(name))).toEqual([
				'other',
				null,
			])
			combobox.show()
			expect(combobox.choices?.filter('quay')).toBe(1)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Another port'])
			other.setAttribute('data-vn-keywords', 'pier')
			await waitForCondition(
				'the option renders with its other keywords',
				() => fixture.listbox.querySelector('[data-vn-keywords="pier"]') !== null,
			)
			expect([combobox.choices?.filter('quay'), combobox.choices?.filter('pier')]).toEqual([0, 1])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('settles the typed text instead of the active pinned row on Enter while a request is pending', async () => {
		const fixture = renderComboboxFixture()
		const other = new Option('Another port', 'other')
		other.setAttribute('data-vn-pinned', '')
		fixture.control.add(other)
		fixture.host.setAttribute('data-vn-filter', 'none')
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('zz{ArrowDown}')
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			expect(combobox.current?.textContent).toBe('Another port')
			await userEvent.keyboard('{Enter}')
			expect([combobox.value, combobox.shown]).toEqual(['', false])
			expect(fixture.input.validity.customError).toBe(true)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('leaves no option active for a composed blank', async () => {
		const fixture = renderComboboxFixture()
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			for (const [text, active] of [
				['kie', 'Kiel'],
				[' ', undefined],
			] as const) {
				await sendProtocol('Input.imeSetComposition', { text, selectionStart: 1, selectionEnd: 1 })
				expect([combobox.shown, combobox.current?.textContent]).toEqual([true, active])
			}
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('clears a refusal when focus leaves over the committed label again', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			fixture.input.value = 'zz'
			fixture.next.focus()
			expect(fixture.input.validity.customError).toBe(true)
			fixture.input.focus()
			fixture.input.value = 'Gdańsk'
			fixture.next.focus()
			expect(fixture.input.validity.valid).toBe(true)
			expect(fixture.control.validity.valid).toBe(true)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('settles nothing on an Enter another listener prevented', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const stop = new AbortController()
		try {
			fixture.input.focus()
			window.addEventListener('keydown', (event) => event.preventDefault(), {
				capture: true,
				signal: stop.signal,
			})
			for (const text of ['zz', 'riga']) {
				fixture.input.value = text
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
				expect([combobox.value, fixture.input.value]).toStrictEqual(['gdansk', text])
				expect(fixture.input.validity.customError).toBe(false)
			}
			stop.abort()
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
			expect([combobox.value, fixture.input.value]).toStrictEqual(['riga', 'Rīga'])
		} finally {
			stop.abort()
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('accepts a call made from the change event that ends a commit', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const answers = createRecorder<readonly [boolean]>()
		try {
			fixture.host.addEventListener(
				engines.VENEER_COMBOBOX_EVENTS.change,
				() => answers.handler(combobox.show()),
				{ once: true },
			)
			combobox.clear()
			expect(answers.calls).toStrictEqual([[true]])
			fixture.host.addEventListener(engines.VENEER_COMBOBOX_EVENTS.change, () => combobox.clear(), {
				once: true,
			})
			combobox.select(
				requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-value="riga"]')),
			)
			expect([combobox.value, fixture.input.value]).toStrictEqual(['', ''])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('exposes its live choices across refresh and parent cleanup', () => {
		const fixture = renderComboboxFixture()
		const combobox = createVeneerCombobox(fixture.host)
		try {
			const choices = requireValue(combobox.choices)
			expect(choices.listbox).toBe(combobox.listbox)
			expect(combobox.show()).toBe(true)
			expect(choices.shown).toBe(true)
			const option = requireValue(fixture.listbox.querySelector<HTMLElement>('[role="option"]'))
			choices.activate(option)
			expect(combobox.current).toBe(option)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
			choices.hide()
			expect(combobox.shown).toBe(false)
			fixture.control.add(new Option('Additional port', 'additional'))
			combobox.refresh()
			expect(combobox.choices).toBe(choices)
			expect(choices.filter('Additional')).toBe(1)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Additional port'])
			combobox.destroy()
			expect(combobox.choices).toBeUndefined()
			expect(choices.destroyed).toBe(true)
			expect(fixture.control.hasAttribute('aria-hidden')).toBe(false)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})
	it('keeps remote results in the native select and preserves the query during replacement', async () => {
		const fixture = renderComboboxFixture({ form: true, required: true })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '0')
		const queries = createRecorder<readonly [VeneerComboboxEventMap['query']]>()
		const combobox = createVeneerCombobox(fixture.host, { on: { query: queries.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('gd')
			await waitForCondition(
				'remote select query',
				() => queries.calls.at(-1)?.[0].detail.query === 'gd',
			)
			fixture.control.replaceChildren(
				new Option('Choose a port', ''),
				new Option('Remote recommendation', 'remote'),
			)
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition(
				'native options rendered',
				() => combobox.listbox.textContent?.includes('Remote recommendation') === true,
			)
			expect(fixture.input.value).toBe('gd')
			expect(combobox.shown).toBe(true)
			expect(combobox.current?.getAttribute('data-vn-value')).toBe('')
			expect((await readAccessibilityNode(fixture.input)).properties).toHaveProperty(
				'activedescendant',
			)
			expect(fixture.control.checkValidity()).toBe(false)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(combobox.value).toBe('remote')
			expect(fixture.control.checkValidity()).toBe(true)
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			expect(new FormData(form).get('port')).toBe('remote')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('aborts the remote request for typed text a refresh discards', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const queries = createRecorder<readonly [VeneerComboboxEventMap['query']]>()
		const combobox = createVeneerCombobox(fixture.host, { on: { query: queries.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}ri')
			await waitForCondition(
				'the remote query',
				() => queries.calls.at(-1)?.[0].detail.query === 'ri',
			)
			const { signal } = requireValue(queries.calls.at(-1))[0].detail
			// A form binding calls this when a document fill or a clear writes the select.
			combobox.refresh()
			expect(fixture.input.value).toBe('Gdańsk')
			expect([signal.aborted, fixture.host.getAttribute('aria-busy')]).toEqual([true, 'false'])
			// The source of an aborted request writes nothing, so a later option write opens no list.
			fixture.control.add(new Option('Additional port', 'additional'))
			await waitForCondition(
				'the options render',
				() => fixture.listbox.textContent?.includes('Additional port') === true,
			)
			await waitForDelay()
			expect(combobox.shown).toBe(false)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('rereads the select after a native reset when a listener prevents a second reset in the same task', async () => {
		const fixture = renderComboboxFixture({ form: true, value: 'riga' })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const combobox = createVeneerCombobox(fixture.host)
		try {
			combobox.select(
				requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
			)
			expect(fixture.input.value).toBe('Kiel')
			form.reset()
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			expect(fixture.control.value).toBe('riga')
			await waitForCondition(
				'the native reset shows in the field',
				() => fixture.input.value === 'Rīga',
			)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('renders options and groups from the select and rereads on mutation', async () => {
		const fixture = renderComboboxFixture({ groups: true, value: 'riga' })
		const combobox = createVeneerCombobox(fixture.host)
		try {
			expect(combobox.control).toBe(fixture.control)
			expect(combobox.input).toBe(fixture.input)
			expect(combobox.listbox).toBe(fixture.listbox)
			expect(readListboxOptions(fixture.listbox)).toEqual([
				'Choose a port',
				...LISTBOX_PORTS.map(({ label }) => label),
			])
			const options = Array.from(fixture.listbox.querySelectorAll<HTMLElement>('[role="option"]'))
			expect(options.map((option) => option.getAttribute('data-vn-value'))).toEqual([
				'',
				...LISTBOX_PORTS.map(({ value }) => value),
			])
			// The top-level option stays as Bootstrap writes it; each option inside a group takes ps-4
			// on top, so its text starts further in than its group label's text.
			expect(
				options.map((option) => [option.className, option.closest('[role="group"]') !== null]),
			).toEqual([
				['dropdown-item', false],
				...LISTBOX_PORTS.map(() => ['dropdown-item ps-4', true]),
			])
			const groups = Array.from(fixture.listbox.querySelectorAll('[role="group"]'))
			expect(
				groups.map((group) => {
					const label = requireValue(group.firstElementChild)
					return [
						label.textContent,
						label.getAttribute('role'),
						group.getAttribute('aria-labelledby') === label.id,
						label.className,
					]
				}),
			).toEqual(
				['Baltic', 'North Sea'].map((sea) => [
					sea,
					'presentation',
					true,
					'small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1',
				]),
			)
			expect(fixture.input.hidden).toBe(false)
			expect(fixture.input.value).toBe('Rīga')
			expect(combobox.value).toBe('riga')
			expect(combobox.option?.textContent).toBe('Rīga')
			expect(fixture.control.classList.contains('visually-hidden')).toBe(true)
			expect(fixture.control.getAttribute('tabindex')).toBe('-1')
			expect(fixture.control.getAttribute('aria-hidden')).toBe('true')
			expect(fixture.input.getAttribute('aria-labelledby')).toBe(fixture.label.id)
			const field = await readAccessibilityNode(fixture.input)
			expect([field.role, field.name]).toEqual(['combobox', 'Destination port'])
			const sea = requireValue(fixture.control.querySelector('optgroup[label="North Sea"]'))
			sea.insertAdjacentHTML('beforeend', '<option value="oslo">Oslo</option>')
			requireValue(
				fixture.control.querySelector<HTMLOptionElement>('option[value="kiel"]'),
			).disabled = true
			requireValue(
				fixture.control.querySelector<HTMLOptionElement>('option[value="hamburg"]'),
			).hidden = true
			requireValue(fixture.control.querySelector('option[value="riga"]')).textContent = 'Riga'
			await waitForCondition('the rendered options follow the select', () =>
				readListboxOptions(fixture.listbox).includes('Oslo'),
			)
			expect(readListboxOptions(fixture.listbox, '[aria-disabled="true"]')).toEqual(['Kiel'])
			expect(readListboxOptions(fixture.listbox)).not.toContain('Hamburg')
			expect(fixture.input.value).toBe('Riga')
			fixture.control.value = 'tallinn'
			await waitForDelay()
			expect(fixture.input.value).toBe('Riga')
			combobox.refresh()
			expect(fixture.input.value).toBe('Tallinn')
			expect(combobox.option?.textContent).toBe('Tallinn')
			const baltic = requireValue(fixture.control.querySelector('optgroup[label="Baltic"]'))
			for (const option of baltic.children) option.toggleAttribute('hidden', true)
			await waitForCondition(
				'a group with no option left leaves the list',
				() => fixture.listbox.querySelectorAll('[role="group"]').length === 1,
			)
			expect(readListboxOptions(fixture.listbox)).not.toContain('Tallinn')
			sea.toggleAttribute('hidden', true)
			await waitForCondition(
				'a hidden group leaves the list with its options',
				() => fixture.listbox.querySelector('[role="group"]') === null,
			)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Choose a port'])
			sea.toggleAttribute('hidden', false)
			await waitForCondition('the shown group lists its options again', () =>
				readListboxOptions(fixture.listbox).includes('Oslo'),
			)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('opens with the chosen option active and an empty query on a press and on ArrowDown', async () => {
		const fixture = renderComboboxFixture({ value: 'kiel' })
		const combobox = createVeneerCombobox(fixture.host)
		try {
			await userEvent.click(fixture.input)
			expect(document.activeElement).toBe(fixture.input)
			expect(combobox.shown).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect(combobox.current?.textContent).toBe('Kiel')
			expect(fixture.input.value).toBe('Kiel')
			await userEvent.click(fixture.input)
			expect(combobox.shown).toBe(false)
			await userEvent.keyboard('{ArrowDown}')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect(combobox.current?.textContent).toBe('Kiel')
			await userEvent.keyboard('{ArrowDown}')
			expect(combobox.current?.textContent).toBe('Göteborg')
			await userEvent.keyboard('{Escape}{ArrowUp}')
			expect(combobox.current?.textContent).toBe('Kiel')
			await userEvent.keyboard('{Escape}{Control>}a{/Control}gd')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(combobox.current?.textContent).toBe('Gdańsk')
			await userEvent.keyboard('{Escape}{ArrowDown}')
			expect(combobox.shown).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(combobox.current?.textContent).toBe('Gdańsk')
			await userEvent.keyboard('zz')
			expect(combobox.shown).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(fixture.empty.hidden).toBe(false)
			expect(combobox.hide()).toBe(true)
			expect(combobox.hide()).toBe(false)
			expect(combobox.show()).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect(combobox.current?.textContent).toBe('Kiel')
			expect(fixture.input.value).toBe('gdzz')
			expect(combobox.show()).toBe(false)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('commits on Enter, click, tap, and Tab and writes the select for the binding', async () => {
		const fixture = renderComboboxFixture({ form: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const model = createPortFormDocument()
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		const order: string[] = []
		for (const name of ['input', 'change'])
			fixture.control.addEventListener(name, () => order.push(name))
		for (const name of [VENEER_COMBOBOX_EVENTS.select, VENEER_COMBOBOX_EVENTS.change])
			fixture.host.addEventListener(name, () => order.push(name))
		const changes = createRecorder<readonly [VeneerComboboxEventMap['change']]>()
		const combobox = createVeneerCombobox(fixture.host, { on: { change: changes.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('klai')
			order.length = 0
			await userEvent.keyboard('{Enter}')
			expect(order).toEqual([
				VENEER_COMBOBOX_EVENTS.select,
				'input',
				'change',
				VENEER_COMBOBOX_EVENTS.change,
			])
			expect([fixture.control.value, fixture.input.value, model.values.port]).toEqual([
				'klaipeda',
				'Klaipėda',
				'klaipeda',
			])
			expect(changes.calls[0]?.[0].detail).toEqual({
				to: { value: 'klaipeda', label: 'Klaipėda' },
				by: 'keyboard',
			})
			expect(changes.calls[0]?.[0].cancelable).toBe(false)
			expect(combobox.shown).toBe(false)
			expect(document.activeElement).toBe(fixture.input)
			expect(model.touched.has('port')).toBe(false)
			await userEvent.click(fixture.input)
			await userEvent.click(
				requireValue(combobox.listbox.querySelector('[data-vn-value="hamburg"]')),
			)
			expect([fixture.control.value, fixture.input.value, model.values.port]).toEqual([
				'hamburg',
				'Hamburg',
				'hamburg',
			])
			expect(changes.calls[1]?.[0].detail).toEqual({
				from: { value: 'klaipeda', label: 'Klaipėda' },
				to: { value: 'hamburg', label: 'Hamburg' },
				by: 'pointer',
			})
			expect(document.activeElement).toBe(fixture.input)
			expect(combobox.show()).toBe(true)
			await tapTouch(
				requireValue(combobox.listbox.querySelector('[data-vn-value="kiel"]')),
				COMPONENT_WAIT,
			)
			await waitForCondition('the tap commits', () => changes.count === 3)
			expect(changes.calls[2]?.[0].detail).toMatchObject({ to: { value: 'kiel' }, by: 'pointer' })
			expect(model.values.port).toBe('kiel')
			expect(document.activeElement).toBe(fixture.input)
			await releaseTouch()
			await userEvent.keyboard('{ArrowDown}')
			expect(combobox.current?.textContent).toBe('Kiel')
			order.length = 0
			await userEvent.keyboard('{Enter}')
			expect(order).toEqual([VENEER_COMBOBOX_EVENTS.select])
			expect(changes.count).toBe(3)
			await userEvent.keyboard('{Control>}a{/Control}tal{Tab}')
			expect(document.activeElement).toBe(fixture.next)
			expect([fixture.control.value, fixture.input.value, model.values.port]).toEqual([
				'tallinn',
				'Tallinn',
				'tallinn',
			])
			expect(changes.calls[3]?.[0].detail.by).toBe('keyboard')
			expect(model.touched.has('port')).toBe(true)
		} finally {
			await releaseTouch()
			combobox.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
		}
	})

	it('commits an exact folded match on blur, clears on blank, and keeps a mismatch with its custom validity', async () => {
		const fixture = renderComboboxFixture({ form: true })
		const bare = renderComboboxFixture({ blank: false, value: 'riga' })
		const changes = createRecorder<readonly [VeneerComboboxEventMap['change']]>()
		const combobox = createVeneerCombobox(fixture.host, { on: { change: changes.handler } })
		const other = createVeneerCombobox(bare.host, {
			message: 'Choose a port from the list.',
			on: { change: changes.handler },
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('  GDANSK {Escape}{Tab}')
			expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gdańsk'])
			expect(changes.calls[0]?.[0].detail).toEqual({
				to: { value: 'gdansk', label: 'Gdańsk' },
				by: 'blur',
			})
			expect(fixture.input.validity.valid).toBe(true)
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}Gd{Escape}{Tab}')
			expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gd'])
			for (const control of [fixture.input, fixture.control])
				expect([control.validity.customError, control.validationMessage]).toEqual([
					true,
					'Choose an option from the list.',
				])
			expect(changes.count).toBe(1)
			requireValue(
				fixture.control.querySelector<HTMLOptionElement>('option[value="kiel"]'),
			).disabled = true
			await waitForCondition('the disabled option renders', () =>
				readListboxOptions(combobox.listbox, '[aria-disabled="true"]').includes('Kiel'),
			)
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}kiel{Escape}{Tab}')
			expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'kiel'])
			expect(fixture.input.validity.customError).toBe(true)
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			expect(combobox.shown).toBe(true)
			expect(combobox.current).toBeUndefined()
			expect(fixture.frame.scrollHeight).toBeGreaterThan(fixture.frame.clientHeight)
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(fixture.next)
			expect([fixture.control.value, fixture.input.value]).toEqual(['', ''])
			expect(fixture.control.selectedIndex).toBe(0)
			expect([fixture.input.validity.valid, fixture.control.validity.valid]).toEqual([true, true])
			expect(changes.calls[1]?.[0].detail).toEqual({
				from: { value: 'gdansk', label: 'Gdańsk' },
				by: 'blur',
			})
			bare.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}{Tab}')
			expect([bare.control.value, bare.control.selectedIndex, bare.input.value]).toEqual([
				'',
				-1,
				'',
			])
			expect(changes.calls[2]?.[0].detail).toEqual({
				from: { value: 'riga', label: 'Rīga' },
				by: 'blur',
			})
			expect(other.show()).toBe(true)
			expect(other.current).toBeUndefined()
			expect(other.hide()).toBe(true)
			bare.input.focus()
			await userEvent.keyboard('Rig{Escape}{Tab}')
			expect(bare.input.validationMessage).toBe('Choose a port from the list.')
			expect(bare.input.value).toBe('Rig')
			expect(changes.count).toBe(3)
		} finally {
			combobox.destroy()
			other.destroy()
			fixture.root.remove()
			bare.root.remove()
		}
	})

	it('refuses non-matching text on Enter with no active option and keeps the committed value', async () => {
		const fixture = renderComboboxFixture({ form: true, value: 'riga' })
		const events = createRecorder<readonly [Event]>()
		for (const name of ['input', 'change']) fixture.control.addEventListener(name, events.handler)
		for (const name of [VENEER_COMBOBOX_EVENTS.select, VENEER_COMBOBOX_EVENTS.change])
			fixture.host.addEventListener(name, events.handler)
		fixture.root.addEventListener('submit', (event) => {
			event.preventDefault()
			events.handler(event)
		})
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}unlisted port')
			expect(combobox.shown).toBe(true)
			expect(combobox.current).toBeUndefined()
			expect(fixture.input.validity.customError).toBe(false)
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(fixture.input)
			expect([fixture.input.value, fixture.control.value]).toEqual(['unlisted port', 'riga'])
			for (const control of [fixture.input, fixture.control])
				expect([control.validity.customError, control.validationMessage]).toEqual([
					true,
					'Choose an option from the list.',
				])
			expect(combobox.shown).toBe(false)
			expect(events.count).toBe(0)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('clears the committed value and validity through clear', async () => {
		const fixture = renderComboboxFixture({ value: 'tallinn' })
		const changes = createRecorder<readonly [VeneerComboboxEventMap['change']]>()
		const inputs = createRecorder<readonly [Event]>()
		fixture.control.addEventListener('input', inputs.handler)
		const bare = renderComboboxFixture({ blank: false, value: 'riga' })
		const combobox = createVeneerCombobox(fixture.host, { on: { change: changes.handler } })
		const other = createVeneerCombobox(bare.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}nowhere{Escape}{Tab}')
			expect(fixture.input.validity.customError).toBe(true)
			expect(combobox.option?.textContent).toBe('Tallinn')
			combobox.clear()
			expect([fixture.control.value, fixture.control.selectedIndex, fixture.input.value]).toEqual([
				'',
				0,
				'',
			])
			expect([fixture.input.validity.valid, fixture.control.validity.valid]).toEqual([true, true])
			expect(inputs.count).toBe(1)
			expect(changes.calls[0]?.[0].detail).toEqual({
				from: { value: 'tallinn', label: 'Tallinn' },
				by: 'api',
			})
			expect(combobox.option).toBeUndefined()
			combobox.clear()
			expect(inputs.count).toBe(1)
			expect(changes.count).toBe(1)
			// A value that a script writes reports no change; a pick after it does.
			fixture.control.value = 'kiel'
			combobox.refresh()
			expect([combobox.value, fixture.input.value, changes.count]).toEqual(['kiel', 'Kiel', 1])
			combobox.select(
				requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-value="riga"]')),
			)
			expect(changes.calls[1]?.[0].detail).toEqual({
				from: { value: 'kiel', label: 'Kiel' },
				to: { value: 'riga', label: 'Rīga' },
				by: 'api',
			})
			fixture.input.value = 'kiel'
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
			expect(changes.calls[2]?.[0].detail).toEqual({
				from: { value: 'riga', label: 'Rīga' },
				to: { value: 'kiel', label: 'Kiel' },
				by: 'keyboard',
			})
			// A select with no empty value ends with no choice.
			other.clear()
			expect([bare.control.selectedIndex, other.value, other.option]).toEqual([-1, '', undefined])
		} finally {
			combobox.destroy()
			other.destroy()
			fixture.root.remove()
			bare.root.remove()
		}
	})

	it('vetoes a commit through the select hook and keeps the text, the select, and the popup', async () => {
		const fixture = renderComboboxFixture({ value: 'riga' })
		const changes = createRecorder<readonly [VeneerComboboxEventMap['change']]>()
		const proposals = createRecorder<readonly [VeneerComboboxEventMap['select']]>()
		const inputs = createRecorder<readonly [Event]>()
		fixture.control.addEventListener('input', inputs.handler)
		const lifted = new AbortController()
		const combobox = createVeneerCombobox(fixture.host, {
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
			await userEvent.keyboard('{Control>}a{/Control}kie{Enter}')
			const kiel = requireValue(
				combobox.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]'),
			)
			await userEvent.click(kiel)
			expect(
				proposals.calls.map(([event]) => [event.cancelable, event.detail.value, event.detail.by]),
			).toEqual([
				[true, 'kiel', 'keyboard'],
				[true, 'kiel', 'pointer'],
			])
			expect([fixture.control.value, fixture.input.value]).toEqual(['riga', 'kie'])
			expect(combobox.shown).toBe(true)
			expect(combobox.current).toBe(kiel)
			expect(document.activeElement).toBe(fixture.input)
			expect([inputs.count, changes.count]).toEqual([0, 0])
			lifted.abort()
			const tallinn = requireValue(
				fixture.control.querySelector<HTMLOptionElement>('option[value="tallinn"]'),
			)
			tallinn.disabled = true
			await waitForCondition('the disabled option renders', () =>
				readListboxOptions(combobox.listbox, '[aria-disabled="true"]').includes('Tallinn'),
			)
			expect(
				combobox.select(
					requireValue(combobox.listbox.querySelector<HTMLElement>('[data-vn-value="tallinn"]')),
				),
			).toBe(false)
			expect(combobox.select(fixture.input)).toBe(false)
			expect(proposals.count).toBe(2)
			expect(
				combobox.select(
					requireValue(combobox.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
				),
			).toBe(true)
			expect([fixture.control.value, fixture.input.value, inputs.count]).toEqual([
				'kiel',
				'Kiel',
				1,
			])
			expect(combobox.shown).toBe(false)
			expect(changes.calls[0]?.[0].detail).toEqual({
				from: { value: 'riga', label: 'Rīga' },
				to: { value: 'kiel', label: 'Kiel' },
				by: 'api',
			})
			fixture.input.select()
			await userEvent.keyboard('riga{Escape}{Tab}')
			expect(proposals.calls.slice(2).map(([{ detail }]) => [detail.value, detail.by])).toEqual([
				['kiel', 'api'],
				['riga', 'blur'],
			])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it("refuses a native submit through the mismatch's validity and the form binding focuses the field", async () => {
		const native = renderComboboxFixture({ form: true, value: 'riga' })
		const bound = renderComboboxFixture({ form: true, value: 'riga' })
		const nativeForm = requireValue(
			native.root instanceof HTMLFormElement ? native.root : undefined,
		)
		const boundForm = requireValue(bound.root instanceof HTMLFormElement ? bound.root : undefined)
		const submits = createRecorder<readonly [Event]>()
		nativeForm.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
		const model = createPortFormDocument({ default: 'riga' })
		const adapter = createVeneerForm(boundForm, {
			document: model,
			binding: { on: { submit: receipts.handler } },
			guarded: false,
		})
		const first = createVeneerCombobox(native.host)
		const second = createVeneerCombobox(bound.host)
		try {
			for (const fixture of [native, bound]) {
				fixture.input.focus()
				await userEvent.keyboard('{Control>}a{/Control}Rigga{Escape}{Tab}')
				expect(document.activeElement).toBe(fixture.next)
			}
			nativeForm.requestSubmit()
			expect(submits.count).toBe(0)
			expect(document.activeElement).toBe(native.input)
			boundForm.requestSubmit()
			expect(receipts.count).toBe(0)
			expect(document.activeElement).toBe(bound.input)
			expect(bound.input.value).toBe('Rigga')
			expect(bound.control.value).toBe('riga')
			expect(bound.input.getAttribute('aria-invalid')).toBe('true')
			await userEvent.keyboard('{Control>}a{/Control}riga{Escape}{Tab}')
			boundForm.requestSubmit()
			expect(receipts.count).toBe(1)
			native.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}riga{Escape}{Tab}')
			nativeForm.requestSubmit()
			expect(submits.count).toBe(1)
		} finally {
			first.destroy()
			second.destroy()
			adapter.destroy()
			model.destroy()
			native.root.remove()
			bound.root.remove()
		}
	})

	it.each(['form-first', 'combobox-first'] as const)(
		'shows a document fill and a reset to a changed answer in the input, %s',
		async (order) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ default: 'gdansk' })
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gdańsk'])
				model.fill('port', 'riga')
				expect([fixture.control.value, fixture.input.value]).toEqual(['riga', 'Rīga'])
				fixture.input.focus()
				await userEvent.keyboard('{Control>}a{/Control}Ri{Escape}{Tab}')
				expect(fixture.input.validity.customError).toBe(true)
				form.reset()
				expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gdańsk'])
				expect([fixture.input.validity.valid, fixture.control.validity.valid]).toEqual([true, true])
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['form-first', 'combobox-first'] as const)(
		'shows the label and clears the refusal on a reset to an unchanged answer, %s',
		async (order) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ default: 'gdansk' })
			const receipts = createRecorder<readonly [FormSubmission, HTMLElement | undefined]>()
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, {
				document: model,
				binding: { on: { submit: receipts.handler } },
				guarded: false,
			})
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				fixture.input.focus()
				await userEvent.keyboard('{Control>}a{/Control}Ri{Escape}{Tab}')
				expect([
					fixture.control.value,
					fixture.input.value,
					fixture.input.validity.customError,
					fixture.control.validity.customError,
				]).toEqual(['gdansk', 'Ri', true, true])
				form.reset()
				// The binding returns the typed text to its default, so the label follows one task later.
				await waitForDelay()
				expect([
					fixture.control.value,
					fixture.input.value,
					fixture.input.validity.valid,
					fixture.control.validity.valid,
				]).toEqual(['gdansk', 'Gdańsk', true, true])
				form.requestSubmit()
				expect(receipts.count).toBe(1)
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['form-first', 'combobox-first', 'rebuilt'] as const)(
		'touches the field once when focus leaves the input, %s',
		async (row) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ default: 'gdansk' })
			const touches = createRecorder<readonly [string]>()
			model.emitter.on('touch', touches.handler)
			const departures = createRecorder<readonly [EventTarget | null]>()
			const listening = new AbortController()
			document.addEventListener('focusout', (event) => departures.handler(event.target), {
				signal: listening.signal,
			})
			const early = row === 'form-first' ? undefined : createVeneerCombobox(fixture.host)
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			const combobox =
				row === 'rebuilt'
					? createVeneerCombobox(fixture.host, { message: 'Choose a port.' })
					: (early ?? createVeneerCombobox(fixture.host))
			try {
				expect(early?.destroyed ?? false).toBe(row === 'rebuilt')
				fixture.input.focus()
				await userEvent.keyboard('{Tab}')
				expect(document.activeElement).toBe(fixture.next)
				expect(touches.calls).toEqual([['port']])
				expect(
					departures.calls.filter(
						([target]) => target === fixture.input || target === fixture.control,
					),
				).toEqual([[fixture.input]])
			} finally {
				listening.abort()
				combobox.destroy()
				early?.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['form-first', 'combobox-first'] as const)(
		'moves focus from the label through the select to the input without touching the field, %s',
		async (order) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ required: true })
			const touches = createRecorder<readonly [string]>()
			model.emitter.on('touch', touches.handler)
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				await userEvent.click(fixture.label)
				expect(document.activeElement).toBe(fixture.input)
				expect(touches.count).toBe(0)
				expect(model.touched.has('port')).toBe(false)
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['form-first', 'combobox-first'] as const)(
		'focuses the input from a refused submit and the form summary link and marks it invalid, %s',
		async (order) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const summary = document.createElement('aside')
			fixture.root.after(summary)
			const model = createPortFormDocument({ required: true })
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, {
				document: model,
				binding: { summary },
				guarded: false,
			})
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				fixture.next.focus()
				form.requestSubmit()
				expect(document.activeElement).toBe(fixture.input)
				fixture.next.focus()
				const link = requireValue(
					summary.querySelector<HTMLAnchorElement>('a[data-form-field="port"]'),
				)
				expect(fixture.input.id).not.toBe('')
				expect(link.getAttribute('href')).toBe(`#${fixture.input.id}`)
				await userEvent.click(link)
				expect(document.activeElement).toBe(fixture.input)
				expect(fixture.input.getAttribute('aria-invalid')).toBe('true')
				const feedback = requireValue(
					form.querySelector<HTMLElement>('[data-form-feedback="port"]'),
				)
				expect(fixture.input.getAttribute('aria-describedby')?.split(' ')).toContain(feedback.id)
				expect(fixture.input.classList.contains('is-invalid')).toBe(true)
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
				summary.remove()
			}
		},
	)

	it.each(['form-first', 'combobox-first'] as const)(
		'adds no write listener to the binding and releases the document clear listener on destroy, %s',
		(order) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ default: 'gdansk' })
			const clears = model.emitter.count('clear')
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			const combobox = early ?? createVeneerCombobox(fixture.host)
			const binding = adapter.binding
			try {
				const writes = binding.emitter.count('write')
				combobox.destroy()
				expect(binding.emitter.count('write')).toBe(writes)
				adapter.destroy()
				expect(binding.destroyed).toBe(true)
				expect(model.emitter.count('clear')).toBe(clears)
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it('leaves a bound field to its select and restores the input when the combobox is destroyed before the adapter', async () => {
		const fixture = renderComboboxFixture({ form: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const names = ['id', 'aria-invalid', 'aria-describedby', 'hidden', 'class']
		const authored = names.map((name) => fixture.input.getAttribute(name))
		const model = createPortFormDocument({ required: true })
		const combobox = createVeneerCombobox(fixture.host)
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		try {
			fixture.next.focus()
			form.requestSubmit()
			expect(document.activeElement).toBe(fixture.input)
			expect(fixture.input.getAttribute('aria-invalid')).toBe('true')
			combobox.destroy()
			expect(fixture.input.hidden).toBe(true)
			expect(fixture.input.classList.contains('is-invalid')).toBe(false)
			// The binding reads the ended pair as it sees the change the teardown made to the page.
			await waitForCondition(
				'the binding restores the input',
				() => !fixture.input.hasAttribute('aria-invalid'),
			)
			expect(names.map((name) => fixture.input.getAttribute(name))).toEqual(authored)
			fixture.next.focus()
			form.requestSubmit()
			expect(document.activeElement).toBe(fixture.control)
			adapter.destroy()
			expect(names.map((name) => fixture.input.getAttribute(name))).toEqual(authored)
		} finally {
			combobox.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
		}
	})

	it('restores the input of a bound field when the adapter is destroyed before the combobox', () => {
		const fixture = renderComboboxFixture({ form: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const names = ['id', 'aria-invalid', 'aria-describedby', 'hidden', 'class']
		const authored = names.map((name) => fixture.input.getAttribute(name))
		const model = createPortFormDocument({ required: true })
		const combobox = createVeneerCombobox(fixture.host)
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		try {
			fixture.next.focus()
			form.requestSubmit()
			expect(fixture.input.getAttribute('aria-invalid')).toBe('true')
			adapter.destroy()
			combobox.destroy()
			expect(names.map((name) => fixture.input.getAttribute(name))).toEqual(authored)
		} finally {
			combobox.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
		}
	})

	it.each(['form-first', 'combobox-first'] as const)(
		'closes the popup and clears a standing refusal on a document fill, %s',
		async (order) => {
			const fixture = renderComboboxFixture({ form: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ default: 'gdansk' })
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			const combobox = early ?? createVeneerCombobox(fixture.host)
			try {
				fixture.input.focus()
				await userEvent.keyboard('{Control>}a{/Control}Ri{Escape}{Tab}')
				fixture.input.focus()
				expect(combobox.show()).toBe(true)
				expect([combobox.shown, fixture.input.value, fixture.input.validity.customError]).toEqual([
					true,
					'Ri',
					true,
				])
				model.fill('port', 'riga')
				expect([
					combobox.shown,
					fixture.input.value,
					fixture.input.validity.valid,
					fixture.control.validity.valid,
				]).toEqual([false, 'Rīga', true, true])
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it('rereads the select a task after a native reset of an unbound form and keeps its text over a direct value write', async () => {
		const plain = renderComboboxFixture({ form: true, value: 'riga' })
		const plainForm = requireValue(plain.root instanceof HTMLFormElement ? plain.root : undefined)
		const other = createVeneerCombobox(plain.host)
		try {
			plain.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}hamb{Enter}')
			expect(plain.control.value).toBe('hamburg')
			plainForm.reset()
			await waitForCondition(
				'the native reset shows in the field',
				() => plain.input.value === 'Rīga',
			)
			expect(plain.control.value).toBe('riga')
			plain.control.value = 'kiel'
			await waitForDelay()
			expect(plain.input.value).toBe('Rīga')
		} finally {
			other.destroy()
			plain.root.remove()
		}
	})

	it('rereads the select a task after a prevented reset whose listener writes the select and leaves the input', async () => {
		const { root, host, control, input } = renderComboboxFixture({ form: true, value: 'riga' })
		const form = requireValue(root.closest('form') ?? undefined)
		const combobox = createVeneerCombobox(host)
		try {
			form.addEventListener('reset', (event) => {
				event.preventDefault()
				control.value = 'kiel'
			})
			form.reset()
			expect(input.value).toBe('Rīga')
			await waitForDelay()
			expect(input.value).toBe('Kiel')
		} finally {
			combobox.destroy()
			root.remove()
		}
	})

	it('mirrors aria-invalid, describedby, aria-required, disabled, and is-invalid onto the input and removes an authored required while live', async () => {
		const fixture = renderComboboxFixture()
		fixture.input.setAttribute('aria-describedby', 'authored')
		fixture.input.setAttribute('required', '')
		const combobox = createVeneerCombobox(fixture.host)
		const { control, input } = fixture
		try {
			expect([input.getAttribute('aria-describedby'), input.required]).toEqual([null, false])
			control.setAttribute('aria-invalid', 'true')
			control.setAttribute('aria-describedby', 'port-help')
			control.required = true
			control.classList.add('is-invalid')
			control.setAttribute('title', 'Port')
			await waitForCondition('the input mirrors the select', () =>
				input.classList.contains('is-invalid'),
			)
			expect(
				['aria-invalid', 'aria-describedby', 'aria-required', 'title'].map((name) =>
					input.getAttribute(name),
				),
			).toEqual(['true', 'port-help', 'true', null])
			expect([
				input.required,
				input.validity.customError,
				input.validationMessage,
				control.validity.customError,
			]).toEqual([false, true, control.validationMessage, false])
			control.disabled = true
			await waitForCondition('the input mirrors disabled', () => input.disabled)
			expect(combobox.show()).toBe(false)
			expect([input.validity.customError, input.validity.valid]).toEqual([false, true])
			control.disabled = false
			control.removeAttribute('aria-invalid')
			control.classList.remove('is-invalid')
			await waitForCondition('the input drops the mirrored state', () => !input.disabled)
			expect([
				input.hasAttribute('aria-invalid'),
				input.classList.contains('is-invalid'),
				input.validity.customError,
				input.validationMessage,
			]).toEqual([false, false, true, control.validationMessage])
			combobox.destroy()
			expect(
				['aria-invalid', 'aria-describedby', 'aria-required', 'required', 'disabled', 'hidden'].map(
					(name) => input.getAttribute(name),
				),
			).toEqual([null, 'authored', null, '', null, ''])
			expect([input.validity.customError, input.validity.valueMissing]).toEqual([false, true])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('restores the select and removes generated options on destroy', () => {
		const fixture = renderComboboxFixture({ groups: true, value: 'kiel' })
		const label = fixture.label.id
		const combobox = createVeneerCombobox(fixture.host)
		combobox.destroy()
		try {
			expect(fixture.listbox.children).toHaveLength(0)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
			expect(fixture.control.className).toBe('form-select')
			expect(['tabindex', 'aria-hidden'].map((name) => fixture.control.getAttribute(name))).toEqual(
				[null, null],
			)
			expect(fixture.input.hidden).toBe(true)
			expect(fixture.frame.hasAttribute('tabindex')).toBe(false)
			expect(
				['role', 'aria-labelledby', 'aria-expanded'].map((name) =>
					fixture.input.getAttribute(name),
				),
			).toEqual([null, null, null])
			expect(fixture.label.id).toBe(label)
			expect(fixture.control.value).toBe('kiel')
			expect(combobox.select(document.createElement('div'))).toBe(false)
		} finally {
			fixture.root.remove()
		}
	})

	it('boots and recreates through the actual scope, factory, and shared registry', () => {
		const fixture = renderComboboxFixture()
		const scope = createVeneer(fixture.root, { plugins: [createVeneerComboboxPlugin()] })
		try {
			const first = requireValue(
				new VeneerRegistry(document).component(createVeneerComboboxPlugin(), fixture.host),
			)
			expect(first).toBeInstanceOf(VeneerCombobox)
			expect(fixture.input.getAttribute('role')).toBe('combobox')
			expect(createVeneerCombobox(fixture.host)).toBe(first)
			scope.destroy()
			expect(first.destroyed).toBe(true)
			expect(fixture.input.hidden).toBe(true)
			expect(fixture.listbox.children).toHaveLength(0)
			const replacement = createVeneerCombobox(fixture.host)
			expect(replacement).not.toBe(first)
			expect(fixture.listbox.querySelectorAll('[role="option"]')).toHaveLength(
				LISTBOX_PORTS.length + 1,
			)
			replacement.destroy()
		} finally {
			scope.destroy()
			fixture.root.remove()
		}
	})

	it('reports COMBOBOX_MARKER for an unmarked host', () => {
		const fixture = renderComboboxFixture({ marker: 'data-port' })
		try {
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_MARKER' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('reports COMBOBOX_PRESENTATION for a missing empty row', () => {
		const fixture = renderComboboxFixture()
		fixture.empty.remove()
		try {
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('reports COMBOBOX_PRESENTATION for an in-flow listbox', () => {
		const fixture = renderComboboxFixture()
		fixture.frame.removeAttribute('popover')
		try {
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('reports COMBOBOX_PRESENTATION for authored options', () => {
		const fixture = renderComboboxFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', '<div role="option">Authored</div>')
		try {
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('refuses authored options before reading constructor options', () => {
		const fixture = renderComboboxFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', '<div role="option">Authored</div>')
		const context = new VeneerRegistry(document).context(createVeneerComboboxPlugin())
		const reads = createRecorder<readonly []>()
		const failure = new Error('Combobox options read')
		try {
			expect(
				() =>
					new VeneerCombobox(fixture.host, context, {
						get on(): never {
							reads.handler()
							throw failure
						},
					}),
			).toThrow(expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }))
			expect(reads.count).toBe(0)
			expect(context.component(fixture.host)).toBeUndefined()
		} finally {
			context.component(fixture.host)?.destroy()
			fixture.root.remove()
		}
	})
	it('refuses a live select owner before reading constructor options', () => {
		const fixture = renderComboboxFixture()
		const context = new VeneerRegistry(document).context(createVeneerComboboxPlugin())
		const first = new VeneerCombobox(fixture.host, context)
		const reads = createRecorder<readonly []>()
		const failure = new Error('Combobox options read')
		try {
			expect(
				() =>
					new VeneerCombobox(fixture.host, context, {
						get on(): never {
							reads.handler()
							throw failure
						},
					}),
			).toThrow(expect.objectContaining({ code: 'COMBOBOX_CONTROL' }))
			expect(reads.count).toBe(0)
			expect(context.component(fixture.host)).toBe(first)
			expect(first.destroyed).toBe(false)
		} finally {
			first.destroy()
			fixture.root.remove()
		}
	})
	it('rechecks select ownership after an owner constructs inside own', () => {
		const fixture = renderComboboxFixture()
		const outer = document.createElement('div')
		outer.setAttribute('data-vn-combobox', '')
		fixture.host.before(outer)
		outer.append(fixture.host)
		const context = new VeneerRegistry(document).context(createVeneerComboboxPlugin())
		try {
			expect(
				() =>
					new VeneerCombobox(outer, {
						...context,
						own: (component) => {
							context.own(component)
							const inner = new VeneerCombobox(fixture.host, context)
							expect(context.component(fixture.host)).toBe(inner)
						},
					}),
			).toThrow(expect.objectContaining({ code: 'COMBOBOX_CONTROL' }))
			expect(context.component(outer)).toBeUndefined()
			const inner = requireValue(context.component(fixture.host))
			expect(inner.destroyed).toBe(false)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			expect(fixture.control.classList.contains('visually-hidden')).toBe(true)
		} finally {
			context.component(outer)?.destroy()
			context.component(fixture.host)?.destroy()
			outer.remove()
			fixture.root.remove()
		}
	})
	it('rejects invalid anatomy and rolls back registry construction failures', async () => {
		const fixture = renderComboboxFixture()
		const unmarked = renderComboboxFixture({ marker: 'data-port' })
		const nested = renderComboboxFixture()
		const outer = document.createElement('div')
		outer.setAttribute('data-vn-combobox', '')
		nested.host.before(outer)
		outer.append(nested.host)
		const inner = createVeneerCombobox(nested.host)
		try {
			expect(() => createVeneerCombobox(outer)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_CONTROL' }),
			)
			expect(
				new VeneerRegistry(document).component(createVeneerComboboxPlugin(), outer),
			).toBeUndefined()
			expect(nested.host.querySelectorAll('output')).toHaveLength(1)
			expect(nested.control.classList.contains('visually-hidden')).toBe(true)
			inner.destroy()
			expect(nested.control.classList.contains('visually-hidden')).toBe(false)
			expect(() => createVeneerCombobox(unmarked.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_MARKER' }),
			)
			fixture.control.multiple = true
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_CONTROL' }),
			)
			fixture.control.multiple = false
			const extra = document.createElement('select')
			fixture.host.append(extra)
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_CONTROL' }),
			)
			extra.remove()
			fixture.control.remove()
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_CONTROL' }),
			)
			fixture.frame.append(fixture.control)
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_CONTROL' }),
			)
			fixture.host.prepend(fixture.control)
			fixture.empty.remove()
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
			fixture.frame.append(fixture.empty)
			fixture.frame.removeAttribute('popover')
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
			fixture.frame.setAttribute('popover', 'auto')
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
			fixture.frame.setAttribute('popover', 'manual')
			fixture.listbox.insertAdjacentHTML('beforeend', '<div role="option">Authored</div>')
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
			fixture.listbox.replaceChildren()
			expect(fixture.control.classList.contains('visually-hidden')).toBe(false)
			const context = new VeneerRegistry(document).context(createVeneerComboboxPlugin())
			const first = new VeneerCombobox(fixture.host, context)
			fixture.input.focus()
			await userEvent.keyboard('nowhere{Escape}{Tab}')
			expect(fixture.input.validity.customError).toBe(true)
			expect(() => new VeneerCombobox(fixture.host, context)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_CONTROL' }),
			)
			expect(context.component(fixture.host)).toBe(first)
			expect([fixture.input.validity.customError, fixture.control.validity.customError]).toEqual([
				true,
				true,
			])
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			expect(fixture.listbox.querySelectorAll('[role="option"]')).toHaveLength(
				LISTBOX_PORTS.length + 1,
			)
			expect(fixture.control.classList.contains('visually-hidden')).toBe(true)
			first.destroy()
			expect(fixture.control.classList.contains('visually-hidden')).toBe(false)
			expect(fixture.listbox.children).toHaveLength(0)
			expect([fixture.input.validity.valid, fixture.control.validity.valid]).toEqual([true, true])
		} finally {
			new VeneerRegistry(document).component(createVeneerComboboxPlugin(), fixture.host)?.destroy()
			inner.destroy()
			fixture.root.remove()
			unmarked.root.remove()
			nested.root.remove()
		}
	})

	it('suppresses selection and change events after teardown inside a select hook', async () => {
		const fixture = renderComboboxFixture({ value: 'riga' })
		const changes = createRecorder<readonly [VeneerComboboxEventMap['change']]>()
		const inputs = createRecorder<readonly [Event]>()
		fixture.control.addEventListener('input', inputs.handler)
		const combobox: VeneerComboboxInterface = createVeneerCombobox(fixture.host, {
			on: { select: () => combobox.destroy(), change: changes.handler },
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}kie')
			await userEvent.keyboard('{Enter}')
			expect(combobox.destroyed).toBe(true)
			expect(fixture.control.value).toBe('riga')
			expect(fixture.input.value).toBe('kie')
			expect(inputs.count).toBe(0)
			expect(changes.count).toBe(0)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			expect(combobox.show()).toBe(false)
			combobox.clear()
			expect(fixture.control.value).toBe('riga')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('selects the chosen label on a press that opens the list, so typed text replaces it', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const { input } = fixture
		try {
			await userEvent.click(input)
			expect([combobox.shown, input.selectionStart, input.selectionEnd]).toEqual([true, 0, 6])
			await userEvent.keyboard('riga')
			expect([input.value, combobox.current?.textContent]).toEqual(['riga', 'Rīga'])
			await userEvent.keyboard('{Enter}')
			await userEvent.click(input)
			await userEvent.click(input)
			expect(combobox.shown).toBe(false)
			expect(input.selectionStart).toBe(input.selectionEnd)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('lists an option with no value over a blank query alone, so a search never finds it', async () => {
		const fixture = renderComboboxFixture({ value: 'kiel' })
		requireValue(fixture.control.options[0]).innerHTML = '<b>Choose</b> a port'
		const combobox = createVeneerCombobox(fixture.host)
		try {
			const blank = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-value=""]'))
			expect(blank.outerHTML).toContain('<span data-vn-aside=""><b>Choose</b> a port</span>')
			expect(blank.getAttribute('data-vn-label')).toBe('Choose a port')
			fixture.input.focus()
			fixture.input.select()
			await userEvent.keyboard('r')
			expect([blank.hidden, combobox.current?.textContent]).toEqual([true, 'Rīga'])
			await userEvent.keyboard('{Enter}')
			expect([combobox.value, fixture.input.value]).toEqual(['riga', 'Rīga'])
			fixture.input.select()
			await userEvent.keyboard('port')
			expect([readListboxOptions(fixture.listbox), fixture.empty.hidden]).toEqual([[], false])
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			expect([blank.hidden, combobox.current]).toEqual([false, undefined])
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect([combobox.value, fixture.input.value]).toEqual(['', ''])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('marks refused text invalid, reports it through refuse.vn.combobox and the refuse hook, and clears the mark with the refusal', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const hooks = createRecorder<readonly [VeneerComboboxEventMap['refuse']]>()
		const events = createRecorder<readonly [Event, string | null, boolean]>()
		const { control, input } = fixture
		fixture.root.addEventListener('refuse.vn.combobox', (event) =>
			events.handler(event, input.getAttribute('aria-invalid'), input.validity.customError),
		)
		requireValue(control.querySelector<HTMLOptionElement>('option[value="kiel"]')).disabled = true
		control.append(new Option('Twin port', 'east'), new Option('Twin port', 'west'))
		const combobox = createVeneerCombobox(fixture.host, { on: { refuse: hooks.handler } })
		try {
			input.focus()
			input.select()
			await userEvent.keyboard('Paris')
			expect([input.hasAttribute('aria-invalid'), hooks.count]).toEqual([false, 0])
			await userEvent.keyboard('{Tab}')
			expect(hooks.calls.map(([event]) => event.detail)).toEqual([{ text: 'Paris', by: 'blur' }])
			const event = requireValue(hooks.calls[0]?.[0])
			expect([event.target, event.bubbles, event.cancelable]).toEqual([fixture.host, true, false])
			expect(events.calls).toEqual([[event, 'true', true]])
			expect([input.value, control.value]).toEqual(['Paris', 'gdansk'])
			expect((await readAccessibilityNode(input)).properties).toMatchObject({ invalid: 'true' })
			expect(input.classList.contains('is-invalid')).toBe(true)
			expect([control.hasAttribute('aria-invalid'), control.className]).toEqual([
				false,
				'form-select visually-hidden',
			])
			input.focus()
			await userEvent.keyboard('{End}x')
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter', repeat: true }))
			expect(hooks.calls.map(([{ detail }]) => detail).slice(1)).toEqual([
				{ text: 'Parisx', by: 'keyboard' },
			])
			// A disabled option and a name that two options share settle no text.
			for (const text of ['Kiel', 'Twin port']) {
				input.value = text
				input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
				expect(hooks.calls.at(-1)?.[0].detail).toEqual({ text, by: 'keyboard' })
				expect([input.getAttribute('aria-invalid'), control.value]).toEqual(['true', 'gdansk'])
			}
			control.classList.add('is-invalid')
			await waitForDelay()
			combobox.refresh()
			expect([
				input.value,
				input.validity.valid,
				input.hasAttribute('aria-invalid'),
				input.classList.contains('is-invalid'),
			]).toEqual(['Gdańsk', true, false, true])
			control.setAttribute('aria-invalid', 'true')
			await waitForCondition(
				'the input takes the mark of the select',
				() => input.getAttribute('aria-invalid') === 'true',
			)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('commits nothing from a click on a row of an open list whose fieldset turned disabled', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const fieldset = document.createElement('fieldset')
		fixture.host.before(fieldset)
		fieldset.append(fixture.host)
		const combobox = createVeneerCombobox(fixture.host)
		const changes = createRecorder<readonly [Event]>()
		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(combobox.shown).toBe(true)
			fixture.control.addEventListener('change', changes.handler)
			fieldset.disabled = true
			requireValue(fixture.listbox.querySelectorAll<HTMLElement>('[role="option"]')[5]).click()
			expect([fixture.control.value, changes.calls.length]).toStrictEqual(['gdansk', 0])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('ends a refusal that its select was disabled over', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const { control, input } = fixture
		try {
			input.focus()
			input.value = 'Paris'
			fixture.next.focus()
			control.disabled = true
			await waitForCondition('the input mirrors disabled', () => input.disabled)
			combobox.refresh()
			control.disabled = false
			await waitForCondition('the input is enabled again', () => !input.disabled)
			expect([
				input.value,
				input.validity.valid,
				control.validity.valid,
				input.hasAttribute('aria-invalid'),
			]).toEqual(['Gdańsk', true, true, false])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it.each(['form-first', 'combobox-first'] as const)(
		'keeps the invalid mark of refused text in a bound form and leaves none after the refusal ends, %s',
		async (order) => {
			const fixture = renderComboboxFixture({ form: true, value: 'gdansk' })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const model = createPortFormDocument({ default: 'gdansk' })
			const early = order === 'combobox-first' ? createVeneerCombobox(fixture.host) : undefined
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			const combobox = early ?? createVeneerCombobox(fixture.host)
			const { input } = fixture
			try {
				input.focus()
				await userEvent.keyboard('{Control>}a{/Control}Paris{Escape}{Tab}')
				await waitForDelay()
				expect([
					input.getAttribute('aria-invalid'),
					input.classList.contains('is-invalid'),
				]).toEqual(['true', true])
				input.focus()
				await userEvent.keyboard('{Control>}a{/Control}riga{Tab}')
				await waitForCondition('the marks clear', () => !input.classList.contains('is-invalid'))
				expect([input.hasAttribute('aria-invalid'), model.values.port]).toEqual([false, 'riga'])
				adapter.destroy()
				combobox.destroy()
				expect([input.hasAttribute('aria-invalid'), input.className]).toEqual([
					false,
					'form-select',
				])
			} finally {
				combobox.destroy()
				adapter.destroy()
				model.destroy()
				fixture.root.remove()
			}
		},
	)

	it('keeps required off its input and mirrors the shortfall validity of its select, so was-validated paints the field as the browser judges it', async () => {
		const fixture = renderComboboxFixture({ form: true, required: true })
		const { control, input } = fixture
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.root.classList.add('was-validated')
			await waitForCondition('the empty field turns red', () =>
				matchesColor(
					requireValue(parseColor(readStyle(input, 'border-top-color'))),
					readToken(input, '--bs-form-invalid-border-color'),
				),
			)
			expect([
				control.validity.valid,
				control.validity.valueMissing,
				control.validity.customError,
				input.required,
				input.validity.valueMissing,
				input.validity.customError,
				input.validationMessage,
			]).toEqual([false, true, false, false, false, true, control.validationMessage])
			await userEvent.click(input)
			await userEvent.keyboard('kiel{Enter}')
			await waitForCondition('the chosen field turns green', () =>
				matchesColor(
					requireValue(parseColor(readStyle(input, 'border-top-color'))),
					readToken(input, '--bs-form-valid-border-color'),
				),
			)
			expect([control.validity.valid, input.validity.valid, input.validationMessage]).toEqual([
				true,
				true,
				'',
			])
			combobox.clear()
			expect([input.required, input.validity.customError, input.validationMessage]).toEqual([
				false,
				true,
				control.validationMessage,
			])
			control.required = false
			await waitForCondition(
				'the input drops the mirrored aria-required',
				() => !input.hasAttribute('aria-required'),
			)
			expect([input.required, input.validity.valid, input.validationMessage]).toEqual([
				false,
				true,
				'',
			])
			control.required = true
			await waitForCondition(
				'the input takes aria-required again',
				() => input.getAttribute('aria-required') === 'true',
			)
			expect([input.required, input.validity.customError, input.validationMessage]).toEqual([
				false,
				true,
				control.validationMessage,
			])
			combobox.destroy()
			expect([input.required, input.validity.valid, input.validationMessage]).toEqual([
				false,
				true,
				'',
			])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps a typed refusal message over a required select shortfall and restores the shortfall when the refusal ends', async () => {
		const fixture = renderComboboxFixture({ form: true, required: true })
		const optional = renderComboboxFixture({ value: 'gdansk' })
		optional.input.setCustomValidity('Page fault')
		const { control, input } = fixture
		const combobox = createVeneerCombobox(fixture.host, {
			message: 'Choose a port from the list.',
		})
		const other = createVeneerCombobox(optional.host)
		try {
			expect([
				input.required,
				input.validity.customError,
				input.validationMessage,
				control.validity.customError,
			]).toEqual([false, true, control.validationMessage, false])
			expect([optional.input.validity.customError, optional.input.validationMessage]).toEqual([
				true,
				'Page fault',
			])
			input.focus()
			input.value = 'Paris'
			fixture.next.focus()
			expect([input.validationMessage, control.validationMessage]).toEqual([
				'Choose a port from the list.',
				'Choose a port from the list.',
			])
			input.focus()
			await userEvent.keyboard('{Escape}')
			expect([
				control.validity.customError,
				control.validity.valueMissing,
				input.validity.customError,
				input.validationMessage,
			]).toEqual([false, true, true, control.validationMessage])
			fixture.next.focus()
			expect([
				control.validity.customError,
				input.validity.customError,
				input.validationMessage,
			]).toEqual([false, true, control.validationMessage])
			input.focus()
			input.value = 'Nowhere'
			await userEvent.keyboard('{Enter}')
			expect(input.validationMessage).toBe('Choose a port from the list.')
			combobox.refresh()
			expect([control.validity.customError, input.validationMessage]).toEqual([
				false,
				control.validationMessage,
			])
			control.value = 'kiel'
			control.dispatchEvent(new Event('change', { bubbles: true }))
			expect([input.value, input.validity.valid, input.validationMessage]).toEqual([
				'Kiel',
				true,
				'',
			])
			control.value = ''
			control.dispatchEvent(new Event('change', { bubbles: true }))
			expect([input.value, input.validity.customError, input.validationMessage]).toEqual([
				'',
				true,
				control.validationMessage,
			])
			input.focus()
			input.value = 'Paris'
			fixture.next.focus()
			control.disabled = true
			await waitForCondition('the input mirrors disabled over a refusal', () => input.disabled)
			expect(input.validity.customError).toBe(true)
			control.disabled = false
			await waitForCondition('the input enables again over a refusal', () => !input.disabled)
			expect(input.validationMessage).toBe('Choose a port from the list.')
			combobox.refresh()
			combobox.destroy()
			other.destroy()
			expect([input.validity.valid, input.validationMessage]).toEqual([true, ''])
			expect([optional.input.validity.customError, optional.input.validationMessage]).toEqual([
				true,
				'Page fault',
			])
		} finally {
			combobox.destroy()
			other.destroy()
			fixture.root.remove()
			optional.root.remove()
		}
	})

	it('updates the required shortfall validity on form reset after the form resets a chosen value', async () => {
		const empty = renderComboboxFixture({ form: true, required: true })
		const emptyForm = requireValue(empty.root instanceof HTMLFormElement ? empty.root : undefined)
		const preset = renderComboboxFixture({ form: true, required: true, value: 'kiel' })
		const presetForm = requireValue(
			preset.root instanceof HTMLFormElement ? preset.root : undefined,
		)
		const bound = renderComboboxFixture({ form: true, required: true })
		const boundForm = requireValue(bound.root instanceof HTMLFormElement ? bound.root : undefined)
		const first = createVeneerCombobox(empty.host)
		const second = createVeneerCombobox(preset.host)
		const third = createVeneerCombobox(bound.host)
		const adapter = createVeneerForm(boundForm, { guarded: false })
		try {
			expect(
				first.select(
					requireValue(empty.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
				),
			).toBe(true)
			expect([empty.input.value, empty.input.validity.valid]).toEqual(['Kiel', true])
			emptyForm.reset()
			await waitForCondition(
				'the unbound reset mirrors the shortfall after the form resets',
				() => empty.input.validity.customError,
			)
			expect([
				empty.control.value,
				empty.input.value,
				empty.input.validity.customError,
				empty.input.validationMessage,
			]).toEqual(['', '', true, empty.control.validationMessage])

			second.clear()
			expect([preset.input.value, preset.input.validity.customError]).toEqual(['', true])
			presetForm.reset()
			await waitForCondition(
				'the unbound reset restores the chosen port',
				() => preset.input.value === 'Kiel',
			)
			expect([
				preset.control.value,
				preset.input.validity.valid,
				preset.input.validationMessage,
			]).toEqual(['kiel', true, ''])

			expect(
				third.select(
					requireValue(bound.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
				),
			).toBe(true)
			expect([bound.input.value, bound.input.validity.valid]).toEqual(['Kiel', true])
			boundForm.reset()
			expect([bound.control.value, bound.input.value, bound.input.validity.customError]).toEqual([
				'',
				'',
				true,
			])
			await waitForCondition(
				'the scheduled reset reread aligns the bound shortfall message',
				() => bound.input.validationMessage === bound.control.validationMessage,
			)
			expect(bound.input.validationMessage).toBe(bound.control.validationMessage)
		} finally {
			first.destroy()
			second.destroy()
			third.destroy()
			adapter.destroy()
			empty.root.remove()
			preset.root.remove()
			bound.root.remove()
		}
	})

	it('refuses a native submit of an empty required field at the select first and ends its focus on the input', () => {
		const fixture = renderComboboxFixture({ form: true, required: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const refused = createRecorder<readonly [EventTarget | null]>()
		const focused = createRecorder<readonly [EventTarget | null]>()
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('invalid', ({ target }) => refused.handler(target), true)
		form.addEventListener('focusin', ({ target }) => focused.handler(target))
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const combobox = createVeneerCombobox(fixture.host)
		try {
			expect([
				fixture.input.required,
				fixture.control.validity.customError,
				fixture.control.validity.valueMissing,
			]).toEqual([false, false, true])
			expect(fixture.input.validationMessage).toBe(fixture.control.validationMessage)
			expect(fixture.input.validationMessage.length).toBeGreaterThan(0)
			form.requestSubmit()
			expect(refused.calls).toEqual([[fixture.control], [fixture.input]])
			expect(focused.calls.at(-1)).toEqual([fixture.input])
			expect([document.activeElement, submits.count]).toEqual([fixture.input, 0])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('writes the chosen label back on Escape over a closed list, clears the refusal, and passes the next Escape on', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const passed = createRecorder<readonly [boolean]>()
		const { input } = fixture
		fixture.root.addEventListener('keydown', (event) => {
			if (event.key === 'Escape') passed.handler(event.defaultPrevented)
		})
		try {
			input.focus()
			input.select()
			await userEvent.keyboard('Paris{Enter}')
			expect([combobox.shown, input.validity.customError]).toEqual([false, true])
			await userEvent.keyboard('x{Escape}')
			expect([combobox.shown, input.value]).toEqual([false, 'Parisx'])
			await userEvent.keyboard('{Escape}')
			expect([combobox.value, input.value, input.validity.valid]).toEqual([
				'gdansk',
				'Gdańsk',
				true,
			])
			expect([input.hasAttribute('aria-invalid'), passed.count]).toEqual([false, 0])
			await userEvent.keyboard('{Escape}')
			expect(passed.calls).toEqual([[false]])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps typed text on a held Escape, which closes the open list and stops there', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const passed = createRecorder<readonly [Event]>()
		const { input } = fixture
		fixture.root.addEventListener('keydown', passed.handler)
		try {
			input.focus()
			input.value = 'gd'
			input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			expect(combobox.shown).toBe(true)
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect([combobox.shown, input.value]).toEqual([false, 'gd'])
			const held = createKeyboardEvent('keydown', { key: 'Escape', repeat: true })
			input.dispatchEvent(held)
			expect([input.value, held.defaultPrevented, passed.count]).toEqual(['gd', true, 0])
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect([input.value, passed.count]).toEqual(['Gdańsk', 0])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('settles and undoes nothing on a composition key that names its key and reports no composition', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const { input } = fixture
		try {
			input.focus()
			for (const key of ['Enter', 'Escape']) {
				input.value = 'riga'
				input.dispatchEvent(createKeyboardEvent('keydown', { key, keyCode: 229 }))
				expect([combobox.value, input.value, input.validity.valid]).toEqual([
					'gdansk',
					'riga',
					true,
				])
			}
			input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter', keyCode: 13 }))
			expect([combobox.value, input.value]).toEqual(['riga', 'Rīga'])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('opens the matches of typed text on a press, keeps them on the next, and activates nothing over blank text', async () => {
		const fixture = renderComboboxFixture({ value: 'kiel' })
		const combobox = createVeneerCombobox(fixture.host)
		const { input } = fixture
		try {
			input.focus()
			input.select()
			await userEvent.keyboard('gd{ArrowDown}')
			await userEvent.click(input)
			expect([combobox.shown, combobox.current?.textContent]).toEqual([true, 'Gdynia'])
			await userEvent.keyboard('{Escape}')
			await userEvent.click(input)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect([combobox.current?.textContent, input.value]).toEqual(['Gdańsk', 'gd'])
			expect(input.selectionStart).toBe(input.selectionEnd)
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}{Escape}')
			await userEvent.click(input)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect([combobox.shown, combobox.current]).toEqual([true, undefined])
			await userEvent.click(input)
			expect(combobox.shown).toBe(true)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it.each(DOORS)(
		'asks for the chosen label on $door after another text was asked, never shows the rows of that text, and opens the answer on the chosen option',
		async ({ open }) => {
			const fixture = renderComboboxFixture({ value: 'gdynia' })
			const { control, host, input, listbox } = fixture
			host.setAttribute('data-vn-filter', 'none')
			const options = [...control.options]
			const queries = createRecorder<readonly [string]>()
			const combobox = createVeneerCombobox(host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				input.focus()
				await open(combobox)
				// Absence window: the select wrote the chosen label and its rows, so nothing asks.
				await waitForDelay(30)
				expect([combobox.shown, combobox.current?.textContent]).toEqual([true, 'Gdynia'])
				expect(readListboxOptions(listbox)).toHaveLength(options.length)
				expect(queries.count).toBe(0)

				input.select()
				await userEvent.keyboard('gd')
				await waitForCondition('the typed text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				for (const option of options) option.hidden = !['gdansk', 'gdynia'].includes(option.value)
				host.setAttribute('aria-busy', 'false')
				await waitForCondition(
					'the rows of the typed text show',
					() => readListboxOptions(listbox).length === 2,
				)
				const asked = queries.count
				await userEvent.keyboard('{Escape}{Escape}')
				expect([input.value, combobox.shown]).toEqual(['Gdynia', false])

				await open(combobox)
				expect(readListboxOptions(listbox)).toEqual([])
				await waitForCondition('the opening asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual(['Gdynia'])
				for (const option of options) option.hidden = false
				host.setAttribute('aria-busy', 'false')
				await waitForCondition('the answer shows', () => combobox.shown)
				expect(readListboxOptions(listbox)).toHaveLength(options.length)
				expect(combobox.current?.textContent).toBe('Gdynia')

				// The rows answer the chosen label, so the next opening asks nothing.
				combobox.hide()
				await open(combobox)
				expect(readListboxOptions(listbox)).toHaveLength(options.length)
				await waitForDelay(30)
				expect(queries.count).toBe(asked + 1)
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('makes no option active when the answer for the chosen label leaves the chosen option out, and shows no row of another text while a failure stands', async () => {
		const fixture = renderComboboxFixture({ value: 'gdynia' })
		const { control, host, input, listbox } = fixture
		host.setAttribute('data-vn-filter', 'none')
		const queries = createRecorder<readonly [string]>()
		const combobox = createVeneerCombobox(host, {
			on: { query: ({ detail }) => queries.handler(detail.query) },
		})
		try {
			input.focus()
			input.select()
			await userEvent.keyboard('ro')
			await waitForCondition('the typed text is asked', () => queries.calls.at(-1)?.[0] === 'ro')
			for (const option of control.options) option.hidden = option.value !== 'rotterdam'
			host.setAttribute('aria-busy', 'false')
			await waitForCondition(
				'the rows of the typed text show',
				() => readListboxOptions(listbox).length === 1,
			)
			await userEvent.keyboard('{Escape}{Escape}')
			const asked = queries.count
			combobox.show()
			await waitForCondition('the opening asks', () => queries.count === asked + 1)
			host.setAttribute('aria-busy', 'false')
			await waitForCondition('the answer shows', () => combobox.shown)
			expect([readListboxOptions(listbox), combobox.current]).toEqual([['Rotterdam'], undefined])

			expect(combobox.choices?.retry()).toBe(true)
			expect(combobox.choices?.fail()).toBe(true)
			await Promise.resolve()
			combobox.hide()
			combobox.show()
			expect([queries.count, readListboxOptions(listbox)]).toEqual([asked + 2, []])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('fails the query whose hook rejects, keeps the typed text, and sends it again on retry', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.frame.insertAdjacentHTML('beforeend', '<p data-vn-failed hidden>The search failed.</p>')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const asked = createRecorder<readonly [string]>()
		const combobox = createVeneerCombobox(fixture.host, {
			on: {
				query: async ({ detail }) => {
					asked.handler(detail.query)
					await Promise.resolve()
					throw new Error('The port source is down')
				},
			},
		})
		try {
			fixture.input.focus()
			fixture.input.select()
			await userEvent.keyboard('r')
			await waitForCondition('the failed row shows', () => !failed.hidden)
			expect([combobox.shown, combobox.choices?.failed]).toEqual([true, true])
			expect([fixture.host.getAttribute('aria-busy'), fixture.input.value]).toEqual(['false', 'r'])
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(combobox.choices?.retry()).toBe(true)
			expect([failed.hidden, asked.calls]).toEqual([true, [['r'], ['r']]])
			await waitForCondition('the retried query fails too', () => !failed.hidden)
			expect(combobox.value).toBe('gdansk')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('settles typed text once when focus leaves through another control inside its host as combobox.md rules', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.frame.insertAdjacentHTML(
			'beforeend',
			'<p data-vn-failed hidden>The search failed. <button type="button" data-retry>Retry</button></p>',
		)
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const retry = requireValue(failed.querySelector<HTMLButtonElement>('[data-retry]'))
		const asked = createRecorder<readonly [string]>()
		const refusals = createRecorder<readonly [VeneerComboboxEventMap['refuse']]>()
		const changes = createRecorder<readonly [VeneerComboboxEventMap['change']]>()
		const combobox = createVeneerCombobox(fixture.host, {
			on: {
				query: async ({ detail }) => {
					asked.handler(detail.query)
					await Promise.resolve()
					throw new Error('The port source is down')
				},
				refuse: refusals.handler,
				change: changes.handler,
			},
		})
		retry.addEventListener('click', () => combobox.choices?.retry())
		try {
			fixture.input.focus()
			fixture.input.select()
			await userEvent.keyboard('zzz')
			await waitForCondition(
				'the failed row shows for unmatched text',
				() => asked.calls.at(-1)?.[0] === 'zzz' && !failed.hidden,
			)
			await userEvent.keyboard('{Tab}')
			expect([
				document.activeElement,
				refusals.count,
				fixture.input.validity.customError,
			]).toStrictEqual([retry, 0, false])
			// A press on Retry sends the query again, returns focus to the input, and settles nothing.
			const before = asked.count
			await userEvent.keyboard('{Enter}')
			expect([
				document.activeElement,
				combobox.shown,
				asked.count,
				asked.calls.at(-1),
				refusals.count,
			]).toStrictEqual([fixture.input, true, before + 1, ['zzz'], 0])
			await waitForCondition('the retried query fails', () => !failed.hidden)
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(retry)
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(fixture.next)
			expect([fixture.control.value, fixture.input.value]).toStrictEqual(['gdansk', 'zzz'])
			expect(refusals.calls.map(([event]) => event.detail)).toStrictEqual([
				{ text: 'zzz', by: 'blur' },
			])
			expect([
				fixture.input.validity.customError,
				fixture.control.validity.customError,
				fixture.input.getAttribute('aria-invalid'),
				fixture.input.classList.contains('is-invalid'),
			]).toStrictEqual([true, true, 'true', true])

			fixture.input.focus()
			fixture.input.select()
			await userEvent.keyboard('riga')
			await waitForCondition(
				'the failed row shows for a label',
				() => asked.calls.at(-1)?.[0] === 'riga' && !failed.hidden,
			)
			await userEvent.keyboard('{Tab}')
			expect([document.activeElement, changes.count, fixture.control.value]).toStrictEqual([
				retry,
				0,
				'gdansk',
			])
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(fixture.next)
			expect([
				fixture.control.value,
				fixture.input.value,
				fixture.input.validity.valid,
				fixture.control.validity.valid,
			]).toStrictEqual(['riga', 'Rīga', true, true])
			expect(changes.calls.map(([event]) => event.detail)).toStrictEqual([
				{
					from: { value: 'gdansk', label: 'Gdańsk' },
					to: { value: 'riga', label: 'Rīga' },
					by: 'blur',
				},
			])
			expect(refusals.count).toBe(1)

			const parsed = parseMatrix('combobox', matrix)
			const cases: MatrixCase[] = [
				{
					subject: { exit: 'control', text: 'unmatched' },
					observed: { settles: refusals.count === 1 ? 'once' : 'other' },
				},
				{
					subject: { exit: 'control', text: 'label' },
					observed: { settles: changes.count === 1 ? 'once' : 'other' },
				},
			]
			expect(scanMatrix(parsed)).toStrictEqual([])
			expect(
				scanMatrixCases(
					filterMatrixRows(parsed, (row) => row.section === 'Host departure'),
					cases,
				),
			).toStrictEqual([])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('asks the source again on a press over typed text whose query Escape ended, asks nothing over the chosen label before the first query, and asks for the label after it', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.host.setAttribute('data-vn-filter', 'none')
		const queries = createRecorder<readonly [VeneerComboboxEventMap['query']]>()
		const combobox = createVeneerCombobox(fixture.host, { on: { query: queries.handler } })
		try {
			await userEvent.click(fixture.input)
			await waitForDelay()
			expect([combobox.shown, queries.count]).toEqual([true, 0])
			await userEvent.keyboard('r')
			await waitForCondition('the first query', () => queries.count === 1)
			await userEvent.keyboard('{Escape}')
			expect(queries.calls[0]?.[0].detail.signal.aborted).toBe(true)
			await userEvent.click(fixture.input)
			await waitForCondition('the second query', () => queries.count === 2)
			expect(queries.calls.map(([{ detail }]) => detail.query)).toEqual(['r', 'r'])
			expect([fixture.host.getAttribute('aria-busy'), fixture.input.value]).toEqual(['true', 'r'])
			combobox.refresh()
			expect([fixture.input.value, combobox.shown]).toEqual(['Gdańsk', false])
			await userEvent.click(fixture.input)
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			await waitForCondition('the third query', () => queries.count === 3)
			expect(queries.calls.at(-1)?.[0].detail.query).toBe('Gdańsk')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it.each(
		DOORS.flatMap((entry) => [
			{ ...entry, value: '', state: 'no port chosen', loading: true },
			{ ...entry, value: 'kiel', state: 'a port chosen', loading: false },
		]),
	)(
		'asks for the blank text on $door with $state after the text before it was cleared, and makes no row of the answer active',
		async ({ open, value, loading }) => {
			const fixture = renderComboboxFixture({ value })
			const { control, host, input, listbox } = fixture
			host.setAttribute('data-vn-filter', 'none')
			for (const row of loading ? ['Searching ports'] : []) {
				const line = document.createElement('p')
				line.setAttribute('data-vn-slow', '')
				line.hidden = true
				line.textContent = row
				fixture.frame.append(line)
			}
			const options = [...control.options]
			const queries = createRecorder<readonly [string]>()
			const combobox = createVeneerCombobox(host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				input.focus()
				input.select()
				await userEvent.keyboard('gd')
				await waitForCondition('the typed text is asked', () => queries.calls.at(-1)?.[0] === 'gd')
				for (const option of options)
					option.hidden = !['', 'gdansk', 'gdynia', value].includes(option.value)
				host.setAttribute('aria-busy', 'false')
				await waitForCondition(
					'the rows of the typed text show',
					() => readListboxOptions(listbox).length < 5,
				)

				const asked = queries.count
				host.setAttribute('data-vn-debounce', '60000')
				await userEvent.keyboard('{Backspace}{Backspace}')
				combobox.hide()
				expect([input.value, queries.count, combobox.shown]).toEqual(['', asked, false])

				host.setAttribute('data-vn-debounce', '0')
				await open(combobox)
				expect([combobox.shown, readListboxOptions(listbox)]).toEqual([loading, []])
				await waitForCondition('the opening asks', () => queries.count === asked + 1)
				expect(queries.calls.at(-1)).toEqual([''])
				for (const option of options) option.hidden = false
				host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				expect([combobox.shown, combobox.current]).toEqual([true, undefined])
				expect(readListboxOptions(listbox)).toHaveLength(options.length)

				// The rows answer the blank text again, so the next opening asks nothing.
				combobox.hide()
				await open(combobox)
				expect(readListboxOptions(listbox)).toHaveLength(options.length)
				// Absence window: a query with no delay leaves in the task after its opening.
				await waitForDelay(30)
				expect(queries.count).toBe(asked + 1)
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['pageshow', 'change'] as const)(
		'reflects a value written into the select on %s and keeps typed text over an unchanged one',
		async (name) => {
			const fixture = renderComboboxFixture()
			const combobox = createVeneerCombobox(fixture.host)
			const { control, input } = fixture
			const target = { pageshow: window, change: control }[name]
			try {
				control.value = 'kiel'
				await waitForDelay()
				expect(input.value).toBe('')
				target.dispatchEvent(new Event(name, { bubbles: true }))
				expect([input.value, combobox.option?.textContent]).toEqual(['Kiel', 'Kiel'])
				input.focus()
				input.select()
				await userEvent.keyboard('ri')
				target.dispatchEvent(new Event(name, { bubbles: true }))
				expect([input.value, combobox.shown]).toEqual(['ri', true])
				combobox.destroy()
				control.value = 'riga'
				target.dispatchEvent(new Event(name, { bubbles: true }))
				expect(input.value).toBe('ri')
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('marks the chosen option through a commit, a written value, and a clear while the active option moves', async () => {
		const fixture = renderComboboxFixture({ value: 'kiel' })
		const combobox = createVeneerCombobox(fixture.host)
		const { control, input, listbox } = fixture
		const chosen = '[data-vn-chosen]'
		try {
			expect(readListboxOptions(listbox, chosen)).toEqual(['Kiel'])
			await userEvent.click(input)
			// The sheet draws the check on the chosen option alone.
			expect(
				Array.from(listbox.querySelectorAll('[role="option"]'))
					.filter((option) => getComputedStyle(option, '::after').maskImage.startsWith('url('))
					.map(({ textContent }) => textContent),
			).toEqual(['Kiel'])
			await userEvent.keyboard('{ArrowDown}')
			expect([
				combobox.option?.hasAttribute('aria-selected'),
				combobox.current?.hasAttribute('data-vn-chosen'),
				readListboxOptions(listbox, chosen),
			]).toEqual([false, false, ['Kiel']])
			await userEvent.keyboard('{Enter}')
			expect(readListboxOptions(listbox, chosen)).toEqual([input.value])
			control.value = 'riga'
			combobox.show()
			expect(readListboxOptions(listbox, chosen)).toEqual(['Rīga'])
			control.add(new Option('Oslo', 'oslo', false, true))
			await waitForCondition(
				'the added option is marked',
				() => readListboxOptions(listbox, chosen)[0] === 'Oslo',
			)
			expect(readListboxOptions(listbox, chosen)).toHaveLength(1)
			combobox.clear()
			expect(readListboxOptions(listbox, chosen)).toEqual(['Choose a port'])
			control.selectedIndex = -1
			combobox.refresh()
			expect(readListboxOptions(listbox, chosen)).toEqual([])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('stays open with its active row and typed text when an option write changes no source, and renders again when a source changes', async () => {
		const fixture = renderComboboxFixture({ groups: true })
		const combobox = createVeneerCombobox(fixture.host)
		const { control, input, listbox } = fixture
		try {
			input.focus()
			await userEvent.keyboard('gd{ArrowDown}')
			const active = requireValue(combobox.current)
			expect([combobox.shown, active.textContent, input.value]).toStrictEqual([
				true,
				'Gdynia',
				'gd',
			])
			const gdynia = requireValue(
				control.querySelector<HTMLOptionElement>('option[value="gdynia"]'),
			)
			const group = requireValue(control.querySelector('optgroup'))
			gdynia.setAttribute('value', gdynia.value)
			group.setAttribute('label', group.label)
			// Absence window: a MutationObserver runs in the microtask after the write; 50 ms covers any late close.
			await waitForDelay(50)
			expect([combobox.shown, combobox.current, input.value]).toStrictEqual([true, active, 'gd'])

			gdynia.setAttribute('value', 'gdy')
			await waitForCondition(
				'the changed value renders',
				() => listbox.querySelector('[data-vn-value="gdy"]') !== null,
			)
			expect(combobox.shown).toBe(false)

			gdynia.setAttribute('label', 'Port of Gdynia')
			await waitForCondition('the changed label renders', () =>
				readListboxOptions(listbox).includes('Port of Gdynia'),
			)

			const riga = requireValue(control.querySelector<HTMLOptionElement>('option[value="riga"]'))
			riga.textContent = 'Riga'
			await waitForCondition('the changed text renders', () =>
				readListboxOptions(listbox).includes('Riga'),
			)

			riga.disabled = true
			await waitForCondition('the disabled state renders', () =>
				readListboxOptions(listbox, '[aria-disabled="true"]').includes('Riga'),
			)

			riga.hidden = true
			await waitForCondition(
				'the hidden state renders',
				() => !readListboxOptions(listbox).includes('Riga'),
			)

			const first = requireValue(group.firstElementChild)
			group.append(first)
			await waitForCondition(
				'the changed order renders',
				() => readListboxOptions(listbox).at(1) !== first.textContent,
			)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{
			order: 'form first',
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Choose a port.' },
				})
				const combobox = createVeneerCombobox(host)
				return { adapter, combobox }
			},
		},
		{
			order: 'combobox first',
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const combobox = createVeneerCombobox(host)
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Choose a port.' },
				})
				return { adapter, combobox }
			},
		},
	])(
		'aligns the required shortfall message with the form immediately when built $order',
		({ build }) => {
			const fixture = renderComboboxFixture({ form: true, required: true })
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			const { adapter, combobox } = build(fixture.host, form)
			try {
				expect(fixture.control.validationMessage).toBe('Choose a port.')
				expect([fixture.input.validity.customError, fixture.input.validationMessage]).toStrictEqual(
					[true, fixture.control.validationMessage],
				)
			} finally {
				combobox.destroy()
				adapter.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each([
		{
			place: 'a detached form',
			order: 'form first',
			mount: (form: HTMLFormElement) => {
				form.remove()
				return () => undefined
			},
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Choose a port.' },
				})
				const combobox = createVeneerCombobox(host)
				return { adapter, combobox }
			},
		},
		{
			place: 'a detached form',
			order: 'combobox first',
			mount: (form: HTMLFormElement) => {
				form.remove()
				return () => undefined
			},
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const combobox = createVeneerCombobox(host)
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Choose a port.' },
				})
				return { adapter, combobox }
			},
		},
		{
			place: 'a shadow root',
			order: 'form first',
			mount: (form: HTMLFormElement) => {
				const shell = document.body.appendChild(document.createElement('div'))
				shell.attachShadow({ mode: 'open' }).append(form)
				return () => shell.remove()
			},
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Choose a port.' },
				})
				const combobox = createVeneerCombobox(host)
				return { adapter, combobox }
			},
		},
		{
			place: 'a shadow root',
			order: 'combobox first',
			mount: (form: HTMLFormElement) => {
				const shell = document.body.appendChild(document.createElement('div'))
				shell.attachShadow({ mode: 'open' }).append(form)
				return () => shell.remove()
			},
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const combobox = createVeneerCombobox(host)
				const adapter = createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Choose a port.' },
				})
				return { adapter, combobox }
			},
		},
	])('aligns the required shortfall message in $place when built $order', ({ mount, build }) => {
		const fixture = renderComboboxFixture({ form: true, required: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const unmount = mount(form)
		const { adapter, combobox } = build(fixture.host, form)
		try {
			expect(fixture.control.validationMessage).toBe('Choose a port.')
			expect([fixture.input.validity.customError, fixture.input.validationMessage]).toStrictEqual([
				true,
				fixture.control.validationMessage,
			])
		} finally {
			combobox.destroy()
			adapter.destroy()
			unmount()
			fixture.root.remove()
		}
	})

	it('refuses clear and --clear on a disabled or read-only combobox without emitting events', async () => {
		const locks = [
			{ controlDisabled: true, inputDisabled: false, fieldsetDisabled: false, readOnly: false },
			{ controlDisabled: false, inputDisabled: true, fieldsetDisabled: false, readOnly: false },
			{ controlDisabled: false, inputDisabled: false, fieldsetDisabled: true, readOnly: false },
			{ controlDisabled: false, inputDisabled: false, fieldsetDisabled: false, readOnly: true },
		] as const
		for (const lock of locks) {
			const fixture = renderComboboxFixture({ value: 'gdansk' })
			const fieldset = document.createElement('fieldset')
			fixture.host.before(fieldset)
			fieldset.append(fixture.host)
			fixture.input.id = 'locked-combobox-input'
			const button = document.createElement('button')
			button.type = 'button'
			button.textContent = 'Clear port'
			button.setAttribute('command', '--clear')
			button.setAttribute('commandfor', fixture.input.id)
			fixture.root.append(button)
			const scope = createVeneer(fixture.root, { plugins: [createVeneerComboboxPlugin()] })
			const combobox = requireValue(
				new VeneerRegistry(document).component(createVeneerComboboxPlugin(), fixture.host),
			)
			const events = createRecorder<readonly [string]>()
			for (const name of ['input', 'change'])
				fixture.control.addEventListener(name, () => events.handler(name))
			for (const name of [
				VENEER_COMBOBOX_EVENTS.select,
				VENEER_COMBOBOX_EVENTS.change,
				VENEER_COMBOBOX_EVENTS.refuse,
			])
				fixture.host.addEventListener(name, () => events.handler(name))
			try {
				expect(combobox.show()).toBe(true)
				fixture.control.disabled = lock.controlDisabled
				fixture.input.disabled = lock.inputDisabled
				fieldset.disabled = lock.fieldsetDisabled
				fixture.input.readOnly = lock.readOnly
				await waitForCondition(
					'the combobox reflects the locked state',
					() =>
						fixture.control.matches(':disabled') ===
							(lock.controlDisabled || lock.fieldsetDisabled) &&
						fixture.input.matches(':disabled') ===
							(lock.controlDisabled || lock.inputDisabled || lock.fieldsetDisabled) &&
						fixture.input.readOnly === lock.readOnly,
				)
				combobox.clear()
				expect([fixture.control.value, fixture.input.value, combobox.shown, events.count]).toEqual([
					'gdansk',
					'Gdańsk',
					false,
					0,
				])
				await userEvent.click(button)
				expect([fixture.control.value, fixture.input.value, combobox.shown, events.count]).toEqual([
					'gdansk',
					'Gdańsk',
					false,
					0,
				])
			} finally {
				scope.destroy()
				fixture.root.remove()
			}
		}
	})

	it('mirrors aria-readonly on the select to readonly on the input without overwriting an authored readonly', async () => {
		const preset = renderComboboxFixture({ value: 'gdansk' })
		preset.control.setAttribute('aria-readonly', 'true')
		const first = createVeneerCombobox(preset.host)
		const live = renderComboboxFixture({ value: 'gdansk' })
		const second = createVeneerCombobox(live.host)
		const authored = renderComboboxFixture({ value: 'gdansk' })
		authored.input.setAttribute('readonly', 'readonly')
		const third = createVeneerCombobox(authored.host)
		try {
			expect([
				preset.input.readOnly,
				preset.input.getAttribute('readonly'),
				preset.input.hasAttribute('aria-readonly'),
				preset.control.disabled,
			]).toEqual([true, '', false, false])
			first.destroy()
			expect([
				preset.input.readOnly,
				preset.input.hasAttribute('readonly'),
				preset.input.hasAttribute('aria-readonly'),
			]).toEqual([false, false, false])
			expect(live.input.readOnly).toBe(false)
			expect(second.show()).toBe(true)
			live.control.setAttribute('aria-readonly', 'true')
			await waitForCondition('the input mirrors aria-readonly', () => live.input.readOnly)
			expect([
				second.shown,
				live.input.getAttribute('readonly'),
				live.input.hasAttribute('aria-readonly'),
				live.control.disabled,
			]).toEqual([false, '', false, false])
			live.control.removeAttribute('aria-readonly')
			await waitForCondition('the input drops mirrored readonly', () => !live.input.readOnly)
			expect([live.input.hasAttribute('readonly'), second.show()]).toEqual([false, true])
			live.control.setAttribute('aria-readonly', 'true')
			await waitForCondition('the input mirrors aria-readonly again', () => live.input.readOnly)
			expect(second.shown).toBe(false)
			live.control.setAttribute('aria-readonly', 'false')
			await waitForCondition('aria-readonly false clears readonly', () => !live.input.readOnly)
			expect(live.input.hasAttribute('readonly')).toBe(false)
			live.control.setAttribute('aria-readonly', 'true')
			await waitForCondition('the input mirrors aria-readonly before destroy', () =>
				live.input.hasAttribute('readonly'),
			)
			second.destroy()
			expect([live.input.readOnly, live.input.hasAttribute('readonly')]).toEqual([false, false])
			expect([
				authored.input.readOnly,
				authored.input.getAttribute('readonly'),
				authored.input.hasAttribute('aria-readonly'),
			]).toEqual([true, 'readonly', false])
			authored.control.setAttribute('aria-readonly', 'true')
			await waitForDelay()
			authored.control.removeAttribute('aria-readonly')
			await waitForDelay()
			expect([authored.input.readOnly, authored.input.getAttribute('readonly')]).toEqual([
				true,
				'readonly',
			])
			third.destroy()
			expect([
				authored.input.readOnly,
				authored.input.getAttribute('readonly'),
				authored.input.hasAttribute('aria-readonly'),
			]).toEqual([true, 'readonly', false])
		} finally {
			first.destroy()
			second.destroy()
			third.destroy()
			preset.root.remove()
			live.root.remove()
			authored.root.remove()
		}
	})

	it('keeps the value of a read-only combobox across interactions and submits it in FormData', async () => {
		const selectLocked = renderComboboxFixture({ form: true, value: 'gdansk' })
		selectLocked.control.setAttribute('aria-readonly', 'true')
		const inputLocked = renderComboboxFixture({ form: true, value: 'gdansk' })
		inputLocked.input.setAttribute('readonly', '')
		try {
			for (const fixture of [selectLocked, inputLocked]) {
				const form = requireValue(
					fixture.root instanceof HTMLFormElement ? fixture.root : undefined,
				)
				fixture.input.id = 'readonly-combobox-input'
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = 'Clear port'
				button.setAttribute('command', '--clear')
				button.setAttribute('commandfor', fixture.input.id)
				form.append(button)
				const scope = createVeneer(form, { plugins: [createVeneerComboboxPlugin()] })
				const combobox = requireValue(
					new VeneerRegistry(document).component(createVeneerComboboxPlugin(), fixture.host),
				)
				const events = createRecorder<readonly [string]>()
				for (const name of ['input', 'change'])
					fixture.control.addEventListener(name, () => events.handler(name))
				for (const name of [
					VENEER_COMBOBOX_EVENTS.select,
					VENEER_COMBOBOX_EVENTS.change,
					VENEER_COMBOBOX_EVENTS.refuse,
				])
					fixture.host.addEventListener(name, () => events.handler(name))
				try {
					expect(combobox.show()).toBe(false)
					expect(
						combobox.select(
							requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
						),
					).toBe(false)
					await userEvent.click(fixture.input)
					await userEvent.keyboard('{ArrowDown}{Enter}{Escape}')
					combobox.clear()
					await userEvent.click(button)
					expect([
						fixture.control.value,
						fixture.input.value,
						combobox.shown,
						events.count,
						new FormData(form).get('port'),
					]).toEqual(['gdansk', 'Gdańsk', false, 0, 'gdansk'])
				} finally {
					scope.destroy()
				}
			}
		} finally {
			selectLocked.root.remove()
			inputLocked.root.remove()
		}
	})

	it('writes the chosen label back over typed text, with no refusal, as focus leaves a field that turned read-only', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const refusals = createRecorder<readonly [string]>()
		const combobox = createVeneerCombobox(fixture.host, {
			on: { refuse: ({ detail }) => refusals.handler(detail.text) },
		})
		try {
			for (const text of ['nowhere', 'Kiel']) {
				await userEvent.fill(fixture.input, text)
				fixture.control.setAttribute('aria-readonly', 'true')
				await waitForCondition('the input mirrors the state', () => fixture.input.readOnly)
				await userEvent.tab()
				expect([
					fixture.input.value,
					fixture.control.value,
					fixture.input.getAttribute('aria-invalid'),
					refusals.count,
				]).toEqual(['Gdańsk', 'gdansk', null, 0])
				fixture.control.removeAttribute('aria-readonly')
				await waitForCondition('the input takes text again', () => !fixture.input.readOnly)
			}
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('refuses to open, commit, or clear in the step that marks the select read-only, before the input mirrors it', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const events = createRecorder<readonly [string]>()
		for (const name of ['input', 'change'])
			fixture.control.addEventListener(name, () => events.handler(name))
		try {
			fixture.control.setAttribute('aria-readonly', 'true')
			const other = requireValue(
				fixture.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]'),
			)
			expect([combobox.show(), combobox.select(other)]).toEqual([false, false])
			combobox.clear()
			expect([fixture.control.value, fixture.input.value, events.count]).toEqual([
				'gdansk',
				'Gdańsk',
				0,
			])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('disables the input of a select that a fieldset around the select alone disables', () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		const fieldset = document.createElement('fieldset')
		fieldset.disabled = true
		fixture.control.before(fieldset)
		fieldset.append(fixture.control)
		const combobox = createVeneerCombobox(fixture.host)
		try {
			expect([fixture.input.disabled, combobox.show()]).toEqual([true, false])
			fieldset.disabled = false
			combobox.refresh()
			expect([fixture.input.disabled, combobox.show()]).toEqual([false, true])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('shows the value that the page writes into a focused read-only field of a remote list', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.control.setAttribute('aria-readonly', 'true')
		const combobox = createVeneerCombobox(fixture.host)
		try {
			fixture.input.focus()
			fixture.control.replaceChildren(new Option('Bergen', 'bergen', true, true))
			await waitForCondition(
				'the field shows the written value',
				() => fixture.input.value === 'Bergen',
			)
			expect(document.activeElement).toBe(fixture.input)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps a label element of the input as its name over the label of the select', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.input.id = 'ship-port-input'
		const label = document.createElement('label')
		label.htmlFor = fixture.input.id
		label.textContent = 'Ship port'
		fixture.root.prepend(label)
		const combobox = createVeneerCombobox(fixture.host)
		try {
			expect([
				fixture.input.hasAttribute('aria-labelledby'),
				(await readAccessibilityNode(fixture.input)).name,
			]).toEqual([false, 'Ship port'])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps an authored aria-label or aria-labelledby on the input and falls back to the select label otherwise', async () => {
		const named = renderComboboxFixture({ value: 'gdansk' })
		named.input.setAttribute('aria-label', 'Ship port')
		const referenced = renderComboboxFixture({ value: 'gdansk' })
		const caption = document.createElement('span')
		caption.id = 'custom-port-name'
		caption.textContent = 'Assigned port'
		referenced.root.prepend(caption)
		referenced.input.setAttribute('aria-labelledby', caption.id)
		const blankLabel = renderComboboxFixture({ value: 'gdansk' })
		blankLabel.input.setAttribute('aria-label', '   ')
		const blankReference = renderComboboxFixture({ value: 'gdansk' })
		blankReference.input.setAttribute('aria-labelledby', '   ')
		const unlabelled = renderComboboxFixture({ value: 'gdansk' })
		const entries = [
			{ fixture: named, name: 'Ship port', labelledBy: null, labeled: false, restored: null },
			{
				fixture: referenced,
				name: 'Assigned port',
				labelledBy: 'custom-port-name',
				labeled: false,
				restored: 'custom-port-name',
			},
			{
				fixture: blankLabel,
				name: 'Destination port',
				labelledBy: 'generated',
				labeled: true,
				restored: null,
			},
			{
				fixture: blankReference,
				name: 'Destination port',
				labelledBy: 'generated',
				labeled: true,
				restored: '   ',
			},
			{
				fixture: unlabelled,
				name: 'Destination port',
				labelledBy: 'generated',
				labeled: true,
				restored: null,
			},
		] as const
		try {
			for (const entry of entries) {
				entry.fixture.label.removeAttribute('id')
				const combobox = createVeneerCombobox(entry.fixture.host)
				try {
					const expectedLabelledBy =
						entry.labelledBy === 'generated' ? entry.fixture.label.id : entry.labelledBy
					expect([
						entry.fixture.label.hasAttribute('id'),
						entry.fixture.input.getAttribute('aria-labelledby'),
						(await readAccessibilityNode(entry.fixture.input)).name,
					]).toEqual([entry.labeled, expectedLabelledBy, entry.name])
					combobox.destroy()
					expect([
						entry.fixture.label.hasAttribute('id'),
						entry.fixture.input.getAttribute('aria-labelledby'),
					]).toEqual([false, entry.restored])
				} finally {
					combobox.destroy()
				}
			}
		} finally {
			for (const { fixture } of entries) fixture.root.remove()
		}
	})

	it.each([
		{
			name: 'the default',
			plugin: undefined,
			markup: 'two',
			factory: undefined,
			asked: ['a', 'ab'],
		},
		{
			name: 'the plugin option',
			plugin: { min: 2 },
			markup: '',
			factory: undefined,
			asked: ['ab'],
		},
		{
			name: 'the markup over the plugin option',
			plugin: { min: 9 },
			markup: '2',
			factory: undefined,
			asked: ['ab'],
		},
		{
			name: 'the instance option over the markup',
			plugin: undefined,
			markup: '2',
			factory: { min: 0 },
			asked: ['a', 'ab'],
		},
	])(
		'holds a source back under the least text of $name',
		async ({ plugin, markup, factory, asked }) => {
			const fixture = renderComboboxFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.host.setAttribute('data-vn-debounce', '0')
			fixture.host.setAttribute('data-vn-min', markup)
			const queried = createRecorder<readonly [string]>()
			fixture.host.addEventListener(VENEER_COMBOBOX_EVENTS.query, () => {
				queried.handler(fixture.input.value)
				fixture.host.setAttribute('aria-busy', 'false')
			})
			const kind = createVeneerComboboxPlugin(plugin ?? {})
			const booted = createVeneer(fixture.root, { plugins: [kind] })
			const combobox = factory
				? createVeneerCombobox(fixture.host, factory)
				: requireValue(new VeneerRegistry(document).component(kind, fixture.host))
			try {
				await userEvent.fill(fixture.input, 'a')
				await waitForDelay(50)
				expect(queried.calls.flat()).toStrictEqual(asked.slice(0, -1))
				await userEvent.fill(fixture.input, 'ab')
				await waitForDelay(50)
				expect(queried.calls.flat()).toStrictEqual(asked)
			} finally {
				combobox.destroy()
				booted.destroy()
				fixture.root.remove()
			}
		},
	)

	it('shows the short row in place of the options until the least text stands, and refuses a least count that is no number', async () => {
		const fixture = renderComboboxFixture()
		const short = document.createElement('p')
		short.className = 'dropdown-item-text mb-0'
		short.setAttribute('data-vn-short', '')
		short.textContent = 'Type at least 2 characters'
		fixture.frame.append(short)
		expect(() => createVeneerCombobox(fixture.host, JSON.parse('{"min":"2"}'))).toThrow(
			expect.objectContaining({ code: 'COMBOBOX_OPTIONS' }),
		)
		const combobox = createVeneerCombobox(fixture.host, { min: 2 })
		const readings: unknown[] = []
		try {
			const label = requireValue(fixture.control.options[1]).text
			for (const text of [` ${label.slice(0, 1)} `, '', label.slice(0, 2)]) {
				await userEvent.click(fixture.input)
				await userEvent.fill(fixture.input, text)
				readings.push([
					combobox.shown,
					short.checkVisibility(),
					fixture.listbox.querySelectorAll('[role="option"]:not([hidden])').length > 0,
				])
			}
			expect(readings).toStrictEqual([
				[true, true, false],
				[true, true, false],
				[true, false, true],
			])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it.each(
		DOORS.flatMap(({ door, open }) => [
			{ door, open, chosen: false, row: door !== 'ArrowDown' },
			{ door, open, chosen: true, row: door === 'ArrowDown' },
		]),
	)(
		'opens every option by $door under a least count, with an option chosen: $chosen, and with a short row: $row',
		async ({ open, chosen, row }) => {
			const fixture = renderComboboxFixture()
			const short = document.createElement('p')
			short.setAttribute('data-vn-short', '')
			short.textContent = 'Type at least 9 characters'
			fixture.frame.append(...(row ? [short] : []))
			fixture.control.selectedIndex = chosen ? 2 : 0
			const combobox = createVeneerCombobox(fixture.host, { min: 9 })
			try {
				fixture.input.focus()
				await open(combobox)
				const options = [...fixture.listbox.querySelectorAll('[role="option"]')]
				expect(combobox.shown).toBe(true)
				expect(options.length).toBeGreaterThan(1)
				expect(options.filter((option) => option.matches('[hidden]'))).toStrictEqual([])
				expect(short.checkVisibility()).toBe(false)
				expect(combobox.current).toBe(options[chosen ? 2 : 0])
				await userEvent.fill(fixture.input, 'H')
				expect(options.filter((option) => !option.matches('[hidden]'))).toStrictEqual([])
				// Typed text stays under the count on a close, and the restored label opens every option again.
				combobox.refresh()
				combobox.hide()
				expect(combobox.show()).toBe(true)
				const reopened = [...fixture.listbox.querySelectorAll('[role="option"]')]
				expect(reopened.filter((option) => option.matches('[hidden]'))).toStrictEqual([])
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(DOORS.flatMap((entry) => [false, true].map((chosen) => ({ ...entry, chosen }))))(
		'opens every option by $door over an emptied field and after a failed query under a least count, with an option chosen: $chosen',
		async ({ door, open, chosen }) => {
			const fixture = renderComboboxFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.control.selectedIndex = chosen ? 2 : 0
			const combobox = createVeneerCombobox(fixture.host, { min: 2 })
			try {
				fixture.input.focus()
				await userEvent.fill(fixture.input, 'zz')
				await waitForCondition('the query leaves', () => combobox.choices?.fail() === true)
				await userEvent.fill(fixture.input, 'z')
				await userEvent.fill(fixture.input, '')
				combobox.hide()
				await open(combobox)
				const emptied = [...fixture.listbox.querySelectorAll('[role="option"]')]
				expect(combobox.shown).toBe(true)
				expect(emptied.filter((option) => option.matches('[hidden]'))).toStrictEqual([])
				expect(combobox.current?.hasAttribute('data-vn-chosen') === true).toBe(
					!chosen || door === 'show',
				)
				await userEvent.fill(fixture.input, 'zz')
				await waitForCondition('the query leaves again', () => combobox.choices?.fail() === true)
				await userEvent.fill(fixture.input, 'z')
				combobox.refresh()
				combobox.hide()
				await open(combobox)
				// A restored label asks the source, whose answer opens the list.
				await waitForDelay(20)
				fixture.host.setAttribute('aria-busy', 'false')
				await waitForDelay(20)
				const restored = [...fixture.listbox.querySelectorAll('[role="option"]')]
				expect(combobox.shown).toBe(true)
				expect(restored.filter((option) => option.matches('[hidden]'))).toStrictEqual([])
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(['oslo', 'bergen'] as const)(
		'keeps the active option %s of an open list under a least count when the select receives another option',
		async (active) => {
			const fixture = renderComboboxFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.control.replaceChildren(
				new Option('Choose a port', ''),
				new Option('Oslo', 'oslo', true, true),
				new Option('Bergen', 'bergen'),
			)
			const combobox = createVeneerCombobox(fixture.host, { min: 2 })
			try {
				fixture.input.focus()
				expect(combobox.show()).toBe(true)
				combobox.choices?.activate(
					Array.from(fixture.listbox.querySelectorAll<HTMLElement>('[role="option"]')).find(
						(option) => option.textContent?.toLowerCase() === active,
					),
				)
				fixture.control.append(new Option('Riga', 'riga'))
				await waitForDelay(50)
				expect([
					combobox.current?.textContent?.toLowerCase(),
					fixture.listbox.querySelectorAll('[role="option"]:not([hidden])').length,
				]).toStrictEqual([active, 4])
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(DOORS.flatMap((entry) => [0, 2].map((min) => ({ ...entry, min }))))(
		'shows the failed row for the label whose query fails after an opening by $door, under a least count of $min',
		async ({ open, min }) => {
			const fixture = renderComboboxFixture({ value: 'gdansk' })
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.frame.insertAdjacentHTML(
				'beforeend',
				'<p data-vn-slow hidden>The search runs.</p><p data-vn-failed hidden>The search failed.</p>',
			)
			const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
			const queries = createRecorder<readonly [string]>()
			const combobox = createVeneerCombobox(fixture.host, {
				min,
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				fixture.input.focus()
				await userEvent.fill(fixture.input, 'os')
				await waitForCondition('the first query leaves', () => queries.count === 1)
				fixture.host.setAttribute('aria-busy', 'false')
				await waitForDelay(20)
				combobox.refresh()
				combobox.hide()
				await open(combobox)
				await waitForCondition('the label is asked', () => queries.count === 2)
				expect(combobox.choices?.fail()).toBe(true)
				expect([failed.hidden, combobox.choices?.failed, combobox.choices?.count]).toStrictEqual([
					false,
					true,
					0,
				])
			} finally {
				combobox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('lists the first options that an open list receives while its host is busy under a least count, and keeps them after', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.control.replaceChildren(new Option('Choose a port', ''))
		fixture.frame.insertAdjacentHTML('beforeend', '<p data-vn-short>Type at least 2 characters</p>')
		const combobox = createVeneerCombobox(fixture.host, { min: 2 })
		try {
			fixture.input.focus()
			expect(combobox.show()).toBe(true)
			fixture.host.setAttribute('aria-busy', 'true')
			await waitForDelay(20)
			fixture.control.append(new Option('Oslo', 'oslo'))
			await waitForDelay(20)
			const rows = '[role="option"]:not([hidden])'
			expect(fixture.listbox.querySelectorAll(rows)).toHaveLength(2)
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForDelay(20)
			expect(combobox.shown).toBe(true)
			expect(fixture.listbox.querySelectorAll(rows)).toHaveLength(2)
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('leaves a closed field alone on Alt+ArrowUp under a least count, with no active option and no status sentence', async () => {
		const fixture = renderComboboxFixture()
		fixture.control.selectedIndex = 2
		const combobox = createVeneerCombobox(fixture.host, { min: 9 })
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}')
			await waitForDelay(VENEER_LISTBOX_STATUS_DELAY + 100)
			expect([
				combobox.shown,
				combobox.current,
				fixture.input.getAttribute('aria-activedescendant'),
				fixture.host.querySelector('output')?.textContent,
			]).toStrictEqual([false, undefined, null, ''])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('shows the short row over a source field whose select holds no option yet, and sends no query for it', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.control.replaceChildren(new Option('Choose a port', ''))
		const short = document.createElement('p')
		short.setAttribute('data-vn-short', '')
		short.textContent = 'Type at least 2 characters'
		fixture.frame.append(short)
		const queried = createRecorder<readonly [Event]>()
		fixture.host.addEventListener(VENEER_COMBOBOX_EVENTS.query, queried.handler)
		const combobox = createVeneerCombobox(fixture.host, { min: 2 })
		try {
			await userEvent.click(fixture.input)
			await waitForDelay(50)
			expect([combobox.shown, short.checkVisibility(), queried.count]).toStrictEqual([
				true,
				true,
				0,
			])
			// The rows that the application adds stand in the open list without another press.
			fixture.control.append(new Option('Oslo', 'oslo'))
			await waitForDelay(50)
			expect([
				short.checkVisibility(),
				fixture.listbox.querySelectorAll('[role="option"]:not([hidden])').length,
			]).toStrictEqual([false, 2])
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back combobox hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderComboboxFixture()
			const host = fixture.host
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerComboboxPlugin(),
					(context, failure) =>
						new engines.VeneerCombobox(host, context, {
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

	it('refuses a min option that is not a nonnegative safe integer with COMBOBOX_OPTIONS', () => {
		const fixture = renderComboboxFixture()
		try {
			for (const min of [Number.NaN, -1, 1.5, Number.POSITIVE_INFINITY]) {
				expect(() => createVeneerCombobox(fixture.host, { min })).toThrow(
					expect.objectContaining({
						code: 'COMBOBOX_OPTIONS',
						message: expect.stringContaining('a nonnegative safe integer'),
					}),
				)
			}
		} finally {
			fixture.root.remove()
		}
	})

	it('clears aria-busy after a combobox query promise resolves with options, leaves a void hook to the page, avoids a second clear, and ignores a late older promise', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '0')
		fixture.frame.insertAdjacentHTML(
			'beforeend',
			'<p data-vn-slow hidden>Searching</p><p data-vn-failed hidden>Failed</p>',
		)
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const steps = [
			'promise',
			'reject',
			'void',
			'early',
			'first',
			'second',
			'closed',
			'debounced',
			'next',
		].values()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const combobox = createVeneerCombobox(fixture.host, {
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
									fixture.control.replaceChildren(
										new Option(`Port ${detail.query}`, detail.query),
										new Option(`Pier ${detail.query}`, `${detail.query}-2`),
									)
								})
				},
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
			expect(atClear.calls.map(([rows]) => rows)).toStrictEqual([['Port os', 'Pier os']])
			expect(combobox.current?.textContent).toBe('Port os')

			await userEvent.fill(fixture.input, 'zz')
			await waitForCondition('reject query leaves', () => gates.has('reject'))
			requireValue(gates.get('reject')).reject(new Error('Network error'))
			await waitForCondition('failed row shows', () => !failed.hidden)
			expect([combobox.choices?.failed, fixture.host.getAttribute('aria-busy')]).toStrictEqual([
				true,
				'false',
			])

			await userEvent.fill(fixture.input, 'ki')
			await waitForCondition('void query leaves', () => gates.has('void'))
			// Absence window: confirms a void hook leaves aria-busy true past promise settlement.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			fixture.host.setAttribute('aria-busy', 'false')

			await userEvent.fill(fixture.input, 'be')
			await waitForCondition('early query leaves', () => gates.has('early'))
			busyWrites.clear()
			spoken.clear()
			fixture.control.replaceChildren(new Option('Bergen', 'bergen'))
			await waitForCondition(
				'option renders before manual clear',
				() => readListboxOptions(fixture.listbox).join() === 'Bergen',
			)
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
			// Absence window: confirms the overtaken promise leaves aria-busy true for the newer request.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			requireValue(gates.get('second')).resolve()
			await waitForCondition(
				'newer request clears aria-busy',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)

			await userEvent.fill(fixture.input, 'gd')
			await waitForCondition('closed request leaves', () => gates.has('closed'))
			combobox.hide()
			busyWatch.takeRecords()
			busyWrites.clear()
			requireValue(gates.get('closed')).resolve()
			// Absence window: confirms a promise resolving after hide writes no aria-busy and stays closed.
			await waitForDelay(30)
			expect([combobox.shown, busyWrites.calls]).toStrictEqual([false, []])

			fixture.host.setAttribute('data-vn-debounce', '80')
			await userEvent.fill(fixture.input, 'ha')
			await waitForCondition('debounced request leaves', () => gates.has('debounced'))
			await userEvent.fill(fixture.input, 'ham')
			expect(gates.has('next')).toBe(false)
			requireValue(gates.get('debounced')).resolve()
			// Absence window: confirms an older promise settling during the next debounce keeps aria-busy true.
			await waitForDelay(30)
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			await waitForCondition('next debounced request leaves', () => gates.has('next'))
			requireValue(gates.get('next')).resolve()
			await waitForCondition(
				'next debounced request clears aria-busy',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
		} finally {
			busyWatch.disconnect()
			statusWatch.disconnect()
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the active option moved by keys when a repeated aria-busy false write arrives on a remote combobox', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '0')
		fixture.control.replaceChildren(new Option('', ''))
		const gate = Promise.withResolvers<void>()
		const combobox = createVeneerCombobox(fixture.host, {
			on: {
				query: () =>
					gate.promise.then(() => {
						fixture.control.replaceChildren(
							new Option('Oslo', 'oslo'),
							new Option('Bergen', 'bergen'),
						)
					}),
			},
		})
		try {
			fixture.input.focus()
			await userEvent.fill(fixture.input, 'os')
			await userEvent.fill(fixture.input, '')
			await userEvent.keyboard('{ArrowDown}')
			gate.resolve()
			await waitForCondition(
				'query settles aria-busy false',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
			expect(combobox.current).toBeUndefined()
			await userEvent.keyboard('{ArrowDown}')
			expect(combobox.current?.textContent).toBe('Oslo')
			fixture.host.setAttribute('aria-busy', 'false')
			await Promise.resolve()
			expect(combobox.current?.textContent).toBe('Oslo')
		} finally {
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('counts a hidden select option as no listed option under min so the short row shows instead of the empty row', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-min', '2')
		fixture.host.setAttribute('data-vn-debounce', '0')
		const emptyOption = new Option('', '')
		emptyOption.hidden = true
		const standIn = new Option('Oslo', '__chosen__', true, true)
		standIn.hidden = true
		fixture.control.replaceChildren(emptyOption, standIn)
		const short = document.createElement('p')
		short.setAttribute('data-vn-short', '')
		short.textContent = 'Type at least 2 characters'
		const slow = document.createElement('p')
		slow.setAttribute('data-vn-slow', '')
		slow.textContent = 'Searching'
		fixture.frame.append(short, slow)
		const asked = createRecorder<readonly [string]>()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const combobox = createVeneerCombobox(fixture.host, {
			on: {
				query: ({ detail }) => {
					asked.handler(detail.query)
					const gate = Promise.withResolvers<void>()
					gates.set(`${detail.query}:${asked.count}`, gate)
					return gate.promise
				},
			},
		})
		try {
			expect([fixture.input.value, combobox.value]).toStrictEqual(['Oslo', '__chosen__'])
			fixture.input.focus()
			for (const door of ['click', 'down', 'show'] as const) {
				for (const act of door === 'click' ? [true] : []) {
					expect(act).toBe(true)
					await userEvent.click(fixture.input)
				}
				for (const act of door === 'down' ? [true] : []) {
					expect(act).toBe(true)
					await userEvent.keyboard('{ArrowDown}')
				}
				for (const act of door === 'show' ? [true] : []) {
					expect(act).toBe(true)
					expect(combobox.show()).toBe(true)
				}
				expect([
					combobox.shown,
					fixture.host.getAttribute('aria-busy'),
					slow.hidden,
					short.hidden,
					fixture.empty.hidden,
				]).toStrictEqual([true, 'true', false, true, true])
				combobox.hide()
			}
			await userEvent.fill(fixture.input, '')
			combobox.hide()
			await userEvent.click(fixture.input)
			expect([combobox.shown, short.hidden, slow.hidden, fixture.empty.hidden]).toStrictEqual([
				true,
				false,
				true,
				true,
			])
			combobox.hide()
			await userEvent.keyboard('{ArrowDown}')
			expect([combobox.shown, short.hidden, slow.hidden, fixture.empty.hidden]).toStrictEqual([
				true,
				false,
				true,
				true,
			])
			await userEvent.fill(fixture.input, 'b')
			expect([combobox.shown, short.hidden, slow.hidden, fixture.empty.hidden]).toStrictEqual([
				true,
				false,
				true,
				true,
			])
			await userEvent.fill(fixture.input, '')
			fixture.control.append(new Option('Bergen', 'bergen'))
			await waitForCondition(
				'visible option renders into the listbox',
				() => fixture.listbox.querySelector('[data-vn-value="bergen"]') !== null,
			)
			combobox.hide()
			expect(combobox.show()).toBe(true)
			expect([short.hidden, readListboxOptions(fixture.listbox)]).toStrictEqual([true, ['Bergen']])
		} finally {
			for (const gate of gates.values()) gate.resolve()
			combobox.destroy()
			fixture.root.remove()
		}
	})

	it('activates the matching or chosen option when a void query hook or host listener writes select options and clears aria-busy in one turn', async () => {
		for (const route of ['hook', 'listener'] as const) {
			const fixture = renderComboboxFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.host.setAttribute('data-vn-debounce', '0')
			fixture.control.replaceChildren(new Option('', ''))
			const listener = new AbortController()
			for (const listen of route === 'listener' ? [true] : []) {
				expect(listen).toBe(true)
				fixture.host.addEventListener(
					VENEER_COMBOBOX_EVENTS.query,
					() => {
						fixture.control.replaceChildren(
							new Option('Bergen', 'bergen'),
							new Option('Oslo', 'oslo', false, fixture.input.value === 'Oslo'),
							new Option('Ostend', 'ostend'),
						)
						fixture.host.setAttribute('aria-busy', 'false')
					},
					{ signal: listener.signal },
				)
			}
			const combobox =
				route === 'hook'
					? createVeneerCombobox(fixture.host, {
							on: {
								query: ({ detail }) => {
									fixture.control.replaceChildren(
										new Option('Bergen', 'bergen'),
										new Option('Oslo', 'oslo', false, detail.query === 'Oslo'),
										new Option('Ostend', 'ostend'),
									)
									fixture.host.setAttribute('aria-busy', 'false')
								},
							},
						})
					: createVeneerCombobox(fixture.host)
			try {
				fixture.input.focus()
				await userEvent.fill(fixture.input, 'be')
				await waitForCondition(
					`${route} clears aria-busy for typed text`,
					() => fixture.host.getAttribute('aria-busy') === 'false',
				)
				expect(combobox.current?.textContent, `${route} typed text`).toBe('Bergen')

				combobox.hide()
				const standIn = new Option('Oslo', 'oslo', true, true)
				standIn.hidden = true
				fixture.control.replaceChildren(new Option('', ''), standIn)
				combobox.refresh()
				await userEvent.click(fixture.input)
				await waitForCondition(
					`${route} clears aria-busy for chosen text`,
					() => fixture.host.getAttribute('aria-busy') === 'false',
				)
				expect(combobox.current?.textContent, `${route} chosen text`).toBe('Oslo')
			} finally {
				listener.abort()
				combobox.destroy()
				fixture.root.remove()
			}
		}
	})

	it('leaves the active option intact when aria-busy stays true across a stale clear during debounce or a same-turn reset', async () => {
		const fixture = renderComboboxFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '80')
		const pinned = new Option('Oslo', 'oslo', true, true)
		pinned.setAttribute('data-vn-pinned', '')
		fixture.control.replaceChildren(new Option('Bergen', 'bergen'), pinned)
		const gates: Array<PromiseWithResolvers<void>> = []
		const combobox = createVeneerCombobox(fixture.host, {
			on: {
				query: () => {
					const gate = Promise.withResolvers<void>()
					gates.push(gate)
					return gate.promise
				},
			},
		})
		try {
			fixture.input.focus()
			await userEvent.fill(fixture.input, 'Oslo')
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			combobox.choices?.activate(undefined)
			expect(combobox.current).toBeUndefined()
			// Simulates an earlier query clearing aria-busy while the next query waits in debounce.
			fixture.host.setAttribute('aria-busy', 'false')
			await Promise.resolve()
			expect(
				[fixture.host.getAttribute('aria-busy'), combobox.current?.textContent],
				'stale clear during debounce',
			).toStrictEqual(['true', undefined])
			await waitForCondition('debounced query leaves', () => gates.length === 1)
			requireValue(gates[0]).resolve()
			await waitForCondition(
				'debounced query clears aria-busy',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
			expect(combobox.current?.textContent, 'chosen option activates once settled').toBe('Oslo')
		} finally {
			for (const gate of gates) gate.resolve()
			combobox.destroy()
			fixture.root.remove()
		}
	})
})
