import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { attempt } from '@orkestrel/contract'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import type {
	VeneerPaletteEventMap,
	VeneerPaletteInterface,
	VeneerRegistryInterface,
} from '@src/browser'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	adoptSheet,
	createKeyboardEvent,
	releaseTouch,
	render,
	sendProtocol,
	tapTouch,
	waitForFrame,
} from '@orkestrel/test/browser'
import {
	VENEER_CONFIRM_DEFAULTS,
	VENEER_COPIER_EVENTS,
	VENEER_PALETTE_EVENTS,
	VENEER_PALETTE_DEFAULTS,
	VeneerPalette,
	VeneerRegistry,
	createVeneerConfirmPlugin,
	createVeneerCopierPlugin,
	createBootstrapDropdown,
	createBootstrapDropdownPlugin,
	createBootstrapModal,
	createBootstrapModalPlugin,
	createBootstrapOffcanvas,
	createBootstrapPlugins,
	createVeneerPalette,
	createVeneerPalettePlugin,
	createVeneer,
	buildPlugin,
	describeListboxCount,
} from '@src/browser'
import { HIGHLIGHT_NAMES } from '@src/core'
import { page, userEvent } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
	COMPONENT_WAIT,
	readHighlightText,
	readListboxOptions,
	renderPaletteFixture,
	recordWindowErrors,
} from '../../setupBrowser.js'
import guide from '../../../guides/veneer.md?raw'

const sheets: Array<{ release(): void }> = []
// Two pages: three statuses, and a parcel whose one option repeats the typed text.
const PAGES =
	'<div role="group" aria-label="Choose a status" data-vn-page="status"><div role="option" class="dropdown-item">Booked</div><div role="option" class="dropdown-item">Loaded</div><div role="option" class="dropdown-item">Delivered</div></div><div data-vn-page="parcel"><div role="option" class="dropdown-item" data-vn-pinned>Find <span data-vn-query></span></div></div>'
// Matches an option that shows, by its own `hidden` state and its page's.
const SHOWN = ':not([hidden], [hidden] *)'

