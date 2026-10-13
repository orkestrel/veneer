import { createTime } from '@src/browser'
import { HIGHLIGHT_NAMES } from '@src/core'
import { requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, typeAccessible } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { SECTIONS } from '../../../app/browser/constants.js'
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
		expect(input.value).toBe('arhus')
		expect(output.value).toBe('Picked: Århus')
		expect(frame.matches(':popover-open')).toBe(false)
		// A pointer pick writes the code and names the port.
		await typeAccessible('Destination port', 'gd')
		expect(readListboxOptions(listbox)).toStrictEqual(['Gdańsk', 'Gdynia'])
		await page.getByRole('option', { name: 'Gdańsk', exact: true }).click()
		expect(input.value).toBe('gdansk')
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
})
