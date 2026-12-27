import type { ShallowRef } from 'vue'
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
import * as browser from '@src/browser'
import {
	BOOTSTRAP_COLLAPSE_EVENTS,
	Veneer,
	VeneerRegistry,
	createBootstrapCollapse,
	createBootstrapCollapsePlugin,
	createBootstrapModal,
	createBootstrapPopover,
	createBootstrapPopoverPlugin,
	createVeneerCombobox,
	createVeneerEditor,
} from '@src/browser'
import { useEngine, useEngineValue } from '@src/vue'
import {
	Teleport,
	createApp,
	defineComponent,
	h,
	isReadonly,
	isRef,
	nextTick,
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
	readResidue,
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

	it('builds one time for each element, whatever create reads, and builds again for another key', async () => {
		const label = shallowRef('Berth 7')
		const builds = createRecorder<readonly [string]>()
		const { composed, unmount } = mountVue(
			() =>
				useEngine(useTemplateRef<HTMLElement>('host'), (element) => {
					builds.handler(label.value)
					return createBootstrapCollapse(element, { toggle: false })
				}),
			() => h('div', { ref: 'host', key: label.value === 'Berth 9' ? 1 : 0, class: 'collapse' }),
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
		const { root, composed, errors, unmount } = mountVue(
			() => {
				const combobox = useEngine(useTemplateRef<HTMLElement>('host'), (element) =>
					createVeneerCombobox(element),
				)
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
			model.value = 'Gdynia'
			await waitForCondition('the model refreshes the field', () => fields.count === 1)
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

	it.for(VUE_ENGINES)(
		'keeps the engine of $name and what it wrote through a render, and ends it at the unmount',
		async ({ execute }) => {
			const { authored, written, kept, ...rest } = await execute()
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
				({ id }) => scanMatrixSilent(dropMatrixRow(matrix, id), subjects, 'shows').length === 0,
			),
		).toStrictEqual([])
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
			expect(seen.calls).toStrictEqual([
				[false, undefined],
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
})
