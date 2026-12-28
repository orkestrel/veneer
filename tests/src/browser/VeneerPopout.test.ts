import type { VeneerPopoutEventMap, VeneerPopoutInterface } from '@src/browser'
import {
	VeneerPopout,
	VeneerRegistry,
	createBootstrapModal,
	createVeneer,
	createVeneerConfirm,
	createVeneerConfirmPlugin,
	createVeneerPlayer,
	createVeneerPopout,
	createVeneerPopoutPlugin,
} from '@src/browser'
import { attempt } from '@orkestrel/contract'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { createKeyboardEvent, createPointerEvent, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { buildSilence, recordClip, renderAlone } from '../../setupBrowser.js'

const teardown = createTeardown()

describe('VeneerPopout', () => {
	afterEach(() => teardown.destroy())

	it('moves a video to the small window of the browser and back, and tells each move to its buttons one time', async () => {
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		const root = render(
			`<video id="camera" muted src="${clip}"></video><button commandfor="camera" command="--popout">Small window</button>`,
		)
		teardown.add(() => root.remove())
		const video = requireValue(root.querySelector('video'))
		const button = requireValue(root.querySelector('button'))
		const moves = createRecorder<readonly [Event]>()
		const popout = createVeneerPopout(video, {
			on: {
				enter: moves.handler,
				exit: moves.handler,
				change: moves.handler,
				error: moves.handler,
			},
		})
		teardown.add(() => popout.destroy())
		expect([popout.element, popout.active, popout.destroyed, button.hidden]).toStrictEqual([
			video,
			false,
			false,
			false,
		])
		await waitForCondition('the clip loads', () => video.readyState > 0)
		await userEvent.click(button)
		await waitForCondition('the video moves', () => popout.active)
		await waitForCondition('the button follows', () => button.ariaPressed === 'true')
		expect(document.pictureInPictureElement).toBe(video)
		await userEvent.click(button)
		await waitForCondition('the video returns', () => button.ariaPressed === 'false')
		expect(popout.active).toBe(false)
		expect(moves.calls.map(([{ type }]) => type)).toStrictEqual([
			'enter.vn.popout',
			'change.vn.popout',
			'exit.vn.popout',
			'change.vn.popout',
		])
		popout.destroy()
		expect([popout.destroyed, button.hasAttribute('aria-pressed')]).toStrictEqual([true, false])
	})

	it('keeps the video in its place when an enter handler prevents the move, and reports a move the browser refuses', async () => {
		const root = render('<video></video><button>Press</button>')
		teardown.add(() => root.remove())
		const errors = createRecorder<readonly [VeneerPopoutEventMap['error']]>()
		const popout = createVeneerPopout(requireValue(root.querySelector('video')), {
			on: { error: errors.handler },
		})
		teardown.add(() => popout.destroy())
		// A video without a file has nothing to show in a window.
		await userEvent.click(requireValue(root.querySelector('button')))
		await expect(popout.enter()).resolves.toBeUndefined()
		expect(errors.calls.map(([{ detail }]) => detail.error)).toStrictEqual([
			expect.objectContaining({ name: 'InvalidStateError' }),
		])
		popout.element.addEventListener('enter.vn.popout', (event) => event.preventDefault())
		await popout.enter()
		await popout.exit()
		expect([popout.active, errors.count]).toStrictEqual([false, 1])
	})

	it.each([
		{ left: 'leaves its window', removed: true, windows: 1 },
		{ left: 'stays in its window', removed: false, windows: 0 },
	])(
		'ends a controller whose video $left, where removed by the page is $removed',
		async ({ removed, windows }) => {
			const clip = await recordClip()
			teardown.add(() => URL.revokeObjectURL(clip))
			const root = render(
				`<video id="camera" muted src="${clip}"></video><button commandfor="camera" command="--popout">Small window</button>`,
			)
			teardown.add(() => root.remove())
			const video = requireValue(root.querySelector('video'))
			const popout = createVeneerPopout(video)
			teardown.add(() => popout.destroy())
			await waitForCondition('the clip loads', () => video.readyState > 0)
			await userEvent.click(requireValue(root.querySelector('button')))
			await waitForCondition('the video moves', () => popout.active)
			const departures = createRecorder<readonly [Event]>()
			video.addEventListener('leavepictureinpicture', departures.handler)
			popout.destroy()
			for (const part of removed ? [video] : []) part.remove()
			await waitForDelay(300)
			expect(departures.count).toBe(windows)
			for (const part of removed ? [] : [document]) await part.exitPictureInPicture()
		},
	)

	it('leaves no window where the controller ends and the page removes the video while the browser opens it', async () => {
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		const root = render(`<video muted src="${clip}"></video><button>Press</button>`)
		teardown.add(() => root.remove())
		const video = requireValue(root.querySelector('video'))
		const popout = createVeneerPopout(video)
		teardown.add(() => popout.destroy())
		await waitForCondition('the clip loads', () => video.readyState > 0)
		const moves = createRecorder<readonly [Event]>()
		for (const name of ['enterpictureinpicture', 'leavepictureinpicture'])
			video.addEventListener(name, moves.handler)
		const button = requireValue(root.querySelector('button'))
		button.addEventListener('click', () => {
			void popout.enter()
			popout.destroy()
			setTimeout(() => video.remove())
		})
		await userEvent.click(button)
		await waitForDelay(500)
		expect(moves.calls.map(([{ type }]) => type)).toStrictEqual([
			'enterpictureinpicture',
			'leavepictureinpicture',
		])
	})

	it('refuses an option of another name or form with POPOUT_OPTIONS', () => {
		const host = document.createElement('div')
		for (const options of [{ on: 'enter' }, { hooks: {} }])
			expect(
				attempt(() => Reflect.apply(createVeneerPopout, undefined, [host, options])),
			).toMatchObject({ success: false, error: { code: 'POPOUT_OPTIONS' } })
	})

	it('hides its buttons where the page offers no small window, says so when a script asks, and shows them again after its teardown', async () => {
		const root = render(
			'<section id="panel">Northline Freight<button commandfor="panel" command="--popout">Small window</button></section><video id="kept" disablepictureinpicture></video><button commandfor="kept" command="--popout">Small window</button>',
		)
		teardown.add(() => root.remove())
		const buttons = [...root.querySelectorAll('button')]
		const errors = createRecorder<readonly [VeneerPopoutEventMap['error']]>()
		const popouts = [
			requireValue(root.querySelector('section')),
			requireValue(root.querySelector('video')),
		].map((host) => createVeneerPopout(host, { on: { error: errors.handler } }))
		teardown.add(() => popouts.forEach((popout) => popout.destroy()))
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([true, true])
		await Promise.all(popouts.map((popout) => popout.enter()))
		expect(errors.calls.map(([{ detail }]) => detail.error)).toStrictEqual([
			expect.objectContaining({ name: 'NotSupportedError' }),
			expect.objectContaining({ name: 'NotSupportedError' }),
		])
		for (const popout of popouts) popout.destroy()
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([false, false])
	})

	it('moves a host of a page that stands in no frame with its sheets, its drawings, and its focus, holds its place, and brings it back', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root, view } = renderAlone(
			`<style>.probe-panel { color: rgb(1, 2, 3) }</style><svg><symbol id="probe-glyph" viewBox="0 0 16 16"><path d="M0 0h16v16z"/></symbol></svg><section id="probe-panel" class="probe-panel"><audio loop src="${buildSilence(20)}"></audio><input type="range" aria-label="Time"><button commandfor="probe-panel" command="--popout"><svg><use href="#probe-glyph"/></svg></button></section><p>After</p>`,
		)
		teardown.add(() => root.remove())
		const home = view.document
		const adopted = new (requireValue(home.defaultView).CSSStyleSheet)({ media: 'all' })
		adopted.replaceSync('.probe-panel { padding-top: 7px }')
		home.adoptedStyleSheets = [adopted]
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button'))
		const media = requireValue(root.querySelector('audio'))
		const states = createRecorder<readonly [VeneerPopoutEventMap['change']]>()
		const popout = createVeneerPopout(host, { on: { change: states.handler } })
		teardown.add(() => popout.destroy())
		const player = createVeneerPlayer(host)
		teardown.add(() => player.destroy())
		teardown.add(() => home.documentElement.removeAttribute('data-bs-theme'))
		expect(button.hidden).toBe(false)
		await userEvent.click(requireValue(press.querySelector('button')))
		await player.play()
		media.currentTime = 8
		await waitForCondition('the sound runs', () => media.currentTime > 8)
		const { height } = host.getBoundingClientRect()
		button.focus()
		button.click()
		await waitForCondition('the host moves', () => popout.active)
		await waitForCondition('the button follows', () => button.ariaPressed === 'true')
		const small = host.ownerDocument
		expect(small).not.toBe(home)
		expect(small.activeElement).toBe(button)
		expect(small.defaultView?.getComputedStyle(host).color).toBe('rgb(1, 2, 3)')
		expect(small.defaultView?.getComputedStyle(host).paddingTop).toBe('7px')
		expect(small.getElementById('probe-glyph')).not.toBeNull()
		const place = requireValue(root.querySelector('.probe-panel'))
		expect([place.ariaHidden, place.getBoundingClientRect().height]).toStrictEqual(['true', height])
		home.documentElement.setAttribute('data-bs-theme', 'dark')
		await waitForCondition(
			'the small window takes the color mode',
			() => small.documentElement.getAttribute('data-bs-theme') === 'dark',
		)
		await waitForDelay(100)
		// The sound plays on from where it stood.
		expect([media.paused, Math.floor(media.currentTime)]).toStrictEqual([false, 8])
		button.click()
		await waitForCondition('the host returns', () => !popout.active)
		await waitForCondition('the button follows', () => button.ariaPressed === 'false')
		await waitForDelay(100)
		expect([media.paused, Math.floor(media.currentTime)]).toStrictEqual([false, 8])
		expect([root.contains(host), place.isConnected, home.activeElement]).toStrictEqual([
			true,
			false,
			button,
		])
		expect(host.nextElementSibling?.textContent).toBe('After')
		expect(states.calls.map(([{ detail }]) => detail)).toStrictEqual([
			{ active: true },
			{ active: false },
		])
	})

	it('brings the host back when a person closes the window, and at its teardown', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone('<section>Northline Freight</section>')
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const states = createRecorder<readonly [VeneerPopoutEventMap['change']]>()
		const popout = createVeneerPopout(host, { on: { change: states.handler } })
		teardown.add(() => popout.destroy())
		await userEvent.click(requireValue(press.querySelector('button')))
		// A second call joins the move that runs.
		await Promise.all([popout.enter(), popout.toggle()])
		expect(popout.active).toBe(true)
		host.ownerDocument.defaultView?.close()
		await waitForCondition('the host returns', () => root.contains(host))
		expect([popout.active, states.count]).toStrictEqual([false, 2])
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.toggle()
		expect(root.contains(host)).toBe(false)
		popout.destroy()
		expect([root.contains(host), root.childElementCount, states.count]).toStrictEqual([true, 1, 3])
		await popout.enter()
		expect(root.contains(host)).toBe(true)
	})

	it.each<readonly [name: string, execute: (popout: VeneerPopoutInterface) => unknown]>([
		['exit()', (popout) => popout.exit()],
		['destroy()', (popout) => popout.destroy()],
		['a closed window', ({ element }) => element.ownerDocument.defaultView?.close()],
	])(
		'returns the host to the document of the page through %s where the page dropped its place',
		async (_name, execute) => {
			const press = render('<button>Press</button>')
			teardown.add(() => press.remove())
			const { root, view } = renderAlone(
				'<section id="lost">Northline Freight</section><button commandfor="lost" command="--popout">Small window</button>',
			)
			teardown.add(() => root.remove())
			const button = requireValue(root.querySelector('button'))
			const popout = createVeneerPopout(requireValue(root.querySelector('section')))
			teardown.add(() => popout.destroy())
			await userEvent.click(requireValue(press.querySelector('button')))
			await popout.enter()
			expect(popout.active).toBe(true)
			requireValue(root.querySelector('div')).remove()
			await execute(popout)
			await waitForCondition('the host leaves the window', () => !popout.active)
			expect([popout.element.ownerDocument === view.document, popout.element.isConnected]).toEqual([
				true,
				false,
			])
			expect(button.ariaPressed === 'true').toBe(false)
		},
	)

	it('moves the host there and back by a button that stays in the page', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone(
			'<section id="dock">Northline Freight</section><button commandfor="dock" command="--popout">Small window</button><div role="listbox"><button role="option" commandfor="dock" command="--popout">Dock</button></div>',
		)
		teardown.add(() => root.remove())
		const [button, option] = root.querySelectorAll('button')
		const bound = requireValue(button)
		const choice = requireValue(option)
		const host = requireValue(root.querySelector('section'))
		const moves = createRecorder<readonly [Event]>()
		const popout = createVeneerPopout(host, {
			on: {
				enter: moves.handler,
				exit: moves.handler,
				change: moves.handler,
				error: moves.handler,
			},
		})
		teardown.add(() => popout.destroy())
		for (const control of [bound, choice]) {
			moves.clear()
			await userEvent.click(requireValue(press.querySelector('button')))
			control.click()
			await waitForCondition('the host moves', () => popout.active)
			expect([bound.ariaPressed, bound.classList.contains('active')]).toStrictEqual(['true', true])
			expect(choice.hasAttribute('aria-pressed')).toBe(false)
			control.setAttribute('aria-disabled', 'true')
			control.click()
			await waitForDelay(50)
			expect(popout.active).toBe(true)
			control.removeAttribute('aria-disabled')
			control.click()
			await waitForDelay(50)
			expect([root.contains(host), bound.ariaPressed]).toStrictEqual([true, 'false'])
			expect(moves.calls.map(([{ type }]) => type)).toStrictEqual([
				'enter.vn.popout',
				'change.vn.popout',
				'exit.vn.popout',
				'change.vn.popout',
			])
		}
		popout.destroy()
		bound.click()
		await waitForDelay(50)
		expect([root.contains(host), bound.hasAttribute('aria-pressed')]).toStrictEqual([true, false])
	})

	it('leaves a press to the page where the page prevents it or gives the button another host', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone(
			'<section id="held">Northline Freight</section><button commandfor="held" command="--popout">Small window</button>',
		)
		teardown.add(() => root.remove())
		const button = requireValue(root.querySelector('button'))
		button.addEventListener('click', (event) => event.preventDefault(), { once: true })
		const popout = createVeneerPopout(requireValue(root.querySelector('section')))
		teardown.add(() => popout.destroy())
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.enter()
		button.click()
		expect(popout.active).toBe(true)
		const other = render('<section id="other">Yard</section>')
		teardown.add(() => other.remove())
		root.append(other)
		button.setAttribute('commandfor', 'other')
		button.click()
		await waitForDelay(50)
		expect(popout.active).toBe(true)
	})

	it('keeps a window that opens straight after the last one closed', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone('<section>Northline Freight</section>')
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const states = createRecorder<readonly [VeneerPopoutEventMap['change']]>()
		const popout = createVeneerPopout(host, { on: { change: states.handler } })
		teardown.add(() => popout.destroy())
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.enter()
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.exit()
		await popout.enter()
		// A close reports a task later, and the browser drops the report of a window that the next one replaces.
		await waitForDelay(100)
		expect([popout.active, states.count]).toStrictEqual([true, 3])
	})

	it('boots from its button alone, and creates the controller of a host added later at its first press', async () => {
		const root = render(
			'<video id="first"></video><button commandfor="first" command="--popout">Small window</button>',
		)
		teardown.add(() => root.remove())
		const hooks = createRecorder<readonly [Event]>()
		const plugin = createVeneerPopoutPlugin({ on: { enter: hooks.handler } })
		const registry = new VeneerRegistry(document)
		const scope = createVeneer(root, { plugins: [plugin] })
		teardown.add(() => scope.destroy())
		const first = requireValue(root.querySelector('video'))
		const component = requireValue(registry.component(plugin, first))
		expect(component).toBeInstanceOf(VeneerPopout)
		expect(createVeneerPopout(first)).toBe(component)
		const later = document.createElement('video')
		later.id = 'later'
		const button = document.createElement('button')
		button.setAttribute('commandfor', 'later')
		button.setAttribute('command', '--popout')
		button.textContent = 'Later'
		root.append(later, button)
		expect(registry.component(plugin, later)).toBeUndefined()
		await userEvent.click(button)
		expect(registry.component(plugin, later)).toBeInstanceOf(VeneerPopout)
		expect(hooks.calls.map(([{ target }]) => target)).toStrictEqual([later])
	})

	it('joins a call that an enter handler makes, so one window opens and no error follows', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone('<section>Northline Freight</section>')
		teardown.add(() => root.remove())
		const moves = createRecorder<readonly [Event]>()
		const popout = createVeneerPopout(requireValue(root.querySelector('section')), {
			on: { enter: moves.handler, change: moves.handler, error: moves.handler },
		})
		teardown.add(() => popout.destroy())
		popout.element.addEventListener('enter.vn.popout', () => void popout.enter())
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.enter()
		expect([popout.active, moves.calls.map(([{ type }]) => type)]).toStrictEqual([
			true,
			['enter.vn.popout', 'change.vn.popout'],
		])
	})

	it('runs an exit that a change listener asks for, and an entry that an error listener asks for again', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone('<section>Northline Freight</section>')
		teardown.add(() => root.remove())
		const changes = createRecorder<readonly [VeneerPopoutEventMap['change']]>()
		const popout = createVeneerPopout(requireValue(root.querySelector('section')), {
			on: { change: changes.handler },
		})
		teardown.add(() => popout.destroy())
		popout.element.addEventListener('change.vn.popout', () => void popout.exit(), { once: true })
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.enter()
		await waitForCondition('the host returns', () => changes.count === 2)
		expect([popout.active, changes.calls.map(([{ detail }]) => detail.active)]).toStrictEqual([
			false,
			[true, false],
		])
		const errors = createRecorder<readonly [Event]>()
		const refused = createVeneerPopout(document.createElement('video'), {
			on: { error: errors.handler },
		})
		teardown.add(() => refused.destroy())
		refused.element.addEventListener('error.vn.popout', () => void refused.enter(), { once: true })
		await refused.enter()
		await waitForCondition('the second entry reports', () => errors.count === 2)
		expect(refused.active).toBe(false)
	})

	it('projects a video that already stands in the small window onto its buttons when a replacement controller is built', async () => {
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		const root = render(
			`<div><video id="floating" muted src="${clip}"></video><button commandfor="floating" command="--popout" aria-pressed="false">Small window</button></div>`,
		)
		teardown.add(() => root.remove())
		const video = requireValue(root.querySelector('video'))
		const button = requireValue(root.querySelector('button'))
		const plugin = createVeneerPopoutPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		teardown.add(() => scope.destroy())
		await waitForCondition('the clip loads', () => video.readyState > 0)
		await userEvent.click(button)
		await waitForCondition('the video moves', () => button.ariaPressed === 'true')
		const first = new VeneerRegistry(document).component(plugin, video)
		const changes = createRecorder<readonly [Event]>()
		const replacement = createVeneerPopout(video, { on: { change: changes.handler } })
		teardown.add(() => replacement.destroy())
		expect(replacement).not.toBe(first)
		expect([
			replacement.active,
			button.ariaPressed,
			button.classList.contains('active'),
			changes.count,
		]).toStrictEqual([true, 'true', true, 0])
		await replacement.exit()
		expect([button.ariaPressed, button.classList.contains('active')]).toStrictEqual([
			'false',
			false,
		])
	})

	it.each<
		readonly [name: string, capture: boolean, execute: (button: HTMLButtonElement) => unknown]
	>([
		[
			'a pointer',
			true,
			(button) => {
				button.dispatchEvent(createPointerEvent('pointerdown'))
				button.click()
			},
		],
		[
			'a key',
			true,
			(button) => {
				button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
				button.click()
			},
		],
		['a script', false, (button) => button.click()],
	])(
		'keeps the two presses of a confirm button in the small window and back in the page by %s',
		async (_name, capture, execute) => {
			const press = render('<button>Press</button>')
			teardown.add(() => press.remove())
			const { root } = renderAlone(
				'<section><button type="button" class="btn btn-body" data-vn-confirm>Delete</button></section>',
			)
			teardown.add(() => root.remove())
			const host = requireValue(root.querySelector('section'))
			const button = requireValue(root.querySelector('button'))
			const acts = createRecorder<readonly [Event]>()
			host.addEventListener('click', acts.handler, { capture })
			const popout = createVeneerPopout(host)
			teardown.add(() => popout.destroy())
			const confirm = createVeneerConfirm(button, { duration: 0 })
			teardown.add(() => confirm.destroy())
			await userEvent.click(requireValue(press.querySelector('button')))
			for (const active of [true, false]) {
				acts.clear()
				await popout.toggle()
				expect(popout.active).toBe(active)
				execute(button)
				expect([acts.count, confirm.armed, button.textContent]).toStrictEqual([0, true, ' Confirm'])
				expect(button.querySelector('svg')?.ownerDocument).toBe(host.ownerDocument)
				button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
				expect([acts.count, confirm.armed, button.textContent]).toStrictEqual([0, false, 'Delete'])
				execute(button)
				execute(button)
				expect([acts.count, confirm.armed, button.textContent]).toStrictEqual([1, false, 'Delete'])
			}
		},
	)

	it.each<
		readonly [
			name: string,
			early: string,
			late: string,
			adopt: (button: HTMLButtonElement) => unknown,
		]
	>([
		['the plugin adopts before the move', '<button data-vn-confirm>Delete</button>', '', () => {}],
		[
			'the page rendered in the window and passed to the factory',
			'',
			'<button data-vn-confirm>Delete</button>',
			(button) => createVeneerConfirm(button),
		],
	])(
		'holds back the first press of a confirm button that %s, there and back in the page',
		async (_name, early, late, adopt) => {
			const press = render('<button>Press</button>')
			teardown.add(() => press.remove())
			const { root } = renderAlone(
				'<section id="rows"><p>Manifests</p></section><button commandfor="rows" command="--popout">Small window</button>',
			)
			teardown.add(() => root.remove())
			const host = requireValue(root.querySelector('section'))
			const opener = requireValue(root.querySelector('button'))
			const scope = createVeneer(root, {
				plugins: [createVeneerPopoutPlugin(), createVeneerConfirmPlugin()],
			})
			teardown.add(() => scope.destroy())
			const acts = createRecorder<readonly [Event]>()
			host.addEventListener('click', acts.handler)
			// The scope booted before these rows, and no pointer, focus, or key reaches them.
			host.insertAdjacentHTML('beforeend', early)
			await userEvent.click(requireValue(press.querySelector('button')))
			opener.click()
			await waitForCondition('the host moves', () => host.ownerDocument !== root.ownerDocument)
			host.insertAdjacentHTML('beforeend', late)
			const button = requireValue(host.querySelector('button'))
			adopt(button)
			for (const away of [true, false]) {
				acts.clear()
				expect(root.contains(host)).toBe(!away)
				button.click()
				expect([acts.count, button.textContent]).toStrictEqual([0, ' Confirm'])
				button.click()
				expect([acts.count, button.textContent]).toStrictEqual([1, 'Delete'])
				for (const control of away ? [opener] : []) control.click()
				await waitForCondition('the host returns', () => root.contains(host))
			}
		},
	)

	it('leaves a later confirm button of a scope inside the host to the factory, whose gate holds in the small window', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone('<section><div></div></section>')
		teardown.add(() => root.remove())
		const list = requireValue(root.querySelector('div'))
		const popout = createVeneerPopout(requireValue(root.querySelector('section')))
		teardown.add(() => popout.destroy())
		const scope = createVeneer(list, { plugins: [createVeneerConfirmPlugin()] })
		teardown.add(() => scope.destroy())
		const acts = createRecorder<readonly [Event]>()
		list.addEventListener('click', acts.handler)
		// The scope booted before these rows, and `enter.vn.popout` fires outside its root.
		list.innerHTML =
			'<button data-vn-confirm>Delete</button><button data-vn-confirm>Remove</button>'
		const [built, bare] = list.querySelectorAll('button')
		createVeneerConfirm(requireValue(built))
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.toggle()
		expect(root.contains(list)).toBe(false)
		requireValue(built).click()
		expect([acts.count, requireValue(built).textContent]).toStrictEqual([0, ' Confirm'])
		requireValue(bare).click()
		expect([acts.count, requireValue(bare).textContent]).toStrictEqual([1, 'Remove'])
	})

	it('keeps the guard of a dialog in the small window and back in the page before any press of its button', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone(
			'<section><div class="modal" tabindex="-1"><div class="modal-dialog"><button type="button" data-bs-dismiss="modal" data-vn-confirm-guarded>Discard</button></div></div></section>',
		)
		teardown.add(() => root.remove())
		const button = requireValue(root.querySelector('button'))
		const popout = createVeneerPopout(requireValue(root.querySelector('section')))
		teardown.add(() => popout.destroy())
		const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('.modal')), {
			backdrop: false,
		})
		teardown.add(() => modal.dispose())
		const confirm = createVeneerConfirm(button, { duration: 0 })
		teardown.add(() => confirm.destroy())
		modal.show()
		await waitForCondition('the dialog opens', () => modal.phase === 'shown')
		await userEvent.click(requireValue(press.querySelector('button')))
		for (const active of [true, false]) {
			await popout.toggle()
			expect(popout.active).toBe(active)
			modal.hide()
			expect([confirm.armed, modal.isShown()]).toStrictEqual([true, true])
			button.click()
			expect(confirm.armed).toBe(false)
		}
	})
})
