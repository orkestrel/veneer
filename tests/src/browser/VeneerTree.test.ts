import type { VeneerTreeEventMap, VeneerTreeInterface, VeneerTreeRequest } from '@src/browser'
import * as engines from '@src/browser'
import * as lifecycle from '../../setupBrowser.js'
import { createRecorder, requireValue, waitForCondition } from '@orkestrel/test'
import {
	createVeneerTreePlugin,
	createVeneer,
	readTreeEntries,
	VeneerRegistry,
	VeneerTree,
} from '@src/browser'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { DragReaction, renderTreeFixture } from '../../setupBrowser.js'
import { pressKeys, readAccessibilityNode, typeAccessible } from '@orkestrel/test/browser'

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

	it('accepts only the first response during dispatch and ignores later responses', async () => {
		const { host, nodes } = renderTreeFixture()
		const archive = requireValue(nodes[6])
		const requests = createRecorder<readonly [VeneerTreeRequest]>()
		const loads = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [Event]>()
		const child = document.createElement('div')
		child.setAttribute('role', 'treeitem')
		child.textContent = 'October'
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
			{
				on: {
					request: (event) => {
						requests.handler(event.detail)
						event.detail.respond([child])
						event.detail.respond([archive])
					},
					load: loads.handler,
					error: errors.handler,
				},
			},
		)
		try {
			expect(tree.expand(archive)).toBe(true)
			requireValue(requests.calls[0]?.[0]).respond([archive])
			await waitForCondition('first lazy response loads', () => loads.count === 1)
			expect(child.parentElement).toBe(host)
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
		)
		try {
			expect(tree.active).toBe(ports)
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
			)
			try {
				expect(hidden.active).toBe(projects)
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
			if (!customElements.get('vn-drag-reaction'))
				customElements.define('vn-drag-reaction', DragReaction)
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
		const plugin = createVeneerTreePlugin()
		const tree = new VeneerTree(host, new VeneerRegistry(document).context(plugin))
		try {
			const projects = requireValue(nodes[0])
			const baltic = requireValue(nodes[1])
			projects.setAttribute('aria-current', 'page')
			baltic.setAttribute('aria-selected', 'true')
			expect(tree.active).toBe(projects)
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
			projects.focus()
			expect(await readAccessibilityNode(projects)).toMatchObject({
				role: 'treeitem',
				name: 'Projects',
				properties: { level: 1, expanded: false, focused: true },
			})
			await userEvent.keyboard('{ArrowRight}{ArrowRight}')
			expect(tree.active).toBe(baltic)
			expect(await readAccessibilityNode(baltic)).toMatchObject({
				role: 'treeitem',
				properties: { level: 2, expanded: false, focused: true, selected: true },
			})
			expect(projects.getAttribute('aria-current')).toBe('page')
			expect(nodes.filter((node) => node.hasAttribute('aria-selected'))).toEqual([baltic])
		} finally {
			tree.destroy()
			host.remove()
		}
	})

	it('drives every APG navigation key without wrapping or selecting', async () => {
		const { host, nodes } = renderTreeFixture()
		requireValue(nodes[3]).textContent = '\n\tReports \n'
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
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
		const tree = new VeneerTree(host, new VeneerRegistry(document).context(plugin), {
			on: {
				request: (event) => {
					requests.handler(event.detail)
					event.detail.respond(pending.promise)
				},
			},
		})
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
		const responses = [failed.promise, [requireValue(nodes[0])], []].values()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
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
			tree.expand(archive)
			await waitForCondition('attached children refused', () => errors.count === 2)
			expect(nodes[0]?.parentElement).toBe(host)
			tree.expand(archive)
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
			expect(nodes.some((node) => node.hasAttribute('data-vn-active'))).toBe(false)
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
		requireValue(nodes[1]).setAttribute('aria-level', '4')
		expect(() => readTreeEntries(host)).toThrow(expect.objectContaining({ code: 'TREE_LEVEL' }))
		host.innerHTML = original
		const first = requireValue(host.firstElementChild)
		first.append(requireValue(first.nextElementSibling))
		expect(() => readTreeEntries(host)).toThrow(expect.objectContaining({ code: 'TREE_ANATOMY' }))
		host.replaceChildren()
		const tree = new VeneerTree(
			host,
			new VeneerRegistry(document).context(createVeneerTreePlugin()),
		)
		try {
			expect(host.tabIndex).toBe(0)
			expect(tree.active).toBeUndefined()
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
		)
		field.addEventListener('input', () => tree.filter(field.value))
		try {
			await typeAccessible('Filter folders', 'gda')
			expect(tree.active).toBe(ports)
			expect(tree.reveal(brief)).toBe(false)
			expect(brief.hidden).toBe(true)
			expect(tree.reveal(gdansk)).toBe(true)
			expect(tree.active).toBe(ports)
			expect(document.activeElement).toBe(field)
			await typeAccessible('Filter folders', '')
			expect([brief.hidden, gdansk.hidden]).toEqual([false, false])
			expect(tree.active).toBe(projects)
			// Without a filter, a reveal opens the ancestors at once.
			tree.collapse(projects)
			expect(brief.hidden).toBe(true)
			expect(tree.reveal(brief)).toBe(true)
			expect(projects.getAttribute('aria-expanded')).toBe('true')
			expect(tree.active).toBe(projects)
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
		)
		try {
			tree.filter('gda')
			expect(tree.activate(ports)).toBe(true)
			// The clear returns the stop to Projects, which held it before the filter, and leaves focus
			// on Ports.
			tree.filter('')
			expect(tree.active).toBe(projects)
			expect(document.activeElement).toBe(ports)
			expect(tree.reveal(brief)).toBe(true)
			expect(document.activeElement).toBe(ports)
			expect(tree.active).toBe(projects)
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
			tree.filter('')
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
			{ on: { filter: (event) => filters.handler(event.detail) } },
		)
		field.addEventListener('input', () => tree.filter(field.value))
		try {
			expect(tree.active).toBe(projects)
			await typeAccessible('Filter folders', 'zzz')
			expect(nodes.every((node) => node.hidden)).toBe(true)
			expect(tree.active).toBeUndefined()
			expect(host.hasAttribute('tabindex')).toBe(false)
			expect(host.querySelectorAll('[tabindex="0"]')).toHaveLength(0)
			expect(document.activeElement).toBe(field)
			expect(filters.calls.at(-1)).toEqual([{ query: 'zzz', count: 0, partial: true }])
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(after)
			// Control: the clear gives the stop back to Projects, which held it before the filter.
			await typeAccessible('Filter folders', '')
			expect(tree.active).toBe(projects)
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
			expect(tree.active).toBe(projects)
			expect([...host.querySelectorAll('[tabindex="0"]')]).toEqual([projects])
			expect(document.activeElement).not.toBe(projects)
			tree.filter('')
			expect(tree.active).toBe(brief)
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
					new engines.VeneerTree(host, context, {
						on: {
							get request() {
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
			fixture.host.remove()
		}
	},
)
