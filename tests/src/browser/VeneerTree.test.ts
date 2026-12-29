import type {
	VeneerDragEventMap,
	VeneerTreeNotice,
	VeneerTreeCheck,
	VeneerTreeEventMap,
	VeneerTreeInterface,
	VeneerTreeMove,
	VeneerTreeRequest,
} from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	createVeneerDrag,
	createVeneerDragPlugin,
	createVeneerForm,
	createVeneerTree,
	createVeneerTreePlugin,
	createVeneer,
	describeTreeMove,
	readTreeEntries,
	VeneerRegistry,
	VeneerTree,
} from '@src/browser'
import { isVeneerError } from '@src/core'
import { attempt } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import {
	DragReaction,
	TREE_LAYOUT_CASES,
	TREE_POINTER_EVENTS,
	TREE_POINTER_ORDERS,
	createCommandButton,
	dropTreeGrip,
	readTreeFixture,
	readTreeOrder,
	recordTreePointer,
	releaseNativeDrag,
	renderTreeCommandRows,
	renderTreeFixture,
	renderTreeGrips,
	renderTreeLazyOutline,
	renderTreeOutline,
	renderTreeReactionOutline,
	renderTreeResults,
	renderTreeShelf,
	sendPen,
} from '../../setupBrowser.js'
import {
	clickAccessible,
	createDragEvent,
	createKeyboardEvent,
	pressKeys,
	readAccessibilityNode,
	render,
	tapTouch,
	typeAccessible,
	waitForFrame,
} from '@orkestrel/test/browser'

// A form whose tree holds one branch of two lanes and one row beside it, each with a checkbox.
const CHECK_MARKUP = `<form><div class="list-group" role="tree" aria-label="Lanes" data-vn-tree data-vn-checkable>${[
	['Northeast', 1, '', 'aria-expanded="true"'],
	['Newark to Boston', 2, 'name="lane" value="1"', ''],
	['Albany to Buffalo', 2, 'name="lane" value="2"', ''],
	['Midwest', 1, 'name="lane" value="3"', ''],
]
	.map(
		([name, level, field, state]) =>
			`<div class="list-group-item" role="treeitem" aria-level="${level}" ${state}><label><input type="checkbox" class="form-check-input" ${field}> ${name}</label></div>`,
	)
	.join('')}</div></form>`

// One press of each kind on the check fixture: the focused parent, an item, its sibling's label, and the parent.
const CHECK_PRESSES: ReadonlyArray<(host: HTMLElement) => Promise<unknown>> = [
	() => pressKeys(' '),
	(host) => userEvent.click(requireValue(host.querySelector('[value="1"]'))),
	(host) => userEvent.click(requireValue(host.querySelector('label:has([value="2"])'))),
	(host) => tapTouch(requireValue(host.querySelector('input'))),
]

