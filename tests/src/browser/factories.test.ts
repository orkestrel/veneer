import { COLUMN_LIMIT, STRING_LIMIT, TableError } from '@orkestrel/table'
import { createRecorder, waitForCondition, requireValue } from '@orkestrel/test'
import { build, render } from '@orkestrel/test/browser'
import {
	createButtonPlugin,
	createPopoverPlugin,
	createTooltipPlugin,
	createVeneer,
	createModal,
	createOffcanvas,
	Button,
	Veneer,
	Registry,
	buildPlugin,
	createBootstrapPlugins,
	createModalPlugin,
	COPIER_EVENTS,
	Copier,
	createCopier,
	createCopierPlugin,
	DRAG_EVENTS,
	Drag,
	createDrag,
	createDragPlugin,
	FULLSCREEN_EVENTS,
	Fullscreen,
	createFullscreen,
	createFullscreenPlugin,
	Sentinel,
	SENTINEL_EVENTS,
	createSentinel,
	createSentinelPlugin,
	createSorter,
	createSorterPlugin,
	Sorter,
	SORTER_EVENTS,
	Time,
	createTime,
	createTimePlugin,
	WAKE_EVENTS,
	Wake,
	createWake,
	createWakePlugin,
} from '@src/browser'
import { VeneerError } from '@src/core'
import { describe, expect, it } from 'vitest'

