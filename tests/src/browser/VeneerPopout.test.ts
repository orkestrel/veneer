import type { VeneerPopoutEventMap, VeneerPopoutInterface } from '@src/browser'
import {
	VeneerPopout,
	VeneerRegistry,
	createBootstrapModal,
	createBootstrapPlugins,
	createVeneer,
	createVeneerAutocompletePlugin,
	createVeneerConfirm,
	createVeneerConfirmPlugin,
	createVeneerCopierPlugin,
	createVeneerDragPlugin,
	createVeneerFollowPlugin,
	createVeneerFullscreenPlugin,
	createVeneerModePlugin,
	createVeneerPlayer,
	createVeneerPopout,
	createVeneerPopoutPlugin,
	createVeneerWakePlugin,
} from '@src/browser'
import { attempt, isArray, isRecord, isString } from '@orkestrel/contract'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import {
	createKeyboardEvent,
	createPointerEvent,
	readProtocolNode,
	render,
	sendProtocol,
} from '@orkestrel/test/browser'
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
		// The browser closes the window of a video by the same call for a page and for a person.
		moves.clear()
		await userEvent.click(button)
		await waitForCondition('the video moves again', () => button.ariaPressed === 'true')
		await document.exitPictureInPicture()
		await waitForCondition('the button follows the close', () => button.ariaPressed === 'false')
		expect(moves.calls.map(([{ type }]) => type)).toStrictEqual([
			'enter.vn.popout',
			'change.vn.popout',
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

	it('tells of a move before and after it, and keeps the host where a handler prevents the move out or back', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone(
			'<section id="berth">Northline Freight</section><button commandfor="berth" command="--popout" aria-pressed="mixed">Small window</button>',
		)
		teardown.add(() => root.remove())
		const button = requireValue(root.querySelector('button'))
		const host = requireValue(root.querySelector('section'))
		const seen = createRecorder<readonly [name: string, active: boolean]>()
		const popout = createVeneerPopout(host)
		teardown.add(() => popout.destroy())
		for (const name of ['enter.vn.popout', 'exit.vn.popout', 'change.vn.popout', 'error.vn.popout'])
			host.addEventListener(name, () => seen.handler(name, popout.active))
		await userEvent.click(requireValue(press.querySelector('button')))
		host.addEventListener('enter.vn.popout', (event) => event.preventDefault(), { once: true })
		await popout.enter()
		expect([popout.active, root.contains(host)]).toStrictEqual([false, true])
		await popout.enter()
		expect([popout.active, root.contains(host)]).toStrictEqual([true, false])
		host.addEventListener('exit.vn.popout', (event) => event.preventDefault(), { once: true })
		await popout.exit()
		expect([popout.active, root.contains(host)]).toStrictEqual([true, false])
		expect(button.ariaPressed).toBe('true')
		popout.hold.release()
		expect([button.ariaPressed, button.classList.contains('active')]).toStrictEqual([
			'mixed',
			false,
		])
		await popout.exit()
		expect([popout.active, root.contains(host)]).toStrictEqual([false, true])
		expect(seen.calls).toStrictEqual([
			['enter.vn.popout', false],
			['enter.vn.popout', false],
			['change.vn.popout', true],
			['exit.vn.popout', true],
			['exit.vn.popout', true],
			['change.vn.popout', false],
		])
	})

	it('reports a move that the browser refuses without a press, without a file, and without a window, and rejects no call', async () => {
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		const root = render(
			`<video muted src="${clip}"></video><video></video><video disablepictureinpicture></video><button>Press</button>`,
		)
		teardown.add(() => root.remove())
		const button = requireValue(root.querySelector('button'))
		const errors = createRecorder<readonly [VeneerPopoutEventMap['error']]>()
		const moves = createRecorder<readonly [string]>()
		const popouts = Array.from(root.querySelectorAll('video'), (host) =>
			createVeneerPopout(host, {
				on: {
					enter: ({ type }) => moves.handler(type),
					exit: ({ type }) => moves.handler(type),
					change: ({ type }) => moves.handler(type),
					error: (event) => {
						moves.handler(event.type)
						errors.handler(event)
					},
				},
			}),
		)
		teardown.add(() => popouts.forEach((popout) => popout.destroy()))
		const popout = requireValue(popouts[0])
		await waitForCondition('the clip loads', () => root.querySelector('video')?.readyState !== 0)
		await waitForCondition('the last press ends', () => !navigator.userActivation.isActive, {
			budget: 10_000,
		})
		await expect(popout.enter()).resolves.toBeUndefined()
		for (const refused of popouts.slice(1)) {
			await userEvent.click(button)
			await expect(refused.enter()).resolves.toBeUndefined()
			await expect(refused.exit()).resolves.toBeUndefined()
		}
		expect(errors.calls.map(([{ detail }]) => detail.error)).toStrictEqual([
			expect.objectContaining({ name: 'NotAllowedError' }),
			expect.objectContaining({ name: 'InvalidStateError' }),
			expect.objectContaining({ name: 'NotSupportedError' }),
		])
		await expect(popout.enter()).resolves.toBeUndefined()
		expect(popout.active).toBe(true)
		await expect(popout.exit()).resolves.toBeUndefined()
		expect([popout.active, errors.count]).toStrictEqual([false, 3])
		expect(moves.calls.map(([type]) => type)).toStrictEqual([
			...['enter.vn.popout', 'error.vn.popout'],
			...['enter.vn.popout', 'error.vn.popout'],
			...['enter.vn.popout', 'error.vn.popout'],
			...['enter.vn.popout', 'change.vn.popout', 'exit.vn.popout', 'change.vn.popout'],
		])
	})

	it('leaves the scope of the page without a press in the small window, on each part that a plugin serves by its press', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone(
			`<section id="berth">
				<button data-bs-toggle="collapse" data-bs-target="#stops">Stops</button>
				<div class="alert"><button data-bs-dismiss="alert">Close</button></div>
				<button data-bs-target="#photos" data-bs-slide="next">Next</button>
				<button data-bs-target="#photos" data-bs-slide-to="1">Second</button>
				<ul id="loads" data-vn-drag><li aria-label="Load 1"><button command="--next" commandfor="loads">Later</button></li><li>Load 2</li></ul>
				<button command="--clear" commandfor="port">Clear</button>
				<button command="--copy" commandfor="stops">Copy</button>
				<button command="--fullscreen" commandfor="berth">Fill</button>
				<button command="--mode" commandfor="berth" value="dark">Dark</button>
				<button command="--mode" commandfor="berth" value="light">Light</button>
				<button command="--wake" commandfor="berth">Wake</button>
				<button command="--follow" commandfor="log">Jump</button>
				<p class="collapse" id="stops">Rotterdam</p>
				<div class="carousel" id="photos"><div class="carousel-inner"><p class="carousel-item active">Dock 4</p><p class="carousel-item">Dock 5</p></div></div>
				<input id="port" type="text">
				<div id="log" tabindex="0" data-vn-follow><p data-vn-follow-end>Sealed</p></div>
			</section>`,
		)
		teardown.add(() => root.remove())
		const scope = createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createVeneerAutocompletePlugin(),
				createVeneerCopierPlugin(),
				createVeneerDragPlugin(),
				createVeneerFollowPlugin(),
				createVeneerFullscreenPlugin(),
				createVeneerModePlugin(),
				createVeneerWakePlugin(),
			],
		})
		teardown.add(() => scope.destroy())
		const host = requireValue(root.querySelector('section'))
		const log = requireValue(host.querySelector<HTMLElement>('#log'))
		const heard = createRecorder<readonly [string]>()
		const answers = [
			'show.bs.collapse',
			'close.bs.alert',
			'slide.bs.carousel',
			'slide.bs.carousel',
			'start.vn.drag',
			'input',
			'copy.vn.copier',
			'enter.vn.fullscreen',
			'change.vn.mode',
			'change.vn.mode',
			'acquire.vn.wake',
		]
		for (const name of new Set(answers))
			host.addEventListener(name, (event) => {
				event.preventDefault()
				heard.handler(event.type)
			})
		const popout = createVeneerPopout(host)
		teardown.add(() => popout.destroy())
		for (const active of [false, true, false]) {
			for (const move of active === popout.active ? [] : [popout]) {
				await userEvent.click(requireValue(press.querySelector('button')))
				await move.toggle()
			}
			expect(popout.active).toBe(active)
			heard.clear()
			log.blur()
			for (const button of host.querySelectorAll('button')) button.click()
			await waitForDelay(50)
			expect(heard.calls.map(([name]) => name)).toStrictEqual(active ? [] : answers)
			// The press on Jump puts the focus on the log.
			expect(log.ownerDocument.activeElement === log).toBe(!active)
		}
	})

	it('hides the button that the page adds later where its host starts again', () => {
		// This page stands in a frame, so it offers no small window to a section.
		const root = render('<section id="yard"></section><section id="gate"></section>')
		teardown.add(() => root.remove())
		const plugin = createVeneerPopoutPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		teardown.add(() => scope.destroy())
		const buttons = ['yard', 'gate', 'yard'].map((name) => {
			const button = document.createElement('button')
			button.setAttribute('command', '--popout')
			button.setAttribute('commandfor', name)
			return button
		})
		const [first, other, later] = buttons
		root.append(requireValue(first))
		scope.start(root)
		root.append(requireValue(other), requireValue(later))
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([true, false, false])
		scope.start(root)
		expect(createVeneerPopout(requireValue(root.querySelector('section'))).active).toBe(false)
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([true, true, false])
		createVeneerPopout(requireValue(root.querySelector('section'))).destroy()
		scope.start(root)
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([true, true, true])
	})

	it('copies the symbol of each icon that the host holds at the move, a hidden one included, and of none that it takes later', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const symbols = ['shown', 'hidden', 'later'].map(
			(name) => `<symbol id="glyph-${name}" viewBox="0 0 16 16"><path d="M0 0h16v16z"/></symbol>`,
		)
		const { root } = renderAlone(
			`<svg>${symbols.join('')}</svg><section><svg width="16" height="16"><use href="#glyph-shown"/></svg><svg width="16" height="16" class="d-none" style="display: none"><use href="#glyph-hidden"/></svg></section>`,
		)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const popout = createVeneerPopout(host)
		teardown.add(() => popout.destroy())
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.enter()
		const [shown, waiting] = host.querySelectorAll('svg')
		requireValue(waiting).style.display = ''
		const later = requireValue(shown).cloneNode(true)
		host.append(later)
		requireValue(host.querySelector('svg:last-child use')).setAttribute('href', '#glyph-later')
		const drawn = Array.from(host.querySelectorAll('use'), (use) => use.getBBox().width)
		expect([popout.active, drawn]).toStrictEqual([true, [16, 16, 0]])
	})

	it('pauses no exclusive player of the page by a start in the small window, which the play event of that player tells', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		// The browser starts a muted video in a window that took no press yet, and no sound.
		const { root } = renderAlone(
			`<section>Yard camera<video muted loop src="${clip}"></video></section><section data-vn-player-exclusive><audio src="${buildSilence(21)}"></audio></section>`,
		)
		teardown.add(() => root.remove())
		const [host, other] = root.querySelectorAll('section')
		const player = createVeneerPlayer(requireValue(host))
		const left = createVeneerPlayer(requireValue(other))
		const popout = createVeneerPopout(requireValue(host))
		teardown.add(() => player.destroy())
		teardown.add(() => left.destroy())
		teardown.add(() => popout.destroy())
		await userEvent.click(requireValue(press.querySelector('button')))
		await left.play()
		await popout.enter()
		await player.play()
		await waitForDelay(50)
		expect([popout.active, player.active, left.active]).toStrictEqual([true, true, true])
		player.pause()
		player.element.addEventListener('play.vn.player', () => left.pause())
		await player.play()
		await waitForCondition('the player of the page gives way', () => !left.active)
		expect(player.active).toBe(true)
		player.pause()
	})

	it.each(['the host', 'an element around the host'])(
		'gates each confirm button in the host before the move from a scope at %s, and none that the page renders after enter',
		async (place) => {
			const press = render('<button>Press</button>')
			teardown.add(() => press.remove())
			const { root } = renderAlone('<section><p>Manifests</p></section>')
			teardown.add(() => root.remove())
			const host = requireValue(root.querySelector('section'))
			const scope = createVeneer(place === 'the host' ? host : root, {
				plugins: [createVeneerConfirmPlugin()],
			})
			teardown.add(() => scope.destroy())
			const popout = createVeneerPopout(host)
			teardown.add(() => popout.destroy())
			const buttons = ['Earlier', 'During', 'Open'].map((name) => {
				const button = document.createElement('button')
				button.setAttribute('data-vn-confirm', '')
				button.textContent = name
				return button
			})
			const [earlier, during, open] = buttons
			host.append(requireValue(earlier))
			await userEvent.click(requireValue(press.querySelector('button')))
			host.addEventListener('enter.vn.popout', () => host.append(requireValue(during)), {
				once: true,
			})
			await popout.enter()
			host.append(requireValue(open))
			expect(popout.active).toBe(true)
			const acts = createRecorder<readonly [Event]>()
			host.addEventListener('click', acts.handler)
			for (const button of buttons) button.click()
			expect(acts.calls.map(([{ target }]) => target)).toStrictEqual([during, open])
			requireValue(earlier).click()
			expect(acts.count).toBe(3)
		},
	)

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

	it('settles an exit that meets a close of the window by another hand, and moves the video again after it', async () => {
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		const root = render(
			`<video id="camera" muted src="${clip}"></video><button commandfor="camera" command="--popout">Small window</button>`,
		)
		teardown.add(() => root.remove())
		const video = requireValue(root.querySelector('video'))
		const button = requireValue(root.querySelector('button'))
		const errors = createRecorder<readonly [Event]>()
		const popout = createVeneerPopout(video, { on: { error: errors.handler } })
		teardown.add(() => popout.destroy())
		await waitForCondition('the clip loads', () => video.readyState > 0)
		await userEvent.click(button)
		await waitForCondition('the video moves', () => popout.active)
		void document.exitPictureInPicture()
		const settled = createRecorder<readonly [void]>()
		void popout.exit().then(settled.handler)
		await waitForCondition('the exit settles', () => settled.count === 1)
		expect([popout.active, errors.count]).toStrictEqual([false, 0])
		await userEvent.click(button)
		await waitForCondition('the video moves again', () => popout.active)
		await userEvent.click(button)
		await waitForCondition('the video returns again', () => !popout.active)
	})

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
		await waitForCondition('the window closes', () => moves.count === 2, { budget: 10_000 })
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
			'<section id="panel">Northline Freight<button commandfor="panel" command="--popout">Small window</button></section><video id="kept" disablepictureinpicture></video><button commandfor="kept" command="--popout">Small window</button><div role="listbox"><button role="option" commandfor="kept" command="--popout">Dock</button></div>',
		)
		teardown.add(() => root.remove())
		const [option, ...buttons] = [...root.querySelectorAll('button')].toReversed()
		const errors = createRecorder<readonly [VeneerPopoutEventMap['error']]>()
		const popouts = [
			requireValue(root.querySelector('section')),
			requireValue(root.querySelector('video')),
		].map((host) => createVeneerPopout(host, { on: { error: errors.handler } }))
		teardown.add(() => popouts.forEach((popout) => popout.destroy()))
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([true, true])
		expect(option?.hidden).toBe(false)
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
		const exits = createRecorder<readonly [Event]>()
		const popout = createVeneerPopout(host, {
			on: { change: states.handler, exit: exits.handler },
		})
		teardown.add(() => popout.destroy())
		await userEvent.click(requireValue(press.querySelector('button')))
		// A second call joins the move that runs.
		await Promise.all([popout.enter(), popout.toggle()])
		expect(popout.active).toBe(true)
		host.ownerDocument.defaultView?.close()
		await waitForCondition('the host returns', () => root.contains(host))
		expect([popout.active, states.count, exits.count]).toStrictEqual([false, 2, 0])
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
		// The call moves the host as each button does, with the same events.
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.enter()
		await popout.exit()
		const called = moves.calls.map(([{ type }]) => type)
		moves.clear()
		await userEvent.click(requireValue(press.querySelector('button')))
		await popout.toggle()
		await popout.toggle()
		expect(moves.calls.map(([{ type }]) => type)).toStrictEqual(called)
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
			expect(moves.calls.map(([{ type }]) => type)).toStrictEqual(called)
			expect(called).toStrictEqual([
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

	it.each(['rejects', 'settles without leaving'] as const)(
		'removes the leavepictureinpicture wait listener when exitPictureInPicture %s',
		async (ending) => {
			const clip = await recordClip()
			teardown.add(() => URL.revokeObjectURL(clip))
			const root = render(
				`<video id="camera" muted src="${clip}"></video><button commandfor="camera" command="--popout">Small window</button>`,
			)
			teardown.add(() => root.remove())
			const video = requireValue(root.querySelector('video'))
			const button = requireValue(root.querySelector('button'))
			const popout = createVeneerPopout(video)
			teardown.add(() => popout.destroy())
			await waitForCondition('the clip loads', () => video.readyState > 0)
			await userEvent.click(button)
			await waitForCondition('the video moves', () => popout.active)
			const original = Object.getOwnPropertyDescriptor(document, 'exitPictureInPicture')
			teardown.add(async () => {
				for (const descriptor of original ? [original] : [])
					Object.defineProperty(document, 'exitPictureInPicture', descriptor)
				for (const target of original ? [] : [document])
					Reflect.deleteProperty(target, 'exitPictureInPicture')
				for (const host of document.pictureInPictureElement === video ? [document] : [])
					await host.exitPictureInPicture()
			})
			Object.defineProperty(document, 'exitPictureInPicture', {
				configurable: true,
				value: () =>
					ending === 'rejects'
						? Promise.reject(new DOMException('Refused', 'InvalidStateError'))
						: Promise.resolve(),
			})
			await popout.exit()
			const nodeId = await readProtocolNode(video)
			const resolved = await sendProtocol('DOM.resolveNode', { nodeId })
			const objectId =
				isRecord(resolved) && isRecord(resolved.object) && isString(resolved.object.objectId)
					? resolved.object.objectId
					: ''
			const reply = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			const listeners =
				isRecord(reply) && isArray(reply.listeners)
					? reply.listeners.filter(
							(entry) => isRecord(entry) && entry.type === 'leavepictureinpicture',
						)
					: []
			expect(objectId).not.toBe('')
			expect(listeners).toHaveLength(1)
		},
	)

	it('tracks active, button state, and change.vn.popout when a playing video leaves the document in picture-in-picture', async () => {
		const clip = await recordClip()
		teardown.add(() => URL.revokeObjectURL(clip))
		const root = render(
			`<video id="camera" muted loop src="${clip}"></video><button commandfor="camera" command="--popout">Small window</button>`,
		)
		teardown.add(() => root.remove())
		const video = requireValue(root.querySelector('video'))
		const button = requireValue(root.querySelector('button'))
		const changes = createRecorder<readonly [VeneerPopoutEventMap['change']]>()
		const leaves = createRecorder<readonly [Event]>()
		video.addEventListener('leavepictureinpicture', leaves.handler)
		const popout = createVeneerPopout(video, { on: { change: changes.handler } })
		teardown.add(async () => {
			popout.destroy()
			for (const host of document.pictureInPictureElement === video ? [document] : [])
				await host.exitPictureInPicture()
		})
		await waitForCondition('the clip loads', () => video.readyState > 0)
		await video.play()
		await userEvent.click(button)
		await waitForCondition('the video moves', () => popout.active && button.ariaPressed === 'true')
		expect([video.paused, changes.calls.map(([{ detail }]) => detail)]).toStrictEqual([
			false,
			[{ active: true }],
		])
		video.remove()
		await waitForDelay(200)
		// Removing a playing video keeps its small window open in Chromium until the window closes.
		expect({
			leaves: leaves.count,
			pip: document.pictureInPictureElement === video,
			active: popout.active,
			pressed: button.ariaPressed,
			buttonActive: button.classList.contains('active'),
			changes: changes.calls.map(([{ detail }]) => detail),
		}).toStrictEqual({
			leaves: 0,
			pip: true,
			active: true,
			pressed: 'true',
			buttonActive: true,
			changes: [{ active: true }],
		})
		await document.exitPictureInPicture()
		await waitForCondition('the detached video leaves picture-in-picture', () => leaves.count === 1)
		expect({
			leaves: leaves.count,
			pip: document.pictureInPictureElement === null,
			active: popout.active,
			pressed: button.ariaPressed,
			buttonActive: button.classList.contains('active'),
			changes: changes.calls.map(([{ detail }]) => detail),
		}).toStrictEqual({
			leaves: 1,
			pip: true,
			active: false,
			pressed: 'false',
			buttonActive: false,
			changes: [{ active: true }, { active: false }],
		})
	})
})
