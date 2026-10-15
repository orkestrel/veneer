import {
	createAdapterFormDocument,
	createAdapterTableDocument,
	renderListboxFixture,
	renderPaletteFixture,
	renderComboboxFixture,
} from '../../setupBrowser.js'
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
	CONFIRM_EVENTS,
	Confirm,
	createConfirm,
	createConfirmPlugin,
	DRAG_EVENTS,
	Drag,
	createDrag,
	createDragPlugin,
	FULLSCREEN_EVENTS,
	Fullscreen,
	createFullscreen,
	createFullscreenPlugin,
	VeneerForm,
	FORM_EVENTS,
	createVeneerForm,
	createFormPlugin,
	createVeneerTable,
	createTablePlugin,
	VeneerTable,
	TABLE_EVENTS,
	Time,
	createTime,
	createTimePlugin,
	WAKE_EVENTS,
	Wake,
	createWake,
	createWakePlugin,
	AUTOCOMPLETE_EVENTS,
	Autocomplete,
	createAutocomplete,
	createAutocompletePlugin,
	PALETTE_EVENTS,
	Palette,
	createPalette,
	createPalettePlugin,
	COMBOBOX_EVENTS,
	Combobox,
	createCombobox,
	createComboboxPlugin,
} from '@src/browser'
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

