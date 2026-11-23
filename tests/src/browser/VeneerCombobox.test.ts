import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import type { FormSubmission } from '@orkestrel/form'
import type { VeneerComboboxEventMap, VeneerComboboxInterface } from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	VENEER_COMBOBOX_EVENTS,
	VeneerCombobox,
	VENEER_FORM_EVENTS,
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
import { adoptSheet, readAccessibilityNode, releaseTouch, tapTouch } from '@orkestrel/test/browser'

const sheets: Array<{ release(): void }> = []
beforeAll(() => {
	sheets.push(adoptSheet(bootstrap), adoptSheet(styles))
})
afterAll(() => {
	for (const sheet of sheets) sheet.release()
})

describe('Combobox', () => {
	it('exposes its live choices across refresh and parent cleanup', () => {
		const fixture = renderComboboxFixture()
		const combobox = createVeneerCombobox(fixture.host)
		try {
			const choices = requireValue(combobox.choices)
			expect(choices.listbox).toBe(combobox.listbox)
			expect(combobox.show()).toBe(true)
			expect(choices.expanded).toBe(true)
			const option = requireValue(fixture.listbox.querySelector<HTMLElement>('[role="option"]'))
			choices.activate(option)
			expect(combobox.active).toBe(option)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
			choices.collapse()
			expect(combobox.visible).toBe(false)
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
			expect(combobox.visible).toBe(true)
			expect(combobox.active).toBeUndefined()
			expect((await readAccessibilityNode(fixture.input)).properties).not.toHaveProperty(
				'activedescendant',
			)
			expect(fixture.control.checkValidity()).toBe(false)
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')
			expect(combobox.value).toBe('remote')
			expect(fixture.control.checkValidity()).toBe(true)
			const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
			expect(new FormData(form).get('port')).toBe('remote')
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
					'small fw-semibold text-uppercase text-body-secondary px-3 pt-2 pb-1',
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
			expect(combobox.visible).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect(combobox.active?.textContent).toBe('Kiel')
			expect(fixture.input.value).toBe('Kiel')
			await userEvent.click(fixture.input)
			expect(combobox.visible).toBe(false)
			await userEvent.keyboard('{ArrowDown}')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect(combobox.active?.textContent).toBe('Kiel')
			await userEvent.keyboard('{ArrowDown}')
			expect(combobox.active?.textContent).toBe('Göteborg')
			await userEvent.keyboard('{Escape}{ArrowUp}')
			expect(combobox.active?.textContent).toBe('Kiel')
			await userEvent.keyboard('{Escape}{Control>}a{/Control}gd')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(combobox.active?.textContent).toBe('Gdańsk')
			await userEvent.keyboard('{Escape}{ArrowDown}')
			expect(combobox.visible).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Gdańsk', 'Gdynia'])
			expect(combobox.active?.textContent).toBe('Gdańsk')
			await userEvent.keyboard('zz')
			expect(combobox.visible).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(fixture.empty.hidden).toBe(false)
			expect(combobox.hide()).toBe(true)
			expect(combobox.hide()).toBe(false)
			expect(combobox.show()).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toHaveLength(LISTBOX_PORTS.length + 1)
			expect(combobox.active?.textContent).toBe('Kiel')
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
		const adapter = createVeneerForm(form, model, { guard: false })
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
			expect(combobox.visible).toBe(false)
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
			expect(combobox.active?.textContent).toBe('Kiel')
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
			expect(combobox.visible).toBe(true)
			expect(combobox.active).toBeUndefined()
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
			expect(other.active).toBeUndefined()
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
			expect(combobox.visible).toBe(true)
			expect(combobox.active).toBeUndefined()
			expect(fixture.input.validity.customError).toBe(false)
			await userEvent.keyboard('{Enter}')
			expect(document.activeElement).toBe(fixture.input)
			expect([fixture.input.value, fixture.control.value]).toEqual(['unlisted port', 'riga'])
			for (const control of [fixture.input, fixture.control])
				expect([control.validity.customError, control.validationMessage]).toEqual([
					true,
					'Choose an option from the list.',
				])
			expect(combobox.visible).toBe(false)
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
		const combobox = createVeneerCombobox(fixture.host, { on: { change: changes.handler } })
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}nowhere{Escape}{Tab}')
			expect(fixture.input.validity.customError).toBe(true)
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
		} finally {
			combobox.destroy()
			fixture.root.remove()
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
			expect(combobox.visible).toBe(true)
			expect(combobox.active).toBe(kiel)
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
			expect(combobox.visible).toBe(false)
			expect(changes.calls[0]?.[0].detail).toEqual({
				from: { value: 'riga', label: 'Rīga' },
				to: { value: 'kiel', label: 'Kiel' },
				by: 'api',
			})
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
		const adapter = createVeneerForm(boundForm, model, {
			binding: { on: { submit: receipts.handler } },
			guard: false,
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

	it('focuses the input from the form summary link and a label without touching the field', async () => {
		const fixture = renderComboboxFixture({ form: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const summary = document.createElement('aside')
		fixture.root.after(summary)
		const model = createPortFormDocument({ required: true })
		const adapter = createVeneerForm(form, model, { binding: { summary }, guard: false })
		const combobox = createVeneerCombobox(fixture.host)
		try {
			await userEvent.click(fixture.label)
			expect(document.activeElement).toBe(fixture.input)
			expect(model.touched.has('port')).toBe(false)
			fixture.next.focus()
			form.requestSubmit()
			expect(document.activeElement).toBe(fixture.input)
			fixture.next.focus()
			const link = requireValue(
				summary.querySelector<HTMLAnchorElement>('a[data-form-field="port"]'),
			)
			expect(link.getAttribute('href')).toBe(`#${fixture.control.id}`)
			await userEvent.click(link)
			expect(document.activeElement).toBe(fixture.input)
			expect(fixture.input.getAttribute('aria-invalid')).toBe('true')
			expect(fixture.input.classList.contains('is-invalid')).toBe(true)
		} finally {
			combobox.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
			summary.remove()
		}
	})

	it('reflects a document fill through render.vn.form and a reset', async () => {
		const fixture = renderComboboxFixture({ form: true })
		const form = requireValue(fixture.root instanceof HTMLFormElement ? fixture.root : undefined)
		const plain = renderComboboxFixture({ form: true, value: 'riga' })
		const plainForm = requireValue(plain.root instanceof HTMLFormElement ? plain.root : undefined)
		const model = createPortFormDocument({ default: 'gdansk' })
		const combobox = createVeneerCombobox(fixture.host)
		const other = createVeneerCombobox(plain.host)
		const readings: string[] = []
		const listening = new AbortController()
		window.addEventListener(
			VENEER_FORM_EVENTS.render,
			() => {
				readings.push(fixture.input.value)
			},
			{ signal: listening.signal },
		)
		expect(fixture.input.value).toBe('')
		const adapter = createVeneerForm(form, model, { guard: false })
		try {
			expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gdańsk'])
			expect(readings).toEqual(['Gdańsk'])
			model.fill('port', 'riga')
			expect(fixture.input.value).toBe('Rīga')
			expect(readings.at(-1)).toBe('Rīga')
			fixture.input.focus()
			await userEvent.keyboard('{Control>}a{/Control}Ri{Escape}{Tab}')
			expect(fixture.input.validity.customError).toBe(true)
			form.reset()
			expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gdańsk'])
			expect(fixture.input.validity.valid).toBe(true)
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
			listening.abort()
			combobox.destroy()
			other.destroy()
			adapter.destroy()
			model.destroy()
			fixture.root.remove()
			plain.root.remove()
		}
	})

	it('mirrors aria-invalid, describedby, required, disabled, and is-invalid onto the input', async () => {
		const fixture = renderComboboxFixture()
		fixture.input.setAttribute('aria-describedby', 'authored')
		const combobox = createVeneerCombobox(fixture.host)
		const { control, input } = fixture
		try {
			expect(input.getAttribute('aria-describedby')).toBeNull()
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
			expect(input.required).toBe(false)
			control.disabled = true
			await waitForCondition('the input mirrors disabled', () => input.disabled)
			expect(combobox.show()).toBe(false)
			control.disabled = false
			control.removeAttribute('aria-invalid')
			control.classList.remove('is-invalid')
			await waitForCondition('the input drops the mirrored state', () => !input.disabled)
			expect([input.hasAttribute('aria-invalid'), input.classList.contains('is-invalid')]).toEqual([
				false,
				false,
			])
			combobox.destroy()
			expect(
				['aria-invalid', 'aria-describedby', 'aria-required', 'disabled', 'hidden'].map((name) =>
					input.getAttribute(name),
				),
			).toEqual([null, 'authored', null, null, ''])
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
			fixture.empty.remove()
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
			)
			fixture.frame.append(fixture.empty)
			fixture.frame.removeAttribute('popover')
			expect(() => createVeneerCombobox(fixture.host)).toThrow(
				expect.objectContaining({ code: 'COMBOBOX_PRESENTATION' }),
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
