import { createTime, createVeneer, createWake, createFullscreen, Veneer } from '@src/browser'
import { HIGHLIGHT_NAMES } from '@src/core'
import { requireValue, waitForCondition } from '@orkestrel/test'
import {
	clickAccessible,
	pressKeys,
	readName,
	resolveRendered,
	typeAccessible,
	mount,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { SECTIONS } from '../../../app/browser/constants.js'
import { createShell } from '../../../app/browser/factories.js'
import { Reference } from '../../../app/browser/Reference.js'
import {
	COMPONENT_WAIT,
	buildShowcase,
	clickContents,
	destroyShowcase,
	readHighlightText,
	readListboxOptions,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

afterEach(() => {
	destroyShowcase()
	history.replaceState(null, '', `${location.pathname}${location.search}`)
})

describe('Reference', () => {
	it('owns one root scope and releases acquired wake and fullscreen on destroy', async () => {
		const root = mount(createShell(document, 'light'))
		const reference = new Reference(root)
		const scope = createVeneer(root)
		try {
			for (const id of ['keep-screen-on', 'fullscreen-toggle']) {
				const section = requireValue(root.querySelector<HTMLElement>(`#${id}`))
				requireValue(section.closest<HTMLElement>('[data-workbench-screen]')).hidden = false
			}
			expect(createVeneer(root)).toBe(scope)
			expect(() => new Veneer(root)).toThrow('The root has a live scope')
			const wake = createWake(requireValue(root.querySelector<HTMLElement>('#dispatch-checklist')))
			const host = requireValue(root.querySelector<HTMLElement>('#fullscreen-preview'))
			const fullscreen = createFullscreen(host)
			// Control: the unacquired engines hold no platform resource.
			expect(wake.pressed).toBe(false)
			expect(fullscreen.active).toBe(false)
			await wake.acquire()
			expect(wake.pressed).toBe(true)
			await page
				.getByRole('region', { name: 'Dispatch preview', exact: true })
				.getByRole('button', { name: 'Fullscreen', exact: true })
				.click()
			await waitForCondition(
				'the reference preview enters native fullscreen',
				() => document.fullscreenElement === host,
				COMPONENT_WAIT,
			)
			expect(fullscreen.active).toBe(true)
			reference.destroy()
			await waitForCondition(
				'destroy releases fullscreen',
				() => document.fullscreenElement === null,
				COMPONENT_WAIT,
			)
			expect(wake.pressed).toBe(false)
			expect(wake.active).toBe(false)
			expect(scope.destroyed).toBe(true)
			expect(fullscreen.destroyed).toBe(true)
			reference.destroy()
		} finally {
			reference.destroy()
			if (document.fullscreenElement !== null) await document.exitFullscreen()
			root.remove()
		}
	})

	it('uses the same reference lifetime for a test mount and production departure', async () => {
		await buildShowcase()
		const time = createTime(
			requireValue(document.querySelector<HTMLElement>('#relative-time time')),
		)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
		expect(time.destroyed).toBe(false)
		window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))
		expect(time.destroyed).toBe(true)
		expect(document.querySelector('main')).toBeNull()
	})

	it('shows an example in the empty Autocomplete and Combobox port fields and the Mail To field, and leaves each name to its label', async () => {
		await buildShowcase()
		const autocomplete = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
		await clickContents(`${autocomplete.title} ${requireValue(autocomplete.hint)}`)
		const suggested = resolveRendered('combobox', 'Destination port')
		expect(suggested).toHaveProperty('value', '')
		expect(suggested.getAttribute('placeholder')).toBe('e.g. Gdańsk')
		expect(suggested.matches(':placeholder-shown')).toBe(true)
		const combobox = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(`${combobox.title} ${requireValue(combobox.hint)}`)
		const searchable = resolveRendered('combobox', 'Destination port (required)')
		expect(searchable).toHaveProperty('value', '')
		expect(searchable.getAttribute('placeholder')).toBe('e.g. Gdańsk')
		expect(searchable.matches(':placeholder-shown')).toBe(true)
		const recipient = requireValue(document.getElementById('mail-compose-to'))
		expect(recipient.getAttribute('placeholder')).toBe('e.g. marta@balticbroker.test')
		// Control: the placeholder never joins a name, so a label-less field reads no name.
		const bare = document.createElement('input')
		bare.placeholder = 'e.g. Gdańsk'
		expect(readName(bare)).toBe('')
	})

	it('suggests ports for folded spellings, reports a pick, and keeps free text', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
		await clickContents(`${section.title} ${requireValue(section.hint)}`)
		const host = requireValue(
			document.querySelector<HTMLElement>('#autocomplete [data-vn-autocomplete]'),
		)
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#autocomplete .card-body > output'),
		)
		expect(readListboxOptions(listbox)).toHaveLength(16)
		expect(output.value).toBe('')
		// The plain spelling reaches the accented port, and the painted range keeps its accent.
		await typeAccessible('Destination port', 'arh')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toStrictEqual(['Århus'])
		expect(readHighlightText(HIGHLIGHT_NAMES.match)).toStrictEqual(['Årh'])
		await pressKeys('{ArrowDown}{Enter}')
		expect(input.value).toBe('Århus')
		expect(output.value).toBe('Picked: Århus')
		expect(frame.matches(':popover-open')).toBe(false)
		// A pointer pick writes the port's name, accent kept, and names the port.
		await typeAccessible('Destination port', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		await page.getByRole('option', { name: 'Gdańsk', exact: true }).click()
		expect(input.value).toBe('Gdańsk')
		expect(output.value).toBe('Picked: Gdańsk')
		expect(document.activeElement).toBe(input)
		// Control: text that matches no port stays as typed, closes the list, and clears the pick.
		await typeAccessible('Destination port', 'Dover')
		await waitForCondition('the pick readout clears', () => output.value === '', COMPONENT_WAIT)
		expect(input.value).toBe('Dover')
		expect(frame.matches(':popover-open')).toBe(false)
		await pressKeys('{Enter}')
		expect(input.value).toBe('Dover')
		expect(output.value).toBe('')
	})

	it.each([
		[1280, 32],
		[390, 44],
	])(
		'opens the port suggestions under the field at its width at %s with options %s px tall',
		async (width, height) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				const section = requireValue(SECTIONS.find((entry) => entry.id === 'autocomplete'))
				await clickContents(`${section.title} ${requireValue(section.hint)}`)
				const host = requireValue(
					document.querySelector<HTMLElement>('#autocomplete [data-vn-autocomplete]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
				await typeAccessible('Destination port', 'g')
				await waitForCondition(
					'the suggestions open',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
				const first = requireValue(options[0]).getBoundingClientRect()
				console.info(
					'Autocomplete suggestions geometry',
					JSON.stringify({
						width,
						field: field.toJSON(),
						frame: box.toJSON(),
						count: options.length,
						first: first.toJSON(),
					}),
				)
				expect(box.width).toBe(field.width)
				expect(box.left).toBe(field.left)
				expect(box.top - field.bottom).toBeGreaterThan(0)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.height).toBeLessThanOrEqual(256)
				expect(first.height).toBe(height)
				expect(document.activeElement).toBe(host.querySelector('input'))
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)

	it('picks a port through the keyboard and Check reports it, where a bare Check reports the required message', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(`${section.title} ${requireValue(section.hint)}`)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		// Control: a bare Check refuses the empty required select and reports no port.
		await clickAccessible('button', 'Check')
		expect(select.validity.valueMissing).toBe(true)
		expect(output.value).toBe(select.validationMessage)
		expect(output.value).not.toBe('')
		expect(output.value.startsWith('Port:')).toBe(false)
		await waitForCondition(
			'the refusal marks the field',
			() => input.classList.contains('is-invalid') && input.getAttribute('aria-invalid') === 'true',
			COMPONENT_WAIT,
		)
		// Typing replaces the refusal, so no readout or mark outlives the text it described.
		await typeAccessible('Destination port (required)', 'gdan')
		expect(output.value).toBe('')
		await waitForCondition(
			'the mark leaves the field',
			() => !input.classList.contains('is-invalid') && !input.hasAttribute('aria-invalid'),
			COMPONENT_WAIT,
		)
		expect(
			readListboxOptions(requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))),
		).toStrictEqual(['Gdańsk'])
		await pressKeys('{Enter}')
		expect([select.value, input.value]).toStrictEqual(['gdansk', 'Gdańsk'])
		expect(document.activeElement).toBe(input)
		expect(output.value).toBe('')
		await clickAccessible('button', 'Check')
		expect(output.value).toBe('Port: Gdańsk')
		expect(select.validity.valid).toBe(true)
		expect(select.classList.contains('is-invalid')).toBe(false)
		expect(input.classList.contains('is-invalid')).toBe(false)
	})

	it('keeps text that matches no port on Tab, marks the field invalid, and Check reports the message without a port', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(`${section.title} ${requireValue(section.hint)}`)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		const check = resolveRendered('button', 'Check')
		// A port is chosen first, so the select holds a value that the refused text must not borrow.
		await typeAccessible('Destination port (required)', 'gdan')
		await pressKeys('{Enter}')
		expect(select.value).toBe('gdansk')
		await typeAccessible('Destination port (required)', 'Paris')
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(check)
		expect(input.value).toBe('Paris')
		expect(select.value).toBe('gdansk')
		for (const field of [input, select])
			expect([field.validity.customError, field.validationMessage]).toStrictEqual([
				true,
				'Choose an option from the list.',
			])
		expect(input.matches(':invalid')).toBe(true)
		// Check reports the message and no port, and the field wears the mark Bootstrap draws.
		await pressKeys('{Enter}')
		expect(output.value).toBe('Choose an option from the list.')
		expect(output.value.startsWith('Port:')).toBe(false)
		expect([input.value, select.value]).toStrictEqual(['Paris', 'gdansk'])
		await waitForCondition(
			'the refusal marks the field',
			() => input.classList.contains('is-invalid') && input.getAttribute('aria-invalid') === 'true',
			COMPONENT_WAIT,
		)
		// Control: a name from the list ends the refusal, and Check then reports the port.
		await typeAccessible('Destination port (required)', 'Gdynia')
		expect(output.value).toBe('')
		await pressKeys('{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.valid]).toStrictEqual([
			'gdynia',
			'Gdynia',
			true,
		])
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Gdynia')
		expect(input.classList.contains('is-invalid')).toBe(false)
	})

	it('commits a folded exact match on Tab and refuses a partial one that the list was not asked to complete', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(`${section.title} ${requireValue(section.hint)}`)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const select = requireValue(host.querySelector<HTMLSelectElement>('select'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const output = requireValue(
			document.querySelector<HTMLOutputElement>('#combobox form > output'),
		)
		const check = resolveRendered('button', 'Check')
		// Control: a partial name with the list dismissed is no exact match, so it stays and is refused.
		await typeAccessible('Destination port (required)', 'arh')
		await pressKeys('{Escape}{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.customError]).toStrictEqual(['', 'arh', true])
		// The plain spelling of the accented port, with the list dismissed, commits on leaving.
		await typeAccessible('Destination port (required)', 'arhus')
		await pressKeys('{Escape}{Tab}')
		expect(document.activeElement).toBe(check)
		expect([select.value, input.value, input.validity.valid]).toStrictEqual([
			'arhus',
			'Århus',
			true,
		])
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Århus')
		// With the list open the same spelling commits the active match on Tab.
		await typeAccessible('Destination port (required)', 'GOTEBORG')
		await pressKeys('{Tab}')
		expect([select.value, input.value]).toStrictEqual(['goteborg', 'Göteborg'])
		expect(document.activeElement).toBe(check)
		await pressKeys('{Enter}')
		expect(output.value).toBe('Port: Göteborg')
	})

	it('opens the whole list on a press with the chosen port active, and narrows it for typed text', async () => {
		await buildShowcase()
		const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
		await clickContents(`${section.title} ${requireValue(section.hint)}`)
		const host = requireValue(document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'))
		const input = requireValue(host.querySelector<HTMLInputElement>('input'))
		const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
		const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
		expect(readListboxOptions(listbox)).toHaveLength(17)
		await typeAccessible('Destination port (required)', 'kiel')
		await pressKeys('{Enter}')
		expect(input.value).toBe('Kiel')
		expect(frame.matches(':popover-open')).toBe(false)
		// A press lists every port, not the matches of the label, and marks the chosen one active.
		await clickAccessible('combobox', 'Destination port (required)')
		expect(frame.matches(':popover-open')).toBe(true)
		expect(readListboxOptions(listbox)).toHaveLength(17)
		expect(listbox.querySelector('[data-vn-active]')?.textContent).toBe('Kiel')
		expect(listbox.querySelector('[data-vn-active]')?.getAttribute('aria-selected')).toBe('true')
		expect(input.value).toBe('Kiel')
		// A second press closes the list and keeps the choice.
		await clickAccessible('combobox', 'Destination port (required)')
		expect(frame.matches(':popover-open')).toBe(false)
		expect(input.value).toBe('Kiel')
		// Control: typed text lists its matches only.
		await typeAccessible('Destination port (required)', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		expect(listbox.querySelector('[data-vn-active]')?.textContent).toBe('Gdańsk')
	})

	it.each([
		[1280, 32],
		[390, 44],
	])(
		'opens the whole port list under the field at its width at %s with options %s px tall',
		async (width, height) => {
			await page.viewport(width, 844)
			try {
				await buildShowcase()
				const section = requireValue(SECTIONS.find((entry) => entry.id === 'combobox'))
				await clickContents(`${section.title} ${requireValue(section.hint)}`)
				const host = requireValue(
					document.querySelector<HTMLElement>('#combobox [data-vn-combobox]'),
				)
				const frame = requireValue(host.querySelector<HTMLElement>('.dropdown-menu'))
				const listbox = requireValue(host.querySelector<HTMLElement>('[role="listbox"]'))
				expect(frame.matches(':popover-open')).toBe(false)
				await clickAccessible('combobox', 'Destination port (required)')
				await waitForCondition(
					'the list opens',
					() => frame.matches(':popover-open'),
					COMPONENT_WAIT,
				)
				const field = host.getBoundingClientRect()
				const box = frame.getBoundingClientRect()
				const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')]
				const first = requireValue(options[0]).getBoundingClientRect()
				console.info(
					'Combobox list geometry',
					JSON.stringify({
						width,
						field: field.toJSON(),
						frame: box.toJSON(),
						count: options.length,
						first: first.toJSON(),
						scroll: [frame.scrollHeight, frame.clientHeight],
					}),
				)
				expect(options).toHaveLength(17)
				expect(box.width).toBe(field.width)
				expect(box.left).toBe(field.left)
				expect(box.top - field.bottom).toBeGreaterThan(0)
				expect(box.top - field.bottom).toBeLessThanOrEqual(4)
				expect(box.height).toBeLessThanOrEqual(256)
				expect(box.bottom).toBeLessThanOrEqual(innerHeight)
				expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight)
				expect(first.height).toBe(height)
				expect(
					document.elementFromPoint(first.left + first.width / 2, first.top + first.height / 2),
				).toBe(options[0])
				expect(document.activeElement).toBe(host.querySelector('input'))
			} finally {
				await page.viewport(VIEWPORT.width, VIEWPORT.height)
			}
		},
	)
})
