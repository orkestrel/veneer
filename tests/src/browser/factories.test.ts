import type { VeneerModeEventMap, VeneerSplitterEventMap } from '@src/browser'
import {
	createAdapterFormDocument,
	createAdapterTableDocument,
	renderListboxFixture,
	renderPaletteFixture,
	renderComboboxFixture,
	renderSplitterFixture,
} from '../../setupBrowser.js'
import { createRecorder, waitForCondition, requireValue } from '@orkestrel/test'
import { build, render } from '@orkestrel/test/browser'
import {
	createBootstrapButtonPlugin,
	createBootstrapButton,
	createBootstrapPopoverPlugin,
	createBootstrapTooltipPlugin,
	createVeneer,
	createBootstrapModal,
	createBootstrapOffcanvas,
	BootstrapButton,
	Veneer,
	VeneerRegistry,
	buildPlugin,
	createBootstrapPlugins,
	createBootstrapModalPlugin,
	VENEER_COPIER_EVENTS,
	VeneerCopier,
	createVeneerCopier,
	createVeneerCopierPlugin,
	VENEER_CONFIRM_EVENTS,
	VeneerConfirm,
	createVeneerConfirm,
	createVeneerConfirmPlugin,
	VENEER_DRAG_EVENTS,
	VeneerDrag,
	createVeneerDrag,
	createVeneerDragPlugin,
	VENEER_FULLSCREEN_EVENTS,
	VeneerFullscreen,
	createVeneerFullscreen,
	createVeneerFullscreenPlugin,
	VENEER_MODE_EVENTS,
	VeneerMode,
	createVeneerMode,
	createVeneerModePlugin,
	VeneerForm,
	VENEER_FORM_EVENTS,
	createVeneerForm,
	createVeneerFormPlugin,
	createVeneerTable,
	createVeneerTablePlugin,
	VeneerTable,
	VENEER_TABLE_EVENTS,
	VENEER_TIME_EVENTS,
	VeneerTime,
	createVeneerTime,
	createVeneerTimePlugin,
	VENEER_TIMER_EVENTS,
	VeneerTimer,
	createVeneerTimer,
	createVeneerTimerPlugin,
	VENEER_PASSWORD_EVENTS,
	VeneerPassword,
	createVeneerPassword,
	createVeneerPasswordPlugin,
	VENEER_CALENDAR_EVENTS,
	VeneerCalendar,
	createVeneerCalendar,
	createVeneerCalendarPlugin,
	VENEER_WIZARD_EVENTS,
	VENEER_OVERFLOW_EVENTS,
	VeneerOverflow,
	createVeneerOverflow,
	createVeneerOverflowPlugin,
	VENEER_EDITOR_EVENTS,
	createVeneerEditor,
	VeneerWizard,
	createVeneerWizard,
	createVeneerWizardPlugin,
	VENEER_PLAYER_EVENTS,
	VENEER_POPOUT_EVENTS,
	VeneerPlayer,
	VeneerPopout,
	createVeneerPlayer,
	createVeneerPlayerPlugin,
	createVeneerPopout,
	createVeneerPopoutPlugin,
	VENEER_WAKE_EVENTS,
	VeneerWake,
	createVeneerWake,
	createVeneerWakePlugin,
	VENEER_AUTOCOMPLETE_EVENTS,
	VeneerAutocomplete,
	createVeneerAutocomplete,
	createVeneerAutocompletePlugin,
	VENEER_PALETTE_EVENTS,
	VeneerPalette,
	createVeneerPalette,
	createVeneerPalettePlugin,
	VENEER_COMBOBOX_EVENTS,
	VeneerCombobox,
	createVeneerCombobox,
	createVeneerComboboxPlugin,
	createVeneerSplitter,
} from '@src/browser'
import { describe, expect, expectTypeOf, it } from 'vitest'

