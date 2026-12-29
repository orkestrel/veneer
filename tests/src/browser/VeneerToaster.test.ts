import type { VeneerRegistryInterface, VeneerToasterInterface } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import {
	createBootstrapPlugins,
	createVeneerToaster,
	createVeneerToasterPlugin,
	createBootstrapToastPlugin,
	createVeneer,
	createBootstrapModal,
	VeneerRegistry,
	describeToasterCount,
	describeDragMove,
	buildPlugin,
	createBootstrapToast,
} from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	adoptSheet,
	build,
	createKeyboardEvent,
	createPointerEvent,
	parkPointer,
	pressKeys,
	readProtocolPoint,
	releaseTouch,
	render,
	sendProtocol,
	sendTouch,
	readAccessibilityNode,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import stylesheet from '../../../dist/src/bootstrap/index.css?raw'
import partial from '../../../src/styles/composables/_toaster.scss?inline'
import 'bootstrap/dist/css/bootstrap.css'

const HELD_TOAST_ENDINGS: Readonly<
	Record<'hidden' | 'removed', (stack: VeneerToasterInterface, toast: HTMLElement) => void>
> = {
	hidden: (stack, toast) => stack.toasts.get(toast)?.hide(),
	removed: (_stack, toast) => toast.remove(),
}

