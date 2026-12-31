import type { ShallowRef, VNode } from 'vue'
import {
	createRecorder,
	dropMatrixRow,
	parseMatrix,
	scanMatrix,
	scanMatrixCases,
	scanMatrixIdle,
	scanMatrixSilent,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	adoptSheet,
	measureContrast,
	parseColor,
	readStyle,
	waitForFrame,
} from '@orkestrel/test/browser'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import themes from '../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../dist/src/onehalf/index.css?raw'
import highcontrast from '../../../dist/src/highcontrast/index.css?raw'
import { createForm } from '@orkestrel/form'
import * as browser from '@src/browser'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	BOOTSTRAP_MODAL_EVENTS,
	VENEER_TIMER_EVENTS,
	Veneer,
	VeneerRegistry,
	VeneerSticky,
	createBootstrapAlertPlugin,
	createBootstrapCollapse,
	createBootstrapCollapsePlugin,
	createBootstrapDropdown,
	createBootstrapModal,
	createBootstrapModalPlugin,
	createBootstrapOffcanvas,
	createBootstrapPopover,
	createBootstrapPopoverPlugin,
	createBootstrapToast,
	createVeneer,
	createVeneerCombobox,
	createVeneerDrag,
	createVeneerDragPlugin,
	createVeneerEditor,
	createVeneerForm,
	createVeneerOverflow,
	createVeneerSticky,
	createVeneerStickyPlugin,
	createVeneerTimer,
	createVeneerToaster,
} from '@src/browser'
import { useEngine, useEngineValue } from '@src/vue'
import {
	KeepAlive,
	Suspense,
	Teleport,
	TransitionGroup,
	createApp,
	createCommentVNode,
	createElementBlock,
	defineComponent,
	effectScope,
	h,
	isReadonly,
	isRef,
	nextTick,
	onErrorCaptured,
	openBlock,
	shallowRef,
	useTemplateRef,
	vModelSelect,
	vModelText,
	watch,
	withDirectives,
} from 'vue'
import { describe, expect, it } from 'vitest'
import source from '../../fixtures/matrices/vue.md?raw'
import {
	VUE_BINDINGS,
	VUE_ENGINES,
	buildVueOrders,
	mountVue,
	pressDrag,
	readOverflow,
	readResidue,
	recordWindowErrors,
	walkByParent,
	walkBySibling,
	walkVueHost,
} from '../../setupBrowser.js'

const matrix = parseMatrix('vue', source)

