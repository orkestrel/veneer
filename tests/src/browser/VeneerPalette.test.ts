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
	sendProtocol,
	tapTouch,
} from '@orkestrel/test/browser'
import {
	VENEER_COPIER_EVENTS,
	VENEER_PALETTE_EVENTS,
	VENEER_PALETTE_RECENT,
	VeneerPalette,
	VeneerRegistry,
	createVeneerCopierPlugin,
	createBootstrapModal,
	createBootstrapModalPlugin,
	createBootstrapOffcanvas,
	createVeneerPalette,
	createVeneerPalettePlugin,
	createVeneer,
	buildPlugin,
	describeListboxCount,
} from '@src/browser'
import { HIGHLIGHT_NAMES } from '@src/core'
import { userEvent } from 'vitest/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
	COMPONENT_WAIT,
	readHighlightText,
	readListboxOptions,
	renderPaletteFixture,
	recordWindowErrors,
} from '../../setupBrowser.js'

const sheets: Array<{ release(): void }> = []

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
				() => hooks.calls.at(-1)?.[0].detail.expanded === true,
			)
			const event = requireValue(hooks.calls.at(-1)?.[0])
			expect(event.detail).toEqual({
				expanded: true,
				active: fixture.options[0],
				count: fixture.options.length - 1,
			})
			expect([event.target, event.bubbles, event.cancelable]).toEqual([fixture.host, true, false])
			expect(events.calls.at(-1)?.[0]).toBe(event)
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
				expect(palette.active).toBeUndefined()
				stop.abort()
				palette.modal.show()
				await waitForCondition('the palette shows again', () => palette.modal.phase === 'shown')
				expect(palette.active).toBe(fixture.options[0])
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
			expect(palette.active).toBe(print)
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
			await waitForCondition('the replacement is active', () => palette.active === late)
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
			expect(palette.active).toBe(copy)
			option.setAttribute('aria-disabled', 'true')
			await waitForCondition(
				'the copy reads disabled',
				() => copy.getAttribute('aria-disabled') === 'true',
			)
			expect([copy.hidden, recent.hidden]).toEqual([false, false])
			await waitForCondition('the disabled copy stops being active', () => palette.active !== copy)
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
				expect(palette.active).not.toBe(copy)
				palette.modal.hide()
				palette.modal.show()
				expect([copy?.hidden, other?.hidden]).toEqual([true, false])
				expect(palette.active).toBe(other)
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
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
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
			other.destroy()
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
			{ key: 'k' },
		)
		const choices = requireValue(palette.choices)
		try {
			expect(() => palette.destroy()).toThrow(failure)
			expect(choices.destroyed).toBe(true)
			expect(palette.choices).toBeUndefined()
			expect(palette.modal.destroyed).toBe(true)
			expect(releases.calls).toEqual([['modal'], ['palette']])
			const fresh = createVeneerPalette(fixture.host, { key: 'k' })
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
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
		const mutations = createRecorder<readonly [readonly MutationRecord[]]>()
		const observer = new MutationObserver(mutations.handler)
		try {
			expect(palette.modal).toBe(modal)
			modal.destroy()
			observer.observe(fixture.host, { attributes: true })
			const shortcut = createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })
			fixture.opener.dispatchEvent(shortcut)
			expect.soft(shortcut.defaultPrevented).toBe(false)
			expect(palette.destroyed).toBe(false)
			expect(palette.modal).toBe(modal)
			expect(modal.visible).toBe(false)
			expect(fixture.host.querySelector('.modal-backdrop')).toBeNull()
			expect(() => palette.destroy()).not.toThrow()
			expect(observer.takeRecords()).toEqual([])
			expect(mutations.count).toBe(0)
		} finally {
			observer.disconnect()
			palette.destroy()
			modal.destroy()
			fixture.root.remove()
		}
	})
	it('ignores a replacement modal after its owner destroys the borrowed modal', () => {
		const fixture = renderPaletteFixture()
		const modal = createBootstrapModal(fixture.host)
		const palette = createVeneerPalette(fixture.host)
		modal.destroy()
		const replacement = createBootstrapModal(fixture.host)
		try {
			fixture.input.value = 'retained query'
			replacement.show()
			expect(palette.modal).toBe(modal)
			expect(palette.destroyed).toBe(false)
			expect(fixture.input.value).toBe('retained query')
			expect(palette.choices?.expanded).toBe(false)
			palette.destroy()
			expect(replacement.destroyed).toBe(false)
		} finally {
			palette.destroy()
			replacement.destroy()
			fixture.root.remove()
		}
	})
	it('refuses selection when its owner destroys the borrowed modal in the select hook', () => {
		const fixture = renderPaletteFixture()
		const modal = createBootstrapModal(fixture.host)
		const palette = createVeneerPalette(fixture.host, { on: { select: () => modal.destroy() } })
		try {
			modal.show()
			expect(modal.phase).toBe('shown')
			expect(palette.select(requireValue(fixture.options[0]))).toBe(false)
			expect(modal.destroyed).toBe(true)
			expect(palette.destroyed).toBe(false)
		} finally {
			palette.destroy()
			modal.destroy()
			fixture.root.remove()
		}
	})
	it('exposes its live choices and clears them after parent cleanup', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		try {
			const choices = requireValue(palette.choices)
			expect(choices.listbox).toBe(palette.listbox)
			palette.modal.show()
			expect(choices.expanded).toBe(true)
			const option = requireValue(
				fixture.options.find((candidate) => candidate.getAttribute('aria-disabled') !== 'true'),
			)
			choices.activate(undefined)
			expect(palette.active).toBeUndefined()
			choices.activate(option)
			expect(palette.active).toBe(option)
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
			key: 'k',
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
			const replacement = createVeneerPalette(fixture.host, { key: 'k' })
			scope.destroy()
			expect(replacement.destroyed).toBe(false)
			expect(replacement.modal.destroyed).toBe(false)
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
				expect(palette.modal.destroyed).toBe(!borrowed)
				palette.destroy()
				expect(fixture.input.hasAttribute('role')).toBe(false)
				expect(incumbent?.destroyed).toBe(borrowed ? false : undefined)
				expect(() => plugin.create(fixture.host, registry)).toThrow(
					expect.objectContaining({ code: 'VENEER_DESTROYED' }),
				)
			} finally {
				scope.destroy()
				palette.destroy()
				incumbent?.destroy()
				fixture.root.remove()
			}
		},
	)
	it('falls back to the physical letter code on a non-Latin keyboard layout', () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
		try {
			const shifted = createKeyboardEvent('keydown', {
				key: 'л',
				code: 'KeyK',
				ctrlKey: true,
				shiftKey: true,
			})
			fixture.opener.dispatchEvent(shifted)
			expect(shifted.defaultPrevented).toBe(false)
			expect(palette.modal.visible).toBe(false)
			const event = createKeyboardEvent('keydown', { key: 'л', code: 'KeyK', ctrlKey: true })
			fixture.opener.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(true)
			expect(palette.modal.visible).toBe(true)
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('opens on Control+K and Meta+K, suppresses the default, and closes on the second press', async () => {
		const fixture = renderPaletteFixture()
		const bare = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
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
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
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
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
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
					overlay.destroy()
					panel.remove()
				}
			}
		} finally {
			listeners.abort()
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('refuses a second live palette claiming the same key in one document', () => {
		const first = renderPaletteFixture()
		const second = renderPaletteFixture()
		const palette = createVeneerPalette(first.host, { key: 'k' })
		try {
			for (const key of ['k', 'K'])
				expect(() => createVeneerPalette(second.host, { key })).toThrow(
					expect.objectContaining({ code: 'PALETTE_KEY' }),
				)
			for (const key of ['', 'kk', '+', ' '])
				expect(() => createVeneerPalette(second.host, { key })).toThrow(
					expect.objectContaining({ code: 'PALETTE_KEY' }),
				)
			expect(second.input.hasAttribute('role')).toBe(false)
			expect(second.host.querySelectorAll('output')).toHaveLength(0)
			expect(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), second.host),
			).toBeUndefined()
			const other = createVeneerPalette(second.host, { key: 'j' })
			expect(other.input.getAttribute('aria-keyshortcuts')).toBe('Control+J Meta+J')
			other.destroy()
			palette.destroy()
			const successor = createVeneerPalette(second.host, { key: 'k' })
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
			expect(palette.active).toBe(fixture.options[0])
			expect(fixture.input.getAttribute('aria-activedescendant')).toBe(fixture.options[0]?.id)
			expect(fixture.recent?.hidden).toBe(true)
			expect(fixture.empty?.hidden).toBe(true)
			await userEvent.keyboard('rec{ArrowDown}')
			expect(palette.active).toBe(fixture.options[2])
			await userEvent.keyboard('{Escape}')
			expect(palette.modal.phase).toBe('hidden')
			expect(document.activeElement).toBe(fixture.opener)
			expect(palette.active).toBeUndefined()
			expect(fixture.input.hasAttribute('aria-activedescendant')).toBe(false)
			await userEvent.click(fixture.opener)
			expect(fixture.input.value).toBe('')
			expect(readListboxOptions(fixture.listbox)).toHaveLength(fixture.options.length)
			expect(palette.active).toBe(fixture.options[0])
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
			expect(palette.active).toBe(fixture.options[2])
			await waitForCondition(
				'the status sentence settles',
				() => output.textContent === '1 for rec',
			)
			await userEvent.keyboard('zz')
			expect(readListboxOptions(fixture.listbox)).toEqual([])
			expect(groups.map(({ hidden }) => hidden)).toEqual([true, true])
			expect(fixture.empty?.hidden).toBe(false)
			expect(palette.active).toBeUndefined()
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
		const palette = createVeneerPalette(fixture.host, { key: 'k', on: { select: selects.handler } })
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
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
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

	it('activates a listener option once after the modal hides on Enter, a click, and a touch tap', async () => {
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host, { key: 'k' })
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
			expect(palette.active).toBe(copies[0])
			expect(palette.choices?.count).toBe(fixture.options.length - 1 + 2)
			await userEvent.keyboard('print')
			expect(recent.hidden).toBe(true)
			expect(Array.from(recent.querySelectorAll('[role="option"]'))).toEqual(copies)
			expect(palette.choices?.count).toBe(1)
			expect(palette.active).toBe(print)
			expect(fixture.listbox.innerText).not.toMatch(/recent/iu)
			expect(fixture.listbox.innerText.match(/Print the manifest/gu)).toHaveLength(1)
			expect(readHighlightText(HIGHLIGHT_NAMES.match)).toEqual(['Print'])
			await waitForCondition(
				'the status sentence counts the source alone',
				() => output.textContent === describeListboxCount(1, 'print'),
			)
			await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}')
			expect(palette.active).toBe(print)
			expect(palette.select(requireValue(copies[1]))).toBe(false)
			expect(selects.count).toBe(2)
			await userEvent.keyboard('{Control>}a{/Control}{Backspace}')
			expect(recent.hidden).toBe(false)
			expect(palette.active).toBe(copies[0])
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
						active: palette.active?.textContent,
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
			expect(palette.choices?.expanded).toBe(true)
			await userEvent.keyboard('zzz')
			expect(recent.hidden).toBe(true)
			expect(recent.querySelectorAll('[role="option"]')).toHaveLength(1)
			expect(palette.choices?.expanded).toBe(false)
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
			expect(VENEER_PALETTE_RECENT).toBe(5)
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
			expect(palette.active).toBe(copies[0])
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
		const borrowed = renderPaletteFixture()
		const modal = createBootstrapModal(borrowed.host)
		const first = createVeneerPalette(owned.host, { key: 'k' })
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
			first.destroy()
			expect(first.modal.destroyed).toBe(true)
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
			expect(modal.destroyed).toBe(false)
			expect(modal.phase).toBe('shown')
			expect(borrowed.input.hasAttribute('role')).toBe(false)
			modal.hide()
			expect(modal.phase).toBe('hidden')
		} finally {
			first.destroy()
			second.destroy()
			modal.destroy()
			owned.root.remove()
			borrowed.root.remove()
		}
	})

	it('boots and recreates through the actual scope, factory, and shared registry', () => {
		const fixture = renderPaletteFixture()
		const scope = createVeneer(fixture.root, { plugins: [createVeneerPalettePlugin({ key: 'k' })] })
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
			expect(first.modal.destroyed).toBe(true)
			expect(fixture.input.hasAttribute('role')).toBe(false)
			const replacement = createVeneerPalette(fixture.host, { key: 'k' })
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
			const first = new VeneerPalette(fixture.host, context, modals, { key: 'k' })
			expect(() => new VeneerPalette(fixture.host, context, modals)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
			expect(context.component(fixture.host)).toBe(first)
			expect(modals.component(fixture.host)).toBe(first.modal)
			expect(first.modal.destroyed).toBe(false)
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
			key: 'k',
			on: { select: () => palette.destroy() },
		})
		try {
			fixture.opener.focus()
			await userEvent.keyboard('{Control>}k{/Control}notify{Enter}')
			expect(palette.destroyed).toBe(true)
			expect(palette.modal.destroyed).toBe(true)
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

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back palette hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderPaletteFixture()
			const host = fixture.host
			// Bootstrap dispose retains a hidden modal's reached state.
			host.style.display = 'none'
			host.setAttribute('aria-hidden', 'true')
			const modals = new engines.VeneerRegistry(document).context(
				engines.createBootstrapModalPlugin(),
			)
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerPalettePlugin(),
					(context, failure) =>
						new engines.VeneerPalette(host, context, modals, {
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
})