describe('Palette', () => {
	beforeAll(() => {
		sheets.push(adoptSheet(bootstrap), adoptSheet(styles))
	})
	afterAll(() => {
		for (const sheet of sheets) sheet.release()
	})

	it('dispatches the listbox state on its host as state.vn.palette and through the state hook', async () => {
		const fixture = renderPaletteFixture()
		const hooks = createRecorder<readonly [VeneerPaletteEventMap['state']]>()
		const events = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('state.vn.palette', events.handler)
		const palette = createVeneerPalette(fixture.host, { on: { state: hooks.handler } })
		try {
			// Absence window: a report waits one task, and this covers several.
			await waitForDelay(30)
			expect(hooks.count).toBe(0)
			palette.modal.show()
			await waitForCondition(
				'the opened state reports',
				() => hooks.calls.at(-1)?.[0].detail.shown === true,
			)
			const event = requireValue(hooks.calls.at(-1)?.[0])
			expect(event.detail).toEqual({
				shown: true,
				current: fixture.options[0],
				count: fixture.options.length - 1,
			})
			expect([event.target, event.bubbles, event.cancelable]).toEqual([fixture.host, true, false])
			expect(events.calls.at(-1)?.[0]).toBe(event)
			await userEvent.keyboard('{ArrowDown}')
			await waitForCondition(
				'the active option reports',
				() => hooks.calls.at(-1)?.[0].detail.current === fixture.options[1],
			)
			await userEvent.keyboard('files')
			await waitForCondition('the count reports', () => hooks.calls.at(-1)?.[0].detail.count === 1)
			const reported = hooks.count
			palette.modal.hide()
			palette.destroy()
			await waitForDelay(30)
			expect(hooks.count).toBe(reported)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('calls each listener of on for its own event alone', async () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		const calls = createRecorder<readonly [string, string]>()
		const palette = createVeneerPalette(fixture.host, {
			on: {
				query: ({ type }) => calls.handler('query', type),
				select: ({ type }) => calls.handler('select', type),
				state: ({ type }) => calls.handler('state', type),
			},
		})
		try {
			palette.modal.show()
			await userEvent.keyboard('n')
			await waitForCondition('the text is asked', () =>
				calls.calls.some(([hook]) => hook === 'query'),
			)
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition('the state reports', () =>
				calls.calls.some(([hook]) => hook === 'state'),
			)
			expect(palette.select(requireValue(fixture.options[4]))).toBe(true)
			expect(
				[...new Set(calls.calls.map((call) => call.join(' ')))].toSorted((left, right) =>
					left.localeCompare(right, 'en'),
				),
			).toEqual(['query query.vn.palette', 'select select.vn.palette', 'state state.vn.palette'])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('announces the sentence that describe returns from the count, the query, the disabled options, and the matches held back', async () => {
		const fixture = renderPaletteFixture()
		const notices = createRecorder<readonly [number, string, number, boolean]>()
		const palette = createVeneerPalette(fixture.host, {
			limit: 2,
			describe: (count, query, disabled, more) => {
				notices.handler(count, query, disabled, more)
				return `${count} open and ${disabled} closed for ${query}`
			},
		})
		try {
			palette.modal.show()
			const output = requireValue(fixture.host.querySelector('output'))
			await userEvent.keyboard('the')
			await waitForCondition(
				'the capped sentence is announced',
				() => output.textContent === '2 open and 0 closed for the',
			)
			expect(notices.calls.at(-1)).toEqual([2, 'the', 0, true])
			await userEvent.keyboard('{Escape}archive')
			await waitForCondition(
				'the sentence of the disabled option is announced',
				() => output.textContent === '0 open and 1 closed for archive',
			)
			expect(notices.calls.at(-1)).toEqual([0, 'archive', 1, false])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('refuses an option it does not take and a value of another form with PALETTE_OPTIONS', () => {
		const fixture = renderPaletteFixture()
		try {
			for (const text of [
				'{"min":2}',
				'{"shortcut":7}',
				'{"limit":"2"}',
				'{"delay":"80"}',
				'{"recent":["print"]}',
				'{"recent":{"size":5}}',
				'{"recent":{"limit":"5"}}',
				'{"recent":{"values":[5]}}',
				'{"describe":"none"}',
				'{"on":true}',
			])
				expect(() => createVeneerPalette(fixture.host, JSON.parse(text))).toThrow(
					expect.objectContaining({ code: 'PALETTE_OPTIONS' }),
				)
			const palette = createVeneerPalette(
				fixture.host,
				JSON.parse('{"shortcut":"k","limit":2,"delay":80,"recent":{"limit":5,"values":["print"]}}'),
			)
			expect(palette.destroyed).toBe(false)
			palette.destroy()
		} finally {
			fixture.root.remove()
		}
	})

	it('takes its Recent group and its pages from the listbox alone', () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		fixture.frame.insertAdjacentHTML(
			'afterbegin',
			'<div role="group" data-vn-recent></div><div data-vn-page="outside"><div role="option">Kiel</div></div>',
		)
		const groups = Array.from(fixture.frame.querySelectorAll('[data-vn-recent]'))
		const palette = createVeneerPalette(fixture.host, { recent: { values: ['print'] } })
		try {
			palette.modal.show()
			expect(groups.map((group) => group.querySelectorAll('[role="option"]').length)).toEqual([
				0, 1,
			])
			expect([palette.open({ page: 'outside' }), palette.open({ page: 'status' })]).toEqual([
				false,
				true,
			])
			palette.destroy()
			fixture.recent?.removeAttribute('role')
			const plain = createVeneerPalette(fixture.host, { recent: { values: ['print'] } })
			plain.modal.show()
			expect(fixture.recent?.querySelectorAll('[role="option"]')).toHaveLength(0)
			plain.destroy()
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('shows the spinner of its header in the place of the glyph after a query runs past the delay, until the answer', async () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.input.insertAdjacentHTML(
			'beforebegin',
			'<svg class="flex-shrink-0" width="1em" height="1.5em" aria-hidden="true"></svg><span class="spinner-border spinner-border-sm flex-shrink-0" aria-hidden="true"></span>',
		)
		const parts = Array.from(fixture.host.querySelectorAll('.modal-header > [aria-hidden]'))
		const queries = createRecorder<readonly [string]>()
		const palette = createVeneerPalette(fixture.host, {
			delay: 80,
			on: { query: ({ detail }) => queries.handler(detail.query) },
		})
		try {
			palette.modal.show()
			expect(parts.map((part) => part.checkVisibility())).toEqual([true, false])
			await userEvent.keyboard('n')
			await waitForCondition('the source is asked', () => queries.count === 1)
			expect(parts.map((part) => part.checkVisibility())).toEqual([true, false])
			await waitForCondition('the query is late', () => fixture.host.hasAttribute('data-vn-slow'))
			expect(parts.map((part) => part.checkVisibility())).toEqual([false, true])
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition(
				'the answer ends the wait',
				() => !fixture.host.hasAttribute('data-vn-slow'),
			)
			expect(parts.map((part) => part.checkVisibility())).toEqual([true, false])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it.each([false, true])(
		'holds no active option and reports no state after another listener prevents its show: fade=%s',
		async (fade) => {
			const fixture = renderPaletteFixture({ fade })
			const states = createRecorder<readonly [VeneerPaletteEventMap['state']]>()
			const palette = createVeneerPalette(fixture.host, { on: { state: states.handler } })
			const stop = new AbortController()
			try {
				palette.modal.show()
				await waitForCondition('the palette shows', () => palette.modal.phase === 'shown')
				// The narrowed list outlives the close, so an attempt that filters changes the count.
				await userEvent.keyboard('print')
				expect(palette.choices?.count).toBe(1)
				palette.modal.hide()
				await waitForCondition('the palette hides', () => palette.modal.phase === 'hidden')
				// Absence window: a report waits one task, and this covers several.
				await waitForDelay(30)
				states.clear()
				fixture.host.addEventListener('show.bs.modal', (event) => event.preventDefault(), {
					signal: stop.signal,
				})
				palette.modal.show()
				await waitForDelay(30)
				expect(palette.modal.phase).toBe('hidden')
				expect(states.calls.map(([event]) => event.detail.count)).toEqual([])
				expect(palette.current).toBeUndefined()
				stop.abort()
				palette.modal.show()
				await waitForCondition('the palette shows again', () => palette.modal.phase === 'shown')
				expect(palette.current).toBe(fixture.options[0])
				expect(fixture.input.value).toBe('')
			} finally {
				stop.abort()
				palette.destroy()
				fixture.root.remove()
			}
		},
	)

	it('hides the Recent group and filters while the query composes', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const print = requireValue(fixture.options[5])
		try {
			palette.modal.show()
			expect(palette.select(print)).toBe(true)
			palette.modal.show()
			expect(fixture.recent?.hidden).toBe(false)
			await sendProtocol('Input.imeSetComposition', {
				text: 'print',
				selectionStart: 5,
				selectionEnd: 5,
			})
			expect(fixture.recent?.hidden).toBe(true)
			expect(palette.choices?.count).toBe(1)
			expect(palette.current).toBe(print)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('moves the active option to a replaced action, whose recent copy leaves with the old one', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const print = requireValue(fixture.options[5])
		const recent = requireValue(fixture.recent)
		try {
			palette.modal.show()
			expect(palette.select(print)).toBe(true)
			palette.modal.show()
			expect(palette.choices?.activate(print)).toBe(true)
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(1)
			const late = print.cloneNode(true)
			print.replaceWith(late)
			await waitForCondition('the replacement is active', () => palette.current === late)
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(0)
			expect(recent.hidden).toBe(true)
			await userEvent.keyboard('{Enter}')
			expect(palette.modal.phase).toBe('hidden')
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('runs an option once when a script clicks it', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const clicks = createRecorder<readonly [Event]>()
		try {
			fixture.root.addEventListener('click', clicks.handler)
			palette.modal.show()
			requireValue(fixture.options[4]).click()
			expect(palette.modal.phase).toBe('hidden')
			expect(clicks.count).toBe(1)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('refuses a recent copy after the author disables its option', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const option = requireValue(fixture.options[4])
		try {
			palette.modal.show()
			expect(palette.select(option)).toBe(true)
			palette.modal.show()
			const copy = requireValue(fixture.recent?.querySelector<HTMLElement>('[role="option"]'))
			option.setAttribute('aria-disabled', 'true')
			expect(palette.select(copy)).toBe(false)
			expect(palette.modal.phase).toBe('shown')
			palette.modal.hide()
			palette.modal.show()
			expect(copy.getAttribute('aria-disabled')).toBe('true')
			palette.modal.hide()
			option.removeAttribute('aria-disabled')
			palette.modal.show()
			expect(copy.hasAttribute('aria-disabled')).toBe(false)
			expect(palette.select(copy)).toBe(true)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('draws a recent copy disabled while its author disables the source of a shown palette', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const option = requireValue(fixture.options[4])
		try {
			palette.modal.show()
			expect(palette.select(option)).toBe(true)
			palette.modal.show()
			const recent = requireValue(fixture.recent)
			const copy = requireValue(recent.querySelector<HTMLElement>('[role="option"]'))
			expect(palette.current).toBe(copy)
			option.setAttribute('aria-disabled', 'true')
			await waitForCondition(
				'the copy reads disabled',
				() => copy.getAttribute('aria-disabled') === 'true',
			)
			expect([copy.hidden, recent.hidden]).toEqual([false, false])
			await waitForCondition('the disabled copy stops being active', () => palette.current !== copy)
			option.removeAttribute('aria-disabled')
			await waitForCondition('the copy reads enabled', () => !copy.hasAttribute('aria-disabled'))
			expect(palette.select(copy)).toBe(true)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it.each(['option', 'group'])(
		'hides a recent copy with its source when the author hides the %s, and returns it with the source',
		async (level) => {
			const fixture = renderPaletteFixture()
			const palette = createVeneerPalette(fixture.host)
			const [first, second] = [requireValue(fixture.options[0]), requireValue(fixture.options[4])]
			const concealed = level === 'group' ? requireValue(second.parentElement) : second
			try {
				palette.modal.show()
				palette.select(first)
				palette.modal.show()
				palette.select(second)
				palette.modal.show()
				const recent = requireValue(fixture.recent)
				const [copy, other] = Array.from(recent.querySelectorAll<HTMLElement>('[role="option"]'))
				expect([copy?.hidden, other?.hidden]).toEqual([false, false])
				concealed.setAttribute('hidden', '')
				await waitForCondition('the copy hides', () => copy?.hidden === true)
				expect([other?.hidden, recent.hidden]).toEqual([false, false])
				expect(palette.current).not.toBe(copy)
				palette.modal.hide()
				palette.modal.show()
				expect([copy?.hidden, other?.hidden]).toEqual([true, false])
				expect(palette.current).toBe(other)
				await userEvent.keyboard('board')
				await userEvent.clear(fixture.input)
				expect([copy?.hidden, other?.hidden]).toEqual([true, false])
				first.setAttribute('hidden', '')
				await waitForCondition('the emptied group hides', () => recent.hidden === true)
				first.removeAttribute('hidden')
				concealed.removeAttribute('hidden')
				await waitForCondition(
					'the copies return',
					() => !recent.hidden && other?.hidden === false && copy?.hidden === false,
				)
				expect(palette.select(requireValue(copy))).toBe(true)
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		},
	)

	it('stops a press on an option while the modal opens or hides', async () => {
		const fixture = renderPaletteFixture({ fade: true })
		const palette = createVeneerPalette(fixture.host)
		const option = requireValue(fixture.options[4])
		const clicks = createRecorder<readonly [Event]>()
		try {
			fixture.root.addEventListener('click', clicks.handler)
			palette.modal.show()
			expect(palette.modal.phase).toBe('showing')
			option.click()
			await waitForCondition('the palette shows', () => palette.modal.phase === 'shown')
			palette.modal.hide()
			expect(palette.modal.phase).toBe('hiding')
			option.click()
			await waitForCondition('the palette hides', () => palette.modal.phase === 'hidden')
			expect(clicks.count).toBe(0)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('keeps a shown palette on the shortcut while another dialog is open', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const dialog = lifecycle.buildModal({ id: 'dispatch-dialog' }).element
		document.body.append(dialog)
		const other = createBootstrapModal(dialog)
		try {
			palette.modal.show()
			other.show()
			const event = createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })
			document.body.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
			expect(palette.modal.phase).toBe('shown')
		} finally {
			other.dispose()
			dialog.remove()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('releases palette ownership after its owned modal release throws', () => {
		const fixture = renderPaletteFixture()
		const registry = new VeneerRegistry(document)
		const context = registry.context(createVeneerPalettePlugin())
		const modals = registry.context(createBootstrapModalPlugin())
		const releases = createRecorder<readonly [string]>()
		const failure = new Error('Owned modal release failed')
		const palette = new VeneerPalette(
			fixture.host,
			{
				...context,
				release: (component) => {
					releases.handler('palette')
					context.release(component)
				},
			},
			{
				...modals,
				release: (component) => {
					releases.handler('modal')
					modals.release(component)
					throw failure
				},
			},
			registry.context(createBootstrapDropdownPlugin()),
			{ shortcut: 'k' },
		)
		const choices = requireValue(palette.choices)
		try {
			expect(() => palette.destroy()).toThrow(failure)
			expect(choices.destroyed).toBe(true)
			expect(palette.choices).toBeUndefined()
			expect(palette.modal.isDisposed()).toBe(true)
			expect(releases.calls).toEqual([['modal'], ['palette']])
			const fresh = createVeneerPalette(fixture.host, { shortcut: 'k' })
			expect(fresh.destroyed).toBe(false)
			fresh.destroy()
		} finally {
			attempt(() => palette.destroy())
			fixture.root.remove()
		}
	})

	it('survives its owner destroying the borrowed modal without claiming the shortcut or writing to the dead modal', () => {
		const fixture = renderPaletteFixture()
		const modal = createBootstrapModal(fixture.host)
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(mutations.handler)
		try {
			expect(palette.modal).toBe(modal)
			modal.dispose()
			observer.observe(fixture.host, { attributes: true })
			const shortcut = createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })
			fixture.opener.dispatchEvent(shortcut)
			expect.soft(shortcut.defaultPrevented).toBe(false)
			expect(palette.destroyed).toBe(false)
			expect(palette.modal).toBe(modal)
			expect(modal.isShown()).toBe(false)
			expect(fixture.host.querySelector('.modal-backdrop')).toBeNull()
			expect(() => palette.destroy()).not.toThrow()
			expect(observer.takeRecords()).toEqual([])
			expect(mutations.count).toBe(0)
		} finally {
			observer.disconnect()
			palette.destroy()
			modal.dispose()
			fixture.root.remove()
		}
	})
	it('ignores a replacement modal after its owner destroys the borrowed modal', () => {
		const fixture = renderPaletteFixture()
		const modal = createBootstrapModal(fixture.host)
		const palette = createVeneerPalette(fixture.host)
		modal.dispose()
		const replacement = createBootstrapModal(fixture.host)
		try {
			fixture.input.value = 'retained query'
			replacement.show()
			expect(palette.modal).toBe(modal)
			expect(palette.destroyed).toBe(false)
			expect(fixture.input.value).toBe('retained query')
			expect(palette.choices?.shown).toBe(false)
			palette.destroy()
			expect(replacement.isDisposed()).toBe(false)
		} finally {
			palette.destroy()
			replacement.dispose()
			fixture.root.remove()
		}
	})
	it('refuses selection when its owner destroys the borrowed modal in the select hook', () => {
		const fixture = renderPaletteFixture()
		const modal = createBootstrapModal(fixture.host)
		const palette = createVeneerPalette(fixture.host, { on: { select: () => modal.dispose() } })
		try {
			modal.show()
			expect(modal.phase).toBe('shown')
			expect(palette.select(requireValue(fixture.options[0]))).toBe(false)
			expect(modal.isDisposed()).toBe(true)
			expect(palette.destroyed).toBe(false)
		} finally {
			palette.destroy()
			modal.dispose()
			fixture.root.remove()
		}
	})
	it('exposes its live choices and clears them after parent cleanup', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		try {
			const choices = requireValue(palette.choices)
			expect(choices.listbox).toBe(palette.listbox)
			expect(palette.listbox).toBe(fixture.listbox)
			expect(palette.input).toBe(fixture.input)
			palette.modal.show()
			expect(choices.shown).toBe(true)
			const option = requireValue(
				fixture.options.find((candidate) => candidate.getAttribute('aria-disabled') !== 'true'),
			)
			choices.activate(undefined)
			expect(palette.current).toBeUndefined()
			choices.activate(option)
			expect(palette.current).toBe(option)
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(option.id)
			palette.destroy()
			expect(palette.choices).toBeUndefined()
			expect(choices.destroyed).toBe(true)
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})
	it('unwinds a failed scoped palette after acquiring its modal and permits a fresh shortcut claim', () => {
		const fixture = renderPaletteFixture()
		const failure = new Error('Palette options failed')
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const plugin = createVeneerPalettePlugin({
			shortcut: 'k',
			get describe(): never {
				throw failure
			},
		})
		const scope = createVeneer(fixture.root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		try {
			expect(errors.calls).toEqual([[failure]])
			expect(registry.component(plugin, fixture.host)).toBeUndefined()
			expect(registry.component(createBootstrapModalPlugin(), fixture.host)).toBeUndefined()
			expect(fixture.host.querySelector('output')).toBeNull()
			expect(fixture.input.hasAttribute('role')).toBe(false)
			const replacement = createVeneerPalette(fixture.host, { shortcut: 'k' })
			scope.destroy()
			expect(replacement.destroyed).toBe(false)
			expect(replacement.modal.isDisposed()).toBe(false)
			replacement.destroy()
		} finally {
			scope.destroy()
			registry.component(plugin, fixture.host)?.destroy()
			stop()
			fixture.root.remove()
		}
	})
	it.each([false, true])(
		'tracks a modal through the scope while preserving creator ownership: borrowed=%s',
		(borrowed) => {
			const fixture = renderPaletteFixture()
			const incumbent = borrowed ? createBootstrapModal(fixture.host) : undefined
			const registries = createRecorder<readonly [VeneerRegistryInterface]>()
			const palettePlugin = createVeneerPalettePlugin()
			const plugin = buildPlugin({
				name: palettePlugin.name,
				is: palettePlugin.is,
				create: (element, _context, registry) => {
					registries.handler(registry)
					return palettePlugin.create(element, registry)
				},
				boot: { selector: '.modal[data-vn-palette]' },
			})
			const scope = createVeneer(fixture.root, { plugins: [plugin] })
			const plain = new VeneerRegistry(document)
			const palette = requireValue(plain.component(plugin, fixture.host))
			try {
				const registry = requireValue(registries.calls[0]?.[0])
				expect(registry.component(createBootstrapModalPlugin(), fixture.host)).toBe(palette.modal)
				expect(palette.modal === incumbent).toBe(borrowed)
				registry.context(plugin).release(palette)
				scope.destroy()
				expect(palette.destroyed).toBe(false)
				expect(palette.modal.isDisposed()).toBe(!borrowed)
				palette.destroy()
				expect(fixture.input.hasAttribute('role')).toBe(false)
				expect(incumbent?.isDisposed()).toBe(borrowed ? false : undefined)
				expect(() => plugin.create(fixture.host, registry)).toThrow(
					expect.objectContaining({ code: 'VENEER_DESTROYED' }),
				)
			} finally {
				scope.destroy()
				palette.destroy()
				incumbent?.dispose()
				fixture.root.remove()
			}
		},
	)
	it('falls back to the physical letter code on a non-Latin keyboard layout', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		try {
			const shifted = createKeyboardEvent('keydown', {
				key: 'л',
				code: 'KeyK',
				ctrlKey: true,
				shiftKey: true,
			})
			fixture.opener.dispatchEvent(shifted)
			expect(shifted.defaultPrevented).toBe(false)
			expect(palette.modal.isShown()).toBe(false)
			const event = createKeyboardEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true })
			fixture.opener.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(true)
			expect(palette.modal.isShown()).toBe(true)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{ layout: 'Colemak', key: 'e', code: 'KeyK', shortcut: 'k' },
		{ layout: 'AZERTY', key: 'q', code: 'KeyA', shortcut: 'a' },
		{ layout: 'Dvorak', key: ',', code: 'KeyW', shortcut: 'w' },
	])(
		'leaves a chord of another Latin key at the physical place of its letter to the page: $layout',
		({ key, code, shortcut }) => {
			const fixture = renderPaletteFixture()
			const palette = createVeneerPalette(fixture.host, { shortcut: shortcut })
			try {
				const event = createKeyboardEvent('keydown', { key, code, ctrlKey: true })
				fixture.opener.dispatchEvent(event)
				expect([event.defaultPrevented, palette.modal.isShown()]).toEqual([false, false])
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		},
	)

	it('opens on the shortcut beside a hidden dialog that keeps aria-modal in its markup', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const panel = render('<div role="dialog" aria-modal="true" aria-label="Dispatch" hidden></div>')
		try {
			const event = createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })
			fixture.opener.dispatchEvent(event)
			expect([event.defaultPrevented, palette.modal.isShown()]).toEqual([true, true])
		} finally {
			palette.destroy()
			fixture.root.remove()
			panel.remove()
		}
	})

	it('leaves the shortcut to the page while a native dialog holds it, and opens after the dialog closes', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const root = render('<dialog aria-label="Terms"><button type="button">Agree</button></dialog>')
		const dialog = requireValue(root.querySelector('dialog'))
		try {
			dialog.showModal()
			const held = createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })
			dialog.dispatchEvent(held)
			expect([held.defaultPrevented, palette.modal.isShown()]).toEqual([false, false])
			dialog.close()
			fixture.opener.dispatchEvent(createKeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
			expect(palette.modal.isShown()).toBe(true)
		} finally {
			dialog.close()
			palette.destroy()
			fixture.root.remove()
			root.remove()
		}
	})

	it('opens on Control+K and Meta+K, suppresses the default, and closes on the second press', async () => {
		const fixture = renderPaletteFixture()
		const bare = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const control = createVeneerPalette(bare.host)
		const defaults = createRecorder<readonly [boolean]>()
		const listeners = new AbortController()
		document.addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'k') defaults.handler(event.defaultPrevented)
			},
			{ signal: listeners.signal },
		)
		try {
			expect(fixture.input.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			expect(bare.input.hasAttribute('aria-keyshortcuts')).toBe(false)
			fixture.opener.focus()
			for (const modifier of ['Control', 'Meta']) {
				await userEvent.keyboard(`{${modifier}>}k{/${modifier}}`)
				expect(palette.modal.phase).toBe('shown')
				expect(document.activeElement).toBe(fixture.input)
				expect(fixture.input.getAttribute('aria-expanded')).toBe('true')
				await userEvent.keyboard(`{${modifier}>}k{/${modifier}}`)
				expect(palette.modal.phase).toBe('hidden')
				expect(document.activeElement).toBe(fixture.opener)
				expect(fixture.input.getAttribute('aria-expanded')).toBe('false')
			}
			expect(defaults.calls).toEqual([[true], [true], [true], [true]])
			expect(control.modal.phase).toBe('hidden')
		} finally {
			listeners.abort()
			palette.destroy()
			control.destroy()
			fixture.root.remove()
			bare.root.remove()
		}
	})

	it('ignores the shortcut with Alt or Shift, while repeating or composing, and after another listener prevents it', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const blocker = new AbortController()
		try {
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}{Alt>}k{/Alt}{/Control}')
			await userEvent.keyboard('{Control>}{Shift>}k{/Shift}{/Control}')
			await userEvent.keyboard('{Alt>}k{/Alt}k')
			expect(palette.modal.phase).toBe('hidden')
			for (const init of [{ repeat: true }, { isComposing: true }])
				expect(
					fixture.opener.dispatchEvent(
						createKeyboardEvent('keydown', { key: 'k', ctrlKey: true, ...init }),
					),
				).toBe(true)
			expect(palette.modal.phase).toBe('hidden')
			window.addEventListener('keydown', (event) => event.preventDefault(), {
				capture: true,
				signal: blocker.signal,
			})
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(palette.modal.phase).toBe('hidden')
			blocker.abort()
			expect(
				fixture.opener.dispatchEvent(createKeyboardEvent('keydown', { key: 'K', ctrlKey: true })),
			).toBe(false)
			expect(palette.modal.phase).toBe('shown')
			await userEvent.keyboard('{Escape}')
			expect(palette.modal.phase).toBe('hidden')
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(palette.modal.phase).toBe('shown')
		} finally {
			blocker.abort()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('refuses to open over an open modal or offcanvas panel and opens once they close', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const defaults = createRecorder<readonly [boolean]>()
		const listeners = new AbortController()
		document.addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'k') defaults.handler(event.defaultPrevented)
			},
			{ signal: listeners.signal },
		)
		try {
			// A frozen specimen keeps `modal show` in flow without aria-modal: it holds no page and
			// refuses nothing, so the shortcut still opens the palette beside it.
			const frozen = document.createElement('div')
			frozen.className = 'modal show d-block position-static'
			frozen.innerHTML =
				'<div class="modal-dialog"><div class="modal-content"><div class="modal-body">Frozen</div></div></div>'
			document.body.append(frozen)
			try {
				fixture.opener.focus()
				await userEvent.keyboard('{Control>}k{/Control}')
				expect(palette.modal.phase).toBe('shown')
				await userEvent.keyboard('{Escape}')
				await waitForCondition('the palette hides', () => palette.modal.phase === 'hidden')
			} finally {
				frozen.remove()
			}
			for (const family of ['modal', 'offcanvas', 'offcanvas-lg'] as const) {
				const panel = document.createElement('div')
				panel.className =
					family === 'modal'
						? 'modal'
						: family === 'offcanvas'
							? 'offcanvas offcanvas-start'
							: 'offcanvas-lg offcanvas-start'
				panel.tabIndex = -1
				panel.setAttribute('aria-label', 'Dispatch')
				panel.innerHTML =
					family === 'modal'
						? '<div class="modal-dialog"><div class="modal-content"><div class="modal-body"><button type="button">Inside</button></div></div></div>'
						: '<div class="offcanvas-body"><button type="button">Inside</button></div>'
				document.body.append(panel)
				const overlay =
					family === 'modal' ? createBootstrapModal(panel) : createBootstrapOffcanvas(panel)
				try {
					overlay.show()
					await waitForCondition(`the ${family} shows`, () => overlay.phase === 'shown')
					requireValue(panel.querySelector('button')).focus()
					defaults.clear()
					await userEvent.keyboard('{Control>}k{/Control}')
					expect(palette.modal.phase).toBe('hidden')
					expect(defaults.calls).toEqual([[false]])
					overlay.hide()
					await waitForCondition(`the ${family} hides`, () => overlay.phase === 'hidden')
					fixture.opener.focus()
					await userEvent.keyboard('{Control>}k{/Control}')
					expect(palette.modal.phase).toBe('shown')
					await userEvent.keyboard('{Escape}')
					expect(palette.modal.phase).toBe('hidden')
				} finally {
					overlay.dispose()
					panel.remove()
				}
			}
		} finally {
			listeners.abort()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('gives the key of a palette that left the document to one inside it', async () => {
		const first = renderPaletteFixture()
		const second = renderPaletteFixture()
		const absent = createVeneerPalette(first.host, { shortcut: 'k' })
		first.root.remove()
		const palette = createVeneerPalette(second.host, { shortcut: 'k' })
		try {
			await userEvent.keyboard('{Control>}k{/Control}')
			expect([absent.modal.phase, palette.modal.phase]).toEqual(['hidden', 'shown'])
		} finally {
			palette.destroy()
			absent.destroy()
			second.root.remove()
		}
	})

	it('refuses a second live palette claiming the same key in one document', () => {
		const first = renderPaletteFixture()
		const second = renderPaletteFixture()
		const palette = createVeneerPalette(first.host, { shortcut: 'k' })
		try {
			for (const key of ['k', 'K'])
				expect(() => createVeneerPalette(second.host, { shortcut: key })).toThrow(
					expect.objectContaining({ code: 'PALETTE_KEY' }),
				)
			for (const key of ['', 'kk', '+', ' '])
				expect(() => createVeneerPalette(second.host, { shortcut: key })).toThrow(
					expect.objectContaining({ code: 'PALETTE_KEY' }),
				)
			expect(second.input.hasAttribute('role')).toBe(false)
			expect(second.host.querySelectorAll('output')).toHaveLength(0)
			expect(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), second.host),
			).toBeUndefined()
			for (const key of ['j', '4']) {
				const other = createVeneerPalette(second.host, { shortcut: key })
				const letter = key.toUpperCase()
				expect(other.input.getAttribute('aria-keyshortcuts')).toBe(
					`Control+${letter} Meta+${letter}`,
				)
				for (const phase of ['shown', 'hidden']) {
					document.body.dispatchEvent(createKeyboardEvent('keydown', { key, ctrlKey: true }))
					expect([palette.modal.phase, other.modal.phase]).toEqual(['hidden', phase])
				}
				other.destroy()
			}
			palette.destroy()
			const successor = createVeneerPalette(second.host, { shortcut: 'k' })
			expect(successor.input.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			successor.destroy()
		} finally {
			palette.destroy()
			first.root.remove()
			second.root.remove()
		}
	})

	it('opens through the data API trigger, focuses the input, lists every option with the first active, and empties the query on each open', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const scope = createVeneer(fixture.root, { plugins: [createBootstrapModalPlugin()] })
		try {
			await userEvent.click(fixture.opener)
			expect(palette.modal.phase).toBe('shown')
			expect(document.activeElement).toBe(fixture.input)
			expect(fixture.input.getAttribute('aria-expanded')).toBe('true')
			expect(readListboxOptions(fixture.listbox)).toEqual(
				fixture.options.map(({ textContent }) => textContent),
			)
			expect(palette.current).toBe(fixture.options[0])
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(fixture.options[0]?.id)
			expect(fixture.recent?.hidden).toBe(true)
			expect(fixture.empty?.hidden).toBe(true)
			await userEvent.keyboard('rec{ArrowDown}')
			expect(palette.current).toBe(fixture.options[2])
			await userEvent.keyboard('{Escape}{Escape}')
			expect(palette.modal.phase).toBe('hidden')
			expect(document.activeElement).toBe(fixture.opener)
			expect(palette.current).toBeUndefined()
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			await userEvent.click(fixture.opener)
			expect(fixture.input.value).toBe('')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(fixture.options.length)
			expect(palette.current).toBe(fixture.options[0])
			// The data API returns focus to its trigger on hidden; a listener option that moves focus
			// runs after that return and keeps the focus it chose.
			const destination = fixture.section('records')
			requireValue(fixture.options[6]).addEventListener('click', () => destination.focus())
			await userEvent.keyboard('refresh{Enter}')
			expect(palette.modal.phase).toBe('hidden')
			expect(document.activeElement).toBe(destination)
		} finally {
			scope.destroy()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('hides emptied groups, shows the empty row when nothing matches, and announces inside the modal', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, {
			describe: (count, query) => `${count} for ${query}`,
		})
		const groups = Array.from(
			fixture.listbox.querySelectorAll<HTMLElement>('[role="group"]:not([data-vn-recent])'),
		)
		try {
			palette.modal.show()
			const output = requireValue(fixture.host.querySelector('output'))
			expect(fixture.host.contains(output)).toBe(true)
			await userEvent.keyboard('rec')
			expect(readListboxOptions(fixture.listbox)).toEqual(['Records'])
			expect(groups.map(({ hidden }) => hidden)).toEqual([false, true])
			expect(fixture.empty?.hidden).toBe(true)
			expect(palette.current).toBe(fixture.options[2])
			await waitForCondition(
				'the status sentence settles',
				() => output.textContent === '1 for rec',
			)
			await userEvent.keyboard('zz')
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(groups.map(({ hidden }) => hidden)).toEqual([true, true])
			expect(fixture.empty?.hidden).toBe(false)
			expect(palette.current).toBeUndefined()
			await userEvent.keyboard('{Enter}')
			expect(palette.modal.phase).toBe('shown')
			await waitForCondition(
				'the empty sentence settles',
				() => output.textContent === '0 for reczz',
			)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('restores focus to the opener and then follows a link option on Enter and on a click', async () => {
		const fixture = renderPaletteFixture()
		const original = location.href
		const order: string[] = []
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, {
			shortcut: 'k',
			on: { select: selects.handler },
		})
		const listeners = new AbortController()
		for (const option of fixture.options.slice(0, 2))
			option.addEventListener('click', () => order.push(`click:${palette.modal.phase}`))
		document.addEventListener(
			'focusin',
			(event) => {
				if (event.target instanceof HTMLElement) order.push(`focus:${event.target.textContent}`)
			},
			{ signal: listeners.signal },
		)
		// The showcase's hash routing focuses the destination when the hash changes.
		window.addEventListener(
			'hashchange',
			() => {
				order.push('hashchange')
				document.getElementById(location.hash.slice(1))?.focus()
			},
			{ signal: listeners.signal },
		)
		try {
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}fil')
			order.length = 0
			await userEvent.keyboard('{Enter}')
			await waitForCondition('the files link changes the hash', () => order.includes('hashchange'))
			// Chromium focuses a focusable fragment target during the navigation, before hashchange.
			expect(order).toEqual(['focus:Actions', 'click:hidden', 'focus:Files', 'hashchange'])
			expect(document.activeElement).toBe(fixture.section('files'))
			expect(location.hash).toBe(`#${fixture.section('files').id}`)
			expect(selects.calls[0]?.[0].detail).toEqual({
				option: fixture.options[1],
				value: 'Files',
				label: 'Files',
				by: 'keyboard',
				secondary: false,
			})
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}')
			order.length = 0
			await userEvent.click(requireValue(fixture.options[0]))
			await waitForCondition('the board link changes the hash', () => order.includes('hashchange'))
			expect(order).toEqual(['focus:Actions', 'click:hidden', 'focus:Board', 'hashchange'])
			expect(selects.calls[1]?.[0].detail.by).toBe('pointer')
			expect(selects.count).toBe(2)
		} finally {
			listeners.abort()
			history.replaceState(null, '', original)
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('runs an invoker-command option once through its plugin after the modal hides', async () => {
		const fixture = renderPaletteFixture()
		const outside = document.createElement('button')
		outside.type = 'button'
		outside.textContent = 'Copy outside'
		outside.setAttribute('command', '--copy')
		outside.setAttribute('commandfor', fixture.reference.id)
		fixture.root.append(outside)
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const scope = createVeneer(fixture.root, { plugins: [createVeneerCopierPlugin()] })
		const copies: Array<readonly [string, Element | null]> = []
		const commands = createRecorder<readonly [Event]>()
		fixture.reference.addEventListener(VENEER_COPIER_EVENTS.copy, (event) => {
			event.preventDefault()
			copies.push([palette.modal.phase, document.activeElement])
		})
		fixture.reference.addEventListener('command', commands.handler)
		const option = requireValue(fixture.options[3])
		try {
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}copy{Enter}')
			expect(copies).toEqual([['hidden', fixture.opener]])
			expect(commands.count).toBe(1)
			await userEvent.keyboard('{Control>}k{/Control}')
			await userEvent.click(option)
			expect(copies).toEqual([
				['hidden', fixture.opener],
				['hidden', fixture.opener],
			])
			expect(commands.count).toBe(2)
			await userEvent.click(outside)
			expect(copies).toHaveLength(3)
			expect(commands.count).toBe(3)
		} finally {
			scope.destroy()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('writes the copy result of the guide example in its visible output outside the modal, from the option and from its recent copy', async () => {
		const markup = /```text\r?\n((?:(?!```)[\s\S])*?id="commands-dialog"[\s\S]*?)\r?\n```/u.exec(
			guide,
		)
		const root = render(requireValue(markup?.[1]))
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createVeneerCopierPlugin(),
				createVeneerPalettePlugin(),
			],
		})
		const host = requireValue(root.querySelector<HTMLElement>('#commands-dialog'))
		const modal = createBootstrapModal(host)
		try {
			const output = requireValue(
				root.querySelector<HTMLOutputElement>('output[for="copy-reference"]'),
			)
			// A blank query makes the recent copy the active option.
			for (const words of ['copy the reference', '']) {
				output.value = ''
				modal.show()
				await waitForCondition('the palette is shown', () => modal.phase === 'shown')
				const copies = root.querySelectorAll('[data-vn-recent] [role="option"]').length
				expect(copies).toBe(words === '' ? 1 : 0)
				await userEvent.keyboard(`${words}{Enter}`)
				await waitForCondition('the output tells the result', () => output.value === 'Copied')
				expect(modal.phase).toBe('hidden')
				expect(host.contains(output)).toBe(false)
				expect(output.getBoundingClientRect().width).toBeGreaterThan(8)
			}
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('activates a listener option once after the modal hides on Enter, a click, and a touch tap', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const option = requireValue(fixture.options[4])
		const clicks: Array<readonly [string, Element | null]> = []
		option.addEventListener('click', () =>
			clicks.push([palette.modal.phase, document.activeElement]),
		)
		try {
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}notify{Enter}')
			expect(clicks).toEqual([['hidden', fixture.opener]])
			await userEvent.keyboard('{Control>}k{/Control}')
			await userEvent.click(option)
			expect(clicks).toHaveLength(2)
			expect(clicks[1]).toEqual(['hidden', fixture.opener])
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(document.activeElement).toBe(fixture.input)
			await tapTouch(option, COMPONENT_WAIT)
			await waitForCondition('the tap activates the option', () => clicks.length === 3)
			expect(clicks[2]).toEqual(['hidden', fixture.opener])
			expect(palette.modal.phase).toBe('hidden')
		} finally {
			await releaseTouch()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('keeps the palette open and clicks nothing when select or the modal hide is prevented', async () => {
		const fixture = renderPaletteFixture()
		const lifted = new AbortController()
		const proposals = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, {
			on: {
				select: (event) => {
					proposals.handler(event)
					if (!lifted.signal.aborted) event.preventDefault()
				},
			},
		})
		const option = requireValue(fixture.options[4])
		const disabled = requireValue(fixture.options[7])
		const clicks = createRecorder<readonly [Event]>()
		option.addEventListener('click', clicks.handler)
		const holder = new AbortController()
		try {
			expect(palette.select(option)).toBe(false)
			expect(proposals.count).toBe(0)
			palette.modal.show()
			await userEvent.keyboard('notify{Enter}')
			expect(proposals.count).toBe(1)
			expect(proposals.calls[0]?.[0].cancelable).toBe(true)
			expect(proposals.calls[0]?.[0].type).toBe(VENEER_PALETTE_EVENTS.select)
			expect(palette.modal.phase).toBe('shown')
			expect(fixture.input.value).toBe('notify')
			await userEvent.click(option)
			expect(proposals.count).toBe(2)
			expect(clicks.count).toBe(0)
			expect(palette.modal.phase).toBe('shown')
			lifted.abort()
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(fixture.options.length)
			expect(palette.select(disabled)).toBe(false)
			expect(palette.select(document.createElement('div'))).toBe(false)
			expect(proposals.count).toBe(2)
			fixture.host.addEventListener('hide.bs.modal', (event) => event.preventDefault(), {
				signal: holder.signal,
			})
			expect(palette.select(option)).toBe(false)
			expect(proposals.count).toBe(3)
			expect(palette.modal.phase).toBe('shown')
			holder.abort()
			await userEvent.keyboard('{Escape}')
			expect(palette.modal.phase).toBe('hidden')
			expect(clicks.count).toBe(0)
			palette.modal.show()
			expect(palette.select(option)).toBe(true)
			expect(clicks.count).toBe(1)
			expect(proposals.calls.at(-1)?.[0].detail.by).toBe('api')
		} finally {
			holder.abort()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('hides the Recent group in place while the query is nonblank, keeps its copies, and counts, paints, traverses, and commits the source alone', async () => {
		const fixture = renderPaletteFixture()
		const original = location.href
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		const recent = requireValue(fixture.recent)
		const print = requireValue(fixture.options[5])
		const board = requireValue(fixture.options[0])
		const output = requireValue(fixture.host.querySelector('output'))
		try {
			for (const option of [print, board]) {
				palette.modal.show()
				expect(palette.select(option)).toBe(true)
			}
			palette.modal.show()
			const copies = Array.from(recent.querySelectorAll<HTMLElement>('[role="option"]'))
			expect(copies.map(({ textContent }) => textContent)).toEqual(['Board', 'Print the manifest'])
			expect(recent.hidden).toBe(false)
			expect(palette.current).toBe(copies[0])
			expect(palette.choices?.count).toBe(fixture.options.length - 1 + 2)
			await userEvent.keyboard('print')
			expect(recent.hidden).toBe(true)
			expect(Array.from(recent.querySelectorAll('[role="option"]'))).toEqual(copies)
			expect(palette.choices?.count).toBe(1)
			expect(palette.current).toBe(print)
			expect(fixture.listbox.innerText).not.toMatch(/recent/iu)
			expect(fixture.listbox.innerText.match(/Print the manifest/gu)).toHaveLength(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Print'])
			await waitForCondition(
				'the status sentence counts the source alone',
				() => output.textContent === describeListboxCount(1, 'print'),
			)
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}')
			expect(palette.current).toBe(print)
			expect(palette.select(requireValue(copies[1]))).toBe(false)
			expect(selects.count).toBe(2)
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			expect(recent.hidden).toBe(false)
			expect(palette.current).toBe(copies[0])
			expect(Array.from(recent.querySelectorAll('[role="option"]'))).toEqual(copies)
			await userEvent.keyboard('print{Enter}')
			expect(selects.count).toBe(3)
			expect(selects.calls.at(-1)?.[0].detail.option).toBe(print)
			palette.modal.show()
			expect(
				Array.from(recent.querySelectorAll('[role="option"]'), ({ textContent }) => textContent),
			).toEqual(['Print the manifest', 'Board'])
		} finally {
			history.replaceState(null, '', original)
			palette.destroy()
			fixture.root.remove()
		}
		expect(recent.querySelectorAll('[role="option"]')).toHaveLength(0)
		expect(recent.hidden).toBe(false)
		expect(fixture.options.some((option) => option.hasAttribute('hidden'))).toBe(false)
	})

	it('restores an authored hidden Recent group on destroy', () => {
		const fixture = renderPaletteFixture()
		const recent = requireValue(fixture.recent)
		recent.hidden = true
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			expect(palette.select(requireValue(fixture.options[5]))).toBe(true)
			palette.modal.show()
			expect(recent.hidden).toBe(false)
			palette.destroy()
			expect(recent.hidden).toBe(true)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('reads a nonblank query over recent copies as a palette without a Recent group reads it: list, count, active option, frame height, and empty row', async () => {
		const recorded = renderPaletteFixture()
		const plain = renderPaletteFixture({ recent: false })
		const original = location.href
		const first = createVeneerPalette(recorded.host)
		const second = createVeneerPalette(plain.host)
		try {
			for (const index of [5, 0, 2]) {
				first.modal.show()
				expect(first.select(requireValue(recorded.options[index]))).toBe(true)
			}
			const readings: Array<
				Array<{
					readonly query: string
					readonly text: string
					readonly count: number | undefined
					readonly active: string | null | undefined
					readonly height: number
					readonly empty: boolean
				}>
			> = [[], []]
			for (const query of ['print', 'r', 'records', 'zzz'])
				for (const [arm, fixture, palette] of [
					[0, recorded, first],
					[1, plain, second],
				] as const) {
					palette.modal.show()
					await userEvent.keyboard(query)
					readings[arm]?.push({
						query,
						text: fixture.listbox.innerText,
						count: palette.choices?.count,
						active: palette.current?.textContent,
						height: fixture.frame.getBoundingClientRect().height,
						empty: fixture.empty?.hidden === true,
					})
					palette.modal.hide()
				}
			// The control: the readings differ per query, so their equality across the arms is not vacuous.
			expect(new Set(readings[0]?.map(({ text }) => text)).size).toBe(4)
			expect(readings[1]).toEqual(readings[0])
			expect(recorded.recent?.querySelectorAll('[role="option"]')).toHaveLength(3)
		} finally {
			history.replaceState(null, '', original)
			first.destroy()
			second.destroy()
			recorded.root.remove()
			plain.root.remove()
		}
	})

	it('collapses its list when nothing but a hidden Recent copy remains and no empty row exists', async () => {
		const fixture = renderPaletteFixture({ empty: false })
		const palette = createVeneerPalette(fixture.host)
		const recent = requireValue(fixture.recent)
		try {
			palette.modal.show()
			expect(palette.select(requireValue(fixture.options[5]))).toBe(true)
			palette.modal.show()
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(1)
			expect(palette.choices?.shown).toBe(true)
			await userEvent.keyboard('zzz')
			expect(recent.hidden).toBe(true)
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(1)
			expect(palette.choices?.shown).toBe(false)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('lists up to five recent options for a blank query, most recent first, and hides them while filtering', async () => {
		const fixture = renderPaletteFixture()
		const original = location.href
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		const recent = requireValue(fixture.recent)
		const prints = createRecorder<readonly [Event]>()
		requireValue(fixture.options[5]).addEventListener('click', prints.handler)
		try {
			for (const index of [4, 5, 6, 1, 2, 0]) {
				palette.modal.show()
				expect(palette.select(requireValue(fixture.options[index]))).toBe(true)
			}
			expect(VENEER_PALETTE_DEFAULTS.recent.limit).toBe(5)
			palette.modal.show()
			const copies = Array.from(recent.querySelectorAll<HTMLElement>('[role="option"]'))
			expect(copies.map(({ textContent }) => textContent)).toEqual([
				'Board',
				'Records',
				'Files',
				'Refresh the rates',
				'Print the manifest',
			])
			expect(copies.map(({ id }) => id)).toEqual(
				[0, 2, 1, 6, 5].map((index) => `${fixture.options[index]?.id}-recent`),
			)
			expect(recent.hidden).toBe(false)
			expect(palette.current).toBe(copies[0])
			expect(readListboxOptions(fixture.listbox)).toHaveLength(fixture.options.length + 5)
			await userEvent.keyboard('print')
			expect(recent.hidden).toBe(true)
			expect(Array.from(recent.querySelectorAll('[role="option"]'))).toEqual(copies)
			expect(readListboxOptions(fixture.listbox, ':not([hidden], [hidden] *)')).toEqual([
				'Print the manifest',
			])
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			expect(recent.hidden).toBe(false)
			expect(Array.from(recent.querySelectorAll('[role="option"]'))).toEqual(copies)
			prints.clear()
			await userEvent.click(requireValue(copies[4]))
			expect(prints.count).toBe(1)
			expect(selects.calls.at(-1)?.[0].detail.option).toBe(fixture.options[5])
			palette.modal.show()
			expect(
				Array.from(recent.querySelectorAll('[role="option"]'), ({ textContent }) => textContent),
			).toEqual(['Print the manifest', 'Board', 'Records', 'Files', 'Refresh the rates'])
		} finally {
			history.replaceState(null, '', original)
			palette.destroy()
			fixture.root.remove()
		}
		expect(recent.querySelectorAll('[role="option"]')).toHaveLength(0)
	})

	it('destroys a modal it constructed and leaves a borrowed one', async () => {
		const owned = renderPaletteFixture()
		owned.listbox.insertAdjacentHTML('beforeend', PAGES)
		const borrowed = renderPaletteFixture()
		const modal = createBootstrapModal(borrowed.host)
		const first = createVeneerPalette(owned.host, { shortcut: 'k' })
		const second = createVeneerPalette(borrowed.host)
		try {
			expect(new VeneerRegistry(document).component(createBootstrapModalPlugin(), owned.host)).toBe(
				first.modal,
			)
			expect(second.modal).toBe(modal)
			first.modal.show()
			expect(first.select(requireValue(owned.options[4]))).toBe(true)
			first.modal.show()
			expect(owned.recent?.querySelectorAll('[role="option"]')).toHaveLength(1)
			expect(first.open({ page: 'status' })).toBe(true)
			expect(owned.host.querySelector('.chip')?.textContent).toBe('Choose a status')
			first.destroy()
			expect(owned.host.querySelector('.chip')).toBeNull()
			expect(first.modal.isDisposed()).toBe(true)
			expect(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), owned.host),
			).toBeUndefined()
			expect(owned.recent?.querySelectorAll('[role="option"]')).toHaveLength(0)
			expect(owned.input.hasAttribute('aria-keyshortcuts')).toBe(false)
			expect(owned.input.hasAttribute('role')).toBe(false)
			expect(document.body.classList.contains('modal-open')).toBe(false)
			owned.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(owned.host.classList.contains('show')).toBe(false)
			second.modal.show()
			second.destroy()
			expect(modal.isDisposed()).toBe(false)
			expect(modal.phase).toBe('shown')
			expect(borrowed.input.hasAttribute('role')).toBe(false)
			modal.hide()
			expect(modal.phase).toBe('hidden')
		} finally {
			first.destroy()
			second.destroy()
			modal.dispose()
			owned.root.remove()
			borrowed.root.remove()
		}
	})

	it('boots and recreates through the actual scope, factory, and shared registry', () => {
		const fixture = renderPaletteFixture()
		const scope = createVeneer(fixture.root, {
			plugins: [createVeneerPalettePlugin({ shortcut: 'k' })],
		})
		try {
			const first = requireValue(
				new VeneerRegistry(document).component(createVeneerPalettePlugin(), fixture.host),
			)
			expect(first).toBeInstanceOf(VeneerPalette)
			expect(fixture.input.getAttribute('role')).toBe('combobox')
			expect(fixture.input.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			expect(createVeneerPalette(fixture.host)).toBe(first)
			scope.destroy()
			expect(first.destroyed).toBe(true)
			expect(first.modal.isDisposed()).toBe(true)
			expect(fixture.input.hasAttribute('role')).toBe(false)
			const replacement = createVeneerPalette(fixture.host, { shortcut: 'k' })
			expect(replacement).not.toBe(first)
			replacement.destroy()
		} finally {
			scope.destroy()
			fixture.root.remove()
		}
	})

	it('reports PALETTE_MARKER for an unmarked modal', () => {
		const fixture = renderPaletteFixture()
		fixture.host.removeAttribute('data-vn-palette')
		try {
			expect(() => createVeneerPalette(fixture.host)).toThrow(
				expect.objectContaining({ code: 'PALETTE_MARKER' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('reports PALETTE_PRESENTATION for a popover listbox', () => {
		const fixture = renderPaletteFixture({ popup: true })
		try {
			expect(() => createVeneerPalette(fixture.host)).toThrow(
				expect.objectContaining({ code: 'PALETTE_PRESENTATION' }),
			)
		} finally {
			fixture.root.remove()
		}
	})
	it('rejects invalid anatomy and rolls back registry construction failures', () => {
		const fixture = renderPaletteFixture()
		const popup = renderPaletteFixture({ popup: true })
		const plain = document.createElement('div')
		plain.setAttribute('data-vn-palette', '')
		plain.innerHTML = fixture.host.innerHTML
		document.body.append(plain)
		const unmarked = renderPaletteFixture()
		unmarked.host.removeAttribute('data-vn-palette')
		try {
			expect(() => createVeneerPalette(plain)).toThrow(
				expect.objectContaining({ code: 'PALETTE_MODAL' }),
			)
			expect(() => createVeneerPalette(popup.host)).toThrow(
				expect.objectContaining({ code: 'PALETTE_PRESENTATION' }),
			)
			expect(() => createVeneerPalette(unmarked.host)).toThrow(
				expect.objectContaining({ code: 'PALETTE_MARKER' }),
			)
			fixture.input.removeAttribute('autocomplete')
			expect(() => createVeneerPalette(fixture.host)).toThrow(
				expect.objectContaining({ code: 'LISTBOX_ANATOMY' }),
			)
			fixture.input.setAttribute('autocomplete', 'off')
			const registry = new VeneerRegistry(document)
			const context = registry.context(createVeneerPalettePlugin())
			const modals = registry.context(createBootstrapModalPlugin())
			const dropdowns = registry.context(createBootstrapDropdownPlugin())
			const first = new VeneerPalette(fixture.host, context, modals, dropdowns, { shortcut: 'k' })
			expect(() => new VeneerPalette(fixture.host, context, modals, dropdowns)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(fixture.host)).toBe(first)
			expect(modals.component(fixture.host)).toBe(first.modal)
			expect(first.modal.isDisposed()).toBe(false)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			first.destroy()
			expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
			expect(modals.component(fixture.host)).toBeUndefined()
			for (const host of [plain, popup.host, unmarked.host])
				expect(modals.component(host)).toBeUndefined()
			expect(popup.input.hasAttribute('role')).toBe(false)
		} finally {
			new VeneerRegistry(document).component(createVeneerPalettePlugin(), fixture.host)?.destroy()
			fixture.root.remove()
			popup.root.remove()
			unmarked.root.remove()
			plain.remove()
		}
	})

	it('suppresses the activation after teardown inside a select hook', async () => {
		const fixture = renderPaletteFixture()
		const option = requireValue(fixture.options[4])
		const clicks = createRecorder<readonly [Event]>()
		option.addEventListener('click', clicks.handler)
		const palette: VeneerPaletteInterface = createVeneerPalette(fixture.host, {
			shortcut: 'k',
			on: { select: () => palette.destroy() },
		})
		try {
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}notify{Enter}')
			expect(palette.destroyed).toBe(true)
			expect(palette.modal.isDisposed()).toBe(true)
			expect(clicks.count).toBe(0)
			expect(fixture.recent?.querySelectorAll('[role="option"]')).toHaveLength(0)
			expect(fixture.input.hasAttribute('aria-expanded')).toBe(false)
			expect(palette.select(option)).toBe(false)
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(fixture.host.classList.contains('show')).toBe(false)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('arms an option with data-vn-confirm on its first commit, keeps it listed and says so, and runs it on the second', async () => {
		const fixture = renderPaletteFixture()
		const option = requireValue(fixture.options[4])
		option.setAttribute('data-vn-confirm', '')
		const clicks = createRecorder<readonly [Event]>()
		option.addEventListener('click', clicks.handler)
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		try {
			palette.modal.show()
			await userEvent.keyboard('notify{Enter}')
			expect([palette.modal.phase, option.hasAttribute('data-vn-armed')]).toEqual(['shown', true])
			expect([clicks.count, selects.count]).toEqual([0, 0])
			expect(option.querySelector('small')?.textContent).toBe('Press again to run')
			await waitForCondition(
				'the status asks for the second press',
				() => fixture.host.querySelector('output')?.textContent === 'Press again to run',
			)
			palette.choices?.filter('zebra')
			expect([option.hidden, palette.current, option.hasAttribute('data-vn-armed')]).toEqual([
				false,
				option,
				true,
			])
			expect(readListboxOptions(fixture.listbox)).toHaveLength(1)
			await userEvent.keyboard('{Enter}')
			expect([palette.modal.phase, clicks.count, selects.count]).toEqual(['hidden', 1, 1])
			expect(selects.calls[0]?.[0].detail.label).toBe('Notify the desk')
			expect([option.hasAttribute('data-vn-armed'), option.textContent]).toEqual([
				false,
				'Notify the desk',
			])
			// A tap and the recent copy meet the same gate.
			palette.modal.show()
			const copy = requireValue(fixture.recent?.querySelector<HTMLElement>('[role="option"]'))
			await userEvent.click(copy)
			expect([palette.modal.phase, copy.hasAttribute('data-vn-armed'), clicks.count]).toEqual([
				'shown',
				true,
				1,
			])
			await userEvent.click(copy)
			expect([palette.modal.phase, clicks.count]).toEqual(['hidden', 2])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('runs nothing on the rest of the multi-click run that arms an option, and runs it on a later press', async () => {
		const fixture = renderPaletteFixture()
		const option = requireValue(fixture.options[4])
		option.setAttribute('data-vn-confirm', '')
		const clicks = createRecorder<readonly [Event]>()
		option.addEventListener('click', clicks.handler)
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		try {
			palette.modal.show()
			for (const clickCount of [2, 3]) {
				await userEvent.click(option, { clickCount })
				expect([
					palette.modal.phase,
					option.hasAttribute('data-vn-armed'),
					clicks.count,
					selects.count,
				]).toEqual(['shown', true, 0, 0])
				await userEvent.keyboard('{Escape}')
				expect(option.hasAttribute('data-vn-armed')).toBe(false)
			}
			await userEvent.click(option)
			await userEvent.click(option)
			expect([palette.modal.phase, clicks.count, selects.count]).toEqual(['hidden', 1, 1])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('disarms an armed option on another active option, a typed key, Escape, a close, and the Confirm duration', async () => {
		const fixture = renderPaletteFixture()
		const option = requireValue(fixture.options[4])
		option.setAttribute('data-vn-confirm', '')
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			for (const key of ['{ArrowDown}', 'n', '{Escape}']) {
				palette.choices?.activate(option)
				await userEvent.keyboard('{Enter}')
				expect(option.hasAttribute('data-vn-armed')).toBe(true)
				await userEvent.keyboard(key)
				await waitForCondition(`${key} disarms`, () => !option.hasAttribute('data-vn-armed'))
				expect(option.querySelector('small')).toBeNull()
				expect(palette.modal.phase).toBe('shown')
			}
			await userEvent.keyboard('{Enter}')
			expect(palette.current).toBe(option)
			expect(option.hasAttribute('data-vn-armed')).toBe(true)
			palette.modal.hide()
			expect(option.hasAttribute('data-vn-armed')).toBe(false)
			palette.modal.show()
			expect(palette.select(option)).toBe(false)
			const armed = performance.now()
			await waitForCondition(
				'the Confirm duration disarms',
				() => !option.hasAttribute('data-vn-armed'),
				{ budget: 10_000 },
			)
			expect(performance.now() - armed).toBeGreaterThan(VENEER_CONFIRM_DEFAULTS.duration - 100)
			expect(palette.modal.phase).toBe('shown')
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('gates a confirm option itself while its scope boots Confirm buttons', async () => {
		const fixture = renderPaletteFixture()
		const option = requireValue(fixture.options[3])
		option.setAttribute('data-vn-confirm', '')
		const clicks = createRecorder<readonly [Event]>()
		option.addEventListener('click', (event) => {
			event.preventDefault()
			clicks.handler(event)
		})
		const scope = createVeneer(fixture.root, {
			plugins: [createVeneerConfirmPlugin(), createVeneerPalettePlugin()],
		})
		const registry = new VeneerRegistry(document)
		try {
			const palette = requireValue(registry.component(createVeneerPalettePlugin(), fixture.host))
			expect(registry.component(createVeneerConfirmPlugin(), option)).toBeUndefined()
			palette.modal.show()
			await userEvent.keyboard('copy{Enter}')
			expect([palette.modal.phase, clicks.count]).toEqual(['shown', 0])
			await userEvent.keyboard('{Enter}')
			expect([palette.modal.phase, clicks.count]).toEqual(['hidden', 1])
		} finally {
			scope.destroy()
			fixture.root.remove()
		}
	})

	it('goes back one step for each Escape: the typed text, the page, the palette', async () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		requireValue(fixture.options[5]).setAttribute('data-vn-opens', 'status')
		const palette = createVeneerPalette(fixture.host)
		try {
			fixture.opener.focus()
			palette.modal.show()
			await userEvent.keyboard('print{Enter}load')
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Loaded'])
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, fixture.input.value]).toEqual(['shown', ''])
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Booked', 'Loaded', 'Delivered'])
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, fixture.input.value]).toEqual(['shown', 'print'])
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Print the manifest'])
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, fixture.input.value]).toEqual(['shown', ''])
			// Focus on Close takes the same steps, and the field takes the focus back.
			await userEvent.keyboard('rec{Tab}')
			expect(document.activeElement?.getAttribute('aria-label')).toBe('Close')
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, fixture.input.value, document.activeElement]).toEqual([
				'shown',
				'',
				fixture.input,
			])
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, document.activeElement]).toEqual(['hidden', fixture.opener])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('takes no step back for a held Escape or Backspace and for a composition key', () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			for (const guard of [{ repeat: true }, { isComposing: true }, { keyCode: 229 }]) {
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', ...guard }))
				expect(palette.modal.phase).toBe('shown')
			}
			expect(palette.open({ page: 'status' })).toBe(true)
			for (const key of ['Escape', 'Backspace'])
				for (const guard of [{ repeat: true }, { isComposing: true }, { keyCode: 229 }]) {
					fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key, ...guard }))
					expect(palette.modal.phase).toBe('shown')
					expect(fixture.host.querySelector('.chip')?.textContent).toBe('Choose a status')
				}
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('opens a page alone with its label before the field, says it, and goes back by Backspace or the button with the text restored', async () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		const door = requireValue(fixture.options[5])
		door.setAttribute('data-vn-opens', 'status')
		const status = requireValue(
			fixture.listbox.querySelector<HTMLElement>('[data-vn-page="status"]'),
		)
		const clicks = createRecorder<readonly [Event]>()
		door.addEventListener('click', clicks.handler)
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(
				fixture.options.map(({ textContent }) => textContent),
			)
			expect(status.checkVisibility()).toBe(false)
			await userEvent.keyboard('print{Enter}')
			expect([palette.modal.phase, fixture.input.value, clicks.count]).toEqual(['shown', '', 0])
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Booked', 'Loaded', 'Delivered'])
			expect(palette.current?.textContent).toBe('Booked')
			const chip = requireValue(fixture.host.querySelector<HTMLElement>('.chip'))
			expect([chip.textContent, chip.nextElementSibling]).toEqual([
				'Choose a status',
				fixture.input,
			])
			await waitForCondition(
				'the status names the page',
				() => fixture.host.querySelector('output')?.textContent === 'Choose a status',
			)
			await userEvent.keyboard('x{Backspace}')
			expect(fixture.host.querySelector('.chip')).not.toBeNull()
			await userEvent.keyboard('{Backspace}')
			expect([fixture.host.querySelector('.chip'), fixture.input.value]).toEqual([null, 'print'])
			expect(palette.current).toBe(door)
			await userEvent.keyboard('{Enter}')
			const back = requireValue(fixture.host.querySelector<HTMLElement>('.chip button'))
			expect(back.getAttribute('aria-label')).toBe('Go back')
			await userEvent.click(back)
			expect([fixture.host.querySelector('.chip'), fixture.input.value]).toEqual([null, 'print'])
			expect(document.activeElement).toBe(fixture.input)
			palette.destroy()
			expect(status.hidden).toBe(false)
			expect(fixture.host.querySelector('.chip')).toBeNull()
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('opens on a page from script with the label of the caller, and starts at the first page on a later opening', async () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		const palette = createVeneerPalette(fixture.host)
		try {
			expect(palette.open({ page: 'missing' })).toBe(false)
			expect(palette.modal.phase).toBe('hidden')
			const stop = new AbortController()
			fixture.host.addEventListener('show.bs.modal', (event) => event.preventDefault(), {
				signal: stop.signal,
			})
			expect(palette.open({ page: 'status' })).toBe(false)
			stop.abort()
			palette.modal.show()
			expect(fixture.host.querySelector('.chip')).toBeNull()
			palette.modal.hide()
			expect(palette.open({ page: 'status', label: 'DSP-2051' })).toBe(true)
			expect(palette.modal.phase).toBe('shown')
			expect(fixture.host.querySelector('.chip')?.textContent).toBe('DSP-2051')
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Booked', 'Loaded', 'Delivered'])
			expect(palette.open({ page: 'parcel' })).toBe(true)
			await userEvent.keyboard('{Backspace}')
			expect(fixture.host.querySelector('.chip')?.textContent).toBe('DSP-2051')
			await userEvent.keyboard('{Backspace}')
			expect(fixture.host.querySelector('.chip')).toBeNull()
			expect(palette.current).toBe(fixture.options[0])
			expect(palette.open({ page: 'status' })).toBe(true)
			palette.modal.hide()
			palette.modal.show()
			expect(fixture.host.querySelector('.chip')).toBeNull()
			expect(readListboxOptions(fixture.listbox, SHOWN)).toHaveLength(fixture.options.length)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it("shows the open page's placeholder, the target's over the container's, and gives the field its own back on the first page and on close", async () => {
		const fixture = renderPaletteFixture()
		const { input } = fixture
		input.placeholder = 'Find a command'
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		const status = requireValue(fixture.listbox.querySelector('[data-vn-page="status"]'))
		status.setAttribute('data-vn-placeholder', 'Find a status')
		const opener = document.createElement('div')
		opener.role = 'option'
		opener.setAttribute('data-vn-opens', 'status')
		fixture.listbox.prepend(opener)
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			expect(input.placeholder).toBe('Find a command')
			expect(palette.select(opener)).toBe(true)
			expect(input.placeholder).toBe('Find a status')
			expect(palette.open({ page: 'status', placeholder: 'Find a state' })).toBe(true)
			expect(input.placeholder).toBe('Find a state')
			// A page that names no words shows the field's own, and a step back shows what stood before.
			palette.open({ page: 'parcel' })
			expect(input.placeholder).toBe('Find a command')
			await userEvent.keyboard('{Backspace}')
			expect(input.placeholder).toBe('Find a state')
			await userEvent.keyboard('{Backspace}')
			expect([input.placeholder, fixture.host.querySelector('.chip')]).toEqual([
				'Find a command',
				null,
			])
			palette.open({ page: 'parcel', placeholder: 'Type a code' })
			expect(input.placeholder).toBe('Type a code')
			palette.modal.hide()
			expect([palette.modal.phase, input.placeholder]).toEqual(['hidden', 'Find a command'])
			expect(palette.open({ page: 'status' })).toBe(true)
			expect(input.placeholder).toBe('Find a status')
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it("leaves the field's placeholder alone when a page is refused, and restores its presence or absence on destroy", () => {
		for (const authored of ['Find a command', null]) {
			const fixture = renderPaletteFixture()
			const { input } = fixture
			for (const words of authored === null ? [] : [authored]) input.placeholder = words
			fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
			const palette = createVeneerPalette(fixture.host)
			const stop = new AbortController()
			try {
				expect(palette.open({ page: 'missing', placeholder: 'Find a state' })).toBe(false)
				fixture.host.addEventListener('show.bs.modal', (event) => event.preventDefault(), {
					signal: stop.signal,
				})
				expect(palette.open({ page: 'status', placeholder: 'Find a state' })).toBe(false)
				stop.abort()
				expect(input.getAttribute('placeholder')).toBe(authored)
				palette.modal.show()
				expect(input.getAttribute('placeholder')).toBe(authored)
				palette.open({ page: 'status', placeholder: 'Find a state' })
				expect(input.placeholder).toBe('Find a state')
				palette.destroy()
				expect(input.getAttribute('placeholder')).toBe(authored)
				expect(palette.open({ page: 'status', placeholder: 'Find a state' })).toBe(false)
				expect(input.getAttribute('placeholder')).toBe(authored)
			} finally {
				stop.abort()
				palette.destroy()
				fixture.root.remove()
			}
		}
	})

	it('keeps its options out of the Tab order and restores them on destroy', async () => {
		const fixture = renderPaletteFixture()
		requireValue(fixture.options[4]).setAttribute('tabindex', '0')
		const palette = createVeneerPalette(fixture.host)
		const close = requireValue(fixture.host.querySelector('.btn-close'))
		try {
			palette.modal.show()
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(close)
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(fixture.input)
			expect(fixture.options.filter((option) => option.tabIndex !== -1)).toEqual([])
			const late = document.createElement('button')
			late.setAttribute('role', 'option')
			fixture.listbox.append(late)
			await waitForCondition('a late option leaves the Tab order', () => late.tabIndex === -1)
			palette.destroy()
			expect(fixture.options.map((option) => option.getAttribute('tabindex'))).toEqual(
				fixture.options.map((_option, index) => (index === 4 ? '0' : null)),
			)
			expect(late.hasAttribute('tabindex')).toBe(false)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('leaves a click with a modifier on a link to the browser and stays open', () => {
		const fixture = renderPaletteFixture()
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const defaults = createRecorder<readonly [boolean]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		// The root ends the click, so the test opens no tab.
		fixture.root.addEventListener('click', (event) => {
			defaults.handler(!event.defaultPrevented)
			event.preventDefault()
		})
		const link = requireValue(fixture.options[1])
		try {
			palette.modal.show()
			for (const held of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }])
				link.dispatchEvent(
					new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, ...held }),
				)
			expect(defaults.calls).toEqual([[true], [true], [true]])
			expect([palette.modal.phase, selects.count]).toEqual(['shown', 0])
			// A link that asks for two presses arms on the first one.
			link.setAttribute('data-vn-confirm', '')
			link.dispatchEvent(
				new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, ctrlKey: true }),
			)
			expect([defaults.count, link.hasAttribute('data-vn-armed')]).toEqual([3, true])
			link.removeAttribute('data-vn-confirm')
			link.setAttribute('aria-disabled', 'true')
			link.dispatchEvent(
				new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, ctrlKey: true }),
			)
			expect([defaults.count, palette.modal.phase]).toEqual([3, 'shown'])
			// A modifier on an option without an address is a choice for its second act.
			requireValue(fixture.options[4]).dispatchEvent(
				new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, ctrlKey: true }),
			)
			expect(selects.calls.map(([event]) => event.detail.secondary)).toEqual([true])
			expect(palette.modal.phase).toBe('hidden')
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('leaves the shortcut to the page while a full-screen element holds no palette', async () => {
		const fixture = renderPaletteFixture()
		const outside = document.createElement('section')
		outside.innerHTML = '<button type="button">Fill</button>'
		document.body.append(outside)
		const fill = requireValue(outside.querySelector('button'))
		fill.addEventListener('click', () => void outside.requestFullscreen())
		fixture.opener.addEventListener('click', () => void fixture.root.requestFullscreen())
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		try {
			await userEvent.click(fill)
			await waitForCondition(
				'the outside element fills the screen',
				() => document.fullscreenElement === outside,
			)
			const event = createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })
			fill.dispatchEvent(event)
			expect([event.defaultPrevented, palette.modal.phase]).toEqual([false, 'hidden'])
			await document.exitFullscreen()
			await userEvent.click(fixture.opener)
			await waitForCondition(
				'the palette page fills the screen',
				() => document.fullscreenElement === fixture.root,
			)
			fixture.opener.dispatchEvent(createKeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
			expect(palette.modal.phase).toBe('shown')
		} finally {
			palette.destroy()
			await document.exitFullscreen().catch(() => undefined)
			outside.remove()
			fixture.root.remove()
		}
	})

	it('hides an open Dropdown on the shortcut before the palette shows', async () => {
		const fixture = renderPaletteFixture()
		const menu = document.createElement('div')
		menu.className = 'dropdown'
		menu.innerHTML =
			'<button type="button" class="btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">Ports</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Kiel</button></div>'
		document.body.append(menu)
		const toggle = requireValue(menu.querySelector<HTMLElement>('[data-bs-toggle]'))
		const dropdown = createBootstrapDropdown(toggle)
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		const order = createRecorder<readonly [string]>()
		toggle.addEventListener('hidden.bs.dropdown', () => order.handler('menu'))
		fixture.host.addEventListener('show.bs.modal', () => order.handler('palette'))
		try {
			dropdown.show()
			requireValue(menu.querySelector<HTMLElement>('.dropdown-item')).focus()
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(order.calls).toEqual([['menu'], ['palette']])
			expect([dropdown.isShown(), toggle.getAttribute('aria-expanded')]).toEqual([false, 'false'])
			expect(palette.modal.phase).toBe('shown')
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, document.activeElement]).toEqual(['hidden', toggle])
		} finally {
			palette.destroy()
			dropdown.dispose()
			menu.remove()
			fixture.root.remove()
		}
	})

	// Proves palette-79.
	it('hides every open Dropdown whose menu stands in a wrapper before the palette shows', async () => {
		const fixture = renderPaletteFixture()
		const root = render(
			[
				['dropdown', 'Ports'],
				['btn-group', 'Berths'],
			]
				.map(
					([parent, name]) =>
						`<div class="${parent}"><button type="button" data-bs-toggle="dropdown" data-bs-auto-close="false">${name}</button><div><div class="dropdown-menu"><button type="button" class="dropdown-item">Kiel</button></div></div></div>`,
				)
				.join(''),
		)
		const toggles = Array.from(root.querySelectorAll<HTMLElement>('[data-bs-toggle]'))
		const dropdowns = toggles.map((toggle) => createBootstrapDropdown(toggle))
		const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
		try {
			for (const dropdown of dropdowns) dropdown.show()
			requireValue(root.querySelector<HTMLElement>('.dropdown-item')).focus()
			expect(dropdowns.map((dropdown) => dropdown.isShown())).toEqual([true, true])
			await userEvent.keyboard('{Control>}k{/Control}')
			expect(dropdowns.map((dropdown) => dropdown.isShown())).toEqual([false, false])
			expect(palette.modal.phase).toBe('shown')
			await userEvent.keyboard('{Escape}')
			expect([palette.modal.phase, document.activeElement]).toEqual(['hidden', toggles[0]])
		} finally {
			palette.destroy()
			for (const dropdown of dropdowns) dropdown.dispose()
			root.remove()
			fixture.root.remove()
		}
	})

	it('writes the visual viewport height on its host while it shows and follows it', async () => {
		const width = innerWidth
		const height = innerHeight
		const fixture = renderPaletteFixture()
		fixture.host.style.setProperty('--vn-palette-height', '80%')
		const palette = createVeneerPalette(fixture.host)
		const dialog = requireValue(fixture.host.querySelector('.modal-dialog'))
		try {
			expect(fixture.host.style.getPropertyValue('--vn-palette-height')).toBe('80%')
			palette.modal.show()
			expect(fixture.host.style.getPropertyValue('--vn-palette-height')).toBe(`${height}px`)
			await page.viewport(390, 420)
			await waitForCondition(
				'the host follows the visual viewport',
				() => fixture.host.style.getPropertyValue('--vn-palette-height') === '420px',
			)
			fixture.host.style.setProperty('--vn-palette-height', '300px')
			expect(dialog.getBoundingClientRect().bottom).toBeLessThanOrEqual(300)
			fixture.host.style.setProperty('--vn-palette-height', '420px')
			palette.modal.hide()
			expect(fixture.host.style.getPropertyValue('--vn-palette-height')).toBe('80%')
		} finally {
			palette.destroy()
			fixture.root.remove()
			await page.viewport(width, height)
		}
	})

	it('caps the matches at its limit with the best ones kept, shows the data-vn-more option, and says that more match', async () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-limit', '2')
		fixture.listbox.insertAdjacentHTML(
			'beforeend',
			'<div role="option" class="dropdown-item">Rest</div><div role="option" class="dropdown-item" data-vn-pinned data-vn-more>All results</div>',
		)
		const more = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-more]'))
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			expect(readListboxOptions(fixture.listbox)).toEqual(['Board', 'Files', 'All results'])
			await userEvent.keyboard('re')
			// "Records", "Refresh the rates", and "Rest" start with the words; "Copy the reference" does not.
			expect(readListboxOptions(fixture.listbox)).toEqual([
				'Records',
				'Refresh the rates',
				'All results',
			])
			await waitForCondition(
				'the status says that more match',
				() => fixture.host.querySelector('output')?.textContent === '2 results, and more',
			)
			await userEvent.keyboard('c')
			expect([more.hidden, readListboxOptions(fixture.listbox)]).toEqual([true, ['Records']])
			await waitForCondition(
				'the status is whole',
				() => fixture.host.querySelector('output')?.textContent === '1 result',
			)
			// A recent copy stands outside the limit, and a source the limit hides keeps its copy.
			await userEvent.keyboard('{Escape}notify{Enter}')
			palette.modal.show()
			expect(readListboxOptions(fixture.listbox)).toEqual([
				'Notify the desk',
				'Board',
				'Files',
				'All results',
			])
			palette.destroy()
			const whole = createVeneerPalette(fixture.host, { limit: 100 })
			whole.modal.show()
			expect([more.hidden, readListboxOptions(fixture.listbox).length]).toEqual([true, 9])
			whole.destroy()
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('asks a source through query.vn.palette, shows the wait only when it is late, and shows a failure with its retry', async () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.frame.insertAdjacentHTML(
			'beforeend',
			'<p class="dropdown-item-text mb-0" data-vn-slow hidden>Searching</p><p class="dropdown-item-text mb-0" data-vn-failed hidden>The search failed. <button type="button" class="btn btn-link">Retry</button></p>',
		)
		const loading = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-slow]'))
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('[data-vn-failed]'))
		const queries = createRecorder<readonly [VeneerPaletteEventMap['query']]>()
		const events = createRecorder<readonly [Event]>()
		fixture.root.addEventListener('query.vn.palette', events.handler)
		const palette = createVeneerPalette(fixture.host, {
			delay: 80,
			on: { query: queries.handler },
		})
		try {
			palette.modal.show()
			expect(queries.count).toBe(0)
			await userEvent.keyboard('z')
			await waitForCondition('the source is asked', () => queries.count === 1)
			expect(queries.calls[0]?.[0].detail.query).toBe('z')
			expect([events.count, events.calls[0]?.[0].cancelable]).toEqual([1, false])
			expect([loading.hidden, fixture.host.hasAttribute('data-vn-slow')]).toEqual([true, false])
			expect(fixture.input.getAttribute('aria-expanded')).toBe('true')
			await waitForCondition('the wait shows', () => !loading.hidden)
			expect(fixture.host.hasAttribute('data-vn-slow')).toBe(true)
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition('the answer ends the wait', () => loading.hidden === true)
			expect(fixture.host.hasAttribute('data-vn-slow')).toBe(false)
			await userEvent.keyboard('q')
			await waitForCondition('the source is asked again', () => queries.count === 2)
			expect(palette.choices?.fail()).toBe(true)
			expect([failed.hidden, loading.hidden]).toEqual([false, true])
			await waitForCondition(
				'the status names the failure',
				() => fixture.host.querySelector('output')?.textContent === 'The search failed.',
			)
			expect(palette.choices?.retry()).toBe(true)
			expect([queries.calls[2]?.[0].detail.query, failed.hidden]).toEqual(['zq', true])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it.each([
		{ answer: 'in the same task', later: false, fade: false },
		{ answer: 'in the same task', later: false, fade: true },
		{ answer: 'in a microtask', later: true, fade: false },
		{ answer: 'in a microtask', later: true, fade: true },
	])(
		'lists the starting rows in the first frame of a palette whose source answers $answer, whatever the debounce: fade=$fade',
		async ({ later, fade }) => {
			const fixture = renderPaletteFixture({ fade, recent: false })
			fixture.host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const palette = createVeneerPalette(fixture.host, {
				on: {
					query: async ({ detail: { query } }) => {
						queries.handler(query)
						if (later) await Promise.resolve()
						fixture.listbox.replaceChildren(...(query === '' ? fixture.options : []))
						fixture.host.setAttribute('aria-busy', 'false')
					},
				},
			})
			const labels = fixture.options.map(({ textContent }) => textContent)
			try {
				palette.modal.show()
				await waitForCondition('the palette opens', () => palette.modal.phase === 'shown')
				await userEvent.keyboard('z')
				await waitForCondition('no row answers the text', () => fixture.empty?.hidden === false)
				palette.modal.hide()
				await waitForCondition('the palette closes', () => palette.modal.phase === 'hidden')
				fixture.host.setAttribute('data-vn-debounce', '60000')
				palette.modal.show()
				await waitForFrame()
				expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(labels)
				expect(fixture.host.hasAttribute('data-vn-slow')).toBe(false)
				await waitForCondition('the palette opens again', () => palette.modal.phase === 'shown')
				expect([palette.current, queries.calls]).toEqual([fixture.options[0], [['z'], ['']]])
				await userEvent.keyboard('q')
				// Absence window: typed text waits for the debounce, which outlasts this case.
				await waitForDelay(30)
				expect(queries.count).toBe(2)
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		},
	)

	it('aborts a query on a page change and on a close, and asks again for the text that comes back', async () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		const queries = createRecorder<readonly [VeneerPaletteEventMap['query']]>()
		const palette = createVeneerPalette(fixture.host, { on: { query: queries.handler } })
		try {
			palette.modal.show()
			await userEvent.keyboard('z')
			await waitForCondition('the source is asked', () => queries.count === 1)
			expect(palette.open({ page: 'status' })).toBe(true)
			expect(queries.calls[0]?.[0].detail.signal.aborted).toBe(true)
			expect(fixture.host.getAttribute('aria-busy')).toBe('false')
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Booked', 'Loaded', 'Delivered'])
			await userEvent.keyboard('{Backspace}')
			expect(fixture.input.value).toBe('z')
			await waitForCondition('the text that comes back asks again', () => queries.count === 2)
			expect(queries.calls[1]?.[0].detail.query).toBe('z')
			// Rows of the text before never stand under it as its answer.
			expect(palette.current).toBeUndefined()
			palette.modal.hide()
			expect(queries.calls[1]?.[0].detail.signal.aborted).toBe(true)
			palette.modal.show()
			await waitForCondition('the next opening asks for its blank text', () => queries.count === 3)
			expect(queries.calls[2]?.[0].detail.query).toBe('')
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition('the answer lists', () => palette.current === fixture.options[0])
			// The rows answer the blank text, so a visit to a page asks nothing.
			expect(palette.open({ page: 'status' })).toBe(true)
			await userEvent.keyboard('{Escape}')
			expect(palette.current).toBe(fixture.options[0])
			// Absence window: a query leaves after its debounce, one task here.
			await waitForDelay(30)
			expect(queries.count).toBe(3)
			// The control: a host without the attribute asks no source.
			fixture.host.removeAttribute('data-vn-filter')
			await userEvent.keyboard('q')
			await waitForDelay(30)
			expect(queries.count).toBe(3)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('asks again for the text of a failed query after a page change and on the next opening, and leaves the failure to Retry on a return of focus', async () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		fixture.frame.insertAdjacentHTML('beforeend', '<p data-vn-failed hidden>The search failed.</p>')
		const failed = requireValue(fixture.frame.querySelector<HTMLElement>('p[data-vn-failed]'))
		const queries = createRecorder<readonly [string]>()
		const palette = createVeneerPalette(fixture.host, {
			on: { query: ({ detail }) => queries.handler(detail.query) },
		})
		try {
			palette.modal.show()
			await userEvent.keyboard('z')
			await waitForCondition('the source is asked', () => queries.count === 1)
			expect(palette.choices?.fail()).toBe(true)
			await userEvent.keyboard('{Tab}{Shift>}{Tab}{/Shift}')
			// Absence window: a query leaves after its debounce, one task here.
			await waitForDelay(30)
			expect([document.activeElement, failed.hidden, queries.count]).toEqual([
				fixture.input,
				false,
				1,
			])
			expect(palette.open({ page: 'status' })).toBe(true)
			expect(failed.hidden).toBe(true)
			await waitForCondition('the page asks for its own text', () => queries.count === 2)
			fixture.host.setAttribute('aria-busy', 'false')
			await waitForCondition('the page lists', () => palette.current?.textContent === 'Booked')
			await userEvent.keyboard('{Backspace}')
			await waitForCondition('the failed text asks again', () => queries.count === 3)
			// The rows before the failure never stand under its text as an answer.
			expect(palette.current).toBeUndefined()
			await userEvent.keyboard('{Escape}')
			await waitForCondition('the blank text is asked', () => queries.count === 4)
			expect(palette.choices?.fail()).toBe(true)
			palette.modal.hide()
			palette.modal.show()
			await waitForCondition('the next opening asks', () => queries.count === 5)
			expect(queries.calls.map(([query]) => query)).toEqual(['z', '', 'z', '', ''])
			expect(failed.hidden).toBe(true)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('shows the typed text in a data-vn-query element and hands it on with that option alone', async () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML('beforeend', PAGES)
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		try {
			palette.open({ page: 'parcel' })
			await userEvent.keyboard('DSP-2051 ')
			expect(readListboxOptions(fixture.listbox, SHOWN)).toEqual(['Find DSP-2051'])
			expect(fixture.empty?.hidden).toBe(true)
			expect(palette.current?.textContent).toBe('Find DSP-2051')
			await userEvent.keyboard('{Enter}')
			expect(selects.calls[0]?.[0].detail).toMatchObject({
				label: 'Find DSP-2051',
				query: 'DSP-2051',
				secondary: false,
			})
			palette.modal.show()
			await userEvent.keyboard('notify{Enter}')
			expect(selects.calls[1]?.[0].detail.query).toBeUndefined()
			// The option that repeats typed text is no choice to repeat, so Recent lists the other alone.
			palette.modal.show()
			expect(readListboxOptions(requireValue(fixture.recent))).toEqual(['Notify the desk'])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('copies the last choices into Recent, and no option that stands in a page, opens one, opens more results, or repeats typed text', () => {
		const fixture = renderPaletteFixture()
		fixture.listbox.insertAdjacentHTML(
			'beforeend',
			`${PAGES}<div role="option" class="dropdown-item" data-vn-pinned>Look up <span data-vn-query></span></div><div role="option" class="dropdown-item" data-vn-pinned data-vn-more>All results</div>`,
		)
		const door = requireValue(fixture.options[0])
		const notify = requireValue(fixture.options[4])
		const print = requireValue(fixture.options[5])
		door.setAttribute('data-vn-opens', 'status')
		const booked = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-page] > *'))
		const lookup = requireValue(
			fixture.listbox.querySelector<HTMLElement>(':scope > [role="option"]:has([data-vn-query])'),
		)
		const more = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-more]'))
		const palette = createVeneerPalette(fixture.host, { limit: 6 })
		try {
			palette.modal.show()
			expect(palette.select(door)).toBe(true)
			for (const option of [booked, lookup, more, notify, print]) {
				expect(palette.select(option)).toBe(true)
				expect(palette.modal.phase).toBe('hidden')
				palette.modal.show()
			}
			expect(
				Array.from(
					requireValue(fixture.recent).querySelectorAll('[role="option"]'),
					({ textContent }) => textContent,
				),
			).toEqual(['Print the manifest', 'Notify the desk'])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('says in the select detail whether Control or Meta was held', async () => {
		const fixture = renderPaletteFixture()
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		try {
			for (const keys of ['{Enter}', '{Control>}{Enter}{/Control}', '{Meta>}{Enter}{/Meta}']) {
				palette.modal.show()
				await userEvent.keyboard(`notify${keys}`)
				expect(palette.modal.phase).toBe('hidden')
			}
			palette.modal.show()
			palette.select(requireValue(fixture.options[4]))
			expect(selects.calls.map(([event]) => [event.detail.by, event.detail.secondary])).toEqual([
				['keyboard', false],
				['keyboard', true],
				['keyboard', true],
				['api', false],
			])
			palette.modal.show()
			for (const guard of [{ repeat: true }, { isComposing: true }, { keyCode: 229 }])
				fixture.input.dispatchEvent(
					createKeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, ...guard }),
				)
			expect([selects.count, palette.modal.phase]).toEqual([4, 'shown'])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('draws a recent copy again from the words and the checked state of its option', async () => {
		const fixture = renderPaletteFixture()
		const source = requireValue(fixture.options[4])
		source.setAttribute('aria-checked', 'false')
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			expect(palette.select(source)).toBe(true)
			source.textContent = 'Mute the desk'
			source.setAttribute('aria-checked', 'true')
			palette.modal.show()
			const copy = requireValue(fixture.recent?.querySelector<HTMLElement>('[role="option"]'))
			expect([copy.textContent, copy.getAttribute('aria-checked')]).toEqual([
				'Mute the desk',
				'true',
			])
			requireValue(source.firstChild).textContent = 'Unmute the desk'
			source.setAttribute('aria-checked', 'false')
			await waitForCondition(
				'the copy follows its option',
				() =>
					copy.textContent === 'Unmute the desk' && copy.getAttribute('aria-checked') === 'false',
			)
			expect(palette.current).toBe(copy)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('starts Recent with the options its values name and keeps to its limit', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, {
			recent: { limit: 2, values: ['refresh', 'missing', 'notify', 'print'] },
		})
		try {
			palette.modal.show()
			expect(readListboxOptions(requireValue(fixture.recent))).toEqual([
				'Refresh the rates',
				'Notify the desk',
			])
			expect(palette.current?.textContent).toBe('Refresh the rates')
			expect(palette.select(requireValue(fixture.options[5]))).toBe(true)
			palette.modal.show()
			expect(readListboxOptions(requireValue(fixture.recent))).toEqual([
				'Print the manifest',
				'Refresh the rates',
			])
			palette.destroy()
			const none = createVeneerPalette(fixture.host, { recent: { limit: 0 } })
			none.modal.show()
			none.select(requireValue(fixture.options[5]))
			none.modal.show()
			expect(fixture.recent?.hidden).toBe(true)
			none.destroy()
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('runs a data-vn-stay option in place, with the field focused and its text selected', async () => {
		const fixture = renderPaletteFixture()
		const option = requireValue(fixture.options[4])
		option.setAttribute('data-vn-stay', '')
		const clicks = createRecorder<readonly [Event]>()
		option.addEventListener('click', clicks.handler)
		const selects = createRecorder<readonly [VeneerPaletteEventMap['select']]>()
		const palette = createVeneerPalette(fixture.host, { on: { select: selects.handler } })
		try {
			palette.modal.show()
			await userEvent.keyboard('notify{Enter}')
			expect([palette.modal.phase, clicks.count, selects.count]).toEqual(['shown', 1, 1])
			expect(document.activeElement).toBe(fixture.input)
			expect([fixture.input.selectionStart, fixture.input.selectionEnd]).toEqual([0, 6])
			await userEvent.click(option)
			expect([palette.modal.phase, clicks.count, selects.count]).toEqual(['shown', 2, 2])
			fixture.host.addEventListener('select.vn.palette', (event) => event.preventDefault(), {
				once: true,
			})
			expect(palette.select(option)).toBe(false)
			expect(clicks.count).toBe(2)
			await userEvent.keyboard('print')
			expect(fixture.input.value).toBe('print')
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('moves the active option to the data-vn-stay option that a press or a script runs', () => {
		const fixture = renderPaletteFixture()
		const [first, second] = fixture.options
		for (const option of [first, second]) option?.setAttribute('data-vn-stay', '')
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			// A press with no pointer move before it stands in for a tap.
			for (const option of [second, first, second]) {
				option?.click()
				expect([
					palette.current,
					fixture.input.getAttribute('aria-activedescendant'),
				]).toStrictEqual([option, option?.id])
			}
			expect(palette.select(requireValue(first))).toBe(true)
			expect(palette.current).toBe(first)
			fixture.host.addEventListener('select.vn.palette', (event) => event.preventDefault(), {
				once: true,
			})
			second?.click()
			expect(palette.current).toBe(first)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('reads its shortcut from data-vn-shortcut between the plugin option and the instance option', () => {
		const fixture = renderPaletteFixture()
		fixture.host.setAttribute('data-vn-shortcut', 'j')
		const palette = createVeneerPalette(fixture.host)
		try {
			expect(fixture.input.getAttribute('aria-keyshortcuts')).toBe('Control+J Meta+J')
			palette.destroy()
			const own = createVeneerPalette(fixture.host, { shortcut: 'i' })
			expect(fixture.input.getAttribute('aria-keyshortcuts')).toBe('Control+I Meta+I')
			own.destroy()
			const none = createVeneerPalette(fixture.host, { shortcut: undefined })
			expect(fixture.input.hasAttribute('aria-keyshortcuts')).toBe(false)
			none.destroy()
			const scope = createVeneer(fixture.root, {
				plugins: [createVeneerPalettePlugin({ shortcut: 'k' })],
			})
			expect(fixture.input.getAttribute('aria-keyshortcuts')).toBe('Control+J Meta+J')
			scope.destroy()
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('makes the option under a moving mouse active, and leaves the active option to a resting mouse and a finger', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		try {
			palette.modal.show()
			await userEvent.hover(requireValue(fixture.options[2]))
			await userEvent.hover(requireValue(fixture.options[4]))
			expect(palette.current).toBe(fixture.options[4])
			await userEvent.keyboard('{ArrowDown}')
			expect(palette.current).toBe(fixture.options[5])
			for (const init of [
				{ pointerType: 'mouse' },
				{ pointerType: 'touch', movementY: 4 },
				{ pointerType: 'pen', movementY: 4 },
			])
				requireValue(fixture.options[4]).dispatchEvent(
					new PointerEvent('pointermove', { bubbles: true, ...init }),
				)
			expect(palette.current).toBe(fixture.options[5])
			await userEvent.hover(requireValue(fixture.options[7]))
			expect(palette.current).toBe(fixture.options[5])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back palette hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderPaletteFixture()
			const host = fixture.host
			// Bootstrap dispose retains a hidden modal's reached state.
			host.style.display = 'none'
			host.setAttribute('aria-hidden', 'true')
			const registry = new engines.VeneerRegistry(document)
			const modals = registry.context(engines.createBootstrapModalPlugin())
			const dropdowns = registry.context(engines.createBootstrapDropdownPlugin())
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerPalettePlugin(),
					(context, failure) =>
						new engines.VeneerPalette(host, context, modals, dropdowns, {
							on: {
								get select() {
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

	it('clears aria-busy when a palette query promise resolves, leaves a void hook to the page, avoids a second clear, and ignores a late older promise', async () => {
		const fixture = renderPaletteFixture({ recent: false })
		fixture.host.setAttribute('data-vn-filter', 'none')
		fixture.host.setAttribute('data-vn-debounce', '0')
		const steps = ['promise', 'void', 'early', 'first', 'second', 'fade'].values()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const palette = createVeneerPalette(fixture.host, {
			delay: 0,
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
									option.className = 'dropdown-item'
									option.textContent = `Run ${detail.query}`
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
			palette.modal.show()
			await userEvent.fill(fixture.input, 'os')
			await waitForCondition('promise query leaves', () => gates.has('promise'))
			requireValue(gates.get('promise')).resolve()
			await waitForCondition(
				'aria-busy clears on resolution',
				() => fixture.host.getAttribute('aria-busy') === 'false',
			)
			expect(readListboxOptions(fixture.listbox)).toStrictEqual(['Run os'])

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

			fixture.host.classList.add('fade')
			await userEvent.fill(fixture.input, 'fa')
			await waitForCondition('fade request leaves', () => gates.has('fade'))
			palette.modal.hide()
			expect(palette.modal.phase).toBe('hiding')
			requireValue(gates.get('fade')).resolve()
			await waitForCondition('faded palette finishes close', () => palette.modal.phase === 'hidden')
			expect([palette.choices?.shown, fixture.host.getAttribute('aria-busy')]).toStrictEqual([
				false,
				'false',
			])
		} finally {
			watch.disconnect()
			palette.destroy()
			fixture.root.remove()
		}
	})
})