it('settles one configured confirmation and replaces it after destruction', () => {
	const button = document.createElement('button')
	const automatic = createConfirmPlugin().create(button, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createConfirm(button, { on: { arm: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Confirm)
		expect(createConfirm(button)).toBe(configured)
		expect(createConfirm(button, { on: { arm: second.handler } })).toBe(configured)
		button.dispatchEvent(new Event(CONFIRM_EVENTS.arm))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	const replacement = createConfirm(button)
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

it('settles one configured form lifetime without transferring document ownership', () => {
	const host = document.createElement('form')
	const model = createAdapterFormDocument()
	const automatic = createFormPlugin(() => model).create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createVeneerForm(host, model, { on: { dirty: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(VeneerForm)
		expect(createVeneerForm(host, model)).toBe(configured)
		expect(createVeneerForm(host, model, { on: { dirty: second.handler } })).toBe(configured)
		host.dispatchEvent(new Event(FORM_EVENTS.dirty))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
		const other = createAdapterFormDocument()
		try {
			expect(() => createVeneerForm(host, other)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
		} finally {
			other.destroy()
		}
	} finally {
		configured.destroy()
	}
	const replacement = createVeneerForm(host, model)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	expect(model.status).toBe('editing')
	expect(() =>
		createFormPlugin(() => model).create(document.createElement('div'), new Registry(document)),
	).toThrow('The form host must be a native form')
	model.destroy()
})

it('settles a configured table lifetime and rejects another borrowed document', () => {
	const root = render(
		'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
	)
	const host = requireValue(root.querySelector('table'))
	const model = createAdapterTableDocument(host)
	const automatic = createTablePlugin(() => model).create(host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createVeneerTable(host, model, { on: { sort: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(VeneerTable)
		expect(createVeneerTable(host, model)).toBe(configured)
		expect(createVeneerTable(host, model, { on: { sort: second.handler } })).toBe(configured)
		requireValue(host.querySelector('button')).click()
		expect(first.count).toBe(1)
		expect(first.calls[0]?.[0].type).toBe(TABLE_EVENTS.sort)
		expect(second.count).toBe(0)
		const other = createAdapterTableDocument(host)
		try {
			expect(() => createVeneerTable(host, other)).toThrow(
				expect.objectContaining({ code: 'REGISTRY_CONFLICT' }),
			)
		} finally {
			other.destroy()
		}
	} finally {
		configured.destroy()
	}
	const replacement = createVeneerTable(host, model)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	expect(() => model.sort.set({ column: '0', direction: 'ascending' })).not.toThrow()
	expect(() =>
		createTablePlugin(() => model).create(document.createElement('div'), new Registry(document)),
	).toThrow('The table host must be a native table')
	model.destroy()
})

it('propagates explicit authored table structure and cell refusals', () => {
	for (const markup of [
		'<tbody><tr><td>Body</td></tr></tbody>',
		'<thead><tr><th>Head</th></tr></thead><tbody></tbody><tbody></tbody>',
	]) {
		const host = document.createElement('table')
		host.innerHTML = markup
		expect(() => createAdapterTableDocument(host)).toThrow(
			expect.objectContaining({ code: 'STRUCTURE' }),
		)
	}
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

it('replaces a markup-built autocomplete with explicit hooks and keeps the configured lifetime', () => {
	const fixture = renderListboxFixture()
	const automatic = createAutocompletePlugin().create(fixture.host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createAutocomplete(fixture.host, { on: { select: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Autocomplete)
		expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
		expect(createAutocomplete(fixture.host)).toBe(configured)
		expect(createAutocomplete(fixture.host, { on: { select: second.handler } })).toBe(configured)
		fixture.host.dispatchEvent(new Event(AUTOCOMPLETE_EVENTS.select))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
	expect(fixture.input.hasAttribute('role')).toBe(false)
	const replacement = createAutocomplete(fixture.host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	fixture.root.remove()
})

it('replaces a markup-built palette with explicit hooks, keeps the configured lifetime, and refuses a host that is not a modal', () => {
	const fixture = renderPaletteFixture()
	const automatic = createPalettePlugin().create(fixture.host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createPalette(fixture.host, { key: 'k', on: { select: first.handler } })
	const plain = document.createElement('div')
	plain.setAttribute('data-vn-palette', '')
	document.body.append(plain)
	try {
		expect(automatic.destroyed).toBe(true)
		expect(automatic.modal.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Palette)
		expect(configured.modal.destroyed).toBe(false)
		expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
		expect(createPalette(fixture.host)).toBe(configured)
		expect(createPalette(fixture.host, { on: { select: second.handler } })).toBe(configured)
		fixture.host.dispatchEvent(new Event(PALETTE_EVENTS.select))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
		expect(() => createPalette(plain)).toThrow(expect.objectContaining({ code: 'PALETTE_MODAL' }))
		expect(new Registry(document).component(createModalPlugin(), plain)).toBeUndefined()
	} finally {
		configured.destroy()
		plain.remove()
	}
	expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
	expect(fixture.input.hasAttribute('aria-keyshortcuts')).toBe(false)
	const replacement = createPalette(fixture.host, { key: 'k' })
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	fixture.root.remove()
})

it('replaces a markup-built combobox with explicit hooks and keeps the configured lifetime', () => {
	const fixture = renderComboboxFixture({ value: 'kiel' })
	const automatic = createComboboxPlugin().create(fixture.host, new Registry(document))
	const first = createRecorder<readonly [Event]>()
	const second = createRecorder<readonly [Event]>()
	const configured = createCombobox(fixture.host, { on: { select: first.handler } })
	try {
		expect(automatic.destroyed).toBe(true)
		expect(configured).toBeInstanceOf(Combobox)
		expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
		expect(fixture.listbox.querySelectorAll('[data-vn-value="kiel"]')).toHaveLength(1)
		expect(createCombobox(fixture.host)).toBe(configured)
		expect(createCombobox(fixture.host, { on: { select: second.handler } })).toBe(configured)
		fixture.host.dispatchEvent(new Event(COMBOBOX_EVENTS.select))
		expect(first.count).toBe(1)
		expect(second.count).toBe(0)
	} finally {
		configured.destroy()
	}
	expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
	expect(fixture.listbox.children).toHaveLength(0)
	expect(fixture.control.value).toBe('kiel')
	const replacement = createCombobox(fixture.host)
	expect(replacement).not.toBe(configured)
	replacement.destroy()
	fixture.root.remove()
})
