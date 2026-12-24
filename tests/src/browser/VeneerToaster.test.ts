import type { VeneerRegistryInterface, VeneerToasterInterface } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import {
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
	build,
	parkPointer,
	pressKeys,
	render,
	sendProtocol,
	readAccessibilityNode,
	waitForFrame,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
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
			'<div data-vn-toaster data-vn-hidden-count="authored"><template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span data-vn-toast-text></span></div></template></div>',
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
			expect(toast.visible).toBe(true)
			expect(first.classList.contains('show')).toBe(true)
			expect(waiting.visible).toBe(false)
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
			expect(toast.destroyed).toBe(true)
			expect(first.hasAttribute('data-export-proof')).toBe(false)
			expect(stack.toasts.has(first)).toBe(false)
			expect(stack.holds.has(first)).toBe(false)
			expect(toasts.get(first)).toBe(toast)
			expect(holds.get(first)).toBe(firstHold)
			expect(waiting.visible).toBe(true)
			queuedHold.attributes.acquire(queued, 'data-export-proof')
			queued.setAttribute('data-export-proof', 'held')
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			stack.destroy()
			expect(stack.hold).toBe(hold)
			expect(stack.toasts.size).toBe(0)
			expect(stack.holds.size).toBe(0)
			expect(waiting.destroyed).toBe(true)
			expect(queued.hasAttribute('data-export-proof')).toBe(false)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect(host.getAttribute('data-vn-hidden-count')).toBe('authored')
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
				expect(toast.visible).toBe(!existing)
				expect(toast === incumbent).toBe(existing)
				expect(stack.toasts.has(node)).toBe(!existing)
				expect(stack.holds.has(node)).toBe(!existing)
				requireValue(registries.calls[0]?.[0]).context(plugin).release(stack)
				scope.destroy()
				expect(stack.destroyed).toBe(false)
				expect(toast.destroyed).toBe(!existing)
				stack.destroy()
				expect(toast.destroyed).toBe(!existing)
				expect(host.querySelector('output, [role="alert"]')).toBeNull()
				expect(node.className).toBe('toast')
			} finally {
				scope.destroy()
				stack.destroy()
				incumbent?.destroy()
				root.remove()
			}
		},
	)

	it.each([false, true])('unwinds failed stack setup and acquired children: late=%s', (late) => {
		const root = render(
			'<div data-vn-toaster data-vn-hidden-count="authored"><div class="toast" data-bs-animation="false" data-bs-autohide="false">Port saved</div></div>',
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
			expect(host.getAttribute('data-vn-hidden-count')).toBe('authored')
			expect(host.querySelector('output, [role="alert"]')).toBeNull()
			expect(node.className).toBe('toast')
		} finally {
			attempt(() => registry.component(plugin, host)?.destroy())
			registry.component(createBootstrapToastPlugin(), node)?.destroy()
			root.remove()
		}
	})

	it.each([false, true])(
		'completes every stack cleanup after child release throws: construction=%s',
		(construction) => {
			const root = render(
				'<div data-vn-toaster data-vn-hidden-count="authored"><div class="toast" data-bs-animation="false" data-bs-autohide="false">First receipt</div><div class="toast" data-bs-animation="false" data-bs-autohide="false">Second receipt</div></div>',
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
				expect(children.calls.map(([component]) => component.destroyed)).toEqual([true, true])
				expect(releases.calls).toEqual([['child'], ['child'], ['parent']])
				expect(registry.component(plugin, host)).toBeUndefined()
				for (const [child] of children.calls)
					expect(registry.component(toastPlugin, child.element)).toBeUndefined()
				expect(host.getAttribute('data-vn-hidden-count')).toBe('authored')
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
					attempt(() => child.destroy())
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
			expect(toast.destroyed).toBe(true)
			expect(registry.component(toastPlugin, node)).toBeUndefined()
			const replacement = createBootstrapToast(node, { animation: false })
			stack.destroy()
			scope.destroy()
			expect(replacement.destroyed).toBe(false)
			expect(registry.component(toastPlugin, node)).toBe(replacement)
			replacement.show()
			expect(replacement.visible).toBe(true)
			replacement.destroy()
		} finally {
			scope.destroy()
			stack.destroy()
			registry.component(toastPlugin, node)?.destroy()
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
			expect(host.getAttribute('data-vn-hidden-count')).toBe('1')
			expect(host.querySelector('[data-vn-toaster-more]')?.textContent).toBe('1 more')
			const first = requireValue(host.querySelector<HTMLElement>('.toast'))
			requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), first),
			).hide()
			expect(first.parentElement).toBe(host)
			expect(host.querySelector('.toast.show')?.textContent).toBe('Second')
			expect(host.getAttribute('data-vn-hidden-count')).toBe('0')
			await waitForDelay(30)
		} finally {
			stack.destroy()
			host.remove()
		}
	})

	it('mounts live channels before filling, clears identical repeats, and keeps silent and alert policy', async () => {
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
			stack.push({ text: 'Saved' })
			await expect.poll(() => polite.textContent).toBe('Saved')
			stack.push({ text: 'Saved' })
			expect(polite.textContent).toBe('')
			await expect.poll(() => polite.textContent).toBe('Saved')
			stack.push({ text: 'Quiet', silent: true })
			const warning = requireValue(stack.push({ text: 'Failure', severity: 'alert' }))
			await expect.poll(() => alert.textContent).toBe('Failure')
			await waitForDelay(100)
			expect(warning.classList.contains('show')).toBe(true)
			expect(polite.textContent).not.toBe('Quiet')
			requireValue(
				new VeneerRegistry(document).component(createBootstrapToastPlugin(), warning),
			).hide()
			expect(warning.isConnected).toBe(false)
		} finally {
			stack.destroy()
			host.remove()
		}
	})

	it('refuses authored live roles and destroys a toast removed by its renderer', async () => {
		const host = requireValue(
			render(
				'<div data-vn-toaster><div class="toast" role="status">Double channel</div><div class="toast" aria-live="polite">Double channel</div><div class="toast" data-bs-animation="false"><button>Undo</button></div></div>',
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
			expect(toast.visible).toBe(true)
			node.remove()
			await expect.poll(() => toast.destroyed).toBe(true)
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
			expect(host.getAttribute('data-vn-hidden-count')).toBe('1')
			modal.hide()
			await expect.poll(() => host.querySelectorAll('.toast.show').length).toBe(1)
		} finally {
			stack.destroy()
			modal.destroy()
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
			await expect.poll(() => host.getAttribute('data-vn-hidden-count')).toBe('1')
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

	it('restores authored classes and count, removes clones and channels, and moves no focus on push or destroy', async () => {
		const root = render(
			'<button>Keep focus</button><div data-vn-toaster data-vn-hidden-count="authored"><div class="toast show" data-bs-animation="false">Authored</div><template data-vn-toast><div class="toast" data-bs-animation="false"><div class="toast-body" data-vn-toast-text></div></div></template></div>',
		)
		document.body.append(root)
		const focus = requireValue(root.querySelector<HTMLElement>('button'))
		await userEvent.click(focus)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
		const authored = requireValue(host.querySelector('.toast'))
		const stack = createVeneerToaster(host, { delay: 10000 })
		const clone = requireValue(stack.push({ text: '<b>Plain text</b>' }))
		expect(clone.querySelector('b')).toBeNull()
		expect(document.activeElement).toBe(focus)
		stack.destroy()
		stack.destroy()
		await waitForDelay(30)
		expect(document.activeElement).toBe(focus)
		expect(authored.parentElement).toBe(host)
		expect(authored.className).toBe('toast show')
		expect(clone.parentElement).toBeNull()
		expect(host.querySelector('output, [role="alert"]')).toBeNull()
		expect(host.getAttribute('data-vn-hidden-count')).toBe('authored')
		expect(stack.push({ text: 'Late' })).toBeUndefined()
		root.remove()
	})

	it('validates capacity and explicit delays before owning a stack or cloning a toast', () => {
		const host = document.createElement('div')
		for (const limit of [0, -1, NaN, Infinity, 1.5])
			expect(() => createVeneerToaster(host, { limit })).toThrow('Toast capacity must be positive')
		for (const delay of [-1, NaN, Infinity])
			expect(() => createVeneerToaster(host, { delay })).toThrow('Toast capacity must be positive')
		expect(host.children).toHaveLength(0)
		const stack = createVeneerToaster(host)
		expect(stack.push({ text: 'No template' })).toBeUndefined()
		stack.destroy()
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
			modal.destroy()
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
				oracle.destroy()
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
				expect(controller.visible).toBe(true)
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
				engine.destroy()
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
				expect(controller.visible).toBe(true)
				expect(document.activeElement).toBe(close)
				expect(reached.calls).toEqual([[false]])
				close.addEventListener('keydown', (event) => event.preventDefault(), {
					once: true,
					signal: lifetime.signal,
				})
				close.dispatchEvent(
					new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
				)
				expect(controller.visible).toBe(true)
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
				expect([first?.visible, second?.visible]).toEqual([true, false])
				await userEvent.click(origin)
				await pressKeys('{Tab}')
				expect(document.activeElement).toBe(requireValue(toasts[0]).querySelector('button'))
				await pressKeys('{Enter}')
				await waitForFrame()
				expect(order.calls).toEqual([['admit'], ['release'], ['admit']])
				expect(readings.calls.map(([element]) => element === origin)).toEqual([true])
				expect(document.activeElement).toBe(origin)
				expect(second?.visible).toBe(true)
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
			expect(host.getAttribute('data-vn-hidden-count')).toBe('0')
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
			expect(toast.destroyed).toBe(true)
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
})
