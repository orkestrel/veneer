import { createTeardown, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	pressKeys,
	readAccessibilityNode,
	readClasses,
	readColorContrast,
	readRing,
	readStyle,
	render,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { Player, collectNames } from '@app/browser'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { PACK_STORAGE } from '../../../../app/browser/constants.js'
import mediaPlayer from '../../../../app/browser/sections/media-player.html?raw'
import {
	readPaintedContrast,
	applyPack,
	applyTheme,
	buildShowcase,
	enterShowcaseRegion,
	readOffsetBoxes,
	renderAlone,
	resetShowcase,
	resolveSpecimen,
	scanCardSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })
const LOOKS = [
	['default', 'light', false],
	['default', 'dark', false],
	['One Half', 'light', true],
	['One Half', 'dark', true],
] as const
const SPECIMENS = [
	'Sound with a track list',
	'Video with captions',
	'Sounds in a list',
	'Player attributes',
	'Commands, states, and class',
	'Options and methods',
	'Player events',
] as const
// A caption changes its own box alone, and the panes of a glyph take turns in one place.
const HELD =
	'.card-body, .card-body :not(svg, use, source, track, .tab-pane, [data-vn-player-captions], [role="status"]), figcaption'

const teardown = createTeardown()

describe('Player', () => {
	afterEach(() => teardown.destroy())

	describe.each(LOOKS)('specimens in the %s pack and %s mode', (_pack, mode, packed) => {
		// One mount serves every case of a look, so each case drives its own figure.
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await applyPack(packed)
			await applyTheme(mode)
			await enterShowcaseRegion('Media player')
		}, 120_000)

		beforeEach(async () => {
			await page.viewport(390, 844)
			await waitForPaint()
		})

		afterAll(async () => {
			localStorage.removeItem(PACK_STORAGE)
			await resetShowcase(VIEWPORT)
		})

		it.each(SPECIMENS)(
			'keeps %s inside its frame with a gap between its blocks at 390 px and 1280 px, its text over 4.5:1, and its phone targets at 44 px',
			async (title) => {
				const figure = resolveSpecimen(title)
				for (const width of [390, 1280]) {
					await page.viewport(width, 844)
					await waitForPaint()
					expect(scanCardSpecimen(figure)).toStrictEqual([])
				}
				expect(figure.querySelectorAll('.btn-primary').length).toBeLessThan(2)
			},
			60_000,
		)

		it('paints the current track, the pause glyph, and a pressed button apart, rings each control, and holds every box while the sound plays', async () => {
			const figure = resolveSpecimen('Sound with a track list')
			const [play, mute] = ['play', 'mute'].map((name) =>
				requireValue(figure.querySelector<HTMLElement>(`[command="--${name}"]`)),
			)
			const links = [...figure.querySelectorAll('a')]
			const held = [...figure.querySelectorAll(HELD)].filter((part) => part.checkVisibility())
			expect(held.length).toBeGreaterThan(20)
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				const rest = readOffsetBoxes(held, figure)
				await userEvent.click(requireValue(play))
				await userEvent.click(requireValue(mute))
				await waitForCondition('the glyphs turn', () => mute?.ariaPressed === 'true')
				await waitForPaint()
				for (const [button, glyph] of [
					[play, 'pause-fill'],
					[mute, 'volume-mute-fill'],
				] as const)
					expect(
						[...requireValue(button).querySelectorAll('.tab-pane')]
							.find((pane) => pane.checkVisibility({ visibilityProperty: true }))
							?.querySelector('use')
							?.getAttribute('href'),
					).toBe(`#media-player-glyph-${glyph}`)
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				expect(scanCardSpecimen(figure)).toStrictEqual([])
				expect(new Set(links.map((link) => readStyle(link, 'background-color'))).size).toBe(2)
				await userEvent.click(requireValue(mute))
				// The readings can outlast the tone, so no press decides whether it plays.
				figure.querySelector('audio')?.pause()
				await waitForCondition('the player rests', () => play?.ariaPressed === 'false')
			}
			await page.viewport(390, 844)
			await waitForPaint()
			for (const link of links)
				expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44)
			for (const control of figure.querySelectorAll<HTMLElement>(
				// A range draws its ring on its thumb, which no script reads.
				'.card-body :is(button:not([hidden]), a)',
			)) {
				control.focus({ focusVisible: true })
				expect(readRing(control)).toBeDefined()
			}
			for (const glyph of [...figure.querySelectorAll('button:not([hidden]) svg')].filter((node) =>
				node.checkVisibility({ visibilityProperty: true }),
			))
				expect(readColorContrast(glyph, readStyle(glyph, 'color'))).toBeGreaterThanOrEqual(3)
		}, 60_000)

		it('writes the caption over the foot of the picture, turns it off with its button, and holds every box', async () => {
			const figure = resolveSpecimen('Video with captions')
			const video = requireValue(figure.querySelector('video'))
			const caption = requireValue(figure.querySelector<HTMLElement>('[data-vn-player-captions]'))
			const button = requireValue(figure.querySelector<HTMLElement>('[command="--captions"]'))
			const held = [...figure.querySelectorAll(HELD)]
			for (const width of [390, 1280]) {
				await page.viewport(width, 844)
				await waitForPaint()
				await waitForCondition('the clip loads', () => video.readyState > 0)
				const rest = readOffsetBoxes(held, figure)
				for (const time of [1, 4]) {
					video.currentTime = time
					await waitForCondition('the cue of the time shows', () =>
						caption.textContent.startsWith(time === 1 ? 'The truck' : 'The driver'),
					)
					await waitForPaint()
					const frame = video.getBoundingClientRect()
					const box = caption.getBoundingClientRect()
					expect(box.left).toBeGreaterThan(frame.left)
					expect(box.right).toBeLessThan(frame.right)
					expect(box.bottom).toBeLessThan(frame.bottom)
					expect(box.top).toBeGreaterThan(frame.top + frame.height / 2)
					expect(readPaintedContrast(caption)).toBeGreaterThanOrEqual(4.5)
				}
				expect(button.matches('.active')).toBe(true)
				await userEvent.click(button)
				expect([caption.checkVisibility(), button.matches('.active')]).toStrictEqual([false, false])
				expect(readOffsetBoxes(held, figure)).toStrictEqual(rest)
				await userEvent.click(button)
				await waitForCondition('the caption returns', () => caption.checkVisibility())
			}
		}, 60_000)
	})

	// A case that reads behavior alone runs in one look.
	describe('behavior', () => {
		beforeAll(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
			await enterShowcaseRegion('Media player')
		}, 120_000)

		afterAll(async () => {
			await resetShowcase(VIEWPORT)
		})

		it('starts no sound by itself, and knows the length of each sample', async () => {
			const media = SPECIMENS.slice(0, 3).flatMap((title) => [
				...resolveSpecimen(title).querySelectorAll<HTMLMediaElement>('audio, video'),
			])
			expect(media).toHaveLength(4)
			await waitForCondition('the samples load', () =>
				media.every(({ readyState }) => readyState > 0),
			)
			expect(media.map(({ paused, controls, duration }) => [paused, controls, duration])).toEqual([
				[true, false, 6],
				[true, false, 12],
				[true, false, 4],
				[true, false, 5],
			])
		})

		it('plays, seeks, changes the volume, and loads the next track from the keys alone, keeps the focus, and says each change one time', async () => {
			const figure = resolveSpecimen('Sound with a track list')
			const media = requireValue(figure.querySelector('audio'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			const [seek, volume] = figure.querySelectorAll('input')
			const next = requireValue(figure.querySelector<HTMLElement>('[command="--next"]'))
			const spoken: string[] = []
			const observer = new MutationObserver(() => spoken.push(line.textContent))
			observer.observe(line, { childList: true, characterData: true, subtree: true })
			teardown.add(() => observer.disconnect())
			next.focus()
			await pressKeys('k')
			await waitForCondition('the sound plays', () => !media.paused)
			await pressKeys('{ArrowRight}{ArrowDown}{ArrowDown}')
			expect(media.currentTime).toBeGreaterThanOrEqual(5)
			await waitForCondition('the volume shows', () => volume?.value === '90')
			expect(volume?.ariaValueText).toBe('90%')
			await pressKeys('k')
			await waitForCondition('the sound pauses', () => media.paused)
			await pressKeys('{Enter}')
			await waitForCondition('the next track loads', () => seek?.max === '4')
			expect(document.activeElement).toBe(next)
			expect(figure.querySelector('[data-vn-player-duration]')?.textContent).toBe('0:04')
			expect(
				[...figure.querySelectorAll('a')].map((link) => link.getAttribute('aria-current')),
			).toStrictEqual([null, 'true', null])
			await waitForDelay(50)
			expect(spoken).toStrictEqual([
				'Dock call plays.',
				'Dock call paused at 0:05.',
				'Route change is ready.',
			])
			await waitForCondition('the track can end', () => media.readyState > 1)
			media.currentTime = 3.8
			await pressKeys('k')
			await waitForCondition('the end is said', () => spoken.length === 5)
			expect(spoken.slice(3)).toStrictEqual(['Route change plays.', 'Route change ended.'])
		}, 30_000)

		it('names each control and each track to a screen reader, and says the time and the volume in words', async () => {
			const figure = resolveSpecimen('Sound with a track list')
			const media = requireValue(figure.querySelector('audio'))
			media.currentTime = 2
			await waitForCondition(
				'the time is said',
				() => figure.querySelector('input')?.ariaValueText === '2 seconds',
			)
			const controls = [
				...figure.querySelectorAll<HTMLElement>('.card-body :is(button:not([hidden]), input)'),
			]
			const names = ['Time', 'Previous', 'Play', 'Next', 'Mute', 'Volume']
			expect(controls).toHaveLength(names.length)
			for (const [index, name] of names.entries())
				await expect.element(requireValue(controls[index])).toHaveAccessibleName(name)
			const track = requireValue(figure.querySelectorAll('a')[2])
			const node = await readAccessibilityNode(track)
			expect([node.role, node.name]).toStrictEqual(['link', expect.stringContaining('Shift end')])
		}, 30_000)

		it('plays one alarm of the list at a time, from its own button, and says which one', async () => {
			const figure = resolveSpecimen('Sounds in a list')
			const line = requireValue(figure.querySelector('[role="status"]'))
			const sounds = [...figure.querySelectorAll('audio')]
			const buttons = [...figure.querySelectorAll('.card-body button')]
			expect(line.textContent).toBe('Choose an alarm.')
			for (const [index, name] of ['Door open', 'Cargo too warm'].entries()) {
				await userEvent.click(requireValue(buttons[index]))
				await waitForCondition(
					'the line names the alarm',
					() => line.textContent === `${name} plays.`,
				)
				await waitForDelay(50)
				expect(sounds.map(({ paused }) => !paused)).toStrictEqual([index === 0, index === 1])
				expect(buttons.map(({ ariaPressed }) => ariaPressed)).toStrictEqual([
					String(index === 0),
					String(index === 1),
				])
				expect(line.textContent).toBe(`${name} plays.`)
			}
			await userEvent.click(requireValue(buttons[1]))
			await waitForCondition('the line says the pause', () =>
				/^Cargo too warm paused at 0:0\d\.$/u.test(line.textContent),
			)
		})

		it('moves the clip to the small window and back from one button, says so, and keeps the focus', async () => {
			const figure = resolveSpecimen('Video with captions')
			const video = requireValue(figure.querySelector('video'))
			const button = requireValue(figure.querySelector<HTMLElement>('[command="--popout"]'))
			const line = requireValue(figure.querySelector('[role="status"]'))
			await waitForCondition('the clip loads', () => video.readyState > 0)
			await userEvent.click(button)
			await waitForCondition('the clip moves', () => button.ariaPressed === 'true')
			expect(document.pictureInPictureElement).toBe(video)
			expect([line.textContent, button.matches('.active')]).toStrictEqual([
				'In a small window on top.',
				true,
			])
			await userEvent.click(button)
			await waitForCondition('the clip returns', () => button.ariaPressed === 'false')
			expect([line.textContent, document.activeElement]).toStrictEqual([
				'Back on the page.',
				button,
			])
		})

		it('offers no small window for the whole player in a framed page', () => {
			const button =
				resolveSpecimen('Sound with a track list').querySelector('[command="--popout"]')
			expect(button?.checkVisibility()).toBe(false)
		})
	})

	it('moves the whole sound player to the small window of a page that stands in no frame, plays on and pauses there, and brings it back at its teardown', async () => {
		const press = render('<button>Press</button>')
		teardown.add(() => press.remove())
		const { root } = renderAlone(mediaPlayer)
		teardown.add(() => root.remove())
		const player = new Player(requireValue(root.querySelector<HTMLElement>('[data-player]')))
		teardown.add(() => player.destroy())
		const host = requireValue(root.querySelector('#media-player-sound'))
		const media = requireValue(host.querySelector('audio'))
		const home = host.parentElement
		const [popout, play] = ['popout', 'play'].map((name) =>
			host.querySelector<HTMLElement>(`[command="--${name}"]`),
		)
		const line = home?.querySelector('[role="status"]')
		await userEvent.click(requireValue(press.querySelector('button')))
		play?.click()
		await waitForCondition('the sound plays', () => line?.textContent === 'Dock call plays.')
		popout?.click()
		await waitForCondition('the player moves', () => popout?.ariaPressed === 'true')
		expect([home?.contains(host), media.paused, line?.textContent]).toStrictEqual([
			false,
			false,
			'In a small window on top.',
		])
		await waitForCondition(
			'the button stays pressed in the small window',
			() => play?.ariaPressed === 'true' && play.matches('.active'),
		)
		play?.click()
		await waitForCondition(
			'the button releases in the small window',
			() => play?.ariaPressed === 'false' && !play.matches('.active'),
		)
		expect(line?.textContent).toMatch(/^Dock call (?:paused at 0:0\d|is ready)\.$/u)
		player.destroy()
		expect([player.destroyed, media.paused, media.controls]).toStrictEqual([true, true, true])
		expect(home?.firstElementChild).toBe(host)
	})

	it('shows the native controls without a script, and carries no style attribute and only registry classes', () => {
		const host = document.createElement('div')
		host.innerHTML = mediaPlayer
		const media = [...host.querySelectorAll<HTMLMediaElement>('audio, video')]
		expect(media.map(({ controls, preload }) => [controls, preload])).toStrictEqual(
			Array.from({ length: 4 }, () => [true, 'metadata']),
		)
		expect(host.querySelectorAll('.video-caption')).toHaveLength(1)
		expect(host.querySelectorAll('[style]')).toHaveLength(0)
		const registry = new Set<string>(collectNames(CLASS_NAMES))
		expect([...readClasses(host)].filter((name) => !registry.has(name))).toStrictEqual([])
	})

	it('loads the clip as it nears the window, and holds the seek bar until then', async () => {
		const root = render(mediaPlayer)
		teardown.add(() => root.remove())
		root.style.marginTop = '20000px'
		const player = new Player(requireValue(root.querySelector<HTMLElement>('[data-player]')))
		teardown.add(() => player.destroy())
		const video = requireValue(root.querySelector('video'))
		const seek = requireValue(root.querySelector<HTMLInputElement>('#media-player-video input'))
		await waitForDelay(300)
		expect([video.readyState, seek.disabled]).toStrictEqual([0, true])
		video.scrollIntoView()
		await waitForCondition('the clip loads', () => !seek.disabled)
		expect(seek.max).toBe('12')
	})

	it('writes a tone and a clip the browser reads at the length asked for', async () => {
		const audio = new Audio(Player.tone([440, 0, 440]))
		const video = document.createElement('video')
		video.src = Player.film(3)
		await waitForCondition('both files load', () => audio.readyState > 0 && video.readyState > 0)
		expect([audio.duration, video.duration]).toStrictEqual([3, 3])
		expect([video.videoWidth, video.videoHeight]).toStrictEqual([640, 360])
	})
})