describe('useEngine', () => {
	it('holds one engine at most, on the present host and in step with its reading, through every order of 4 events', async () => {
		const faults: string[] = []
		const orders = buildVueOrders(4)
		for (const order of orders)
			faults.push(...(await walkVueHost(order)).map((fault) => `${order.join(' ')}: ${fault}`))
		expect(orders).toHaveLength(2401)
		expect(faults).toStrictEqual([])
	})

	it('builds after the render that the change of its getter host starts, so create reads the rendered rows', async () => {
		const open = shallowRef(false)
		const rows = createRecorder<readonly [number]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				return useEngine(
					() => (open.value ? host.value : undefined),
					(element) => {
						rows.handler(element.childElementCount)
						return createBootstrapCollapse(element, { toggle: false })
					},
				)
			},
			() => h('div', { ref: 'host', class: 'collapse' }, open.value ? [h('p', 'Berth 7')] : []),
		)
		try {
			await nextTick()
			expect(composed.value).toBeUndefined()
			open.value = true
			await nextTick()
			expect(composed.value).toBeDefined()
			expect(rows.calls).toStrictEqual([[1]])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('builds one time for each element, whatever create reads, and builds again for another key and at each activation', async () => {
		const label = shallowRef('Berth 7')
		const shown = shallowRef(true)
		const builds = createRecorder<readonly [string]>()
		const { composed, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					builds.handler(label.value)
					return createBootstrapCollapse(element, { toggle: false })
				}),
			() => h('div', { ref: 'host', key: label.value === 'Berth 9' ? 1 : 0, class: 'collapse' }),
			() => shown.value,
		)
		try {
			await nextTick()
			const first = requireValue(composed.value)
			label.value = 'Berth 8'
			await nextTick()
			expect(composed.value).toBe(first)
			label.value = 'Berth 9'
			await nextTick()
			expect([first.isDisposed(), composed.value === first]).toStrictEqual([true, false])
			expect(builds.calls).toStrictEqual([['Berth 7'], ['Berth 9']])
			const second = requireValue(composed.value)
			shown.value = false
			await nextTick()
			shown.value = true
			await nextTick()
			const third = requireValue(composed.value)
			expect([third === second, third.element === second.element]).toStrictEqual([false, true])
			expect(builds.calls).toStrictEqual([['Berth 7'], ['Berth 9'], ['Berth 9']])
		} finally {
			unmount()
		}
	})

	it('hands an error of create to the error handler of Vue, and builds on the next host', async () => {
		const key = shallowRef(0)
		const failure = new Error('No berth is free')
		const { root, composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					if (element.id === 'berth-0') throw failure
					return createBootstrapCollapse(element, { toggle: false })
				}),
			() => h('div', { ref: 'host', key: key.value, id: `berth-${key.value}`, class: 'collapse' }),
		)
		try {
			await nextTick()
			expect(errors.calls.map(([error]) => error)).toStrictEqual([failure])
			expect(composed.value).toBeUndefined()
			key.value = 1
			await nextTick()
			expect(errors.count).toBe(1)
			expect(composed.value?.element).toBe(root.querySelector('#berth-1'))
		} finally {
			unmount()
		}
	})

	it('takes the engine that a scope built on the host first, and ends it while the scope lives on', async () => {
		const plugin = createBootstrapPopoverPlugin({ boot: true })
		const scopes = createRecorder<readonly [Veneer]>()
		const { root, composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					scopes.handler(new Veneer(document, { plugins: [plugin] }))
					return createBootstrapPopover(element)
				}),
			() =>
				h('button', {
					ref: 'host',
					type: 'button',
					'data-bs-toggle': 'popover',
					'data-bs-content': 'Berth 7',
				}),
		)
		const button = requireValue(root.querySelector('button'))
		await nextTick()
		const [scope] = requireValue(scopes.calls[0])
		try {
			const popover = requireValue(composed.value)
			const registry = new VeneerRegistry(document)
			expect(registry.component(plugin, button)).toBe(popover)
			unmount()
			expect(popover.isDisposed()).toBe(true)
			expect(registry.component(plugin, button)).toBeUndefined()
			expect(scope.destroyed).toBe(false)
			expect(() => scope.destroy()).not.toThrow()
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
			scope.destroy()
		}
	})

	it('ends the engine that a scope built on the host where create passes options, and builds another with them', async () => {
		const plugin = createBootstrapPopoverPlugin({ boot: true })
		const registry = new VeneerRegistry(document)
		const scopes = createRecorder<readonly [Veneer, browser.BootstrapPopoverInterface]>()
		const { composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					const scope = new Veneer(document, { plugins: [plugin] })
					scopes.handler(scope, requireValue(registry.component(plugin, element)))
					return createBootstrapPopover(element, { content: 'Berth 9', animation: false })
				}),
			() =>
				h('button', {
					ref: 'host',
					type: 'button',
					'data-bs-toggle': 'popover',
					'data-bs-content': 'Berth 7',
				}),
		)
		await nextTick()
		const [scope, first] = requireValue(scopes.calls[0])
		try {
			const popover = requireValue(composed.value)
			expect([popover === first, first.isDisposed()]).toStrictEqual([false, true])
			popover.show()
			expect(popover.tip?.querySelector('.popover-body')?.textContent).toBe('Berth 9')
			unmount()
			expect([popover.isDisposed(), scope.destroyed]).toStrictEqual([true, false])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
			scope.destroy()
		}
	})

	it('leaves a host that Vue renders after the scope alone until start names its page in a post watcher', async () => {
		const plugin = createBootstrapPopoverPlugin({ boot: true })
		const screen = shallowRef('members')
		const served = createRecorder<readonly [boolean]>()
		const { errors, unmount } = mountVue(
			() => {
				const scope = useEngine(
					useTemplateRef<HTMLElement>('host'),
					(element) => new Veneer(element, { plugins: [plugin] }),
				)
				const page = useTemplateRef<HTMLElement>('page')
				watch(
					screen,
					() => {
						const button = requireValue(page.value?.querySelector('button') ?? undefined)
						const registry = new VeneerRegistry(document)
						served.handler(registry.component(plugin, button) !== undefined)
						scope.value?.start(requireValue(page.value ?? undefined))
						served.handler(registry.component(plugin, button) !== undefined)
					},
					{ flush: 'post' },
				)
			},
			() =>
				h('section', { ref: 'host' }, [
					screen.value === 'members'
						? null
						: h('div', { ref: 'page' }, [
								h('button', { type: 'button', 'data-bs-toggle': 'popover', title: 'Berth 7' }),
							]),
				]),
		)
		try {
			await nextTick()
			screen.value = 'board'
			await nextTick()
			expect(served.calls).toStrictEqual([[false], [true]])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('builds the engine of a child ahead of a scope around it at the first mount, with no option of the plugin', async () => {
		const plugin = createVeneerDragPlugin({ layout: 'grid' })
		const drags =
			createRecorder<
				readonly [Readonly<ShallowRef<ReturnType<typeof createVeneerDrag> | undefined>>]
			>()
		const child = defineComponent({
			setup: () => {
				drags.handler(
					useEngine(useTemplateRef<HTMLElement>('list'), (element) => createVeneerDrag(element)),
				)
				return () => h('ol', { ref: 'list', 'data-vn-drag': '' }, [h('li', 'Kiel')])
			},
		})
		const { root, errors, unmount } = mountVue(
			() =>
				useEngine(
					useTemplateRef<HTMLElement>('host'),
					(element) => new Veneer(element, { plugins: [plugin] }),
				),
			() =>
				h('section', { ref: 'host' }, [
					h(child),
					h('ol', { id: 'beside', 'data-vn-drag': '' }, [h('li', 'Tallinn')]),
				]),
		)
		try {
			await nextTick()
			const drag = requireValue(requireValue(drags.calls[0])[0].value)
			const registry = new VeneerRegistry(document)
			const beside = requireValue(root.querySelector<HTMLElement>('#beside'))
			expect(registry.component(plugin, beside)?.layout).toBe('grid')
			expect(registry.component(plugin, drag.element)).toBe(drag)
			expect(drag.layout).toBe('linear')
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it.for([
		{
			act: 'nothing',
			leave: () => undefined,
			left: { backdrop: true, overflow: 'hidden' },
		},
		{
			act: 'stop',
			leave: (scope: Veneer, page: HTMLElement) => scope.stop(page),
			left: { backdrop: false, overflow: '' },
		},
	])(
		'leaves the backdrop and the scroll lock of a modal that the scope opened where Vue removes it, unless a pre watcher calls stop: $act',
		async ({ leave, left }) => {
			const plugin = createBootstrapModalPlugin()
			const screen = shallowRef('members')
			const { root, errors, unmount } = mountVue(
				() => {
					const scope = useEngine(
						useTemplateRef<HTMLElement>('host'),
						(element) => new Veneer(element, { plugins: [plugin] }),
					)
					const page = useTemplateRef<HTMLElement>('page')
					watch(
						screen,
						() => leave(requireValue(scope.value), requireValue(page.value ?? undefined)),
						{ flush: 'pre' },
					)
				},
				() =>
					h('section', { ref: 'host' }, [
						screen.value === 'members'
							? h('div', { ref: 'page' }, [
									h('button', { 'data-bs-toggle': 'modal', 'data-bs-target': '#invite' }, 'Invite'),
									h('div', { id: 'invite', class: 'modal', tabindex: '-1' }, [
										h('div', { class: 'modal-dialog' }, 'Berth 7'),
									]),
								])
							: null,
					]),
			)
			try {
				await nextTick()
				root.querySelector('button')?.click()
				const host = requireValue(root.querySelector<HTMLElement>('#invite'))
				const modal = requireValue(new VeneerRegistry(document).component(plugin, host))
				await waitForCondition('the modal shows', () => modal.phase === 'shown')
				screen.value = 'board'
				await nextTick()
				expect(host.isConnected).toBe(false)
				// No event marks a late release, so the wait spans the frames in which one would come.
				await waitForDelay(250)
				expect({
					backdrop: document.querySelector('.modal-backdrop') !== null,
					overflow: document.body.style.overflow,
				}).toStrictEqual(left)
				unmount()
				expect(document.querySelector('.modal-backdrop')).toBeNull()
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
			}
		},
	)

	it.for([
		{ target: '#overlays', served: true },
		{ target: 'body', served: false },
	])(
		'serves a host that a Teleport puts inside its root, and none outside it: $target',
		async ({ target, served }) => {
			const { errors, unmount } = mountVue(
				() =>
					useEngine(
						useTemplateRef<HTMLElement>('host'),
						(element) => new Veneer(element, { plugins: [createBootstrapAlertPlugin()] }),
					),
				() =>
					h('section', { ref: 'host' }, [
						h(Teleport, { to: target, defer: true }, [
							h('div', { id: 'notice', class: 'alert' }, [
								h('button', { type: 'button', 'data-bs-dismiss': 'alert' }, 'Close'),
							]),
						]),
						h('div', { id: 'overlays' }),
					]),
			)
			try {
				await nextTick()
				const notice = requireValue(document.querySelector<HTMLElement>('#notice'))
				const closes = createRecorder<readonly [Event]>()
				notice.addEventListener('close.bs.alert', (event) => {
					event.preventDefault()
					closes.handler(event)
				})
				notice.querySelector('button')?.click()
				expect(closes.count > 0).toBe(served)
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
			}
		},
	)

	it('ends a scope of other code where create calls createVeneer on its root', async () => {
		const scopes = createRecorder<readonly [Veneer]>()
		const { composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					scopes.handler(new Veneer(element))
					return createVeneer(element)
				}),
			() => h('section', { ref: 'host' }),
		)
		try {
			await nextTick()
			const [scope] = requireValue(scopes.calls[0])
			expect([composed.value === scope, scope.destroyed]).toStrictEqual([true, false])
			unmount()
			expect(scope.destroyed).toBe(true)
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('builds a scope whose plugins answer on the root, and ends the scope with the engines it built', async () => {
		const plugin = createBootstrapCollapsePlugin()
		const { root, composed, errors, unmount } = mountVue(
			() =>
				useEngine(
					useTemplateRef<HTMLElement>('host'),
					(element) => new Veneer(element, { plugins: [plugin] }),
				),
			() =>
				h('section', { ref: 'host' }, [
					h('button', { 'data-bs-toggle': 'collapse', 'data-bs-target': '#berths' }, 'Berths'),
					h('div', { id: 'berths', class: 'collapse' }, 'Berth 7'),
				]),
		)
		try {
			await nextTick()
			const scope = requireValue(composed.value)
			expect(scope.root).toBe(root.querySelector('section'))
			root.querySelector('button')?.click()
			const panel = requireValue(root.querySelector<HTMLElement>('#berths'))
			const collapse = requireValue(new VeneerRegistry(document).component(plugin, panel))
			await waitForCondition('the panel shows', () => collapse.phase === 'shown')
			unmount()
			expect([scope.destroyed, collapse.isDisposed(), composed.value]).toStrictEqual([
				true,
				true,
				undefined,
			])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('shares one engine across two useEngine calls on one host ref, runs destroy once, and frees the host on unmount', async () => {
		const plugin = createVeneerStickyPlugin()
		const releases = createRecorder<readonly [ReturnType<typeof createVeneerSticky>]>()
		const { root, composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				return [
					useEngine(host, (element) => {
						const registry = new VeneerRegistry(element.ownerDocument)
						return registry.settle(
							plugin,
							element,
							{},
							(context) =>
								new VeneerSticky(element, {
									...context,
									release: (component) => {
										releases.handler(component)
										context.release(component)
									},
								}),
						)
					}),
					useEngine(host, (element) => createVeneerSticky(element)),
				] as const
			},
			() => h('header', { ref: 'host' }, 'Berth 7'),
		)
		try {
			await nextTick()
			const [first, second] = composed
			const element = requireValue(root.querySelector<HTMLElement>('header'))
			const sticky = requireValue(first.value)
			const registry = new VeneerRegistry(document)
			expect(second.value).toBe(sticky)
			expect(registry.component(plugin, element)).toBe(sticky)
			expect(errors.calls).toStrictEqual([])
			unmount()
			expect([first.value, second.value, sticky.destroyed]).toStrictEqual([
				undefined,
				undefined,
				true,
			])
			expect(releases.calls).toStrictEqual([[sticky]])
			expect(registry.component(plugin, element)).toBeUndefined()
			const fresh = createVeneerSticky(element)
			try {
				expect(fresh).not.toBe(sticky)
				expect(fresh.destroyed).toBe(false)
				expect(registry.component(plugin, element)).toBe(fresh)
			} finally {
				fresh.destroy()
			}
		} finally {
			unmount()
		}
	})

	it.for([
		{ earlier: {}, later: {}, shared: true },
		{ earlier: { focus: false }, later: {}, shared: true },
		{ earlier: { focus: false }, later: { focus: false }, shared: true },
		{ earlier: {}, later: { focus: false }, shared: false },
	])(
		'shares one engine between two components until the first of them leaves, unless the later call alone passes options: $earlier, $later',
		async ({ earlier, later, shared }) => {
			const open = shallowRef(true)
			const held =
				createRecorder<
					readonly [Readonly<ShallowRef<ReturnType<typeof createBootstrapModal> | undefined>>]
				>()
			const { composed, errors, unmount } = mountVue(
				() => {
					const host = useTemplateRef<HTMLElement>('host')
					const child = defineComponent({
						setup: () => {
							held.handler(useEngine(host, (element) => createBootstrapModal(element, earlier)))
							return () => h('p', 'Berth 7')
						},
					})
					return {
						child,
						modal: useEngine(host, (element) => createBootstrapModal(element, later)),
					}
				},
				({ child }) => [h('div', { ref: 'host', class: 'modal' }), open.value ? h(child) : null],
			)
			try {
				await nextTick()
				// Vue mounts the child first, so its call is the earlier one.
				const [ref] = requireValue(held.calls[0])
				const first = requireValue(ref.value)
				const second = requireValue(composed.modal.value)
				expect([first === second, first.isDisposed(), second.isDisposed()]).toStrictEqual([
					shared,
					!shared,
					false,
				])
				open.value = false
				await nextTick()
				expect([ref.value, second.isDisposed()]).toStrictEqual([undefined, shared])
				expect(composed.modal.value).toBe(second)
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
			}
		},
	)

	it('keeps an engine that other code ends, and its last value, because the end dispatches no event', async () => {
		const events = createRecorder<readonly [Event]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const modal = useEngine(useTemplateRef<HTMLElement>('modal'), (element) =>
					createBootstrapModal(element),
				)
				const timer = useEngine(useTemplateRef<HTMLElement>('timer'), (element) =>
					createVeneerTimer(element),
				)
				return {
					modal,
					timer,
					shown: useEngineValue(modal, Object.values(BOOTSTRAP_MODAL_EVENTS), (engine) =>
						engine.isShown(),
					),
					phase: useEngineValue(
						timer,
						Object.values(VENEER_TIMER_EVENTS),
						(engine) => engine.phase,
					),
				}
			},
			() => [
				h('div', { ref: 'modal', class: 'modal' }),
				h('div', { ref: 'timer', 'data-vn-timer': '' }, [h('span', { 'data-vn-timer-text': '' })]),
			],
		)
		try {
			await nextTick()
			const modal = requireValue(composed.modal.value)
			const timer = requireValue(composed.timer.value)
			modal.show()
			timer.start()
			await waitForCondition('the modal shows', () => modal.phase === 'shown')
			for (const name of Object.values(BOOTSTRAP_MODAL_EVENTS))
				modal.element.addEventListener(name, events.handler)
			for (const name of Object.values(VENEER_TIMER_EVENTS))
				timer.element.addEventListener(name, events.handler)
			modal.dispose()
			timer.destroy()
			// No event marks the end, so the wait spans the frames in which a late one would come.
			await waitForDelay(50)
			expect(events.calls).toStrictEqual([])
			expect([modal.isShown(), timer.phase]).toStrictEqual([false, 'paused'])
			expect([composed.shown.value, composed.phase.value]).toStrictEqual([true, 'active'])
			expect([composed.modal.value, composed.timer.value]).toStrictEqual([modal, timer])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it.for([
		{
			family: 'Modal',
			classes: 'modal fade',
			create: (element: HTMLElement, hidden: () => void) =>
				createBootstrapModal(element, { on: { hidden } }),
		},
		{
			family: 'Offcanvas',
			classes: 'offcanvas',
			create: (element: HTMLElement, hidden: () => void) =>
				createBootstrapOffcanvas(element, { on: { hidden } }),
		},
		{
			family: 'Toast',
			classes: 'toast fade',
			create: (element: HTMLElement, hidden: () => void) =>
				createBootstrapToast(element, { autohide: false, on: { hidden } }),
		},
	])(
		'fires hidden after the motion of a $family whose hook removes the host, and none where the host leaves first',
		async ({ classes, create }) => {
			const open = shallowRef(true)
			const hides = createRecorder<readonly [boolean]>()
			const { root, composed, errors, unmount } = mountVue(
				() =>
					useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
						create(element, () => {
							hides.handler(element.isConnected)
							open.value = false
						}),
					),
				() =>
					open.value
						? h(
								'div',
								{ ref: 'host', class: classes, tabindex: '-1', style: 'transition: opacity 100ms' },
								[h('div', { class: 'modal-dialog', style: 'transition: transform 100ms' })],
							)
						: null,
			)
			try {
				await nextTick()
				const first = requireValue(composed.value)
				first.show()
				await waitForCondition('the first shows', () => first.phase === 'shown')
				first.hide()
				expect([first.phase, hides.count]).toStrictEqual(['hiding', 0])
				await waitForCondition('the first hides', () => hides.count === 1)
				await nextTick()
				expect([first.isDisposed(), composed.value, root.childElementCount]).toStrictEqual([
					true,
					undefined,
					0,
				])
				open.value = true
				await nextTick()
				const second = requireValue(composed.value)
				second.show()
				await waitForCondition('the second shows', () => second.phase === 'shown')
				open.value = false
				await nextTick()
				expect(second.isDisposed()).toBe(true)
				// The motion takes 100 ms, so a `hidden` that the end left queued comes inside this wait.
				await waitForDelay(250)
				expect(hides.calls).toStrictEqual([[true]])
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
			}
		},
	)

	it('reports VENEER_ROOT for a scope on a root that has one, and leaves the first scope alive', async () => {
		const { composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				return [
					useEngine(host, (element) => new Veneer(element)),
					useEngine(host, (element) => new Veneer(element)),
				] as const
			},
			() => h('section', { ref: 'host' }),
		)
		try {
			await nextTick()
			const [first, second] = composed
			const scope = requireValue(first.value)
			expect(errors.calls.map(([error]) => error)).toStrictEqual([
				expect.objectContaining({ code: 'VENEER_ROOT' }),
			])
			expect([scope.destroyed, second.value]).toStrictEqual([false, undefined])
			unmount()
			expect(scope.destroyed).toBe(true)
		} finally {
			unmount()
		}
	})

	it.for([false, true])(
		'follows a host in a Teleport, keeps its engine through a move to another target, and ends it: defer=%s',
		async (defer) => {
			const targets = ['aside', 'footer'].map((name) =>
				document.body.appendChild(document.createElement(name)),
			)
			const target = shallowRef(targets[0])
			const { composed, errors, unmount } = mountVue(
				() =>
					useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
						createBootstrapCollapse(element, { toggle: false }),
					),
				() =>
					h(Teleport, { to: target.value, defer }, [h('div', { ref: 'host', class: 'collapse' })]),
			)
			try {
				await nextTick()
				await nextTick()
				const collapse = requireValue(composed.value)
				expect(collapse.element.parentElement).toBe(targets[0])
				target.value = targets[1]
				await nextTick()
				expect(composed.value).toBe(collapse)
				expect([collapse.isDisposed(), collapse.element.parentElement]).toStrictEqual([
					false,
					targets[1],
				])
				unmount()
				expect([collapse.isDisposed(), composed.value]).toStrictEqual([true, undefined])
				expect(targets.map(({ childElementCount }) => childElementCount)).toStrictEqual([0, 0])
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
				for (const element of targets) element.remove()
			}
		},
	)

	it.for(['showing', 'shown', 'hiding'] as const)(
		'leaves no backdrop, no body style, and no focus trap where the component unmounts while a modal is %s',
		async (phase) => {
			const outside = document.body.appendChild(document.createElement('button'))
			const before = readResidue()
			const { composed, errors, unmount } = mountVue(
				() =>
					useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
						createBootstrapModal(element),
					),
				() =>
					h('div', { ref: 'host', class: 'modal fade', tabindex: '-1' }, [
						h('div', { class: 'modal-dialog', style: 'transition: transform 200ms' }, [
							h('button', { type: 'button' }, 'Close'),
						]),
					]),
			)
			try {
				await nextTick()
				const modal = requireValue(composed.value)
				modal.show()
				await waitForCondition(
					'the modal shows',
					() => phase === 'showing' || modal.phase === 'shown',
				)
				outside.focus()
				const trapped = document.activeElement !== outside
				modal[phase === 'hiding' ? 'hide' : 'isShown']()
				expect(modal.phase).toBe(phase)
				expect(trapped).toBe(phase !== 'showing')
				expect(document.querySelector('.modal-backdrop')).not.toBeNull()
				expect(document.body.style.overflow).toBe('hidden')
				unmount()
				outside.focus()
				expect(document.activeElement).toBe(outside)
				expect(readResidue()).toStrictEqual(before)
				// A transition of 200 ms that the unmount left running would write after it.
				await waitForDelay(250)
				expect(readResidue()).toStrictEqual(before)
				expect(document.activeElement).toBe(outside)
				expect(modal.isDisposed()).toBe(true)
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
				outside.remove()
			}
		},
	)

	it('carries v-model to a combobox and back, and shows a value of the model after refresh', async () => {
		const model = shallowRef('Kiel')
		const fields = createRecorder<readonly [string | undefined, string | undefined]>()
		const posts = createRecorder<readonly [string, string | undefined]>()
		const { root, composed, errors, unmount } = mountVue(
			() => {
				const combobox = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerCombobox(element),
				)
				watch(model, (value) => posts.handler(value, combobox.value?.control.value), {
					flush: 'post',
				})
				// Vue writes a select after a post watcher runs, so the refresh waits for the whole flush.
				watch(model, () =>
					nextTick(() => {
						const stale = combobox.value?.input.value
						combobox.value?.refresh()
						fields.handler(stale, combobox.value?.input.value)
					}),
				)
				return combobox
			},
			() =>
				h('div', { ref: 'host', 'data-vn-combobox': '' }, [
					withDirectives(
						h(
							'select',
							{
								'aria-label': 'Port',
								'onUpdate:modelValue': (value: string) => {
									model.value = value
								},
							},
							['Kiel', 'Tallinn', 'Gdynia'].map((port) => h('option', port)),
						),
						[[vModelSelect, model.value]],
					),
					h('input', { type: 'text', autocomplete: 'off', 'aria-label': 'Port', hidden: true }),
					h('div', { class: 'dropdown-menu', popover: 'manual' }, [
						h('div', { role: 'listbox', 'aria-label': 'Ports' }),
						h('p', { 'data-vn-empty': '' }, 'No matching ports'),
					]),
				]),
		)
		try {
			await nextTick()
			const combobox = requireValue(composed.value)
			expect([combobox.value, combobox.input.value]).toStrictEqual(['Kiel', 'Kiel'])
			combobox.select(requireValue(combobox.listbox.querySelectorAll<HTMLElement>('[role]')[1]))
			expect(model.value).toBe('Tallinn')
			await waitForCondition('the choice refreshes the field', () => fields.count === 1)
			expect(combobox.input.value).toBe('Tallinn')
			fields.clear()
			posts.clear()
			model.value = 'Gdynia'
			await waitForCondition('the model refreshes the field', () => fields.count === 1)
			expect(posts.calls).toStrictEqual([['Gdynia', 'Tallinn']])
			expect(fields.calls).toStrictEqual([['Tallinn', 'Gdynia']])
			expect(root.querySelector('select')?.value).toBe('Gdynia')
			expect(composed.value).toBe(combobox)
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('carries v-model to an editor and back, and shows a value of the model after refresh', async () => {
		const model = shallowRef('<p>Seal</p>')
		const regions = createRecorder<readonly [string | undefined, string | undefined]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const editor = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerEditor(element),
				)
				watch(model, () =>
					nextTick(() => {
						const stale = editor.value?.region.textContent
						editor.value?.refresh()
						regions.handler(stale, editor.value?.region.textContent)
					}),
				)
				return editor
			},
			() =>
				h('div', { ref: 'host', 'data-vn-editor': '' }, [
					h('div', {
						contenteditable: 'true',
						role: 'textbox',
						'aria-label': 'Note',
						'data-vn-editor-region': '',
					}),
					withDirectives(
						h('textarea', {
							hidden: true,
							'data-vn-editor-control': '',
							'onUpdate:modelValue': (value: string) => {
								model.value = value
							},
						}),
						[[vModelText, model.value]],
					),
				]),
		)
		try {
			await nextTick()
			const editor = requireValue(composed.value)
			expect(editor.region.textContent).toBe('Seal')
			editor.region.focus()
			document.getSelection()?.selectAllChildren(editor.region)
			document.execCommand('insertText', false, 'Late')
			await waitForCondition('the editor writes the model', () => model.value.includes('Late'))
			await waitForCondition('the text refreshes the region', () => regions.count === 1)
			// A refresh from the text of the person leaves the caret where it stands.
			document.execCommand('insertText', false, 'r')
			expect(editor.region.textContent).toBe('Later')
			await waitForCondition('the next text refreshes the region', () => regions.count === 2)
			regions.clear()
			model.value = '<p>Docked</p>'
			await waitForCondition('the model refreshes the region', () => regions.count === 1)
			expect(regions.calls).toStrictEqual([['Later', 'Docked']])
			expect([composed.value, model.value]).toStrictEqual([editor, '<p>Docked</p>'])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it.for([
		{
			binding: ':value',
			control: (text: string) => h('input', { name: 'title', value: text }),
		},
		{
			binding: 'v-model',
			control: (text: string) =>
				withDirectives(h('input', { name: 'title', 'onUpdate:modelValue': () => undefined }), [
					[vModelText, text],
				]),
		},
	])(
		'lets a render with $binding write over a form control, whose document takes it at the submit and outlives the engine',
		async ({ control }) => {
			const count = shallowRef(0)
			const titles = createRecorder<readonly [unknown]>()
			const model = createForm(
				{ fields: [{ name: 'title', control: 'text' }] },
				{ values: { title: 'Draft' } },
			)
			const { root, composed, errors, unmount } = mountVue(
				() =>
					useEngine(useTemplateRef<HTMLFormElement>('host'), (element) =>
						createVeneerForm(element, {
							document: model,
							on: { submit: ({ detail }) => titles.handler(detail.submission.values['title']) },
						}),
					),
				() => h('form', { ref: 'host' }, [h('p', String(count.value)), control('Draft')]),
			)
			try {
				await nextTick()
				const form = requireValue(composed.value)
				const input = requireValue(root.querySelector('input'))
				model.fill('title', 'Harbor')
				expect(input.value).toBe('Harbor')
				count.value += 1
				await nextTick()
				expect([input.value, model.values['title']]).toStrictEqual(['Draft', 'Harbor'])
				form.element.requestSubmit()
				expect([titles.calls, model.values['title']]).toStrictEqual([[['Draft']], 'Draft'])
				requireValue(model.pending)
				model.abort(requireValue(model.pending))
				unmount()
				expect(form.destroyed).toBe(true)
				model.fill('title', 'Quay')
				expect(model.values['title']).toBe('Quay')
				expect(errors.calls).toStrictEqual([])
			} finally {
				unmount()
				model.destroy()
			}
		},
	)

	it.for(VUE_ENGINES)(
		'keeps the engine of $name and what it wrote through a render, and ends it at the unmount',
		async ({ name, execute }) => {
			const beside: Readonly<Record<string, readonly string[]>> = {
				createBootstrapOffcanvas: ['div'],
				createVeneerDrag: ['output'],
				createVeneerTagger: ['output'],
				createVeneerTree: ['output'],
			}
			const { authored, written, kept, siblings, ...rest } = await execute()
			expect(siblings).toStrictEqual(beside[name] ?? [])
			expect(written).not.toStrictEqual(authored)
			expect(kept).toStrictEqual(written)
			expect(rest).toStrictEqual({
				same: true,
				text: expect.stringMatching(/^Render 1 .*1$/su),
				ended: true,
				residue: [],
				errors: [],
			})
		},
	)

	it('has one engine row for each factory but the one of a scope', () => {
		expect(VUE_ENGINES.map(({ name }) => name).toSorted()).toStrictEqual(
			Object.keys(browser)
				.filter((name) => /^create(?!.*Plugins?$)/u.test(name) && name !== 'createVeneer')
				.toSorted(),
		)
	})

	it.for(VUE_BINDINGS)(
		'shows whose write a render leaves as vue.md rules: $kind, $binding, $change, $path, $event',
		async ({ execute, ...subject }) => {
			const shows = await execute()
			const rule = shows === 'both' ? 'allowed' : 'refused'
			expect(scanMatrixCases(matrix, [{ subject, observed: { shows, rule } }])).toStrictEqual([])
		},
	)

	it('ends the engine when a sync watcher throws at its write', async () => {
		const failure = new Error('The sync watcher failed')
		const built = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const { composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					const collapse = createBootstrapCollapse(element, { toggle: false })
					built.handler(collapse)
					return collapse
				}),
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		const stop = watch(
			composed,
			() => {
				throw failure
			},
			{ flush: 'sync' },
		)
		try {
			await nextTick()
			const [collapse] = requireValue(built.calls[0])
			expect(errors.calls.map(([error]) => error)).toStrictEqual([failure])
			stop()
			unmount()
			expect(collapse.isDisposed()).toBe(true)
			expect(composed.value).toBeUndefined()
		} finally {
			stop()
			unmount()
		}
	})

	it('returns shallow readonly refs that keep their values on outside writes, work with useEngineValue, and unwrap in a template', async () => {
		const captured =
			createRecorder<
				readonly [
					Readonly<ShallowRef<ReturnType<typeof createBootstrapCollapse> | undefined>>,
					Readonly<ShallowRef<boolean | undefined>>,
				]
			>()
		const component = defineComponent({
			setup() {
				const host = useTemplateRef<HTMLElement>('host')
				const collapse = useEngine(host, (element) =>
					createBootstrapCollapse(element, { toggle: false }),
				)
				const shown = useEngineValue(collapse, [BOOTSTRAP_COLLAPSE_EVENTS.shown], (engine) =>
					engine.isShown(),
				)
				captured.handler(collapse, shown)
				return { collapse, shown }
			},
			render() {
				return h('section', [
					h('div', { ref: 'host', id: 'berth-7', class: 'collapse' }),
					h('output', `${this.collapse?.element.id ?? 'none'}:${String(this.shown)}`),
				])
			},
		})
		const app = createApp(component)
		const root = document.body.appendChild(document.createElement('main'))
		app.mount(root)
		try {
			await nextTick()
			const [collapse, shown] = requireValue(captured.calls[0])
			const live = requireValue(collapse.value)
			expect([
				isRef(collapse),
				isRef(shown),
				isReadonly(collapse),
				isReadonly(shown),
			]).toStrictEqual([true, true, true, true])
			Reflect.set(collapse, 'value', undefined)
			Reflect.set(shown, 'value', true)
			expect([collapse.value, shown.value]).toStrictEqual([live, false])
			expect(root.querySelector('output')?.textContent).toBe('berth-7:false')
			live.show()
			await waitForCondition('the ref follows the opening', () => shown.value === true)
			await nextTick()
			expect(root.querySelector('output')?.textContent).toBe('berth-7:true')
			app.unmount()
			expect([collapse.value, shown.value, live.isDisposed()]).toStrictEqual([
				undefined,
				undefined,
				true,
			])
		} finally {
			app.unmount()
			root.remove()
		}
	})

	it('has a rendered binding for each row of vue.md, and one row for each binding', () => {
		const subjects = VUE_BINDINGS.map(({ execute: _execute, ...subject }) => subject)
		expect(scanMatrix(matrix)).toStrictEqual([])
		expect(scanMatrixIdle(matrix, subjects)).toStrictEqual([])
		expect(
			matrix.rows.filter(
				({ id, state }) =>
					state !== 'out' &&
					scanMatrixSilent(dropMatrixRow(matrix, id), subjects, 'shows').length === 0,
			),
		).toStrictEqual([])
	})

	it('keeps the static class and erases engine classes when a bound class beside it empties', async () => {
		const bound = shallowRef<string | null | undefined>('wide')
		const { composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
			() => h('div', { ref: 'host', class: ['modal', bound.value] }),
		)
		try {
			await nextTick()
			const modal = requireValue(composed.value)
			modal.show()
			await waitForCondition('the modal shows', () => modal.phase === 'shown')
			expect([
				modal.element.classList.contains('modal'),
				modal.element.classList.contains('wide'),
				modal.element.classList.contains('show'),
			]).toStrictEqual([true, true, true])
			bound.value = null
			await nextTick()
			expect([
				modal.element.classList.contains('modal'),
				modal.element.classList.contains('wide'),
				modal.element.classList.contains('show'),
			]).toStrictEqual([true, false, false])
			modal.element.classList.add('show')
			bound.value = 'wide'
			await nextTick()
			modal.element.classList.add('show')
			bound.value = undefined
			await nextTick()
			expect([
				modal.element.classList.contains('modal'),
				modal.element.classList.contains('wide'),
				modal.element.classList.contains('show'),
			]).toStrictEqual([true, false, false])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
		expect(document.body.classList.contains('modal-open')).toBe(false)
	})

	it('puts the children of a native template on the element, and fills its content fragment through v-html', async () => {
		const markup =
			'<div class="toast" data-bs-animation="false"><span data-vn-toast-text></span></div>'
		const { root, composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerToaster(element)),
			() =>
				h('div', { ref: 'host', 'data-vn-toaster': '' }, [
					h('template', { 'data-vn-toast': 'child' }, [
						h('div', { class: 'toast', 'data-bs-animation': 'false' }, [
							h('span', { 'data-vn-toast-text': '' }),
						]),
					]),
					h('template', { 'data-vn-toast': 'html', innerHTML: markup }),
				]),
		)
		try {
			await nextTick()
			const toaster = requireValue(composed.value)
			const child = requireValue(root.querySelector<HTMLTemplateElement>('[data-vn-toast="child"]'))
			const html = requireValue(root.querySelector<HTMLTemplateElement>('[data-vn-toast="html"]'))
			expect([child.childElementCount, child.content.childElementCount]).toStrictEqual([1, 0])
			expect([html.childElementCount, html.content.childElementCount]).toStrictEqual([0, 1])
			expect(() =>
				toaster.push({ text: 'Berth 7', template: 'child', autohide: false, silent: true }),
			).toThrow(expect.objectContaining({ code: 'TOASTER_ANATOMY' }))
			const toast = requireValue(
				toaster.push({ text: 'Berth 7', template: 'html', autohide: false, silent: true }),
			)
			expect(toast.textContent).toBe('Berth 7')
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('leaves no backdrop, no body style, and no focus trap on KeepAlive deactivation, and builds a closed modal at the next activation', async () => {
		const shown = shallowRef(true)
		const outside = document.body.appendChild(document.createElement('button'))
		const { composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createBootstrapModal(element)),
			() =>
				h('div', { ref: 'host', class: 'modal fade', tabindex: '-1' }, [
					h('div', { class: 'modal-dialog', style: 'transition: transform 200ms' }, [
						h('button', { type: 'button' }, 'Close'),
					]),
				]),
			() => shown.value,
		)
		try {
			const before = readResidue()
			await nextTick()
			const first = requireValue(composed.value)
			first.show()
			await waitForCondition('the modal shows', () => first.phase === 'shown')
			outside.focus()
			expect(document.activeElement).not.toBe(outside)
			expect(document.querySelector('.modal-backdrop')).not.toBeNull()
			expect(document.body.style.overflow).toBe('hidden')
			shown.value = false
			await nextTick()
			outside.focus()
			expect([first.isDisposed(), composed.value, document.activeElement]).toStrictEqual([
				true,
				undefined,
				outside,
			])
			expect(readResidue()).toStrictEqual(before)
			// A transition of 200 ms that deactivation left active would write after it.
			await waitForDelay(250)
			expect(readResidue()).toStrictEqual(before)
			shown.value = true
			await nextTick()
			const second = requireValue(composed.value)
			expect([
				second === first,
				second.element === first.element,
				second.isShown(),
				second.phase,
			]).toStrictEqual([false, true, false, 'hidden'])
			expect(second.element.classList.contains('show')).toBe(false)
			expect(readResidue()).toStrictEqual(before)
			outside.focus()
			expect(document.activeElement).toBe(outside)
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
			outside.remove()
		}
	})

	it('refuses a VeneerDrag commit over a Vue list because commit returns before Vue renders', async () => {
		const rows = shallowRef<readonly string[]>(['Kiel', 'Tallinn', 'Antwerp'])
		const commits = createRecorder<readonly [readonly string[], number]>()
		const outcomes = createRecorder<readonly [string]>()
		const { composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerDrag(element, {
						commit: ({ keys, to }) => {
							commits.handler(keys, to)
							rows.value = rows.value.filter((row) => !keys.includes(row)).toSpliced(to, 0, ...keys)
							return true
						},
						on: { end: (event) => outcomes.handler(event.detail.outcome) },
					}),
				),
			() =>
				h(
					'ol',
					{ ref: 'host', 'data-vn-drag': '' },
					rows.value.map((row) =>
						h('li', { key: row, 'data-vn-key': row, draggable: true, tabindex: 0 }, row),
					),
				),
		)
		try {
			await nextTick()
			const drag = requireValue(composed.value)
			pressDrag(drag)
			expect(commits.calls).toStrictEqual([[['Kiel'], 1]])
			expect(outcomes.calls).toStrictEqual([['unchanged']])
			expect(Array.from(drag.element.children, ({ textContent }) => textContent)).toStrictEqual([
				'Kiel',
				'Tallinn',
				'Antwerp',
			])
			await nextTick()
			expect(Array.from(drag.element.children, ({ textContent }) => textContent)).toStrictEqual([
				'Tallinn',
				'Kiel',
				'Antwerp',
			])
			// VeneerDrag writes its status output in a zero-delay timer after an accepted move.
			await waitForDelay(50)
			const output = requireValue(drag.element.parentElement?.querySelector('output'))
			expect(output).toBe(drag.element.nextElementSibling)
			expect(output.value).toBe('')
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('writes no status sentence when a move hook prevents a VeneerDrag move', async () => {
		const rows = shallowRef<readonly string[]>(['Kiel', 'Tallinn', 'Antwerp'])
		const outcomes = createRecorder<readonly [string]>()
		const { root, composed, errors, unmount } = mountVue(
			() => ({
				prevented: useEngine(useTemplateRef<HTMLElement>('prevented'), (element) =>
					createVeneerDrag(element, {
						on: {
							move: (event) => {
								event.preventDefault()
								rows.value = ['Tallinn', 'Antwerp', 'Kiel']
							},
							end: (event) => outcomes.handler(event.detail.outcome),
						},
					}),
				),
				defaulted: useEngine(useTemplateRef<HTMLElement>('defaulted'), (element) =>
					createVeneerDrag(element),
				),
			}),
			() => [
				h(
					'ol',
					{ ref: 'prevented', id: 'prevented', 'data-vn-drag': '' },
					rows.value.map((row) => h('li', { key: row, draggable: true, tabindex: 0 }, row)),
				),
				h('ol', { ref: 'defaulted', id: 'defaulted', 'data-vn-drag': '' }, [
					h('li', { draggable: true, tabindex: 0 }, 'Kiel'),
					h('li', { draggable: true, tabindex: 0 }, 'Tallinn'),
				]),
			],
		)
		try {
			await nextTick()
			const prevented = requireValue(composed.prevented.value)
			const defaulted = requireValue(composed.defaulted.value)
			pressDrag(prevented)
			const pressed = requireValue(prevented.element.firstElementChild ?? undefined)
			expect(document.activeElement).toBe(pressed)
			await nextTick()
			expect(prevented.element.lastElementChild).toBe(pressed)
			expect(document.activeElement).toBe(document.body)
			pressDrag(defaulted)
			await nextTick()
			const outputs = Array.from(root.querySelectorAll('output'))
			const preventedOutput = requireValue(outputs[0])
			const defaultedOutput = requireValue(outputs[1])
			expect([preventedOutput, defaultedOutput]).toStrictEqual([
				prevented.element.nextElementSibling,
				defaulted.element.nextElementSibling,
			])
			await waitForCondition(
				'the unprevented move writes its sentence',
				() => defaultedOutput.value !== '',
			)
			// The prevented move ran first, so the unprevented output settles after a prevented one would have.
			await waitForDelay(50)
			expect(outcomes.calls).toStrictEqual([['unchanged']])
			expect(preventedOutput.value).toBe('')
			expect(preventedOutput.classList.contains('visually-hidden')).toBe(true)
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it.for([
		{
			origin: 'create',
			compose: (failure: Error): Readonly<ShallowRef<unknown>> =>
				useEngine(useTemplateRef<HTMLElement>('host'), () => {
					throw failure
				}),
		},
		{
			origin: 'the first read',
			compose: (failure: Error): Readonly<ShallowRef<unknown>> =>
				useEngineValue(
					useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
						createBootstrapCollapse(element, { toggle: false }),
					),
					[],
					() => {
						throw failure
					},
				),
		},
	])(
		'sends an error of $origin to onErrorCaptured of a parent and then app.config.errorHandler unless onErrorCaptured returns false',
		async ({ compose }) => {
			const failure = new Error('No berth is free')
			const runs: Array<readonly [readonly unknown[], unknown]> = []
			for (const stop of [false, true]) {
				const order = createRecorder<readonly [string, unknown]>()
				const held = createRecorder<readonly [Readonly<ShallowRef<unknown>>]>()
				const child = defineComponent({
					setup: () => {
						held.handler(compose(failure))
						return () => h('div', { ref: 'host', class: 'collapse' })
					},
				})
				const parent = defineComponent({
					setup: () => {
						onErrorCaptured((error) => {
							order.handler('captured', error)
							return stop ? false : undefined
						})
						return () => h(child)
					},
				})
				const app = createApp(parent)
				Object.assign(app.config, {
					errorHandler: (error: unknown) => order.handler('handler', error),
				})
				const root = document.body.appendChild(document.createElement('main'))
				app.mount(root)
				try {
					await nextTick()
					const [answer] = requireValue(held.calls[0])
					runs.push([order.calls, answer.value])
				} finally {
					app.unmount()
					root.remove()
				}
			}
			expect(runs).toStrictEqual([
				[
					[
						['captured', failure],
						['handler', failure],
					],
					undefined,
				],
				[[['captured', failure]], undefined],
			])
		},
	)

	it('ends a modal and drops its backdrop, body style, and focus trap while a Suspense branch waits, and after returning to the first branch', async () => {
		const branch = shallowRef<'first' | 'second'>('first')
		const open = shallowRef(true)
		const errors = createRecorder<readonly [unknown]>()
		const held =
			createRecorder<
				readonly [Readonly<ShallowRef<ReturnType<typeof createBootstrapModal> | undefined>>]
			>()
		const outside = document.body.appendChild(document.createElement('button'))
		const gate = Promise.withResolvers<void>()
		const firstBranch = defineComponent({
			setup: () => {
				const modal = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createBootstrapModal(element),
				)
				held.handler(modal)
				return () =>
					open.value
						? h('div', { ref: 'host', class: 'modal fade', tabindex: '-1' }, [
								h('div', { class: 'modal-dialog' }, [h('button', { type: 'button' }, 'Close')]),
							])
						: null
			},
		})
		const secondBranch = defineComponent({
			setup: async () => {
				await gate.promise
				return () => h('p', 'Second')
			},
		})
		const app = createApp({
			render: () =>
				h(Suspense, null, {
					default: () =>
						branch.value === 'first'
							? h(firstBranch, { key: 'first' })
							: h(secondBranch, { key: 'second' }),
				}),
		})
		app.config.errorHandler = errors.handler
		const root = document.body.appendChild(document.createElement('main'))
		const before = readResidue()
		app.mount(root)
		try {
			await nextTick()
			const [modalRef] = requireValue(held.calls[0])
			const modal = requireValue(modalRef.value)
			modal.show()
			await waitForCondition('the modal shows', () => modal.phase === 'shown')
			outside.focus()
			expect(document.activeElement).not.toBe(outside)
			expect(document.querySelector('.modal-backdrop')).not.toBeNull()
			expect(document.body.style.overflow).toBe('hidden')
			branch.value = 'second'
			await nextTick()
			open.value = false
			await nextTick()
			outside.focus()
			expect([modal.isDisposed(), modalRef.value, document.activeElement]).toStrictEqual([
				true,
				undefined,
				outside,
			])
			expect(readResidue()).toStrictEqual(before)
			branch.value = 'first'
			await nextTick()
			outside.focus()
			expect([modal.isDisposed(), modalRef.value, document.activeElement]).toStrictEqual([
				true,
				undefined,
				outside,
			])
			expect(readResidue()).toStrictEqual(before)
			open.value = true
			await nextTick()
			const next = requireValue(modalRef.value)
			expect(next).not.toBe(modal)
			expect(errors.calls).toStrictEqual([])
		} finally {
			gate.resolve()
			app.unmount()
			root.remove()
			outside.remove()
		}
	})

	it.for([
		{
			place: 'inside',
			connected: false,
			view: (child: VNode, later: VNode | undefined, open: ShallowRef<boolean>) =>
				h(Suspense, null, {
					default: () =>
						later ?? h(KeepAlive, null, { default: () => (open.value ? child : null) }),
				}),
		},
		{
			place: 'around',
			connected: true,
			view: (child: VNode, later: VNode | undefined) =>
				h(KeepAlive, null, {
					default: () => h(Suspense, null, { default: () => later ?? child }),
				}),
		},
	])(
		'keeps the engine of a KeepAlive $place a Suspense until its wait ends, with the host in the page: $connected',
		async ({ connected, view }) => {
			const open = shallowRef(true)
			const busy = shallowRef(false)
			const gate = Promise.withResolvers<void>()
			const held =
				createRecorder<
					readonly [Readonly<ShallowRef<ReturnType<typeof createBootstrapModal> | undefined>>]
				>()
			const child = defineComponent({
				setup: () => {
					held.handler(
						useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
							createBootstrapModal(element),
						),
					)
					return () => h('div', { ref: 'host', class: 'modal' })
				},
			})
			const later = defineComponent({
				setup: async () => {
					await gate.promise
					return () => h('p', 'Second')
				},
			})
			const { errors, unmount } = mountVue(
				() => undefined,
				() => view(h(child), busy.value ? h(later) : undefined, open),
			)
			try {
				await nextTick()
				const [modal] = requireValue(held.calls[0])
				const engine = requireValue(modal.value)
				busy.value = true
				await nextTick()
				open.value = false
				await nextTick()
				expect([engine.isDisposed(), engine.element.isConnected]).toStrictEqual([false, connected])
				gate.resolve()
				await waitForCondition('the wait ends', () => engine.isDisposed())
				expect(modal.value).toBeUndefined()
				expect(errors.calls).toStrictEqual([])
			} finally {
				gate.resolve()
				unmount()
			}
		},
	)

	it('builds one engine when a getter host leaves and returns in one render, and rebuilds after a Suspense revert', async () => {
		const branch = shallowRef<'first' | 'second'>('first')
		const open = shallowRef(true)
		const builds = createRecorder<readonly [HTMLElement]>()
		const errors = createRecorder<readonly [unknown]>()
		const held = createRecorder<readonly [ReturnType<typeof useEngine>]>()
		const gate = Promise.withResolvers<void>()
		const firstBranch = defineComponent({
			setup: () => {
				const host = useTemplateRef<HTMLElement>('host')
				const engine = useEngine(
					() => (open.value ? host.value : undefined),
					(element) => {
						builds.handler(element)
						return createBootstrapCollapse(element, { toggle: false })
					},
				)
				held.handler(engine)
				return () => h('div', { ref: 'host', class: 'collapse' }, 'Berth 7')
			},
		})
		const secondBranch = defineComponent({
			setup: async () => {
				await gate.promise
				return () => h('p', 'Second')
			},
		})
		const app = createApp({
			render: () =>
				h(Suspense, null, {
					default: () =>
						branch.value === 'first'
							? h(firstBranch, { key: 'first' })
							: h(secondBranch, { key: 'second' }),
				}),
		})
		app.config.errorHandler = errors.handler
		const root = document.body.appendChild(document.createElement('main'))
		app.mount(root)
		try {
			await nextTick()
			const [collapseRef] = requireValue(held.calls[0])
			const first = requireValue(collapseRef.value)
			open.value = false
			open.value = true
			await nextTick()
			expect(collapseRef.value).toBe(first)
			expect(builds.count).toBe(1)
			branch.value = 'second'
			await nextTick()
			open.value = false
			await nextTick()
			expect(collapseRef.value).toBeUndefined()
			branch.value = 'first'
			await nextTick()
			open.value = true
			await nextTick()
			const second = requireValue(collapseRef.value)
			expect(second).not.toBe(first)
			expect(builds.count).toBe(2)
			expect(errors.calls).toStrictEqual([])
		} finally {
			gate.resolve()
			app.unmount()
			root.remove()
		}
	})

	it('clears a template ref in a sync watcher before Vue detaches the host, and leaves focus on a connected host when its engine ends', async () => {
		const open = shallowRef(true)
		const observations = createRecorder<readonly [boolean | undefined, boolean]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				watch(
					host,
					(next, previous) => {
						observations.handler(previous?.isConnected, next === null)
					},
					{ flush: 'sync' },
				)
				return host
			},
			() => (open.value ? h('div', { ref: 'host', class: 'collapse' }) : null),
		)
		const modalHost = document.body.appendChild(document.createElement('div'))
		modalHost.className = 'modal'
		modalHost.tabIndex = -1
		const closeButton = modalHost.appendChild(document.createElement('button'))
		closeButton.type = 'button'
		closeButton.textContent = 'Close'
		const modal = createBootstrapModal(modalHost)
		const collapseHost = document.body.appendChild(document.createElement('div'))
		collapseHost.className = 'collapse show'
		const collapseButton = collapseHost.appendChild(document.createElement('button'))
		collapseButton.type = 'button'
		collapseButton.textContent = 'Stay'
		const collapse = createBootstrapCollapse(collapseHost, { toggle: false })
		try {
			await nextTick()
			const element = requireValue(composed.value)
			observations.clear()
			open.value = false
			await nextTick()
			expect(observations.calls).toStrictEqual([[true, true]])
			expect(element.isConnected).toBe(false)
			modal.show()
			await waitForCondition('the modal shows', () => modal.phase === 'shown')
			closeButton.focus()
			expect(document.activeElement).toBe(closeButton)
			expect(modalHost.isConnected).toBe(true)
			modal.dispose()
			expect(modalHost.style.display).toBe('none')
			expect(document.activeElement).toBe(closeButton)
			await waitForFrame()
			expect(document.activeElement).toBe(closeButton)
			collapseButton.focus()
			expect(document.activeElement).toBe(collapseButton)
			collapse.dispose()
			await waitForFrame()
			expect(document.activeElement).toBe(collapseButton)
			expect(errors.calls).toStrictEqual([])
		} finally {
			modal.dispose()
			collapse.dispose()
			modalHost.remove()
			collapseHost.remove()
			unmount()
		}
	})

	it('ends the second engine and clears the ref when a useEngineValue reading closes a replaced keyed host', async () => {
		const open = shallowRef(true)
		const key = shallowRef(0)
		const built = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const { root, composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				const collapse = useEngine(
					() => (open.value ? host.value : undefined),
					(element) => {
						const instance = createBootstrapCollapse(element, { toggle: false })
						built.handler(instance)
						return instance
					},
				)
				const label = useEngineValue(collapse, [], (engine) => {
					if (key.value === 1) open.value = false
					return engine.element.id
				})
				return Object.freeze({ collapse, label })
			},
			() =>
				open.value
					? h('div', { ref: 'host', key: key.value, id: `berth-${key.value}`, class: 'collapse' })
					: null,
		)
		try {
			await nextTick()
			const [first] = requireValue(built.calls[0])
			expect([first.isDisposed(), composed.collapse.value, composed.label.value]).toStrictEqual([
				false,
				first,
				'berth-0',
			])
			expect(root.querySelector('#berth-0')).toBe(first.element)
			key.value = 1
			await nextTick()
			const [second] = requireValue(built.calls[1])
			expect([
				first.isDisposed(),
				second.isDisposed(),
				composed.collapse.value,
				composed.label.value,
			]).toStrictEqual([true, true, undefined, undefined])
			expect(root.querySelector('.collapse')).toBeNull()
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('ends the second engine and clears the ref when a useEngineValue reading unmounts a replaced keyed host', async () => {
		const key = shallowRef(0)
		const built = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const errors = createRecorder<readonly [unknown]>()
		const held =
			createRecorder<
				readonly [
					Readonly<ShallowRef<ReturnType<typeof createBootstrapCollapse> | undefined>>,
					Readonly<ShallowRef<string | undefined>>,
				]
			>()
		const root = document.body.appendChild(document.createElement('main'))
		const app = createApp(
			defineComponent({
				setup: () => {
					const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
						const instance = createBootstrapCollapse(element, { toggle: false })
						built.handler(instance)
						return instance
					})
					const label = useEngineValue(collapse, [], (engine) => {
						if (key.value === 1) app.unmount()
						return engine.element.id
					})
					held.handler(collapse, label)
					return () =>
						h('div', { ref: 'host', key: key.value, id: `berth-${key.value}`, class: 'collapse' })
				},
			}),
		)
		app.config.errorHandler = errors.handler
		app.mount(root)
		try {
			await nextTick()
			const [collapse, label] = requireValue(held.calls[0])
			const [first] = requireValue(built.calls[0])
			expect([first.isDisposed(), collapse.value, label.value]).toStrictEqual([
				false,
				first,
				'berth-0',
			])
			expect(root.querySelector('#berth-0')).toBe(first.element)
			key.value = 1
			await nextTick()
			const [second] = requireValue(built.calls[1])
			expect([first.isDisposed(), second.isDisposed(), collapse.value, label.value]).toStrictEqual([
				true,
				true,
				undefined,
				undefined,
			])
			expect(root.querySelector('.collapse')).toBeNull()
			expect(errors.calls).toStrictEqual([])
		} finally {
			app.unmount()
			root.remove()
		}
	})

	it('calls create no second time for an element after create throws and a getter host throws', async () => {
		const fault = shallowRef(false)
		const createFailure = new Error('Create failed')
		const hostFailure = new Error('Host failed')
		const builds = createRecorder<readonly [HTMLElement]>()
		const { root, composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				return useEngine(
					() => {
						if (fault.value) throw hostFailure
						return host.value
					},
					(element) => {
						builds.handler(element)
						throw createFailure
					},
				)
			},
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		try {
			await nextTick()
			const element = requireValue(root.querySelector<HTMLElement>('.collapse'))
			expect(builds.calls).toStrictEqual([[element]])
			expect(composed.value).toBeUndefined()
			expect(errors.calls.map(([error]) => error)).toStrictEqual([createFailure])
			fault.value = true
			await nextTick()
			expect(builds.calls).toStrictEqual([[element]])
			expect(composed.value).toBeUndefined()
			expect(root.querySelector('.collapse')).toBe(element)
			expect(errors.calls.map(([error]) => error)).toStrictEqual([createFailure, hostFailure])
		} finally {
			unmount()
		}
	})

	it('calls create no second time for an element after create throws and a guard turns a leave back before the render', async () => {
		const open = shallowRef(true)
		const createFailure = new Error('Create failed')
		const builds = createRecorder<readonly [HTMLElement]>()
		const { root, composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				const collapse = useEngine(
					() => (open.value ? host.value : undefined),
					(element) => {
						builds.handler(element)
						throw createFailure
					},
				)
				watch(open, (value) => {
					if (!value) open.value = true
				})
				return collapse
			},
			() => (open.value ? h('div', { ref: 'host', class: 'collapse' }) : null),
		)
		try {
			await nextTick()
			const element = requireValue(root.querySelector<HTMLElement>('.collapse'))
			expect(builds.calls).toStrictEqual([[element]])
			expect(composed.value).toBeUndefined()
			expect(errors.calls.map(([error]) => error)).toStrictEqual([createFailure])
			open.value = false
			await nextTick()
			expect(builds.calls).toStrictEqual([[element]])
			expect(composed.value).toBeUndefined()
			expect(root.querySelector('.collapse')).toBe(element)
			expect(errors.calls.map(([error]) => error)).toStrictEqual([createFailure])
		} finally {
			unmount()
		}
	})

	it('ends the engine and clears the ref when create unmounts the component before it returns', async () => {
		const plugin = createBootstrapCollapsePlugin()
		const built = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const errors = createRecorder<readonly [unknown]>()
		const held =
			createRecorder<
				readonly [Readonly<ShallowRef<ReturnType<typeof createBootstrapCollapse> | undefined>>]
			>()
		const root = document.body.appendChild(document.createElement('main'))
		const app = createApp(
			defineComponent({
				setup: () => {
					const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
						const instance = createBootstrapCollapse(element, { toggle: false })
						built.handler(instance)
						app.unmount()
						return instance
					})
					held.handler(collapse)
					return () => h('div', { ref: 'host', class: 'collapse' })
				},
			}),
		)
		app.config.errorHandler = errors.handler
		app.mount(root)
		try {
			await nextTick()
			const [collapse] = requireValue(held.calls[0])
			const [instance] = requireValue(built.calls[0])
			const registry = new VeneerRegistry(document)
			expect([
				instance.isDisposed(),
				collapse.value,
				registry.component(plugin, instance.element),
			]).toStrictEqual([true, undefined, undefined])
			expect(errors.calls).toStrictEqual([])
		} finally {
			app.unmount()
			root.remove()
		}
	})

	it('ends the engine and clears the ref when create stops its scope before it returns', async () => {
		const plugin = createBootstrapCollapsePlugin()
		const scope = effectScope()
		const built = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				return requireValue(
					scope.run(() =>
						useEngine(host, (element) => {
							const instance = createBootstrapCollapse(element, { toggle: false })
							built.handler(instance)
							scope.stop()
							return instance
						}),
					),
				)
			},
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		try {
			await nextTick()
			const [instance] = requireValue(built.calls[0])
			const registry = new VeneerRegistry(document)
			expect([
				instance.isDisposed(),
				composed.value,
				registry.component(plugin, instance.element),
			]).toStrictEqual([true, undefined, undefined])
			expect(errors.calls).toStrictEqual([])
		} finally {
			scope.stop()
			unmount()
		}
	})

	it('ends a Veneer scope and clears the ref when create stops its scope before it returns', async () => {
		const scope = effectScope()
		const built = createRecorder<readonly [Veneer]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const host = useTemplateRef<HTMLElement>('host')
				return requireValue(
					scope.run(() =>
						useEngine(host, (element) => {
							const instance = new Veneer(element)
							built.handler(instance)
							scope.stop()
							return instance
						}),
					),
				)
			},
			() => h('section', { ref: 'host' }),
		)
		try {
			await nextTick()
			const [instance] = requireValue(built.calls[0])
			expect([instance.destroyed, composed.value]).toStrictEqual([true, undefined])
			const fresh = new Veneer(instance.root)
			fresh.destroy()
			expect(errors.calls).toStrictEqual([])
		} finally {
			scope.stop()
			unmount()
		}
	})

	it('ends the engine and keeps it off the ref when create changes the host ref before it returns', async () => {
		const plugin = createBootstrapCollapsePlugin()
		const sole = document.body.appendChild(document.createElement('div'))
		sole.className = 'collapse'
		const first = document.body.appendChild(document.createElement('div'))
		first.className = 'collapse'
		const second = document.body.appendChild(document.createElement('div'))
		second.className = 'collapse'
		const cleared = shallowRef<HTMLElement | undefined>(sole)
		const replaced = shallowRef<HTMLElement | undefined>(first)
		const targets = new Map<HTMLElement, HTMLElement>([
			[first, second],
			[second, second],
		])
		const clearedBuilt = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const clearedSeen =
			createRecorder<readonly [ReturnType<typeof createBootstrapCollapse> | undefined]>()
		const replacedBuilt = createRecorder<readonly [ReturnType<typeof createBootstrapCollapse>]>()
		const replacedSeen =
			createRecorder<readonly [ReturnType<typeof createBootstrapCollapse> | undefined]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const empty = useEngine(cleared, (element) => {
					const instance = createBootstrapCollapse(element, { toggle: false })
					clearedBuilt.handler(instance)
					cleared.value = undefined
					return instance
				})
				const swapped = useEngine(replaced, (element) => {
					const instance = createBootstrapCollapse(element, { toggle: false })
					replacedBuilt.handler(instance)
					replaced.value = targets.get(element)
					return instance
				})
				watch(empty, (value) => clearedSeen.handler(value), { flush: 'sync' })
				watch(swapped, (value) => replacedSeen.handler(value), { flush: 'sync' })
				return Object.freeze({ empty, swapped })
			},
			() => h('div'),
		)
		try {
			await nextTick()
			const [soleBuilt] = requireValue(clearedBuilt.calls[0])
			const [firstBuilt] = requireValue(replacedBuilt.calls[0])
			const [secondBuilt] = requireValue(replacedBuilt.calls[1])
			const registry = new VeneerRegistry(document)
			expect([
				soleBuilt.isDisposed(),
				composed.empty.value,
				registry.component(plugin, sole),
				clearedSeen.calls,
			]).toStrictEqual([true, undefined, undefined, []])
			expect([
				firstBuilt.isDisposed(),
				secondBuilt.isDisposed(),
				composed.swapped.value,
				registry.component(plugin, first),
				registry.component(plugin, second),
				replacedSeen.calls,
			]).toStrictEqual([true, false, secondBuilt, undefined, secondBuilt, [[secondBuilt]]])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
			sole.remove()
			first.remove()
			second.remove()
		}
	})

	it('lists options written by a Vue async query hook before aria-busy clears and shows the short row beside a hidden stand-in option', async () => {
		const chosen = shallowRef('Oslo')
		const storeRows = shallowRef<ReadonlyArray<{ readonly value: string; readonly label: string }>>(
			[],
		)
		const rows = shallowRef<ReadonlyArray<{ readonly value: string; readonly label: string }>>([])
		const steps = ['direct', 'watched'].values()
		const gates = new Map<string, PromiseWithResolvers<void>>()
		const asked = createRecorder<readonly [string]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				watch(storeRows, (next) => {
					rows.value = next
				})
				return useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerCombobox(element, {
						on: {
							query: async ({ detail }) => {
								const step = requireValue(steps.next().value)
								const gate = Promise.withResolvers<void>()
								gates.set(step, gate)
								asked.handler(detail.query)
								await gate.promise
								for (const direct of step === 'direct' ? [true] : []) {
									expect(direct).toBe(true)
									rows.value = [
										{ value: 'bergen', label: 'Bergen' },
										{ value: 'bremen', label: 'Bremen' },
									]
								}
								for (const watched of step === 'watched' ? [true] : []) {
									expect(watched).toBe(true)
									storeRows.value = [
										{ value: 'gdansk', label: 'Gdansk' },
										{ value: 'gdynia', label: 'Gdynia' },
									]
								}
							},
						},
					}),
				)
			},
			() =>
				h(
					'div',
					{
						ref: 'host',
						'data-vn-combobox': '',
						'data-vn-filter': 'none',
						'data-vn-debounce': '0',
						'data-vn-min': '2',
					},
					[
						h('select', { 'aria-label': 'Port' }, [
							h('option', { value: '', hidden: true }),
							...(chosen.value && !rows.value.some((row) => row.label === chosen.value)
								? [
										h('option', {
											key: '__chosen__',
											value: '__chosen__',
											label: chosen.value,
											selected: true,
											hidden: true,
										}),
									]
								: []),
							...rows.value.map((row) =>
								h('option', { key: row.value, value: row.value }, row.label),
							),
						]),
						h('input', { type: 'text', autocomplete: 'off', 'aria-label': 'Port', hidden: true }),
						h('div', { class: 'dropdown-menu', popover: 'manual' }, [
							h('div', { role: 'listbox', 'aria-label': 'Ports' }),
							h('p', { 'data-vn-short': '', hidden: true }, 'Type at least 2 characters'),
							h('p', { 'data-vn-empty': '', hidden: true }, 'No matching ports'),
							h('p', { 'data-vn-slow': '', hidden: true }, 'Searching ports'),
						]),
					],
				),
		)
		const atClear = createRecorder<readonly [readonly string[]]>()
		const watchBusy = new MutationObserver(() => {
			const combobox = composed.value
			for (const host of combobox && combobox.element.getAttribute('aria-busy') === 'false'
				? [combobox]
				: [])
				atClear.handler(
					Array.from(host.listbox.querySelectorAll('[role="option"]:not([hidden])'), (option) =>
						(option.textContent ?? '').trim(),
					),
				)
		})
		try {
			await nextTick()
			const combobox = requireValue(composed.value)
			const short = requireValue(combobox.element.querySelector<HTMLElement>('[data-vn-short]'))
			const empty = requireValue(combobox.element.querySelector<HTMLElement>('[data-vn-empty]'))
			watchBusy.observe(combobox.element, { attributes: true, attributeFilter: ['aria-busy'] })

			combobox.input.focus()
			combobox.input.value = ''
			combobox.show()
			expect([combobox.shown, short.hidden, empty.hidden]).toStrictEqual([true, false, true])

			combobox.input.value = 'be'
			combobox.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForCondition('the Vue query hook runs', () => asked.count === 1)
			expect(combobox.element.getAttribute('aria-busy')).toBe('true')
			requireValue(gates.get('direct')).resolve()
			await waitForCondition(
				'aria-busy clears after the Vue async hook resolves',
				() => combobox.element.getAttribute('aria-busy') === 'false',
			)
			expect(atClear.calls.map(([listed]) => listed)).toStrictEqual([['Bergen', 'Bremen']])
			expect([
				combobox.current?.textContent,
				combobox.listbox.querySelectorAll('[role="option"]').length,
				short.hidden,
				empty.hidden,
			]).toStrictEqual(['Bergen', 2, true, true])

			atClear.clear()
			combobox.input.value = 'gd'
			combobox.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForCondition('the watched Vue query runs', () => asked.count === 2)
			expect(combobox.element.getAttribute('aria-busy')).toBe('true')
			requireValue(gates.get('watched')).resolve()
			await waitForCondition(
				'aria-busy clears after the watched store ref resolves',
				() => combobox.element.getAttribute('aria-busy') === 'false',
			)
			expect(atClear.calls.map(([listed]) => listed)).toStrictEqual([['Gdansk', 'Gdynia']])
			expect([combobox.current?.textContent, errors.calls]).toStrictEqual(['Gdansk', []])
		} finally {
			watchBusy.disconnect()
			unmount()
		}
	})

	it('renders a Vue linked-record lookup with aside icons, struck closed titles, warning and danger date tones, and 4.5:1 contrast across packs at rest and active', async () => {
		const adopted = [bootstrap, styles, themes, onehalf, highcontrast].map((text) =>
			adoptSheet(text),
		)
		const chosen = shallowRef<{ readonly id: string; readonly title: string } | undefined>({
			id: 'OS-2',
			title: 'Oslo Quay 2',
		})
		const rows = shallowRef<
			ReadonlyArray<{
				readonly id: string
				readonly title: string
				readonly closed: boolean
				readonly due: string
				readonly tone: 'warning' | 'danger'
			}>
		>([])
		const gates: Array<PromiseWithResolvers<void>> = []
		const asked = createRecorder<readonly [string]>()
		const { root, composed, errors, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('lookup'), (element) =>
					createVeneerCombobox(element, {
						on: {
							query: async ({ detail }) => {
								const gate = Promise.withResolvers<void>()
								gates.push(gate)
								asked.handler(detail.query)
								await gate.promise
								if (detail.signal.aborted) return
								rows.value =
									detail.query === 'oslo'
										? [
												{
													id: 'OS-3',
													title: 'Oslo Quay 3',
													closed: true,
													due: '2026-10-09',
													tone: 'danger',
												},
												{
													id: 'OS-2',
													title: 'Oslo Quay 2',
													closed: false,
													due: '2026-11-12',
													tone: 'warning',
												},
											]
										: [
												{
													id: 'KL-402',
													title: 'Kiel Dock 4',
													closed: false,
													due: '2026-11-04',
													tone: 'warning',
												},
												{
													id: 'GD-119',
													title: 'Gdynia Berth 9',
													closed: true,
													due: '2026-10-18',
													tone: 'danger',
												},
											]
							},
							change: ({ detail: { to } }) => {
								chosen.value = to ? { id: to.value, title: to.label } : undefined
							},
						},
					}),
				),
			() =>
				h('section', [
					h(
						'div',
						{
							ref: 'lookup',
							'data-vn-combobox': '',
							'data-vn-filter': 'none',
							'data-vn-debounce': '0',
							'data-vn-min': '2',
						},
						[
							h('select', { class: 'visually-hidden', 'aria-label': 'Linked booking' }, [
								h('option', { value: '', hidden: true }),
								...(chosen.value !== undefined &&
								!rows.value.some((row) => row.id === chosen.value?.id)
									? [
											h('option', {
												key: chosen.value.id,
												value: chosen.value.id,
												label: chosen.value.title,
												selected: true,
												hidden: true,
											}),
										]
									: []),
								...rows.value.map((row) =>
									h(
										'option',
										{
											key: row.id,
											value: row.id,
											label: row.title,
											selected: row.id === chosen.value?.id,
										},
										[
											h('span', { class: 'd-flex align-items-center gap-2' }, [
												h('svg', {
													class: 'flex-shrink-0',
													width: '16',
													height: '16',
													fill: 'currentColor',
													'aria-hidden': 'true',
													'data-vn-aside': '',
												}),
												h(
													'span',
													{
														class: [
															'flex-grow-1 text-truncate',
															{ 'text-decoration-line-through': row.closed },
														],
													},
													row.title,
												),
												h(
													'span',
													{
														class: 'small font-monospace text-nowrap px-1 rounded-1',
														'data-vn-tone': row.tone,
														'data-vn-aside': '',
													},
													row.due,
												),
											]),
										],
									),
								),
							]),
							h('input', {
								class: 'form-select',
								type: 'text',
								autocomplete: 'off',
								'aria-label': 'Linked booking',
								hidden: true,
							}),
							h('div', { class: 'dropdown-menu', popover: 'manual' }, [
								h('div', { role: 'listbox', 'aria-label': 'Linked bookings' }),
								h(
									'p',
									{ class: 'dropdown-item-text mb-0', 'data-vn-short': '', hidden: true },
									'Type at least 2 characters',
								),
								h(
									'p',
									{ class: 'dropdown-item-text mb-0', 'data-vn-slow': '', hidden: true },
									'Searching bookings',
								),
								h(
									'p',
									{ class: 'dropdown-item-text mb-0', 'data-vn-empty': '', hidden: true },
									'No matching bookings',
								),
							]),
						],
					),
				]),
		)
		try {
			await nextTick()
			const surface = requireValue(root.querySelector<HTMLElement>('section'))
			const combobox = requireValue(composed.value)
			const select = requireValue(combobox.element.querySelector<HTMLSelectElement>('select'))
			const short = requireValue(combobox.element.querySelector<HTMLElement>('[data-vn-short]'))
			expect([combobox.input.value, combobox.value, select.value]).toStrictEqual([
				'Oslo Quay 2',
				'OS-2',
				'OS-2',
			])

			combobox.input.focus()
			combobox.input.value = ''
			combobox.show()
			expect([combobox.shown, short.hidden]).toStrictEqual([true, false])

			// An answer holding the chosen record keeps the selection when the stand-in leaves.
			combobox.input.value = 'oslo'
			combobox.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForCondition('freight lookup query runs', () => asked.count === 1)
			requireValue(gates[0]).resolve()
			await waitForCondition(
				'freight lookup settles aria-busy',
				() => combobox.element.getAttribute('aria-busy') === 'false',
			)
			expect([combobox.value, select.value]).toStrictEqual(['OS-2', 'OS-2'])

			// Picking another listed row keeps the pick as the earlier row's :selected turns false, in both DOM orders.
			requireValue(combobox.listbox.querySelectorAll<HTMLElement>('[role="option"]')[0]).click()
			await nextTick()
			expect([combobox.value, select.value, combobox.input.value]).toStrictEqual([
				'OS-3',
				'OS-3',
				'Oslo Quay 3',
			])

			combobox.input.value = 'oslo'
			combobox.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForCondition('re-query with OS-3 chosen runs', () => asked.count === 2)
			requireValue(gates[1]).resolve()
			await waitForCondition(
				're-query with OS-3 chosen settles aria-busy',
				() => combobox.element.getAttribute('aria-busy') === 'false',
			)
			expect([combobox.value, select.value]).toStrictEqual(['OS-3', 'OS-3'])
			requireValue(combobox.listbox.querySelectorAll<HTMLElement>('[role="option"]')[1]).click()
			await nextTick()
			expect([combobox.value, select.value, combobox.input.value]).toStrictEqual([
				'OS-2',
				'OS-2',
				'Oslo Quay 2',
			])

			// An answer lacking the chosen record restores the stand-in and keeps the selection.
			combobox.input.value = 'ki'
			combobox.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForCondition('second freight lookup query runs', () => asked.count === 3)
			requireValue(gates[2]).resolve()
			await waitForCondition(
				'second freight lookup settles aria-busy',
				() => combobox.element.getAttribute('aria-busy') === 'false',
			)
			expect([combobox.value, select.value]).toStrictEqual(['OS-2', 'OS-2'])

			const options = Array.from(combobox.listbox.querySelectorAll<HTMLElement>('[role="option"]'))
			expect(options).toHaveLength(2)
			const [openRow, closedRow] = options.map((option) => requireValue(option))
			expect(requireValue(openRow).querySelector('svg[data-vn-aside]')).not.toBeNull()
			expect(requireValue(closedRow).querySelector('svg[data-vn-aside]')).not.toBeNull()
			const openTitle = requireValue(
				requireValue(openRow).querySelector<HTMLElement>('.text-truncate'),
			)
			const closedTitle = requireValue(
				requireValue(closedRow).querySelector<HTMLElement>('.text-truncate'),
			)
			expect(readStyle(openTitle, 'text-decoration-line')).toBe('none')
			expect(readStyle(closedTitle, 'text-decoration-line')).toBe('line-through')

			const warningTone = requireValue(
				requireValue(openRow).querySelector<HTMLElement>('[data-vn-tone="warning"]'),
			)
			const dangerTone = requireValue(
				requireValue(closedRow).querySelector<HTMLElement>('[data-vn-tone="danger"]'),
			)
			expect([warningTone.textContent, dangerTone.textContent]).toStrictEqual([
				'2026-11-04',
				'2026-10-18',
			])

			for (const pack of ['default', 'onehalf', 'highcontrast'] as const)
				for (const mode of ['light', 'dark'] as const) {
					surface.setAttribute('data-vn-theme', pack)
					surface.setAttribute('data-bs-theme', mode)
					for (const activeOption of [requireValue(openRow), requireValue(closedRow)]) {
						combobox.choices?.activate(activeOption)
						for (const tone of [warningTone, dangerTone]) {
							const contrast = measureContrast(
								requireValue(parseColor(readStyle(tone, 'color'))),
								requireValue(parseColor(readStyle(tone, 'background-color'))),
							)
							expect(contrast).toBeGreaterThanOrEqual(4.5)
						}
						const activeTitle = requireValue(
							activeOption.querySelector<HTMLElement>('.text-truncate'),
						)
						const activeFill = requireValue(parseColor(readStyle(activeOption, 'background-color')))
						expect(
							measureContrast(
								requireValue(parseColor(readStyle(activeTitle, 'color'))),
								activeFill,
							),
						).toBeGreaterThanOrEqual(4.5)
						activeTitle.classList.add('text-body-secondary')
						expect(
							measureContrast(
								requireValue(parseColor(readStyle(activeTitle, 'color'))),
								activeFill,
							),
						).toBeLessThan(4.5)
						activeTitle.classList.remove('text-body-secondary')
					}
				}

			// A pick changes both values, and a later answer without the pick keeps it.
			requireValue(openRow).click()
			await nextTick()
			expect([combobox.value, select.value, combobox.input.value]).toStrictEqual([
				'KL-402',
				'KL-402',
				'Kiel Dock 4',
			])

			combobox.input.value = 'oslo'
			combobox.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
			await waitForCondition('third freight lookup query runs', () => asked.count === 4)
			requireValue(gates[3]).resolve()
			await waitForCondition(
				'third freight lookup settles aria-busy',
				() => combobox.element.getAttribute('aria-busy') === 'false',
			)
			expect([combobox.value, select.value]).toStrictEqual(['KL-402', 'KL-402'])
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
			for (const sheet of adopted) sheet.release()
		}
	})
})