describe('VeneerToaster', () => {
	it('matches every event cancelability to the stack contract', () => {
		const root = render(
			'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const events = createRecorder<readonly [Event]>()
		const stack = createVeneerToaster(host, {
			on: { admit: events.handler, release: events.handler },
		})
		try {
			const node = requireValue(stack.push({ text: 'Saved', silent: true }))
			requireValue(stack.toasts.get(node)).hide()
			expect(events.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['admit.vn.toaster', true],
				['release.vn.toaster', false],
			])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('throws TOASTER_OPTIONS for a negative or nonfinite push delay before queuing', () => {
		const root = render(
			'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			for (const delay of [-1, NaN, Infinity, -Infinity])
				expect(() => stack.push({ text: 'Invalid delay', delay })).toThrow(
					expect.objectContaining({ code: 'TOASTER_OPTIONS' }),
				)
			expect(host.querySelector('.toast')).toBeNull()
			expect(stack.toasts.size).toBe(0)
			expect(stack.push({ text: 'Persistent receipt', silent: true })).toBeDefined()
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('exposes detached toast and hold snapshots including queued entries', () => {
		const root = render(
			'<div data-vn-toaster data-vn-toaster-queued="authored"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host, { limit: 1 })
		try {
			const hold = requireValue(stack.hold)
			expect(stack.toasts.size).toBe(0)
			expect(stack.holds.size).toBe(0)
			const first = requireValue(stack.push({ text: 'First' }))
			const queued = requireValue(stack.push({ text: 'Queued' }))
			const toasts = stack.toasts
			const holds = stack.holds
			const toast = requireValue(toasts.get(first))
			const waiting = requireValue(toasts.get(queued))
			const firstHold = requireValue(holds.get(first))
			const queuedHold = requireValue(holds.get(queued))
			expect([...toasts.keys()]).toEqual([first, queued])
			expect([...holds.keys()]).toEqual([first, queued])
			expect(toast.isShown()).toBe(true)
			expect(first.classList.contains('show')).toBe(true)
			expect(waiting.isShown()).toBe(false)
			expect(queued.classList.contains('show')).toBe(false)
			expect(firstHold).not.toBe(hold)
			expect(queuedHold).not.toBe(firstHold)
			const clearedToasts = stack.toasts
			const clearedHolds = stack.holds
			if (!(clearedToasts instanceof Map) || !(clearedHolds instanceof Map))
				throw new Error('Expected map snapshots')
			clearedToasts.clear()
			clearedHolds.clear()
			expect(stack.toasts.get(first)).toBe(toast)
			expect(stack.holds.get(first)).toBe(firstHold)
			firstHold.attributes.acquire(first, 'data-export-proof')
			first.setAttribute('data-export-proof', 'held')
			toast.hide()
			expect(toast.isDisposed()).toBe(true)
			expect(first.hasAttribute('data-export-proof')).toBe(false)
			expect(stack.toasts.has(first)).toBe(false)
			expect(stack.holds.has(first)).toBe(false)
			expect(toasts.get(first)).toBe(toast)
			expect(holds.get(first)).toBe(firstHold)
			expect(waiting.isShown()).toBe(true)
			queuedHold.attributes.acquire(queued, 'data-export-proof')
			queued.setAttribute('data-export-proof', 'held')
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			stack.destroy()
			expect(stack.hold).toBe(hold)
			expect(stack.toasts.size).toBe(0)
			expect(stack.holds.size).toBe(0)
			expect(waiting.isDisposed()).toBe(true)
			expect(queued.hasAttribute('data-export-proof')).toBe(false)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('authored')
			expect([...toasts.keys()]).toEqual([first, queued])
			expect([...holds.keys()]).toEqual([first, queued])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	afterEach(async () => {
		await userEvent.hover(document.documentElement)
	})

	it.each([false, true])(
		'tracks admitted toasts through the scope and skips existing controllers: existing=%s',
		(existing) => {
			const root = render(
				'<div data-vn-toaster><div class="toast" data-bs-animation="false" data-bs-autohide="false">Port saved</div></div>',
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const node = requireValue(host.querySelector<HTMLElement>('.toast'))
			const incumbent = existing ? createBootstrapToast(node) : undefined
			const registries = createRecorder<readonly [VeneerRegistryInterface]>()
			const toasterPlugin = createVeneerToasterPlugin()
			const plugin = buildPlugin({
				name: toasterPlugin.name,
				is: toasterPlugin.is,
				create: (element, _context, registry) => {
					registries.handler(registry)
					return toasterPlugin.create(element, registry)
				},
				boot: { selector: '[data-vn-toaster]' },
			})
			const scope = createVeneer(root, { plugins: [plugin] })
			const plain = new VeneerRegistry(document)
			const stack = requireValue(plain.component(plugin, host))
			const toast = requireValue(plain.component(createBootstrapToastPlugin(), node))
			try {
				expect(toast.isShown()).toBe(!existing)
				expect(toast === incumbent).toBe(existing)
				expect(stack.toasts.has(node)).toBe(!existing)
				expect(stack.holds.has(node)).toBe(!existing)
				requireValue(registries.calls[0]?.[0]).context(plugin).release(stack)
				scope.destroy()
				expect(stack.destroyed).toBe(false)
				expect(toast.isDisposed()).toBe(!existing)
				stack.destroy()
				expect(toast.isDisposed()).toBe(!existing)
				expect(host.querySelector('output, [role="alert"]')).toBeNull()
				expect(node.className).toBe('toast')
			} finally {
				scope.destroy()
				stack.destroy()
				incumbent?.dispose()
				root.remove()
			}
		},
	)

	it.each([false, true])('unwinds failed stack setup and acquired children: late=%s', (late) => {
		const root = render(
			'<div data-vn-toaster data-vn-toaster-queued="authored"><div class="toast" data-bs-animation="false" data-bs-autohide="false">Port saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const registry = new VeneerRegistry(document)
		const failure = new Error('Stack setup failed')
		const plugin = createVeneerToasterPlugin({
			get overlay() {
				if (!late) throw failure
				return false
			},
			describe: () => {
				throw failure
			},
		})
		try {
			expect(() => plugin.create(host, registry)).toThrow(failure)
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(registry.component(createBootstrapToastPlugin(), node)).toBeUndefined()
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('authored')
			expect(host.querySelector('output, [role="alert"]')).toBeNull()
			expect(node.className).toBe('toast')
		} finally {
			attempt(() => registry.component(plugin, host)?.destroy())
			registry.component(createBootstrapToastPlugin(), node)?.dispose()
			root.remove()
		}
	})

	it.each([false, true])(
		'completes every stack cleanup after child release throws: construction=%s',
		(construction) => {
			const root = render(
				'<div data-vn-toaster data-vn-toaster-queued="authored"><div class="toast" data-bs-animation="false" data-bs-autohide="false">First receipt</div><div class="toast" data-bs-animation="false" data-bs-autohide="false">Second receipt</div></div>',
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerToasterPlugin()
			const toastPlugin = createBootstrapToastPlugin()
			const context = registry.context(plugin)
			const toasts = registry.context(toastPlugin)
			const parents = createRecorder<readonly [engines.VeneerToasterInterface]>()
			const children = createRecorder<readonly [engines.BootstrapToastInterface]>()
			const releases = createRecorder<readonly [string]>()
			const original = new Error('Count description failed')
			const cleanup = new Error('Child release failed')
			const later = new Error('Later child release failed')
			try {
				const result = attempt(
					() =>
						new engines.VeneerToaster(
							host,
							{
								...context,
								own: (component) => {
									context.own(component)
									parents.handler(component)
								},
								release: (component) => {
									context.release(component)
									releases.handler('parent')
								},
							},
							{
								...toasts,
								own: (component) => {
									toasts.own(component)
									children.handler(component)
								},
								release: (component) => {
									toasts.release(component)
									releases.handler('child')
									throw component.element.textContent === 'First receipt' ? cleanup : later
								},
							},
							{
								describe: (count) => {
									if (construction) throw original
									return describeToasterCount(count)
								},
							},
						),
				)
				expect(result.success).toBe(!construction)
				const released = construction
					? result
					: attempt(() => requireValue(parents.calls[0]?.[0]).destroy())
				expect(released.success).toBe(false)
				expect(released.success ? undefined : released.error).toBe(
					construction ? original : cleanup,
				)
				expect(children.count).toBe(2)
				expect(children.calls.map(([component]) => component.isDisposed())).toEqual([true, true])
				expect(releases.calls).toEqual([['child'], ['child'], ['parent']])
				expect(registry.component(plugin, host)).toBeUndefined()
				for (const [child] of children.calls)
					expect(registry.component(toastPlugin, child.element)).toBeUndefined()
				expect(host.getAttribute('data-vn-toaster-queued')).toBe('authored')
				expect(host.querySelector('output, [role="alert"]')).toBeNull()
				expect(Array.from(host.children, (node) => node.className)).toEqual(['toast', 'toast'])
				const fresh = new engines.VeneerToaster(host, context, toasts)
				try {
					expect(fresh.toasts.size).toBe(2)
				} finally {
					fresh.destroy()
				}
			} finally {
				for (const [parent] of parents.calls) {
					attempt(() => parent.destroy())
					context.release(parent)
				}
				for (const [child] of children.calls) {
					attempt(() => child.dispose())
					toasts.release(child)
				}
				root.remove()
			}
		},
	)

	it('dispatches markup admission and child show before construction returns', () => {
		const root = render(
			'<div data-vn-toaster><div class="toast" data-bs-animation="false" data-bs-autohide="false">Saved receipt</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const events = createRecorder<readonly [string]>()
		const lifetime = new AbortController()
		const settings = { signal: lifetime.signal }
		host.addEventListener('show.bs.toast', () => events.handler('show'), settings)
		host.addEventListener('shown.bs.toast', () => events.handler('shown'), settings)
		const stack = createVeneerToaster(host, { on: { admit: () => events.handler('admit') } })
		try {
			expect(events.calls).toEqual([['admit'], ['show'], ['shown']])
		} finally {
			stack.destroy()
			lifetime.abort()
			root.remove()
		}
	})

	it('releases scoped toasts on dismissal and preserves a caller replacement through parent teardown', () => {
		const root = render(
			'<div data-vn-toaster><div class="toast" data-bs-animation="false" data-bs-autohide="false">Port saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const plugin = createVeneerToasterPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		const stack = requireValue(registry.component(plugin, host))
		const toastPlugin = createBootstrapToastPlugin()
		const toast = requireValue(registry.component(toastPlugin, node))
		try {
			toast.hide()
			expect(toast.isDisposed()).toBe(true)
			expect(registry.component(toastPlugin, node)).toBeUndefined()
			const replacement = createBootstrapToast(node, { animation: false })
			stack.destroy()
			scope.destroy()
			expect(replacement.isDisposed()).toBe(false)
			expect(registry.component(toastPlugin, node)).toBe(replacement)
			replacement.show()
			expect(replacement.isShown()).toBe(true)
			replacement.dispose()
		} finally {
			scope.destroy()
			stack.destroy()
			registry.component(toastPlugin, node)?.dispose()
			root.remove()
		}
	})

	it('describes counts and single and grouped positions through the exported English defaults', () => {
		expect(describeToasterCount(0)).toBe('')
		expect(describeToasterCount(3)).toBe('3 more')
		expect(describeDragMove()).toBe('Sort status')
		expect(describeDragMove({ count: 1, position: 2, total: 4, label: '' })).toBe(
			'Moved to position 2 of 4',
		)
		expect(describeDragMove({ count: 2, position: 1, total: 4, label: 'Packing' })).toBe(
			'Moved to Packing, 2 items, positions 1–2 of 4',
		)
	})

	it('rebuilds from the factory options alone, dropping the scope plugin limit', () => {
		const root = render(
			'<div data-vn-toaster><div class="toast" data-bs-animation="false">First</div><div class="toast" data-bs-animation="false">Second</div><div class="toast" data-bs-animation="false">Third</div><div class="toast" data-bs-animation="false">Fourth</div><p data-vn-toaster-more></p></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const plugin = createVeneerToasterPlugin({ limit: 4, delay: 10000 })
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			const built = requireValue(new VeneerRegistry(document).component(plugin, host))
			expect(host.querySelectorAll('.toast.show')).toHaveLength(4)
			const rebuilt = createVeneerToaster(host, { delay: 10000 })
			expect(rebuilt).not.toBe(built)
			expect(host.querySelectorAll('.toast.show')).toHaveLength(3)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('lays the host limit over the plugin limit and a factory limit over the host limit', () => {
		const toasts =
			'<div class="toast" data-bs-animation="false">First</div><div class="toast" data-bs-animation="false">Second</div><div class="toast" data-bs-animation="false">Third</div><p data-vn-toaster-more></p>'
		const root = render(
			`<div data-vn-toaster data-vn-limit="1">${toasts}</div><div data-vn-toaster>${toasts}</div>`,
		)
		const outside = render(`<div data-vn-toaster data-vn-limit="1">${toasts}</div>`)
		document.body.append(root)
		const [declared, bare] = Array.from(root.querySelectorAll<HTMLElement>('[data-vn-toaster]'))
		const factory = requireValue(outside.querySelector<HTMLElement>('[data-vn-toaster]'))
		const scope = createVeneer(root, {
			plugins: [createVeneerToasterPlugin({ limit: 5, delay: 10000 })],
		})
		const stack = createVeneerToaster(factory, { limit: 2, delay: 10000 })
		try {
			expect(requireValue(declared).querySelectorAll('.toast.show')).toHaveLength(1)
			expect(requireValue(bare).querySelectorAll('.toast.show')).toHaveLength(3)
			expect(factory.querySelectorAll('.toast.show')).toHaveLength(2)
		} finally {
			stack.destroy()
			scope.destroy()
			root.remove()
			outside.remove()
		}
	})

	it('adopts a bounded stack, counts waiting toasts, and keeps authored nodes on release', async () => {
		const host = requireValue(
			render(
				'<div data-vn-toaster data-vn-limit="1"><div class="toast" data-bs-animation="false">First</div><div class="toast" data-bs-animation="false">Second</div><p data-vn-toaster-more></p></div>',
			).querySelector<HTMLElement>('[data-vn-toaster]'),
		)
		document.body.append(host)
		const stack = createVeneerToaster(host, { delay: 10000 })
		try {
			expect(host.querySelectorAll('.toast.show')).toHaveLength(1)
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('1')
			expect(host.querySelector('[data-vn-toaster-more]')?.textContent).toBe('1 more')
			const first = requireValue(host.querySelector<HTMLElement>('.toast'))
			requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), first),
			).hide()
			expect(first.parentElement).toBe(host)
			expect(host.querySelector('.toast.show')?.textContent).toBe('Second')
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('0')
			await waitForDelay(30)
		} finally {
			stack.destroy()
			host.remove()
		}
	})

	it('mounts live channels before filling, clears before an identical repeat, and keeps silent and alert policy', async () => {
		const host = requireValue(
			render(
				'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false"><div class="toast-body" data-vn-toast-text></div><button data-bs-dismiss="toast">Close</button></div></template></div>',
			).querySelector<HTMLElement>('[data-vn-toaster]'),
		)
		document.body.append(host)
		const stack = createVeneerToaster(host, { limit: 5, delay: 40 })
		try {
			const polite = requireValue(host.querySelector('output'))
			const alert = requireValue(host.querySelector('[role="alert"]'))
			expect(polite.textContent).toBe('')
			expect((await readAccessibilityNode(polite)).role).toBe('status')
			expect((await readAccessibilityNode(alert)).role).toBe('alert')
			const texts = createRecorder<readonly [string]>()
			const observer = new MutationObserver((records) => {
				for (const { addedNodes } of records) texts.handler(addedNodes[0]?.textContent ?? '')
			})
			for (const region of [polite, alert]) observer.observe(region, { childList: true })
			stack.push({ text: 'Saved' })
			stack.push({ text: 'Saved' })
			await waitForCondition('the repeat clears', () => texts.count === 4)
			expect(texts.calls).toStrictEqual([['Saved'], [''], ['Saved'], ['']])
			stack.push({ text: 'Quiet', silent: true })
			const warning = requireValue(stack.push({ text: 'Failure', severity: 'alert' }))
			await waitForCondition('the alert clears', () => texts.count === 6)
			observer.disconnect()
			expect(texts.calls.slice(4)).toStrictEqual([['Failure'], ['']])
			expect(warning.classList.contains('show')).toBe(true)
			requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), warning),
			).hide()
			expect(warning.isConnected).toBe(false)
		} finally {
			stack.destroy()
			host.remove()
		}
	})

	it('keeps a toast that holds a control past its delay and destroys it after its renderer removes it', async () => {
		const host = requireValue(
			render(
				'<div data-vn-toaster><div class="toast" data-bs-animation="false"><button>Undo</button></div></div>',
			).querySelector<HTMLElement>('[data-vn-toaster]'),
		)
		document.body.append(host)
		const stack = createVeneerToaster(host, { delay: 20 })
		try {
			expect(host.querySelectorAll('.toast.show')).toHaveLength(1)
			const node = requireValue(host.querySelector<HTMLElement>('.toast.show'))
			const toast = requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), node),
			)
			await waitForDelay(60)
			expect(toast.isShown()).toBe(true)
			node.remove()
			await expect.poll(() => toast.isDisposed()).toBe(true)
		} finally {
			stack.destroy()
			host.remove()
		}
	})

	it('holds admission under an open modal and resumes after it releases aria-modal', async () => {
		const root = render(
			'<div><div data-vn-toaster><div class="toast" data-bs-animation="false">Waiting</div></div><div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Dialog</div></div></div></div>',
		)
		document.body.append(root)
		const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('.modal')))
		modal.show()
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host, { overlay: true, delay: 10000 })
		try {
			expect(host.querySelector('.show')).toBeNull()
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('1')
			modal.hide()
			await expect.poll(() => host.querySelectorAll('.toast.show').length).toBe(1)
		} finally {
			stack.destroy()
			modal.dispose()
			root.remove()
		}
	})

	it('holds every timer until both pointer and keyboard leave the stack', async () => {
		const root = render(
			'<button>Outside</button><div data-vn-toaster><div class="toast" data-bs-animation="false"><div class="toast-body">First</div><button data-bs-dismiss="toast">Close first</button></div><div class="toast" data-bs-animation="false"><div class="toast-body">Second</div><button data-bs-dismiss="toast">Close second</button></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const outside = requireValue(root.querySelector<HTMLElement>('button'))
		await userEvent.click(outside)
		const stack = createVeneerToaster(host, { delay: 500 })
		try {
			await userEvent.hover(requireValue(host.querySelector('button')))
			await userEvent.tab()
			expect(host.contains(document.activeElement)).toBe(true)
			await waitForDelay(600)
			expect(host.querySelectorAll('.show')).toHaveLength(2)
			await userEvent.hover(outside)
			await waitForDelay(600)
			expect(host.querySelectorAll('.show')).toHaveLength(2)
			await userEvent.click(outside)
			await expect.poll(() => host.querySelectorAll('.show').length, { timeout: 1500 }).toBe(0)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it.each(['hidden', 'removed'] as const)(
		'resumes the other timers after the toast under the pointer is %s',
		async (ending) => {
			const root = render(
				'<button>Outside</button><div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template><div class="toast" data-bs-animation="false" data-bs-delay="800" data-bs-autohide="true">Saved</div></div>',
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const other = requireValue(host.querySelector('.toast'))
			const stack = createVeneerToaster(host)
			const held = requireValue(stack.push({ text: 'Sent' }))
			try {
				await userEvent.hover(held)
				await waitForDelay(900)
				expect(other.classList.contains('show')).toBe(true)
				HELD_TOAST_ENDINGS[ending](stack, held)
				expect(held.isConnected).toBe(false)
				await expect.poll(() => other.classList.contains('show'), { timeout: 2000 }).toBe(false)
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	it('boots before first use, cancels admission once, emits release, and adopts later renderer nodes', async () => {
		const root = render(
			'<div data-vn-toaster data-vn-limit="1"><div class="toast show" data-bs-animation="false">Refused</div><div class="toast" data-bs-animation="false">Accepted</div><p data-vn-toaster-more></p></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const admitted: string[] = []
		const released: HTMLElement[] = []
		const scope = createVeneer(root, {
			plugins: [
				createVeneerToasterPlugin({
					delay: 10000,
					on: {
						admit: (event) => {
							admitted.push(event.detail.toast.textContent ?? '')
							if (event.detail.toast.textContent === 'Refused') event.preventDefault()
						},
						release: (event) => {
							expect(event.cancelable).toBe(false)
							released.push(event.detail.toast)
						},
					},
				}),
			],
		})
		try {
			expect(host.querySelector('output')).not.toBeNull()
			expect(admitted).toEqual(['Refused', 'Accepted'])
			expect(host.querySelectorAll('.show')).toHaveLength(1)
			expect(host.firstElementChild?.classList.contains('show')).toBe(false)
			const accepted = requireValue(host.querySelector<HTMLElement>('.show'))
			const later = document.createElement('div')
			later.className = 'toast'
			later.setAttribute('data-bs-animation', 'false')
			later.textContent = 'Later'
			host.append(later)
			await expect.poll(() => host.getAttribute('data-vn-toaster-queued')).toBe('1')
			expect(admitted).toEqual(['Refused', 'Accepted'])
			requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), accepted),
			).hide()
			expect(released).toEqual([accepted])
			expect(later.classList.contains('show')).toBe(true)
			expect(host.contains(accepted)).toBe(true)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('restores authored classes and count, but no show of a refused or released toast, removes clones and channels, and moves no focus on push or destroy', async () => {
		const root = render(
			'<button>Keep focus</button><div data-vn-toaster data-vn-toaster-queued="authored" data-vn-limit="1"><div class="toast show" data-bs-animation="false">Refused</div><div class="toast show" data-bs-animation="false">Released</div><div class="toast show" data-bs-animation="false">Authored</div><template data-vn-toast><div class="toast" data-bs-animation="false"><div class="toast-body" data-vn-toast-text></div></div></template><p data-vn-toaster-more><i>None</i></p></div>',
		)
		document.body.append(root)
		const focus = requireValue(root.querySelector<HTMLElement>('button'))
		await userEvent.click(focus)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const authored = requireValue(host.querySelector('.toast:nth-child(3)'))
		const released = requireValue(host.querySelector<HTMLElement>('.toast:nth-child(2)'))
		const before = document.importNode(host, true)
		for (const toast of before.querySelectorAll('.toast:nth-child(-n + 2)'))
			toast.classList.remove('show')
		// The first toast that asks to show is the refused one.
		host.addEventListener('admit.vn.toaster', (event) => event.preventDefault(), { once: true })
		const stack = createVeneerToaster(host, { delay: 10000 })
		stack.toasts.get(released)?.hide()
		const clone = requireValue(stack.push({ text: '<b>Plain text</b>' }))
		stack.push({ text: 'Urgent', severity: 'alert' })
		expect(clone.querySelector('b')).toBeNull()
		expect(host.querySelector('[data-vn-toaster-more]')?.textContent).toBe('1 more')
		expect(document.activeElement).toBe(focus)
		stack.destroy()
		stack.destroy()
		await waitForDelay(30)
		expect(document.activeElement).toBe(focus)
		expect(authored.parentElement).toBe(host)
		expect(authored.className).toBe('toast show')
		expect(clone.parentElement).toBeNull()
		expect(host.querySelector('output, [role="alert"]')).toBeNull()
		expect(host.getAttribute('data-vn-toaster-queued')).toBe('authored')
		expect(host.isEqualNode(before)).toBe(true)
		expect(stack.push({ text: 'Late' })).toBeUndefined()
		root.remove()
	})

	it('validates capacity and explicit delays before owning a stack or cloning a toast', () => {
		const host = document.createElement('div')
		const refusal = expect.objectContaining({ code: 'TOASTER_OPTIONS' })
		for (const limit of [0, -1, NaN, Infinity, 1.5])
			expect(() => createVeneerToaster(host, { limit })).toThrow(refusal)
		for (const delay of [-1, NaN, Infinity])
			expect(() => createVeneerToaster(host, { delay })).toThrow(refusal)
		for (const shortcut of ['', 'F6', 'jk', '?'])
			expect(() => createVeneerToaster(host, { shortcut })).toThrow(refusal)
		expect(host.children).toHaveLength(0)
		for (const shortcut of ['j', 'J', '7'])
			expect(() => createVeneerToaster(host, { shortcut }).destroy()).not.toThrow()
		const stack = createVeneerToaster(host)
		for (const delay of [-1, NaN, Infinity])
			expect(() => stack.push({ text: 'Late', delay })).toThrow(refusal)
		stack.destroy()
		expect(stack.push({ text: 'No stack' })).toBeUndefined()
	})

	it('refuses hooks of another form with TOASTER_OPTIONS and leaves the host as it was', () => {
		const host = document.createElement('div')
		for (const on of ['admit', { admitted: createRecorder().handler }, { admit: 'none' }])
			expect(() => Reflect.apply(createVeneerToaster, undefined, [host, { on }])).toThrow(
				expect.objectContaining({ code: 'TOASTER_OPTIONS' }),
			)
		expect(host.outerHTML).toBe('<div></div>')
	})

	it('stops synchronous admission safely when a hook destroys the stack', () => {
		const host = requireValue(
			render(
				'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false"><div data-vn-toast-text></div></div></template></div>',
			).querySelector<HTMLElement>('[data-vn-toaster]'),
		)
		document.body.append(host)
		const stack = createVeneerToaster(host)
		host.addEventListener('admit.vn.toaster', () => stack.destroy(), { once: true })
		stack.push({ text: 'Destroyed' })
		expect(stack.destroyed).toBe(true)
		expect(host.querySelector('.toast')).toBeNull()
		host.remove()
	})

	it('keeps overlay holding opt-in and honors explicit automatic dismissal for alerts', async () => {
		const root = render(
			'<div data-vn-toaster><div class="toast" data-bs-animation="false" data-vn-severity="alert" data-bs-autohide="true" data-bs-delay="50">Expiring alert</div></div><div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">Dialog</div></div></div>',
		)
		document.body.append(root)
		const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('.modal')))
		modal.show()
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			expect(host.querySelectorAll('.show')).toHaveLength(1)
			await expect.poll(() => host.querySelectorAll('.show').length).toBe(0)
		} finally {
			stack.destroy()
			modal.dispose()
			root.remove()
		}
	})

	it('inherits reduced motion while releasing a template clone after its real transition', async () => {
		await sendProtocol('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
		})
		const host = requireValue(
			render(
				'<div data-vn-toaster><template data-vn-toast><div class="toast"><div class="toast-body" data-vn-toast-text></div></div></template></div>',
			).querySelector<HTMLElement>('[data-vn-toaster]'),
		)
		document.body.append(host)
		const stack = createVeneerToaster(host, { delay: 10000 })
		try {
			const clone = requireValue(stack.push({ text: 'Saved' }))
			const toast = requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), clone),
			)
			await expect.poll(() => toast.phase).toBe('shown')
			expect(getComputedStyle(clone).transitionDuration).toBe('0s')
			toast.hide()
			await expect.poll(() => clone.isConnected).toBe(false)
		} finally {
			stack.destroy()
			host.remove()
			await sendProtocol('Emulation.setEmulatedMedia', { features: [] })
		}
	})
	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back toaster hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const root = render('<div data-vn-toaster></div>')
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const toasts = new engines.VeneerRegistry(document).context(
				engines.createBootstrapToastPlugin(),
			)
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerToasterPlugin(),
					(context, failure) =>
						new engines.VeneerToaster(host, context, toasts, {
							on: {
								get admit() {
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
				root.remove()
			}
		},
	)

	it.each([
		['', 5000],
		[' 500 ', 500],
		['5e3', 5000],
		['0x10', 5000],
		['true', 5000],
		['abc', 5000],
	] as const)(
		'schedules the Bootstrap toast delay for data-bs-delay=%j: %i',
		async (attribute, expected) => {
			const markup = `<div class="toast" data-bs-animation="false" data-bs-autohide="true" data-bs-delay="${attribute}">Delay</div>`
			const oracleRoot = render(markup)
			const toasterRoot = render(
				`<div data-vn-toaster>${markup.replace('class="toast"', 'class="toast" data-vn-silent')}</div>`,
			)
			document.body.append(oracleRoot, toasterRoot)
			const oracle = createBootstrapToast(
				requireValue(oracleRoot.querySelector<HTMLElement>('.toast')),
			)
			const host = requireValue(toasterRoot.querySelector<HTMLElement>('[data-vn-toaster]'))
			const original = window.setTimeout
			const delays = createRecorder<readonly [number | undefined]>()
			Reflect.set(window, 'setTimeout', (handler: () => void, delay?: number) => {
				delays.handler(delay)
				return original.call(window, handler, delay)
			})
			try {
				oracle.show()
				const bootstrap = delays.calls.map(([delay]) => delay)
				delays.clear()
				const stack = createVeneerToaster(host, { delay: 10000 })
				try {
					await Promise.resolve()
					expect(bootstrap).toEqual([expected])
					expect(delays.calls.map(([delay]) => delay)).toEqual(bootstrap)
				} finally {
					stack.destroy()
				}
			} finally {
				Reflect.set(window, 'setTimeout', original)
				oracle.dispose()
				oracleRoot.remove()
				toasterRoot.remove()
			}
		},
	)

	it.each(
		(
			[
				{ name: 'the first of two', count: 2, closed: 0, origin: 'kept', target: 'following' },
				{ name: 'the middle of three', count: 3, closed: 1, origin: 'kept', target: 'following' },
				{ name: 'the last of two', count: 2, closed: 1, origin: 'kept', target: 'preceding' },
				{ name: 'one toast entered by Tab', count: 1, closed: 0, origin: 'kept', target: 'origin' },
				{
					name: 'one toast whose origin is gone',
					count: 1,
					closed: 0,
					origin: 'gone',
					target: 'host',
				},
				{
					name: 'one toast whose origin is disabled',
					count: 1,
					closed: 0,
					origin: 'disabled',
					target: 'host',
				},
				{
					name: 'one toast entered from the body',
					count: 1,
					closed: 0,
					origin: 'body',
					target: 'host',
				},
			] as const
		).flatMap((row) => [false, true].map((pushed) => ({ ...row, pushed }))),
	)(
		'hands focus off when Enter closes $name: pushed=$pushed',
		async ({ count, closed, origin, target, pushed }) => {
			const toast =
				'<div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text>Receipt</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><p>Before</p><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast.repeat(count)}</div>`,
			)
			const button = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const plugin = createVeneerToasterPlugin()
			const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
			const lifetime = new AbortController()
			try {
				const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
				const toasts = pushed
					? Array.from({ length: count }, () =>
							requireValue(stack.push({ text: 'Receipt', silent: true })),
						)
					: Array.from(host.querySelectorAll<HTMLElement>(':scope > .toast'))
				const closes = toasts.map((node) => requireValue(node.querySelector('button')))
				const readings = createRecorder<readonly [Element | null]>()
				host.addEventListener(
					'release.vn.toaster',
					() => readings.handler(document.activeElement),
					{
						signal: lifetime.signal,
					},
				)
				await userEvent.click(button)
				await pressKeys('{Tab}')
				// Entry from the body follows an entry from the origin, so a stale origin cannot answer.
				const detours = origin === 'body' ? [requireValue(root.querySelector('p'))] : []
				for (const detour of detours) {
					await userEvent.click(detour)
					await userEvent.tab()
				}
				for (const _ of closes.slice(0, closed)) await pressKeys('{Tab}')
				const removed = origin === 'gone' ? button : undefined
				removed?.remove()
				button.disabled = origin === 'disabled'
				expect(document.activeElement).toBe(closes[closed])
				await pressKeys('{Enter}')
				const expected = {
					following: closes[closed + 1],
					preceding: closes[closed - 1],
					origin: button,
					host,
				}[target]
				expect(readings.calls.map(([element]) => element === expected)).toEqual([true])
				await waitForFrame()
				expect(document.activeElement).toBe(expected)
				expect(stack.toasts.has(requireValue(toasts[closed]))).toBe(false)
				expect(requireValue(toasts[closed]).isConnected).toBe(!pushed)
				expect(host.getAttribute('tabindex')).toBe(target === 'host' ? '-1' : null)
				scope.destroy()
				expect(host.hasAttribute('tabindex')).toBe(false)
			} finally {
				lifetime.abort()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each([undefined, '0'] as const)(
		'gives a host without tabindex the fallback tabindex -1 and restores it on destroy: authored=%s',
		async (authored) => {
			const root = render(
				`<p>Before</p><div data-vn-toaster${authored === undefined ? '' : ` tabindex="${authored}"`}><div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body">Saved</div><button type="button" data-bs-dismiss="toast">Close</button></div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const close = requireValue(host.querySelector('button'))
			const scope = createVeneer(root, {
				plugins: [createVeneerToasterPlugin(), createBootstrapToastPlugin()],
			})
			try {
				await userEvent.click(requireValue(root.querySelector('p')))
				await userEvent.tab()
				// A host with an authored tabindex is a Tab stop of its own before its toast.
				for (const _ of authored === undefined ? [] : [authored]) await pressKeys('{Tab}')
				expect(document.activeElement).toBe(close)
				await pressKeys('{Enter}')
				expect(document.activeElement).toBe(host)
				expect(host.getAttribute('tabindex')).toBe(authored ?? '-1')
				scope.destroy()
				expect(host.getAttribute('tabindex')).toBe(authored ?? null)
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'moves no focus when a toast that did not hold focus hides by its timer: pushed=%s',
		async (pushed) => {
			const toast =
				'<div class="toast" data-bs-animation="false" data-bs-autohide="true" data-bs-delay="40"><div class="toast-body" data-vn-toast-text>Saved</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<p>Before</p><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			await userEvent.click(requireValue(root.querySelector('p')))
			const plugin = createVeneerToasterPlugin()
			const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
			try {
				const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
				const node = pushed
					? requireValue(stack.push({ text: 'Saved', silent: true, delay: 40 }))
					: requireValue(host.querySelector<HTMLElement>('.toast'))
				expect(document.activeElement).toBe(document.body)
				await expect.poll(() => stack.toasts.has(node)).toBe(false)
				await waitForFrame()
				expect(document.activeElement).toBe(document.body)
				expect(host.hasAttribute('tabindex')).toBe(false)
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('moves no focus when the person moves it elsewhere during an animated hide', async () => {
		const root = render(
			'<button type="button">Elsewhere</button><div data-vn-toaster><div class="toast" data-bs-autohide="false"><div class="toast-body">Saved</div><button type="button" data-bs-dismiss="toast">Close</button></div></div><button type="button">Origin</button>',
		)
		const [elsewhere, close, origin] = Array.from(root.querySelectorAll('button'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const plugin = createVeneerToasterPlugin()
		const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
		try {
			const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
			const toast = requireValue(stack.toasts.get(node))
			await expect.poll(() => toast.phase).toBe('shown')
			// A long fade holds the hide open while the person moves on.
			node.style.transitionDuration = '1s'
			await userEvent.click(requireValue(origin))
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(close)
			await pressKeys('{Enter}')
			expect(toast.phase).toBe('hiding')
			await pressKeys('{Shift>}{Tab}{/Shift}')
			expect(document.activeElement).toBe(elsewhere)
			await expect.poll(() => stack.toasts.has(node), { timeout: 3000 }).toBe(false)
			await waitForFrame()
			expect(document.activeElement).toBe(elsewhere)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'hides the focused toast on Escape, keeps the key in the stack, and hands focus off: pushed=%s',
		async (pushed) => {
			const toast =
				'<div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text>Receipt</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast.repeat(2)}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const keys = createRecorder<readonly [string]>()
			const lifetime = new AbortController()
			root.addEventListener(
				'keydown',
				(event) => {
					if (event.key === 'Escape') keys.handler(event.key)
				},
				{ signal: lifetime.signal },
			)
			const stack = createVeneerToaster(host)
			try {
				const toasts = pushed
					? Array.from({ length: 2 }, () =>
							requireValue(stack.push({ text: 'Receipt', silent: true })),
						)
					: Array.from(host.querySelectorAll<HTMLElement>(':scope > .toast'))
				const [first, second] = toasts.map((node) => requireValue(node.querySelector('button')))
				await userEvent.click(requireValue(root.querySelector('button')))
				// Control: Escape outside the stack reaches the root.
				await pressKeys('{Escape}')
				expect(keys.calls).toEqual([['Escape']])
				keys.clear()
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(first)
				await pressKeys('{Escape}')
				expect(stack.toasts.has(requireValue(toasts[0]))).toBe(false)
				expect(document.activeElement).toBe(second)
				expect(keys.calls).toEqual([])
			} finally {
				lifetime.abort()
				stack.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'keeps the toast and focus in place when a hide veto refuses Escape: pushed=%s',
		async (pushed) => {
			const toast =
				'<div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text>Receipt</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast.repeat(2)}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const keys = createRecorder<readonly [string]>()
			const releases = createRecorder<readonly [Event]>()
			const lifetime = new AbortController()
			const veto = new AbortController()
			root.addEventListener(
				'keydown',
				(event) => {
					if (event.key === 'Escape') keys.handler(event.key)
				},
				{ signal: lifetime.signal },
			)
			const stack = createVeneerToaster(host)
			host.addEventListener('release.vn.toaster', releases.handler, { signal: lifetime.signal })
			host.addEventListener('hide.bs.toast', (event) => event.preventDefault(), {
				signal: veto.signal,
			})
			try {
				const toasts = pushed
					? Array.from({ length: 2 }, () =>
							requireValue(stack.push({ text: 'Receipt', silent: true })),
						)
					: Array.from(host.querySelectorAll<HTMLElement>(':scope > .toast'))
				const [first, second] = toasts.map((node) => requireValue(node.querySelector('button')))
				const controller = requireValue(stack.toasts.get(requireValue(toasts[0])))
				await userEvent.click(requireValue(root.querySelector('button')))
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(first)
				await pressKeys('{Escape}')
				await waitForFrame()
				expect(document.activeElement).toBe(first)
				expect(controller.isShown()).toBe(true)
				expect(releases.count).toBe(0)
				expect(keys.calls).toEqual([])
				// Control: once the veto lifts, the same key hides the toast and hands focus off.
				veto.abort()
				await pressKeys('{Escape}')
				expect(releases.count).toBe(1)
				expect(document.activeElement).toBe(second)
			} finally {
				veto.abort()
				lifetime.abort()
				stack.destroy()
				root.remove()
			}
		},
	)

	it.each([
		['data-bs-delay="700" data-bs-autohide=""', false, [700], 'TypeError'],
		['data-bs-delay="700" data-bs-autohide=""', true, [700], 'TypeError'],
		['data-bs-delay="700" data-bs-autohide=" false "', false, [], []],
		['data-bs-delay="700" data-bs-autohide=" false "', true, [], []],
		['data-bs-delay="700" data-bs-autohide=" true "', false, [700], [700]],
		['data-bs-delay="700" data-bs-autohide=" true "', true, [700], [700]],
		['data-bs-delay="700" data-bs-autohide="false"', false, [], []],
		['data-bs-delay="700" data-bs-autohide="false"', true, [], []],
		['data-bs-delay="700" data-bs-autohide="true"', false, [700], [700]],
		['data-bs-delay="700" data-bs-autohide="true"', true, [700], [700]],
		[`data-bs-delay="700" data-bs-config='{"autohide":false}'`, false, [], []],
		[`data-bs-delay="700" data-bs-config='{"autohide":false}'`, true, [], []],
		[`data-bs-delay="700" data-bs-config='{"autohide":true}'`, false, [700], [700]],
		[`data-bs-delay="700" data-bs-config='{"autohide":true}'`, true, [700], [700]],
		['data-bs-delay="-1"', false, [-1], [-1]],
		['data-bs-delay="1e999"', false, [Infinity], [Infinity]],
	] as const)(
		"schedules Bootstrap's toast timer for %s: interactive=%s",
		async (attributes, interactive, expected, bootstrap) => {
			const markup = `<div class="toast" data-bs-animation="false" ${attributes}>${interactive ? '<button type="button">Undo</button>' : ''}Timer</div>`
			const oracle = await lifecycle.createOracle({ plugin: 'Toast', markup })
			const engineRoot = render(markup)
			const toasterRoot = render(
				`<div data-vn-toaster>${markup.replace('class="toast"', 'class="toast" data-vn-silent')}</div>`,
			)
			const host = requireValue(toasterRoot.querySelector<HTMLElement>('[data-vn-toaster]'))
			const engine = createBootstrapToast(
				requireValue(engineRoot.querySelector<HTMLElement>('.toast')),
			)
			const delays = createRecorder<readonly [number | undefined]>()
			const timers = [window, oracle.window].map((realm) => ({ realm, original: realm.setTimeout }))
			for (const { realm, original } of timers)
				Reflect.set(realm, 'setTimeout', (handler: () => void, delay?: number) => {
					delays.handler(delay)
					return original.call(realm, handler, delay)
				})
			try {
				// Bootstrap's own configuration check refuses an empty autohide, so that row reads the refusal.
				const shown = attempt(() =>
					oracle.construct(requireValue(oracle.root.querySelector('.toast')), 'Toast').call('show'),
				)
				const native = shown.success
					? delays.calls.map(([delay]) => delay)
					: String(shown.error).split(':')[0]
				delays.clear()
				engine.show()
				const resolved = delays.calls.map(([delay]) => delay)
				delays.clear()
				const stack = createVeneerToaster(host)
				const toaster = delays.calls.map(([delay]) => delay)
				for (const { realm, original } of timers) Reflect.set(realm, 'setTimeout', original)
				stack.destroy()
				expect(native).toEqual(bootstrap)
				expect(resolved).toEqual(expected)
				expect(toaster).toEqual(expected)
			} finally {
				for (const { realm, original } of timers) Reflect.set(realm, 'setTimeout', original)
				engine.dispose()
				oracle.destroy()
				engineRoot.remove()
				toasterRoot.remove()
			}
		},
	)

	it.each([false, true])(
		'hands focus off by the record made when the hide began after focus leaves for the body before hidden: pushed=%s',
		async (pushed) => {
			const toast =
				'<div class="toast" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text>Receipt</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast}</div>`,
			)
			const origin = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const plugin = createVeneerToasterPlugin()
			const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
			const lifetime = new AbortController()
			try {
				const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
				const node = pushed
					? requireValue(stack.push({ text: 'Receipt', silent: true }))
					: requireValue(host.querySelector<HTMLElement>('.toast'))
				const close = requireValue(node.querySelector('button'))
				const controller = requireValue(stack.toasts.get(node))
				await expect.poll(() => controller.phase).toBe('shown')
				const departures = createRecorder<readonly [Element | null]>()
				const readings = createRecorder<readonly [Element | null]>()
				// Queued after the stack's own listener, this one sends focus to the body once the hide has
				// begun, as a press on blank page space would, and the fade holds `hidden` until later.
				host.addEventListener(
					'hide.bs.toast',
					() => {
						departures.handler(document.activeElement)
						if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
					},
					{ signal: lifetime.signal, once: true },
				)
				host.addEventListener(
					'release.vn.toaster',
					() => readings.handler(document.activeElement),
					{
						signal: lifetime.signal,
					},
				)
				await userEvent.click(origin)
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(close)
				await pressKeys('{Enter}')
				expect(departures.calls.map(([element]) => element === close)).toEqual([true])
				expect(controller.phase).toBe('hiding')
				expect(document.activeElement).toBe(document.body)
				expect(readings.count).toBe(0)
				await expect.poll(() => readings.count, { timeout: 3000 }).toBe(1)
				expect(readings.calls.map(([element]) => element === origin)).toEqual([true])
				await waitForFrame()
				expect(document.activeElement).toBe(origin)
			} finally {
				lifetime.abort()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'leaves the toast, focus, and the key alone for an Escape that is composing or already prevented: pushed=%s',
		async (pushed) => {
			const toast =
				'<div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text>Receipt</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast}</div>`,
			)
			const origin = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const reached = createRecorder<readonly [boolean]>()
			const lifetime = new AbortController()
			root.addEventListener(
				'keydown',
				(event) => {
					if (event.key === 'Escape') reached.handler(event.defaultPrevented)
				},
				{ signal: lifetime.signal },
			)
			const stack = createVeneerToaster(host)
			try {
				const node = pushed
					? requireValue(stack.push({ text: 'Receipt', silent: true }))
					: requireValue(host.querySelector<HTMLElement>('.toast'))
				const close = requireValue(node.querySelector('button'))
				const controller = requireValue(stack.toasts.get(node))
				await userEvent.click(origin)
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(close)
				// A real key cannot carry an input method's composition, so these keys are dispatched.
				close.dispatchEvent(
					new KeyboardEvent('keydown', {
						key: 'Escape',
						isComposing: true,
						bubbles: true,
						cancelable: true,
					}),
				)
				expect(controller.isShown()).toBe(true)
				expect(document.activeElement).toBe(close)
				expect(reached.calls).toEqual([[false]])
				close.addEventListener('keydown', (event) => event.preventDefault(), {
					once: true,
					signal: lifetime.signal,
				})
				close.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
				)
				expect(controller.isShown()).toBe(true)
				expect(document.activeElement).toBe(close)
				expect(reached.calls).toEqual([[false], [true]])
				// Control: the same dispatch with neither flag hides the toast, stops the key, and hands
				// focus back to the origin.
				close.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
				)
				expect(stack.toasts.has(node)).toBe(false)
				expect(document.activeElement).toBe(origin)
				expect(reached.count).toBe(2)
			} finally {
				lifetime.abort()
				stack.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])(
		'hands focus past a queued toast to the origin and releases before admitting it: pushed=%s',
		async (pushed) => {
			const toast =
				'<div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text>Receipt</div><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast.repeat(2)}</div>`,
			)
			const origin = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const order = createRecorder<readonly [string]>()
			const readings = createRecorder<readonly [Element | null]>()
			const lifetime = new AbortController()
			host.addEventListener('admit.vn.toaster', () => order.handler('admit'), {
				signal: lifetime.signal,
			})
			host.addEventListener(
				'release.vn.toaster',
				() => {
					order.handler('release')
					readings.handler(document.activeElement)
				},
				{ signal: lifetime.signal },
			)
			const plugin = createVeneerToasterPlugin({ limit: 1 })
			const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
			try {
				const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
				const toasts = pushed
					? Array.from({ length: 2 }, () =>
							requireValue(stack.push({ text: 'Receipt', silent: true })),
						)
					: Array.from(host.querySelectorAll<HTMLElement>(':scope > .toast'))
				const [first, second] = toasts.map((node) => requireValue(stack.toasts.get(node)))
				expect([first?.isShown(), second?.isShown()]).toEqual([true, false])
				await userEvent.click(origin)
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(requireValue(toasts[0]).querySelector('button'))
				await pressKeys('{Enter}')
				await waitForFrame()
				expect(order.calls).toEqual([['admit'], ['release'], ['admit']])
				expect(readings.calls.map(([element]) => element === origin)).toEqual([true])
				expect(document.activeElement).toBe(origin)
				expect(second?.isShown()).toBe(true)
			} finally {
				lifetime.abort()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('fills every place an admission hook frees while the queue drains', () => {
		const root = render(
			`<div data-vn-toaster>${'<div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Saved</div>'.repeat(4)}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const [first, second, third, fourth] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host, { limit: 2 })
		try {
			const shown = requireValue(stack.toasts.get(requireValue(first)))
			const other = requireValue(stack.toasts.get(requireValue(second)))
			host.addEventListener('admit.vn.toaster', () => other.hide(), { once: true })
			shown.hide()
			expect([...stack.toasts.keys()]).toEqual([third, fourth])
			expect(host.querySelectorAll('.toast.show')).toHaveLength(2)
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('0')
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it.each([
		{ name: 'alone', later: 0 },
		{ name: 'before a later status toast', later: 1 },
	])(
		'gives the place that a later admission frees to the toast that waited first: $name',
		async ({ later }) => {
			const toast =
				'<div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Saved</div>'
			const root = render(`<div data-vn-toaster>${toast.repeat(2)}</div>`)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const [shown, waiting] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
			const stack = createVeneerToaster(host, { limit: 1 })
			try {
				expect(stack.toasts.get(requireValue(waiting))?.isShown()).toBe(false)
				host.addEventListener(
					'admit.vn.toaster',
					() => stack.toasts.get(requireValue(shown))?.hide(),
					{ once: true },
				)
				host.insertAdjacentHTML(
					'beforeend',
					toast.replace('data-vn-silent', 'data-vn-silent data-vn-severity="alert"') +
						toast.repeat(later),
				)
				await Promise.resolve()
				const [, second, alert, ...rest] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
				expect(second).toBe(waiting)
				expect(stack.toasts.has(requireValue(shown))).toBe(false)
				expect(
					[second, alert, ...rest].map((node) => stack.toasts.get(requireValue(node))?.isShown()),
				).toStrictEqual([true, true, ...rest.map(() => false)])
				expect(host.getAttribute('data-vn-toaster-queued')).toBe(String(later))
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	it('reads the cover of the stack one time for each frame of node changes, and never for an empty stack', async () => {
		const root = render(
			'<div data-vn-toaster data-vn-overlay><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span class="toast-body" data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const query = document.querySelectorAll.bind(document)
		const reads = createRecorder<readonly [string]>()
		const stack = createVeneerToaster(host)
		Reflect.set(document, 'querySelectorAll', (selector: string) => {
			reads.handler(selector)
			return query(selector)
		})
		try {
			for (const text of ['Row 1', 'Row 2', 'Row 3']) {
				root.append(build('p', { text }))
				await waitForFrame()
			}
			await waitForFrame()
			expect(reads.count).toBe(0)
			const toast = requireValue(stack.push({ text: 'Receipt saved.', silent: true }))
			await waitForFrame()
			await waitForFrame()
			reads.clear()
			for (const text of ['Row 4', 'Row 5', 'Row 6']) {
				root.append(build('p', { text }))
				await Promise.resolve()
			}
			expect(reads.count).toBe(0)
			await waitForFrame()
			await waitForFrame()
			expect(reads.count).toBe(1)
			const dialog = build('div', { attributes: { 'aria-modal': 'true' }, text: 'Dialog' })
			root.append(dialog)
			await waitForCondition('the dialog holds the stack', () =>
				host.hasAttribute('data-vn-paused'),
			)
			// The cover that ends over an emptied stack still ends its hold.
			stack.clear()
			expect([stack.toasts.has(toast), host.hasAttribute('data-vn-paused')]).toStrictEqual([
				false,
				true,
			])
			dialog.remove()
			await waitForCondition('the stack resumes', () => !host.hasAttribute('data-vn-paused'))
			stack.push({ text: 'Draft saved.', silent: true })
			await waitForFrame()
			await waitForFrame()
			root.append(build('p', { text: 'Row 7' }))
			await Promise.resolve()
			stack.destroy()
			reads.clear()
			await waitForFrame()
			await waitForFrame()
			expect(reads.count).toBe(0)
		} finally {
			Reflect.deleteProperty(document, 'querySelectorAll')
			stack.destroy()
			root.remove()
		}
	})

	it('restores the reserved size of the root through room, which stands apart from hold and outlives the stack', async () => {
		const { style } = document.documentElement
		const root = render(
			'<div class="toast-container position-fixed bottom-0 end-0" data-vn-toaster><div class="toast" style="height: 40px" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Saved</div></div>',
		)
		style.setProperty('--vn-toaster-size', '7px')
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const { hold, room } = stack
		try {
			expect(room).not.toBe(hold)
			await expect
				.poll(() => parseFloat(style.getPropertyValue('--vn-toaster-size')))
				.toBeGreaterThan(39)
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('0')
			hold.release()
			expect(host.hasAttribute('data-vn-toaster-queued')).toBe(false)
			expect(parseFloat(style.getPropertyValue('--vn-toaster-size'))).toBeGreaterThan(39)
			room.release()
			expect(style.getPropertyValue('--vn-toaster-size')).toBe('7px')
			stack.destroy()
			expect(stack.room).toBe(room)
		} finally {
			stack.destroy()
			style.removeProperty('--vn-toaster-size')
			root.remove()
		}
	})

	it('measures the stack on the frame after a landing or a departure, and in no task that writes', async () => {
		const token = '--vn-toaster-size'
		const { style } = document.documentElement
		const root = render(
			'<div class="toast-container position-fixed bottom-0 end-0" data-vn-toaster><template data-vn-toast><div class="toast mb-0" style="height: 40px" data-bs-animation="false" data-bs-autohide="false"><button type="button" data-bs-dismiss="toast">Close</button><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const reads = createRecorder<readonly []>()
		Reflect.set(host, 'getBoundingClientRect', () => {
			reads.handler()
			return Element.prototype.getBoundingClientRect.call(host)
		})
		try {
			const first = requireValue(stack.push({ text: 'Receipt saved.', silent: true }))
			stack.push({ text: 'Draft saved.', silent: true })
			expect([reads.count, style.getPropertyValue(token)]).toStrictEqual([0, ''])
			await expect.poll(() => parseFloat(style.getPropertyValue(token))).toBeGreaterThan(79)
			const size = parseFloat(style.getPropertyValue(token))
			await waitForFrame()
			reads.clear()
			// A focus that pauses the timers moves no toast.
			first.querySelector('button')?.focus()
			await waitForFrame()
			await waitForFrame()
			expect(reads.count).toBe(0)
			stack.toasts.get(first)?.hide()
			expect(reads.count).toBe(0)
			await expect.poll(() => parseFloat(style.getPropertyValue(token))).toBe(size - 40)
			stack.push({ text: 'Export ready.', silent: true })
			stack.destroy()
			reads.clear()
			await waitForFrame()
			await waitForFrame()
			expect([reads.count, style.getPropertyValue(token)]).toStrictEqual([0, ''])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('hides a toast one time when its timer runs out during the fade a caller started', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster><div class="toast" data-vn-silent data-bs-delay="400">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const hides = createRecorder<readonly [Event]>()
		const stack = createVeneerToaster(host)
		node.addEventListener('hide.bs.toast', hides.handler)
		try {
			const toast = requireValue(stack.toasts.get(node))
			await waitForCondition('the toast shows', () => toast.phase === 'shown')
			node.style.transitionDuration = '1s'
			toast.hide()
			expect(toast.phase).toBe('hiding')
			await waitForCondition('the stack releases the toast', () => !stack.toasts.has(node), {
				budget: 3000,
			})
			expect(hides.count).toBe(1)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('dismisses a toast again after a caller reopens it during its timed fade', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster><div class="toast" data-vn-silent data-bs-delay="400">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		try {
			const toast = requireValue(stack.toasts.get(node))
			node.style.transitionDuration = '300ms'
			await waitForCondition('the timer hides the toast', () => toast.phase === 'hiding')
			toast.show()
			await waitForCondition('the toast shows again', () => toast.phase === 'shown')
			await waitForCondition('the stack releases the toast', () => !stack.toasts.has(node), {
				budget: 2000,
			})
			expect(toast.isDisposed()).toBe(true)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('restarts the delay of a toast a caller shows again', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster><div class="toast" data-vn-silent data-bs-delay="400">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const events = createRecorder<readonly [string]>()
		const stack = createVeneerToaster(host)
		for (const name of ['shown.bs.toast', 'hide.bs.toast'])
			node.addEventListener(name, (event) => events.handler(event.type))
		try {
			const toast = requireValue(stack.toasts.get(node))
			await waitForCondition('the toast shows', () => toast.phase === 'shown')
			node.style.transitionDuration = '800ms'
			toast.show()
			await waitForCondition('the timer hides the toast', () => toast.phase === 'hiding', {
				budget: 3000,
			})
			expect(events.calls).toEqual([['shown.bs.toast'], ['shown.bs.toast'], ['hide.bs.toast']])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'hands off focus that enters a fading toast and resumes the other timers: pushed=%s',
		async (pushed) => {
			await parkPointer()
			const toast =
				'<div class="toast" data-vn-silent data-bs-delay="400"><span data-vn-toast-text>Sent</span><button type="button" data-bs-dismiss="toast">Close</button></div>'
			const root = render(
				`<button type="button">Origin</button><div data-vn-toaster>${pushed ? `<template data-vn-toast>${toast}</template>` : toast}</div>`,
			)
			const origin = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const stack = createVeneerToaster(host)
			try {
				for (const text of pushed ? ['Sent'] : []) stack.push({ text, silent: true })
				const node = requireValue(host.querySelector<HTMLElement>(':scope > .toast'))
				const controller = requireValue(stack.toasts.get(node))
				const other = build('div', {
					classes: 'toast',
					text: 'Saved',
					attributes: { 'data-vn-silent': '', 'data-bs-delay': '600' },
				})
				host.append(other)
				node.style.transitionDuration = '300ms'
				origin.focus()
				await waitForCondition('the timer hides the toast', () => controller.phase === 'hiding')
				requireValue(node.querySelector('button')).focus()
				await waitForCondition('the stack releases the toast', () => !stack.toasts.has(node), {
					budget: 2000,
				})
				expect(document.activeElement).toBe(origin)
				await waitForCondition('the other timer runs out', () => !stack.toasts.has(other), {
					budget: 3000,
				})
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	it('runs the remaining timers after a press on the close button moves focus to the host', async () => {
		const root = render(
			'<p>Outside</p><div data-vn-toaster><div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Sent<button type="button" data-bs-dismiss="toast">Close</button></div><div class="toast" data-vn-silent data-bs-animation="false" data-bs-delay="300">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const [closed, other] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
		const plugin = createVeneerToasterPlugin()
		const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
		try {
			const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
			await userEvent.click(requireValue(closed?.querySelector('button')))
			expect(stack.toasts.has(requireValue(closed))).toBe(false)
			expect(document.activeElement).toBe(host)
			await userEvent.hover(requireValue(root.querySelector('p')))
			await waitForCondition(
				'the other timer runs out',
				() => !stack.toasts.has(requireValue(other)),
				{ budget: 2000 },
			)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each([
		{ keyboard: false, held: false },
		{ keyboard: true, held: true },
	])(
		'runs the timers under a focus a press handed over and holds them under one a key did: keyboard=$keyboard',
		async ({ keyboard, held }) => {
			const root = render(
				'<button type="button">Origin</button><div data-vn-toaster><div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Sent<button type="button" data-bs-dismiss="toast">Close</button></div><div class="toast" data-vn-silent data-bs-animation="false" data-bs-delay="300">Saved<button type="button" data-bs-dismiss="toast">Close</button></div></div>',
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const [closed, other] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
			const close = requireValue(closed?.querySelector('button'))
			const origin = requireValue(root.querySelector('button'))
			await userEvent.click(origin)
			const plugin = createVeneerToasterPlugin()
			const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
			try {
				const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
				await (keyboard ? pressKeys('{Tab}{Enter}') : userEvent.click(close))
				expect(stack.toasts.has(requireValue(closed))).toBe(false)
				expect(other?.contains(document.activeElement)).toBe(true)
				await parkPointer()
				// The delay is 300 ms, so 900 ms separates a held timer from a running one.
				await waitForDelay(900)
				expect(stack.toasts.has(requireValue(other))).toBe(held)
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('admits an alert at once over a full stack, and counts status toasts alone against the limit', () => {
		const root = render(
			'<div data-vn-toaster data-vn-limit="1"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span class="toast-body" data-vn-toast-text></span></div></template><p data-vn-toaster-more></p></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const more = requireValue(host.querySelector('[data-vn-toaster-more]'))
		const stack = createVeneerToaster(host, { describe: (count) => `${count} waiting` })
		try {
			const first = requireValue(stack.push({ text: 'Receipt saved.' }))
			const second = requireValue(stack.push({ text: 'Draft saved.' }))
			const alert = requireValue(stack.push({ text: 'Payment failed.', severity: 'alert' }))
			expect([first, second, alert].map((node) => stack.toasts.get(node)?.isShown())).toStrictEqual(
				[true, false, true],
			)
			expect([host.getAttribute('data-vn-toaster-queued'), more.textContent]).toStrictEqual([
				'1',
				'1 waiting',
			])
			stack.toasts.get(first)?.hide()
			expect(stack.toasts.get(second)?.isShown()).toBe(true)
			expect([host.getAttribute('data-vn-toaster-queued'), more.textContent]).toStrictEqual([
				'0',
				'0 waiting',
			])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('holds admission under a visible modal surface alone, reads a native dialog again as it opens and closes, and holds no host inside it', async () => {
		const template =
			'<template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span class="toast-body" data-vn-toast-text></span></div></template>'
		const root = render(
			`<div aria-modal="true" role="dialog" style="display: none">Closed</div><div data-vn-toaster data-vn-overlay>${template}</div><dialog><div data-vn-toaster data-vn-overlay>${template}</div></dialog>`,
		)
		const dialog = requireValue(root.querySelector('dialog'))
		const [host, inner] = Array.from(root.querySelectorAll<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(requireValue(host))
		const inside = createVeneerToaster(requireValue(inner))
		try {
			const first = requireValue(stack.push({ text: 'Receipt saved.' }))
			expect(stack.toasts.get(first)?.isShown()).toBe(true)
			dialog.showModal()
			await waitForFrame()
			const second = requireValue(stack.push({ text: 'Draft saved.' }))
			expect(stack.toasts.get(second)?.isShown()).toBe(false)
			expect(host?.getAttribute('data-vn-toaster-queued')).toBe('1')
			expect(host?.hasAttribute('data-vn-paused')).toBe(true)
			const contained = requireValue(inside.push({ text: 'Field missing.' }))
			expect(inside.toasts.get(contained)?.isShown()).toBe(true)
			dialog.close()
			await waitForCondition(
				'the dialog releases the queue',
				() => stack.toasts.get(second)?.isShown() === true,
			)
			expect(host?.hasAttribute('data-vn-paused')).toBe(false)
		} finally {
			dialog.close()
			stack.destroy()
			inside.destroy()
			root.remove()
		}
	})

	it('holds the queue while another part fills the screen and reads it again on the change', async () => {
		const root = render(
			'<section><button type="button">Fill</button></section><div data-vn-toaster data-vn-overlay><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span class="toast-body" data-vn-toast-text></span></div></template></div>',
		)
		const part = requireValue(root.querySelector('section'))
		const fill = requireValue(root.querySelector('button'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		fill.addEventListener('click', () => void part.requestFullscreen())
		const stack = createVeneerToaster(host)
		try {
			await userEvent.click(fill)
			await waitForCondition('the part fills the screen', () => document.fullscreenElement === part)
			await waitForFrame()
			const toast = requireValue(stack.push({ text: 'Receipt saved.' }))
			expect(stack.toasts.get(toast)?.isShown()).toBe(false)
			await document.exitFullscreen()
			await waitForCondition(
				'the screen releases the queue',
				() => stack.toasts.get(toast)?.isShown() === true,
			)
		} finally {
			await document.fullscreenElement?.ownerDocument.exitFullscreen()
			stack.destroy()
			root.remove()
		}
	})

	it('holds the timers while the document is hidden and runs them when it shows again', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster><div class="toast" data-vn-silent data-bs-animation="false" data-bs-delay="300">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		try {
			Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
			document.dispatchEvent(new Event('visibilitychange'))
			// The delay is 300 ms, so 700 ms separates a held timer from a running one.
			await waitForDelay(700)
			expect(stack.toasts.has(node)).toBe(true)
			expect(host.hasAttribute('data-vn-paused')).toBe(true)
			Reflect.deleteProperty(document, 'hidden')
			document.dispatchEvent(new Event('visibilitychange'))
			expect(host.hasAttribute('data-vn-paused')).toBe(false)
			await waitForCondition('the toast leaves', () => !stack.toasts.has(node), { budget: 2000 })
		} finally {
			Reflect.deleteProperty(document, 'hidden')
			stack.destroy()
			root.remove()
		}
	})

	it.each([
		// Rows toaster-41, toaster-42, and toaster-43 of toaster.md: the whole delay, the floor, and the time left.
		{ delay: 1200, held: 800, line: 0, floor: 1200 },
		{ delay: 2600, held: 2200, line: 600, floor: 2000 },
		{ delay: 2600, held: 200, line: 200, floor: 2000 },
	])(
		'keeps a resumed toast of $delay ms, and its line, for at least $floor ms',
		async ({ delay, held, line: least, floor }) => {
			await parkPointer()
			const sheet = adoptSheet(partial)
			const root = render(
				'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span><div data-vn-toast-time></div></div></template></div>',
			)
			const stack = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				const node = requireValue(stack.push({ text: 'Saved', silent: true, delay }))
				await waitForDelay(held)
				await userEvent.hover(node)
				const start = performance.now()
				await parkPointer()
				const [line] = requireValue(node.querySelector('[data-vn-toast-time]')).getAnimations()
				const spent = Number(requireValue(line).currentTime)
				expect(spent).toBeGreaterThanOrEqual(least)
				expect(spent).toBeLessThan(least + 400)
				await waitForCondition('the toast leaves', () => !stack.toasts.has(node), { budget: 4000 })
				expect(performance.now() - start).toBeGreaterThanOrEqual(floor)
			} finally {
				stack.destroy()
				root.remove()
				sheet.release()
			}
		},
	)

	it('holds the timers from a touch to its end, and a tap leaves no hold behind', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const root = render(
			'<div data-vn-toaster><div class="toast" data-vn-silent style="position: fixed; left: 20px; top: 20px" data-bs-animation="false" data-bs-delay="600"><div class="toast-body">Saved</div></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		try {
			await sendTouch('touchStart', node)
			await waitForCondition('the touch holds', () => host.hasAttribute('data-vn-paused'))
			// The delay is 600 ms, so 1,000 ms separates a held timer from a running one.
			await waitForDelay(1000)
			expect(stack.toasts.has(node)).toBe(true)
			await sendTouch('touchEnd')
			await waitForCondition('the toast leaves', () => !stack.toasts.has(node), { budget: 2000 })
		} finally {
			stack.destroy()
			root.remove()
			await releaseTouch()
		}
	})

	it.each([
		{ swipe: true, by: 'attribute', path: [40, 90, 160] },
		{ swipe: true, by: 'option', path: [160, 90, 40] },
		{ swipe: false, by: 'nothing', path: [40, 90, 160] },
	])(
		'dismisses a swiped toast only where the host takes swipes: by=$by',
		async ({ swipe, by, path }) => {
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
			const root = render(
				`<div data-vn-toaster${by === 'attribute' ? ' data-vn-swipeable' : ''}><div class="toast" data-vn-silent style="position: fixed; left: 20px; top: 20px; touch-action: pan-y" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body">Saved</div></div><div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Sent</div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const node = requireValue(host.querySelector<HTMLElement>('.toast'))
			const sent = requireValue(host.querySelector<HTMLElement>('.toast:last-of-type'))
			const pen = { pointerType: 'pen', pointerId: 7, isPrimary: true }
			const [start, end] = [requireValue(path[0]), requireValue(path[2])]
			const reasons = createRecorder<readonly [string]>()
			const stack = createVeneerToaster(host, {
				...(by === 'option' ? { swipeable: true } : {}),
				on: { release: (event) => reasons.handler(event.detail.reason) },
			})
			try {
				expect(host.hasAttribute('data-vn-swipeable')).toBe(swipe)
				const { swipes } = stack
				expect([...swipes.keys()]).toStrictEqual(swipe ? [node, sent] : [])
				expect(swipes.get(node)?.isDisposed()).toBe(swipe ? false : undefined)
				for (const [index, x] of path.entries())
					await sendTouch(index === 0 ? 'touchStart' : 'touchMove', node, { x, y: 20 })
				await sendTouch('touchEnd')
				await waitForFrame()
				await waitForFrame()
				expect([stack.toasts.has(node), stack.toasts.has(sent)]).toStrictEqual([!swipe, true])
				sent.dispatchEvent(createPointerEvent('pointerdown', { ...pen, clientX: start }))
				sent.dispatchEvent(createPointerEvent('pointerup', { ...pen, clientX: end }))
				expect(stack.toasts.has(sent)).toBe(!swipe)
				expect(reasons.calls).toStrictEqual(swipe ? [['swipe'], ['swipe']] : [])
				expect(stack.swipes.size).toBe(0)
				expect(swipes.get(node)?.isDisposed()).toBe(swipe ? true : undefined)
				stack.destroy()
				expect(host.hasAttribute('data-vn-swipeable')).toBe(by === 'attribute')
			} finally {
				stack.destroy()
				root.remove()
				await releaseTouch()
			}
		},
	)

	it.each([
		{ name: 'the browser cancels a touch', type: 'pointercancel', input: 'touch', inside: true },
		{ name: 'a pen lifts beside the toast', type: 'pointerup', input: 'pen', inside: false },
	])('keeps a swipeable toast on a mouse release after $name', async ({ type, input, inside }) => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const root = render(
			'<div data-vn-toaster data-vn-swipeable><div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		const press = { pointerType: input, pointerId: 7, isPrimary: true }
		const release = { pointerType: 'mouse', pointerId: 1, isPrimary: true, clientX: 200 }
		try {
			node.dispatchEvent(createPointerEvent('pointerdown', { ...press, clientX: 100 }))
			const target = inside ? node : document.body
			target.dispatchEvent(createPointerEvent(type, { ...press, clientX: 105 }))
			node.dispatchEvent(createPointerEvent('pointerup', release))
			expect(stack.toasts.get(node)?.isShown()).toBe(true)
			node.dispatchEvent(createPointerEvent('pointerdown', { ...press, clientX: 40 }))
			node.dispatchEvent(createPointerEvent('pointerup', { ...press, clientX: 200 }))
			expect(stack.toasts.has(node)).toBe(false)
		} finally {
			stack.destroy()
			root.remove()
			await releaseTouch()
		}
	})

	it('keeps the pointer hold in the gap between two toasts and ends it outside them', async () => {
		await parkPointer()
		const toast =
			'<div class="toast" data-vn-silent data-bs-animation="false" data-bs-delay="400"><div class="toast-body">Saved</div></div>'
		const root = render(
			`<div class="toast-container" style="position: fixed; left: 20px; top: 20px" data-vn-toaster>${toast.repeat(2)}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const [first, second] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		try {
			const top = requireValue(first)
			const { height } = top.getBoundingClientRect()
			const gap = requireValue(second).getBoundingClientRect().top - 20 - height
			expect(gap).toBeGreaterThan(8)
			for (const y of [height / 2, height + gap / 2])
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseMoved',
					...readProtocolPoint(top, { x: 40, y }),
				})
			// The delay is 400 ms, so 800 ms separates a held timer from a running one.
			await waitForDelay(800)
			expect(stack.toasts.size).toBe(2)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				...readProtocolPoint(top, { x: 40, y: 2 * height + 3 * gap }),
			})
			await waitForCondition('both toasts leave', () => stack.toasts.size === 0, { budget: 2000 })
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('keeps a channel busy for the gap after every fill and clears it afterward', async () => {
		const root = render(
			'<div data-vn-toaster data-vn-limit="3"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span class="toast-body" data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const output = requireValue(host.querySelector('output'))
		const fills = createRecorder<readonly [string, number]>()
		const observer = new MutationObserver(() =>
			fills.handler(output.textContent ?? '', performance.now()),
		)
		observer.observe(output, { childList: true })
		try {
			for (const text of ['One.', 'Two.', 'Three.']) stack.push({ text })
			await waitForCondition(
				'the channel clears after the last text',
				() => fills.calls.at(-1)?.[0] === '' && fills.calls.some(([text]) => text === 'Three.'),
				{ budget: 2000 },
			)
			// A filled channel clears after the gap (toaster-53), and a cleared one takes the next text (toaster-54).
			const readings = fills.calls.map(([text, start], index) => ({
				text,
				life: (fills.calls[index + 1]?.[1] ?? Infinity) - start,
			}))
			expect(readings.map(({ text }) => text).filter((text) => text !== '')).toStrictEqual([
				'One.',
				'Two.',
				'Three.',
			])
			expect(
				readings.filter(({ text, life }) => text !== '' && life < 90).map(({ text }) => text),
			).toStrictEqual([])
		} finally {
			observer.disconnect()
			stack.destroy()
			root.remove()
		}
	})

	it.each([
		{
			name: 'a headed toast',
			markup:
				'<div class="toast-header"><strong>Mira Patel</strong> <small>11 mins ago</small><button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button></div><div class="toast-body">Sent\n\t\tthe   manifest.</div>',
			spoken: 'Mira Patel Sent the manifest.',
		},
		{
			name: 'a toast with actions',
			markup:
				'<div class="toast-body">Message archived.<div><button type="button">Undo</button> <button type="button" data-bs-dismiss="toast">Close</button></div></div>',
			spoken: 'Message archived.',
		},
		{
			name: 'a toast with a title slot and a hidden glyph',
			markup:
				'<div class="toast-body"><i aria-hidden="true">!</i><p data-vn-toast-title>Payment</p><p data-vn-toast-text>Card refused.</p></div>',
			spoken: 'Payment Card refused.',
		},
	])(
		'speaks the title and then the body of $name, without its controls',
		async ({ markup, spoken }) => {
			const root = render(
				`<div data-vn-toaster><div class="toast" data-bs-animation="false" data-bs-autohide="false">${markup}</div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const texts = createRecorder<readonly [string]>()
			const observer = new MutationObserver(() =>
				texts.handler(host.querySelector('output')?.textContent ?? ''),
			)
			observer.observe(host, { childList: true, subtree: true })
			const stack = createVeneerToaster(host)
			try {
				await waitForCondition('the channel fills', () => texts.calls.some(([text]) => text !== ''))
				expect(texts.calls.map(([text]) => text).filter((text) => text !== '')).toStrictEqual([
					spoken,
				])
			} finally {
				observer.disconnect()
				stack.destroy()
				root.remove()
			}
		},
	)

	it("adopts a toast that carries Bootstrap's live attributes, takes them off, and restores them on release", () => {
		const root = render(
			'<div data-vn-toaster><div class="toast" role="alert" aria-live="assertive" aria-atomic="true" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" role="status" aria-live="polite">Saved</div></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const authored = node.cloneNode(true)
		const stack = createVeneerToaster(host)
		try {
			expect(stack.toasts.get(node)?.isShown()).toBe(true)
			// The stack lifts each live attribute (toaster-56) and keeps the atomic one (toaster-57).
			expect(node.matches('[role], [aria-live]')).toBe(false)
			expect(node.querySelector('[role], [aria-live]')).toBeNull()
			expect(node.getAttribute('aria-atomic')).toBe('true')
			requireValue(stack.holds.get(node)).release()
			expect(node.isEqualNode(authored)).toBe(true)
			stack.destroy()
			expect(node.isEqualNode(authored)).toBe(true)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('throws TOASTER_ANATOMY for a host without a template, an unknown name, and a template with no text slot', () => {
		const root = render(
			'<div data-vn-toaster></div><div data-vn-toaster><section><template data-vn-toast="nested"><div class="toast"><span data-vn-toast-text></span></div></template></section><template data-vn-toast="empty"><div class="toast"></div></template><template data-vn-toast="bare"><div><span data-vn-toast-text></span></div></template><template data-vn-toast="double"><div class="toast"><span data-vn-toast-text></span></div><div class="toast"></div></template><template data-vn-toast="whole"><div class="toast"><span data-vn-toast-text>Text</span></div></template></div>',
		)
		const [bare, host] = Array.from(root.querySelectorAll<HTMLElement>('[data-vn-toaster]'))
		const stacks = [bare, host].map((each) => createVeneerToaster(requireValue(each)))
		try {
			for (const [index, template] of [
				[0, undefined],
				[1, 'undo'],
				[1, 'nested'],
				[1, 'empty'],
				[1, 'bare'],
				[1, 'double'],
			] as const)
				expect(() =>
					stacks[index]?.push({ text: 'Saved', ...(template ? { template } : {}) }),
				).toThrow(expect.objectContaining({ code: 'TOASTER_ANATOMY' }))
			expect(root.querySelector('.toast')).toBeNull()
			expect(stacks[1]?.push({ text: 'Saved', template: 'whole' })?.textContent).toBe('Saved')
		} finally {
			for (const stack of stacks) stack.destroy()
			root.remove()
		}
	})

	it('clones the named template, fills its title, and falls back to the first template', () => {
		const root = render(
			'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div></template><template data-vn-toast="undo"><div class="toast text-bg-dark" data-bs-animation="false"><strong data-vn-toast-title>Receipt</strong><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			const named = requireValue(
				stack.push({ text: 'Message archived.', title: '<b>Mail</b>', template: 'undo' }),
			)
			const own = requireValue(stack.push({ text: 'Message archived.', template: 'undo' }))
			const first = requireValue(stack.push({ text: 'Receipt saved.' }))
			expect([named, own, first].map((node) => node.textContent)).toStrictEqual([
				'<b>Mail</b>Message archived.',
				'ReceiptMessage archived.',
				'Receipt saved.',
			])
			expect([named, own, first].map((node) => node.matches('.text-bg-dark'))).toStrictEqual([
				true,
				true,
				false,
			])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('keeps a pushed status toast under autohide false and throws for an unknown severity', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster data-vn-delay="60"><template data-vn-toast><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			const kept = requireValue(stack.push({ text: 'Kept', autohide: false, delay: 40 }))
			const timed = requireValue(stack.push({ text: 'Timed' }))
			const alert = requireValue(stack.push({ text: 'Alert', severity: 'alert', autohide: true }))
			// The host's delay is 60 ms, so 500 ms separates a kept toast from a timed one.
			await waitForDelay(500)
			expect([kept, timed, alert].map((node) => stack.toasts.has(node))).toStrictEqual([
				true,
				false,
				false,
			])
			const input = { text: 'Unknown' }
			Reflect.set(input, 'severity', 'warning')
			expect(() => stack.push(input)).toThrow(expect.objectContaining({ code: 'TOASTER_OPTIONS' }))
			expect(host.querySelectorAll('.toast')).toHaveLength(1)
			stack.toasts.get(kept)?.hide()
			expect(kept.isConnected).toBe(false)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('ends an alert, and a toast that holds a control beside its close button, after the delay of its push alone', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster data-vn-limit="4" data-vn-delay="60"><template data-vn-toast="receipt"><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span><button type="button" data-bs-dismiss="toast">Close</button></div></template><template data-vn-toast="undo"><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span><button type="button">Undo</button><button type="button" data-bs-dismiss="toast">Close</button></div></template></div>',
		)
		const stack = createVeneerToaster(
			requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
		)
		try {
			for (const push of [
				{ text: 'Alert', severity: 'alert' },
				{ text: 'Timed alert', severity: 'alert', delay: 60 },
				{ text: 'Undo', template: 'undo' },
				{ text: 'Timed undo', template: 'undo', delay: 60 },
				{ text: 'Receipt' },
			] as const)
				stack.push(push)
			// Each delay is 60 ms, so 500 ms separates a kept toast from a timed one.
			await waitForDelay(500)
			expect(
				[...stack.toasts.keys()].map((node) => node.querySelector('span')?.textContent),
			).toStrictEqual(['Alert', 'Undo'])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('writes each field of a push on the toast, and rewrites the toast of its key', () => {
		const root = render(
			'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div></template><template data-vn-toast="undo"><div class="toast" data-bs-animation="false"><strong data-vn-toast-title></strong> <span data-vn-toast-text></span></div></template></div>',
		)
		const stack = createVeneerToaster(
			requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
		)
		const names = ['data-bs-delay', 'data-bs-autohide', 'data-vn-severity', 'data-vn-silent']
		try {
			const node = requireValue(
				stack.push({
					text: 'Archived.',
					title: 'Mail',
					template: 'undo',
					delay: 700,
					autohide: false,
					severity: 'alert',
					silent: true,
					key: 'archive',
				}),
			)
			expect(node.textContent).toBe('Mail Archived.')
			expect(names.map((name) => node.getAttribute(name))).toStrictEqual([
				'700',
				'false',
				'alert',
				'',
			])
			const input = { text: 'Restored.', template: 'undo', key: 'archive' }
			expect(stack.push({ ...input, severity: 'status' })).toBe(node)
			expect(node.textContent).toBe(' Restored.')
			expect(names.map((name) => node.getAttribute(name))).toStrictEqual([
				null,
				null,
				'status',
				null,
			])
			expect(stack.toasts.size).toBe(1)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('gives a press on the button of a pushed toast to the element that push returns, before the release that names it', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster><template data-vn-toast="receipt"><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div></template><template data-vn-toast="undo"><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span><button type="button">Undo</button></div></template></div>',
		)
		const events = createRecorder<readonly [string, HTMLElement]>()
		const stack = createVeneerToaster(
			requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			{ on: { release: ({ detail }) => events.handler('release', detail.toast) } },
		)
		try {
			const toasts = ['Mail archived.', 'Invoice archived.'].map((text) =>
				requireValue(stack.push({ text, template: 'undo', delay: 1500 })),
			)
			for (const toast of toasts)
				toast.addEventListener('click', () => events.handler('click', toast))
			await userEvent.click(requireValue(toasts[0]?.querySelector('button')))
			await parkPointer()
			await waitForCondition('both toasts leave', () => stack.toasts.size === 0, { budget: 4000 })
			expect(events.calls.map(([name, toast]) => [name, toasts.indexOf(toast)])).toStrictEqual([
				['click', 0],
				['release', 0],
				['release', 1],
			])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('sends no release for a toast that a listener refuses, that the page removes, or that destroy ends', async () => {
		const root = render(
			'<div data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const releases = createRecorder<readonly [string | null]>()
		const stack = createVeneerToaster(host, {
			on: { release: ({ detail }) => releases.handler(detail.toast.textContent) },
		})
		try {
			for (const name of ['admit.vn.toaster', 'show.bs.toast']) {
				host.addEventListener(name, (event) => event.preventDefault(), { once: true })
				expect(stack.push({ text: name })?.isConnected).toBe(false)
			}
			const [hidden, removed, ended] = ['Hidden', 'Removed', 'Ended'].map((text) =>
				requireValue(stack.push({ text })),
			)
			stack.toasts.get(requireValue(hidden))?.hide()
			requireValue(removed).remove()
			await waitForCondition('the stack drops the removed toast', () => stack.toasts.size === 1)
			expect(ended?.classList.contains('show')).toBe(true)
			stack.destroy()
			expect(ended?.isConnected).toBe(false)
			expect(releases.calls).toStrictEqual([['Hidden']])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('speaks an authored alert at once over a full stack, and speaks nothing of an authored silent toast', async () => {
		const policy = 'data-bs-animation="false" data-bs-autohide="false"'
		const root = render(
			`<div data-vn-toaster data-vn-limit="2"><div class="toast" data-vn-silent ${policy}>Draft saved.</div><div class="toast" ${policy}>Receipt saved.</div><div class="toast" ${policy}>Export ready.</div><div class="toast" data-vn-severity="alert" ${policy}>Payment failed.</div></div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const toasts = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		const alert = requireValue(host.querySelector('[role="alert"]'))
		const texts = createRecorder<readonly [string, string]>()
		const observer = new MutationObserver((records) => {
			for (const { target, addedNodes } of records)
				for (const { textContent } of addedNodes)
					texts.handler(target === alert ? 'alert' : 'status', textContent ?? '')
		})
		for (const region of [requireValue(host.querySelector('output')), alert])
			observer.observe(region, { childList: true })
		try {
			expect((await readAccessibilityNode(alert)).role).toBe('alert')
			expect(toasts.map((node) => stack.toasts.get(node)?.isShown())).toStrictEqual([
				true,
				true,
				false,
				true,
			])
			await waitForCondition('both channels fill', () => texts.count === 2)
			await waitForCondition('both channels clear', () => alert.textContent === '')
			// A channel holds a text for 100 ms, so 300 ms shows that no other text follows.
			await waitForDelay(300)
			expect(texts.calls).toStrictEqual([
				['status', 'Receipt saved.'],
				['alert', 'Payment failed.'],
			])
		} finally {
			observer.disconnect()
			stack.destroy()
			root.remove()
		}
	})

	it.each([
		{
			cover: 'a dialog',
			opener: 'data-bs-toggle="modal" data-bs-target="#cover"',
			part: '<div class="modal" id="cover" tabindex="-1" aria-label="Terms"><div class="modal-dialog"><div class="modal-content">Terms</div></div></div>',
		},
		{
			cover: 'a drawer',
			opener: 'data-bs-toggle="offcanvas" data-bs-target="#cover"',
			part: '<div class="offcanvas offcanvas-start" id="cover" tabindex="-1" aria-label="Terms">Terms</div>',
		},
		{
			cover: 'a full-screen part',
			opener: 'command="--fullscreen" commandfor="cover"',
			part: '<section id="cover">Board</section>',
		},
	])(
		'holds arrivals and timers under overlay while $cover covers the stack',
		async ({ opener, part }) => {
			await parkPointer()
			const root = render(
				`<button type="button" ${opener}>Open</button>${part}<div data-vn-toaster data-vn-overlay><template data-vn-toast><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div></template></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const plugin = createVeneerToasterPlugin()
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), engines.createVeneerFullscreenPlugin(), plugin],
			})
			try {
				const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
				const shown = requireValue(stack.push({ text: 'Receipt saved.', delay: 2000 }))
				await userEvent.click(requireValue(root.querySelector('button')))
				await waitForCondition('the part holds the stack', () =>
					host.hasAttribute('data-vn-paused'),
				)
				const queued = requireValue(stack.push({ text: 'Draft saved.', delay: 2000 }))
				// The delay is 2,000 ms, so 2,300 ms separates a held timer from a running one.
				await waitForDelay(2300)
				expect([shown, queued].map((node) => stack.toasts.get(node)?.isShown())).toStrictEqual([
					true,
					false,
				])
				await document.fullscreenElement?.ownerDocument.exitFullscreen()
				for (const _ of root.querySelectorAll('[aria-modal]')) await pressKeys('{Escape}')
				await waitForCondition(
					'the queue goes on',
					() => stack.toasts.get(queued)?.isShown() === true,
				)
				await parkPointer()
				await waitForCondition('both toasts leave', () => stack.toasts.size === 0, {
					budget: 5000,
				})
			} finally {
				await document.fullscreenElement?.ownerDocument.exitFullscreen()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('draws a fixed stack over the full width of the view, and its toasts over the width inside its padding, under 576 pixels alone, and keeps the end of the page clear of them', async () => {
		const original = { width: window.innerWidth, height: window.innerHeight }
		// The sheet of this file stands outside every layer, where it wins over the layers a page loads.
		const loose = Array.from(document.styleSheets)
		for (const sheet of loose) sheet.disabled = true
		const sheets = [stylesheet, partial].map((text) => adoptSheet(text))
		const root = render(
			'<p style="height: 3000px">Report</p><div class="toast-container position-fixed bottom-0 end-0 align-items-end" data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text></div></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const readings = createRecorder<readonly [number, boolean, boolean, boolean]>()
		try {
			const toast = requireValue(stack.push({ text: 'Receipt saved.', silent: true }))
			for (const width of [390, 575, 576]) {
				await page.viewport(width, 700)
				await waitForFrame()
				await waitForFrame()
				scrollTo({ top: 5000, behavior: 'instant' })
				const { clientWidth } = document.documentElement
				readings.handler(
					width,
					host.getBoundingClientRect().width === clientWidth,
					toast.getBoundingClientRect().width === clientWidth - 32,
					requireValue(root.querySelector('p')).getBoundingClientRect().bottom <=
						host.getBoundingClientRect().top,
				)
			}
			expect(readings.calls).toStrictEqual([
				[390, true, true, true],
				[575, true, true, true],
				[576, false, false, true],
			])
		} finally {
			stack.destroy()
			root.remove()
			for (const sheet of sheets) sheet.release()
			for (const sheet of loose) sheet.disabled = false
			scrollTo({ top: 0, behavior: 'instant' })
			await page.viewport(original.width, original.height)
		}
	})

	it.each([
		['data-vn-delay', 'soon'],
		['data-vn-delay', '-1'],
		['data-vn-order', 'newest'],
		['data-vn-shortcut', 'F6'],
		['data-vn-shortcut', ''],
	])('throws TOASTER_OPTIONS for the host attribute %s=%j', (name, value) => {
		const host = build('div', { attributes: { 'data-vn-toaster': '', [name]: value } })
		expect(() => createVeneerToaster(host)).toThrow(
			expect.objectContaining({ code: 'TOASTER_OPTIONS' }),
		)
		expect(host.children).toHaveLength(0)
	})

	it('rewrites the shown or waiting toast of a key, counts its arrivals, and reads its policy again', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster data-vn-limit="1"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-delay="80"><span class="toast-body" data-vn-toast-text></span><b data-vn-toast-arrivals aria-hidden="true"></b><button type="button" data-bs-dismiss="toast">Close</button></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const output = requireValue(host.querySelector('output'))
		const texts = createRecorder<readonly [string]>()
		const observer = new MutationObserver(() => texts.handler(output.textContent ?? ''))
		observer.observe(output, { childList: true })
		try {
			const work = requireValue(stack.push({ text: 'Exporting.', key: 'export', autohide: false }))
			const waiting = requireValue(stack.push({ text: 'Draft saved.', key: 'draft' }))
			expect(work.querySelector('b')?.textContent).toBe('')
			expect(stack.push({ text: 'Draft saved again.', key: 'draft' })).toBe(waiting)
			expect(waiting.querySelector('b')?.textContent).toBe('2')
			expect(stack.toasts.size).toBe(2)
			// The work toast stays past the 80 ms delay of its template until its result arrives.
			await waitForDelay(300)
			expect(stack.toasts.has(work)).toBe(true)
			expect(stack.push({ text: 'Export ready.', key: 'export' })).toBe(work)
			expect(work.textContent).toBe('Export ready.2Close')
			await waitForCondition('the result leaves', () => !stack.toasts.has(work), { budget: 2000 })
			await waitForCondition('every text is spoken', () =>
				texts.calls.some(([text]) => text === 'Draft saved again.'),
			)
			expect(texts.calls.map(([text]) => text).filter((text) => text !== '')).toStrictEqual([
				'Exporting.',
				'Export ready.',
				'Draft saved again.',
			])
			const fresh = requireValue(stack.push({ text: 'Exporting.', key: 'export' }))
			expect(fresh).not.toBe(work)
			expect(fresh.querySelector('b')?.textContent).toBe('')
		} finally {
			observer.disconnect()
			stack.destroy()
			root.remove()
		}
	})

	it('takes the look of another template on a push with the same key and keeps the toast shown', () => {
		const root = render(
			'<div data-vn-toaster><template data-vn-toast="work"><div class="toast border-info" data-bs-animation="false" data-bs-autohide="false"><i></i><span data-vn-toast-text></span><button type="button">Stop</button></div></template><template data-vn-toast="result"><div class="toast border-success" aria-label="Result" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Open</button></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			const node = requireValue(stack.push({ text: 'Exporting.', key: 'export', template: 'work' }))
			requireValue(node.querySelector('button')).focus()
			expect(stack.push({ text: 'Export ready.', key: 'export', template: 'result' })).toBe(node)
			expect(node.className).toBe('toast border-success show')
			expect(node.getAttribute('aria-label')).toBe('Result')
			expect(node.querySelector('i')).toBeNull()
			expect(node.querySelector('span')?.textContent).toBe('Export ready.')
			expect(document.activeElement).toBe(node.querySelector('button'))
			expect(stack.toasts.get(node)?.isShown()).toBe(true)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it.each([
		{ order: 'ascending', expected: ['First', 'Second', 'Third', '1 more'] },
		{ order: 'descending', expected: ['Third', 'Second', 'First', '1 more'] },
	])(
		'places a clone before the count line and in the order the host names: $order',
		({ order, expected }) => {
			const root = render(
				`<div data-vn-toaster data-vn-limit="2" data-vn-order="${order}"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template><p data-vn-toaster-more></p></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const stack = createVeneerToaster(host)
			try {
				for (const text of ['First', 'Second', 'Third']) stack.push({ text })
				expect(
					Array.from(
						host.querySelectorAll('.toast, [data-vn-toaster-more]'),
						(node) => node.textContent,
					),
				).toStrictEqual(expected)
				expect(
					Array.from(stack.toasts.values(), (toast) => [
						toast.element.textContent,
						toast.isShown(),
					]),
				).toStrictEqual([
					['First', true],
					['Second', true],
					['Third', false],
				])
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	it('clears waiting and shown toasts with the reason clear and admits none of them', () => {
		const root = render(
			'<div data-vn-toaster data-vn-limit="1"><div class="toast" data-bs-animation="false" data-bs-autohide="false">First</div><div class="toast" data-bs-animation="false" data-bs-autohide="false">Second</div><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const admitted = createRecorder<readonly [string]>()
		const released = createRecorder<readonly [string, string]>()
		const left = createRecorder<readonly [boolean, boolean]>()
		const stack = createVeneerToaster(host, {
			on: {
				admit: (event) => admitted.handler(event.detail.toast.textContent ?? ''),
				release: ({ detail: { toast, reason } }) => {
					released.handler(toast.textContent ?? '', reason)
					left.handler(stack.toasts.has(toast), toast.classList.contains('show'))
				},
			},
		})
		try {
			const pushed = requireValue(stack.push({ text: 'Third' }))
			stack.clear()
			expect(stack.toasts.size).toBe(0)
			expect(admitted.calls).toStrictEqual([['First']])
			expect(released.calls).toStrictEqual([
				['Second', 'clear'],
				['Third', 'clear'],
				['First', 'clear'],
			])
			expect(left.calls).toStrictEqual(released.calls.map(() => [false, false]))
			expect(pushed.isConnected).toBe(false)
			expect(host.querySelectorAll('.toast')).toHaveLength(2)
			expect(host.querySelectorAll('.toast.show')).toHaveLength(0)
			expect(host.getAttribute('data-vn-toaster-queued')).toBe('0')
			stack.push({ text: 'Fourth' })
			expect(host.querySelectorAll('.toast.show')).toHaveLength(1)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('names the timer, a dismissal, and Escape as the reason of a release, after a vetoed attempt too', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		await parkPointer()
		const toast =
			'data-vn-silent data-bs-animation="false" data-bs-autohide="false"><button type="button" data-bs-dismiss="toast">Close</button></div>'
		const root = render(
			`<div data-vn-toaster data-vn-limit="6" data-vn-swipeable><div class="toast" id="timed" data-vn-silent data-bs-animation="false" data-bs-delay="40">Timed</div><div class="toast" id="closed" ${toast}<div class="toast" id="escaped" ${toast}<div class="toast" id="kept" ${toast}<div class="toast" id="swiped" ${toast}<div class="toast" id="cleared" ${toast}</div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const reasons = createRecorder<readonly [string, string]>()
		const plugin = createVeneerToasterPlugin({
			on: { release: ({ detail }) => reasons.handler(detail.toast.id, detail.reason) },
		})
		const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
		try {
			await waitForCondition('the timer releases its toast', () => reasons.count === 1)
			const [closed, escaped, kept] = ['#closed', '#escaped', '#kept'].map((selector) =>
				requireValue(root.querySelector<HTMLElement>(`${selector} button`)),
			)
			await userEvent.click(requireValue(closed))
			escaped?.focus()
			await pressKeys('{Escape}')
			host.addEventListener('hide.bs.toast', (event) => event.preventDefault(), { once: true })
			kept?.focus()
			await pressKeys('{Escape}')
			await userEvent.click(requireValue(kept))
			const pen = { pointerType: 'pen', pointerId: 7, isPrimary: true }
			for (const [type, clientX] of [
				['pointerdown', 40],
				['pointerup', 200],
			] as const)
				root.querySelector('#swiped')?.dispatchEvent(createPointerEvent(type, { ...pen, clientX }))
			requireValue(new VeneerRegistry(document).component(plugin, host)).clear()
			expect(reasons.calls).toStrictEqual([
				['timed', 'delay'],
				['closed', 'dismiss'],
				['escaped', 'escape'],
				['kept', 'dismiss'],
				['swiped', 'swipe'],
				['cleared', 'clear'],
			])
		} finally {
			scope.destroy()
			root.remove()
			await releaseTouch()
		}
	})

	it('moves the focus to the first shown toast on the shortcut and returns it on the next press', async () => {
		const root = render(
			'<button type="button">Origin</button><div data-vn-toaster data-vn-shortcut="J"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><button type="button">Undo</button></div></div>',
		)
		const origin = requireValue(root.querySelector('button'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const node = requireValue(host.querySelector<HTMLElement>('.toast'))
		const prevented = createRecorder<readonly [boolean]>()
		const lifetime = new AbortController()
		document.addEventListener(
			'keydown',
			(event) => {
				if (event.key.toLowerCase() === 'j') prevented.handler(event.defaultPrevented)
			},
			{ signal: lifetime.signal },
		)
		const stack = createVeneerToaster(host)
		window.addEventListener('keydown', (event) => event.preventDefault(), {
			signal: lifetime.signal,
		})
		try {
			await userEvent.click(origin)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(node.querySelector('button'))
			await pressKeys('{Meta>}j{/Meta}')
			expect(document.activeElement).toBe(origin)
			await pressKeys('j')
			expect(document.activeElement).toBe(origin)
			// A toast with no control takes the focus itself, and gives its tabindex back on release.
			node.querySelector('button')?.remove()
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(node)
			await pressKeys('{Escape}')
			expect(document.activeElement).toBe(origin)
			expect(node.hasAttribute('tabindex')).toBe(false)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(origin)
		} finally {
			lifetime.abort()
			stack.destroy()
			root.remove()
		}
	})

	// Proves toaster-70, toaster-71, and toaster-72.
	it('keeps the element the shortcut returns to while the window has no focus, and forgets it on an entry from the page', async () => {
		const root = render(
			'<button type="button">Origin</button><p>Text</p><div data-vn-toaster data-vn-shortcut="j"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><button type="button">Undo</button></div></div>',
		)
		const origin = requireValue(root.querySelector('button'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const undo = requireValue(host.querySelector('button'))
		const stack = createVeneerToaster(host)
		try {
			await userEvent.click(origin)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(undo)
			// A headless page never loses the window focus, so the pair a window switch sends is dispatched:
			// the focused control stays the active element, and neither event names a related target.
			for (const name of ['focusout', 'focusin'])
				undo.dispatchEvent(new FocusEvent(name, { bubbles: true }))
			expect(document.activeElement).toBe(undo)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(origin)
			await pressKeys('{Control>}j{/Control}')
			await userEvent.click(requireValue(root.querySelector('p')))
			await userEvent.tab()
			expect(document.activeElement).toBe(undo)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(document.body)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	// Proves toaster-72 where the stack moves the focus while the window has none.
	it.each([
		{
			way: 'leaves',
			act: (stack: VeneerToasterInterface, toast: HTMLElement) =>
				requireValue(stack.toasts.get(toast)).hide(),
		},
		{
			way: 'takes another template',
			act: (stack: VeneerToasterInterface) => {
				stack.push({ text: 'Export undone', key: 'export', template: 'offer' })
			},
		},
	])(
		'keeps the element the shortcut returns to when the focused toast $way while the window has no focus',
		async ({ act }) => {
			const root = render(
				'<button type="button">Origin</button><div data-vn-toaster data-vn-shortcut="j"><template data-vn-toast="receipt"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Close</button></div></template><template data-vn-toast="offer"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Undo</button></div></template></div>',
			)
			const origin = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const stack = createVeneerToaster(host)
			const away = new AbortController()
			try {
				const first = requireValue(
					stack.push({ text: 'Export done', key: 'export', template: 'receipt' }),
				)
				stack.push({ text: 'Manifest deleted', template: 'offer' })
				await userEvent.click(origin)
				await pressKeys('{Control>}j{/Control}')
				const closer = requireValue(first.querySelector('button'))
				expect(document.activeElement).toBe(closer)
				closer.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
				// A window without the focus sends no focus event for a move that a script makes.
				for (const name of ['focusin', 'focusout'])
					window.addEventListener(name, (event) => event.stopImmediatePropagation(), {
						capture: true,
						signal: away.signal,
					})
				act(stack, first)
				away.abort()
				const undo = requireValue(document.activeElement)
				expect([undo.textContent, host.contains(undo)]).toStrictEqual(['Undo', true])
				undo.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
				await pressKeys('{Control>}j{/Control}')
				expect(document.activeElement).toBe(origin)
			} finally {
				away.abort()
				stack.destroy()
				root.remove()
			}
		},
	)

	// Proves toaster-74.
	it('keeps the element the shortcut returns to when a dialog that a toast opened closes', async () => {
		const root = render(
			'<input><div data-vn-toaster data-vn-shortcut="j"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><button type="button" data-bs-toggle="modal" data-bs-target="#details">Details</button></div></div><div class="modal" id="details" tabindex="-1" aria-label="Export"><div class="modal-dialog"><div class="modal-content"><button type="button" data-bs-dismiss="modal">Close</button></div></div></div>',
		)
		const field = requireValue(root.querySelector('input'))
		const modal = requireValue(root.querySelector<HTMLElement>('#details'))
		const scope = createVeneer(root, {
			plugins: [...createBootstrapPlugins(), createVeneerToasterPlugin()],
		})
		try {
			await userEvent.click(field)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement?.textContent).toBe('Details')
			await userEvent.keyboard('{Enter}')
			await waitForCondition('the dialog holds the focus', () =>
				modal.contains(document.activeElement),
			)
			await userEvent.tab()
			await userEvent.keyboard('{Escape}')
			await waitForCondition(
				'the toast has the focus back',
				() => document.activeElement?.textContent === 'Details',
			)
			await pressKeys('{Control>}j{/Control}')
			expect(document.activeElement).toBe(field)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	// Proves toaster-71 where a dialog that a toast opened gave no focus back.
	it.each([
		{ way: 'takes its toast with it', dismiss: ' data-bs-dismiss="toast"' },
		{ way: 'leaves its toast', dismiss: '' },
	])(
		'forgets the element the shortcut returns to after a dialog that $way hands the focus to the page',
		async ({ dismiss }) => {
			const root = render(
				`<input><div data-vn-toaster data-vn-shortcut="j"><template data-vn-toast="review"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button"${dismiss}>Review</button></div></template><template data-vn-toast="note"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Open</button></div></template></div><div role="dialog" aria-modal="true" aria-label="Review" hidden><button type="button">Accept</button></div>`,
			)
			const field = requireValue(root.querySelector('input'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const dialog = requireValue(root.querySelector<HTMLElement>('[role="dialog"]'))
			const scope = createVeneer(root, {
				plugins: createBootstrapPlugins(),
			})
			const stack = createVeneerToaster(host)
			try {
				const review = requireValue(stack.push({ text: 'Export ready', template: 'review' }))
				await userEvent.click(field)
				await pressKeys('{Control>}j{/Control}')
				expect(document.activeElement?.textContent).toBe('Review')
				review.addEventListener('click', () => {
					dialog.hidden = false
					requireValue(dialog.querySelector('button')).focus()
				})
				await userEvent.keyboard('{Enter}')
				await waitForCondition('the dialog holds the focus', () =>
					dialog.contains(document.activeElement),
				)
				dialog.hidden = true
				await waitForCondition(
					'the page has the focus',
					() => document.activeElement === document.body,
				)
				const note = requireValue(stack.push({ text: 'Manifest saved', template: 'note' }))
				await userEvent.click(requireValue(note.querySelector('button')))
				expect(document.activeElement?.textContent).toBe('Open')
				await pressKeys('{Control>}j{/Control}')
				expect(document.activeElement).toBe(document.body)
			} finally {
				stack.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)

	// Proves toaster-73.
	it.each([
		{ name: 'its own control', template: 'result', control: 'Open' },
		{ name: 'the next toast', template: 'note', control: 'Undo' },
	])(
		'keeps the element the shortcut returns to when a keyed push moves the focus to $name',
		async ({ template, control }) => {
			const root = render(
				'<input><div data-vn-toaster data-vn-shortcut="j"><template data-vn-toast="work"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Stop</button></div></template><template data-vn-toast="result"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Open</button></div></template><template data-vn-toast="note"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template><template data-vn-toast="offer"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Undo</button></div></template></div>',
			)
			const field = requireValue(root.querySelector('input'))
			const stack = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				stack.push({ text: 'Exporting', key: 'export', template: 'work' })
				stack.push({ text: 'Manifest deleted', template: 'offer' })
				await userEvent.click(field)
				await pressKeys('{Control>}j{/Control}')
				expect(document.activeElement?.textContent).toBe('Stop')
				stack.push({ text: 'Export ready', key: 'export', template })
				expect(document.activeElement?.textContent).toBe(control)
				await pressKeys('{Control>}j{/Control}')
				expect(document.activeElement).toBe(field)
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	// Proves toaster-71 where the focus left without a move by the person.
	it.each([
		{
			way: 'the page removes the focused toast',
			act: (_stack: VeneerToasterInterface, toast: HTMLElement) => toast.remove(),
		},
		{
			way: 'the page removes the focused toast while the window has no focus',
			act: (_stack: VeneerToasterInterface, toast: HTMLElement) => {
				const away = new AbortController()
				// A window without the focus sends no focus event for a move that a script makes.
				window.addEventListener('focusout', (event) => event.stopImmediatePropagation(), {
					capture: true,
					signal: away.signal,
				})
				toast.remove()
				away.abort()
			},
		},
		{
			way: 'the focused toast hides and hands the focus back',
			act: (stack: VeneerToasterInterface, toast: HTMLElement) =>
				requireValue(stack.toasts.get(toast)).hide(),
		},
		{
			way: 'the focused toast becomes one without a control and hands the focus back',
			act: (stack: VeneerToasterInterface) => {
				stack.push({ text: 'Export ready', key: 'export', template: 'note' })
			},
		},
	])(
		'forgets the element the shortcut returns to on an entry from the page after $way',
		async ({ act }) => {
			const root = render(
				'<input><p>Text</p><div data-vn-toaster data-vn-shortcut="j"><template data-vn-toast="work"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span><button type="button">Stop</button></div></template><template data-vn-toast="note"><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
			)
			const stack = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				const work = requireValue(
					stack.push({ text: 'Exporting', key: 'export', template: 'work' }),
				)
				await userEvent.click(requireValue(root.querySelector('input')))
				await pressKeys('{Control>}j{/Control}')
				expect(work.contains(document.activeElement)).toBe(true)
				act(stack, work)
				const next = requireValue(stack.push({ text: 'Importing', template: 'work' }))
				await waitForFrame()
				await userEvent.click(requireValue(root.querySelector('p')))
				await userEvent.tab()
				expect(next.contains(document.activeElement)).toBe(true)
				await pressKeys('{Control>}j{/Control}')
				expect(document.activeElement).toBe(document.body)
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	it('keeps a focused toast past its first delay when a keyed push names another template with autohide false', async () => {
		const root = render(
			'<input><div data-vn-toaster><template data-vn-toast="work"><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span><button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button></div></template><template data-vn-toast="result"><div class="toast" data-bs-animation="false"><span data-vn-toast-text></span><button type="button">Open</button></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const releases = createRecorder<readonly [Event]>()
		host.addEventListener('release.vn.toaster', releases.handler)
		try {
			await userEvent.click(requireValue(root.querySelector('input')))
			const toast = requireValue(
				stack.push({ text: 'Exporting', key: 'export', template: 'work', delay: 400 }),
			)
			await userEvent.tab()
			expect([toast.contains(document.activeElement), host.dataset.vnPaused]).toStrictEqual([
				true,
				'',
			])
			stack.push({ text: 'Export ready', key: 'export', template: 'result', autohide: false })
			expect([document.activeElement?.textContent, host.dataset.vnPaused]).toStrictEqual([
				'Open',
				'',
			])
			// A timer that never fires sends no event, so the wait covers the first delay.
			await waitForDelay(700)
			expect([releases.count, stack.toasts.get(toast)?.phase]).toStrictEqual([0, 'shown'])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it.each([
		{ layout: 'Colemak', key: 'e', code: 'KeyK', shortcut: 'k' },
		{ layout: 'AZERTY', key: 'q', code: 'KeyA', shortcut: 'a' },
		{ layout: 'Dvorak', key: ',', code: 'KeyW', shortcut: 'w' },
	])(
		'leaves a chord of another Latin key at the physical place of its letter to the page: $layout',
		({ key, code, shortcut }) => {
			const root = render(
				'<button type="button">Origin</button><div data-vn-toaster><div class="toast" data-vn-silent data-bs-animation="false"><button type="button">Undo</button></div></div>',
			)
			const origin = requireValue(root.querySelector('button'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const stack = createVeneerToaster(host, { shortcut })
			try {
				origin.focus()
				const other = createKeyboardEvent('keydown', { key, code, ctrlKey: true })
				origin.dispatchEvent(other)
				expect([other.defaultPrevented, document.activeElement]).toStrictEqual([false, origin])
				const cyrillic = createKeyboardEvent('keydown', { key: 'л', code, ctrlKey: true })
				origin.dispatchEvent(cyrillic)
				expect([cyrillic.defaultPrevented, document.activeElement]).toStrictEqual([
					true,
					host.querySelector('button'),
				])
			} finally {
				stack.destroy()
				root.remove()
			}
		},
	)

	it('answers the shortcut beside a hidden dialog that keeps aria-modal, and leaves it to a native dialog until that closes', () => {
		const root = render(
			'<button type="button">Origin</button><div role="dialog" aria-modal="true" aria-label="Dispatch" hidden></div><dialog aria-label="Terms"><button type="button">Agree</button></dialog><div data-vn-toaster><div class="toast" data-vn-silent data-bs-animation="false"><button type="button">Undo</button></div></div>',
		)
		const origin = requireValue(root.querySelector('button'))
		const dialog = requireValue(root.querySelector('dialog'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host, { shortcut: 'j' })
		const undo = requireValue(host.querySelector('button'))
		try {
			dialog.showModal()
			const agree = document.activeElement
			const held = createKeyboardEvent('keydown', { key: 'j', ctrlKey: true })
			dialog.dispatchEvent(held)
			expect([held.defaultPrevented, document.activeElement]).toStrictEqual([false, agree])
			dialog.close()
			origin.focus()
			const event = createKeyboardEvent('keydown', { key: 'j', ctrlKey: true })
			origin.dispatchEvent(event)
			expect([event.defaultPrevented, document.activeElement]).toStrictEqual([true, undo])
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('puts a toast whose only focusable part has a negative tabindex on the timer', async () => {
		await parkPointer()
		const root = render(
			'<div data-vn-toaster data-vn-delay="60"><div class="toast" data-vn-silent data-bs-animation="false"><p tabindex="-1">Saved</p></div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			await expect.poll(() => stack.toasts.size).toBe(0)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('puts the live channels back after a page clears the host', async () => {
		const root = render(
			'<div data-vn-toaster><div class="toast" data-bs-animation="false">Saved</div></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		const channels = Array.from(host.querySelectorAll('output, [role="alert"]'))
		try {
			expect(channels).toHaveLength(2)
			// A page that empties the host loses no channel (toaster-55).
			host.replaceChildren()
			await expect.poll(() => Array.from(host.children)).toStrictEqual(channels)
			expect(stack.toasts.size).toBe(0)
			stack.destroy()
			expect(host.children).toHaveLength(0)
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('writes the size of a stack fixed at the foot of the view on the root, and scrolls a covered control clear one time', async () => {
		const sheet = adoptSheet(partial)
		const token = '--vn-toaster-size'
		const style = document.documentElement.style
		const root = render(
			'<div style="height: 3000px; padding-top: 1000px"><input aria-label="Note" style="display: block; width: 100%"></div><div class="toast-container position-fixed bottom-0 end-0" style="margin-bottom: 20px" data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><div class="toast-body" data-vn-toast-text></div></div></template></div>',
		)
		const field = requireValue(root.querySelector('input'))
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const stack = createVeneerToaster(host)
		try {
			field.scrollIntoView({ block: 'end', behavior: 'instant' })
			// The stack stands off the foot, so the field takes the place where the toast lands.
			scrollBy({ top: 50, behavior: 'instant' })
			field.focus({ preventScroll: true })
			expect(style.getPropertyValue(token)).toBe('')
			const toast = requireValue(stack.push({ text: 'Receipt saved.', silent: true }))
			const { top } = host.getBoundingClientRect()
			await waitForFrame()
			// The margin lifts the stack off the foot, and the size counts that gap too.
			expect(parseFloat(style.getPropertyValue(token))).toBeCloseTo(
				document.documentElement.clientHeight - top,
				0,
			)
			await waitForCondition(
				'the field scrolls clear',
				() => field.getBoundingClientRect().bottom <= top + 1,
			)
			scrollBy({ top: -60, behavior: 'instant' })
			const covered = field.getBoundingClientRect().bottom
			expect(covered).toBeGreaterThan(toast.getBoundingClientRect().top)
			// One scroll answers one landing, so two frames show that none follows.
			await waitForFrame()
			await waitForFrame()
			expect(field.getBoundingClientRect().bottom).toBeGreaterThan(
				toast.getBoundingClientRect().top,
			)
			host.classList.replace('bottom-0', 'top-0')
			await expect.poll(() => style.getPropertyValue(token)).toBe('')
			host.classList.replace('top-0', 'bottom-0')
			await expect.poll(() => style.getPropertyValue(token)).not.toBe('')
			stack.toasts.get(toast)?.hide()
			expect(style.getPropertyValue(token)).toBe('')
		} finally {
			stack.destroy()
			root.remove()
			sheet.release()
			scrollTo({ top: 0, behavior: 'instant' })
		}
	})

	it('keeps the larger size on the root while two stacks stand at the foot of the view', async () => {
		const token = '--vn-toaster-size'
		const style = document.documentElement.style
		const root = render(
			[
				[80, 'start'],
				[40, 'end'],
			]
				.map(
					([size, side]) =>
						`<div class="toast-container position-fixed bottom-0 ${side}-0" data-vn-toaster><div class="toast mb-0" style="height: ${size}px" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Saved</div></div>`,
				)
				.join(''),
		)
		const [tall, short] = Array.from(root.querySelectorAll<HTMLElement>('[data-vn-toaster]')).map(
			(host) => createVeneerToaster(host),
		)
		try {
			await expect.poll(() => style.getPropertyValue(token)).toBe('80px')
			tall?.destroy()
			expect(style.getPropertyValue(token)).toBe('40px')
			short?.destroy()
			expect(style.getPropertyValue(token)).toBe('')
		} finally {
			tall?.destroy()
			short?.destroy()
			root.remove()
		}
	})

	it('writes the delay of a timed toast that shows its time left, on no other toast, and restores it on release', async () => {
		await parkPointer()
		const slot = '<div data-vn-toast-time></div>'
		const root = render(
			`<div data-vn-toaster data-vn-limit="4" data-vn-delay="300"><div class="toast" style="color: red" data-vn-silent data-bs-animation="false" data-bs-delay="400">Timed${slot}</div><div class="toast" data-vn-silent data-bs-animation="false" data-bs-autohide="false">Kept${slot}</div><div class="toast" data-vn-silent data-bs-animation="false" data-bs-delay="400">Bare</div><div class="toast" data-vn-silent data-bs-animation="false">Default${slot}</div></div>`,
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const toasts = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
		const stack = createVeneerToaster(host)
		try {
			expect(toasts.map((node) => node.style.getPropertyValue('--vn-toast-delay'))).toStrictEqual([
				'400ms',
				'',
				'',
				'300ms',
			])
			await waitForCondition('the timed toasts leave', () => stack.toasts.size === 1, {
				budget: 2000,
			})
			expect(toasts[0]?.getAttribute('style')).toBe('color: red;')
		} finally {
			stack.destroy()
			root.remove()
		}
	})

	it('drops undefined option leaves so defaults and host markup stand', () => {
		const root = render(
			'<div data-vn-toaster data-vn-limit="2" data-vn-swipeable data-vn-order="descending"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div><div id="plain" data-vn-toaster><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const plain = requireValue(root.querySelector<HTMLElement>('#plain'))
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerToasterPlugin()
		const options = {
			limit: undefined,
			delay: undefined,
			order: undefined,
			swipeable: undefined,
			shortcut: undefined,
			overlay: undefined,
		}
		try {
			Reflect.apply(createVeneerToaster, undefined, [host, options])
			const stack = requireValue(registry.component(plugin, host))
			const first = requireValue(stack.push({ text: 'First', silent: true }))
			const second = requireValue(stack.push({ text: 'Second', silent: true }))
			const third = requireValue(stack.push({ text: 'Third', silent: true }))
			expect([
				host.querySelectorAll('.toast.show').length,
				host.getAttribute('data-vn-toaster-queued'),
				stack.swipes.size,
				Array.from(host.querySelectorAll('.toast'), (node) => node.textContent),
				first.classList.contains('show'),
				second.classList.contains('show'),
				third.classList.contains('show'),
			]).toStrictEqual([2, '1', 3, ['Third', 'Second', 'First'], true, true, false])
			Reflect.apply(createVeneerToaster, undefined, [plain, options])
			const bare = requireValue(registry.component(plugin, plain))
			for (const text of ['One', 'Two', 'Three', 'Four']) bare.push({ text, silent: true })
			expect([
				plain.querySelectorAll('.toast.show').length,
				plain.getAttribute('data-vn-toaster-queued'),
				bare.swipes.size,
				Array.from(plain.querySelectorAll('.toast'), (node) => node.textContent),
			]).toStrictEqual([3, '1', 0, ['One', 'Two', 'Three', 'Four']])
		} finally {
			registry.component(plugin, host)?.destroy()
			registry.component(plugin, plain)?.destroy()
			root.remove()
		}
	})
})
