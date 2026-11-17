import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import * as entry from '@src/browser'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import { userEvent, page } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { renderTagsFixture } from '../../setupBrowser.js'
import { adoptSheet, readAccessibilityNode } from '@orkestrel/test/browser'

const sheets: Array<{ release(): void }> = []
beforeAll(() => sheets.push(adoptSheet(bootstrap), adoptSheet(styles)))
afterAll(() => {
	for (const sheet of sheets) sheet.release()
})

describe('Tagger', () => {
	it.each(['anatomy', 'parent', 'presentation'] as const)(
		'validates %s before reading options or checking the maximum',
		(fault) => {
			const fixture = renderTagsFixture()
			const reads = createRecorder<readonly []>()
			const failure = new Error('Options must follow anatomy')
			if (fault === 'anatomy') fixture.input.remove()
			if (fault === 'parent') fixture.host.remove()
			if (fault === 'presentation') fixture.root.classList.add('input-group')
			const code =
				fault === 'anatomy'
					? 'LISTBOX_ANATOMY'
					: fault === 'parent'
						? 'TAGGER_PARENT'
						: 'TAGGER_PRESENTATION'
			try {
				expect(() => entry.createVeneerTagger(fixture.host, { maximum: -1 })).toThrow(
					expect.objectContaining({ code }),
				)
				expect(() =>
					entry.createVeneerTagger(fixture.host, {
						get on(): never {
							reads.handler()
							throw failure
						},
						get maximum(): never {
							reads.handler()
							throw failure
						},
					}),
				).toThrow(expect.objectContaining({ code }))
				expect(reads.count).toBe(0)
				expect(fixture.control.hasAttribute('aria-hidden')).toBe(false)
			} finally {
				fixture.root.remove()
			}
		},
	)
	it('accepts popover="MANUAL" through the shared listbox anatomy contract', () => {
		const fixture = renderTagsFixture()
		fixture.frame.setAttribute('popover', 'MANUAL')
		try {
			const tagger = entry.createVeneerTagger(fixture.host)
			try {
				expect(tagger.show()).toBe(true)
				expect(fixture.frame.matches(':popover-open')).toBe(true)
				expect(tagger.choices?.frame).toBe(fixture.frame)
			} finally {
				tagger.destroy()
			}
		} finally {
			fixture.root.remove()
		}
	})

	it('exposes its live choices and clears them after parent cleanup', () => {
		const fixture = renderTagsFixture()
		const tagger = entry.createVeneerTagger(fixture.host)
		try {
			const choices = requireValue(tagger.choices)
			expect(choices.input).toBe(tagger.input)
			fixture.input.value = 'Operations'
			expect(tagger.show()).toBe(true)
			expect(choices.expanded).toBe(true)
			expect(choices.filter('Operations')).toBe(1)
			const option = requireValue(
				fixture.frame.querySelector<HTMLElement>('[role="option"]:not([hidden])'),
			)
			choices.activate(option)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
			choices.collapse()
			expect(tagger.visible).toBe(false)
			expect(tagger.show()).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(true)
			tagger.destroy()
			expect(tagger.choices).toBeUndefined()
			expect(choices.destroyed).toBe(true)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})
	it('refuses a popup nested in an outer input group before borrowing controls', () => {
		const fixture = renderTagsFixture()
		fixture.root.classList.add('input-group')
		try {
			expect(() => entry.createVeneerTagger(fixture.host).destroy()).toThrow(
				expect.objectContaining({ code: 'TAGGER_PRESENTATION' }),
			)
			expect(fixture.control.hasAttribute('aria-hidden')).toBe(false)
		} finally {
			fixture.root.remove()
		}
	})
	it('writes the status output after the host so the host ends where the field ends', () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			const output = fixture.root.querySelector('[data-vn-status]')
			const field = fixture.host.querySelector('.form-control')
			expect(output).not.toBeNull()
			expect(output?.previousElementSibling).toBe(fixture.host)
			expect(fixture.host.contains(output)).toBe(false)
			expect(output?.getAttribute('aria-live')).toBe('polite')
			const gap =
				(field?.getBoundingClientRect().bottom ?? 0) - fixture.host.getBoundingClientRect().bottom
			expect(Math.abs(gap)).toBeLessThan(1)
			fixture.host.after(document.createElement('p'))
			tags.destroy()
			expect(fixture.root.querySelector('[data-vn-status]')).toBeNull()
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('refuses a host with no parent before borrowing controls, adding chips, or binding listeners', () => {
		const fixture = renderTagsFixture()
		fixture.host.remove()
		try {
			// The platform reading that makes the refusal necessary: after() on a parentless node does nothing.
			const probe = document.createElement('div')
			const lost = document.createElement('output')
			expect(() => probe.after(lost)).not.toThrow()
			expect(lost.parentNode).toBeNull()
			expect(() => entry.createVeneerTagger(fixture.host)).toThrow(
				expect.objectContaining({ code: 'TAGGER_PARENT' }),
			)
			expect(fixture.control.hasAttribute('aria-hidden')).toBe(false)
			expect(fixture.input.hidden).toBe(false)
			expect(fixture.host.querySelector('[data-vn-status]')).toBeNull()
			expect(fixture.host.querySelector('[data-vn-tokens]')?.children).toHaveLength(0)
			const before = [...fixture.control.selectedOptions].length
			fixture.input.value = 'late@example.test'
			fixture.input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
			)
			expect([...fixture.control.selectedOptions]).toHaveLength(before)
			expect(fixture.host.querySelector('[data-vn-tokens]')?.children).toHaveLength(0)
			expect(
				new entry.VeneerRegistry(document).component(
					entry.createVeneerTaggerPlugin(),
					fixture.host,
				),
			).toBe(undefined)
		} finally {
			fixture.root.remove()
		}
	})
	it('keeps the status output beside a host inside a fragment when the fragment is inserted', () => {
		const fixture = renderTagsFixture()
		const fragment = document.createDocumentFragment()
		fragment.append(fixture.host)
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			const output = requireValue(fragment.querySelector('[data-vn-status]'))
			expect(fixture.host.nextElementSibling).toBe(output)
			fixture.root.append(fragment)
			expect(fixture.host.nextElementSibling).toBe(output)
			expect(fixture.root.contains(output)).toBe(true)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('announces an Enter refusal without an obsolete suggestion count', async () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.value = 'desk@example.test'
			fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			fixture.input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
			)
			await waitForCondition(
				'the refusal replaces the pending count',
				() =>
					fixture.root.querySelector('[data-vn-status]')?.textContent ===
					'desk@example.test is already added.',
			)
			expect(fixture.root.querySelector('[data-vn-status]')?.textContent).toBe(
				'desk@example.test is already added.',
			)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('keeps tokens when a later listener cancels Backspace and falls back when beforeinput is absent', async () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			fixture.input.addEventListener('keydown', (event) => event.preventDefault(), { once: true })
			await userEvent.keyboard('{Backspace}')
			expect(tags.values).toHaveLength(1)
			fixture.input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
			)
			await waitForCondition(
				'the fallback removes without beforeinput',
				() => tags.values.length === 0,
			)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('honors a canceled beforeinput deletion and cancels its pending keydown fallback', async () => {
		const fixture = renderTagsFixture()
		fixture.input.addEventListener('beforeinput', (event) => event.preventDefault())
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Backspace}')
			expect(tags.values.map(({ value }) => value)).toEqual(['desk@example.test'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('keeps chip order aligned with native option order when an earlier authored option is selected', async () => {
		const fixture = renderTagsFixture()
		fixture.control.prepend(new Option('Earlier recipient', 'earlier'))
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			tags.add('earlier')
			expect(
				Array.from(fixture.host.querySelectorAll('.chip-remove'), (button) =>
					button.getAttribute('aria-label'),
				),
			).toEqual(['Remove Earlier recipient', 'Remove Harbor desk'])
			for (const button of fixture.host.querySelectorAll('.chip-remove')) {
				expect(button.className).toBe('btn-close chip-remove')
				expect(button.textContent).toBe('')
			}
			fixture.input.focus()
			await userEvent.keyboard('{Backspace}')
			expect(tags.values.map(({ value }) => value)).toEqual(['earlier'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('borrows the native multiple select and exposes named chips and a required combobox', async () => {
		const fixture = renderTagsFixture()
		expect(entry).toHaveProperty('createVeneerTagger')
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.control).toBe(fixture.control)
			expect(tags.values).toEqual([{ value: 'desk@example.test', label: 'Harbor desk' }])
			expect(fixture.control.hidden).toBe(false)
			expect(fixture.control.classList.contains('visually-hidden')).toBe(true)
			expect(fixture.control.tabIndex).toBe(-1)
			expect(fixture.control.getAttribute('aria-hidden')).toBe('true')
			const input = await readAccessibilityNode(fixture.input)
			expect([input.role, input.name, input.properties.required]).toEqual([
				'combobox',
				'Recipients',
				true,
			])
			const button = page.getByRole('button', { name: 'Remove Harbor desk', exact: true })
			expect((await readAccessibilityNode(button.element())).name).toBe('Remove Harbor desk')
			fixture.control.focus()
			expect(document.activeElement).toBe(fixture.input)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('adds with Enter, keeps suggestions open after a pick, and navigates and removes chips with keys', async () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		const submits = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('pilot@example.test{Enter}')
			expect(tags.values.map(({ value }) => value)).toEqual([
				'desk@example.test',
				'pilot@example.test',
			])
			expect(submits.count).toBe(0)
			await userEvent.keyboard('Oper{ArrowDown}{Enter}')
			expect(tags.values.at(-1)).toEqual({ value: 'ops@example.test', label: 'Operations' })
			expect(tags.visible).toBe(true)
			expect(fixture.input.value).toBe('')
			await userEvent.keyboard('{Escape}{ArrowLeft}')
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Operations')
			await userEvent.keyboard('{ArrowLeft}{ArrowRight}{Delete}')
			expect(tags.values).toHaveLength(2)
			expect(document.activeElement).toBe(fixture.input)
			await userEvent.keyboard('{Backspace}')
			expect(tags.values.map(({ value }) => value)).toEqual(['desk@example.test'])
			await userEvent.keyboard('x{Backspace}')
			expect(tags.values).toHaveLength(1)
			// Delete on a chip that has a later chip hands focus to that chip's Remove button.
			await userEvent.keyboard('pilot@example.test{Enter}{Escape}{ArrowLeft}{ArrowLeft}{Delete}')
			expect(tags.values.map(({ value }) => value)).toEqual(['pilot@example.test'])
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove pilot@example.test')
			// A programmatic removal while focus sits outside every chip leaves focus where it is.
			fixture.input.focus()
			fixture.input.blur()
			expect(document.activeElement).toBe(document.body)
			expect(tags.remove('pilot@example.test')).toBe(true)
			expect(document.activeElement).toBe(document.body)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('submits token values through FormData and restores authored defaults on an uncanceled native reset', async () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add({ value: 'ops@example.test', label: 'Operations' })).toBe(true)
			expect(fixture.control.options[1]?.defaultSelected).toBe(true)
			expect(new FormData(fixture.root).getAll('recipients')).toEqual([
				'desk@example.test',
				'ops@example.test',
			])
			tags.remove('desk@example.test')
			fixture.root.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			fixture.root.reset()
			await Promise.resolve()
			expect(tags.values.map(({ value }) => value)).toEqual(['ops@example.test'])
			fixture.root.reset()
			await waitForCondition(
				'authored tokens return',
				() => tags.values.length === 1 && tags.values[0]?.value === 'desk@example.test',
			)
			expect(new FormData(fixture.root).getAll('recipients')).toEqual(['desk@example.test'])
			expect(fixture.control.options).toHaveLength(1)
			tags.remove('desk@example.test')
			expect(fixture.control.validity.valueMissing).toBe(true)
			fixture.root.requestSubmit()
			expect(document.activeElement).toBe(fixture.input)
			expect(tags.add('crew@example.test')).toBe(true)
			expect(fixture.control.checkValidity()).toBe(true)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('draws the restored authored chip after the form reset button restores the option', async () => {
		const fixture = renderTagsFixture()
		const button = document.createElement('button')
		button.type = 'reset'
		button.textContent = 'Reset'
		fixture.root.append(button)
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{Backspace}')
			expect(tags.values).toHaveLength(0)
			expect(fixture.host.querySelector('.chip-remove')).toBeNull()
			await userEvent.click(button)
			await waitForCondition(
				'the authored chip is drawn again',
				() =>
					fixture.host.querySelector('.chip-remove')?.getAttribute('aria-label') ===
					'Remove Harbor desk',
			)
			expect(tags.values.map(({ value }) => value)).toEqual(['desk@example.test'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('splits paste and announces ordered additions, duplicate refusals, and maximum refusals', async () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host, { maximum: 3 })
		try {
			fixture.input.focus()
			const clipboard = new DataTransfer()
			clipboard.setData(
				'text/plain',
				'crew@example.test, desk@example.test; pilot@example.test\r\nextra@example.test',
			)
			fixture.input.dispatchEvent(
				new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }),
			)
			expect(tags.values.map(({ value }) => value)).toEqual([
				'desk@example.test',
				'crew@example.test',
				'pilot@example.test',
			])
			await waitForCondition(
				'batch status is announced',
				() =>
					fixture.root.querySelector('[data-vn-status]')?.textContent ===
					'Added crew@example.test. desk@example.test is already added. Added pilot@example.test. A maximum of 3 tags is allowed.',
			)
			expect(fixture.input.value).toBe('extra@example.test')
			await userEvent.keyboard('{Enter}')
			await waitForCondition(
				'a repeated refusal is announced',
				() =>
					fixture.root.querySelector('[data-vn-status]')?.textContent ===
					'A maximum of 3 tags is allowed.',
			)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('observes empty-input beforeinput and retains a keydown fallback without deleting twice', async () => {
		const fixture = renderTagsFixture()
		const readings: string[] = []
		fixture.input.addEventListener('beforeinput', (event) => readings.push(event.inputType))
		fixture.input.focus()
		await userEvent.keyboard('{Backspace}')
		console.info('Empty input beforeinput:', JSON.stringify(readings))
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			tags.add('crew@example.test')
			await userEvent.keyboard('{Backspace}')
			expect(tags.values.map(({ value }) => value)).toEqual(['desk@example.test'])
			fixture.input.dispatchEvent(
				new InputEvent('beforeinput', {
					inputType: 'deleteContentBackward',
					bubbles: true,
					cancelable: true,
				}),
			)
			expect(tags.values).toHaveLength(0)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('refuses disabled, readonly, composing, and reentrant changes and restores borrowed anatomy on destruction', async () => {
		const fixture = renderTagsFixture()
		const original = fixture.control.outerHTML
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.control.disabled = true
			tags.refresh()
			expect(tags.add('crew@example.test')).toBe(false)
			expect(fixture.input.disabled).toBe(true)
			fixture.control.disabled = false
			tags.refresh()
			fixture.input.readOnly = true
			expect(tags.remove('desk@example.test')).toBe(false)
			fixture.input.readOnly = false
			fixture.input.value = 'draft'
			fixture.input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
			)
			expect(tags.values).toHaveLength(1)
			fixture.control.addEventListener('input', () => expect(tags.add('reentrant')).toBe(false))
			expect(tags.add('crew@example.test')).toBe(true)
			tags.remove('crew@example.test')
			tags.destroy()
			expect(fixture.control.outerHTML).toBe(original)
			expect(fixture.root.querySelectorAll('[data-vn-tokens] > *, output')).toHaveLength(0)
			expect(fixture.input.hasAttribute('role')).toBe(false)
			expect(tags.add('late')).toBe(false)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('boots through the shared registry and rejects malformed anatomy and limits without partial ownership', () => {
		const fixture = renderTagsFixture()
		try {
			for (const maximum of [-1, NaN, Infinity, 1.5])
				expect(() => entry.createVeneerTagger(fixture.host, { maximum })).toThrow(
					expect.objectContaining({ code: 'TAGGER_LIMIT' }),
				)
			fixture.control.multiple = false
			expect(() => entry.createVeneerTagger(fixture.host)).toThrow(
				expect.objectContaining({ code: 'TAGGER_CONTROL' }),
			)
			fixture.control.multiple = true
			const scope = entry.createVeneer(fixture.root, {
				plugins: [entry.createVeneerTaggerPlugin()],
			})
			const first = entry.createVeneerTagger(fixture.host)
			expect(first).toBeInstanceOf(entry.VeneerTagger)
			expect(entry.createVeneerTagger(fixture.host)).toBe(first)
			scope.destroy()
			expect(first.destroyed).toBe(true)
			const second = entry.createVeneerTagger(fixture.host)
			expect(second).not.toBe(first)
			second.destroy()
		} finally {
			fixture.root.remove()
		}
	})
})
it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
	'rolls back tagger hook getters and preserves the original error: cleanup=%s',
	(throwing) => {
		const fixture = lifecycle.renderTagsFixture()
		const host = fixture.host
		try {
			const result = lifecycle.exerciseConstructionRollback(
				host,
				engines.createVeneerTaggerPlugin(),
				(context, failure) =>
					new engines.VeneerTagger(host, context, {
						on: {
							get change() {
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

it('keeps its validated maximum after the caller changes the options object', () => {
	const fixture = renderTagsFixture()
	const options = { maximum: 2 }
	const tags = entry.createVeneerTagger(fixture.host, options)
	try {
		Object.assign(options, { maximum: NaN })
		expect(tags.add('crew@example.test')).toBe(true)
		expect(tags.add('pilot@example.test')).toBe(false)
		expect(tags.values.map(({ value }) => value)).toEqual([
			'desk@example.test',
			'crew@example.test',
		])
	} finally {
		tags.destroy()
		fixture.root.remove()
	}
})