describe('engine boot factory', () => {
	it.each([false, true])(
		'keeps factory and boot ownership through empty and explicit calls: factory first=%s',
		(first) => {
			const host = build('button', { attributes: { 'data-factory': '' } })
			const original = first ? createBootstrapButton(host) : undefined
			const plugin = buildPlugin({
				name: 'button',
				is: createBootstrapButtonPlugin().is,
				create: (element, context) => new BootstrapButton(element, context),
				boot: { selector: '[data-factory]' },
			})
			const scope = createVeneer(host, { plugins: [plugin] })
			const plain = new VeneerRegistry(document)
			try {
				const booted = requireValue(plain.component(plugin, host))
				expect(booted === original).toBe(first)
				expect(createBootstrapButton(host, {})).toBe(booted)
				const configured = createBootstrapButton(host, { on: {} })
				expect(configured).not.toBe(booted)
				expect(booted.isDisposed()).toBe(true)
				expect(createBootstrapButton(host, { on: {} })).toBe(configured)
				scope.destroy()
				expect(configured.isDisposed()).toBe(false)
				expect(plain.component(plugin, host)).toBe(configured)
				configured.dispose()
			} finally {
				scope.destroy()
				plain.component(plugin, host)?.dispose()
				original?.dispose()
				host.remove()
			}
		},
	)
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
			const registry = new VeneerRegistry(document)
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
		const selected = createVeneer(root, {
			plugins: [createBootstrapButtonPlugin(), createBootstrapModalPlugin()],
		})
		selected.destroy()
		const replacement = buildPlugin({
			name: 'button',
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => new BootstrapButton(element, context),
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
		const modal = createBootstrapModal(host)
		try {
			toggle.click()
			expect(toggle.classList.contains('active')).toBe(false)
			expect(tip.getAttribute('title')).toBe('Hint')
			expect(
				new VeneerRegistry(document).component(createBootstrapTooltipPlugin(), tip),
			).toBeUndefined()
		} finally {
			modal.dispose()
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
		const registry = new VeneerRegistry(document)
		const without = createVeneer(root, { plugins: [createBootstrapButtonPlugin()] })
		try {
			expect(registry.component(createBootstrapTooltipPlugin(), tooltip)).toBeUndefined()
			expect(registry.component(createBootstrapPopoverPlugin(), popover)).toBeUndefined()
		} finally {
			without.destroy()
		}
		const withTips = createVeneer(root, {
			plugins: [
				createBootstrapButtonPlugin(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		try {
			expect(registry.component(createBootstrapTooltipPlugin(), tooltip)).toBeDefined()
			expect(registry.component(createBootstrapPopoverPlugin(), popover)).toBeDefined()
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
			is: createBootstrapButtonPlugin().is,
			create: (element, context) => new BootstrapButton(element, context),
			routes: [
				{ event: 'click', selector: '[data-bs-toggle="button"]', execute: () => clicks.handler() },
			],
		})
		const engine = new Veneer(host, { plugins: [...createBootstrapPlugins(), replacement] })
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
			const factory = plugin === 'modal' ? createBootstrapModal : createBootstrapOffcanvas
			const open = createRecorder<readonly [Event]>()
			const lifted = new AbortController()
			const component = factory(element, {
				backdrop: false,
				keyboard: true,
				on: {
					show: (event) => {
						expect(event.relatedTarget).toBe(opener)
						expect(event.relatedTarget).toBe(opener)
					},
					shown: open.handler,
					hide: (event) => {
						if (!lifted.signal.aborted) event.preventDefault()
					},
				},
			})
			try {
				expect(factory(element)).toBe(component)
				expect(component.element).toBe(element)
				component.show(opener)
				component.show(opener)
				await waitForCondition('overlay shown', () => component.phase === 'shown')
				expect(component.isShown()).toBe(true)
				expect(open.count).toBe(1)
				expect(document.querySelector(`.${plugin}-backdrop`)).toBeNull()
				component.hide()
				expect(component.phase).toBe('shown')
				lifted.abort()
				component.toggle()
				await waitForCondition('overlay hidden', () => component.phase === 'hidden')
				expect(component.isShown()).toBe(false)
				engine.destroy()
				expect(component.isDisposed()).toBe(false)
				component.dispose()
				expect(component.isDisposed()).toBe(true)
				component.show(opener)
				expect(open.count).toBe(1)
			} finally {
				component.dispose()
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

describe('factories', () => {
	it('settles one configured lifetime and replaces it after destruction', () => {
		const host = document.createElement('pre')
		const plugin = createVeneerCopierPlugin()
		const automatic = plugin.create(host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerCopier(host, { on: { copy: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerCopier)
			expect(createVeneerCopier(host)).toBe(configured)
			expect(createVeneerCopier(host, { on: { copy: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event(VENEER_COPIER_EVENTS.copy))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerCopier(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles one configured confirmation and replaces it after destruction', () => {
		const button = document.createElement('button')
		const automatic = createVeneerConfirmPlugin().create(button, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerConfirm(button, { on: { arm: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerConfirm)
			expect(createVeneerConfirm(button)).toBe(configured)
			expect(createVeneerConfirm(button, { on: { arm: second.handler } })).toBe(configured)
			button.dispatchEvent(new Event(VENEER_CONFIRM_EVENTS.arm))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerConfirm(button)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles one configured lifetime and removes only its owned output on destruction', () => {
		const host = document.createElement('div')
		host.innerHTML = '<div draggable="true" tabindex="0">First</div><output>Authored</output>'
		document.body.append(host)
		const automatic = createVeneerDragPlugin().create(host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerDrag(host, { on: { start: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerDrag)
			expect(createVeneerDrag(host)).toBe(configured)
			expect(createVeneerDrag(host, { on: { start: second.handler } })).toBe(configured)
			expect(host.querySelectorAll('output')).toHaveLength(1)
			expect(host.nextElementSibling?.tagName).toBe('OUTPUT')
			host.dispatchEvent(new Event(VENEER_DRAG_EVENTS.start))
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
		expect(new VeneerRegistry(document).component(createVeneerDragPlugin(), host)).toBeUndefined()
		const replacement = createVeneerDrag(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles one configured fullscreen lifetime and replaces it after destruction', () => {
		const host = document.createElement('pre')
		const plugin = createVeneerFullscreenPlugin()
		const automatic = plugin.create(host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerFullscreen(host, { on: { enter: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerFullscreen)
			expect(createVeneerFullscreen(host)).toBe(configured)
			expect(createVeneerFullscreen(host, { on: { enter: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event(VENEER_FULLSCREEN_EVENTS.enter))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerFullscreen(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('hears an event by the hooks of the first factory call alone, on the host and past it, until the teardown', () => {
		const root = render('<section id="inner">Rates</section>')
		const inner = requireValue(root.querySelector<HTMLElement>('#inner'))
		const { host } = renderSplitterFixture()
		root.append(host)
		const scope = createVeneer(root)
		const first = createRecorder<readonly [string]>()
		const later = createRecorder<readonly [Event]>()
		const past = createRecorder<readonly [string, EventTarget | null]>()
		for (const name of ['change.vn.splitter', 'change.vn.mode'])
			root.addEventListener(name, (event) => past.handler(event.type, event.target))
		const splitter = createVeneerSplitter(host, {
			on: {
				change: (event) => {
					expectTypeOf(event.detail).toEqualTypeOf<VeneerSplitterEventMap['change']['detail']>()
					first.handler(`${event.type} ${event.detail.to}`)
				},
			},
		})
		const mode = createVeneerMode(inner, {
			choice: 'light',
			on: {
				change: (event) => {
					expectTypeOf(event.detail).toEqualTypeOf<VeneerModeEventMap['change']['detail']>()
					first.handler(`${event.type} ${event.detail.mode}`)
				},
			},
		})
		try {
			expect(createVeneerSplitter(host, { on: { change: later.handler } })).toBe(splitter)
			expect(createVeneerMode(inner, { on: { change: later.handler } })).toBe(mode)
			expect(createVeneerMode(inner).mode).toBe('light')
			splitter.resize(60)
			mode.select('dark')
			expect(first.calls).toStrictEqual([['change.vn.splitter 60'], ['change.vn.mode dark']])
			expect(past.calls).toStrictEqual([
				['change.vn.splitter', host],
				['change.vn.mode', inner],
			])
			const lifetimes = [splitter, mode, scope]
			expect(lifetimes.map(({ destroyed }) => destroyed)).toStrictEqual([false, false, false])
			splitter.destroy()
			mode.destroy()
			scope.destroy()
			expect(lifetimes.map(({ destroyed }) => destroyed)).toStrictEqual([true, true, true])
			host.dispatchEvent(new CustomEvent('change.vn.splitter', { detail: { to: 70 } }))
			inner.dispatchEvent(new CustomEvent('change.vn.mode', { detail: { mode: 'light' } }))
			expect([first.count, later.count]).toStrictEqual([2, 0])
		} finally {
			scope.destroy()
			splitter.destroy()
			mode.destroy()
			root.remove()
		}
	})

	it('settles one configured color mode lifetime and replaces it after destruction', () => {
		const host = document.createElement('section')
		const plugin = createVeneerModePlugin()
		const automatic = plugin.create(host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerMode(host, { choice: 'dark', on: { change: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerMode)
			expect(createVeneerMode(host)).toBe(configured)
			expect(createVeneerMode(host, { choice: 'light', on: { change: second.handler } })).toBe(
				configured,
			)
			expect(configured.choice).toBe('dark')
			host.dispatchEvent(new Event(VENEER_MODE_EVENTS.change))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerMode(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles one configured form lifetime without transferring document ownership', () => {
		const host = document.createElement('form')
		const model = createAdapterFormDocument()
		const automatic = createVeneerFormPlugin({ document: () => model }).create(
			host,
			new VeneerRegistry(document),
		)
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerForm(host, { document: model, on: { dirty: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerForm)
			expect(createVeneerForm(host, { document: model })).toBe(configured)
			expect(createVeneerForm(host, { document: model, on: { dirty: second.handler } })).toBe(
				configured,
			)
			host.dispatchEvent(new Event(VENEER_FORM_EVENTS.dirty))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
			const other = createAdapterFormDocument()
			try {
				expect(() => createVeneerForm(host, { document: other })).toThrow(
					expect.objectContaining({ code: 'FORM_DOCUMENT' }),
				)
			} finally {
				other.destroy()
			}
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerForm(host, { document: model })
		expect(replacement).not.toBe(configured)
		replacement.destroy()
		expect(model.status).toBe('editing')
		model.destroy()
	})

	it('replaces a plugin-built markup form when a factory call supplies a borrowed document and destroys the read document', () => {
		const root = render('<form data-vn-form><input name="title" value="Dispatch" required></form>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const plugin = createVeneerFormPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		const borrowed = createAdapterFormDocument()
		const other = createAdapterFormDocument()
		try {
			const automatic = requireValue(new VeneerRegistry(document).component(plugin, host))
			const read = automatic.document
			expect([automatic.destroyed, read.status]).toStrictEqual([false, 'editing'])
			// Bare factory call returns the plugin-built adapter unchanged.
			expect(createVeneerForm(host)).toBe(automatic)
			// Factory call giving a borrowed document replaces the unconfigured markup adapter and destroys its read document.
			const configured = createVeneerForm(host, { document: borrowed })
			expect(configured).not.toBe(automatic)
			expect([automatic.destroyed, read.status, configured.document]).toStrictEqual([
				true,
				'abandoned',
				borrowed,
			])
			// Retained configured adapter refuses a different document with FORM_DOCUMENT.
			expect(() => createVeneerForm(host, { document: other })).toThrow(
				expect.objectContaining({ code: 'FORM_DOCUMENT' }),
			)
			configured.destroy()
			expect(borrowed.status).toBe('editing')
		} finally {
			scope.destroy()
			borrowed.destroy()
			other.destroy()
			root.remove()
		}
	})

	it('settles a configured table lifetime and rejects another borrowed document', () => {
		const root = render(
			'<table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const automatic = createVeneerTablePlugin(() => model).create(
			host,
			new VeneerRegistry(document),
		)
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
			expect(first.calls[0]?.[0].type).toBe(VENEER_TABLE_EVENTS.sort)
			expect(second.count).toBe(0)
			const other = createAdapterTableDocument(host)
			try {
				expect(() => createVeneerTable(host, other)).toThrow(
					expect.objectContaining({ code: 'TABLE_DOCUMENT' }),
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
		const automatic = createVeneerTimePlugin().create(host, new VeneerRegistry(document))
		const changes = createRecorder<readonly [Event]>()
		const configured = createVeneerTime(host, { on: { change: changes.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerTime)
			expect(createVeneerTime(host)).toBe(configured)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerTime(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles a configured timer over a booted one and replaces it after destruction', () => {
		const host = document.createElement('div')
		const starts = createRecorder<readonly [Event]>()
		const automatic = createVeneerTimerPlugin().create(host, new VeneerRegistry(document))
		const configured = createVeneerTimer(host, { duration: 5000, on: { start: starts.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerTimer)
			expect(configured.time).toBe(5000)
			expect(createVeneerTimer(host)).toBe(configured)
			configured.start()
			expect(starts.count).toBe(1)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerTimer(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles a configured password field over a booted one and replaces it after destruction', () => {
		const host = document.createElement('div')
		host.innerHTML = '<input type="password">'
		const states = createRecorder<readonly [Event]>()
		const automatic = createVeneerPasswordPlugin().create(host, new VeneerRegistry(document))
		const configured = createVeneerPassword(host, { on: { state: states.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerPassword)
			expect(createVeneerPassword(host)).toBe(configured)
			configured.reveal()
			expect(states.count).toBe(1)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerPassword(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles a configured calendar over a booted one and replaces it after destruction', () => {
		const host = document.createElement('div')
		const changes = createRecorder<readonly [Event]>()
		const automatic = createVeneerCalendarPlugin().create(host, new VeneerRegistry(document))
		const configured = createVeneerCalendar(host, {
			month: '2027-03',
			on: { change: changes.handler },
		})
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerCalendar)
			expect(configured.month).toBe('2027-03')
			expect(host.querySelectorAll('table')).toHaveLength(1)
			expect(createVeneerCalendar(host)).toBe(configured)
			configured.select('2027-03-08')
			expect(changes.count).toBe(1)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerCalendar(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('settles a configured wizard over a booted one and replaces it after destruction', () => {
		const root = render(
			'<form><fieldset data-vn-wizard-step><legend>Parcel</legend></fieldset><fieldset data-vn-wizard-step><legend>Pickup</legend></fieldset></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const pickup = requireValue(host.querySelectorAll('fieldset')[1])
		const changes = createRecorder<readonly [Event]>()
		const automatic = createVeneerWizardPlugin().create(host, new VeneerRegistry(document))
		const configured = createVeneerWizard(host, { on: { change: changes.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerWizard)
			expect(createVeneerWizard(host)).toBe(configured)
			configured.show(pickup)
			expect([changes.count, pickup.hidden]).toStrictEqual([1, false])
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerWizard(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
		root.remove()
	})

	it('settles a configured player and a configured small window over the booted ones and replaces each after destruction', () => {
		const root = render('<section><audio></audio></section>')
		const host = requireValue(root.querySelector('section'))
		const registry = new VeneerRegistry(document)
		const changes = createRecorder<readonly [Event]>()
		const automatic = [
			createVeneerPlayerPlugin().create(host, registry),
			createVeneerPopoutPlugin().create(host, registry),
		]
		const player = createVeneerPlayer(host, { on: { change: changes.handler } })
		const popout = createVeneerPopout(host, { on: { change: changes.handler } })
		expect(automatic.map(({ destroyed }) => destroyed)).toStrictEqual([true, true])
		expect(player).toBeInstanceOf(VeneerPlayer)
		expect(popout).toBeInstanceOf(VeneerPopout)
		expect([createVeneerPlayer(host), createVeneerPopout(host)]).toStrictEqual([player, popout])
		for (const { change } of [VENEER_PLAYER_EVENTS, VENEER_POPOUT_EVENTS])
			host.dispatchEvent(new Event(change))
		expect(changes.count).toBe(2)
		player.destroy()
		popout.destroy()
		const replacements = [createVeneerPlayer(host), createVeneerPopout(host)]
		expect(replacements.some((component) => [player, popout].includes(component))).toBe(false)
		for (const component of replacements) component.destroy()
		root.remove()
	})

	it('settles one configured wake lifetime and replaces it after destruction', () => {
		const host = document.createElement('pre')
		const plugin = createVeneerWakePlugin()
		const automatic = plugin.create(host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerWake(host, { on: { acquire: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerWake)
			expect(createVeneerWake(host)).toBe(configured)
			expect(createVeneerWake(host, { on: { acquire: second.handler } })).toBe(configured)
			host.dispatchEvent(new Event(VENEER_WAKE_EVENTS.acquire))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		const replacement = createVeneerWake(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
	})

	it('fires a hook passed to createVeneerConfirmPlugin', () => {
		const host = build('button', { text: 'Remove' })
		document.body.append(host)
		const arms = createRecorder<readonly [Event]>()
		const component = createVeneerConfirmPlugin({ on: { arm: arms.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.click()
			expect(arms.count).toBe(1)
			expect(component.armed).toBe(true)
		} finally {
			component.destroy()
			host.remove()
		}
	})

	it('fires a hook passed to createVeneerDragPlugin', () => {
		const host = build('ul')
		const first = build('li', { text: 'First' })
		const second = build('li', { text: 'Second' })
		first.draggable = true
		host.append(first, second)
		document.body.append(host)
		const moves = createRecorder<readonly [Event]>()
		const component = createVeneerDragPlugin({ on: { move: moves.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			first.addEventListener('keydown', (event) => component.receive(event, first))
			first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
			expect(moves.count).toBe(1)
			expect(host.lastElementChild).toBe(first)
		} finally {
			component.destroy()
			host.remove()
		}
	})

	it('fires a hook passed to createVeneerPalettePlugin', () => {
		const fixture = renderPaletteFixture()
		const selections = createRecorder<readonly [Event]>()
		const component = createVeneerPalettePlugin({ on: { select: selections.handler } }).create(
			fixture.host,
			new VeneerRegistry(document),
		)
		try {
			fixture.host.dispatchEvent(new Event(VENEER_PALETTE_EVENTS.select))
			expect(selections.count).toBe(1)
		} finally {
			component.destroy()
			fixture.root.remove()
		}
	})

	it('fires a hook passed to createVeneerFormPlugin', () => {
		const host = build('form')
		const model = createAdapterFormDocument()
		const renders = createRecorder<readonly [Event]>()
		const plugin = createVeneerFormPlugin({
			document: () => model,
			on: { render: renders.handler },
		})
		const component = plugin.create(host, new VeneerRegistry(document))
		try {
			expect(renders.count).toBe(1)
			expect(component.document).toBe(model)
		} finally {
			component.destroy()
			model.destroy()
		}
	})

	it('fires a hook passed to createVeneerTablePlugin', () => {
		const root = render(
			'<table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Port</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const renders = createRecorder<readonly [Event]>()
		const plugin = createVeneerTablePlugin(() => model, { on: { render: renders.handler } })
		const component = plugin.create(host, new VeneerRegistry(document))
		try {
			expect(renders.count).toBe(1)
			expect(component.document).toBe(model)
		} finally {
			component.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('fires a hook passed to createVeneerFullscreenPlugin', () => {
		const host = document.createElement('pre')
		const enters = createRecorder<readonly [Event]>()
		const component = createVeneerFullscreenPlugin({ on: { enter: enters.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_FULLSCREEN_EVENTS.enter))
			expect(enters.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('fires a hook passed to createVeneerModePlugin', () => {
		const host = document.createElement('section')
		const changes = createRecorder<readonly [Event]>()
		const component = createVeneerModePlugin({ on: { change: changes.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			component.select('dark')
			expect(changes.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('fires a hook passed to createVeneerTimePlugin', () => {
		const host = document.createElement('time')
		host.dateTime = new Date().toISOString()
		const changes = createRecorder<readonly [Event]>()
		const component = createVeneerTimePlugin({ on: { change: changes.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			const settled = changes.count
			host.dispatchEvent(new Event(VENEER_TIME_EVENTS.change))
			expect(changes.count).toBe(settled + 1)
		} finally {
			component.destroy()
		}
	})

	it('fires a hook passed to createVeneerTimerPlugin', () => {
		const host = document.createElement('div')
		const starts = createRecorder<readonly [Event]>()
		const component = createVeneerTimerPlugin({ on: { start: starts.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_TIMER_EVENTS.start))
			expect(starts.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('fires a hook passed to createVeneerPasswordPlugin', () => {
		const host = document.createElement('div')
		host.innerHTML = '<input type="password">'
		const states = createRecorder<readonly [Event]>()
		const component = createVeneerPasswordPlugin({ on: { state: states.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_PASSWORD_EVENTS.state))
			expect(states.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('fires a hook passed to createVeneerCalendarPlugin', () => {
		const host = document.createElement('div')
		const views = createRecorder<readonly [Event]>()
		const component = createVeneerCalendarPlugin({ on: { view: views.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_CALENDAR_EVENTS.view))
			expect(views.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('fires a hook passed to createVeneerOverflowPlugin', () => {
		const host = document.createElement('div')
		host.innerHTML =
			'<div data-vn-overflow-more><button data-bs-toggle="dropdown">More</button><div class="dropdown-menu"></div></div>'
		const changes = createRecorder<readonly [Event]>()
		const component = createVeneerOverflowPlugin({ on: { change: changes.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_OVERFLOW_EVENTS.change))
			expect(changes.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('returns the live editor of a host with new options and replaces a destroyed one, whose hook stays quiet', () => {
		const host = document.createElement('div')
		host.innerHTML = '<div contenteditable="true" data-vn-editor-region><p>Seal</p></div>'
		document.body.append(host)
		const changes = createRecorder<readonly [Event]>()
		const editor = createVeneerEditor(host, { on: { change: changes.handler } })
		try {
			expect(createVeneerEditor(host)).toBe(editor)
			host.dispatchEvent(new Event(VENEER_EDITOR_EVENTS.change))
			expect(changes.count).toBe(1)
			editor.destroy()
			const replacement = createVeneerEditor(host, { level: 3 })
			expect(replacement).not.toBe(editor)
			expect(replacement.value).toBe('<p>Seal</p>')
			host.dispatchEvent(new Event(VENEER_EDITOR_EVENTS.change))
			expect(changes.count).toBe(1)
			replacement.destroy()
		} finally {
			editor.destroy()
			host.remove()
		}
	})

	it('fires a hook passed to createVeneerPlayerPlugin and to createVeneerPopoutPlugin', () => {
		const host = document.createElement('section')
		host.append(document.createElement('audio'))
		const starts = createRecorder<readonly [Event]>()
		const registry = new VeneerRegistry(document)
		const components = [
			createVeneerPlayerPlugin({ on: { play: starts.handler } }).create(host, registry),
			createVeneerPopoutPlugin({ on: { enter: starts.handler } }).create(host, registry),
		]
		try {
			host.dispatchEvent(new Event(VENEER_PLAYER_EVENTS.play))
			host.dispatchEvent(new Event(VENEER_POPOUT_EVENTS.enter))
			expect(starts.count).toBe(2)
		} finally {
			for (const component of components) component.destroy()
		}
	})

	it('fires a hook passed to createVeneerWizardPlugin', () => {
		const root = render(
			'<form><fieldset data-vn-wizard-step><legend>Parcel</legend></fieldset></form>',
		)
		const host = requireValue(root.querySelector('form'))
		const moves = createRecorder<readonly [Event]>()
		const component = createVeneerWizardPlugin({ on: { show: moves.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_WIZARD_EVENTS.show))
			expect(moves.count).toBe(1)
		} finally {
			component.destroy()
			root.remove()
		}
	})

	it('fires a hook passed to createVeneerWakePlugin', () => {
		const host = document.createElement('pre')
		const acquires = createRecorder<readonly [Event]>()
		const component = createVeneerWakePlugin({ on: { acquire: acquires.handler } }).create(
			host,
			new VeneerRegistry(document),
		)
		try {
			host.dispatchEvent(new Event(VENEER_WAKE_EVENTS.acquire))
			expect(acquires.count).toBe(1)
		} finally {
			component.destroy()
		}
	})

	it('replaces a markup-built autocomplete with explicit hooks and keeps the configured lifetime', () => {
		const fixture = renderListboxFixture()
		const automatic = createVeneerAutocompletePlugin().create(
			fixture.host,
			new VeneerRegistry(document),
		)
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerAutocomplete(fixture.host, { on: { select: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerAutocomplete)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			expect(createVeneerAutocomplete(fixture.host)).toBe(configured)
			expect(createVeneerAutocomplete(fixture.host, { on: { select: second.handler } })).toBe(
				configured,
			)
			fixture.host.dispatchEvent(new Event(VENEER_AUTOCOMPLETE_EVENTS.select))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
		expect(fixture.input.hasAttribute('role')).toBe(false)
		const replacement = createVeneerAutocomplete(fixture.host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
		fixture.root.remove()
	})

	it('replaces a markup-built palette with explicit hooks, keeps the configured lifetime, and refuses a host that is not a modal', () => {
		const fixture = renderPaletteFixture()
		const automatic = createVeneerPalettePlugin().create(fixture.host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerPalette(fixture.host, {
			shortcut: 'k',
			on: { select: first.handler },
		})
		const plain = document.createElement('div')
		plain.setAttribute('data-vn-palette', '')
		document.body.append(plain)
		try {
			expect(automatic.destroyed).toBe(true)
			expect(automatic.modal.isDisposed()).toBe(true)
			expect(configured).toBeInstanceOf(VeneerPalette)
			expect(configured.modal.isDisposed()).toBe(false)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			expect(createVeneerPalette(fixture.host)).toBe(configured)
			expect(createVeneerPalette(fixture.host, { on: { select: second.handler } })).toBe(configured)
			fixture.host.dispatchEvent(new Event(VENEER_PALETTE_EVENTS.select))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
			expect(() => createVeneerPalette(plain)).toThrow(
				expect.objectContaining({ code: 'PALETTE_MODAL' }),
			)
			expect(
				new VeneerRegistry(document).component(createBootstrapModalPlugin(), plain),
			).toBeUndefined()
		} finally {
			configured.destroy()
			plain.remove()
		}
		expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
		expect(fixture.input.hasAttribute('aria-keyshortcuts')).toBe(false)
		const replacement = createVeneerPalette(fixture.host, { shortcut: 'k' })
		expect(replacement).not.toBe(configured)
		replacement.destroy()
		fixture.root.remove()
	})

	it('replaces a markup-built combobox with explicit hooks and keeps the configured lifetime', () => {
		const fixture = renderComboboxFixture({ value: 'kiel' })
		const automatic = createVeneerComboboxPlugin().create(
			fixture.host,
			new VeneerRegistry(document),
		)
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerCombobox(fixture.host, { on: { select: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerCombobox)
			expect(fixture.host.querySelectorAll('output')).toHaveLength(1)
			expect(fixture.listbox.querySelectorAll('[data-vn-value="kiel"]')).toHaveLength(1)
			expect(createVeneerCombobox(fixture.host)).toBe(configured)
			expect(createVeneerCombobox(fixture.host, { on: { select: second.handler } })).toBe(
				configured,
			)
			fixture.host.dispatchEvent(new Event(VENEER_COMBOBOX_EVENTS.select))
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		expect(fixture.host.querySelectorAll('output')).toHaveLength(0)
		expect(fixture.listbox.children).toHaveLength(0)
		expect(fixture.control.value).toBe('kiel')
		const replacement = createVeneerCombobox(fixture.host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
		fixture.root.remove()
	})

	it('replaces a markup-built overflow with explicit hooks and keeps the configured lifetime', () => {
		const root = render(
			'<style>.factory-overflow-row{display:flex;flex-wrap:nowrap}.factory-overflow-item{display:block;box-sizing:border-box;width:80px;flex-shrink:0}.factory-overflow-more{display:block;box-sizing:border-box;width:70px;flex-shrink:0}</style>' +
				'<div style="width:250px"><nav class="nav nav-pills flex-nowrap factory-overflow-row" data-vn-overflow>' +
				'<a class="nav-link factory-overflow-item" href="#a">Alpha</a>' +
				'<a class="nav-link factory-overflow-item" href="#b">Beta</a>' +
				'<a class="nav-link factory-overflow-item" href="#c">Gamma</a>' +
				'<a class="nav-link factory-overflow-item" href="#d">Delta</a>' +
				'<div class="dropdown flex-shrink-0" data-vn-overflow-more hidden><button type="button" class="nav-link factory-overflow-more dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div>' +
				'</nav></div>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const automatic = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
		const first = createRecorder<readonly [Event]>()
		const second = createRecorder<readonly [Event]>()
		const configured = createVeneerOverflow(host, { on: { change: first.handler } })
		try {
			expect(automatic.destroyed).toBe(true)
			expect(configured).toBeInstanceOf(VeneerOverflow)
			expect(createVeneerOverflow(host)).toBe(configured)
			expect(createVeneerOverflow(host, { on: { change: second.handler } })).toBe(configured)
			expect(first.count).toBe(1)
			expect(second.count).toBe(0)
			host.dispatchEvent(new Event(VENEER_OVERFLOW_EVENTS.change))
			expect(first.count).toBe(2)
			expect(second.count).toBe(0)
		} finally {
			configured.destroy()
		}
		expect(host.querySelectorAll(':scope > a')).toHaveLength(4)
		const replacement = createVeneerOverflow(host)
		expect(replacement).not.toBe(configured)
		replacement.destroy()
		root.remove()
	})
})
