import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import * as entry from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { userEvent, page } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readListboxOptions, renderStatusFixture, renderTagsFixture } from '../../setupBrowser.js'
import {
	adoptSheet,
	createKeyboardEvent,
	readAccessibilityNode,
	sendProtocol,
} from '@orkestrel/test/browser'

const sheets: Array<{ release(): void }> = []

describe('Tagger', () => {
	beforeAll(() => sheets.push(adoptSheet(bootstrap), adoptSheet(styles)))
	afterAll(() => {
		for (const sheet of sheets.splice(0)) sheet.release()
	})

	it.each(['anatomy', 'parent', 'presentation'] as const)(
		'validates %s before reading options or checking the maximum',
		(fault) => {
			const fixture = renderTagsFixture()
			const reads = createRecorder<readonly []>()
			const failure = new Error('Options must follow anatomy')
			const doomed =
				fault === 'anatomy' ? fixture.input : fault === 'parent' ? fixture.host : undefined
			doomed?.remove()
			fixture.root.classList.add(...(fault === 'presentation' ? ['input-group'] : []))
			const code =
				fault === 'anatomy'
					? 'LISTBOX_ANATOMY'
					: fault === 'parent'
						? 'TAGGER_PARENT'
						: 'TAGGER_PRESENTATION'
			try {
				expect(() => entry.createVeneerTagger(fixture.host, { limit: -1 })).toThrow(
					expect.objectContaining({ code }),
				)
				expect(() =>
					entry.createVeneerTagger(fixture.host, {
						get on(): never {
							reads.handler()
							throw failure
						},
						get limit(): never {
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
	it.each(['input', 'change'])('draws the tokens a native %s listener refreshes', (name) => {
		const fixture = lifecycle.renderStatusFixture({ held: ['booked'] })
		const tagger = entry.createVeneerTagger(fixture.host)
		try {
			fixture.control.addEventListener(
				name,
				() => {
					requireValue(fixture.control.options[0]).selected = false
					tagger.refresh()
				},
				{ once: true },
			)
			expect(tagger.add('transit')).toBe(true)
			expect(tagger.tokens.map(({ value }) => value)).toStrictEqual(['transit'])
			expect(fixture.host.querySelectorAll('li').length).toBe(1)
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('accepts a call made from the change event that ends a commit', () => {
		const fixture = lifecycle.renderStatusFixture()
		const tagger = entry.createVeneerTagger(fixture.host)
		const answers = createRecorder<readonly [boolean]>()
		try {
			fixture.host.addEventListener(
				engines.VENEER_TAGGER_EVENTS.change,
				() => answers.handler(tagger.add('docked')),
				{ once: true },
			)
			expect(tagger.add('transit')).toBe(true)
			fixture.host.addEventListener(
				engines.VENEER_TAGGER_EVENTS.change,
				() => answers.handler(tagger.show()),
				{ once: true },
			)
			expect(tagger.remove('docked')).toBe(true)
			expect(answers.calls).toStrictEqual([[true], [true]])
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('carries the committed tokens as a record in each change event', () => {
		const fixture = renderTagsFixture()
		const changes = createRecorder<readonly [entry.VeneerTaggerEventMap['change']]>()
		const tagger = entry.createVeneerTagger(fixture.host, { on: { change: changes.handler } })
		try {
			tagger.add('crew@example.test')
			expect(changes.calls[0]?.[0].detail).toStrictEqual({ tokens: tagger.tokens })
			expect(Object.isFrozen(changes.calls[0]?.[0].detail.tokens)).toBe(true)
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('reads its limit from the host, lets an option win, and refuses a malformed number', () => {
		const fixture = renderTagsFixture()
		fixture.host.setAttribute('data-vn-limit', '1')
		try {
			const bounded = entry.createVeneerTagger(fixture.host)
			bounded.add('one@example.test')
			expect([bounded.add('two@example.test'), bounded.tokens.length]).toStrictEqual([false, 1])
			const wider = entry.createVeneerTagger(fixture.host, { limit: 2 })
			expect([wider.add('two@example.test'), wider.tokens.length]).toStrictEqual([true, 2])
			wider.destroy()
			for (const malformed of ['', 'two', '-1', '1.5']) {
				fixture.host.setAttribute('data-vn-limit', malformed)
				expect(() => entry.createVeneerTagger(fixture.host)).toThrow(
					expect.objectContaining({ code: 'TAGGER_OPTIONS' }),
				)
			}
		} finally {
			fixture.root.remove()
		}
	})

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
			expect(choices.shown).toBe(true)
			expect(choices.filter('Operations')).toBe(1)
			const option = requireValue(
				fixture.frame.querySelector<HTMLElement>('[role="option"]:not([hidden])'),
			)
			choices.activate(option)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
			choices.hide()
			expect(tagger.shown).toBe(false)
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
			expect(tags.tokens).toHaveLength(1)
			fixture.input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
			)
			await waitForCondition(
				'the fallback removes without beforeinput',
				() => tags.tokens.length === 0,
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
			expect(tags.tokens.map(({ value }) => value)).toEqual(['desk@example.test'])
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
			expect(tags.tokens.map(({ value }) => value)).toEqual(['earlier'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('adds an earlier authored option in a browser that has no moveBefore method', () => {
		const fixture = renderTagsFixture()
		fixture.control.prepend(new Option('Earlier recipient', 'earlier'))
		Object.defineProperty(requireValue(fixture.host.querySelector('ul')), 'moveBefore', {
			value: undefined,
		})
		const tags = entry.createVeneerTagger(fixture.host)
		const changes = createRecorder<readonly [Event]>()
		fixture.control.addEventListener('change', changes.handler)
		try {
			expect(tags.add('earlier')).toBe(true)
			expect(Array.from(fixture.host.querySelectorAll('li'), (chip) => chip.textContent)).toEqual([
				'Earlier recipient',
				'Harbor desk',
			])
			expect(changes.count).toBe(1)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('commits nothing on a composition key that names its key and reports no composition', () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.value = 'crew'
			const composed = createKeyboardEvent('keydown', { key: 'Enter', keyCode: 229 })
			expect([composed.isComposing, composed.keyCode]).toEqual([false, 229])
			fixture.input.dispatchEvent(composed)
			expect([composed.defaultPrevented, tags.tokens.length, fixture.input.value]).toEqual([
				false,
				1,
				'crew',
			])
			fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter', keyCode: 13 }))
			expect(tags.tokens).toHaveLength(2)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('removes a chip from its button after the fieldset that disabled the field at the start is enabled', async () => {
		const fixture = renderTagsFixture()
		const fieldset = document.createElement('fieldset')
		fieldset.disabled = true
		fixture.host.before(fieldset)
		fieldset.append(fixture.host)
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			const button = requireValue(fixture.host.querySelector('li button'))
			expect(button.matches(':disabled')).toBe(true)
			fieldset.disabled = false
			await userEvent.click(button, { timeout: 1000 })
			expect(tags.tokens).toEqual([])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
	it('keeps the button of a chip that is drawn during a composition enabled', () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			const button = requireValue(fixture.host.querySelector('li button'))
			fixture.input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
			tags.refresh()
			expect(tags.remove('desk@example.test')).toBe(false)
			fixture.input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }))
			expect(button.matches(':disabled')).toBe(false)
			fixture.control.disabled = true
			tags.refresh()
			expect(button.matches(':disabled')).toBe(true)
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
			expect(tags.tokens).toEqual([{ value: 'desk@example.test', label: 'Harbor desk' }])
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
			expect(tags.tokens.map(({ value }) => value)).toEqual([
				'desk@example.test',
				'pilot@example.test',
			])
			expect(submits.count).toBe(0)
			await userEvent.keyboard('Oper{ArrowDown}{Enter}')
			expect(tags.tokens.at(-1)).toEqual({ value: 'ops@example.test', label: 'Operations' })
			expect(tags.shown).toBe(true)
			expect(fixture.input.value).toBe('')
			await userEvent.keyboard('{Escape}{ArrowLeft}')
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove Operations')
			await userEvent.keyboard('{ArrowLeft}{ArrowRight}{Delete}')
			expect(tags.tokens).toHaveLength(2)
			expect(document.activeElement).toBe(fixture.input)
			await userEvent.keyboard('{Backspace}')
			expect(tags.tokens.map(({ value }) => value)).toEqual(['desk@example.test'])
			await userEvent.keyboard('x{Backspace}')
			expect(tags.tokens).toHaveLength(1)
			// Delete on a chip that has a later chip hands focus to that chip's Remove button.
			await userEvent.keyboard('pilot@example.test{Enter}{Escape}{ArrowLeft}{ArrowLeft}{Delete}')
			expect(tags.tokens.map(({ value }) => value)).toEqual(['pilot@example.test'])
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
			expect(fixture.control.options[1]?.defaultSelected).toBe(false)
			expect(new FormData(fixture.root).getAll('recipients')).toEqual([
				'desk@example.test',
				'ops@example.test',
			])
			tags.remove('desk@example.test')
			fixture.root.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			fixture.root.reset()
			await Promise.resolve()
			expect(tags.tokens.map(({ value }) => value)).toEqual(['ops@example.test'])
			fixture.root.reset()
			await waitForCondition(
				'authored tokens return',
				() => tags.tokens.length === 1 && tags.tokens[0]?.value === 'desk@example.test',
			)
			expect(new FormData(fixture.root).getAll('recipients')).toEqual(['desk@example.test'])
			await waitForCondition(
				'the reset task removes the created option',
				() => fixture.control.options.length === 1,
			)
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
			expect(tags.tokens).toHaveLength(0)
			expect(fixture.host.querySelector('.chip-remove')).toBeNull()
			await userEvent.click(button)
			await waitForCondition(
				'the authored chip is drawn again',
				() =>
					fixture.host.querySelector('.chip-remove')?.getAttribute('aria-label') ===
					'Remove Harbor desk',
			)
			expect(tags.tokens.map(({ value }) => value)).toEqual(['desk@example.test'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('splits paste and announces ordered additions, duplicate refusals, and maximum refusals', async () => {
		const fixture = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host, { limit: 3 })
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
			expect(tags.tokens.map(({ value }) => value)).toEqual([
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
			expect(tags.tokens.map(({ value }) => value)).toEqual(['desk@example.test'])
			fixture.input.dispatchEvent(
				new InputEvent('beforeinput', {
					inputType: 'deleteContentBackward',
					bubbles: true,
					cancelable: true,
				}),
			)
			expect(tags.tokens).toHaveLength(0)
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
			expect(tags.tokens).toHaveLength(1)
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
			for (const maximum of [-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1])
				expect(() => entry.createVeneerTagger(fixture.host, { limit: maximum })).toThrow(
					expect.objectContaining({ code: 'TAGGER_OPTIONS' }),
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
})

describe('Tagger listed values and chosen options', () => {
	beforeAll(() => sheets.push(adoptSheet(bootstrap), adoptSheet(styles)))
	afterAll(() => {
		for (const sheet of sheets.splice(0)) sheet.release()
	})

	it.each(lifecycle.TAGGER_REFUSAL_ORDER)(
		'refuses $token with its first failing rule, keeps the sentence clear of the popup, and reopens on the next input',
		async ({ token, sentence }) => {
			const fixture = lifecycle.renderStatusFixture({ strict: true, held: ['desk'] })
			const tags = entry.createVeneerTagger(fixture.host, { limit: 1 })
			const status = requireValue(fixture.root.querySelector<HTMLOutputElement>('[data-vn-status]'))
			try {
				fixture.input.focus()
				await userEvent.keyboard(token)
				expect(tags.shown).toBe(true)
				await userEvent.keyboard('{Enter}')
				expect(tags.shown).toBe(false)
				expect(fixture.frame.matches(':popover-open')).toBe(false)
				await waitForCondition('the refusal is announced', () => status.textContent === sentence)
				expect(status.checkVisibility()).toBe(true)
				expect(fixture.input.value).toBe(token)
				expect(tags.tokens.map(({ value }) => value)).toEqual(['desk'])
				await userEvent.keyboard('s')
				expect(tags.shown).toBe(true)
				expect(fixture.frame.matches(':popover-open')).toBe(true)
			} finally {
				tags.destroy()
				fixture.root.remove()
			}
		},
	)

	it.each(lifecycle.TAGGER_STRICT_SOURCES)(
		'resolves strict from $name',
		({ plugin: options, markup, factory, bare, strict }) => {
			const fixture = lifecycle.renderStatusFixture({ strict: markup })
			const plugin = entry.createVeneerTaggerPlugin(options ?? {})
			const booted =
				options === undefined ? undefined : entry.createVeneer(fixture.root, { plugins: [plugin] })
			const tags = bare
				? entry.createVeneerTagger(fixture.host)
				: factory === undefined
					? requireValue(new entry.VeneerRegistry(document).component(plugin, fixture.host))
					: entry.createVeneerTagger(fixture.host, factory)
			try {
				expect(tags.add('docked')).toBe(!strict)
				expect(tags.add('In transit')).toBe(true)
			} finally {
				tags.destroy()
				booted?.destroy()
				fixture.root.remove()
			}
		},
	)

	it('admits listed labels, typed listed values, and listed objects under strict and refuses unlisted, author-hidden, and disabled tokens', async () => {
		const fixture = lifecycle.renderStatusFixture({ strict: true })
		const tags = entry.createVeneerTagger(fixture.host)
		const status = requireValue(fixture.root.querySelector<HTMLOutputElement>('[data-vn-status]'))
		try {
			// Strict only refuses: a typed listed value commits with the typed text as its label.
			expect(tags.add('transit')).toBe(true)
			expect(tags.add(' CUSTOMS ')).toBe(true)
			expect(tags.add({ value: 'booked', label: 'Booked today' })).toBe(true)
			expect(tags.tokens).toEqual([
				{ value: 'transit', label: 'transit' },
				{ value: 'customs', label: 'Customs' },
				{ value: 'booked', label: 'Booked today' },
			])
			await waitForDelay(600)
			for (const token of [
				'docked',
				{ value: 'docked', label: 'Docked' },
				'Delivered',
				{ value: 'delivered', label: 'Delivered' },
				'Held',
				{ value: 'held', label: 'Held' },
			])
				expect(tags.add(token)).toBe(false)
			await waitForCondition(
				'each refusal is announced in order',
				() =>
					status.textContent ===
					'docked is not in the list. Docked is not in the list. Delivered is not in the list. Held is not in the list.',
			)
			// A held label is a duplicate, and an option the query hides stays listed.
			expect(tags.add('in  TRANSIT')).toBe(false)
			await waitForCondition(
				'the held label reads as a duplicate',
				() => status.textContent === 'In transit is already added.',
			)
			fixture.input.focus()
			await userEvent.keyboard('zzz')
			expect(fixture.option('delayed').hidden).toBe(true)
			expect(tags.add('Delayed')).toBe(true)
			expect(tags.tokens.map(({ value }) => value)).toEqual([
				'transit',
				'customs',
				'booked',
				'delayed',
			])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('commits a typed label as its option without strict and keeps unlisted, author-hidden, and ambiguous text as typed', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const twin = document.createElement('div')
		twin.setAttribute('role', 'option')
		twin.className = 'dropdown-item'
		twin.dataset.vnValue = 'customs-hold'
		twin.textContent = 'Customs'
		fixture.listbox.append(twin)
		const recipients = renderTagsFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		const contacts = entry.createVeneerTagger(recipients.host)
		try {
			expect(tags.add('booked')).toBe(true)
			expect(tags.add('Delivered')).toBe(true)
			expect(tags.add('Customs')).toBe(true)
			expect(tags.add('Docked')).toBe(true)
			expect(tags.tokens).toEqual([
				{ value: 'booked', label: 'Booked' },
				{ value: 'Delivered', label: 'Delivered' },
				{ value: 'Customs', label: 'Customs' },
				{ value: 'Docked', label: 'Docked' },
			])
			recipients.input.focus()
			await userEvent.keyboard('operations{Enter}')
			expect(contacts.tokens.at(-1)).toEqual({ value: 'ops@example.test', label: 'Operations' })
			expect(new FormData(recipients.root).getAll('recipients')).toEqual([
				'desk@example.test',
				'ops@example.test',
			])
		} finally {
			tags.destroy()
			contacts.destroy()
			fixture.root.remove()
			recipients.root.remove()
		}
	})

	it('drops a pasted label of a held option from the leftover text and keeps an unlisted token editable', () => {
		const fixture = lifecycle.renderStatusFixture({ strict: true })
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add('Booked')).toBe(true)
			fixture.input.focus()
			const clipboard = new DataTransfer()
			clipboard.setData('text/plain', 'BOOKED; In transit, docked')
			fixture.input.dispatchEvent(
				new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: clipboard }),
			)
			expect(tags.tokens.map(({ value }) => value)).toEqual(['booked', 'transit'])
			expect(fixture.input.value).toBe('docked')
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('hides a chosen status from the suggestions, skips it with the arrows, and returns it in authored order on removal', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(tags.tokens.map(({ value }) => value)).toEqual(['booked'])
			expect(tags.shown).toBe(true)
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([
				'In transit',
				'Customs',
				'Delayed',
				'Held',
			])
			expect(tags.choices?.count).toBe(3)
			expect(tags.choices?.activate(fixture.option('booked'))).toBe(false)
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}')
			expect(tags.choices?.current).toBe(fixture.option('transit'))
			await userEvent.keyboard('{Escape}{ArrowLeft}{Delete}{ArrowDown}')
			expect(tags.tokens).toEqual([])
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([
				'Booked',
				'In transit',
				'Customs',
				'Delayed',
				'Held',
			])
			expect(tags.choices?.count).toBe(4)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('returns a removed status under the open query only where the query matches it', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add('Booked')).toBe(true)
			fixture.input.focus()
			await userEvent.keyboard('de')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual(['Delayed'])
			expect(tags.remove('booked')).toBe(true)
			expect(tags.shown).toBe(true)
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual(['Delayed'])
			expect(tags.choices?.count).toBe(1)
			await userEvent.fill(fixture.input, 'oo')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual(['Booked'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('keeps an author-hidden status and group hidden through choose, remove, and destroy, and returns its own on destroy', async () => {
		const fixture = lifecycle.renderStatusFixture({ group: true })
		const tags = entry.createVeneerTagger(fixture.host)
		const closed = requireValue(fixture.listbox.querySelector<HTMLElement>('[role="group"]'))
		try {
			expect(tags.add({ value: 'delivered', label: 'Delivered' })).toBe(true)
			expect(tags.add({ value: 'cancelled', label: 'Cancelled' })).toBe(true)
			expect(tags.add('Booked')).toBe(true)
			expect([fixture.option('delivered').hidden, closed.hidden]).toEqual([true, true])
			expect(fixture.option('cancelled').hasAttribute('hidden')).toBe(false)
			fixture.input.focus()
			await userEvent.keyboard('deliv')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([])
			await userEvent.fill(fixture.input, 'canc')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([])
			tags.remove('delivered')
			tags.remove('cancelled')
			await userEvent.fill(fixture.input, '')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([
				'In transit',
				'Customs',
				'Delayed',
				'Held',
			])
			expect(tags.add({ value: 'delivered', label: 'Delivered' })).toBe(true)
			tags.destroy()
			expect(fixture.option('delivered').getAttribute('hidden')).toBe('')
			expect(closed.getAttribute('hidden')).toBe('')
			for (const value of ['booked', 'transit', 'customs', 'delayed', 'held', 'cancelled'])
				expect(fixture.option(value).hasAttribute('hidden')).toBe(false)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('hides a status chosen outside the field while a stale query hides it and keeps it out of the next open and query', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		const status = requireValue(fixture.root.querySelector<HTMLOutputElement>('[data-vn-status]'))
		try {
			fixture.input.focus()
			await userEvent.keyboard('zzz{Escape}')
			expect(fixture.option('booked').hidden).toBe(true)
			fixture.control.append(new Option('Booked', 'booked', true, true))
			await waitForCondition('the outside choice draws a chip', () =>
				Boolean(fixture.host.querySelector('.chip-remove')),
			)
			// The reset writes the empty text with no input event, so the listbox keeps the stale query's states.
			fixture.root.reset()
			await waitForCondition('the reset task clears the text', () => fixture.input.value === '')
			await userEvent.keyboard('{ArrowDown}')
			expect(tags.choices?.current).toBe(fixture.option('transit'))
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([
				'In transit',
				'Customs',
				'Delayed',
				'Held',
			])
			expect(tags.choices?.count).toBe(3)
			await userEvent.keyboard('{Escape}')
			// One replacing input event, so no blank query runs between the old text and the new one.
			fixture.input.value = 'zzz'
			fixture.input.select()
			await userEvent.keyboard('e')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual(['Delayed', 'Held'])
			expect(tags.choices?.count).toBe(1)
			await waitForCondition('the count is announced', () => status.textContent === '1 result')
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the active option through a refresh under a query, rewriting no hidden state while it owns every held option', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		const watch = new MutationObserver(() => undefined)
		try {
			expect(tags.add('Booked')).toBe(true)
			fixture.input.focus()
			await userEvent.keyboard('e{ArrowDown}')
			expect(tags.choices?.current).toBe(fixture.option('delayed'))
			watch.observe(fixture.listbox, {
				attributes: true,
				attributeFilter: ['hidden'],
				subtree: true,
			})
			// Every held option is the engine's own, so the refresh exposes nothing.
			tags.refresh()
			expect(watch.takeRecords()).toHaveLength(0)
			expect(tags.choices?.current).toBe(fixture.option('delayed'))
			// An author-hidden held value makes the refresh expose; the active option survives it.
			expect(tags.add({ value: 'delivered', label: 'Delivered' })).toBe(true)
			await userEvent.keyboard('e{ArrowDown}')
			const active = requireValue(tags.choices?.current)
			const descendant = fixture.input.getAttribute('aria-activedescendant')
			expect(active).toBe(fixture.option('delayed'))
			tags.refresh()
			expect(tags.choices?.current).toBe(active)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(descendant)
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual(['Delayed', 'Held'])
			expect(fixture.option('delivered').getAttribute('hidden')).toBe('')
		} finally {
			watch.disconnect()
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('runs no exposure pass on a hidden record, so a query draws no blank filter while an author-hidden value is held', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		const writes: MutationRecord[] = []
		const watch = new MutationObserver((records) => writes.push(...records))
		try {
			expect(tags.add({ value: 'delivered', label: 'Delivered' })).toBe(true)
			expect(tags.add('Booked')).toBe(true)
			await waitForDelay(50)
			watch.observe(fixture.listbox, {
				attributes: true,
				attributeFilter: ['hidden'],
				subtree: true,
			})
			// The closed list filters, so only the query's own writes may follow, and the engine's
			// observer reads them before the delay ends.
			expect(tags.choices?.filter('e')).toBe(1)
			await waitForDelay(50)
			expect([...writes, ...watch.takeRecords()].map(({ target }) => target)).toStrictEqual([
				fixture.option('transit'),
				fixture.option('customs'),
			])
			expect(fixture.option('transit').hidden).toBe(true)
		} finally {
			watch.disconnect()
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('returns held statuses to the suggestions in authored order after a form reset clears their chips', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add('Customs')).toBe(true)
			expect(tags.add('Booked')).toBe(true)
			expect(fixture.option('customs').hidden).toBe(true)
			fixture.input.focus()
			fixture.root.reset()
			await waitForCondition('the reset clears the chips', () => tags.tokens.length === 0)
			expect(fixture.host.querySelector('.chip-remove')).toBeNull()
			await userEvent.keyboard('{ArrowDown}')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([
				'Booked',
				'In transit',
				'Customs',
				'Delayed',
				'Held',
			])
			expect(tags.choices?.count).toBe(4)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('hands a chosen status to an author who hides it, so its removal keeps it hidden', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add('Customs')).toBe(true)
			fixture.option('customs').hidden = true
			await waitForDelay()
			expect(tags.remove('customs')).toBe(true)
			expect(fixture.option('customs').getAttribute('hidden')).toBe('')
			tags.destroy()
			expect(fixture.option('customs').getAttribute('hidden')).toBe('')
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('hides a chosen status again after an author reveals it', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add('Delayed')).toBe(true)
			fixture.option('delayed').removeAttribute('hidden')
			await waitForCondition('the chosen status is hidden again', () =>
				fixture.option('delayed').hasAttribute('hidden'),
			)
			expect(tags.remove('delayed')).toBe(true)
			expect(fixture.option('delayed').hasAttribute('hidden')).toBe(false)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('hides a rebuilt copy of a chosen status', async () => {
		const fixture = lifecycle.renderStatusFixture()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			expect(tags.add('Booked')).toBe(true)
			// Let the commit's own control records settle, so only the child change reaches the copy.
			await waitForDelay(50)
			const copy = document.createElement('div')
			copy.setAttribute('role', 'option')
			copy.className = 'dropdown-item'
			copy.dataset.vnValue = 'booked'
			copy.textContent = 'Booked'
			fixture.option('booked').replaceWith(copy)
			await waitForCondition('the rebuilt copy is hidden', () => copy.hasAttribute('hidden'))
			tags.destroy()
			expect(copy.hasAttribute('hidden')).toBe(false)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('closes the suggestions when a pick leaves no candidate and shows the empty row on an explicit open', async () => {
		const fixture = lifecycle.renderStatusFixture()
		// A painted disabled option would keep the empty row out of view.
		fixture.option('held').remove()
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}{Enter}{ArrowDown}{Enter}{ArrowDown}{Enter}')
			// Control: a pick that leaves a candidate keeps the suggestions open.
			expect(tags.shown).toBe(true)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(tags.tokens.map(({ value }) => value)).toEqual([
				'booked',
				'transit',
				'customs',
				'delayed',
			])
			expect(tags.shown).toBe(false)
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			await userEvent.keyboard('{ArrowDown}')
			expect(tags.shown).toBe(true)
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toEqual([])
			expect(fixture.empty.checkVisibility()).toBe(true)
			expect(fixture.empty.textContent).toBe('No matching statuses left')
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('dispatches the listbox state on its host as state.vn.tagger and through the state hook', async () => {
		const fixture = renderStatusFixture({ held: ['booked'] })
		const hooks = createRecorder<readonly [entry.VeneerTaggerEventMap['state']]>()
		const events = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('state.vn.tagger', events.handler)
		const tags = entry.createVeneerTagger(fixture.host, { on: { state: hooks.handler } })
		try {
			// Absence window: a report waits one task, and this covers several.
			await waitForDelay(30)
			expect(hooks.count).toBe(0)
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			await waitForCondition('the opened state reports', () => hooks.count === 1)
			const event = requireValue(hooks.calls[0]?.[0])
			expect(event.detail).toEqual({
				shown: true,
				current: fixture.option('transit'),
				count: 3,
			})
			expect([event.target, event.bubbles, event.cancelable]).toEqual([fixture.host, true, false])
			expect(events.calls[0]?.[0]).toBe(event)
			tags.hide()
			tags.destroy()
			await waitForDelay(30)
			expect(hooks.count).toBe(1)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('adds a suggestion picked while its text still composes and announces composed text one time', async () => {
		const fixture = renderStatusFixture()
		const notices = createRecorder<readonly [string, string, number]>()
		const tags = entry.createVeneerTagger(fixture.host, {
			describe: (notice) => {
				const { reason, count } = notice
				notices.handler(reason, 'query' in notice ? notice.query : 'none', count)
				return reason
			},
		})
		try {
			fixture.input.focus()
			for (const text of ['de', 'del'])
				await sendProtocol('Input.imeSetComposition', {
					text,
					selectionStart: text.length,
					selectionEnd: text.length,
				})
			expect(readListboxOptions(fixture.listbox)).toEqual(['Delayed'])
			await waitForCondition('the composed count is announced', () => notices.count === 1)
			expect(notices.calls).toEqual([['suggestions', 'del', 1]])
			await sendProtocol('Input.insertText', { text: 'del' })
			// Absence window: the status sentence settles after 500 ms.
			await waitForDelay(entry.VENEER_LISTBOX_STATUS_DELAY + 100)
			expect(notices.count).toBe(1)
			await sendProtocol('Input.imeSetComposition', {
				text: 'a',
				selectionStart: 1,
				selectionEnd: 1,
			})
			expect(readListboxOptions(fixture.listbox)).toEqual(['Delayed'])
			await userEvent.click(fixture.option('delayed'))
			expect(tags.tokens.map(({ value }) => value)).toEqual(['delayed'])
			expect(fixture.input.value).toBe('')
			expect(tags.add('customs')).toBe(true)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the popup open for a pinned suggestion that a call or a pick leaves alone', async () => {
		const fixture = renderStatusFixture({ held: ['transit', 'customs', 'delayed'] })
		const pinned = document.createElement('div')
		pinned.setAttribute('role', 'option')
		pinned.setAttribute('data-vn-pinned', '')
		pinned.textContent = 'Any status'
		fixture.listbox.append(pinned)
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			expect(tags.show()).toBe(true)
			expect(tags.add('booked')).toBe(true)
			expect(tags.shown).toBe(true)
			expect(readListboxOptions(fixture.listbox)).toEqual(['Held', 'Any status'])
			expect(tags.remove('booked')).toBe(true)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(tags.tokens.map(({ value }) => value)).toContain('booked')
			expect(tags.shown).toBe(true)
			// The control: a commit that leaves no candidate closes the popup.
			await userEvent.keyboard('{ArrowDown}{Enter}')
			expect(tags.tokens.map(({ value }) => value)).toContain('Any status')
			expect(tags.shown).toBe(false)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('keeps its validated maximum after the caller changes the options object', () => {
		const fixture = renderTagsFixture()
		const options = { limit: 2 }
		const tags = entry.createVeneerTagger(fixture.host, options)
		try {
			Object.assign(options, { limit: NaN })
			expect(tags.add('crew@example.test')).toBe(true)
			expect(tags.add('pilot@example.test')).toBe(false)
			expect(tags.tokens.map(({ value }) => value)).toEqual([
				'desk@example.test',
				'crew@example.test',
			])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('renders each chip once before its removal button and replaces content only when a reread finds another label', async () => {
		const fixture = renderStatusFixture({ held: ['booked', 'transit'] })
		const rendered = createRecorder<readonly [string, string, boolean]>()
		const tags = entry.createVeneerTagger(fixture.host, {
			render: (token) => {
				rendered.handler(token.value, token.label, Object.isFrozen(token))
				const fragment = document.createDocumentFragment()
				const label = document.createElement('span')
				label.textContent = token.label
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = 'Edit'
				button.setAttribute('aria-label', `Edit ${token.label}`)
				fragment.append(label, button)
				return fragment
			},
		})
		try {
			expect(rendered.calls).toStrictEqual([
				['booked', 'booked', true],
				['transit', 'transit', true],
			])
			const [firstChip, secondChip] = Array.from(
				fixture.host.querySelectorAll<HTMLLIElement>('[data-vn-tokens] > li'),
			)
			const [firstPage, firstRemove] = Array.from(
				requireValue(firstChip).querySelectorAll<HTMLButtonElement>('button'),
			)
			expect(requireValue(firstChip).firstElementChild?.textContent).toBe('booked')
			expect(requireValue(firstChip).lastElementChild).toBe(firstRemove)
			expect(requireValue(firstPage).getAttribute('aria-label')).toBe('Edit booked')
			expect(requireValue(firstRemove).getAttribute('aria-label')).toBe('Remove booked')
			tags.refresh()
			expect(tags.add('Customs')).toBe(true)
			expect(tags.remove('transit')).toBe(true)
			expect(rendered.calls).toStrictEqual([
				['booked', 'booked', true],
				['transit', 'transit', true],
				['customs', 'Customs', true],
			])
			expect(secondChip?.isConnected).toBe(false)
			requireValue(firstPage).focus()
			expect(document.activeElement).toBe(firstPage)
			const bookedOption = requireValue(fixture.control.selectedOptions[0])
			bookedOption.textContent = 'Booked urgent'
			await waitForCondition(
				'the reread replaces the renamed chip content',
				() => requireValue(firstChip).firstElementChild?.textContent === 'Booked urgent',
			)
			expect(rendered.calls).toStrictEqual([
				['booked', 'booked', true],
				['transit', 'transit', true],
				['customs', 'Customs', true],
				['booked', 'Booked urgent', true],
			])
			expect(requireValue(firstChip).lastElementChild).toBe(firstRemove)
			expect(requireValue(firstRemove).getAttribute('aria-label')).toBe('Remove Booked urgent')
			expect(document.activeElement).toBe(firstRemove)
			bookedOption.textContent = 'Booked final'
			tags.refresh()
			expect(requireValue(firstChip).firstElementChild?.textContent).toBe('Booked final')
			expect(requireValue(firstChip).lastElementChild).toBe(firstRemove)
			expect(document.activeElement).toBe(firstRemove)
			expect(requireValue(firstRemove).getAttribute('aria-label')).toBe('Remove Booked final')
			expect(rendered.calls).toHaveLength(5)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('passes render and describe through the plugin and markup boot', () => {
		const fixture = renderStatusFixture()
		fixture.host.setAttribute('data-vn-limit', '2')
		fixture.host.setAttribute('data-vn-strict', '')
		const root = document.createElement('div')
		root.append(fixture.root)
		document.body.append(root)
		const opened = createRecorder<readonly [string]>()
		const scope = entry.createVeneer(root, {
			plugins: [
				entry.createVeneerTaggerPlugin({
					limit: 4,
					describe: (notice) =>
						notice.reason === 'label'
							? `Clear ${notice.label}`
							: entry.describeTaggerNotice(notice),
					render: (token) => {
						const button = document.createElement('button')
						button.type = 'button'
						button.textContent = `Inspect ${token.label}`
						button.addEventListener('click', () => opened.handler(token.value))
						return button
					},
				}),
			],
		})
		const registry = new entry.VeneerRegistry(document)
		try {
			const tags = requireValue(registry.component(entry.createVeneerTaggerPlugin(), fixture.host))
			expect(tags.add('unlisted-value')).toBe(false)
			expect(tags.add('booked')).toBe(true)
			expect(tags.add('transit')).toBe(true)
			expect(tags.add('customs')).toBe(false)
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['booked', 'transit'])
			const chip = requireValue(fixture.host.querySelector<HTMLLIElement>('[data-vn-tokens] > li'))
			const [pageButton, removeButton] = Array.from(
				chip.querySelectorAll<HTMLButtonElement>('button'),
			)
			expect(requireValue(pageButton).textContent).toBe('Inspect Booked')
			expect(requireValue(removeButton).getAttribute('aria-label')).toBe('Clear Booked')
			requireValue(pageButton).click()
			expect(opened.calls).toStrictEqual([['booked']])
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['booked', 'transit'])
			requireValue(removeButton).click()
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['transit'])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('leaves the token in place and keeps arrow focus when a person operates a button the page rendered in a chip', async () => {
		const fixture = renderStatusFixture({ held: ['booked', 'transit', 'customs'] })
		const opened = createRecorder<readonly [string]>()
		const tags = entry.createVeneerTagger(fixture.host, {
			render: (token) => {
				const fragment = document.createDocumentFragment()
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = token.label
				button.addEventListener('click', () => opened.handler(token.value))
				const note = document.createElement('span')
				note.textContent = 'Note'
				fragment.append(button, note)
				return fragment
			},
		})
		try {
			const chips = Array.from(
				fixture.host.querySelectorAll<HTMLLIElement>('[data-vn-tokens] > li'),
			)
			const removes = chips.map((chip) =>
				requireValue(chip.querySelector<HTMLButtonElement>('button.chip-remove')),
			)
			const transitPage = requireValue(
				requireValue(chips[1]).querySelector<HTMLButtonElement>('button:not(.chip-remove)'),
			)
			await userEvent.click(transitPage)
			expect(opened.calls).toStrictEqual([['transit']])
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['booked', 'transit', 'customs'])
			transitPage.focus()
			await userEvent.keyboard('{Enter}')
			await userEvent.keyboard(' ')
			expect(opened.calls).toStrictEqual([['transit'], ['transit'], ['transit']])
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['booked', 'transit', 'customs'])
			expect(document.activeElement).toBe(transitPage)
			for (const sequence of [
				'{Backspace}',
				'{Delete}',
				'{ArrowLeft}',
				'{ArrowRight}',
				'{Escape}',
			]) {
				await userEvent.keyboard(sequence)
				expect(tags.tokens.map(({ value }) => value)).toStrictEqual([
					'booked',
					'transit',
					'customs',
				])
				expect(document.activeElement).toBe(transitPage)
			}
			for (const key of ['ArrowLeft', 'ArrowRight', 'Backspace', 'Delete', 'Escape']) {
				const event = createKeyboardEvent('keydown', { key })
				transitPage.dispatchEvent(event)
				expect(event.defaultPrevented).toBe(false)
			}
			fixture.input.focus()
			await userEvent.keyboard('{ArrowLeft}')
			expect(document.activeElement).toBe(removes[2])
			await userEvent.keyboard('{ArrowLeft}')
			expect(document.activeElement).toBe(removes[1])
			await userEvent.keyboard('{ArrowLeft}')
			expect(document.activeElement).toBe(removes[0])
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(removes[1])
			await userEvent.keyboard('{Backspace}')
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['booked', 'customs'])
			expect(document.activeElement).toBe(removes[2])
			await userEvent.keyboard('{Delete}')
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['booked'])
			expect(document.activeElement).toBe(fixture.input)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('leaves focus where the page puts it when a token is removed inside its own rendered button', async () => {
		const fixture = renderStatusFixture({ held: ['booked', 'transit'] })
		const target = document.createElement('button')
		target.type = 'button'
		target.textContent = 'Target'
		fixture.root.append(target)
		const actions = new Map<string, (token: entry.VeneerListboxOption) => void>([
			[
				'booked',
				(token) => {
					tags.remove(token.value)
					tags.input.value = token.label
					tags.input.focus()
				},
			],
			[
				'transit',
				(token) => {
					target.focus()
					tags.remove(token.value)
				},
			],
		])
		const tags = entry.createVeneerTagger(fixture.host, {
			render: (token) => {
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = token.label
				button.addEventListener('click', () => actions.get(token.value)?.(token))
				return button
			},
		})
		try {
			const [bookedChip, transitChip] = Array.from(
				fixture.host.querySelectorAll<HTMLLIElement>('[data-vn-tokens] > li'),
			)
			const bookedButton = requireValue(
				requireValue(bookedChip).querySelector<HTMLButtonElement>('button:not(.chip-remove)'),
			)
			const transitButton = requireValue(
				requireValue(transitChip).querySelector<HTMLButtonElement>('button:not(.chip-remove)'),
			)
			await userEvent.click(bookedButton)
			expect(tags.tokens.map(({ value }) => value)).toStrictEqual(['transit'])
			expect(fixture.input.value).toBe('booked')
			expect(document.activeElement).toBe(fixture.input)
			await waitForDelay(20)
			expect(document.activeElement).toBe(fixture.input)
			await userEvent.click(transitButton)
			expect(tags.tokens).toStrictEqual([])
			expect(document.activeElement).toBe(target)
			await waitForDelay(20)
			expect(document.activeElement).toBe(target)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('disables the removal button alone when the field is disabled or read-only and leaves a page button untouched', async () => {
		const fixture = renderStatusFixture({ held: ['booked', 'transit'] })
		const tags = entry.createVeneerTagger(fixture.host, {
			render: (token) => {
				const button = document.createElement('button')
				button.type = 'button'
				button.textContent = token.label
				button.disabled = token.value === 'transit'
				return button
			},
		})
		try {
			const [firstChip, secondChip] = Array.from(
				fixture.host.querySelectorAll<HTMLLIElement>('[data-vn-tokens] > li'),
			)
			const [firstPage, firstRemove] = Array.from(
				requireValue(firstChip).querySelectorAll<HTMLButtonElement>('button'),
			)
			const [secondPage, secondRemove] = Array.from(
				requireValue(secondChip).querySelectorAll<HTMLButtonElement>('button'),
			)
			expect([
				requireValue(firstPage).disabled,
				requireValue(firstRemove).disabled,
				requireValue(secondPage).disabled,
				requireValue(secondRemove).disabled,
			]).toStrictEqual([false, false, true, false])
			fixture.control.disabled = true
			await waitForCondition(
				'the disabled select disables only the removal buttons',
				() => requireValue(firstRemove).disabled && requireValue(secondRemove).disabled,
			)
			expect([requireValue(firstPage).disabled, requireValue(secondPage).disabled]).toStrictEqual([
				false,
				true,
			])
			fixture.control.disabled = false
			await waitForCondition(
				'the re-enabled select enables only the removal buttons',
				() => !requireValue(firstRemove).disabled && !requireValue(secondRemove).disabled,
			)
			expect([requireValue(firstPage).disabled, requireValue(secondPage).disabled]).toStrictEqual([
				false,
				true,
			])
			fixture.input.readOnly = true
			tags.refresh()
			expect([
				requireValue(firstPage).disabled,
				requireValue(firstRemove).disabled,
				requireValue(secondPage).disabled,
				requireValue(secondRemove).disabled,
			]).toStrictEqual([false, true, true, true])
			requireValue(firstPage).focus()
			requireValue(fixture.control.selectedOptions[0]).textContent = 'Booked urgent'
			tags.refresh()
			expect(requireValue(firstPage).isConnected).toBe(false)
			expect(document.activeElement).toBe(fixture.input)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})
})
