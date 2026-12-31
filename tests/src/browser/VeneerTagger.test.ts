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

	it('carries the committed tokens as a record in each change event', async () => {
		const fixture = renderTagsFixture()
		const changes = createRecorder<readonly [entry.VeneerTaggerEventMap['change']]>()
		const tagger = entry.createVeneerTagger(fixture.host, { on: { change: changes.handler } })
		try {
			tagger.add('crew@example.test')
			expect(changes.calls[0]?.[0].detail).toStrictEqual({ tokens: tagger.tokens })
			expect(Object.isFrozen(changes.calls[0]?.[0].detail.tokens)).toBe(true)
			expect(tagger.remove('desk@example.test')).toBe(true)
			fixture.input.focus()
			await userEvent.keyboard('pilot@example.test{Enter}')
			await userEvent.keyboard('{Backspace}')
			expect(
				changes.calls.map(([{ detail }]) => detail.tokens.map(({ value }) => value)),
			).toStrictEqual([
				['desk@example.test', 'crew@example.test'],
				['crew@example.test'],
				['crew@example.test', 'pilot@example.test'],
				['crew@example.test'],
			])
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('calls each listener of on for its own event alone', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ debounce: 0 })
		const calls = createRecorder<readonly [string, string]>()
		const tagger = entry.createVeneerTagger(fixture.host, {
			on: {
				query: ({ type }) => calls.handler('query', type),
				change: ({ type }) => calls.handler('change', type),
				state: ({ type }) => calls.handler('state', type),
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('h')
			await waitForCondition('the text is asked', () =>
				calls.calls.some(([hook]) => hook === 'query'),
			)
			await waitForCondition('the state reports', () =>
				calls.calls.some(([hook]) => hook === 'state'),
			)
			expect(tagger.add('Harborline')).toBe(true)
			expect(
				[...new Set(calls.calls.map((call) => call.join(' ')))].toSorted((left, right) =>
					left.localeCompare(right, 'en'),
				),
			).toStrictEqual(['change change.vn.tagger', 'query query.vn.tagger', 'state state.vn.tagger'])
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('returns the authored values and text, closes the list, and fires no change after refresh() and a form reset', async () => {
		const fixture = renderStatusFixture({ held: ['booked'] })
		fixture.input.defaultValue = 'cust'
		const changes = createRecorder<readonly [Event]>()
		const tagger = entry.createVeneerTagger(fixture.host, { on: { change: changes.handler } })
		try {
			expect(tagger.add('transit')).toBe(true)
			expect(tagger.remove('booked')).toBe(true)
			expect(changes.count).toBe(2)
			fixture.input.focus()
			await userEvent.keyboard('del')
			expect(tagger.shown).toBe(true)
			fixture.root.reset()
			// The sentence follows the engine's own reset task, which the closed list can precede.
			await waitForCondition(
				'the reset is said',
				() => fixture.root.querySelector('[data-vn-status]')?.textContent === 'Tags reset.',
			)
			expect(tagger.shown).toBe(false)
			expect(tagger.tokens.map(({ value }) => value)).toStrictEqual(['booked'])
			expect(fixture.input.value).toBe('cust')
			requireValue(fixture.control.options[0]).selected = false
			tagger.refresh()
			expect(tagger.tokens).toStrictEqual([])
			expect(fixture.host.querySelectorAll('li')).toHaveLength(0)
			expect(changes.count).toBe(2)
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('words each sentence and remove label by describe, from the reason, the label or the query, the count, and the limit', async () => {
		const fixture = renderStatusFixture({ strict: true })
		const notices: entry.VeneerTaggerNotice[] = []
		const tagger = entry.createVeneerTagger(fixture.host, {
			limit: 2,
			describe: (notice) => {
				notices.push(notice)
				return `${notice.reason}.`
			},
		})
		const status = requireValue(fixture.root.querySelector('[data-vn-status]'))
		try {
			tagger.add('Booked')
			tagger.add('Booked')
			tagger.add('docked')
			tagger.add('Customs')
			tagger.add('Delayed')
			tagger.remove('customs')
			expect(fixture.host.querySelector('.chip-remove')?.getAttribute('aria-label')).toBe('label.')
			await waitForCondition(
				'the batch is said',
				() => status.textContent === 'duplicate. unlisted. add. limit. remove.',
			)
			fixture.input.focus()
			await userEvent.keyboard('del')
			await waitForCondition('the count is said', () => status.textContent === 'suggestions.')
			fixture.root.reset()
			await waitForCondition('the reset is said', () => status.textContent === 'reset.')
			expect(notices.filter(({ reason }) => reason !== 'label')).toStrictEqual([
				{ reason: 'add', label: 'Booked', count: 1, limit: 2 },
				{ reason: 'duplicate', label: 'Booked', count: 1, limit: 2 },
				{ reason: 'unlisted', label: 'docked', count: 1, limit: 2 },
				{ reason: 'add', label: 'Customs', count: 2, limit: 2 },
				{ reason: 'limit', label: 'Delayed', count: 2, limit: 2 },
				{ reason: 'remove', label: 'Customs', count: 1, limit: 2 },
				{ reason: 'suggestions', query: 'del', count: 1, limit: 2 },
				{ reason: 'reset', count: 0, limit: 2 },
			])
			expect(notices[0]).toStrictEqual({ reason: 'label', label: 'Booked', count: 1 })
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('says a change to a screen reader alone, and shows a refusal under the field until the next key or input', async () => {
		const fixture = renderStatusFixture()
		const tagger = entry.createVeneerTagger(fixture.host)
		const status = requireValue(fixture.root.querySelector<HTMLElement>('[data-vn-status]'))
		const hidden = 'visually-hidden'
		try {
			fixture.input.focus()
			tagger.add('Booked')
			await waitForCondition('the change is said', () => status.textContent === 'Added Booked.')
			expect([status.classList.contains(hidden), status.ariaLive]).toStrictEqual([true, 'polite'])
			tagger.remove('booked')
			await waitForCondition('the removal is said', () => status.textContent === 'Removed Booked.')
			expect([status.classList.contains(hidden), status.ariaLive]).toStrictEqual([true, 'polite'])
			tagger.add('Booked')
			await waitForCondition('the return is said', () => status.textContent === 'Added Booked.')
			for (const next of [
				createKeyboardEvent('keydown', { key: 'Shift' }),
				new InputEvent('input', { bubbles: true }),
			]) {
				tagger.add('Booked')
				await waitForCondition(
					'the refusal shows',
					() =>
						status.textContent === 'Booked is already added.' && !status.classList.contains(hidden),
				)
				expect(status.checkVisibility()).toBe(true)
				expect(status.getBoundingClientRect().top).toBeGreaterThanOrEqual(
					requireValue(fixture.host.querySelector('.tags')).getBoundingClientRect().bottom,
				)
				fixture.input.dispatchEvent(next)
				expect(status.classList.contains(hidden)).toBe(true)
			}
		} finally {
			tagger.destroy()
			fixture.root.remove()
		}
	})

	it('lists no option and asks nothing under the least characters', async () => {
		const local = renderStatusFixture()
		const remote = lifecycle.renderRemoteTaggerFixture({ debounce: 0 })
		const queries = createRecorder<readonly [string]>()
		const fields = [local, remote].map(({ host }) =>
			entry.createVeneerTagger(host, {
				min: 2,
				on: { query: ({ detail }) => queries.handler(detail.query) },
			}),
		)
		try {
			local.input.focus()
			await userEvent.keyboard('d')
			expect(readListboxOptions(local.listbox)).toStrictEqual([])
			await userEvent.keyboard('e')
			expect(readListboxOptions(local.listbox)).toStrictEqual(['Delayed'])
			remote.input.focus()
			await userEvent.keyboard('h')
			// Absence window: a query of no delay waits one task.
			await waitForDelay(30)
			expect(queries.count).toBe(0)
			await userEvent.keyboard('a')
			await waitForCondition('the least text is asked', () => queries.count === 1)
			expect(queries.calls).toStrictEqual([['ha']])
		} finally {
			for (const field of fields) field.destroy()
			local.root.remove()
			remote.root.remove()
		}
	})

	it.each<{
		readonly fault: string
		readonly write: (fixture: ReturnType<typeof renderTagsFixture>) => void
	}>([
		{ fault: 'no marker', write: ({ host }) => host.removeAttribute('data-vn-tagger') },
		{ fault: 'no select', write: ({ control }) => control.remove() },
		{ fault: 'two selects', write: ({ control }) => control.after(control.cloneNode(true)) },
		{ fault: 'a select of one value', write: ({ control }) => control.removeAttribute('multiple') },
		{ fault: 'no token list', write: ({ host }) => host.querySelector('ul')?.remove() },
		{
			fault: 'an unmarked token list',
			write: ({ host }) => host.querySelector('ul')?.removeAttribute('data-vn-tokens'),
		},
		{
			fault: 'a filled token list',
			write: ({ host }) => host.querySelector('ul')?.append(document.createElement('li')),
		},
		{
			fault: 'a token list of another element',
			write: ({ host }) => {
				const list = document.createElement('div')
				list.setAttribute('data-vn-tokens', '')
				host.querySelector('ul')?.replaceWith(list)
			},
		},
	])('reports TAGGER_CONTROL for a host with $fault', ({ write }) => {
		const fixture = renderTagsFixture()
		try {
			write(fixture)
			expect(() => entry.createVeneerTagger(fixture.host)).toThrow(
				expect.objectContaining({ code: 'TAGGER_CONTROL' }),
			)
		} finally {
			fixture.root.remove()
		}
	})

	it.each<{
		readonly fault: string
		readonly write: (fixture: ReturnType<typeof renderTagsFixture>) => void
	}>([
		{ fault: 'a frame in flow', write: ({ frame }) => frame.removeAttribute('popover') },
		{ fault: 'the select in its frame', write: ({ frame, control }) => frame.append(control) },
		{
			fault: 'the token list in its frame',
			write: ({ frame, host }) => frame.append(...host.querySelectorAll('ul')),
		},
		{ fault: 'an input group around it', write: ({ root }) => root.classList.add('input-group') },
	])('reports TAGGER_PRESENTATION for a host with $fault', ({ write }) => {
		const fixture = renderTagsFixture()
		try {
			write(fixture)
			expect(() => entry.createVeneerTagger(fixture.host)).toThrow(
				expect.objectContaining({ code: 'TAGGER_PRESENTATION' }),
			)
		} finally {
			fixture.root.remove()
		}
	})

	it('refuses a limit that is no whole number from 0, an option it does not take, and a value of another form with TAGGER_OPTIONS', () => {
		const fixture = renderTagsFixture()
		try {
			for (const text of [
				'{"limit":-1}',
				'{"limit":1.5}',
				'{"limit":"2"}',
				'{"delay":80}',
				'{"strict":"yes"}',
				'{"min":"two"}',
				'{"min":null}',
				'{"min":true}',
				'{"render":"span"}',
				'{"describe":"none"}',
				'{"on":true}',
			])
				expect(() => entry.createVeneerTagger(fixture.host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'TAGGER_OPTIONS' }),
				)
			for (const text of ['', 'two', '-1', '1.5']) {
				fixture.host.setAttribute('data-vn-limit', text)
				expect(() => entry.createVeneerTagger(fixture.host)).toThrow(
					expect.objectContaining({ code: 'TAGGER_OPTIONS' }),
				)
			}
			fixture.host.setAttribute('data-vn-limit', '0')
			const tagger = entry.createVeneerTagger(fixture.host, JSON.parse('{"strict":true,"min":2}'))
			expect(tagger.destroyed).toBe(false)
			tagger.destroy()
		} finally {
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
			for (const { value } of wider.tokens) wider.remove(value)
			wider.destroy()
			for (const [text, options] of [
				['0', {}],
				['5', { limit: 0 }],
			] as const) {
				fixture.host.setAttribute('data-vn-limit', text)
				const shut = entry.createVeneerTagger(fixture.host, options)
				expect([shut.add('one@example.test'), shut.tokens.length]).toStrictEqual([false, 0])
				shut.destroy()
			}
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
			expect(tagger.input).toBe(fixture.input)
			expect(tagger.control).toBe(fixture.control)
			expect(tagger.listbox).toBe(fixture.frame.querySelector('[role="listbox"]'))
			expect(tagger.shown).toBe(false)
			fixture.input.value = 'Operations'
			expect(tagger.show()).toBe(true)
			expect(choices.shown).toBe(true)
			expect(lifecycle.readPaintedOptions(tagger.listbox)).toStrictEqual(['Operations'])
			expect([tagger.shown, tagger.hide(), tagger.shown]).toStrictEqual([true, true, false])
			expect(fixture.frame.matches(':popover-open')).toBe(false)
			expect(tagger.show()).toBe(true)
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
			expect(output?.localName).toBe('output')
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
			expect(
				Array.from(
					fixture.host.querySelectorAll('[data-vn-tokens] > .chip'),
					(chip) => chip.querySelectorAll('.chip-remove').length,
				),
			).toEqual([1, 1])
			expect(tags.tokens.map(({ value }) => value)).toEqual(['earlier', 'desk@example.test'])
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
			expect(tags.add('crew@example.test')).toBe(true)
			tags.destroy()
			expect(fixture.root.querySelectorAll('[data-vn-tokens] > *, output')).toHaveLength(0)
			expect(Array.from(fixture.control.selectedOptions, ({ value }) => value)).toEqual([
				'desk@example.test',
				'crew@example.test',
			])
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

	it('leaves text that nobody entered out of the form after focus leaves, until add() takes it', async () => {
		const fixture = renderTagsFixture()
		fixture.input.name = 'draft'
		const tags = entry.createVeneerTagger(fixture.host)
		try {
			fixture.input.focus()
			await userEvent.keyboard('dock@example.test{Tab}')
			expect(document.activeElement).not.toBe(fixture.input)
			expect(fixture.input.value).toBe('dock@example.test')
			expect(Array.from(new FormData(fixture.root))).toEqual([['recipients', 'desk@example.test']])
			expect(tags.add(fixture.input.value)).toBe(true)
			expect(Array.from(new FormData(fixture.root))).toEqual([
				['recipients', 'desk@example.test'],
				['recipients', 'dock@example.test'],
			])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('draws a chip for each token that the browser restores as a person returns to the page', async () => {
		const engine = new URL('../../../src/browser/index.ts', import.meta.url).href
		const fixture = lifecycle.renderStatusFixture()
		fixture.root.remove()
		// A select with `autocomplete="off"` comes back with its defaults.
		fixture.control.removeAttribute('autocomplete')
		fixture.control.append(new Option('Booked', 'booked'), new Option('In transit', 'transit'))
		const [url, next] = [
			`<!doctype html>${fixture.root.outerHTML}<script type="module">
				import { createVeneerTagger } from '${engine}'
				createVeneerTagger(document.querySelector('[data-vn-tagger]'))
				addEventListener('pageshow', () => { document.body.dataset.shown = '' })
			</script>`,
			'<!doctype html><body data-shown="">',
		].map((markup) => URL.createObjectURL(new Blob([markup], { type: 'text/html' })))
		const frame = document.createElement('iframe')
		const readings: unknown[] = []
		try {
			frame.src = requireValue(url)
			document.body.append(frame)
			for (const keys of ['Booked{Enter}In transit{Enter}Rush{Enter}', '']) {
				await waitForCondition(
					'the page with the field shows',
					() => frame.contentDocument?.querySelectorAll('[data-shown] select').length === 1,
					{ budget: 30_000 },
				)
				const shown = requireValue(frame.contentDocument)
				requireValue(shown.querySelector('input')).focus()
				for (const run of keys === '' ? [] : [keys]) await userEvent.keyboard(run)
				readings.push([
					Array.from(shown.querySelectorAll('li'), (chip) => chip.textContent),
					new FormData(requireValue(shown.querySelector('form'))).getAll('status'),
				])
				// A script that reloads a page restores nothing, and a return to it does.
				shown.location.href = requireValue(next)
				await waitForCondition(
					'the next page shows',
					() => frame.contentDocument?.querySelectorAll('body[data-shown]:empty').length === 1,
				)
				frame.contentWindow?.history.back()
			}
			expect(readings).toStrictEqual([
				[
					['Booked', 'In transit', 'Rush'],
					['booked', 'transit', 'Rush'],
				],
				// The page that comes back holds no option for a token that a person created.
				[
					['Booked', 'In transit'],
					['booked', 'transit'],
				],
			])
		} finally {
			frame.remove()
			for (const address of [url, next]) URL.revokeObjectURL(requireValue(address))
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

	it.each([
		{
			order: 'form first',
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const adapter = entry.createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Add a recipient.' },
				})
				const tags = entry.createVeneerTagger(host)
				return { adapter, tags }
			},
		},
		{
			order: 'tagger first',
			build: (host: HTMLElement, form: HTMLFormElement) => {
				const tags = entry.createVeneerTagger(host)
				const adapter = entry.createVeneerForm(form, {
					guarded: false,
					messages: { required: 'Add a recipient.' },
				})
				return { adapter, tags }
			},
		},
	])(
		'keeps the form required message on the select and leaves the text input unconstrained when built $order',
		({ build }) => {
			const fixture = renderTagsFixture()
			for (const option of fixture.control.options) option.selected = false
			const { adapter, tags } = build(fixture.host, fixture.root)
			try {
				expect([
					fixture.control.validationMessage,
					fixture.input.validationMessage,
					fixture.input.validity.valid,
					fixture.input.getAttribute('aria-required'),
				]).toStrictEqual(['Add a recipient.', '', true, 'true'])
			} finally {
				tags.destroy()
				adapter.destroy()
				fixture.root.remove()
			}
		},
	)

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
			await userEvent.keyboard('{ArrowDown}')
			await waitForCondition(
				'the active option reports',
				() => hooks.calls.at(-1)?.[0].detail.current === fixture.option('customs'),
			)
			await userEvent.keyboard('del')
			await waitForCondition('the count reports', () => hooks.calls.at(-1)?.[0].detail.count === 1)
			// Absence window: the last report of the typed text settles.
			await waitForDelay(30)
			const reported = hooks.count
			tags.hide()
			tags.destroy()
			await waitForDelay(30)
			expect(hooks.count).toBe(reported)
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

describe('Tagger sources', () => {
	beforeAll(() => sheets.push(adoptSheet(bootstrap), adoptSheet(styles)))
	afterAll(() => {
		for (const sheet of sheets.splice(0)) sheet.release()
	})

	it('sends debounced query events on a remote host, aborts prior work on new text, and sends none on a local host (tagger-40, tagger-41, tagger-42, tagger-53)', async () => {
		const local = lifecycle.renderRemoteTaggerFixture({ filter: false, debounce: 20 })
		const localQueries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const localTags = entry.createVeneerTagger(local.host, { on: { query: localQueries.handler } })
		const remote = lifecycle.renderRemoteTaggerFixture({ debounce: 40 })
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const domEvents = createRecorder<readonly [Event]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		remote.root.addEventListener(entry.VENEER_TAGGER_EVENTS.query, domEvents.handler)
		const tags = entry.createVeneerTagger(remote.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		try {
			await userEvent.click(local.input)
			expect(localTags.shown).toBe(true)
			await userEvent.keyboard('ha')
			await waitForDelay(60)
			expect(localQueries.count).toBe(0)

			remote.input.focus()
			await userEvent.keyboard('h')
			expect(remote.host.getAttribute('aria-busy')).toBe('true')
			expect(queries.count).toBe(0)
			await waitForCondition('the first debounced query leaves', () => queries.count === 1)
			const first = requireValue(queries.calls[0]?.[0])
			expect(first.detail.query).toBe('h')
			expect([first.bubbles, first.cancelable]).toStrictEqual([true, false])
			expect(domEvents.calls[0]?.[0]).toBe(first)
			await userEvent.keyboard('a')
			expect(first.detail.signal.aborted).toBe(true)
			await waitForCondition('the replacement query leaves', () => queries.count === 2)
			const second = requireValue(queries.calls[1]?.[0])
			expect([second.detail.query, second.detail.signal.aborted]).toStrictEqual(['ha', false])
			remote.listbox.replaceChildren(lifecycle.buildRemoteOption('HARB', 'Harborline'))
			remote.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds[1]).resolve()
			await waitForCondition('the remote answer paints', () =>
				lifecycle.readPaintedOptions(remote.listbox).includes('Harborline'),
			)
		} finally {
			localTags.destroy()
			local.root.remove()
			tags.destroy()
			remote.root.remove()
		}
	})

	it('conceals held rows on answer arrival before the popup paints, shows the empty row when all rows are held, and restores a row after removal (tagger-43)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({
			debounce: 0,
			held: [
				['HARB', 'Harborline'],
				['HANS', 'Hanseatic Cargo'],
			],
			rows: [],
		})
		const paintedAtOpen: Array<readonly string[]> = []
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		fixture.frame.addEventListener('beforetoggle', () => {
			paintedAtOpen.push(
				Array.from(fixture.listbox.querySelectorAll<HTMLElement>('[role="option"]'))
					.filter((option) => !option.hidden)
					.map((option) => option.textContent.trim()),
			)
		})
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('ha')
			await waitForCondition(
				'the query for all-held rows leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'ha',
			)
			expect(tags.shown).toBe(false)
			expect(tags.listbox).toBe(fixture.listbox)
			fixture.listbox.replaceChildren(
				lifecycle.buildRemoteOption('HARB', 'Harborline'),
				lifecycle.buildRemoteOption('HANS', 'Hanseatic Cargo'),
			)
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('the popup opens over the empty row', () => tags.shown)
			expect(paintedAtOpen).toStrictEqual([[]])
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toStrictEqual([])
			expect(fixture.empty.hidden).toBe(false)
			expect(fixture.empty.checkVisibility()).toBe(true)

			await userEvent.click(
				requireValue(
					fixture.host.querySelector<HTMLButtonElement>('[aria-label="Remove Harborline"]'),
				),
			)
			expect(tags.tokens).toStrictEqual([{ value: 'HANS', label: 'Hanseatic Cargo' }])
			fixture.input.focus()
			await userEvent.keyboard('{ArrowDown}')
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toStrictEqual(['Harborline'])
			expect(fixture.empty.hidden).toBe(true)

			const beforeReplace = queries.count
			await userEvent.keyboard('{Backspace}')
			await waitForCondition(
				'the replacement query leaves',
				() => queries.count === beforeReplace + 1 && queries.calls.at(-1)?.[0].detail.query === 'h',
			)
			fixture.listbox.replaceChildren(
				lifecycle.buildRemoteOption('HARB', 'Harborline'),
				lifecycle.buildRemoteOption('HANS', 'Hanseatic Cargo'),
			)
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition(
				'the removed carrier shows again on arrival while the held one stays concealed',
				() => lifecycle.readPaintedOptions(fixture.listbox).join() === 'Harborline',
			)
			expect(fixture.empty.hidden).toBe(true)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('aborts an active query on commit, sends no blank query, closes suggestions with focus kept, and asks again on text, press, or arrow (tagger-45, tagger-54)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ debounce: 0 })
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('ha')
			await waitForCondition(
				'the first query leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'ha',
			)
			const beforeFirstCommit = queries.count
			const harbor = lifecycle.buildRemoteOption('HARB', 'Harborline')
			const hanse = lifecycle.buildRemoteOption('HANS', 'Hanseatic Cargo')
			fixture.listbox.replaceChildren(harbor, hanse)
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('the suggestions open', () => tags.shown)

			await userEvent.click(harbor)
			await waitForDelay(40)
			// Unknown 1: filter('') sends no query for blank text over a commit.
			expect(queries.count).toBe(beforeFirstCommit)
			expect(tags.tokens).toStrictEqual([{ value: 'HARB', label: 'Harborline' }])
			expect([fixture.input.value, tags.shown, document.activeElement === fixture.input]).toEqual([
				'',
				false,
				true,
			])

			// A press on the focused field asks again instead of showing old rows for blank text.
			await userEvent.click(fixture.input)
			await waitForCondition('a press asks again', () => queries.count === beforeFirstCommit + 1)
			expect(queries.calls.at(-1)?.[0].detail.query).toBe('')
			fixture.listbox.replaceChildren(lifecycle.buildRemoteOption('NORT', 'Northline Freight'))
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('the press answer paints', () =>
				lifecycle.readPaintedOptions(fixture.listbox).includes('Northline Freight'),
			)

			// Typing new text asks again, and committing after that non-blank answer lets an arrow ask for blank text.
			await userEvent.keyboard('te')
			await waitForCondition(
				'typed query leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'te',
			)
			const beforeArrowCommit = queries.count
			fixture.listbox.replaceChildren(
				lifecycle.buildRemoteOption('TERN', 'Tern Haulage'),
				lifecycle.buildRemoteOption('SKAG', 'Skagen Cargo'),
			)
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('the typed answer paints', () =>
				lifecycle.readPaintedOptions(fixture.listbox).includes('Tern Haulage'),
			)
			await userEvent.keyboard('{ArrowDown}{Enter}')
			await waitForDelay(40)
			expect(queries.count).toBe(beforeArrowCommit)
			expect([tags.shown, fixture.input.value, document.activeElement === fixture.input]).toEqual([
				false,
				'',
				true,
			])

			// An arrow key asks again.
			await userEvent.keyboard('{ArrowDown}')
			await waitForCondition(
				'an arrow key asks again',
				() => queries.count === beforeArrowCommit + 1,
			)
			expect(queries.calls.at(-1)?.[0].detail.query).toBe('')
			const activeSignal = requireValue(queries.calls.at(-1)?.[0].detail.signal)
			// A commit while a query is active aborts that query and sends no blank query.
			expect(tags.add({ value: 'SKAG', label: 'Skagen Cargo' })).toBe(true)
			expect(activeSignal.aborted).toBe(true)
			await waitForDelay(40)
			expect([queries.count, tags.shown, fixture.input.value]).toStrictEqual([
				beforeArrowCommit + 1,
				false,
				'',
			])

			// Typing new text asks again.
			await userEvent.keyboard('no')
			await waitForCondition(
				'new typed text asks again',
				() => queries.calls.at(-1)?.[0].detail.query === 'no',
			)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('keeps held tokens, labels, and submitted form order across answers, empty answers, and failed queries (tagger-44)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({
			debounce: 0,
			held: [['HARB', 'Harborline']],
		})
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		const expectedTokens = [
			{ value: 'HARB', label: 'Harborline' },
			{ value: 'TERN', label: 'Tern Haulage' },
		]
		try {
			expect(tags.add({ value: 'TERN', label: 'Tern Haulage' })).toBe(true)
			fixture.input.focus()
			await userEvent.keyboard('sk')
			await waitForCondition(
				'matching query leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'sk',
			)
			fixture.listbox.replaceChildren(lifecycle.buildRemoteOption('SKAG', 'Skagen Cargo'))
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('matching answer paints', () =>
				lifecycle.readPaintedOptions(fixture.listbox).includes('Skagen Cargo'),
			)
			expect(tags.tokens).toStrictEqual(expectedTokens)
			expect(new FormData(fixture.root).getAll('carriers')).toStrictEqual(['HARB', 'TERN'])

			fixture.input.select()
			await userEvent.keyboard('zz')
			await waitForCondition(
				'empty query leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'zz',
			)
			fixture.listbox.replaceChildren()
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('empty answer shows empty row', () => !fixture.empty.hidden)
			expect(tags.tokens).toStrictEqual(expectedTokens)
			expect(new FormData(fixture.root).getAll('carriers')).toStrictEqual(['HARB', 'TERN'])

			fixture.input.select()
			await userEvent.keyboard('no')
			await waitForCondition(
				'failing query leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'no',
			)
			requireValue(deferreds.at(-1)).reject(new Error('Source offline'))
			await waitForCondition('failed row shows', () => !requireValue(fixture.failed).hidden)
			expect(tags.tokens).toStrictEqual(expectedTokens)
			expect(new FormData(fixture.root).getAll('carriers')).toStrictEqual(['HARB', 'TERN'])
			expect(
				Array.from(fixture.host.querySelectorAll('[data-vn-tokens] > li'), (chip) =>
					chip.textContent.trim(),
				),
			).toStrictEqual(['Harborline', 'Tern Haulage'])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('leaves text and open suggestions untouched on Enter while busy under strict, and applies tagger-4 after the answer (tagger-46, tagger-48)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ strict: true, debounce: 40 })
		const submits = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		const status = requireValue(fixture.root.querySelector<HTMLOutputElement>('[data-vn-status]'))
		try {
			fixture.input.focus()
			await userEvent.keyboard('Unknown')
			await waitForCondition(
				'strict query starts',
				() => queries.calls.at(-1)?.[0].detail.query === 'Unknown',
			)
			expect([tags.shown, fixture.host.getAttribute('aria-busy')]).toStrictEqual([true, 'true'])
			await userEvent.keyboard('{Enter}')
			expect([
				fixture.input.value,
				tags.shown,
				fixture.host.getAttribute('aria-busy'),
				tags.tokens.length,
				submits.count,
			]).toStrictEqual(['Unknown', true, 'true', 0, 0])
			await waitForDelay(entry.VENEER_LISTBOX_STATUS_DELAY + 80)
			expect(status.textContent).toBe('')

			fixture.listbox.replaceChildren(lifecycle.buildRemoteOption('HARB', 'Harborline'))
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('answer settles', () =>
				lifecycle.readPaintedOptions(fixture.listbox).includes('Harborline'),
			)
			await userEvent.keyboard('{Enter}')
			expect([fixture.input.value, tags.shown, tags.tokens.length]).toStrictEqual([
				'Unknown',
				false,
				0,
			])
			await waitForCondition(
				'tagger-4 unlisted refusal announces after answer',
				() => status.textContent === 'Unknown is not in the list.',
			)
			expect(status.checkVisibility()).toBe(true)
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('commits typed text on Enter while busy and after an answer without strict (tagger-47, tagger-49)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ strict: false, debounce: 40 })
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('Spot carrier')
			await waitForCondition(
				'busy query starts',
				() => queries.calls.at(-1)?.[0].detail.query === 'Spot carrier',
			)
			const busySignal = requireValue(queries.calls.at(-1)?.[0].detail.signal)
			// An option that carries the label takes no text before the answer.
			fixture.listbox.append(lifecycle.buildRemoteOption('SPOT', 'Spot carrier'))
			expect(fixture.host.getAttribute('aria-busy')).toBe('true')
			await userEvent.keyboard('{Enter}')
			expect(tags.tokens).toStrictEqual([{ value: 'Spot carrier', label: 'Spot carrier' }])
			expect(busySignal.aborted).toBe(true)
			expect([fixture.input.value, tags.shown]).toStrictEqual(['', false])

			await userEvent.keyboard('Direct line')
			await waitForCondition(
				'second query starts',
				() => queries.calls.at(-1)?.[0].detail.query === 'Direct line',
			)
			fixture.listbox.replaceChildren(lifecycle.buildRemoteOption('HARB', 'Harborline'))
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('second answer settles', () =>
				lifecycle.readPaintedOptions(fixture.listbox).includes('Harborline'),
			)
			await userEvent.keyboard('{Enter}')
			expect(tags.tokens).toStrictEqual([
				{ value: 'Spot carrier', label: 'Spot carrier' },
				{ value: 'Direct line', label: 'Direct line' },
			])
			expect([fixture.input.value, tags.shown]).toStrictEqual(['', false])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('shows the failed row and clears aria-busy when the query promise rejects, and asks again on retry (tagger-50, tagger-51)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ debounce: 40 })
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		const failed = requireValue(fixture.failed)
		const retry = requireValue(fixture.retry)
		retry.addEventListener('click', () => tags.choices?.retry())
		try {
			fixture.input.focus()
			await userEvent.keyboard('ha')
			await waitForCondition('first query leaves', () => queries.count === 1)
			requireValue(deferreds[0]).reject(new Error('Network down'))
			await waitForCondition('failed row shows after rejection', () => !failed.hidden)
			expect([
				fixture.host.getAttribute('aria-busy'),
				tags.shown,
				tags.choices?.failed,
				fixture.empty.hidden,
			]).toStrictEqual(['false', true, true, true])

			await userEvent.click(retry)
			expect(queries.count).toBe(2)
			expect(queries.calls[1]?.[0].detail.query).toBe('ha')
			expect([failed.hidden, document.activeElement === fixture.input]).toStrictEqual([true, true])
			fixture.listbox.replaceChildren(lifecycle.buildRemoteOption('HARB', 'Harborline'))
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds[1]).resolve()
			await waitForCondition('retried answer paints', () =>
				lifecycle.readPaintedOptions(fixture.listbox).includes('Harborline'),
			)
			expect([failed.hidden, tags.choices?.failed]).toStrictEqual([true, false])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it('speaks the suggestion count once on arrival, stays silent while unanswered, speaks a failure once, and keeps local status behavior (tagger-40, tagger-41, tagger-43, tagger-50)', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ debounce: 0 })
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		const listboxOutput = requireValue(fixture.host.querySelector<HTMLOutputElement>('output'))
		const taggerOutput = requireValue(
			fixture.root.querySelector<HTMLOutputElement>('[data-vn-status]'),
		)
		const spoken: Array<readonly [string, string]> = []
		const watch = new MutationObserver((records) => {
			for (const record of records) {
				const target = record.target
				const owner = target === listboxOutput ? 'listbox' : target === taggerOutput ? 'tagger' : ''
				const text = target.textContent?.trim() ?? ''
				const pair: ReadonlyArray<readonly [string, string]> = owner && text ? [[owner, text]] : []
				spoken.push(...pair)
			}
		})
		watch.observe(listboxOutput, { childList: true, characterData: true, subtree: true })
		watch.observe(taggerOutput, { childList: true, characterData: true, subtree: true })

		const local = renderStatusFixture()
		const localTags = entry.createVeneerTagger(local.host)
		const localStatus = requireValue(
			local.root.querySelector<HTMLOutputElement>('[data-vn-status]'),
		)
		try {
			fixture.input.focus()
			await userEvent.keyboard('ha')
			await waitForCondition('query leaves', () => queries.calls.at(-1)?.[0].detail.query === 'ha')
			await waitForDelay(entry.VENEER_LISTBOX_STATUS_DELAY + 100)
			expect(spoken).toStrictEqual([])

			fixture.listbox.replaceChildren(
				lifecycle.buildRemoteOption('HARB', 'Harborline'),
				lifecycle.buildRemoteOption('HANS', 'Hanseatic Cargo'),
			)
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForCondition('count speaks once', () => spoken.length === 1)
			await waitForDelay(entry.VENEER_LISTBOX_STATUS_DELAY + 100)
			expect(spoken).toStrictEqual([['tagger', '2 results']])
			expect([listboxOutput.textContent, taggerOutput.textContent]).toStrictEqual(['', '2 results'])

			spoken.length = 0
			fixture.input.select()
			await userEvent.keyboard('zz')
			await waitForCondition(
				'second query leaves',
				() => queries.calls.at(-1)?.[0].detail.query === 'zz',
			)
			requireValue(deferreds.at(-1)).reject(new Error('Offline'))
			await waitForCondition('failure speaks once', () => spoken.length === 1)
			await waitForDelay(entry.VENEER_LISTBOX_STATUS_DELAY + 100)
			expect(spoken).toStrictEqual([['listbox', 'The search failed.']])
			expect([listboxOutput.textContent, taggerOutput.textContent]).toStrictEqual([
				'The search failed.',
				'',
			])

			local.input.focus()
			await userEvent.keyboard('del')
			await waitForCondition(
				'local status speaks as before',
				() => localStatus.textContent === '1 result',
			)
		} finally {
			watch.disconnect()
			tags.destroy()
			fixture.root.remove()
			localTags.destroy()
			local.root.remove()
		}
	})

	it.each([
		{
			cause: 'reset',
			stop: (
				fixture: ReturnType<typeof lifecycle.renderRemoteTaggerFixture>,
				_tags: entry.VeneerTaggerInterface,
			) => fixture.root.reset(),
		},
		{
			cause: 'disable',
			stop: (
				fixture: ReturnType<typeof lifecycle.renderRemoteTaggerFixture>,
				_tags: entry.VeneerTaggerInterface,
			) => {
				fixture.control.disabled = true
			},
		},
		{
			cause: 'destroy',
			stop: (
				_fixture: ReturnType<typeof lifecycle.renderRemoteTaggerFixture>,
				tags: entry.VeneerTaggerInterface,
			) => tags.destroy(),
		},
	])('aborts an active query on $cause and ignores a late answer (tagger-52)', async ({ stop }) => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ debounce: 0 })
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const deferreds: Array<PromiseWithResolvers<void>> = []
		const tags = entry.createVeneerTagger(fixture.host, {
			on: {
				query: (event) => {
					queries.handler(event)
					const deferred = Promise.withResolvers<void>()
					deferreds.push(deferred)
					return deferred.promise
				},
			},
		})
		try {
			fixture.input.focus()
			await userEvent.keyboard('ha')
			await waitForCondition(
				'query leaves before stop',
				() => queries.calls.at(-1)?.[0].detail.query === 'ha',
			)
			const signal = requireValue(queries.calls.at(-1)?.[0].detail.signal)
			expect(signal.aborted).toBe(false)
			stop(fixture, tags)
			await waitForCondition('active query aborts', () => signal.aborted)
			expect(tags.shown).toBe(false)

			// Late answer arrives after reset, disable, or destroy.
			fixture.listbox.replaceChildren(lifecycle.buildRemoteOption('HARB', 'Harborline'))
			fixture.host.setAttribute('aria-busy', 'false')
			requireValue(deferreds.at(-1)).resolve()
			await waitForDelay(60)
			expect([
				tags.shown,
				fixture.frame.matches(':popover-open'),
				tags.tokens.length,
			]).toStrictEqual([false, false, 0])
		} finally {
			tags.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{ name: 'the default', plugin: undefined, markup: undefined, factory: undefined, min: 0 },
		{
			name: 'the plugin option',
			plugin: { min: 2 },
			markup: undefined,
			factory: undefined,
			min: 2,
		},
		{
			name: 'the markup over the plugin option',
			plugin: { min: 9 },
			markup: '2',
			factory: undefined,
			min: 2,
		},
		{
			name: 'the instance option over the markup',
			plugin: undefined,
			markup: '2',
			factory: { min: 0 },
			min: 0,
		},
	])('resolves min from $name', async ({ plugin: options, markup, factory, min }) => {
		const fixture = lifecycle.renderRemoteTaggerFixture({
			debounce: 0,
			rows: ['short', 'slow'],
		})
		fixture.host.setAttribute('data-vn-min', markup ?? 'two')
		const queries = createRecorder<readonly [entry.VeneerTaggerEventMap['query']]>()
		const plugin = entry.createVeneerTaggerPlugin({ ...options, on: { query: queries.handler } })
		const booted = entry.createVeneer(fixture.root, { plugins: [plugin] })
		const tags = factory
			? entry.createVeneerTagger(fixture.host, { ...factory, on: { query: queries.handler } })
			: requireValue(new entry.VeneerRegistry(document).component(plugin, fixture.host))
		try {
			fixture.input.focus()
			await userEvent.keyboard('h')
			await waitForDelay(30)
			expect(queries.count).toBe(min > 1 ? 0 : 1)
			expect(requireValue(fixture.short).hidden).toBe(min <= 1)
			await userEvent.keyboard('a')
			await waitForCondition('query leaves once length meets min', () => queries.count >= 1)
			expect(queries.calls.at(-1)?.[0].detail.query).toBe('ha')
		} finally {
			tags.destroy()
			booted.destroy()
			fixture.root.remove()
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back tagger query hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderRemoteTaggerFixture()
			try {
				const result = lifecycle.exerciseConstructionRollback(
					fixture.host,
					engines.createVeneerTaggerPlugin(),
					(context, failure) =>
						new engines.VeneerTagger(fixture.host, context, {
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

	it('refuses a min option that is not a nonnegative safe integer with TAGGER_OPTIONS', () => {
		const fixture = lifecycle.renderRemoteTaggerFixture()
		try {
			for (const min of [Number.NaN, -1, 1.5, Number.POSITIVE_INFINITY]) {
				expect(() => entry.createVeneerTagger(fixture.host, { min })).toThrow(
					expect.objectContaining({
						code: 'TAGGER_OPTIONS',
						message: expect.stringContaining('a nonnegative safe integer'),
					}),
				)
			}
		} finally {
			fixture.root.remove()
		}
	})

	it('clears aria-busy when a tagger query promise resolves, avoids a second clear, and ignores a late older promise', async () => {
		const fixture = lifecycle.renderRemoteTaggerFixture({ debounce: 0 })
		const steps = ['promise', 'void', 'early', 'first', 'second'].values()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const tags = entry.createVeneerTagger(fixture.host, {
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
									fixture.listbox.replaceChildren(
										lifecycle.buildRemoteOption(detail.query.toUpperCase(), `Port ${detail.query}`),
									)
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
			expect(lifecycle.readPaintedOptions(fixture.listbox)).toStrictEqual(['Port os'])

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
			tags.destroy()
			fixture.root.remove()
		}
	})
})