describe('engine boot factory', () => {
	it('executes the Bootstrap boot guide fence', () => {
		const veneer = createVeneer(document, { plugins: createBootstrapPlugins() })
		veneer.destroy()
		expect(veneer.root).toBe(document)
		expect(veneer.destroyed).toBe(true)
	})
	it('keeps a bare scope inert for every family and reserves its root', () => {
		const root = build('section')
		root.innerHTML =
			'<div class="alert show"><button data-bs-dismiss="alert">Close</button></div><button data-bs-toggle="button">Toggle</button><div id="bare-carousel" class="carousel" data-bs-ride="carousel"><div class="carousel-inner"><div class="carousel-item active">First</div><div class="carousel-item">Next</div></div><button data-bs-target="#bare-carousel" data-bs-slide="next">Next</button></div><button data-bs-toggle="collapse" data-bs-target="#bare-collapse">Collapse</button><div id="bare-collapse" class="collapse"></div><div class="dropdown"><button data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"></div></div><button data-bs-toggle="modal" data-bs-target="#bare-modal">Modal</button><div id="bare-modal" class="modal"><div class="modal-dialog"></div></div><button data-bs-toggle="offcanvas" data-bs-target="#bare-offcanvas">Panel</button><div id="bare-offcanvas" class="offcanvas"></div><button data-bs-toggle="popover" title="Help">Help</button><div data-bs-spy="scroll"></div><div class="nav"><button class="active" data-bs-toggle="tab">First</button><button data-bs-toggle="tab">Next</button></div><div class="toast show"><button data-bs-dismiss="toast">Close</button></div><button data-bs-toggle="tooltip" title="Hint">Hint</button>'
		document.body.append(root)
		const before = root.innerHTML
		const scope = createVeneer(root)
		try {
			for (const button of root.querySelectorAll('button')) button.click()
			window.dispatchEvent(new Event('load'))
			expect(root.innerHTML).toBe(before)
			const registry = new Registry(document)
			for (const plugin of createBootstrapPlugins())
				for (const host of root.querySelectorAll<HTMLElement>('*'))
					expect(registry.component(plugin, host)).toBeUndefined()
			expect(createVeneer(root, { plugins: createBootstrapPlugins() })).toBe(scope)
			expect(() => new Veneer(root)).toThrow('The root has a live scope')
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it('executes the guide composition with individual plugins and a default-list replacement', () => {
		const root = document.createElement('section')
		const selected = createVeneer(root, { plugins: [createButtonPlugin(), createModalPlugin()] })
		selected.destroy()
		const replacement = buildPlugin({
			name: 'button',
			is: createButtonPlugin().is,
			create: (element, context) => new Button(element, context),
			routes: [
				{
					event: 'click',
					selector: '[data-bs-toggle="button"]',
					prevent: () => true,
					execute: (component) => {
						component.toggle()
						component.element.dispatchEvent(new Event('selection-change'))
					},
				},
			],
		})
		const engine = createVeneer(root, { plugins: [...createBootstrapPlugins(), replacement] })
		const button = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		const events = createRecorder<readonly [Event]>()
		button.addEventListener('selection-change', events.handler)
		root.append(button)
		document.body.append(root)
		try {
			button.click()
			expect(events.count).toBe(1)
			expect(button.classList.contains('active')).toBe(true)
		} finally {
			engine.destroy()
			root.remove()
		}
	})
	it('creates a modal without booting markup or attaching document data API listeners', () => {
		const root = document.createElement('section')
		root.innerHTML =
			'<div class="modal"><div class="modal-dialog"></div></div><button data-bs-toggle="button">Toggle</button><button data-bs-toggle="tooltip" title="Hint">Hint</button>'
		document.body.append(root)
		const host = root.querySelector<HTMLElement>('.modal')
		const toggle = root.querySelector<HTMLElement>('[data-bs-toggle="button"]')
		const tip = root.querySelector<HTMLElement>('[data-bs-toggle="tooltip"]')
		if (!host || !toggle || !tip) throw new Error('Missing factory fixture')
		const modal = createModal(host)
		try {
			toggle.click()
			expect(toggle.classList.contains('active')).toBe(false)
			expect(tip.getAttribute('title')).toBe('Hint')
			expect(new Registry(document).component(createTooltipPlugin(), tip)).toBeUndefined()
		} finally {
			modal.destroy()
			root.remove()
		}
	})
	it('returns the default plugins in Bootstrap bundle order', () => {
		expect(createBootstrapPlugins().map((plugin) => plugin.name)).toEqual([
			'alert',
			'button',
			'carousel',
			'collapse',
			'dropdown',
			'modal',
			'offcanvas',
			'popover',
			'scrollspy',
			'tab',
			'toast',
			'tooltip',
		])
	})
	it('boots tips only when the explicit list includes their records', () => {
		const root = build('section')
		const tooltip = build('button', { attributes: { 'data-bs-toggle': 'tooltip', title: 'Hint' } })
		const popover = build('button', { attributes: { 'data-bs-toggle': 'popover', title: 'Help' } })
		root.append(tooltip, popover)
		document.body.append(root)
		const registry = new Registry(document)
		const without = createVeneer(root, { plugins: [createButtonPlugin()] })
		try {
			expect(registry.component(createTooltipPlugin(), tooltip)).toBeUndefined()
			expect(registry.component(createPopoverPlugin(), popover)).toBeUndefined()
		} finally {
			without.destroy()
		}
		const withTips = createVeneer(root, {
			plugins: [
				createButtonPlugin(),
				createTooltipPlugin({ boot: true }),
				createPopoverPlugin({ boot: true }),
			],
		})
		try {
			expect(registry.component(createTooltipPlugin(), tooltip)).toBeDefined()
			expect(registry.component(createPopoverPlugin(), popover)).toBeDefined()
		} finally {
			withTips.destroy()
			root.remove()
		}
	})
	it('replaces a same-named plugin before a direct engine routes a click', () => {
		const host = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		document.body.append(host)
		const clicks = createRecorder<readonly []>()
		const replacement = buildPlugin({
			name: 'button',
			is: createButtonPlugin().is,
			create: (element, context) => new Button(element, context),
			routes: [
				{ event: 'click', selector: '[data-bs-toggle="button"]', execute: () => clicks.handler() },
			],
		})
		const engine = new Veneer(host, [...createBootstrapPlugins(), replacement])
		try {
			host.click()
			expect(clicks.count).toBe(1)
			expect(host.classList.contains('active')).toBe(false)
		} finally {
			engine.destroy()
			host.remove()
		}
	})
	it.each(['modal', 'offcanvas'] as const)(
		'owns the %s lifetime, merges typed leaves, and binds cancellable hooks',
		async (plugin) => {
			const element = build('div', {
				classes: plugin === 'modal' ? 'modal' : 'offcanvas offcanvas-start',
				attributes: { tabindex: '-1', 'data-bs-backdrop': 'true', 'data-bs-keyboard': 'false' },
			})
			element.innerHTML =
				plugin === 'modal'
					? '<div class="modal-dialog"><div class="modal-content"></div></div>'
					: ''
			const opener = build('button', { text: 'Open' })
			document.body.append(opener, element)
			const engine = createVeneer(document, { plugins: createBootstrapPlugins() })
			const factory = plugin === 'modal' ? createModal : createOffcanvas
			const open = createRecorder<readonly [Event]>()
			let veto = true
			const component = factory(element, {
				dismiss: { backdrop: false, escape: true },
				on: {
					show: (event) => {
						expect(event.relatedTarget).toBe(opener)
						expect(event.detail.related).toBe(opener)
					},
					open: open.handler,
					hide: (event) => {
						if (veto) event.preventDefault()
					},
				},
			})
			try {
				expect(factory(element)).toBe(component)
				expect(component.element).toBe(element)
				component.show(opener)
				component.show(opener)
				await waitForCondition('overlay shown', () => component.phase === 'shown')
				expect(component.visible).toBe(true)
				expect(open.count).toBe(1)
				expect(document.querySelector(`.${plugin}-backdrop`)).toBeNull()
				component.hide()
				expect(component.phase).toBe('shown')
				veto = false
				component.toggle()
				await waitForCondition('overlay hidden', () => component.phase === 'hidden')
				expect(component.visible).toBe(false)
				engine.destroy()
				expect(component.destroyed).toBe(false)
				component.destroy()
				expect(component.destroyed).toBe(true)
				component.show(opener)
				expect(open.count).toBe(1)
			} finally {
				component.destroy()
				engine.destroy()
				element.remove()
				opener.remove()
				document.body.classList.remove('modal-open')
			}
		},
	)

	it('returns one scope per root and replaces a destroyed scope', () => {
		const root = build('section')
		const first = createVeneer(root, { plugins: createBootstrapPlugins() })
		const outside = createVeneer(build('section'))
		try {
			expect(createVeneer(root, { plugins: createBootstrapPlugins() })).toBe(first)
			expect(outside).not.toBe(first)
			expect(first.root).toBe(root)
		} finally {
			first.destroy()
			outside.destroy()
		}
		expect(first.destroyed).toBe(true)
		const second = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			expect(second).not.toBe(first)
		} finally {
			second.destroy()
		}
	})
})

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('pre')
	const plugin = createCopierPlugin()
	const automatic = plugin.create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createCopier(host, { on: { copy: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Copier)
		expect(createCopier(host)).toBe(configured)
		expect(createCopier(host, { on: { copy: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(COPIER_EVENTS.copy))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createCopier(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

it('settles one configured lifetime and removes only its owned output on destruction', () => {
	const host = document.createElement('div')
	host.innerHTML = '<div draggable="true" tabindex="0">First</div><output>Authored</output>'
	document.body.append(host)
	const automatic = createDragPlugin().create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createDrag(host, { on: { start: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Drag)
		expect(createDrag(host)).toBe(configured)
		expect(createDrag(host, { on: { start: second.handler } })).toBe(configured)
		expect(host.querySelectorAll('output')).toHaveLength(1)
		expect(host.nextElementSibling?.tagName).toBe('OUTPUT')
		host.dispatchEvent(new Event(DRAG_EVENTS.start))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	configured.destroy()
	expect(host.querySelectorAll('output')).toHaveLength(1)
	expect(host.nextElementSibling).toBeNull()
	host.remove()
	expect(host.querySelector('[draggable]')?.getAttribute('draggable')).toBe('true')
	expect(new Registry(document).component(createDragPlugin(), host)).toBeUndefined()
	const replacement = createDrag(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('pre')
	const plugin = createFullscreenPlugin()
	const automatic = plugin.create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createFullscreen(host, { on: { enter: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Fullscreen)
		expect(createFullscreen(host)).toBe(configured)
		expect(createFullscreen(host, { on: { enter: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(FULLSCREEN_EVENTS.enter))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createFullscreen(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('form')
	const automatic = createSentinelPlugin().create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createSentinel(host, { on: { dirty: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Sentinel)
		expect(createSentinel(host)).toBe(configured)
		expect(createSentinel(host, { on: { dirty: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(SENTINEL_EVENTS.dirty))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createSentinel(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	expect(() =>
		createSentinelPlugin().create(document.createElement('div'), new Registry(document)),
	).toThrow('The sentinel host must be a form')
})

it.each(['names', 'choices'])('throws the form package refusal for too many %s', (kind) => {
	const host = document.createElement('form')
	if (kind === 'names') {
		for (let index = 0; index < 513; index += 1) {
			const input = document.createElement('input')
			input.name = `field${index}`
			host.append(input)
		}
	} else {
		const select = document.createElement('select')
		select.name = 'choices'
		for (let index = 0; index < 1025; index += 1)
			select.append(new Option(String(index), String(index)))
		host.append(select)
	}
	expect(() => createSentinel(host)).toThrow(expect.objectContaining({ code: 'SCHEMA' }))
})

it('settles a configured lifetime and replaces it after teardown', () => {
	const root = render(
		'<table><thead><tr><th><button>Reference</button></th></tr></thead><tbody><tr><td>Dispatch</td></tr></tbody></table>',
	)
	const host = requireValue(root.querySelector('table'))
	const automatic = createSorterPlugin().create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const sorter = createSorter(host, { on: { sort: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(sorter).toBeInstanceOf(Sorter)
		expect(createSorter(host)).toBe(sorter)
		expect(createSorter(host, { on: { sort: second.handler } })).toBe(sorter)
		sorter.sort(0, 'ascending')
		expect(first.count).toBe(1)
		expect(first.calls[0]?.[0].type).toBe(SORTER_EVENTS.sort)
		expect(second.count).toBe(0)
	} finally {
		sorter.destroy()
	}
	const replacement = createSorter(host)
	expect(replacement).not.toBe(sorter)
	replacement.destroy()
	expect(() =>
		createSorterPlugin().create(document.createElement('div'), new Registry(document)),
	).toThrow('The sorter host must be a table')
})

it('refuses missing headers, repeated bodies, and spanning direct cells', () => {
	for (const markup of [
		'<tbody><tr><td>Body</td></tr></tbody>',
		'<thead><tr><th>Head</th></tr></thead><tbody></tbody><tbody></tbody>',
		'<thead><tr><th colspan="2">Head</th></tr></thead><tbody></tbody>',
		'<thead><tr><th>Head</th></tr></thead><tbody><tr><td rowspan="2">Body</td></tr></tbody>',
	]) {
		const host = document.createElement('table')
		host.innerHTML = markup
		expect(() => createSorter(host)).toThrow(VeneerError)
		expect(() => createSorter(host)).toThrow(
			expect.objectContaining({ code: 'REGISTRY_COMPONENT' }),
		)
	}
})

it('propagates table refusals for overlong cells, overflowing numbers, and excess columns', () => {
	const root = render(
		'<table><thead><tr><th>Value</th></tr></thead><tbody><tr><td></td></tr></tbody></table>',
	)
	const host = requireValue(root.querySelector('table'))
	const cell = requireValue(host.tBodies[0]?.rows[0]?.cells[0])
	for (const value of [
		'x'.repeat(STRING_LIMIT + 1),
		'0'.repeat(STRING_LIMIT + 1),
		'9'.repeat(400),
	]) {
		cell.textContent = value
		expect(() => createSorter(host)).toThrow(TableError)
		expect(() => createSorter(host)).toThrow(expect.objectContaining({ code: 'CELL' }))
	}
	cell.textContent = 'Valid'
	const header = requireValue(host.tHead?.rows[0])
	for (let index = 1; index < COLUMN_LIMIT; index += 1) header.append(document.createElement('th'))
	expect(() => createSorter(host)).toThrow(expect.objectContaining({ code: 'SCHEMA' }))
	header.lastElementChild?.remove()
	const accepted = createSorter(host)
	accepted.destroy()
})

it('settles a configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('time')
	host.dateTime = new Date().toISOString()
	const automatic = createTimePlugin().create(host, new Registry(document))
	const changes = createRecorder<readonly [Event]>()
	const configured = createTime(host, { on: { change: changes.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Time)
		expect(createTime(host)).toBe(configured)
	} finally {
		configured.destroy()
	}
	const replacement = createTime(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})

it('settles one configured lifetime and replaces it after destruction', () => {
	const host = document.createElement('pre')
	const plugin = createWakePlugin()
	const automatic = plugin.create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createWake(host, { on: { acquire: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Wake)
		expect(createWake(host)).toBe(configured)
		expect(createWake(host, { on: { acquire: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(WAKE_EVENTS.acquire))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createWake(host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
})