describe('useEngineValue', () => {
	it('changes with the engine, so no render of another component sees one without the other', async () => {
		const present = shallowRef(true)
		const held = shallowRef<
			readonly [ReturnType<typeof useEngine>, Readonly<ShallowRef<string | undefined>>] | undefined
		>()
		const seen = createRecorder<readonly [boolean, string | undefined]>()
		const witness = mountVue(
			() => held,
			({ value }) => {
				seen.handler(value?.[0].value !== undefined, value?.[1].value)
				return h('output', String(value?.[1].value))
			},
		)
		const { unmount } = mountVue(
			() => {
				const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createBootstrapCollapse(element, { toggle: false }),
				)
				held.value = [collapse, useEngineValue(collapse, [], ({ element }) => element.id)]
			},
			() => (present.value ? h('div', { ref: 'host', id: 'berths', class: 'collapse' }) : null),
		)
		try {
			await nextTick()
			present.value = false
			await nextTick()
			await nextTick()
			present.value = true
			await nextTick()
			await nextTick()
			unmount()
			await nextTick()
			expect(seen.calls).toStrictEqual([
				[false, undefined],
				[false, undefined],
				[true, 'berths'],
				[false, undefined],
				[true, 'berths'],
				[false, undefined],
			])
		} finally {
			unmount()
			witness.unmount()
		}
	})

	it('reads again after each named event of the host, and after no other event', async () => {
		const { composed, unmount } = mountVue(
			() => {
				const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createBootstrapCollapse(element, { toggle: false }),
				)
				return {
					collapse,
					shown: useEngineValue(collapse, [BOOTSTRAP_COLLAPSE_EVENTS.shown], (engine) =>
						engine.isShown(),
					),
				}
			},
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		try {
			await nextTick()
			const collapse = requireValue(composed.collapse.value)
			expect(composed.shown.value).toBe(false)
			collapse.show()
			await waitForCondition('the reading follows the opening', () => composed.shown.value === true)
			collapse.hide()
			await waitForCondition('the panel closes', () => collapse.phase === 'hidden')
			expect(composed.shown.value).toBe(true)
			unmount()
			expect(composed.shown.value).toBeUndefined()
			collapse.element.dispatchEvent(new Event(BOOTSTRAP_COLLAPSE_EVENTS.shown))
			expect(composed.shown.value).toBeUndefined()
		} finally {
			unmount()
		}
	})

	it('reads again after a later event when the first read throws', async () => {
		const failure = new Error('The first read failed')
		const attempts = createRecorder<readonly [boolean]>()
		const reads = Object.freeze([
			() => {
				throw failure
			},
			(engine: ReturnType<typeof createBootstrapCollapse>) => engine.isShown(),
		])
		const { composed, errors, unmount } = mountVue(
			() => {
				const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createBootstrapCollapse(element, { toggle: false }),
				)
				return {
					collapse,
					shown: useEngineValue(collapse, [BOOTSTRAP_COLLAPSE_EVENTS.shown], (engine) => {
						attempts.handler(engine.isShown())
						return requireValue(reads[attempts.count - 1])(engine)
					}),
				}
			},
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		try {
			await nextTick()
			const collapse = requireValue(composed.collapse.value)
			expect(errors.calls.map(([error]) => error)).toStrictEqual([failure])
			expect(composed.shown.value).toBeUndefined()
			collapse.show()
			await waitForCondition('the panel shows', () => collapse.phase === 'shown')
			expect(composed.shown.value).toBe(true)
			expect(attempts.calls).toStrictEqual([[false], [true]])
		} finally {
			unmount()
		}
	})

	it('reports an error of a later read as a window error event, away from the error handler of Vue', async () => {
		const failure = new Error('The later read failed')
		const events = createRecorder<readonly [unknown]>()
		const attempts = createRecorder<readonly [boolean]>()
		const reads = Object.freeze([
			(engine: ReturnType<typeof createBootstrapCollapse>) => engine.isShown(),
			() => {
				throw failure
			},
		])
		// The first listener of the window takes the event, so the record of the mount holds the errors of Vue alone.
		const stop = recordWindowErrors(window, ({ error }) => events.handler(error))
		const { composed, errors, unmount } = mountVue(
			() => {
				const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createBootstrapCollapse(element, { toggle: false }),
				)
				return {
					collapse,
					shown: useEngineValue(collapse, [BOOTSTRAP_COLLAPSE_EVENTS.shown], (engine) => {
						attempts.handler(engine.isShown())
						return requireValue(reads[attempts.count - 1])(engine)
					}),
				}
			},
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		try {
			await nextTick()
			const collapse = requireValue(composed.collapse.value)
			collapse.show()
			await waitForCondition('the panel shows', () => collapse.phase === 'shown')
			expect(attempts.calls).toStrictEqual([[false], [true]])
			expect(events.calls).toStrictEqual([[failure]])
			expect(errors.calls).toStrictEqual([])
			expect(composed.shown.value).toBe(false)
		} finally {
			stop()
			unmount()
		}
	})

	it('runs an options.on hook before the value ref changes for the same event', async () => {
		const order = createRecorder<readonly [string, boolean | undefined]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createBootstrapCollapse(element, {
						toggle: false,
						on: { shown: () => order.handler('hook', shown.value) },
					}),
				)
				const shown = useEngineValue(collapse, [BOOTSTRAP_COLLAPSE_EVENTS.shown], (engine) =>
					engine.isShown(),
				)
				watch(shown, (value) => order.handler('value', value), { flush: 'sync' })
				return { collapse, shown }
			},
			() => h('div', { ref: 'host', class: 'collapse' }),
		)
		try {
			await nextTick()
			expect(order.calls).toStrictEqual([['value', false]])
			order.clear()
			const collapse = requireValue(composed.collapse.value)
			collapse.show()
			await waitForCondition('the panel shows', () => collapse.phase === 'shown')
			expect(order.calls).toStrictEqual([
				['hook', false],
				['value', true],
			])
			expect(composed.shown.value).toBe(true)
			expect(errors.calls).toStrictEqual([])
		} finally {
			unmount()
		}
	})

	it('keeps the answer of a later read back when the engine ends during the call', async () => {
		const attempts = createRecorder<readonly [boolean]>()
		const errors = createRecorder<readonly [unknown]>()
		const held =
			createRecorder<
				readonly [
					Readonly<ShallowRef<ReturnType<typeof createBootstrapCollapse> | undefined>>,
					Readonly<ShallowRef<boolean | undefined>>,
				]
			>()
		const root = document.body.appendChild(document.createElement('main'))
		const app = createApp(
			defineComponent({
				setup: () => {
					const collapse = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
						createBootstrapCollapse(element, { toggle: false }),
					)
					const reads = Object.freeze([
						(engine: ReturnType<typeof createBootstrapCollapse>) => engine.isShown(),
						(engine: ReturnType<typeof createBootstrapCollapse>) => {
							app.unmount()
							return engine.isShown()
						},
					])
					const shown = useEngineValue(collapse, [BOOTSTRAP_COLLAPSE_EVENTS.shown], (engine) => {
						attempts.handler(engine.isShown())
						return requireValue(reads[attempts.count - 1])(engine)
					})
					held.handler(collapse, shown)
					return () => h('div', { ref: 'host', class: 'collapse' })
				},
			}),
		)
		app.config.errorHandler = errors.handler
		app.mount(root)
		try {
			await nextTick()
			const [collapse, shown] = requireValue(held.calls[0])
			const instance = requireValue(collapse.value)
			expect(shown.value).toBe(false)
			instance.show()
			await waitForCondition('the later read runs', () => attempts.count === 2)
			expect([instance.isDisposed(), collapse.value, shown.value]).toStrictEqual([
				true,
				undefined,
				undefined,
			])
			expect(errors.calls).toStrictEqual([])
		} finally {
			app.unmount()
			root.remove()
		}
	})

	it('writes nothing after another hand disposes, destroys, or replaces the engine on the same host', async () => {
		const reads = createRecorder<readonly [string]>()
		const { composed, errors, unmount } = mountVue(
			() => {
				const modal = useEngine(useTemplateRef<HTMLElement>('modal'), (element) =>
					createBootstrapModal(element),
				)
				const timer = useEngine(useTemplateRef<HTMLElement>('timer'), (element) =>
					createVeneerTimer(element, { duration: 1000 }),
				)
				const selfEnd = useEngine(useTemplateRef<HTMLElement>('selfEnd'), (element) =>
					createBootstrapModal(element, { backdrop: false }),
				)
				const selfSteps = Object.freeze([
					() => 'initial',
					(engine: ReturnType<typeof createBootstrapModal>) => {
						engine.dispose()
						return 'stale'
					},
				])
				const selfCount = createRecorder<readonly [number]>()
				return {
					modal,
					timer,
					selfEnd,
					modalValue: useEngineValue(modal, [BOOTSTRAP_MODAL_EVENTS.shown], (engine) => {
						reads.handler('modal')
						return `${reads.count}:${String(engine.isShown())}`
					}),
					timerValue: useEngineValue(timer, [VENEER_TIMER_EVENTS.start], (engine) => {
						reads.handler('timer')
						return `${reads.count}:${engine.phase}`
					}),
					selfValue: useEngineValue(selfEnd, [BOOTSTRAP_MODAL_EVENTS.shown], (engine) => {
						selfCount.handler(1)
						return requireValue(selfSteps[selfCount.count - 1])(engine)
					}),
				}
			},
			() =>
				h('div', [
					h('div', { ref: 'modal', class: 'modal', tabindex: '-1' }, [
						h('div', { class: 'modal-dialog' }),
					]),
					h('div', { ref: 'timer', 'data-vn-timer': '' }),
					h('div', { ref: 'selfEnd', class: 'modal', tabindex: '-1' }, [
						h('div', { class: 'modal-dialog' }),
					]),
				]),
		)
		try {
			await nextTick()
			const modal = requireValue(composed.modal.value)
			const timer = requireValue(composed.timer.value)
			const selfEnd = requireValue(composed.selfEnd.value)
			const before = [
				composed.modalValue.value,
				composed.timerValue.value,
				composed.selfValue.value,
			]
			expect(before).toStrictEqual(['1:false', '2:idle', 'initial'])
			// Replace the markup-built modal on the same element and open the replacement.
			const replacement = createBootstrapModal(modal.element, { backdrop: false })
			expect(modal.isDisposed()).toBe(true)
			replacement.show()
			await waitForCondition('replacement modal opens', () => replacement.phase === 'shown')
			// Destroy the timer directly and dispatch its event on the host.
			timer.destroy()
			timer.element.dispatchEvent(new Event(VENEER_TIMER_EVENTS.start))
			// Let a later read dispose its own engine without unmounting the Vue scope.
			selfEnd.element.dispatchEvent(new Event(BOOTSTRAP_MODAL_EVENTS.shown))
			expect([
				composed.modalValue.value,
				composed.timerValue.value,
				composed.selfValue.value,
			]).toStrictEqual(before)
			expect(errors.calls).toStrictEqual([])
			replacement.dispose()
		} finally {
			unmount()
		}
	})

	it('lets a Vue v-for inside a VeneerOverflow row reorder, insert, restyle, and remove items while folded with no watcher and no lost focus', async () => {
		const items = shallowRef<readonly string[]>(['Parcels', 'Lanes', 'Drivers', 'Claims'])
		const stressed = shallowRef('')
		const width = shallowRef(250)
		const blurs = createRecorder<readonly [string]>()
		const style =
			'.vue-row{display:flex;flex-wrap:nowrap;list-style:none;margin:0;padding:0}.vue-item{box-sizing:border-box;width:80px;flex-shrink:0;display:block}.vue-more{box-sizing:border-box;width:70px;flex-shrink:0}.vue-row .dropdown-menu{display:none}.vue-row .dropdown-menu.show{display:block}'
		const { root, composed, errors, unmount } = mountVue(
			() => ({
				overflow: useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerOverflow(element),
				),
				dropdown: useEngine(useTemplateRef<HTMLElement>('toggle'), (element) =>
					createBootstrapDropdown(element),
				),
			}),
			() =>
				h('div', { style: `width: ${width.value}px` }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-row', 'data-vn-overflow': '' }, [
						items.value.map((label) =>
							h('li', { key: label, class: 'nav-item' }, [
								h(
									'a',
									{
										href: `#${label.toLowerCase()}`,
										class: ['nav-link', 'vue-item', { 'fw-semibold': stressed.value === label }],
									},
									label,
								),
							]),
						),
						h('li', { class: 'nav-item dropdown', 'data-vn-overflow-more': '', hidden: true }, [
							h(
								'button',
								{
									ref: 'toggle',
									type: 'button',
									class: 'nav-link vue-more dropdown-toggle',
									'data-bs-toggle': 'dropdown',
									'aria-expanded': 'false',
								},
								'More',
							),
							h('ul', { class: 'dropdown-menu' }),
						]),
					]),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(composed.overflow.value).element
			const dropdown = requireValue(composed.dropdown.value)
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			expect(
				[...host.childNodes].filter(
					(node) => node.nodeType === Node.TEXT_NODE && node.textContent === '',
				).length,
			).toBeGreaterThanOrEqual(2)
			const lanes = requireValue(root.querySelector<HTMLElement>('a[href="#lanes"]'))
			lanes.addEventListener('blur', () => blurs.handler('blur'))
			lanes.focus()
			items.value = ['Lanes', 'Parcels', 'Claims', 'Drivers']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(errors.calls).toStrictEqual([])
			expect([document.activeElement, blurs.calls, readOverflow(host)]).toStrictEqual([
				lanes,
				[],
				{ row: ['Lanes', 'Parcels'], menu: ['Claims', 'Drivers'], more: 'plain', open: false },
			])
			items.value = ['Lanes', 'Parcels', 'Claims', 'Seal', 'Drivers']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Claims', 'Seal', 'Drivers'])
			stressed.value = 'Claims'
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			const claims = requireValue(root.querySelector<HTMLElement>('a[href="#claims"]'))
			expect(claims.className).toBe('dropdown-item vue-item fw-semibold')
			dropdown.show()
			items.value = ['Lanes', 'Parcels', 'Drivers', 'Seal', 'Claims']
			await nextTick()
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Seal', 'Claims'])
			items.value = ['Lanes', 'Parcels', 'Drivers', 'Berth', 'Seal', 'Claims']
			await nextTick()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Lanes', 'Parcels'],
				menu: ['Drivers', 'Berth', 'Seal', 'Claims'],
				more: 'plain',
				open: true,
			})
			requireValue(root.querySelector<HTMLElement>('a[href="#claims"]')).focus()
			items.value = ['Lanes', 'Parcels', 'Drivers', 'Berth', 'Seal']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(document.activeElement).toBe(
				requireValue(root.querySelector<HTMLElement>('a[href="#seal"]')),
			)
			items.value = ['Lanes', 'Parcels', 'Drivers', 'Berth', 'Seal', 'Claims']
			await nextTick()
			dropdown.hide()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Berth', 'Seal', 'Claims'])
			width.value = 600
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Lanes', 'Parcels', 'Drivers', 'Berth', 'Seal', 'Claims'],
				menu: [],
				more: 'gone',
				open: false,
			})
			expect(claims.className).toBe('nav-link vue-item fw-semibold')
			items.value = ['Parcels', 'Lanes', 'Drivers', 'Claims']
			width.value = 310
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes', 'Drivers'],
				menu: ['Claims'],
				more: 'plain',
				open: false,
			})
			dropdown.show()
			requireValue(root.querySelector<HTMLElement>('a[href="#claims"]')).focus()
			items.value = ['Parcels', 'Lanes', 'Drivers']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([document.activeElement, readOverflow(host), errors.calls]).toStrictEqual([
				requireValue(root.querySelector<HTMLElement>('a[href="#drivers"]')),
				{ row: ['Parcels', 'Lanes', 'Drivers'], menu: [], more: 'gone', open: false },
				[],
			])
		} finally {
			unmount()
		}
	})

	it('keeps Vue v-if items, multi-root components, and a transitionless TransitionGroup in order inside a VeneerOverflow row', async () => {
		const style =
			'.vue-u-row{display:flex;flex-wrap:nowrap;list-style:none;margin:0;padding:0}.vue-u-item{box-sizing:border-box;width:80px;flex-shrink:0;display:block}.vue-u-more{box-sizing:border-box;width:70px;flex-shrink:0}.vue-u-row .dropdown-menu{display:none}.vue-u-row .dropdown-menu.show{display:block}'
		const showLast = shallowRef(true)
		const renderWidth = shallowRef(250)
		const renderMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerOverflow(element)),
			() =>
				h('div', { style: `width: ${renderWidth.value}px` }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-u-row', 'data-vn-overflow': '' }, [
						h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-u-item' }, 'Parcels')]),
						h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-u-item' }, 'Lanes')]),
						h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-u-item' }, 'Drivers')]),
						showLast.value
							? h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-u-item' }, 'Claims')])
							: createCommentVNode('v-if'),
						h('li', { class: 'nav-item dropdown', 'data-vn-overflow-more': '', hidden: true }, [
							h(
								'button',
								{
									type: 'button',
									class: 'nav-link vue-u-more dropdown-toggle',
									'data-bs-toggle': 'dropdown',
									'aria-expanded': 'false',
								},
								'More',
							),
							h('ul', { class: 'dropdown-menu' }),
						]),
					]),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(renderMount.composed.value).element
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			showLast.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			showLast.value = true
			renderWidth.value = 400
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), renderMount.errors.calls]).toStrictEqual([
				{
					row: ['Parcels', 'Lanes', 'Drivers', 'Claims'],
					menu: [],
					more: 'gone',
					open: false,
				},
				[],
			])
		} finally {
			renderMount.unmount()
		}

		const showBlock = shallowRef(true)
		const blockWidth = shallowRef(250)
		const blockMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerOverflow(element)),
			() => {
				openBlock()
				return createElementBlock(
					'div',
					{ style: `width: ${blockWidth.value}px` },
					[
						h('style', style),
						(
							openBlock(),
							createElementBlock(
								'ul',
								{ ref: 'host', class: 'nav vue-u-row', 'data-vn-overflow': '' },
								[
									h('li', { class: 'nav-item' }, [
										h('a', { class: 'nav-link vue-u-item' }, 'Parcels'),
									]),
									h('li', { class: 'nav-item' }, [
										h('a', { class: 'nav-link vue-u-item' }, 'Lanes'),
									]),
									h('li', { class: 'nav-item' }, [
										h('a', { class: 'nav-link vue-u-item' }, 'Drivers'),
									]),
									showBlock.value
										? (
												openBlock(),
												createElementBlock('li', { key: 0, class: 'nav-item' }, [
													h('a', { class: 'nav-link vue-u-item' }, 'Claims'),
												])
											)
										: createCommentVNode('v-if', true),
									h(
										'li',
										{ class: 'nav-item dropdown', 'data-vn-overflow-more': '', hidden: true },
										[
											h(
												'button',
												{
													type: 'button',
													class: 'nav-link vue-u-more dropdown-toggle',
													'data-bs-toggle': 'dropdown',
													'aria-expanded': 'false',
												},
												'More',
											),
											h('ul', { class: 'dropdown-menu' }),
										],
									),
								],
							)
						),
					],
					4,
				)
			},
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(blockMount.composed.value).element
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			showBlock.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			blockWidth.value = 400
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			showBlock.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), blockMount.errors.calls]).toStrictEqual([
				{
					row: ['Parcels', 'Lanes', 'Drivers', 'Claims'],
					menu: [],
					more: 'gone',
					open: false,
				},
				[],
			])
		} finally {
			blockMount.unmount()
		}

		const Pair = defineComponent({
			props: { labels: { type: Array, required: true } },
			render() {
				return this.labels.map((label) =>
					h('li', { key: String(label), class: 'nav-item' }, [
						h('a', { class: 'nav-link vue-u-item' }, String(label)),
					]),
				)
			},
		})
		const showPair = shallowRef(true)
		const pairFirst = shallowRef(false)
		const pairMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerOverflow(element)),
			() => {
				const lead = [
					h('li', { key: 'parcels', class: 'nav-item' }, [
						h('a', { class: 'nav-link vue-u-item' }, 'Parcels'),
					]),
					h('li', { key: 'lanes', class: 'nav-item' }, [
						h('a', { class: 'nav-link vue-u-item' }, 'Lanes'),
					]),
				]
				const pair = showPair.value ? [h(Pair, { key: 'pair', labels: ['Drivers', 'Claims'] })] : []
				return h('div', { style: 'width: 250px' }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-u-row', 'data-vn-overflow': '' }, [
						...(pairFirst.value ? [...pair, ...lead] : [...lead, ...pair]),
						h(
							'li',
							{
								key: 'more',
								class: 'nav-item dropdown',
								'data-vn-overflow-more': '',
								hidden: true,
							},
							[
								h(
									'button',
									{
										type: 'button',
										class: 'nav-link vue-u-more dropdown-toggle',
										'data-bs-toggle': 'dropdown',
										'aria-expanded': 'false',
									},
									'More',
								),
								h('ul', { class: 'dropdown-menu' }),
							],
						),
					]),
				])
			},
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(pairMount.composed.value).element
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			pairFirst.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Drivers', 'Claims'],
				menu: ['Parcels', 'Lanes'],
				more: 'plain',
				open: false,
			})
			pairFirst.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			showPair.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), pairMount.errors.calls]).toStrictEqual([
				{ row: ['Parcels', 'Lanes'], menu: [], more: 'gone', open: false },
				[],
			])
		} finally {
			pairMount.unmount()
		}

		const groupItems = shallowRef<readonly string[]>(['Parcels', 'Lanes', 'Drivers', 'Claims'])
		const groupMount = mountVue(
			() => {
				const wrap = useTemplateRef<HTMLElement>('wrap')
				return useEngine(
					() => wrap.value?.querySelector<HTMLElement>('ul'),
					(element) => createVeneerOverflow(element),
				)
			},
			() =>
				h('div', { ref: 'wrap', style: 'width: 250px' }, [
					h('style', style),
					h(
						TransitionGroup,
						{ tag: 'ul', name: 'ov', class: 'nav vue-u-row', 'data-vn-overflow': '' },
						{
							default: () => [
								...groupItems.value.map((label) =>
									h('li', { key: label, class: 'nav-item' }, [
										h('a', { class: 'nav-link vue-u-item' }, label),
									]),
								),
								h(
									'li',
									{
										key: 'more',
										class: 'nav-item dropdown',
										'data-vn-overflow-more': '',
										hidden: true,
									},
									[
										h(
											'button',
											{
												type: 'button',
												class: 'nav-link vue-u-more dropdown-toggle',
												'data-bs-toggle': 'dropdown',
												'aria-expanded': 'false',
											},
											'More',
										),
										h('ul', { class: 'dropdown-menu' }),
									],
								),
							],
						},
					),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(groupMount.composed.value).element
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Lanes'],
				menu: ['Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			groupItems.value = ['Claims', 'Drivers', 'Parcels', 'Lanes']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), groupMount.errors.calls]).toStrictEqual([
				{ row: ['Claims', 'Drivers'], menu: ['Parcels', 'Lanes'], more: 'plain', open: false },
				[],
			])
			groupItems.value = ['Claims', 'Drivers']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), groupMount.errors.calls]).toStrictEqual([
				{ row: ['Claims', 'Drivers'], menu: [], more: 'gone', open: false },
				[],
			])
		} finally {
			groupMount.unmount()
		}
	})

	it('keeps folded order and bounded walks across keyed v-for, middle and last v-if, pinned v-if, and multi-root components in VeneerOverflow', async () => {
		const style =
			'.vue-w-row{display:flex;flex-wrap:nowrap;list-style:none;margin:0;padding:0}.vue-w-item{box-sizing:border-box;width:80px;flex-shrink:0;display:block}.vue-w-more{box-sizing:border-box;width:70px;flex-shrink:0}.vue-w-row .dropdown-menu{display:none}.vue-w-row .dropdown-menu.show{display:block}'
		const keyed = shallowRef<readonly string[]>(['Parcels', 'Lanes', 'Drivers', 'Claims'])
		const keyedWidth = shallowRef(250)
		const keyedMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerOverflow(element)),
			() =>
				h('div', { style: `width: ${keyedWidth.value}px` }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-w-row', 'data-vn-overflow': '' }, [
						...keyed.value.map((label) =>
							h('li', { key: label, class: 'nav-item' }, [
								h('a', { class: 'nav-link vue-w-item' }, label),
							]),
						),
						h(
							'li',
							{
								key: 'more',
								class: 'nav-item dropdown',
								'data-vn-overflow-more': '',
								hidden: true,
							},
							[
								h(
									'button',
									{
										type: 'button',
										class: 'nav-link vue-w-more dropdown-toggle',
										'data-bs-toggle': 'dropdown',
										'aria-expanded': 'false',
									},
									'More',
								),
								h('ul', { class: 'dropdown-menu' }),
							],
						),
					]),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(keyedMount.composed.value).element
			expect(readOverflow(host).menu).toStrictEqual(['Drivers', 'Claims'])
			expect([
				walkBySibling(host).capped,
				walkBySibling(host).unique,
				walkByParent(host).capped,
			]).toStrictEqual([false, true, false])
			keyed.value = ['Parcels', 'Lanes', 'Claims', 'Seal', 'Drivers']
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Claims', 'Seal', 'Drivers'])
			expect([walkBySibling(host).capped, walkByParent(host).capped]).toStrictEqual([false, false])
			keyedWidth.value = 500
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host).row, keyedMount.errors.calls]).toStrictEqual([
				['Parcels', 'Lanes', 'Claims', 'Seal', 'Drivers'],
				[],
			])
		} finally {
			keyedMount.unmount()
		}

		const showMiddle = shallowRef(true)
		const showLast = shallowRef(true)
		const branchWidth = shallowRef(160)
		const branchMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerOverflow(element)),
			() =>
				h('div', { style: `width: ${branchWidth.value}px` }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-w-row', 'data-vn-overflow': '' }, [
						h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-w-item' }, 'Parcels')]),
						h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-w-item' }, 'Lanes')]),
						showMiddle.value
							? h('li', { class: 'nav-item' }, [
									h('a', { class: 'nav-link vue-w-item' }, 'Drivers'),
								])
							: createCommentVNode('v-if'),
						showLast.value
							? h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-w-item' }, 'Claims')])
							: createCommentVNode('v-if'),
						h('li', { class: 'nav-item dropdown', 'data-vn-overflow-more': '', hidden: true }, [
							h(
								'button',
								{
									type: 'button',
									class: 'nav-link vue-w-more dropdown-toggle',
									'data-bs-toggle': 'dropdown',
									'aria-expanded': 'false',
								},
								'More',
							),
							h('ul', { class: 'dropdown-menu' }),
						]),
					]),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(branchMount.composed.value).element
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels'],
				menu: ['Lanes', 'Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			showMiddle.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Claims'])
			showMiddle.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Drivers', 'Claims'])
			showLast.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Drivers'])
			showLast.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host).menu).toStrictEqual(['Lanes', 'Drivers', 'Claims'])
			expect([
				walkBySibling(host).capped,
				walkBySibling(host).unique,
				walkByParent(host).capped,
			]).toStrictEqual([false, true, false])
			branchWidth.value = 400
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), branchMount.errors.calls]).toStrictEqual([
				{ row: ['Parcels', 'Lanes', 'Drivers', 'Claims'], menu: [], more: 'gone', open: false },
				[],
			])
		} finally {
			branchMount.unmount()
		}

		const showBeforePinned = shallowRef(true)
		const showAfterPinned = shallowRef(true)
		const pinnedWidth = shallowRef(235)
		const pinnedMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerOverflow(element, { pinned: true }),
				),
			() =>
				h('div', { style: `width: ${pinnedWidth.value}px` }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-w-row', 'data-vn-overflow': '' }, [
						h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-w-item' }, 'Parcels')]),
						showBeforePinned.value
							? h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-w-item' }, 'Lanes')])
							: createCommentVNode('v-if'),
						h('li', { class: 'nav-item' }, [
							h('a', { class: 'nav-link vue-w-item active', 'aria-current': 'page' }, 'Drivers'),
						]),
						showAfterPinned.value
							? h('li', { class: 'nav-item' }, [h('a', { class: 'nav-link vue-w-item' }, 'Claims')])
							: createCommentVNode('v-if'),
						h('li', { class: 'nav-item dropdown', 'data-vn-overflow-more': '', hidden: true }, [
							h(
								'button',
								{
									type: 'button',
									class: 'nav-link vue-w-more dropdown-toggle',
									'data-bs-toggle': 'dropdown',
									'aria-expanded': 'false',
								},
								'More',
							),
							h('ul', { class: 'dropdown-menu' }),
						]),
					]),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(pinnedMount.composed.value).element
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Lanes', 'Claims'],
				more: 'plain',
				open: false,
			})
			showBeforePinned.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Claims'],
				more: 'plain',
				open: false,
			})
			showBeforePinned.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Lanes', 'Claims'],
				more: 'plain',
				open: false,
			})
			showAfterPinned.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Lanes'],
				more: 'plain',
				open: false,
			})
			showAfterPinned.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels', 'Drivers'],
				menu: ['Lanes', 'Claims'],
				more: 'plain',
				open: false,
			})
			expect([
				walkBySibling(host).capped,
				walkBySibling(host).unique,
				walkByParent(host).capped,
			]).toStrictEqual([false, true, false])
			pinnedWidth.value = 400
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), pinnedMount.errors.calls]).toStrictEqual([
				{ row: ['Parcels', 'Lanes', 'Drivers', 'Claims'], menu: [], more: 'gone', open: false },
				[],
			])
		} finally {
			pinnedMount.unmount()
		}

		const Roots = defineComponent({
			props: { labels: { type: Array, required: true } },
			render() {
				return this.labels.map((label) =>
					h('li', { key: String(label), class: 'nav-item' }, [
						h('a', { class: 'nav-link vue-w-item' }, String(label)),
					]),
				)
			},
		})
		const showRoots = shallowRef(true)
		const rootsWidth = shallowRef(155)
		const rootsMount = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => createVeneerOverflow(element)),
			() =>
				h('div', { style: `width: ${rootsWidth.value}px` }, [
					h('style', style),
					h('ul', { ref: 'host', class: 'nav vue-w-row', 'data-vn-overflow': '' }, [
						h('li', { key: 'parcels', class: 'nav-item' }, [
							h('a', { class: 'nav-link vue-w-item' }, 'Parcels'),
						]),
						showRoots.value
							? h(Roots, { key: 'roots', labels: ['Lanes', 'Drivers'] })
							: createCommentVNode('v-if'),
						h('li', { key: 'claims', class: 'nav-item' }, [
							h('a', { class: 'nav-link vue-w-item' }, 'Claims'),
						]),
						h(
							'li',
							{
								key: 'more',
								class: 'nav-item dropdown',
								'data-vn-overflow-more': '',
								hidden: true,
							},
							[
								h(
									'button',
									{
										type: 'button',
										class: 'nav-link vue-w-more dropdown-toggle',
										'data-bs-toggle': 'dropdown',
										'aria-expanded': 'false',
									},
									'More',
								),
								h('ul', { class: 'dropdown-menu' }),
							],
						),
					]),
				]),
		)
		try {
			await nextTick()
			await waitForFrame()
			const host = requireValue(rootsMount.composed.value).element
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels'],
				menu: ['Lanes', 'Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			expect([
				walkBySibling(host).capped,
				walkBySibling(host).unique,
				walkByParent(host).capped,
			]).toStrictEqual([false, true, false])
			showRoots.value = false
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels'],
				menu: ['Claims'],
				more: 'plain',
				open: false,
			})
			showRoots.value = true
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect(readOverflow(host)).toStrictEqual({
				row: ['Parcels'],
				menu: ['Lanes', 'Drivers', 'Claims'],
				more: 'plain',
				open: false,
			})
			rootsWidth.value = 400
			await nextTick()
			await waitForFrame()
			await waitForFrame()
			expect([readOverflow(host), rootsMount.errors.calls]).toStrictEqual([
				{ row: ['Parcels', 'Lanes', 'Drivers', 'Claims'], menu: [], more: 'gone', open: false },
				[],
			])
		} finally {
			rootsMount.unmount()
		}
	})
})