describe('Tree', () => {
	it('validates an invalid first level before ownership, hook binding, or projection', () => {
		const { host, nodes } = renderTreeFixture()
		requireValue(nodes[0]).setAttribute('aria-level', '2')
		const markup = host.innerHTML
		const context = new VeneerRegistry(document).context(createVeneerTreePlugin())
		const owned = createRecorder<readonly [VeneerTreeInterface]>()
		const released = createRecorder<readonly [VeneerTreeInterface]>()
		const bindings = createRecorder<readonly []>()
		try {
			expect(
				() =>
					new VeneerTree(
						host,
						{
							...context,
							own: (component) => {
								owned.handler(component)
								context.own(component)
							},
							release: (component) => {
								released.handler(component)
								context.release(component)
							},
						},
						new VeneerRegistry(document).context(createVeneerDragPlugin()),
						{
							get on() {
								bindings.handler()
								return {}
							},
						},
					),
			).toThrow(expect.objectContaining({ code: 'TREE_LEVEL' }))
			expect(owned.count).toBe(0)
			expect(released.count).toBe(0)
			expect(bindings.count).toBe(0)
			expect(host.innerHTML).toBe(markup)
			expect(context.component(host)).toBeUndefined()
		} finally {
			context.component(host)?.destroy()
			host.remove()
		}
	})

	it('matches every event cancelability to the lazy request contract', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const events = createRecorder<readonly [Event]>()
		const requests = createRecorder<readonly [VeneerTreeRequest]>()
		const failed = Promise.withResolvers<readonly HTMLElement[]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						events.handler(event)
						requests.handler(event.detail)
						event.detail.respond(requests.count === 1 ? failed.promise : [])
					},
					load: events.handler,
					error: events.handler,
				},
			},
		)
		try {
			const projects = requireValue(nodes[0])
			expect(tree.expand(projects)).toBe(true)
			expect([projects.getAttribute('aria-expanded'), nodes[1]?.hidden]).toEqual(['true', false])
			expect(events.count).toBe(0)
			expect(tree.expand(archive)).toBe(true)
			failed.reject(new Error('Archive unavailable'))
			await waitForCondition('tree error event', () => events.count === 2)
			expect(tree.expand(archive)).toBe(true)
			await waitForCondition('tree load event', () => events.count === 4)
			expect(events.calls.map(([event]) => [event.type, event.cancelable])).toEqual([
				['request.vn.tree', true],
				['error.vn.tree', false],
				['request.vn.tree', true],
				['load.vn.tree', false],
			])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('takes only the first response during dispatch and ignores later responses', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const requests = createRecorder<readonly [VeneerTreeRequest]>()
		const loads = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [Event]>()
		const child = document.createElement('div')
		child.setAttribute('role', 'treeitem')
		child.textContent = 'October'
		const parents = createRecorder<readonly [Element | null]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						requests.handler(event.detail)
						event.detail.respond([child])
						event.detail.respond([archive])
					},
					load: (event) => {
						loads.handler(event)
						parents.handler(child.parentElement)
					},
					error: errors.handler,
				},
			},
		)
		try {
			expect(tree.expand(archive)).toBe(true)
			requireValue(requests.calls[0]?.[0]).respond([archive])
			await waitForCondition('first lazy response loads', () => loads.count === 1)
			expect(parents.calls).toEqual([[host]])
			expect(errors.count).toBe(0)
			expect(loads.count).toBe(1)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('skips CSS-hidden rows while preserving a tab stop when the whole host is hidden', async () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		const ports = requireValue(nodes[4])
		projects.style.display = 'none'
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(tree.current).toBe(ports)
			projects.style.removeProperty('display')
			ports.style.display = 'none'
			tree.activate(projects)
			await userEvent.keyboard('{ArrowDown}')
			expect(document.activeElement).toBe(nodes[6])
			tree.expand(projects)
			requireValue(nodes[1]).style.display = 'none'
			tree.activate(projects)
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(nodes[3])
			tree.destroy()
			host.style.display = 'none'
			const hidden = new VeneerTree(
				host,
				new VeneerRegistry(document).context(createVeneerTreePlugin()),
				new VeneerRegistry(document).context(createVeneerDragPlugin()),
			)
			try {
				expect(hidden.current).toBe(projects)
				expect(projects.tabIndex).toBe(0)
			} finally {
				hidden.destroy()
			}
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it.each(['destroy', 'collapse'])(
		'rolls back lazy insertion when a native connection reaction invokes %s',
		async (action) => {
			for (const name of customElements.get('vn-drag-reaction') ? [] : ['vn-drag-reaction'])
				customElements.define(name, DragReaction)
			const { host, nodes } = renderTreeFixture()
			const archive = requireValue(nodes[6])
			const child = document.createElement('vn-drag-reaction')
			child.setAttribute('role', 'treeitem')
			child.textContent = 'October'
			const loads = createRecorder<readonly [Event]>()
			const requests = createRecorder<readonly [VeneerTreeRequest]>()
			const tree = new VeneerTree(
				host,
				new VeneerRegistry(document).context(createVeneerTreePlugin()),
				new VeneerRegistry(document).context(createVeneerDragPlugin()),
				{
					on: {
						request: (event) => {
							requests.handler(event.detail)
							event.detail.respond([child])
						},
						load: loads.handler,
					},
				},
			)
			child.addEventListener('reaction', () => {
				if (action === 'destroy') tree.destroy()
				else tree.collapse(archive)
			})
			try {
				tree.expand(archive)
				await Promise.resolve()
				expect(requests.calls[0]?.[0].signal.aborted).toBe(true)
				expect(child.parentElement).toBeNull()
				expect(child.hasAttribute('aria-level')).toBe(false)
				expect(archive.hasAttribute('data-vn-lazy')).toBe(true)
				expect(archive.getAttribute('aria-expanded')).toBe('false')
				expect(loads.count).toBe(0)
			} finally {
				tree.destroy()
				host.remove()
			}
		},
	)

	it('expands a row when the pointer lands on its SVG icon', async () => {
		const { host, nodes } = renderTreeFixture()
		const parent = requireValue(nodes[0])
		const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		icon.setAttribute('width', '24')
		icon.setAttribute('height', '24')
		icon.setAttribute('aria-hidden', 'true')
		parent.prepend(icon)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			await userEvent.click(icon)
			expect(parent.getAttribute('aria-expanded')).toBe('true')
			expect(document.activeElement).toBe(parent)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('refuses reentrant requests during destruction and removes adopted lazy rows on teardown', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const requests: VeneerTreeRequest[] = []
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						requests.push(event.detail)
						event.detail.respond(pending.promise)
					},
				},
			},
		)
		try {
			tree.expand(archive)
			requireValue(requests[0]).signal.addEventListener('abort', () => tree.expand(archive))
			tree.destroy()
			expect(requests).toHaveLength(1)
			pending.resolve([])
			await Promise.resolve()
		} finally {
			tree.destroy()
			host.remove()
		}
		const loaded = renderTreeFixture()
		const child = document.createElement('div')
		child.setAttribute('role', 'treeitem')
		child.textContent = 'October'
		const owner = new VeneerTree(
			loaded.host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: { request: (event) => event.detail.respond([child]) },
			},
		)
		try {
			owner.expand(requireValue(loaded.nodes[6]))
			await waitForCondition('lazy child adopted', () => child.parentElement === loaded.host)
			owner.destroy()
			expect(child.parentElement).toBeNull()
			expect(child.hasAttribute('aria-level')).toBe(false)
			expect(loaded.host.children.length).toBe(loaded.nodes.length)
		} finally {
			owner.destroy()
			loaded.host.remove()
		}
	})

	it('keeps disabled rows discoverable and refuses their activation and expansion', async () => {
		const { host, nodes } = renderTreeFixture()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			const projects = requireValue(nodes[0])
			projects.setAttribute('aria-disabled', 'true')
			projects.focus()
			await userEvent.keyboard('{ArrowRight}{Enter}')
			expect(projects.getAttribute('aria-expanded')).toBe('false')
			expect((await readAccessibilityNode(projects)).properties).toMatchObject({
				disabled: true,
				focused: true,
			})
			await userEvent.keyboard('{ArrowDown}{ArrowUp}')
			expect(document.activeElement).toBe(projects)
			expect(tree.expand(projects)).toBe(false)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('projects flat hierarchy metadata and roving focus without changing selection', async () => {
		const { host, nodes } = renderTreeFixture()
		const button = document.createElement('button')
		const plugin = createVeneerTreePlugin()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(plugin),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			const projects = requireValue(nodes[0])
			const baltic = requireValue(nodes[1])
			host.before(button)
			projects.setAttribute('aria-current', 'page')
			baltic.setAttribute('aria-selected', 'true')
			expect(tree.current).toBe(projects)
			expect(nodes.map((node) => node.hidden)).toEqual([
				false,
				true,
				true,
				true,
				false,
				true,
				false,
			])
			expect(
				nodes.map((node) => [
					node.getAttribute('aria-level'),
					node.getAttribute('aria-setsize'),
					node.getAttribute('aria-posinset'),
				]),
			).toEqual([
				['1', '3', '1'],
				['2', '2', '1'],
				['3', '1', '1'],
				['2', '2', '2'],
				['1', '3', '2'],
				['2', '1', '1'],
				['1', '3', '3'],
			])
			expect(nodes.map((node) => [node.tabIndex, node.hasAttribute('data-vn-current')])).toEqual(
				nodes.map((node) => (node === projects ? [0, true] : [-1, false])),
			)
			expect([tree.activate(baltic), tree.activate(projects)]).toEqual([false, true])
			expect(document.activeElement).toBe(projects)
			expect(await readAccessibilityNode(projects)).toMatchObject({
				role: 'treeitem',
				name: 'Projects',
				properties: { level: 1, expanded: false, focused: true },
			})
			await userEvent.keyboard('{ArrowRight}{ArrowRight}')
			expect(tree.current).toBe(baltic)
			expect(nodes.map((node) => [node.tabIndex, node.hasAttribute('data-vn-current')])).toEqual(
				nodes.map((node) => (node === baltic ? [0, true] : [-1, false])),
			)
			expect(await readAccessibilityNode(baltic)).toMatchObject({
				role: 'treeitem',
				properties: { level: 2, expanded: false, focused: true, selected: true },
			})
			await userEvent.click(requireValue(nodes[3]))
			expect(tree.current).toBe(nodes[3])
			button.focus()
			await userEvent.keyboard('{Tab}')
			expect(document.activeElement).toBe(nodes[3])
			expect(projects.getAttribute('aria-current')).toBe('page')
			expect(nodes.filter((node) => node.hasAttribute('aria-current'))).toEqual([projects])
			expect(nodes.filter((node) => node.hasAttribute('aria-selected'))).toEqual([baltic])
		} finally {
			tree.destroy()
			button.remove()
			host.remove()
		}
	})

	it('starts a parent that carries aria-expanded true open and any other one closed, and takes the attribute off a row with no child', () => {
		const { host, nodes } = renderTreeFixture()
		const [projects, baltic, brief, reports, ports] = nodes
		projects?.setAttribute('aria-expanded', 'true')
		baltic?.removeAttribute('aria-expanded')
		reports?.setAttribute('aria-expanded', 'true')
		const tree = createVeneerTree(host)
		try {
			expect(
				[projects, baltic, reports, ports].map((node) => node?.getAttribute('aria-expanded')),
			).toStrictEqual(['true', 'false', null, 'false'])
			expect([baltic, reports, brief].map((node) => node?.hidden)).toStrictEqual([
				false,
				false,
				true,
			])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('calls the listener that `on` names for each event of the tree', () => {
		const { host } = renderTreeFixture()
		const events = createRecorder<readonly [string]>()
		const tree = createVeneerTree(host, {
			on: {
				request: ({ type }) => events.handler(`request ${type}`),
				load: ({ type }) => events.handler(`load ${type}`),
				error: ({ type }) => events.handler(`error ${type}`),
				filter: ({ type }) => events.handler(`filter ${type}`),
				move: ({ type }) => events.handler(`move ${type}`),
				change: ({ type }) => events.handler(`change ${type}`),
				check: ({ type }) => events.handler(`check ${type}`),
			},
		})
		const names = ['request', 'load', 'error', 'filter', 'move', 'change', 'check']
		try {
			for (const name of names) host.dispatchEvent(new Event(`${name}.vn.tree`))
			expect(events.calls).toStrictEqual(names.map((name) => [`${name} ${name}.vn.tree`]))
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('reports a failed request and a change of the rows that leaves the levels invalid', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const errors = createRecorder<readonly [VeneerTreeEventMap['error']['detail']]>()
		const failure = new Error('offline')
		const tree = createVeneerTree(host, {
			on: {
				request: (event) => event.detail.respond(Promise.reject(failure)),
				error: (event) => errors.handler(event.detail),
			},
		})
		const stray = document.createElement('div')
		stray.setAttribute('role', 'treeitem')
		stray.setAttribute('aria-level', '3')
		try {
			expect(tree.expand(archive)).toBe(true)
			await waitForCondition('the failed request reports', () => errors.count === 1)
			host.append(stray)
			await waitForCondition('the invalid level reports', () => errors.count === 2)
			expect(errors.calls).toStrictEqual([
				[{ node: archive, error: failure }],
				[{ node: host, error: expect.objectContaining({ code: 'TREE_LEVEL' }) }],
			])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('reads the levels and the checks that a script wrote at a refresh', () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		const tree = createVeneerTree(host)
		const [parent, , last] = rows
		try {
			last?.setAttribute('aria-level', '1')
			requireValue(host.querySelector<HTMLInputElement>('[value="1"]')).checked = true
			expect([
				last?.getAttribute('aria-setsize'),
				last?.getAttribute('aria-posinset'),
				parent?.getAttribute('aria-checked'),
			]).toStrictEqual(['2', '2', 'false'])
			tree.refresh()
			expect([
				last?.getAttribute('aria-setsize'),
				last?.getAttribute('aria-posinset'),
				parent?.getAttribute('aria-checked'),
			]).toStrictEqual(['3', '2', 'true'])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses an option of another name or form with TREE_OPTIONS before ownership', () => {
		const { root, host } = renderTreeOutline()
		const registry = new VeneerRegistry(document)
		try {
			for (const options of [
				{ reorder: { depth: 0 } },
				{ reorder: { depth: 1.5 } },
				{ reorder: { refuse: true } },
				{ reorder: { levels: 2 } },
				{ checkable: 'yes' },
				{ match: 'name' },
				{ on: 'check' },
				{ levels: 2 },
			])
				expect(
					attempt(() =>
						Reflect.apply(createVeneerTreePlugin, undefined, [options]).create(host, registry),
					),
				).toMatchObject({ success: false, error: { code: 'TREE_OPTIONS' } })
			expect(registry.component(createVeneerTreePlugin(), host)).toBeUndefined()
		} finally {
			root.remove()
		}
	})

	it('drives every APG navigation key without wrapping or selecting', async () => {
		const { host, nodes } = renderTreeFixture()
		requireValue(nodes[3]).textContent = '\n\tReports \n'
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			const projects = requireValue(nodes[0])
			projects.focus()
			await userEvent.keyboard('{ArrowUp}')
			expect(document.activeElement).toBe(projects)
			await userEvent.keyboard('{ArrowDown}')
			expect(document.activeElement).toBe(nodes[4])
			await userEvent.keyboard('{ArrowUp}{ArrowRight}')
			expect(document.activeElement).toBe(projects)
			expect(projects.getAttribute('aria-expanded')).toBe('true')
			await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
			expect(document.activeElement).toBe(nodes[2])
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(nodes[2])
			await userEvent.keyboard('{ArrowLeft}')
			expect(document.activeElement).toBe(nodes[1])
			await userEvent.keyboard('{ArrowLeft}')
			expect(requireValue(nodes[2]).hidden).toBe(true)
			await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
			expect(document.activeElement).toBe(projects)
			expect(projects.getAttribute('aria-expanded')).toBe('false')
			await userEvent.keyboard('{End}{ArrowDown}')
			expect(document.activeElement).toBe(nodes[6])
			await userEvent.keyboard('{Home}*')
			expect([nodes[0], nodes[4]].map((node) => node?.getAttribute('aria-expanded'))).toEqual([
				'true',
				'true',
			])
			expect(requireValue(nodes[1]).getAttribute('aria-expanded')).toBe('false')
			await userEvent.keyboard('r')
			expect(document.activeElement).toBe(nodes[3])
			expect((await readAccessibilityNode(requireValue(nodes[3]))).properties).toMatchObject({
				level: 2,
				focused: true,
			})
			await userEvent.keyboard('{Home}pp')
			expect(document.activeElement).toBe(nodes[0])
			await userEvent.keyboard('{Home}po')
			expect(document.activeElement).toBe(nodes[4])
			await userEvent.keyboard('{Home}gd')
			expect(document.activeElement).toBe(nodes[5])
			expect(host.querySelector('[aria-selected]')).toBeNull()
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('requests lazy children once, keeps focus on the parent, and exposes their hierarchy', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const requests = createRecorder<readonly [VeneerTreeRequest]>()
		const plugin = createVeneerTreePlugin({
			on: {
				request: (event) => {
					requests.handler(event.detail)
					event.detail.respond(pending.promise)
				},
			},
		})
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(plugin),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						requests.handler(event.detail)
						event.detail.respond(pending.promise)
					},
				},
			},
		)
		try {
			archive.focus()
			await userEvent.keyboard('{ArrowRight}{ArrowRight}')
			expect(requests.count).toBe(1)
			expect(archive.getAttribute('aria-busy')).toBe('true')
			const child = document.createElement('div')
			child.setAttribute('role', 'treeitem')
			child.textContent = 'October'
			pending.resolve([child])
			await waitForCondition('children commit', () => child.parentElement === host)
			expect(archive.hasAttribute('aria-busy')).toBe(false)
			expect(archive.hasAttribute('data-vn-lazy')).toBe(false)
			expect(document.activeElement).toBe(archive)
			expect([
				child.getAttribute('aria-level'),
				child.getAttribute('aria-setsize'),
				child.getAttribute('aria-posinset'),
			]).toEqual(['2', '1', '1'])
			expect((await readAccessibilityNode(child)).properties).toMatchObject({ level: 2 })
			await userEvent.keyboard('{ArrowRight}')
			expect(document.activeElement).toBe(child)
			tree.collapse(archive)
			expect(document.activeElement).toBe(archive)
			tree.expand(archive)
			expect(requests.count).toBe(1)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('cancels requests, aborts collapse and destruction, and ignores stale completions', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const requests: VeneerTreeRequest[] = []
		const pending: Array<ReturnType<typeof Promise.withResolvers<readonly HTMLElement[]>>> = []
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						requests.push(event.detail)
						const deferred = Promise.withResolvers<readonly HTMLElement[]>()
						pending.push(deferred)
						event.detail.respond(deferred.promise)
						if (requests.length === 1) event.preventDefault()
					},
				},
			},
		)
		try {
			expect(tree.expand(archive)).toBe(false)
			expect(requests[0]?.signal.aborted).toBe(true)
			expect(tree.expand(archive)).toBe(true)
			expect(tree.collapse(archive)).toBe(true)
			expect(requests[1]?.signal.aborted).toBe(true)
			expect(tree.expand(archive)).toBe(true)
			pending[0]?.resolve([])
			pending[1]?.reject(new Error('stale'))
			await Promise.resolve()
			expect(archive.getAttribute('aria-busy')).toBe('true')
			tree.destroy()
			expect(requests[2]?.signal.aborted).toBe(true)
			pending[2]?.resolve([])
			await Promise.resolve()
			expect(archive.hasAttribute('data-vn-lazy')).toBe(true)
			expect(archive.hasAttribute('aria-busy')).toBe(false)
			expect(tree.expand(archive)).toBe(false)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('recovers from lazy rejection, refuses attached children, and turns an empty load into a leaf', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const errors = createRecorder<readonly [unknown]>()
		const failed = Promise.withResolvers<readonly HTMLElement[]>()
		const child = document.createElement('div')
		child.setAttribute('role', 'treeitem')
		const template = document.createElement('template')
		template.innerHTML = '<div role="treeitem">November</div>'
		const foreign = requireValue(template.content.querySelector('div'))
		const fragment = document.importNode(template.content, true)
		const branch = document.createElement('div')
		branch.setAttribute('role', 'treeitem')
		branch.innerHTML = '<div role="treeitem">December</div>'
		foreign.remove()
		// The page, a repeat, no row, a fragment, another document, and a nested row, in this order.
		const refused = [
			[requireValue(nodes[0])],
			[child, child],
			[document.createElement('div')],
			[requireValue(fragment.querySelector('div'))],
			[foreign],
			[branch],
		]
		const responses = [failed.promise, ...refused, []].values()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => event.detail.respond(requireValue(responses.next().value)),
					error: (event) => errors.handler(event.detail.error),
				},
			},
		)
		try {
			expect(tree.expand(archive)).toBe(true)
			failed.reject(new Error('offline'))
			await waitForCondition('failed load settles', () => errors.count === 1)
			expect(archive.hasAttribute('aria-busy')).toBe(false)
			expect(archive.getAttribute('aria-expanded')).toBe('false')
			for (const index of refused.keys()) {
				expect(tree.expand(archive)).toBe(true)
				await waitForCondition(`response ${index} refused`, () => errors.count === index + 2)
			}
			expect(nodes[0]?.parentElement).toBe(host)
			expect(errors.calls.slice(1)).toStrictEqual(
				refused.map(() => [expect.objectContaining({ code: 'TREE_CHILDREN' })]),
			)
			expect(host.children).toHaveLength(nodes.length)
			expect(tree.expand(archive)).toBe(true)
			await waitForCondition('empty load settles', () => !archive.hasAttribute('data-vn-lazy'))
			expect(archive.hasAttribute('aria-expanded')).toBe(false)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('reconciles removed rows, aborts detached requests, and restores only owned projections', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const requests = createRecorder<readonly [VeneerTreeRequest]>()
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						requests.handler(event.detail)
						event.detail.respond(pending.promise)
					},
				},
			},
		)
		try {
			tree.expand(archive)
			archive.remove()
			await waitForCondition(
				'removed parent aborts',
				() => requests.calls[0]?.[0].signal.aborted === true,
			)
			expect(requireValue(nodes[0]).getAttribute('aria-setsize')).toBe('2')
			expect(archive.getAttribute('tabindex')).toBeNull()
			requireValue(nodes[0]).setAttribute('tabindex', '7')
			tree.destroy()
			expect(requireValue(nodes[0]).getAttribute('tabindex')).toBe('7')
			expect(nodes.some((node) => node.hasAttribute('data-vn-current'))).toBe(false)
			expect(nodes.some((node) => node.hasAttribute('aria-posinset'))).toBe(false)
			pending.resolve([])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('boots through the plugin, preserves native link activation, and ignores modified or composed keys', async () => {
		const { host, nodes } = renderTreeFixture()
		const plugin = createVeneerTreePlugin()
		const veneer = createVeneer(host, { plugins: [plugin] })
		const clicks = createRecorder<readonly [Event]>()
		const link = requireValue(nodes[2])
		link.addEventListener('click', (event) => {
			event.preventDefault()
			clicks.handler(event)
		})
		try {
			const tree = requireValue(new VeneerRegistry(document).component(plugin, host))
			tree.expand(requireValue(nodes[0]))
			tree.expand(requireValue(nodes[1]))
			tree.activate(link)
			await userEvent.keyboard('{Enter}')
			expect(clicks.count).toBe(1)
			for (const options of [
				{ isComposing: true },
				{ ctrlKey: true },
				{ altKey: true },
				{ metaKey: true },
				{ shiftKey: true },
			]) {
				const event = new KeyboardEvent('keydown', {
					...options,
					key: 'ArrowDown',
					bubbles: true,
					cancelable: true,
				})
				link.dispatchEvent(event)
				expect(event.defaultPrevented).toBe(false)
				expect(document.activeElement).toBe(link)
			}
			await userEvent.click(requireValue(nodes[0]))
			expect(link.hidden).toBe(true)
			veneer.destroy()
			expect(tree.destroyed).toBe(true)
			expect(new VeneerRegistry(document).component(plugin, host)).toBeUndefined()
		} finally {
			veneer.destroy()
			host.remove()
		}
	})

	it('rejects skipped levels and nested rows before writing and keeps an empty tree reachable', () => {
		const { host, nodes } = renderTreeFixture()
		const original = host.innerHTML
		for (const level of ['4', '0', '-1', '1.5', 'first']) {
			requireValue(nodes[1]).setAttribute('aria-level', level)
			expect(() => createVeneerTree(host)).toThrow(expect.objectContaining({ code: 'TREE_LEVEL' }))
		}
		host.innerHTML = original
		host.removeAttribute('role')
		expect(() => createVeneerTree(host)).toThrow(expect.objectContaining({ code: 'TREE_ANATOMY' }))
		host.setAttribute('role', 'tree')
		const first = requireValue(host.firstElementChild)
		first.append(requireValue(first.nextElementSibling))
		expect(() => createVeneerTree(host)).toThrow(expect.objectContaining({ code: 'TREE_ANATOMY' }))
		host.replaceChildren()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(host.tabIndex).toBe(0)
			expect(tree.current).toBeUndefined()
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('shows each filter match with its ancestors and counts only the matched rows shown', () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		requireValue(nodes[3]).setAttribute('aria-label', 'Quarterly reports')
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { filter: (event) => filters.handler(event.detail) } },
		)
		try {
			tree.filter('brief')
			// Brief shows with Baltic and Projects, which open for it, and the count names Brief alone.
			expect(nodes.map((node) => node.hidden)).toEqual([
				false,
				false,
				false,
				true,
				true,
				true,
				true,
			])
			expect(nodes.map((node) => node.getAttribute('aria-expanded'))).toEqual([
				'true',
				'true',
				null,
				null,
				'false',
				null,
				'false',
			])
			// The label stands for the row's text, and Baltic, which holds no match now, closes again.
			tree.filter('quarterly')
			expect(nodes.map((node) => node.hidden)).toEqual([false, true, true, false, true, true, true])
			expect(requireValue(nodes[1]).getAttribute('aria-expanded')).toBe('false')
			tree.filter('r')
			expect(nodes.map((node) => node.hidden)).toEqual([
				false,
				false,
				false,
				false,
				false,
				true,
				false,
			])
			// The reader's collapse hides Brief and Reports, so the count keeps only the matches shown.
			tree.collapse(projects)
			expect(nodes.map((node) => node.hidden)).toEqual([
				false,
				true,
				true,
				true,
				false,
				true,
				false,
			])
			expect(filters.calls).toEqual([
				[{ query: 'brief', count: 1, partial: true }],
				[{ query: 'quarterly', count: 1, partial: true }],
				[{ query: 'r', count: 5, partial: true }],
				[{ query: 'r', count: 3, partial: true }],
			])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('matches filter rows through the match option in place of the row text', () => {
		const { host, nodes } = renderTreeFixture()
		requireValue(nodes[5]).dataset.code = 'PL'
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				match: (node, query) => node.dataset.code === query,
				on: { filter: (event) => filters.handler(event.detail) },
			},
		)
		try {
			tree.filter('PL')
			expect(nodes.map((node) => node.hidden)).toEqual([true, true, true, true, false, false, true])
			// The row text no longer decides a match.
			tree.filter('Gdańsk')
			expect(nodes.every((node) => node.hidden)).toBe(true)
			expect(filters.calls).toEqual([
				[{ query: 'PL', count: 1, partial: true }],
				[{ query: 'Gdańsk', count: 0, partial: true }],
			])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('reports a partial filter while a lazy branch is unloaded and projects again once it loads', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => event.detail.respond(pending.promise),
					filter: (event) => filters.handler(event.detail),
				},
			},
		)
		try {
			tree.filter('archive')
			expect(filters.calls).toEqual([[{ query: 'archive', count: 1, partial: true }]])
			expect(tree.expand(archive)).toBe(true)
			expect(filters.count).toBe(1)
			const old = document.createElement('div')
			old.setAttribute('role', 'treeitem')
			old.textContent = 'Archive 1990'
			const recent = document.createElement('div')
			recent.setAttribute('role', 'treeitem')
			recent.textContent = 'October'
			pending.resolve([old, recent])
			await waitForCondition('the archive loads under the filter', () => old.parentElement === host)
			expect([old.hidden, recent.hidden]).toEqual([false, true])
			expect(filters.calls).toEqual([
				[{ query: 'archive', count: 1, partial: true }],
				[{ query: 'archive', count: 2, partial: false }],
			])
			// The load answered the reader's own expansion, so the archive stays open after the clear.
			tree.filter('')
			expect(archive.getAttribute('aria-expanded')).toBe('true')
			expect([old.hidden, recent.hidden]).toEqual([false, false])
			expect(filters.calls.at(-1)).toEqual([{ query: '', count: 0, partial: false }])
			expect(filters.count).toBe(3)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('keeps a collapse made during a filter after the clear and restores the rest of the reader expansion', async () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		const baltic = requireValue(nodes[1])
		const ports = requireValue(nodes[4])
		const gdansk = requireValue(nodes[5])
		gdansk.setAttribute('aria-label', 'Gdańsk briefing')
		const field = document.createElement('input')
		field.type = 'search'
		field.setAttribute('aria-label', 'Filter folders')
		host.before(field)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		field.addEventListener('input', () => tree.filter(field.value))
		try {
			// The reader opens Projects and Ports and leaves Baltic closed.
			tree.expand(projects)
			tree.expand(ports)
			await typeAccessible('Filter folders', 'brief')
			expect(baltic.getAttribute('aria-expanded')).toBe('true')
			expect(gdansk.hidden).toBe(false)
			// The reader folds Ports during the filter.
			await userEvent.click(ports)
			expect(ports.getAttribute('aria-expanded')).toBe('false')
			expect(gdansk.hidden).toBe(true)
			await typeAccessible('Filter folders', '')
			expect([projects, baltic, ports].map((node) => node.getAttribute('aria-expanded'))).toEqual([
				'true',
				'false',
				'false',
			])
			expect(nodes.map((node) => node.hidden)).toEqual([
				false,
				false,
				true,
				false,
				false,
				true,
				false,
			])
		} finally {
			tree.destroy()
			host.remove()
			field.remove()
		}
	})

	it('reveals a row during a filter so it shows once the filter clears, moving neither focus nor the tab stop', async () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		const baltic = requireValue(nodes[1])
		const brief = requireValue(nodes[2])
		const ports = requireValue(nodes[4])
		const gdansk = requireValue(nodes[5])
		const field = document.createElement('input')
		field.type = 'search'
		field.setAttribute('aria-label', 'Filter folders')
		host.before(field)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		field.addEventListener('input', () => tree.filter(field.value))
		try {
			await typeAccessible('Filter folders', 'gda')
			expect(tree.current).toBe(ports)
			expect(tree.reveal(brief)).toBe(false)
			expect(brief.hidden).toBe(true)
			expect(tree.reveal(gdansk)).toBe(true)
			expect(tree.current).toBe(ports)
			expect(document.activeElement).toBe(field)
			await typeAccessible('Filter folders', '')
			expect([brief.hidden, gdansk.hidden]).toEqual([false, false])
			expect(tree.current).toBe(projects)
			// Without a filter, a reveal opens the ancestors at once.
			for (const parent of [baltic, projects]) expect(tree.collapse(parent)).toBe(true)
			expect(brief.hidden).toBe(true)
			expect(tree.reveal(brief)).toBe(true)
			expect([projects, baltic].map((row) => row.getAttribute('aria-expanded'))).toEqual([
				'true',
				'true',
			])
			expect(tree.current).toBe(projects)
			expect(document.activeElement).toBe(field)
		} finally {
			tree.destroy()
			host.remove()
			field.remove()
		}
	})

	it('reveals a row without moving focus or the tab stop while focus sits on a row that does not hold the stop', () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		const brief = requireValue(nodes[2])
		const ports = requireValue(nodes[4])
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			tree.filter('gda')
			expect(tree.activate(ports)).toBe(true)
			// The clear returns the stop to Projects, which held it before the filter, and leaves focus
			// on Ports.
			tree.filter('')
			expect(tree.current).toBe(projects)
			expect(document.activeElement).toBe(ports)
			expect(tree.reveal(brief)).toBe(true)
			expect(document.activeElement).toBe(ports)
			expect(tree.current).toBe(projects)
			expect([...host.querySelectorAll('[tabindex="0"]')]).toEqual([projects])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('counts position and set size over the siblings a filter shows and over every sibling after the clear', () => {
		const { host, nodes } = renderTreeFixture()
		const rows = [0, 3, 6].map((index) => requireValue(nodes[index]))
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			// Projects, Reports, and Archive read their places among every sibling before a filter.
			const full = [
				['1', '3'],
				['2', '2'],
				['3', '3'],
			]
			expect(
				rows.map((row) => [row.getAttribute('aria-posinset'), row.getAttribute('aria-setsize')]),
			).toEqual(full)
			tree.filter('archive')
			expect([
				requireValue(nodes[6]).getAttribute('aria-posinset'),
				requireValue(nodes[6]).getAttribute('aria-setsize'),
			]).toEqual(['1', '1'])
			// Projects shows as the holder of Reports, and Baltic, which holds no match, does not count.
			tree.filter('reports')
			expect(
				rows
					.slice(0, 2)
					.map((row) => [row.getAttribute('aria-posinset'), row.getAttribute('aria-setsize')]),
			).toEqual([
				['1', '1'],
				['1', '1'],
			])
			tree.filter('  ')
			expect(nodes.filter((node) => !node.hidden)).toEqual([nodes[0], nodes[4], nodes[6]])
			expect(
				rows.map((row) => [row.getAttribute('aria-posinset'), row.getAttribute('aria-setsize')]),
			).toEqual(full)
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('leaves no tab stop and moves no focus when a typed filter matches nothing', async () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		const field = document.createElement('input')
		field.type = 'search'
		field.setAttribute('aria-label', 'Filter folders')
		host.before(field)
		const after = document.createElement('button')
		after.type = 'button'
		after.textContent = 'After'
		host.after(after)
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { filter: (event) => filters.handler(event.detail) } },
		)
		field.addEventListener('input', () => tree.filter(field.value))
		try {
			expect(tree.current).toBe(projects)
			await typeAccessible('Filter folders', 'zzz')
			expect(nodes.every((node) => node.hidden)).toBe(true)
			expect(tree.current).toBeUndefined()
			expect(host.hasAttribute('tabindex')).toBe(false)
			expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(0)
			expect(document.activeElement).toBe(field)
			expect(filters.calls.at(-1)).toEqual([{ query: 'zzz', count: 0, partial: true }])
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(after)
			// Control: the clear gives the stop back to Projects, which held it before the filter.
			await typeAccessible('Filter folders', '')
			expect(tree.current).toBe(projects)
			expect([...host.querySelectorAll('[tabindex="0"]')]).toEqual([projects])
			expect(document.activeElement).toBe(field)
		} finally {
			tree.destroy()
			host.remove()
			field.remove()
			after.remove()
		}
	})

	it('moves the tab stop to the nearest shown ancestor under a filter and returns it at the clear without moving focus', () => {
		const { host, nodes } = renderTreeFixture()
		const inbox = document.createElement('div')
		inbox.className = 'list-group-item'
		inbox.setAttribute('role', 'treeitem')
		inbox.setAttribute('aria-level', '1')
		inbox.textContent = 'Inbox'
		host.prepend(inbox)
		const projects = requireValue(nodes[0])
		const brief = requireValue(nodes[2])
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			tree.expand(projects)
			tree.expand(requireValue(nodes[1]))
			expect(tree.activate(brief)).toBe(true)
			tree.filter('o')
			// Baltic and Brief hide, so the stop climbs past Baltic to Projects, not to Inbox.
			expect([inbox, ...nodes].map((node) => node.hidden)).toEqual([
				false,
				false,
				true,
				true,
				false,
				false,
				true,
				true,
			])
			expect(tree.current).toBe(projects)
			expect([...host.querySelectorAll('[tabindex="0"]')]).toEqual([projects])
			expect(document.activeElement).not.toBe(projects)
			tree.filter('')
			expect(tree.current).toBe(brief)
			expect([...host.querySelectorAll('[tabindex="0"]')]).toEqual([brief])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('emits one filter event per projection and one for the clear', async () => {
		const { host, nodes } = renderTreeFixture()
		const projects = requireValue(nodes[0])
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { filter: (event) => filters.handler(event.detail) } },
		)
		try {
			tree.filter('r')
			tree.filter('re')
			tree.collapse(projects)
			tree.expand(projects)
			expect(tree.reveal(requireValue(nodes[5]))).toBe(false)
			tree.refresh()
			const records = document.createElement('div')
			records.className = 'list-group-item'
			records.setAttribute('role', 'treeitem')
			records.setAttribute('aria-level', '1')
			records.textContent = 'Records'
			host.append(records)
			await waitForCondition('the observer reconciles the appended row', () =>
				records.hasAttribute('aria-posinset'),
			)
			// Records follows Projects, the holder of Reports, among the roots the filter shows.
			expect([records.getAttribute('aria-posinset'), records.getAttribute('aria-setsize')]).toEqual(
				['2', '2'],
			)
			tree.filter('')
			tree.refresh()
			expect(filters.calls).toEqual([
				[{ query: 'r', count: 5, partial: true }],
				[{ query: 're', count: 1, partial: true }],
				[{ query: 're', count: 0, partial: true }],
				[{ query: 're', count: 1, partial: true }],
				[{ query: 're', count: 1, partial: true }],
				[{ query: 're', count: 1, partial: true }],
				[{ query: 're', count: 2, partial: true }],
				[{ query: '', count: 0, partial: false }],
			])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('opens every closed sibling with one filter event for a star, and leaves a sibling the filter hides closed', () => {
		const root = render(
			`<div role="tree" aria-label="Folders">${['Projects', 'Ports', 'Quays']
				.map(
					(name) =>
						`<div role="treeitem" aria-level="1" aria-expanded="false">${name}</div><div role="treeitem" aria-level="2">${name} notes</div>`,
				)
				.join(
					'',
				)}<div role="treeitem" aria-level="1" aria-expanded="false" data-vn-lazy>Archive</div></div>`,
		)
		const { host, rows } = readTreeFixture(root)
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const requests = createRecorder<readonly [HTMLElement]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				match: (node) => ['Projects', 'Ports', 'Archive'].includes(node.textContent),
				on: {
					filter: (event) => filters.handler(event.detail),
					request: (event) => requests.handler(event.detail.node),
				},
			},
		)
		try {
			tree.filter('p')
			expect(tree.activate(requireValue(rows[0]))).toBe(true)
			filters.clear()
			rows[0]?.dispatchEvent(createKeyboardEvent('keydown', { key: '*' }))
			expect(filters.calls).toEqual([[{ query: 'p', count: 3, partial: true }]])
			expect(requests.calls).toEqual([[rows[6]]])
			tree.filter('')
			expect([rows[0], rows[2], rows[4]].map((row) => row?.getAttribute('aria-expanded'))).toEqual([
				'true',
				'true',
				'false',
			])
			expect([rows[1], rows[3], rows[5]].map((row) => row?.hidden)).toEqual([false, false, true])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('reads the layout of an untouched row one time for an arrow key, and projects the branches a star opens one time', () => {
		const { root, host, rows, results } = renderTreeResults()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(tree.activate(requireValue(rows[0]))).toBe(true)
			results.clear()
			rows[0]?.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown' }))
			expect(document.activeElement).toBe(rows[2])
			expect(results.count).toBe(1)
			results.clear()
			rows[2]?.dispatchEvent(createKeyboardEvent('keydown', { key: '*' }))
			expect([rows[1], rows[3], rows[5]].map((row) => row?.hidden)).toEqual([false, false, false])
			// The key reads the visible rows, the star asks the branch, and one projection reads the rows again.
			expect(results.count).toBe(3)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('starts no lazy request while a person types a filter query', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const requests = createRecorder<readonly [VeneerTreeRequest]>()
		const filters = createRecorder<readonly [VeneerTreeEventMap['filter']['detail']]>()
		const field = document.createElement('input')
		field.type = 'search'
		field.setAttribute('aria-label', 'Filter folders')
		host.before(field)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					request: (event) => {
						requests.handler(event.detail)
						event.detail.respond(pending.promise)
					},
					filter: (event) => filters.handler(event.detail),
				},
			},
		)
		field.addEventListener('input', () => tree.filter(field.value))
		try {
			await typeAccessible('Filter folders', 'archive')
			expect(filters.calls.map(([detail]) => detail.query).filter((query) => query !== '')).toEqual(
				['a', 'ar', 'arc', 'arch', 'archi', 'archiv', 'archive'],
			)
			expect(filters.calls.at(-1)).toEqual([{ query: 'archive', count: 1, partial: true }])
			expect(requests.count).toBe(0)
			expect(archive.hasAttribute('aria-busy')).toBe(false)
			// Control: Right on the shown lazy row is the reader's own request, and it starts one.
			expect(tree.activate(archive)).toBe(true)
			await pressKeys('{ArrowRight}')
			expect(requests.count).toBe(1)
			expect(archive.getAttribute('aria-busy')).toBe('true')
		} finally {
			tree.destroy()
			host.remove()
			field.remove()
		}
	})

	it.each(lifecycle.CONSTRUCTION_CLEANUP_CASES)(
		'rolls back tree hook getters and preserves the original error: cleanup=%s',
		(throwing) => {
			const fixture = lifecycle.renderTreeFixture()
			const host = fixture.host
			try {
				const result = lifecycle.exerciseConstructionRollback(
					host,
					engines.createVeneerTreePlugin(),
					(context, failure) =>
						new engines.VeneerTree(
							host,
							context,
							new VeneerRegistry(document).context(createVeneerDragPlugin()),
							{
								on: {
									get request() {
										if (failure) throw failure
										return () => undefined
									},
								},
							},
						),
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
				fixture.host.remove()
			}
		},
	)
})

describe('Tree reorder', () => {
	it('moves a branch the same way through trusted Alt keys and the four commands', async () => {
		const sequence: ReadonlyArray<readonly [string, string, string]> = [
			['Guides', '{Alt>}{ArrowDown}{/Alt}', 'Move down'],
			['Guides', '{Alt>}{ArrowUp}{/Alt}', 'Move up'],
			['Archive', '{Alt>}{ArrowRight}{/Alt}', 'Indent'],
			['Events', '{Alt>}{ArrowLeft}{/Alt}', 'Outdent'],
		]
		const readings: Array<Record<string, unknown>> = []
		const navigation: Array<string | undefined> = []
		for (const input of ['keys', 'commands']) {
			const { root, host } = renderTreeOutline()
			const tree = new VeneerTree(
				host,
				new VeneerRegistry(document).context(createVeneerTreePlugin()),
				new VeneerRegistry(document).context(createVeneerDragPlugin()),
			)
			try {
				for (const [label, keys, command] of sequence) {
					const node = requireValue(
						Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]')).find(
							(row) => row.textContent.trim() === label,
						),
					)
					expect(tree.activate(node)).toBe(true)
					// The last toolbar button stands before the tree, so one Tab reaches the row.
					root.querySelector<HTMLElement>('[role="toolbar"] > :last-child')?.focus()
					await pressKeys('{Tab}')
					expect(document.activeElement).toBe(node)
					const step = input === 'keys' ? pressKeys(keys) : clickAccessible('button', command)
					await step
					readings.push({
						input,
						order: readTreeOrder(host),
						ranks: [
							node.getAttribute('aria-level'),
							node.getAttribute('aria-posinset'),
							node.getAttribute('aria-setsize'),
						],
						active: tree.current === node,
						focus: document.activeElement?.textContent.trim(),
						stops: host.querySelectorAll('[role="treeitem"][tabindex="0"]').length,
						host: host.getAttribute('tabindex'),
						hidden: host.querySelectorAll('[role="treeitem"][hidden]').length,
					})
				}
				// Unmodified arrows keep Tree's navigation in reorder mode, and a button ignores them.
				await pressKeys('{ArrowUp}')
				navigation.push(document.activeElement?.textContent.trim())
			} finally {
				tree.destroy()
				root.remove()
			}
		}
		const expected = [
			['Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)', ['1', '2', '3']],
			['Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)', ['1', '1', '3']],
			['Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)', ['2', '2', '2']],
			['Guides(1), Setup(2), Install(2), Reference(1), Archive(2), Events(1)', ['1', '3', '3']],
		]
		expect(readings).toStrictEqual(
			['keys', 'commands'].flatMap((input) =>
				expected.map(([order, ranks], at) => ({
					input,
					order,
					ranks,
					active: true,
					// A key move keeps focus on the moved row; a command keeps it on its button.
					focus: input === 'keys' ? sequence[at]?.[0] : sequence[at]?.[2],
					stops: 1,
					host: null,
					hidden: 0,
				})),
			),
		)
		expect(navigation).toStrictEqual(['Archive', 'Outdent'])
	})

	it('refuses boundary, root, and leaf moves without changing the rows, focus, or tab stop', async () => {
		const { root, host } = renderTreeOutline()
		const [guides, setup, install, reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const moves = createRecorder<readonly [VeneerTreeMove]>()
		const changes = createRecorder<readonly [VeneerTreeMove | VeneerTreeCheck]>()
		const claims = createRecorder<readonly [boolean]>()
		const listening = new AbortController()
		window.addEventListener('keydown', (event) => claims.handler(event.defaultPrevented), {
			signal: listening.signal,
		})
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					move: (event) => moves.handler(event.detail),
					change: (event) => changes.handler(event.detail),
				},
			},
		)
		const output = requireValue(host.nextElementSibling)
		try {
			const attempts: ReadonlyArray<readonly [HTMLElement | undefined, string]> = [
				[guides, '{Alt>}{ArrowUp}{/Alt}'],
				[guides, '{Alt>}{ArrowLeft}{/Alt}'],
				[setup, 'Indent'],
				[install, 'Indent'],
				[guides, 'Move up'],
			]
			const readings: unknown[] = []
			for (const [node, input] of attempts) {
				expect(tree.activate(requireValue(node))).toBe(true)
				const before = host.innerHTML
				const step = input.startsWith('{') ? pressKeys(input) : clickAccessible('button', input)
				await step
				readings.push([
					host.innerHTML === before,
					document.activeElement?.textContent.trim(),
					tree.current === node,
				])
			}
			await waitForDelay(20)
			expect(readings).toStrictEqual([
				[true, 'Guides', true],
				[true, 'Guides', true],
				[true, 'Indent', true],
				[true, 'Indent', true],
				[true, 'Move up', true],
			])
			expect(readTreeOrder(host)).toBe(
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			)
			expect(host.querySelectorAll('[role="treeitem"][tabindex="0"]')).toHaveLength(1)
			expect([moves.count, changes.count, output.textContent]).toStrictEqual([0, 0, ''])
			// Every structural chord is claimed, so a refusal never reaches the browser's history keys.
			expect(claims.calls.filter(([prevented]) => prevented)).toHaveLength(2)
			// `admits` resolves without moving, emitting, or announcing.
			const markup = host.innerHTML
			expect(tree.admits(requireValue(guides), { parent: setup })).toBe(false)
			expect(tree.admits(requireValue(archive), { parent: reference })).toBe(true)
			expect(tree.admits(requireValue(archive), { parent: reference, before: setup })).toBe(false)
			await waitForDelay(20)
			expect([host.innerHTML, moves.count, changes.count, output.textContent]).toStrictEqual([
				markup,
				0,
				0,
				'',
			])
		} finally {
			listening.abort()
			tree.destroy()
			root.remove()
		}
	})

	it('emits a cancelable move whose veto prevents every mutation and one change per verified move', async () => {
		const { root, host } = renderTreeOutline()
		const [guides, , , reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const moves = createRecorder<readonly [Event]>()
		const changes = createRecorder<readonly [Event]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					move: (event) => {
						moves.handler(event)
						// The first proposal and the first keyboard proposal are vetoed.
						if (moves.count === 1 || moves.count === 3) event.preventDefault()
					},
					change: changes.handler,
				},
			},
		)
		const output = requireValue(host.nextElementSibling)
		try {
			const markup = host.innerHTML
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(false)
			await waitForDelay(20)
			expect([host.innerHTML, changes.count, output.textContent]).toStrictEqual([markup, 0, ''])
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(true)
			expect(changes.count).toBe(1)
			expect(tree.activate(requireValue(guides))).toBe(true)
			const before = host.innerHTML
			await pressKeys('{Alt>}{ArrowDown}{/Alt}')
			expect([host.innerHTML, changes.count]).toStrictEqual([before, 1])
			await pressKeys('{Alt>}{ArrowDown}{/Alt}')
			expect(changes.count).toBe(2)
			expect(moves.calls.map(([event]) => [event.type, event.cancelable])).toStrictEqual(
				Array.from({ length: 4 }, () => ['move.vn.tree', true]),
			)
			expect(changes.calls.map(([event]) => [event.type, event.cancelable])).toStrictEqual([
				['change.vn.tree', false],
				['change.vn.tree', false],
			])
			const detail = changes.calls[0]?.[0]
			expect(detail instanceof CustomEvent && Object.isFrozen(detail.detail)).toBe(true)
			expect(detail instanceof CustomEvent ? detail.detail : undefined).toEqual({
				node: archive,
				members: [archive],
				source: { parent: undefined, before: undefined },
				target: { parent: reference, before: undefined },
				level: 2,
				position: 2,
				total: 2,
			})
			expect(readTreeOrder(host)).toBe(
				'Reference(1), Events(2), Archive(2), Guides(1), Setup(2), Install(2)',
			)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('places a branch before the row its placement names, or last under its parent', () => {
		const { root, host, rows } = renderTreeOutline()
		const [guides, , , reference, events, archive] = rows
		const tree = createVeneerTree(host)
		const orders: string[] = []
		try {
			for (const placement of [
				{ parent: reference, before: events },
				{ parent: guides },
				{ before: reference },
				{},
			]) {
				expect(tree.move(requireValue(archive), placement)).toBe(true)
				orders.push(readTreeOrder(host))
			}
			expect(orders).toStrictEqual([
				'Guides(1), Setup(2), Install(2), Reference(1), Archive(2), Events(2)',
				'Guides(1), Setup(2), Install(2), Archive(2), Reference(1), Events(2)',
				'Guides(1), Setup(2), Install(2), Archive(1), Reference(1), Events(2)',
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses a move on a true return of refuse before any notification', () => {
		const { root, host } = renderTreeOutline()
		const [, , , reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const moves = createRecorder<readonly [VeneerTreeMove]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				reorder: { refuse: (move) => move.level !== 1 },
				on: { move: (event) => moves.handler(event.detail) },
			},
		)
		try {
			expect(tree.admits(requireValue(archive), { parent: reference })).toBe(false)
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(false)
			expect(moves.count).toBe(0)
			expect(tree.move(requireValue(archive), { before: reference })).toBe(true)
			expect(moves.count).toBe(1)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses admits, move, keys, and commands under a nonblank filter and admits them after the clear', async () => {
		const { root, host } = renderTreeOutline()
		const [, , , reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const moves = createRecorder<readonly [VeneerTreeMove]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { move: (event) => moves.handler(event.detail) } },
		)
		try {
			tree.filter('Archive')
			expect(tree.activate(requireValue(archive))).toBe(true)
			const markup = host.innerHTML
			expect(tree.admits(requireValue(archive), { parent: reference })).toBe(false)
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(false)
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
			await clickAccessible('button', 'Move up')
			expect([host.innerHTML, moves.count]).toStrictEqual([markup, 0])
			tree.filter('')
			expect(tree.admits(requireValue(archive), { parent: reference })).toBe(true)
			expect(tree.activate(requireValue(archive))).toBe(true)
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
			await clickAccessible('button', 'Move up')
			expect(moves.count).toBe(2)
			expect(readTreeOrder(host)).toBe(
				'Archive(1), Guides(1), Setup(2), Install(2), Reference(1), Events(2)',
			)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('keeps the committed order and levels together through destroy, and a reboot reads them', () => {
		const { root, host } = renderTreeOutline()
		const [guides, , , reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(true)
			expect(tree.move(requireValue(guides), {})).toBe(true)
			tree.destroy()
			expect(readTreeOrder(host)).toBe(
				'Reference(1), Events(2), Archive(2), Guides(1), Setup(2), Install(2)',
			)
			expect(root.querySelector('output')).toBeNull()
			const reboot = new VeneerTree(
				host,
				new VeneerRegistry(document).context(createVeneerTreePlugin()),
				new VeneerRegistry(document).context(createVeneerDragPlugin()),
			)
			try {
				expect(
					readTreeEntries(host).map(({ node, parent }) => [
						node.textContent.trim(),
						parent?.textContent.trim(),
						node.getAttribute('aria-posinset'),
						node.getAttribute('aria-setsize'),
					]),
				).toStrictEqual([
					['Reference', undefined, '1', '2'],
					['Events', 'Reference', '1', '2'],
					['Archive', 'Reference', '2', '2'],
					['Guides', undefined, '2', '2'],
					['Setup', 'Guides', '1', '2'],
					['Install', 'Guides', '2', '2'],
				])
			} finally {
				reboot.destroy()
			}
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('moves the branch of an activated row command without toggling the row or following its link', async () => {
		const { root, host } = renderTreeCommandRows()
		const [guides] = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
		const hash = location.hash
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			await clickAccessible('button', 'Move Guides down')
			expect(readTreeOrder(host)).toBe('Archive(1), Guides(1), Setup(2)')
			expect([
				guides?.getAttribute('aria-expanded'),
				document.activeElement?.textContent,
			]).toStrictEqual(['true', 'Move Guides down'])
			await clickAccessible('button', 'Move Archive down')
			expect(readTreeOrder(host)).toBe('Guides(1), Setup(2), Archive(1)')
			expect([guides?.getAttribute('aria-expanded'), location.hash]).toStrictEqual(['true', hash])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses pending branches and lazy-ownership moves, and destroy releases only its own lazy rows', async () => {
		const { root, host } = renderTreeLazyOutline()
		const [archive, shared, notes] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const september = document.createElement('div')
		september.setAttribute('role', 'treeitem')
		september.setAttribute('data-vn-container', '')
		september.textContent = 'September'
		const october = document.createElement('div')
		october.setAttribute('role', 'treeitem')
		october.textContent = 'October'
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const loads = createRecorder<readonly [Event]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { request: (event) => event.detail.respond(pending.promise), load: loads.handler } },
		)
		try {
			// Unloaded, then loading: no move touches the branch or places a row under it.
			expect(tree.admits(requireValue(archive), { before: notes })).toBe(false)
			expect(tree.admits(requireValue(shared), { parent: archive })).toBe(false)
			expect(tree.expand(requireValue(archive))).toBe(true)
			expect(tree.admits(requireValue(archive), { before: notes })).toBe(false)
			pending.resolve([september, october])
			await waitForCondition('tree lazy load', () => loads.count === 1)
			// An authored row never lands under a Tree-created parent, and a created row keeps its parent.
			expect(tree.move(requireValue(shared), { parent: september })).toBe(false)
			expect(tree.move(october, {})).toBe(false)
			expect(tree.activate(october)).toBe(true)
			await pressKeys('{Alt>}{ArrowLeft}{/Alt}')
			expect(readTreeOrder(host)).toBe('Archive(1), September(2), October(2), Shared(1), Notes(1)')
			// Created rows reorder inside their loading branch, and the loaded branch moves whole.
			expect(tree.move(october, { parent: archive, before: september })).toBe(true)
			expect(tree.move(requireValue(archive), { before: notes })).toBe(true)
			expect(readTreeOrder(host)).toBe('Shared(1), Archive(1), October(2), September(2), Notes(1)')
			tree.destroy()
			expect(readTreeOrder(host)).toBe('Shared(1), Archive(1), Notes(1)')
			expect([september.isConnected, october.isConnected]).toStrictEqual([false, false])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('clears the last move sentence when a page row arrives in the task that completes a lazy load', async () => {
		const { root, host } = renderTreeLazyOutline()
		const [archive, shared] = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
		const october = document.createElement('div')
		october.setAttribute('role', 'treeitem')
		october.textContent = 'October'
		const drafts = document.createElement('div')
		drafts.setAttribute('role', 'treeitem')
		drafts.textContent = 'Drafts'
		const pending = Promise.withResolvers<readonly HTMLElement[]>()
		const loads = createRecorder<readonly [Event]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { request: (event) => event.detail.respond(pending.promise), load: loads.handler } },
		)
		try {
			const output = requireValue(host.nextElementSibling)
			expect(tree.expand(requireValue(archive))).toBe(true)
			expect(tree.move(requireValue(shared), {})).toBe(true)
			await waitForCondition('tree move sentence', () => output.textContent !== '')
			expect(output.textContent).toBe('Moved Shared to the top level, position 3 of 3')
			pending.resolve([october])
			host.append(drafts)
			await waitForCondition('tree lazy load', () => loads.count === 1)
			expect(readTreeOrder(host)).toBe('Archive(1), October(2), Notes(1), Shared(1), Drafts(1)')
			expect(shared?.getAttribute('aria-setsize')).toBe('4')
			expect(output.textContent).toBe('')
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('indents with Alt and the logical forward arrow under a right-to-left direction', async () => {
		const { root, host } = renderTreeOutline('data-vn-reorder dir="rtl"')
		const archive = requireValue(host.querySelectorAll<HTMLElement>('[role="treeitem"]')[5])
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(getComputedStyle(host).direction).toBe('rtl')
			expect(tree.activate(archive)).toBe(true)
			await pressKeys('{Alt>}{ArrowLeft}{/Alt}')
			expect(archive.getAttribute('aria-level')).toBe('2')
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			expect(archive.getAttribute('aria-level')).toBe('1')
			expect(document.activeElement).toBe(archive)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('announces one sentence per verified move with direct-sibling counts and none for a refusal', async () => {
		const { root, host } = renderTreeOutline()
		const [guides, , , reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const described = createRecorder<readonly [VeneerTreeNotice | undefined]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				reorder: {
					describe: (move) => {
						described.handler(move)
						return `Outline: ${describeTreeMove(move)}`
					},
				},
			},
		)
		try {
			const output = requireValue(host.nextElementSibling)
			expect(root.querySelectorAll('output')).toHaveLength(1)
			expect([
				output.tagName,
				output.getAttribute('aria-live'),
				output.getAttribute('aria-atomic'),
				output.getAttribute('aria-label'),
				output.textContent,
			]).toStrictEqual(['OUTPUT', 'polite', 'true', 'Outline: Move status', ''])
			expect(tree.activate(requireValue(archive))).toBe(true)
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			await waitForCondition('tree move sentence', () => output.textContent !== '')
			expect(output.textContent).toBe('Outline: Moved Archive into Reference, position 2 of 2')
			expect(tree.activate(requireValue(guides))).toBe(true)
			await clickAccessible('button', 'Move down')
			await waitForCondition('tree branch sentence', () =>
				output.textContent.startsWith('Outline: Moved Guides'),
			)
			expect(output.textContent).toBe(
				'Outline: Moved Guides to the top level, position 2 of 2, with 2 nested items',
			)
			await clickAccessible('button', 'Move down')
			await waitForDelay(20)
			expect(output.textContent).toBe(
				'Outline: Moved Guides to the top level, position 2 of 2, with 2 nested items',
			)
			expect(described.calls).toStrictEqual([
				[undefined],
				[{ label: 'Archive', parent: 'Reference', position: 2, total: 2, descendants: 0 }],
				[{ label: 'Guides', parent: '', position: 2, total: 2, descendants: 2 }],
			])
			tree.destroy()
			const plain = createVeneerTree(host)
			const line = requireValue(host.nextElementSibling)
			expect(plain.move(requireValue(guides), { before: reference })).toBe(true)
			await waitForCondition('the default sentence', () => line.textContent !== '')
			expect(line.textContent).toBe(
				describeTreeMove({ label: 'Guides', parent: '', position: 1, total: 2, descendants: 2 }),
			)
			expect(described.count).toBe(3)
			plain.destroy()
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('speaks a move beside its host after the host mounts late and after it moves to another parent', async () => {
		const { root, host } = renderTreeOutline()
		const archive = requireValue(host.querySelectorAll<HTMLElement>('[role="treeitem"]')[5])
		const aside = document.createElement('div')
		root.after(aside)
		host.remove()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			for (const [parent, key, sentence] of [
				[root, '{ArrowRight}', 'Moved Archive into Reference, position 2 of 2'],
				[aside, '{ArrowLeft}', 'Moved Archive to the top level, position 3 of 3'],
			] as const) {
				parent.append(host)
				expect(tree.activate(archive)).toBe(true)
				await pressKeys(`{Alt>}${key}{/Alt}`)
				await waitForCondition(
					'the output beside the host speaks',
					() => host.nextElementSibling?.textContent === sentence,
				)
				expect(document.querySelectorAll('output')).toHaveLength(1)
			}
		} finally {
			tree.destroy()
			aside.remove()
			root.remove()
		}
	})

	it('speaks a move beside a host that a change listener moves to another parent', async () => {
		const { root, host, rows } = renderTreeOutline()
		const aside = document.createElement('div')
		root.after(aside)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { change: () => aside.append(host) } },
		)
		try {
			expect(tree.move(requireValue(rows[5]), { parent: rows[3] })).toBe(true)
			await waitForCondition(
				'the output beside the moved host speaks',
				() =>
					host.nextElementSibling?.textContent === 'Moved Archive into Reference, position 2 of 2',
			)
			expect(document.querySelectorAll('output')).toHaveLength(1)
		} finally {
			tree.destroy()
			aside.remove()
			root.remove()
		}
	})

	it('opens, enters, closes, and leaves a branch by the logical arrows under a right-to-left direction', async () => {
		const { root, host, rows } = readTreeFixture(renderTreeOutline('dir="rtl"').root)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		const guides = requireValue(rows[0])
		try {
			expect(tree.activate(guides)).toBe(true)
			await pressKeys('{ArrowRight}')
			expect(guides.getAttribute('aria-expanded')).toBe('false')
			await pressKeys('{ArrowLeft}')
			expect(guides.getAttribute('aria-expanded')).toBe('true')
			await pressKeys('{ArrowLeft}')
			expect(document.activeElement).toBe(rows[1])
			await pressKeys('{ArrowRight}')
			expect(document.activeElement).toBe(guides)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('leaves the Alt chords, the commands, and the output alone outside reorder mode', async () => {
		const { root, host } = renderTreeOutline('')
		const [guides, , , reference, , archive] = Array.from(
			host.querySelectorAll<HTMLElement>('[role="treeitem"]'),
		)
		const claims = createRecorder<readonly [boolean]>()
		const listening = new AbortController()
		window.addEventListener('keydown', (event) => claims.handler(event.defaultPrevented), {
			signal: listening.signal,
		})
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			const markup = host.innerHTML
			expect(tree.activate(requireValue(guides))).toBe(true)
			await pressKeys('{Alt>}{ArrowDown}{/Alt}')
			await clickAccessible('button', 'Move down')
			expect(tree.admits(requireValue(archive), { parent: reference })).toBe(false)
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(false)
			expect([host.innerHTML === markup, root.querySelector('output')]).toStrictEqual([true, null])
			expect(claims.calls.some(([prevented]) => prevented)).toBe(false)
		} finally {
			listening.abort()
			tree.destroy()
			root.remove()
		}
	})

	it('lets the attributes of a booted host win over the plugin options and keeps the reorder leaves of the plugin', () => {
		const { root, host } = readTreeFixture(render(CHECK_MARKUP))
		host.setAttribute('data-vn-reorder', '')
		const refusals = createRecorder<readonly [VeneerTreeMove]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerTreePlugin({
					checkable: false,
					reorder: {
						refuse: (move) => {
							refusals.handler(move)
							return true
						},
					},
				}),
			],
		})
		try {
			const tree = createVeneerTree(host)
			const rows = host.querySelectorAll<HTMLElement>('[role="treeitem"]')
			expect(rows[0]?.getAttribute('aria-checked')).not.toBeNull()
			expect(tree.admits(requireValue(rows[2]), { parent: rows[0], before: rows[1] })).toBe(false)
			expect(refusals.count).toBe(1)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('creates a tree over the attributes and the options of one call, and returns it to a later call', () => {
		const { root, host } = renderTreeOutline()
		const tree = createVeneerTree(host, { match: (_, query) => query === 'all' })
		try {
			expect(createVeneerTree(host)).toBe(tree)
			tree.filter('all')
			expect(host.querySelectorAll('[role="treeitem"]:not([hidden])')).toHaveLength(6)
			tree.filter('Guides')
			expect(host.querySelectorAll('[role="treeitem"]:not([hidden])')).toHaveLength(0)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses a reorder depth that is not a positive integer before ownership', () => {
		const { root, host } = renderTreeOutline()
		const context = new VeneerRegistry(document).context(createVeneerTreePlugin())
		try {
			for (const depth of [0, 1.5, Number.NaN])
				expect(
					() =>
						new VeneerTree(
							host,
							context,
							new VeneerRegistry(document).context(createVeneerDragPlugin()),
							{ reorder: { depth } },
						),
				).toThrow(expect.objectContaining({ code: 'TREE_OPTIONS' }))
			expect(context.component(host)).toBeUndefined()
			expect(root.querySelector('output')).toBeNull()
		} finally {
			context.component(host)?.destroy()
			root.remove()
		}
	})

	it('leaves focus outside the tree where a move listener put it, for a key move and a command', async () => {
		const { root, host, rows } = renderTreeOutline()
		const [guides, , , , , archive] = rows
		const outside = requireValue(
			Array.from(root.querySelectorAll('button')).find(
				(button) => button.textContent === 'Outside',
			),
		)
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { move: () => outside.focus() } },
		)
		try {
			expect(tree.activate(requireValue(archive))).toBe(true)
			await pressKeys('{Alt>}{ArrowUp}{/Alt}')
			expect([readTreeOrder(host), document.activeElement, tree.current]).toStrictEqual([
				'Guides(1), Setup(2), Install(2), Archive(1), Reference(1), Events(2)',
				outside,
				archive,
			])
			expect(tree.activate(requireValue(guides))).toBe(true)
			await clickAccessible('button', 'Move down')
			expect([readTreeOrder(host), document.activeElement]).toStrictEqual([
				'Archive(1), Guides(1), Setup(2), Install(2), Reference(1), Events(2)',
				outside,
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses a proposal whose move listener added or removed a row, before any mutation', async () => {
		const { root, host, rows } = renderTreeOutline()
		const [, , , reference, , archive] = rows
		const notes = document.createElement('div')
		notes.setAttribute('role', 'treeitem')
		notes.setAttribute('aria-level', '1')
		notes.textContent = 'Notes'
		const moves = createRecorder<readonly []>()
		const changes = createRecorder<readonly [Event]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{
				on: {
					move: () => {
						moves.handler()
						if (moves.count === 1) host.append(notes)
						else notes.remove()
					},
					change: changes.handler,
				},
			},
		)
		const output = requireValue(host.nextElementSibling)
		// A real observer records every placement of the Archive row the engine makes.
		const placements = new MutationObserver(() => undefined)
		placements.observe(host, { childList: true })
		try {
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(false)
			expect(readTreeOrder(host)).toBe(
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1), Notes(1)',
			)
			expect(tree.move(requireValue(archive), { parent: reference })).toBe(false)
			expect(readTreeOrder(host)).toBe(
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			)
			const moved = placements
				.takeRecords()
				.filter((record) => Array.from(record.addedNodes).includes(requireValue(archive)))
			await waitForDelay(20)
			expect([moves.count, moved.length, changes.count, output.textContent]).toStrictEqual([
				2,
				0,
				0,
				'',
			])
		} finally {
			placements.disconnect()
			tree.destroy()
			root.remove()
		}
	})

	it('moves nothing and emits no change when a move listener destroys the tree', () => {
		const { root, host, rows } = renderTreeOutline()
		const [, , , reference, , archive] = rows
		const changes = createRecorder<readonly [Event]>()
		const placements = new MutationObserver(() => undefined)
		placements.observe(host, { childList: true })
		const tree: VeneerTreeInterface = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { move: () => tree.destroy(), change: changes.handler } },
		)
		try {
			expect(tree.move(requireValue(archive), { before: reference })).toBe(false)
			const moved = placements
				.takeRecords()
				.filter((record) => Array.from(record.addedNodes).includes(requireValue(archive)))
			expect([
				readTreeOrder(host),
				moved.length,
				changes.count,
				tree.destroyed,
				root.querySelector('output'),
			]).toStrictEqual([
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
				0,
				0,
				true,
				null,
			])
		} finally {
			placements.disconnect()
			tree.destroy()
			root.remove()
		}
	})

	it('restores the captured order and levels when a row reaction breaks verification', async () => {
		const { root, host, rows } = renderTreeReactionOutline()
		const [, , , reference, , archive] = rows
		const changes = createRecorder<readonly [Event]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { change: changes.handler } },
		)
		const output = requireValue(host.nextElementSibling)
		try {
			expect(archive?.tagName).toBe('VN-TREE-ROW-REACTION')
			expect(tree.move(requireValue(archive), { before: reference })).toBe(false)
			await waitForDelay(20)
			// Tree puts its own move back; the reaction's write on Events is application work it keeps.
			expect([readTreeOrder(host), changes.count, output.textContent]).toStrictEqual([
				'Guides(1), Setup(2), Install(2), Reference(1), Events(1), Archive(1)',
				0,
				'',
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('restores the moved row captured level when a row reaction breaks a move into a parent', async () => {
		const { root, host, rows } = renderTreeReactionOutline()
		const [guides, , , , , archive] = rows
		const changes = createRecorder<readonly [Event]>()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { change: changes.handler } },
		)
		const output = requireValue(host.nextElementSibling)
		try {
			// The move would take Archive from level 1 to level 2 at the end of the Guides branch.
			expect(tree.admits(requireValue(archive), { parent: guides })).toBe(true)
			expect(tree.move(requireValue(archive), { parent: guides })).toBe(false)
			await waitForDelay(20)
			// Tree restores Archive's place and its captured level 1; the reaction's Events write stands.
			expect([
				readTreeOrder(host),
				archive?.getAttribute('aria-level'),
				changes.count,
				output.textContent,
			]).toStrictEqual([
				'Guides(1), Setup(2), Install(2), Reference(1), Events(1), Archive(1)',
				'1',
				0,
				'',
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('caps a branch at the reorder depth', () => {
		const { root, host, rows } = renderTreeOutline()
		const [, , , reference, , archive] = rows
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ reorder: { depth: 1 } },
		)
		try {
			expect(tree.admits(requireValue(archive), { parent: reference })).toBe(false)
			expect(tree.admits(requireValue(archive), { before: reference })).toBe(true)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('places a branch into an empty row marked data-vn-container and opens it', () => {
		const { root, host, rows } = renderTreeOutline('data-vn-reorder', 'data-vn-container')
		const [, , , , events, archive] = rows
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(tree.move(requireValue(events), { parent: archive })).toBe(true)
			expect([
				readTreeOrder(host),
				archive?.getAttribute('aria-expanded'),
				events?.hidden,
			]).toStrictEqual([
				'Guides(1), Setup(2), Install(2), Reference(1), Archive(1), Events(2)',
				'true',
				false,
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses moving a row marked aria-disabled', () => {
		const { root, host, rows } = renderTreeOutline('data-vn-reorder', 'aria-disabled="true"')
		const [, , , reference, , archive] = rows
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(tree.admits(requireValue(archive), { before: reference })).toBe(false)
			expect(tree.move(requireValue(archive), { before: reference })).toBe(false)
			expect(tree.admits(requireValue(reference), {})).toBe(true)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it.each([
		{ key: 'ArrowDown', altKey: false },
		{ key: 'a', altKey: false },
		{ key: 'ArrowDown', altKey: true },
	])(
		'keeps the active row and the order when another listener prevented $key with Alt $altKey',
		({ key, altKey }) => {
			const { root, host, rows } = renderTreeOutline()
			const guides = requireValue(rows[0])
			const tree = new VeneerTree(
				host,
				new VeneerRegistry(document).context(createVeneerTreePlugin()),
				new VeneerRegistry(document).context(createVeneerDragPlugin()),
			)
			const stop = new AbortController()
			const order = readTreeOrder(host)
			try {
				expect(tree.activate(guides)).toBe(true)
				window.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
				guides.dispatchEvent(createKeyboardEvent('keydown', { key, altKey }))
				expect(document.activeElement).toBe(guides)
				expect(readTreeOrder(host)).toBe(order)
			} finally {
				stop.abort()
				tree.destroy()
				root.remove()
			}
		},
	)

	it('claims a structural chord it refuses on a host marked aria-disabled', () => {
		const { root, host, rows } = renderTreeOutline()
		const guides = requireValue(rows[0])
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		const order = readTreeOrder(host)
		const chord = createKeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true })
		const plain = createKeyboardEvent('keydown', { key: 'ArrowDown' })
		try {
			host.setAttribute('aria-disabled', 'true')
			guides.dispatchEvent(chord)
			guides.dispatchEvent(plain)
			expect([chord.defaultPrevented, plain.defaultPrevented]).toEqual([true, false])
			expect(readTreeOrder(host)).toBe(order)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it.each<{ readonly name: string; readonly call: (tree: VeneerTreeInterface) => void }>([
		{ name: 'filters the tree', call: (tree) => tree.filter('Archive') },
		{
			name: 'disables the host',
			call: ({ element }) => element.setAttribute('aria-disabled', 'true'),
		},
	])('moves nothing and emits no change when a move listener $name', ({ call }) => {
		const { root, host, rows } = renderTreeOutline()
		const [, , , reference, , archive] = rows
		const changes = createRecorder<readonly [Event]>()
		const tree: VeneerTreeInterface = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
			{ on: { move: () => call(tree), change: changes.handler } },
		)
		const order = readTreeOrder(host)
		try {
			expect(tree.move(requireValue(archive), { before: reference })).toBe(false)
			expect(readTreeOrder(host)).toBe(order)
			expect(changes.count).toBe(0)
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('refuses every move on a host marked aria-disabled', () => {
		const { root, host, rows } = renderTreeOutline('data-vn-reorder aria-disabled="true"')
		const [, , , reference, , archive] = rows
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			new VeneerRegistry(document).context(createVeneerDragPlugin()),
		)
		try {
			expect(tree.admits(requireValue(archive), { before: reference })).toBe(false)
			expect(tree.move(requireValue(archive), { before: reference })).toBe(false)
			expect(readTreeOrder(host)).toBe(
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			)
		} finally {
			tree.destroy()
			root.remove()
		}
	})
})

describe('Tree checkboxes', () => {
	it('reports the checked leaves in order, posts them with the form, and holds the focus on the row through Space, a click, and a touch', async () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		const form = requireValue(host.closest('form'))
		const changes = createRecorder<readonly [readonly [string, readonly string[]]]>()
		const native = createRecorder<readonly [Event]>()
		const moves = createRecorder<readonly [Event]>()
		host.addEventListener('change', native.handler)
		const scope = createVeneer(root, {
			plugins: [
				createVeneerTreePlugin({
					on: {
						change: moves.handler,
						check: ({ detail }) =>
							changes.handler([
								detail.node.textContent.trim(),
								detail.leaves.map((leaf) => leaf.textContent.trim()),
							]),
					},
				}),
			],
		})
		try {
			const [parent, first] = rows
			const readings: unknown[] = []
			parent?.focus()
			for (const press of CHECK_PRESSES) {
				await press(host)
				readings.push([
					document.activeElement?.textContent.trim(),
					rows.map((row) => row.getAttribute('aria-checked')),
					new FormData(form).getAll('lane'),
				])
			}
			expect(readings).toStrictEqual([
				['Northeast', ['true', 'true', 'true', 'false'], ['1', '2']],
				['Newark to Boston', ['mixed', 'false', 'true', 'false'], ['2']],
				['Albany to Buffalo', ['false', 'false', 'false', 'false'], []],
				['Northeast', ['true', 'true', 'true', 'false'], ['1', '2']],
			])
			expect(changes.calls.map(([reading]) => reading)).toStrictEqual([
				['Northeast', ['Newark to Boston', 'Albany to Buffalo']],
				['Newark to Boston', ['Albany to Buffalo']],
				['Albany to Buffalo', []],
				['Northeast', ['Newark to Boston', 'Albany to Buffalo']],
			])
			expect([native.count, moves.count]).toEqual([4, 0])
			expect(first?.getAttribute('aria-expanded')).toBeNull()
			expect(parent?.getAttribute('aria-expanded')).toBe('true')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('tells the form document each lane that a press on a parent and a branch loaded under a check write, so a repaint keeps them', async () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		const form = requireValue(host.closest('form'))
		host.insertAdjacentHTML(
			'beforeend',
			'<div role="treeitem" aria-level="1" aria-expanded="false" data-vn-lazy><label><input type="checkbox"> West</label></div>',
		)
		const branch = requireValue(host.querySelector<HTMLElement>('[data-vn-lazy]'))
		const model = createForm({
			fields: [
				{
					name: 'lane',
					control: 'checkbox',
					choices: ['1', '2', '3', '4', '5', '6', '7'].map((value) => ({ value, label: value })),
				},
			],
		})
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		const told: unknown[] = []
		const checks = createRecorder<readonly [Event]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerTreePlugin({
					on: {
						check: checks.handler,
						request: ({ detail }) => {
							detail.respond(
								[
									['value="4"', 'false'],
									['value="5"', 'false'],
									['value="6" disabled', 'false'],
									['value="7"', 'true'],
								].map(([field, disabled]) => {
									const row = document.createElement('div')
									row.setAttribute('role', 'treeitem')
									row.setAttribute('aria-disabled', String(disabled))
									row.innerHTML = `<label><input type="checkbox" name="lane" ${field}> Lane</label>`
									return row
								}),
							)
						},
					},
				}),
			],
		})
		const readings: unknown[] = []
		try {
			host.addEventListener('input', ({ target }) => {
				told.push(target instanceof HTMLInputElement ? target.value : undefined)
			})
			for (const [row, presses] of [
				[rows[0], [' ']],
				[branch, [' ', '{ArrowRight}']],
				[branch, [' ']],
			] as const) {
				row?.focus()
				for (const keys of presses) await pressKeys(keys)
				await waitForCondition('no row loads', () => host.querySelector('[aria-busy]') === null)
				// The binding repaints after the rows arrive.
				await waitForFrame()
				readings.push([
					model.values.lane,
					[...host.querySelectorAll('[role="treeitem"]')].map((item) => [
						item.querySelector('input')?.checked,
						item.ariaChecked,
					]),
					checks.count,
				])
			}
			expect(readings).toStrictEqual([
				[
					['1', '2'],
					[
						[true, 'true'],
						[true, 'true'],
						[true, 'true'],
						[false, 'false'],
						[false, 'false'],
					],
					1,
				],
				[
					['1', '2', '4', '5'],
					[
						[true, 'true'],
						[true, 'true'],
						[true, 'true'],
						[false, 'false'],
						// The disabled checkbox and the disabled row keep their state, so their parent reads mixed.
						[false, 'mixed'],
						[true, 'true'],
						[true, 'true'],
						[false, 'false'],
						[false, 'false'],
					],
					2,
				],
				[
					['1', '2'],
					[
						[true, 'true'],
						[true, 'true'],
						[true, 'true'],
						[false, 'false'],
						[false, 'false'],
						[false, 'false'],
						[false, 'false'],
						[false, 'false'],
						[false, 'false'],
					],
					3,
				],
			])
			// The browser tells of the pressed parent, whose value is `on`, and the engine one time of the lanes, which share a name.
			expect(told).toStrictEqual(['on', '2', 'on', '5', 'on', '5'])
		} finally {
			scope.destroy()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('keeps the saved lane of a disabled row as a branch loads under a check, and loads no row where a listener of the paint collapses the branch or destroys the tree', async () => {
		const readings: unknown[] = []
		for (const answer of ['load', 'collapse', 'destroy'] as const) {
			const { root, host } = readTreeFixture(render(CHECK_MARKUP))
			const form = requireValue(host.closest('form'))
			host.insertAdjacentHTML(
				'beforeend',
				'<div role="treeitem" aria-level="1" aria-expanded="false" data-vn-lazy><label><input type="checkbox"> West</label></div>',
			)
			const branch = requireValue(host.querySelector<HTMLElement>('[data-vn-lazy]'))
			const events: string[] = []
			const tree = createVeneerTree(host, {
				on: {
					load: () => events.push('load'),
					error: () => events.push('error'),
					request: ({ detail }) => {
						events.push('request')
						detail.respond(
							['false', 'false', 'true'].map((disabled, index) => {
								const row = document.createElement('div')
								row.setAttribute('role', 'treeitem')
								row.setAttribute('aria-disabled', disabled)
								row.innerHTML = `<label><input type="checkbox" name="lane" value="${index + 5}"> Lane</label>`
								return row
							}),
						)
					},
				},
			})
			const model = createForm(
				{
					fields: [
						{
							name: 'lane',
							control: 'checkbox',
							choices: ['1', '2', '3', '5', '6', '7'].map((value) => ({ value, label: value })),
						},
					],
				},
				{ values: { lane: ['7'] } },
			)
			const adapter = createVeneerForm(form, { document: model, guarded: false })
			try {
				branch.focus()
				await pressKeys(' ')
				form.addEventListener('render.vn.form', () => {
					events.push('render')
					if (answer === 'collapse') tree.collapse(branch)
					if (answer === 'destroy') tree.destroy()
				})
				host.addEventListener('input', () => events.push('input'))
				await pressKeys('{ArrowRight}')
				// The binding repaints after the rows arrive.
				await waitForFrame()
				readings.push([
					model.values.lane,
					new FormData(form).getAll('lane'),
					Array.from(host.querySelectorAll('[role="treeitem"]'), (item) => item.ariaChecked),
					events.filter((name, index) => name !== events[index - 1]),
				])
			} finally {
				adapter.destroy()
				model.destroy()
				tree.destroy()
				root.remove()
			}
		}
		expect(readings).toStrictEqual([
			[
				['5', '6', '7'],
				['5', '6', '7'],
				['false', 'false', 'false', 'false', 'true', 'true', 'true', 'true'],
				['request', 'render', 'input', 'render', 'load'],
			],
			[['7'], [], ['false', 'false', 'false', 'false', 'true'], ['request', 'render']],
			[['7'], [], [null, null, null, null, null], ['request', 'render']],
		])
	})

	it('reads the rows again after a form binding paints the saved lanes, for a form built after its tree and for a branch that loads', async () => {
		const { root, host } = readTreeFixture(render(CHECK_MARKUP))
		host.insertAdjacentHTML(
			'beforeend',
			'<div role="treeitem" aria-level="1" aria-expanded="false" data-vn-lazy><label><input type="checkbox"> West</label></div>',
		)
		const scope = createVeneer(root, {
			plugins: [
				createVeneerTreePlugin({
					on: {
						request: ({ detail }) => {
							detail.respond(
								['4', '5'].map((value) => {
									const row = document.createElement('div')
									row.setAttribute('role', 'treeitem')
									row.innerHTML = `<label><input type="checkbox" name="lane" value="${value}"> Lane</label>`
									return row
								}),
							)
						},
					},
				}),
			],
		})
		const model = createForm(
			{
				fields: [
					{
						name: 'lane',
						control: 'checkbox',
						choices: ['1', '2', '3', '4', '5'].map((value) => ({ value, label: value })),
					},
				],
			},
			{ values: { lane: ['1', '4'] } },
		)
		const form = requireValue(host.closest('form'))
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		const readings: unknown[] = []
		try {
			for (const keys of ['', '{ArrowRight}']) {
				host.querySelector<HTMLElement>('[data-vn-lazy]')?.focus()
				for (const run of keys === '' ? [] : [keys]) await pressKeys(run)
				// The binding paints after the rows arrive.
				await waitForFrame()
				readings.push([
					new FormData(form).getAll('lane'),
					Array.from(host.querySelectorAll('[role="treeitem"]'), (item) => item.ariaChecked),
				])
			}
			expect(readings).toStrictEqual([
				[['1'], ['mixed', 'true', 'false', 'false', 'false']],
				[
					['1', '4'],
					['mixed', 'true', 'false', 'false', 'mixed', 'true', 'false'],
				],
			])
		} finally {
			adapter.destroy()
			model.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('reads the rows again after the browser restores their checkboxes as a person returns to the page', async () => {
		const engine = new URL('../../../src/browser/index.ts', import.meta.url).href
		const [url, next] = [
			`<!doctype html>${CHECK_MARKUP}<script type="module">
				import { createVeneerTree } from '${engine}'
				createVeneerTree(document.querySelector('[role="tree"]'))
				addEventListener('pageshow', () => { document.body.dataset.shown = '' })
			</script>`,
			'<!doctype html><body data-shown="">',
		].map((markup) => URL.createObjectURL(new Blob([markup], { type: 'text/html' })))
		const frame = document.createElement('iframe')
		const readings: unknown[] = []
		try {
			frame.src = requireValue(url)
			document.body.append(frame)
			for (const keys of [' ', '']) {
				await waitForCondition(
					'the page with the tree shows',
					() => frame.contentDocument?.querySelectorAll('[data-shown] form').length === 1,
					{ budget: 30_000 },
				)
				const shown = requireValue(frame.contentDocument)
				const rows = Array.from(shown.querySelectorAll<HTMLElement>('[role="treeitem"]'))
				rows[1]?.focus()
				for (const run of keys === '' ? [] : [keys]) await userEvent.keyboard(run)
				readings.push([
					rows.map((row) => row.ariaChecked),
					shown.querySelector('input')?.indeterminate,
					new FormData(requireValue(shown.querySelector('form'))).getAll('lane'),
				])
				// A script that reloads a page restores nothing, and a return to it does.
				shown.location.href = requireValue(next)
				await waitForCondition(
					'the next page shows',
					() => frame.contentDocument?.querySelectorAll('body[data-shown]:empty').length === 1,
				)
				frame.contentWindow?.history.back()
			}
			const reading = [['mixed', 'true', 'false', 'false'], true, ['1']]
			expect(readings).toStrictEqual([reading, reading])
		} finally {
			frame.remove()
			for (const address of [url, next]) URL.revokeObjectURL(requireValue(address))
		}
	})

	it('takes each checkbox out of the tab order and the accessibility tree while the row speaks its state, and gives both back at teardown', async () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		const boxes = Array.from(host.querySelectorAll('input'))
		host.removeAttribute('data-vn-checkable')
		const before = host.innerHTML
		const [, first] = rows
		requireValue(boxes[1]).checked = true
		const context = new VeneerRegistry(document).context(createVeneerTreePlugin())
		const drags = new VeneerRegistry(document).context(createVeneerDragPlugin())
		const plain = new VeneerTree(host, context, drags)
		const readings: unknown[] = []
		try {
			expect(plain.activate(requireValue(first))).toBe(true)
			await pressKeys(' ')
			readings.push(first?.getAttribute('aria-checked'), boxes[1]?.checked)
		} finally {
			plain.destroy()
		}
		const tree = new VeneerTree(host, context, drags, { checkable: true })
		try {
			readings.push(
				boxes.map((box) => [box.tabIndex, box.ariaHidden]),
				(await readAccessibilityNode(requireValue(rows[0]))).properties.checked,
				boxes[0]?.indeterminate,
			)
			const edges = [document.createElement('button'), document.createElement('button')]
			host.before(requireValue(edges[0]))
			host.after(requireValue(edges[1]))
			edges[0]?.focus()
			const landed: unknown[] = []
			for (const target of [tree.current, edges[1]]) {
				await pressKeys('{Tab}')
				landed.push(document.activeElement === target)
			}
			readings.push(landed)
			tree.destroy()
			readings.push(host.innerHTML === before, boxes[0]?.indeterminate, boxes[1]?.checked)
		} finally {
			tree.destroy()
			root.remove()
		}
		expect(readings).toStrictEqual([
			null,
			true,
			boxes.map(() => [-1, 'true']),
			'mixed',
			true,
			[true, true],
			true,
			true,
			true,
		])
	})

	it.each([
		{ held: 'Shift', init: { shiftKey: true }, claimed: false },
		{ held: 'Control', init: { ctrlKey: true }, claimed: false },
		{ held: 'a composition', init: { isComposing: true }, claimed: false },
		{ held: 'the key itself', init: { repeat: true }, claimed: true },
	])('toggles nothing on Space under $held', ({ init, claimed }) => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		const boxes = Array.from(host.querySelectorAll('input'))
		const registry = new VeneerRegistry(document)
		const tree = new VeneerTree(
			host,
			registry.context(createVeneerTreePlugin()),
			registry.context(createVeneerDragPlugin()),
		)
		try {
			const event = createKeyboardEvent('keydown', { key: ' ', ...init })
			const control = createKeyboardEvent('keydown', { key: ' ' })
			rows[1]?.dispatchEvent(event)
			expect([boxes[1]?.checked, event.defaultPrevented]).toStrictEqual([false, claimed])
			rows[1]?.dispatchEvent(control)
			expect([boxes[1]?.checked, control.defaultPrevented]).toStrictEqual([true, true])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('sets folded and filtered items from a parent, and nothing from a press a listener prevents', () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		const boxes = Array.from(host.querySelectorAll('input'))
		const registry = new VeneerRegistry(document)
		const tree = new VeneerTree(
			host,
			registry.context(createVeneerTreePlugin()),
			registry.context(createVeneerDragPlugin()),
		)
		const veto = new AbortController()
		const readings: unknown[] = []
		try {
			root.addEventListener('click', (event) => event.preventDefault(), { signal: veto.signal })
			boxes[0]?.click()
			readings.push(boxes.map((box) => box.checked))
			veto.abort()
			expect(tree.collapse(requireValue(rows[0]))).toBe(true)
			boxes[0]?.click()
			readings.push(boxes.map((box) => box.checked))
			tree.filter('Boston')
			expect(rows.map((row) => row.hidden)).toStrictEqual([false, false, true, true])
			boxes[0]?.click()
			readings.push(boxes.map((box) => box.checked))
			expect(readings).toStrictEqual([
				[false, false, false, false],
				[true, true, true, false],
				[false, false, false, false],
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('marks each parent above a checked row, and checks each row under a pressed parent, across three levels', () => {
		const { root, host, rows } = readTreeFixture(
			render(
				`<div role="tree" aria-label="Lanes" data-vn-checkable>${[1, 2, 3, 3, 2]
					.map(
						(level) =>
							`<div role="treeitem" aria-level="${level}" aria-expanded="true"><input type="checkbox" aria-label="Lane"></div>`,
					)
					.join('')}</div>`,
			),
		)
		const boxes = Array.from(host.querySelectorAll('input'))
		const tree = createVeneerTree(host)
		const readings: unknown[] = []
		try {
			for (const index of [2, 3, 0, 1]) {
				boxes[index]?.click()
				readings.push(rows.map((row) => row.getAttribute('aria-checked')))
			}
			expect(readings).toStrictEqual([
				['mixed', 'mixed', 'true', 'false', 'false'],
				['mixed', 'true', 'true', 'true', 'false'],
				['true', 'true', 'true', 'true', 'true'],
				['mixed', 'false', 'false', 'false', 'true'],
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('takes its loaded rows, its output, and its attributes back at teardown, and leaves the moved order, the moved levels, and the checks', async () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		host.setAttribute('data-vn-reorder', '')
		const [parent, first, second, last] = rows
		const archive = document.createElement('div')
		archive.setAttribute('role', 'treeitem')
		archive.setAttribute('aria-level', '1')
		archive.setAttribute('data-vn-lazy', '')
		host.append(archive)
		const october = document.createElement('div')
		october.setAttribute('role', 'treeitem')
		const authored = [...rows, archive].map((row) => row.outerHTML)
		const tree = createVeneerTree(host, {
			on: { request: (event) => event.detail.respond([october]) },
		})
		try {
			expect(tree.expand(archive)).toBe(true)
			await waitForCondition('the lazy row loads', () => october.parentElement === host)
			host.querySelector<HTMLInputElement>('[value="2"]')?.click()
			expect(tree.move(requireValue(last), { before: parent })).toBe(true)
			expect(tree.move(requireValue(first), {})).toBe(true)
			expect(root.querySelector('output')).not.toBeNull()
			expect([...rows, archive].map((row) => row.outerHTML)).not.toStrictEqual(authored)
			tree.destroy()
			expect([october.isConnected, root.querySelector('output')]).toStrictEqual([false, null])
			expect(first?.getAttribute('aria-level')).toBe('1')
			first?.setAttribute('aria-level', '2')
			expect([...rows, archive].map((row) => row.outerHTML)).toStrictEqual(authored)
			expect([...host.children]).toStrictEqual([last, parent, second, archive, first])
			expect(
				Array.from(host.querySelectorAll('input'), (box) => [box.value, box.checked]),
			).toStrictEqual([
				['3', false],
				['on', true],
				['2', true],
				['1', false],
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})

	it('reads the parents again after a move carries a checked row to another branch', () => {
		const { root, host, rows } = readTreeFixture(render(CHECK_MARKUP))
		host.setAttribute('data-vn-reorder', '')
		requireValue(host.querySelectorAll('input')[1]).checked = true
		const registry = new VeneerRegistry(document)
		const tree = new VeneerTree(
			host,
			registry.context(createVeneerTreePlugin()),
			registry.context(createVeneerDragPlugin()),
		)
		try {
			const [parent, first, , last] = rows
			expect(parent?.getAttribute('aria-checked')).toBe('mixed')
			requireValue(last).setAttribute('data-vn-container', '')
			expect(tree.move(requireValue(first), { parent: last })).toBe(true)
			expect([parent, last].map((row) => row?.getAttribute('aria-checked'))).toStrictEqual([
				'false',
				'true',
			])
		} finally {
			tree.destroy()
			root.remove()
		}
	})
})

describe('Tree pointer reorder', () => {
	it.each(TREE_POINTER_ORDERS)(
		'moves a branch by a real pointer drop with each Drag and Tree notification once, in order: $name',
		async ({ order }) => {
			const { root, host, rows } = renderTreeGrips()
			const [guides, , , reference] = rows
			const recording = new AbortController()
			const events = recordTreePointer(host, recording.signal)
			const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
			const scope = createVeneer(root, {
				plugins: order.map((engine) =>
					engine === 'drag'
						? createVeneerDragPlugin({ on: { end: ends.handler } })
						: createVeneerTreePlugin(),
				),
			})
			try {
				const tree = requireValue(
					new VeneerRegistry(document).component(createVeneerTreePlugin(), host),
				)
				const target = requireValue(reference)
				await dropTreeGrip(
					requireValue(requireValue(guides).querySelector('[draggable]')),
					target,
					target.getBoundingClientRect().height - 3,
				)
				await waitForCondition('the drag ends', () =>
					events.calls.some(([type]) => type === 'end.vn.drag'),
				)
				expect(events.calls.map(([type]) => type)).toStrictEqual(TREE_POINTER_EVENTS)
				expect(readTreeOrder(host)).toBe(
					'Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)',
				)
				// Drag reports the branch it grabbed as moved, which a grab of the one row does not reach.
				expect(ends.calls.map(([event]) => event.detail.outcome)).toStrictEqual(['moved'])
				expect(tree.current).toBe(guides)
				const output = requireValue(root.querySelector('output[aria-label="Move status"]'))
				await waitForCondition(
					'Tree announces the move',
					() =>
						output.textContent ===
						'Moved Guides to the top level, position 2 of 3, with 2 nested items',
				)
				// Drag's flat sentence is not made: its output stays empty after Tree's sentence lands.
				expect(root.querySelector('output[aria-label="Sort status"]')?.textContent).toBe('')
				expect(host.querySelector('[data-vn-grabbed], [data-vn-insert]')).toBeNull()
			} finally {
				await releaseNativeDrag()
				recording.abort()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('changes the level alone on a pointer drop inside a branch, keeping the order', async () => {
		const { root, host, rows } = renderTreeGrips()
		const [, , , reference, , archive] = rows
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ on: { end: ends.handler } }), createVeneerTreePlugin()],
		})
		try {
			const target = requireValue(reference)
			await dropTreeGrip(
				requireValue(requireValue(archive).querySelector('[draggable]')),
				target,
				target.getBoundingClientRect().height / 2,
			)
			await waitForCondition('the drag ends', () => ends.count === 1)
			expect(readTreeOrder(host)).toBe(
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)',
			)
			expect(ends.calls[0]?.[0].detail.outcome).toBe('moved')
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a pointer drop on the branch own descendant and past the depth cap', async () => {
		const readings: string[] = []
		for (const depth of [undefined, 2]) {
			const { root, host, rows } = renderTreeGrips()
			const [guides, setup, , reference, , archive] = rows
			const recording = new AbortController()
			const events = recordTreePointer(host, recording.signal)
			const scope = createVeneer(root, {
				plugins: [
					createVeneerDragPlugin(),
					createVeneerTreePlugin(depth === undefined ? {} : { reorder: { depth } }),
				],
			})
			try {
				// Without a cap Guides lands on Setup, its own row; under a cap of 2 it lands inside Reference.
				const target = requireValue(depth === undefined ? setup : reference)
				await dropTreeGrip(
					requireValue(requireValue(guides).querySelector('[draggable]')),
					target,
					target.getBoundingClientRect().height / 2,
				)
				await waitForCondition('the refused drag ends', () =>
					events.calls.some(([type]) => type === 'end.vn.drag'),
				)
				await releaseNativeDrag()
				readings.push(`${events.calls.map(([type]) => type).join(' ')} | ${readTreeOrder(host)}`)
				for (const _ of depth === undefined ? [] : [depth]) {
					// A leaf still fits inside Reference under the cap.
					await dropTreeGrip(
						requireValue(requireValue(archive).querySelector('[draggable]')),
						target,
						target.getBoundingClientRect().height / 2,
					)
					await waitForCondition('the leaf move ends', () =>
						events.calls.some(([type]) => type === 'change.vn.tree'),
					)
					readings.push(readTreeOrder(host))
				}
			} finally {
				await releaseNativeDrag()
				recording.abort()
				scope.destroy()
				root.remove()
			}
		}
		expect(readings).toStrictEqual([
			'start.vn.drag end.vn.drag | Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			'start.vn.drag end.vn.drag | Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)',
		])
	})

	it('leaves no drag paint when the refuse handler ends the drag while its slot is read', () => {
		const { root, host, rows } = renderTreeGrips()
		const refusals = createRecorder<readonly [boolean]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerTreePlugin({
					reorder: {
						refuse: () => {
							refusals.handler(root.querySelector('[data-vn-grabbed]') !== null)
							createVeneerDrag(host).abort()
							return false
						},
					},
				}),
				createVeneerDragPlugin(),
			],
		})
		const first = requireValue(rows[0])
		const box = first.getBoundingClientRect()
		try {
			rows[5]?.querySelector('[draggable]')?.dispatchEvent(createDragEvent('dragstart'))
			first.dispatchEvent(
				createDragEvent('dragover', { clientX: box.left + 4, clientY: box.top + 2 }),
			)
			expect(refusals.calls).toEqual([[true]])
			expect(root.querySelector('[data-vn-grabbed], [data-vn-insert], [data-vn-over]')).toBeNull()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('leaves the structure unchanged when Escape ends a pointer preview', async () => {
		const { root, host, rows } = renderTreeGrips()
		const [guides, , , , , archive] = rows
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ on: { end: ends.handler } }), createVeneerTreePlugin()],
		})
		const target = requireValue(archive)
		try {
			const grip = requireValue(requireValue(guides).querySelector('[draggable]'))
			await sendPen('mousePressed', grip, { x: 8, y: 10 })
			await sendPen('mouseMoved', grip, { x: 8, y: 40 })
			await sendPen('mouseMoved', target, { x: 60, y: target.getBoundingClientRect().height - 3 })
			await waitForCondition(
				'the preview marks the drop',
				() => target.getAttribute('data-vn-insert') === 'bottom',
			)
			await pressKeys('{Escape}')
			await waitForCondition('the preview ends', () => ends.count === 1)
			await sendPen('mouseReleased', target, {
				x: 60,
				y: target.getBoundingClientRect().height - 3,
			})
			await waitForDelay(20)
			expect([
				events.calls.map(([type]) => type),
				ends.calls[0]?.[0].detail.outcome,
				readTreeOrder(host),
				host.querySelector('[data-vn-grabbed], [data-vn-insert]'),
			]).toStrictEqual([
				['start.vn.drag', 'end.vn.drag'],
				'unchanged',
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
				null,
			])
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('stops the move at a veto of Drag move and at a veto of Tree move, each notification firing once', async () => {
		const { root, host, rows } = renderTreeGrips()
		const [, , , reference, , archive] = rows
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		const readings: string[] = []
		try {
			const target = requireValue(reference)
			const grip = requireValue(requireValue(archive).querySelector('[draggable]'))
			for (const gate of ['move.vn.drag', 'move.vn.tree', 'none']) {
				const start = events.count
				host.addEventListener(gate, (event) => event.preventDefault(), {
					once: true,
					signal: recording.signal,
				})
				await dropTreeGrip(grip, target, target.getBoundingClientRect().height / 2)
				await waitForCondition('the gesture ends', () =>
					events.calls.slice(start).some(([type]) => type === 'end.vn.drag'),
				)
				await releaseNativeDrag()
				readings.push(
					`${events.calls
						.slice(start)
						.map(([type]) => type)
						.join(' ')} | ${readTreeOrder(host)}`,
				)
			}
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
		expect(readings).toStrictEqual([
			'start.vn.drag move.vn.drag end.vn.drag | Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			'start.vn.drag move.vn.drag move.vn.tree end.vn.drag | Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			`${TREE_POINTER_EVENTS.join(' ')} | Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)`,
		])
	})

	it('moves a branch by one Alt+ArrowDown and one row command with zero Drag notifications on a host that also carries Drag', async () => {
		const { root, host, rows } = renderTreeGrips()
		const [guides, , , reference, , archive] = rows
		const down = createCommandButton(requireValue(guides), host, 'Move Guides down', '--next')
		const last = createCommandButton(requireValue(archive), host, 'Move Archive down', '--next')
		const top = createCommandButton(
			requireValue(reference),
			host,
			'Move Reference up',
			'--previous',
		)
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin({ limited: true }), createVeneerTreePlugin()],
		})
		try {
			const tree = requireValue(
				new VeneerRegistry(document).component(createVeneerTreePlugin(), host),
			)
			// Drag writes no availability on a structural host: Archive's last-row command stays authored.
			expect(last.disabled).toBe(false)
			expect(tree.activate(requireValue(guides))).toBe(true)
			await pressKeys('{Alt>}{ArrowDown}{/Alt}')
			expect(events.calls.map(([type]) => type)).toStrictEqual(['move.vn.tree', 'change.vn.tree'])
			expect(readTreeOrder(host)).toBe(
				'Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)',
			)
			await userEvent.click(down)
			expect(events.calls.map(([type]) => type)).toStrictEqual([
				'move.vn.tree',
				'change.vn.tree',
				'move.vn.tree',
				'change.vn.tree',
			])
			expect(readTreeOrder(host)).toBe(
				'Reference(1), Events(2), Archive(1), Guides(1), Setup(2), Install(2)',
			)
			expect(top.disabled).toBe(false)
			// Once the Tree is gone, Drag computes availability again: Reference now leads the host.
			tree.destroy()
			expect(top.disabled).toBe(true)
		} finally {
			recording.abort()
			scope.destroy()
			root.remove()
		}
	})

	it.each(TREE_LAYOUT_CASES)(
		'leaves no host with a structural tree and a grid layout: $name',
		({ source, order, reorder, outcomes }) => {
			const { root, host } = renderTreeGrips(source === 'markup' ? 'data-vn-layout="grid"' : '')
			for (const name of reorder === 'option' ? ['data-vn-reorder'] : []) host.removeAttribute(name)
			const registry = new VeneerRegistry(document)
			const results = order.map((engine) =>
				attempt(() =>
					engine === 'tree'
						? new VeneerTree(
								host,
								registry.context(createVeneerTreePlugin()),
								registry.context(createVeneerDragPlugin()),
								reorder === 'option' ? { reorder: {} } : {},
							)
						: source === 'plugin'
							? createVeneerDragPlugin({ layout: 'grid' }).create(host, registry)
							: createVeneerDrag(host, source === 'factory' ? { layout: 'grid' } : {}),
				),
			)
			try {
				const codes = results.map((result) =>
					result.success ? 'built' : isVeneerError(result.error) ? result.error.code : 'thrown',
				)
				expect(codes).toStrictEqual(outcomes)
				expect(codes.filter((code) => code === 'TREE_LAYOUT')).toHaveLength(1)
				const tree = registry.component(createVeneerTreePlugin(), host)
				const drag = registry.component(createVeneerDragPlugin(), host)
				expect([tree !== undefined, drag?.layout]).not.toStrictEqual([true, 'grid'])
			} finally {
				for (const built of results.flatMap((result) => (result.success ? [result.value] : [])))
					built.destroy()
				// The marker a reorder option projected leaves with its Tree.
				expect(host.hasAttribute('data-vn-reorder')).toBe(reorder === 'markup')
				root.remove()
			}
		},
	)

	it('keeps a pointer drop committed order and levels through teardown, and a reboot reads them', async () => {
		const { root, host, rows } = renderTreeGrips()
		const [, , , reference, , archive] = rows
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		try {
			const target = requireValue(reference)
			await dropTreeGrip(
				requireValue(requireValue(archive).querySelector('[draggable]')),
				target,
				target.getBoundingClientRect().height / 2,
			)
			await waitForCondition('the drop commits', () =>
				events.calls.some(([type]) => type === 'change.vn.tree'),
			)
			scope.destroy()
			expect(readTreeOrder(host)).toBe(
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(2)',
			)
			expect(readTreeEntries(host).map(({ node, parent }) => [node, parent])).toStrictEqual([
				[rows[0], undefined],
				[rows[1], rows[0]],
				[rows[2], rows[0]],
				[reference, undefined],
				[rows[4], reference],
				[archive, reference],
			])
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('leaves a branch untoggled and a link inactive on a click on its drag grip', async () => {
		const { root, rows } = renderTreeGrips()
		const [guides, setup] = rows
		const link = document.createElement('a')
		link.href = '#tree-grip-gate'
		const row = requireValue(guides)
		const grip = requireValue(row.querySelector('[draggable]'))
		link.append(...row.childNodes)
		row.append(link)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		const hash = location.hash
		try {
			await userEvent.click(grip)
			expect([
				row.getAttribute('aria-expanded'),
				requireValue(setup).hidden,
				location.hash,
			]).toStrictEqual(['true', false, hash])
			// The row's own text still toggles it.
			await userEvent.click(row, { position: { x: row.getBoundingClientRect().width - 10, y: 10 } })
			expect(row.getAttribute('aria-expanded')).toBe('false')
		} finally {
			history.replaceState(null, '', `${location.pathname}${location.search}${hash}`)
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a pointer drop into a pending branch and out of a Tree-created parent', async () => {
		const { root, host, rows } = renderTreeGrips('', 'aria-expanded="false" data-vn-lazy')
		const [guides, , , , events, archive] = rows
		const created = document.createElement('div')
		created.className = 'list-group-item'
		created.setAttribute('role', 'treeitem')
		created.setAttribute('aria-label', 'Old logs')
		created.innerHTML =
			'<span style="display:inline-block;width:24px;height:24px" draggable="true" aria-hidden="true">||</span>Old logs'
		const respond = new AbortController()
		const recording = new AbortController()
		const notes = recordTreePointer(host, recording.signal)
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin(),
				createVeneerTreePlugin({
					on: {
						request: (event) => {
							if (respond.signal.aborted) event.detail.respond([created])
						},
					},
				}),
			],
		})
		const readings: string[] = []
		try {
			const tree = requireValue(
				new VeneerRegistry(document).component(createVeneerTreePlugin(), host),
			)
			const lazy = requireValue(archive)
			await dropTreeGrip(
				requireValue(requireValue(events).querySelector('[draggable]')),
				lazy,
				lazy.getBoundingClientRect().height / 2,
			)
			await waitForCondition('the pending drop ends', () => notes.count === 2)
			await releaseNativeDrag()
			readings.push(readTreeOrder(host))
			respond.abort()
			expect(tree.expand(lazy)).toBe(true)
			await waitForCondition('the created row loads', () => created.parentElement === host)
			const top = requireValue(guides)
			await dropTreeGrip(requireValue(created.querySelector('[draggable]')), top, 3)
			await waitForCondition('the extraction ends', () => notes.count === 4)
			readings.push(readTreeOrder(host))
			expect(notes.calls.map(([type]) => type)).toStrictEqual([
				'start.vn.drag',
				'end.vn.drag',
				'start.vn.drag',
				'end.vn.drag',
			])
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
		expect(readings).toStrictEqual([
			'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1), Old logs(2)',
		])
	})

	it('keeps a branch out of another host of its Drag group under a real pointer drop', async () => {
		const { root, host, rows } = renderTreeGrips('', '', 'outline')
		const [guides] = rows
		const list = renderTreeShelf(root, 'outline')
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		try {
			const target = requireValue(list.lastElementChild)
			await dropTreeGrip(
				requireValue(requireValue(guides).querySelector('[draggable]')),
				target,
				target.getBoundingClientRect().height - 2,
			)
			await waitForCondition('the drag ends', () =>
				events.calls.some(([type]) => type === 'end.vn.drag'),
			)
			expect([
				events.calls.map(([type]) => type),
				readTreeOrder(host),
				Array.from(list.children, (item) => item.getAttribute('aria-label')),
			]).toStrictEqual([
				['start.vn.drag', 'end.vn.drag'],
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
				['Notes', 'Drafts'],
			])
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('keeps a flat item out of a structural host for its forward command and its Alt+ArrowRight', async () => {
		const { root, host } = renderTreeGrips('', '', 'outline')
		// The shelf comes first in document order, so the structural host is its forward neighbor.
		const shelf = renderTreeShelf(root, 'outline')
		root.prepend(shelf)
		const moves = createRecorder<readonly [Event]>()
		root.addEventListener('move.vn.drag', moves.handler)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		try {
			const [notes, drafts] = Array.from(shelf.querySelectorAll('li'))
			await userEvent.click(requireValue(requireValue(notes).querySelector('button')))
			requireValue(drafts).focus()
			await pressKeys('{Alt>}{ArrowRight}{/Alt}')
			expect([
				moves.count,
				Array.from(shelf.children, (item) => item.getAttribute('aria-label')),
				readTreeOrder(host),
			]).toStrictEqual([
				0,
				['Notes', 'Drafts'],
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			])
		} finally {
			root.removeEventListener('move.vn.drag', moves.handler)
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a branch drop whose host stops reordering while the drop settles its slot, before any Drag move', async () => {
		const { root, host } = renderTreeGrips()
		const [guides, , , reference] = Array.from(host.children)
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		// The window's capture phase sees the drop before Drag does, so the accept predicate below knows
		// the drop is landing; the recording's abort removes the listener.
		const dropping = new AbortController()
		window.addEventListener('drop', () => dropping.abort(), {
			capture: true,
			signal: recording.signal,
		})
		const registry = new VeneerRegistry(document)
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({ on: { end: ends.handler } }),
				// The application ends reordering as the landing slot is settled, so the branch, grabbed
				// and placed as a structural move, arrives at a flat host.
				createVeneerTreePlugin({
					reorder: {
						refuse: () => {
							if (dropping.signal.aborted)
								registry.component(createVeneerTreePlugin(), host)?.destroy()
							return false
						},
					},
				}),
			],
		})
		try {
			const target = requireValue(reference)
			await dropTreeGrip(
				requireValue(requireValue(guides).querySelector('[draggable]')),
				target,
				target.getBoundingClientRect().height - 3,
			)
			await waitForCondition('the drag ends', () => ends.count === 1)
			expect([
				dropping.signal.aborted,
				registry.component(createVeneerTreePlugin(), host),
				events.calls.map(([type]) => type),
				ends.calls[0]?.[0].detail.outcome,
				readTreeOrder(host),
			]).toStrictEqual([
				true,
				undefined,
				['start.vn.drag', 'end.vn.drag'],
				'unchanged',
				'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			])
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('leaves focus on an outside field a Tree change listener focused during a pointer drop', async () => {
		const { root, host, rows } = renderTreeGrips()
		const [guides, , , reference] = rows
		const input = document.createElement('input')
		input.setAttribute('aria-label', 'Remarks')
		root.append(input)
		const ends = createRecorder<readonly [VeneerDragEventMap['end']]>()
		const scope = createVeneer(root, {
			plugins: [
				createVeneerDragPlugin({ on: { end: ends.handler } }),
				createVeneerTreePlugin({ on: { change: () => input.focus() } }),
			],
		})
		try {
			const target = requireValue(reference)
			await dropTreeGrip(
				requireValue(requireValue(guides).querySelector('[draggable]')),
				target,
				target.getBoundingClientRect().height - 3,
			)
			await waitForCondition('the drag ends', () => ends.count === 1)
			expect([
				ends.calls[0]?.[0].detail.outcome,
				readTreeOrder(host),
				document.activeElement,
			]).toStrictEqual([
				'moved',
				'Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)',
				input,
			])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('keeps a pen drop from crossing between a structural host and a peer of its Drag group, either way', async () => {
		const { root, host, rows } = renderTreeGrips('', '', 'outline')
		const [guides, , , reference] = rows
		const shelf = renderTreeShelf(root, 'outline')
		const ends = createRecorder<readonly [Event]>()
		root.addEventListener('end.vn.drag', ends.handler)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		const readings: unknown[] = []
		try {
			const [notes, drafts] = Array.from(shelf.children)
			const crossings: ReadonlyArray<readonly [Element, Element, Element]> = [
				[
					requireValue(requireValue(guides).querySelector('[draggable]')),
					requireValue(drafts),
					shelf,
				],
				[
					requireValue(requireValue(notes).querySelector('[draggable]')),
					requireValue(reference),
					host,
				],
			]
			for (const [grip, target, peer] of crossings) {
				const start = ends.count
				const point = { x: 60, y: target.getBoundingClientRect().height - 3 }
				await sendPen('mousePressed', grip, { x: 8, y: 10 })
				await sendPen('mouseMoved', grip, { x: 8, y: 40 })
				await sendPen('mouseMoved', target, point)
				await waitForDelay(50)
				// The other host never takes the hover state while the pen is over it.
				readings.push(peer.hasAttribute('data-vn-over'))
				await sendPen('mouseReleased', target, point)
				await waitForCondition('the pen gesture ends', () => ends.count === start + 1)
			}
			readings.push(
				readTreeOrder(host),
				Array.from(shelf.children, (item) => item.getAttribute('aria-label')),
			)
		} finally {
			await releaseNativeDrag()
			root.removeEventListener('end.vn.drag', ends.handler)
			scope.destroy()
			root.remove()
		}
		expect(readings).toStrictEqual([
			false,
			false,
			'Guides(1), Setup(2), Install(2), Reference(1), Events(2), Archive(1)',
			['Notes', 'Drafts'],
		])
	})

	it('moves a branch by a pointer drop under a right-to-left direction as under left-to-right', async () => {
		const { root, host, rows } = renderTreeGrips('dir="rtl"')
		const [guides, , , reference] = rows
		const recording = new AbortController()
		const events = recordTreePointer(host, recording.signal)
		const scope = createVeneer(root, {
			plugins: [createVeneerDragPlugin(), createVeneerTreePlugin()],
		})
		try {
			const target = requireValue(reference)
			await dropTreeGrip(
				requireValue(requireValue(guides).querySelector('[draggable]')),
				target,
				target.getBoundingClientRect().height - 3,
			)
			await waitForCondition('the drag ends', () =>
				events.calls.some(([type]) => type === 'end.vn.drag'),
			)
			expect(events.calls.map(([type]) => type)).toStrictEqual(TREE_POINTER_EVENTS)
			expect(readTreeOrder(host)).toBe(
				'Reference(1), Events(2), Guides(1), Setup(2), Install(2), Archive(1)',
			)
		} finally {
			await releaseNativeDrag()
			recording.abort()
			scope.destroy()
			root.remove()
		}
	})
})
