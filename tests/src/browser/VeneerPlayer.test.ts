import type { VeneerPlayerEventMap } from '@src/browser'
import {
	VENEER_PLAYER_EVENTS,
	VeneerPlayer,
	VeneerRegistry,
	createVeneerPlayer,
	createVeneerPlayerPlugin,
} from '@src/browser'
import { attempt } from '@orkestrel/contract'
import {
	createRecorder,
	createTeardown,
	requireValue,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { buildReaction, buildSilence, observePlayer, recordClip } from '../../setupBrowser.js'

const teardown = createTeardown()
const [FIRST, MIDDLE, LAST] = [80, 21, 22].map(buildSilence)
const CUES = `data:text/vtt,${encodeURIComponent('WEBVTT\n\n00:00.000 --> 00:05.000\nThe truck <b>reverses</b>.\n\n00:05.000 --> 00:10.000\nThe driver opens the doors.\n\n00:06.000 --> 00:10.000\nThe clerk waits.')}`
const DUTCH_CUES = `data:text/vtt,${encodeURIComponent('WEBVTT\n\n00:00.000 --> 00:05.000\nDe truck rijdt.')}`
const FIXTURE = `
	<section id="tones" lang="en" data-vn-player data-vn-player-exclusive>
		<audio controls src="${FIRST}"></audio>
		<div data-vn-player-tracks>
			<a href="${FIRST}" data-name="first">Dock call</a>
			<a href="${MIDDLE}" data-name="middle">Route change</a>
			<a href="${LAST}" data-name="last">Shift end</a>
		</div>
		<span data-vn-player-elapsed>Elapsed</span>
		<input type="range" aria-label="Time" data-vn-player-seek>
		<span data-vn-player-duration>Whole</span>
		<button commandfor="tones" command="--previous">Previous</button>
		<button commandfor="tones" command="--play">Play</button>
		<button commandfor="tones" command="--next">Next</button>
		<button commandfor="tones" command="--mute">Mute</button>
		<input type="range" max="50" aria-label="Volume" data-vn-player-volume>
		<input type="text" aria-label="Note">
	</section>
	<button data-outside>Outside</button>
`

describe('VeneerPlayer', () => {
	it('exposes the hold that teardown releases, and keeps it after destruction', () => {
		const root = render(FIXTURE)
		const host = requireValue(root.querySelector('section'))
		const player = createVeneerPlayer(host)
		const { hold } = player
		try {
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			player.destroy()
			expect(player.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			// A release alone returns each attribute and class that the engine wrote.
			player.media.muted = true
			const other = createVeneerPlayer(host)
			teardown.add(() => other.destroy())
			const mute = requireValue(host.querySelector('[command="--mute"]'))
			const seek = requireValue(host.querySelector('[data-vn-player-seek]'))
			expect([mute.className, seek.hasAttribute('aria-valuetext')]).toStrictEqual(['active', true])
			other.hold.release()
			expect(mute.getAttributeNames()).toStrictEqual(['commandfor', 'command'])
			expect(seek.getAttributeNames()).toStrictEqual(['type', 'aria-label', 'data-vn-player-seek'])
			expect(other.media.controls).toBe(true)
		} finally {
			player.destroy()
			root.remove()
		}
	})

	afterEach(() => teardown.destroy())

	it('takes the native controls off, and writes the time, the volume, and the current track from the media itself', async () => {
		const root = render(FIXTURE)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const authored = host.cloneNode(true)
		const media = requireValue(host.querySelector('audio'))
		const [seek, volume] = host.querySelectorAll<HTMLInputElement>('input[type="range"]')
		const [elapsed, length] = host.querySelectorAll('span')
		expect(media.controls).toBe(true)
		const player = createVeneerPlayer(host)
		teardown.add(() => player.destroy())
		expect([length?.textContent, seek?.disabled]).toStrictEqual(['-:--', true])
		expect([player.element, player.media, player.active, player.destroyed]).toStrictEqual([
			host,
			media,
			false,
			false,
		])
		expect(media.controls).toBe(false)
		await waitForCondition('the length is known', () => seek?.disabled === false)
		expect([seek?.max, seek?.value, seek?.ariaValueText]).toStrictEqual(['80', '0', '0 seconds'])
		expect([volume?.value, volume?.ariaValueText]).toStrictEqual(['50', '100%'])
		media.currentTime = 65
		media.volume = 0.5
		await waitForCondition('the parts follow', () => seek?.value === '65' && volume?.value === '25')
		expect([seek?.ariaValueText, volume?.ariaValueText]).toStrictEqual([
			'1 minute, 5 seconds',
			'50%',
		])
		expect([volume?.max, volume?.disabled]).toStrictEqual(['50', false])
		expect([elapsed?.textContent, length?.textContent]).toStrictEqual(['1:05', '1:20'])
		expect(
			[...host.querySelectorAll('a')].map((link) => link.getAttribute('aria-current')),
		).toStrictEqual(['true', null, null])
		expect(
			[...host.querySelectorAll('button')].map((button) => [
				button.ariaPressed,
				button.ariaDisabled,
			]),
		).toStrictEqual([
			[null, 'true'],
			['false', null],
			[null, 'false'],
			['false', null],
		])
		await userEvent.fill(requireValue(seek), '12')
		await userEvent.fill(requireValue(volume), '40')
		expect([media.currentTime, media.volume]).toStrictEqual([12, 0.8])
		player.destroy()
		player.destroy()
		expect(player.destroyed).toBe(true)
		expect(host.isEqualNode(authored)).toBe(true)
		expect([media.controls, media.currentTime]).toStrictEqual([true, 12])
	})

	it('plays and pauses from a press, a track link, and the methods, and reports the start, the pause, the track, and the end', async () => {
		const root = render(FIXTURE)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const [previous, play, next] = host.querySelectorAll('button')
		const [, middle] = host.querySelectorAll('a')
		const states = createRecorder<readonly [VeneerPlayerEventMap['change']]>()
		const tracks = createRecorder<readonly [VeneerPlayerEventMap['track']]>()
		const ends = createRecorder<readonly [VeneerPlayerEventMap['end']]>()
		const starts = createRecorder<readonly [boolean]>()
		const media = requireValue(host.querySelector('audio'))
		const player = createVeneerPlayer(host, {
			on: {
				play: () => starts.handler(media.paused),
				change: states.handler,
				track: tracks.handler,
				end: ends.handler,
			},
		})
		teardown.add(() => player.destroy())
		teardown.add(() => player.media.pause())
		await userEvent.click(requireValue(play))
		await waitForCondition('the player plays', () => player.active && states.count === 1)
		expect(play?.ariaPressed).toBe('true')
		await userEvent.click(requireValue(middle))
		await waitForCondition('the track loads', () => tracks.count === 1)
		expect(tracks.calls[0]?.[0].detail.track).toBe(middle)
		expect([previous?.ariaDisabled, next?.ariaDisabled]).toStrictEqual(['false', 'false'])
		expect(location.hash).toBe('')
		await waitForCondition('the track plays', () => player.active)
		player.media.currentTime = 5
		player.pause()
		await waitForCondition('the pause reports', () => states.count === 2)
		expect(player.media.currentTime).toBeGreaterThanOrEqual(5)
		await userEvent.click(requireValue(middle))
		await waitForCondition('the loaded track plays on', () => states.count === 3)
		expect(player.media.currentTime).toBeGreaterThanOrEqual(5)
		// A start and a pause of the media itself report too, and the start is not proposed.
		player.media.pause()
		await waitForCondition('the pause of the media reports', () => states.count === 4)
		expect(starts.count).toBe(3)
		await player.media.play()
		await waitForCondition('the start of the media reports', () => states.count === 5)
		// Each proposal finds the media paused still.
		expect(starts.calls).toStrictEqual([[true], [true], [true]])
		player.media.currentTime = 20.8
		await waitForCondition('the end reports', () => ends.count === 1)
		expect([player.active, player.media.ended]).toStrictEqual([false, true])
		expect(states.calls.map(([{ detail }]) => detail.active)).toStrictEqual([
			true,
			false,
			true,
			false,
			true,
			false,
		])
		// The end loads no other track, and a file of no link is no track.
		player.media.src = buildSilence(23)
		await waitForCondition('no link is current', () => middle?.ariaCurrent === null)
		expect(tracks.count).toBe(1)
	})

	it('keeps the media paused when a play handler prevents the start, and ends the mute when a person raises the volume', async () => {
		const root = render(FIXTURE)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const [, play, , mute] = host.querySelectorAll('button')
		const [seek, volume] = host.querySelectorAll<HTMLInputElement>('input[type="range"]')
		const player = createVeneerPlayer(host, { on: { play: (event) => event.preventDefault() } })
		teardown.add(() => player.destroy())
		await userEvent.click(requireValue(play))
		await player.play()
		expect(player.active).toBe(false)
		await userEvent.click(requireValue(mute))
		await waitForCondition('the mute shows', () => mute?.ariaPressed === 'true')
		expect([volume?.value, volume?.ariaValueText, player.media.volume]).toStrictEqual([
			'0',
			'0%',
			1,
		])
		await userEvent.keyboard('{ArrowDown}')
		expect([player.media.volume, player.media.muted]).toStrictEqual([1, true])
		await userEvent.keyboard('{ArrowUp}')
		await waitForCondition('the sound returns by key', () => mute?.ariaPressed === 'false')
		expect([player.media.volume, player.media.muted]).toStrictEqual([0.05, false])
		await userEvent.click(requireValue(mute))
		await userEvent.fill(requireValue(volume), '20')
		await waitForCondition('the sound returns', () => mute?.ariaPressed === 'false')
		expect([player.media.volume, player.media.muted]).toStrictEqual([0.4, false])
		await waitForCondition('the length is known', () => seek?.disabled === false)
		await userEvent.fill(requireValue(seek), '12')
		expect(player.media.currentTime).toBe(12)
	})

	it('reports a start the browser refuses, and a file it cannot read one time each, and never rejects', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "autoplay 'none'"
		frame.srcdoc = `<section><audio src="${FIRST}"></audio></section>`
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'the frame loads')
		document.body.append(frame)
		teardown.add(() => frame.remove())
		await loaded
		const refusals = createRecorder<readonly [VeneerPlayerEventMap['error']]>()
		const refused = createVeneerPlayer(
			requireValue(requireValue(frame.contentDocument).querySelector('section')),
			{ on: { error: refusals.handler } },
		)
		teardown.add(() => refused.destroy())
		await expect(refused.play()).resolves.toBeUndefined()
		expect(refusals.calls.map(([{ detail }]) => detail.error)).toStrictEqual([
			expect.objectContaining({ name: 'NotAllowedError' }),
		])
		expect(refused.active).toBe(false)
		const root = render('<section><audio src="data:audio/wav,broken"></audio></section>')
		teardown.add(() => root.remove())
		const errors = createRecorder<readonly [VeneerPlayerEventMap['error']]>()
		const broken = createVeneerPlayer(requireValue(root.querySelector('section')), {
			on: { error: errors.handler },
		})
		teardown.add(() => broken.destroy())
		await broken.play()
		await waitForCondition('the file reports itself', () => errors.count > 0)
		await waitForDelay(50)
		expect(errors.calls.map(([{ detail }]) => detail.error)).toStrictEqual([broken.media.error])
		errors.clear()
		broken.media.src = 'data:audio/wav,torn'
		await waitForCondition('a file fails with no start', () => errors.count === 1)
		expect(errors.calls[0]?.[0].detail.error).toBe(broken.media.error)
		broken.media.removeAttribute('src')
		await broken.play()
		expect(errors.calls[1]?.[0].detail.error).toMatchObject({ name: 'NotSupportedError' })
	})

	it('calls each listener of on for its own event alone', () => {
		const host = document.createElement('section')
		host.append(document.createElement('audio'))
		const calls = createRecorder<readonly [string, string]>()
		const player = createVeneerPlayer(host, {
			on: {
				play: ({ type }) => calls.handler('play', type),
				change: ({ type }) => calls.handler('change', type),
				end: ({ type }) => calls.handler('end', type),
				track: ({ type }) => calls.handler('track', type),
				error: ({ type }) => calls.handler('error', type),
			},
		})
		teardown.add(() => player.destroy())
		for (const name of Object.values(VENEER_PLAYER_EVENTS)) host.dispatchEvent(new Event(name))
		expect(calls.calls).toStrictEqual([
			['play', 'play.vn.player'],
			['change', 'change.vn.player'],
			['end', 'end.vn.player'],
			['track', 'track.vn.player'],
			['error', 'error.vn.player'],
		])
	})

	it('refuses an option of another name or form with PLAYER_OPTIONS', () => {
		const host = document.createElement('section')
		host.append(document.createElement('audio'))
		for (const options of [{ exclusive: 'yes' }, { on: 'play' }, { speed: 2 }])
			expect(
				attempt(() => Reflect.apply(createVeneerPlayer, undefined, [host, options])),
			).toMatchObject({ success: false, error: { code: 'PLAYER_OPTIONS' } })
	})

	it.each(['audio', 'video'] as const)(
		'presses the play, mute, and captions buttons of one %s while each state is on',
		async (name) => {
			const root = render(
				`<section id="deck" data-vn-player><${name} src="${FIRST}"></${name}>${['play', 'mute', 'captions'].map((command) => `<button commandfor="deck" command="--${command}">${command}</button>`).join('')}</section>`,
			)
			teardown.add(() => root.remove())
			const media = requireValue(root.querySelector(name))
			const captions = media.addTextTrack('captions')
			captions.mode = 'disabled'
			const buttons = [...root.querySelectorAll('button')]
			const player = createVeneerPlayer(requireValue(root.querySelector('section')))
			teardown.add(() => player.destroy())
			teardown.add(() => media.pause())
			expect(player.media).toBe(media)
			for (const state of [true, false]) {
				for (const button of buttons) {
					expect([button.ariaPressed, button.className]).toStrictEqual([
						String(!state),
						state ? '' : 'active',
					])
					await userEvent.click(button)
					await waitForCondition('the button follows', () => button.ariaPressed === String(state))
				}
				expect(buttons.map(({ className }) => className === 'active')).toStrictEqual(
					buttons.map(() => state),
				)
				expect([player.active, media.muted, captions.mode !== 'disabled']).toStrictEqual(
					buttons.map(() => state),
				)
			}
		},
	)

	it('answers each of its five commands from a button that names its host', async () => {
		const root = render(
			`${FIXTURE}<button commandfor="tones" command="--captions">Captions</button>`,
		)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const player = createVeneerPlayer(host)
		teardown.add(() => player.destroy())
		teardown.add(() => player.media.pause())
		const track = player.media.addTextTrack('captions')
		track.mode = 'disabled'
		expect(player.active).toBe(false)
		for (const [press, state] of [
			['[data-outside]', 'false,false,false,first'],
			['[command="--captions"]', 'false,false,true,first'],
			['[command="--mute"]', 'false,true,true,first'],
			['[command="--next"]', 'false,true,true,middle'],
			['[command="--previous"]', 'false,true,true,first'],
			['[command="--play"]', 'true,true,true,first'],
		] as const) {
			await userEvent.click(requireValue(root.querySelector(press)))
			await waitForCondition(
				`${press} answers`,
				() =>
					[
						player.active,
						player.media.muted,
						track.mode !== 'disabled',
						host.querySelector('[aria-current="true"]')?.getAttribute('data-name'),
					].join() === state,
			)
		}
	})

	it('holds the previous and next buttons at the ends of the list, and the captions button of a media with no caption track', async () => {
		const root = render(FIXTURE.replaceAll('--play', '--captions'))
		teardown.add(() => root.remove())
		const [previous, captions, next] = root.querySelectorAll('button')
		const player = createVeneerPlayer(requireValue(root.querySelector('section')))
		teardown.add(() => player.destroy())
		teardown.add(() => player.media.pause())
		for (const [name, held] of [
			['last', ['false', 'true']],
			['middle', ['false', 'false']],
			['first', ['true', 'false']],
		] as const) {
			const link = requireValue(root.querySelector(`[data-name="${name}"]`))
			await userEvent.click(link)
			await waitForCondition('the track loads', () => link.ariaCurrent === 'true')
			expect([previous?.ariaDisabled, next?.ariaDisabled]).toStrictEqual(held)
		}
		expect(captions?.ariaDisabled).toBe('true')
		player.media.addTextTrack('subtitles')
		await waitForCondition('the track arrives', () => captions?.ariaDisabled === 'false')
	})

	it('turns on the captions or subtitles track that was on last, or the first', async () => {
		const root = render(
			'<section id="lines" data-vn-player><audio></audio><button commandfor="lines" command="--captions">Captions</button></section>',
		)
		teardown.add(() => root.remove())
		const audio = requireValue(root.querySelector('audio'))
		const button = requireValue(root.querySelector('button'))
		for (const category of ['metadata', 'subtitles', 'captions'] as const)
			audio.addTextTrack(category).mode = 'disabled'
		const tracks = [...audio.textTracks]
		const player = createVeneerPlayer(requireValue(root.querySelector('section')))
		teardown.add(() => player.destroy())
		await userEvent.click(button)
		expect(tracks.map(({ mode }) => mode)).toStrictEqual(['disabled', 'showing', 'disabled'])
		await userEvent.click(button)
		expect(tracks.map(({ mode }) => mode)).toStrictEqual(['disabled', 'disabled', 'disabled'])
		requireValue(tracks[2]).mode = 'showing'
		await waitForCondition('the last track is on', () => button.ariaPressed === 'true')
		await userEvent.click(button)
		await userEvent.click(button)
		expect(tracks.map(({ mode }) => mode)).toStrictEqual(['disabled', 'disabled', 'showing'])
	})

	it('loads each track and keeps it paused or playing, and leaves a press with a modifier key to the browser', async () => {
		const root = render(FIXTURE)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const [previous, play, next] = host.querySelectorAll('button')
		const player = createVeneerPlayer(host)
		teardown.add(() => player.destroy())
		teardown.add(() => player.media.pause())
		await userEvent.click(requireValue(root.querySelector('[data-outside]')))
		player.media.defaultPlaybackRate = 1.5
		player.media.playbackRate = 2
		expect(await observePlayer(player, () => next?.click())).toStrictEqual({
			plays: 'no',
			loads: 'middle',
			emits: 'track',
		})
		expect(player.media.playbackRate).toBe(1.5)
		expect(await observePlayer(player, () => play?.click())).toMatchObject({ plays: 'yes' })
		expect(await observePlayer(player, () => previous?.click())).toStrictEqual({
			plays: 'yes',
			loads: 'first',
			emits: 'play track',
		})
		// The host hears the press before the root, which keeps the browser from opening a tab.
		root.addEventListener('click', (event) => event.preventDefault())
		expect(
			await observePlayer(player, () =>
				host
					.querySelector('[data-name="last"]')
					?.dispatchEvent(
						new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }),
					),
			),
		).toMatchObject({ loads: 'first', emits: 'nothing' })
	})

	it('writes the cues of the present time in the caption part, turns them off and on, and gives them back to the browser', async () => {
		const root = render(
			`<section id="clip" data-vn-player><audio src="${FIRST}"><track kind="captions" srclang="en" label="English" src="${CUES}" default></audio><p data-vn-player-captions>Authored</p><button commandfor="clip" command="--captions">Captions</button></section>`,
		)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const part = requireValue(root.querySelector('p'))
		const button = requireValue(root.querySelector('button'))
		const player = createVeneerPlayer(host)
		teardown.add(() => player.destroy())
		const track = requireValue(player.media.textTracks[0])
		// The browser reads no cue before the first play or seek.
		await waitForCondition('the cues load', () => track.cues?.length === 3)
		player.media.currentTime = 2
		await waitForCondition('the first cue shows', () => part.textContent !== '')
		expect([part.innerHTML, part.hidden, track.mode, button.ariaPressed]).toStrictEqual([
			'The truck <b>reverses</b>.',
			false,
			'hidden',
			'true',
		])
		player.media.currentTime = 7
		await waitForCondition('two cues show', () => part.textContent.includes('clerk'))
		expect(part.textContent).toBe('The driver opens the doors.\nThe clerk waits.')
		player.media.currentTime = 12
		await waitForCondition('no cue shows', () => part.hidden === true)
		player.media.currentTime = 1
		await waitForCondition('the cue returns', () => !part.hidden)
		await userEvent.click(button)
		expect([track.mode, part.hidden, button.ariaPressed]).toStrictEqual(['disabled', true, 'false'])
		await userEvent.click(button)
		await waitForCondition('the captions return', () => part.textContent !== '')
		expect([track.mode, button.ariaPressed]).toStrictEqual(['hidden', 'true'])
		player.destroy()
		expect([track.mode, part.outerHTML]).toStrictEqual([
			'showing',
			'<p data-vn-player-captions="">Authored</p>',
		])
	})

	it('holds the text track that shows, whatever its place, and hears its cues alone', async () => {
		const root = render(
			`<section id="tongues" data-vn-player><audio src="${FIRST}"><track kind="captions" srclang="en" label="English" src="${CUES}"><track kind="subtitles" srclang="nl" label="Nederlands" src="${DUTCH_CUES}" default></audio><p data-vn-player-captions></p><button commandfor="tongues" command="--captions">Captions</button></section>`,
		)
		teardown.add(() => root.remove())
		const part = requireValue(root.querySelector('p'))
		const button = requireValue(root.querySelector('button'))
		const player = createVeneerPlayer(requireValue(root.querySelector('section')))
		teardown.add(() => player.destroy())
		const [english, dutch] = player.media.textTracks
		const modes = createRecorder<readonly [TextTrackMode | undefined, TextTrackMode | undefined]>()
		await waitForCondition('the default cues load', () => dutch?.cues?.length === 1)
		player.media.currentTime = 2
		await waitForCondition('the default track shows', () => part.textContent === 'De truck rijdt.')
		expect([english?.mode, dutch?.mode, button.ariaPressed]).toStrictEqual([
			'disabled',
			'hidden',
			'true',
		])
		await userEvent.click(button)
		modes.handler(english?.mode, dutch?.mode)
		expect([part.hidden, button.ariaPressed]).toStrictEqual([true, 'false'])
		await userEvent.click(button)
		modes.handler(english?.mode, dutch?.mode)
		expect(modes.calls).toStrictEqual([
			['disabled', 'disabled'],
			['disabled', 'hidden'],
		])
		for (const [shown, rested, text] of [
			[english, dutch, 'The truck reverses.'],
			[dutch, english, 'De truck rijdt.'],
			[english, dutch, 'The truck reverses.'],
		] as const) {
			requireValue(rested).mode = 'disabled'
			requireValue(shown).mode = 'showing'
			await waitForCondition(`the part reads ${text}`, () => part.textContent === text)
		}
		// Each draw of a held cue replaces the part's children one time.
		const draws = new MutationObserver(() => undefined)
		draws.observe(part, { childList: true })
		teardown.add(() => draws.disconnect())
		dutch?.dispatchEvent(new Event('cuechange'))
		expect(draws.takeRecords()).toHaveLength(0)
		english?.dispatchEvent(new Event('cuechange'))
		expect(draws.takeRecords()).toHaveLength(1)
		player.destroy()
		draws.takeRecords()
		english?.dispatchEvent(new Event('cuechange'))
		expect(draws.takeRecords()).toHaveLength(0)
	})

	it('leaves a removed text track for the one that the media still holds', async () => {
		const root = render(
			`<section id="swap" data-vn-player><audio><track kind="captions" srclang="en" label="English" default></audio><button commandfor="swap" command="--captions">Captions</button></section>`,
		)
		teardown.add(() => root.remove())
		const button = requireValue(root.querySelector('button'))
		const player = createVeneerPlayer(requireValue(root.querySelector('section')))
		teardown.add(() => player.destroy())
		const removed = requireValue(player.media.textTracks[0])
		removed.mode = 'showing'
		await waitForCondition('the track is on', () => button.ariaPressed === 'true')
		requireValue(root.querySelector('track')).remove()
		await waitForCondition('the button is held', () => button.ariaDisabled === 'true')
		expect([removed.mode, button.ariaPressed]).toStrictEqual(['showing', 'false'])
	})

	it('drives a list of videos, gives the captions to the browser while the video stands in the small window, and holds the seek bar while the length is unknown', async () => {
		const clips = [await recordClip(), await recordClip()]
		teardown.add(() => clips.forEach((clip) => URL.revokeObjectURL(clip)))
		const root = render(
			`<section id="camera" data-vn-player><video muted src="${clips[0]}"></video><p data-vn-player-captions></p><div data-vn-player-tracks><a href="${clips[0]}" data-name="first">Dock 4</a><a href="${clips[1]}" data-name="last">Dock 5</a></div><span data-vn-player-duration></span><input type="range" aria-label="Time" data-vn-player-seek><button commandfor="camera" command="--next">Next</button><button>Float</button></section>`,
		)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const video = requireValue(root.querySelector('video'))
		const seek = requireValue(root.querySelector('input'))
		const [next, float] = root.querySelectorAll('button')
		const player = createVeneerPlayer(host)
		teardown.add(() => player.destroy())
		expect(await observePlayer(player, () => next?.click())).toStrictEqual({
			plays: 'no',
			loads: 'last',
			emits: 'track',
		})
		const track = video.addTextTrack('captions', 'English', 'en')
		track.mode = 'showing'
		await waitForCondition('the part takes the captions', () => track.mode === 'hidden')
		float?.addEventListener('click', () => void video.requestPictureInPicture())
		teardown.add(async () => {
			if (document.pictureInPictureElement) await document.exitPictureInPicture()
		})
		await userEvent.click(requireValue(float))
		await waitForCondition('the browser draws the captions', () => track.mode === 'showing')
		expect(document.pictureInPictureElement).toBe(video)
		await document.exitPictureInPicture()
		await waitForCondition('the part draws them again', () => track.mode === 'hidden')
		requireValue(root.querySelector('p')).remove()
		video.textTracks.dispatchEvent(new Event('change'))
		expect(track.mode).toBe('showing')
		video.removeAttribute('src')
		video.load()
		await waitForCondition('the length is unknown', () => seek.disabled)
		expect([root.querySelector('span')?.textContent, seek.ariaValueText]).toStrictEqual([
			'-:--',
			'0 seconds',
		])
	})

	it('pauses for another player where its option or its attribute says so, and the option wins', async () => {
		const root = render(
			`<section data-vn-player-exclusive><audio src="${FIRST}"></audio></section><section data-vn-player-exclusive><audio src="${MIDDLE}"></audio></section><audio src="${LAST}"></audio><button>Start</button>`,
		)
		teardown.add(() => root.remove())
		const [first, second] = root.querySelectorAll('section')
		const other = requireValue(root.querySelector<HTMLAudioElement>(':scope > audio'))
		const exclusive = createVeneerPlayer(requireValue(first))
		const free = createVeneerPlayer(requireValue(second), { exclusive: false })
		teardown.add(() => exclusive.destroy())
		teardown.add(() => free.destroy())
		teardown.add(() => other.pause())
		await userEvent.click(requireValue(root.querySelector('button')))
		await exclusive.play()
		await free.play()
		await waitForCondition('the first player gives way', () => !exclusive.active)
		expect(free.active).toBe(true)
		await other.play()
		await waitForDelay(50)
		expect(free.active).toBe(true)
		free.pause()
	})

	it('refuses a host that holds no audio or video element, or more than one, and leaves it as it was', () => {
		const counts = ['', '<audio controls></audio><video controls></video>'].map((markup) => {
			const root = render(`<section>${markup}</section>`)
			teardown.add(() => root.remove())
			const host = requireValue(root.querySelector('section'))
			const registry = new VeneerRegistry(document)
			const plugin = createVeneerPlayerPlugin()
			const refusal = attempt(() => plugin.create(host, registry))
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(host.innerHTML).toBe(markup.replaceAll('controls', 'controls=""'))
			return refusal
		})
		const message = 'The player requires a single audio or video element'
		expect(counts).toMatchObject([
			{ success: false, error: { code: 'PLAYER_ANATOMY', message, context: { count: 0 } } },
			{ success: false, error: { code: 'PLAYER_ANATOMY', message, context: { count: 2 } } },
		])
	})

	it('leaves every later button as authored when an attribute reaction destroys the player', () => {
		const root = render(
			'<section id="reaction"><audio></audio></section><button commandfor="reaction" command="--mute">Mute</button><button commandfor="reaction" command="--mute">Mute too</button><button commandfor="reaction" command="--captions">Captions</button><button commandfor="reaction" command="--captions">Captions too</button>',
		)
		document.body.append(root)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const buttons = [...root.querySelectorAll('button')]
		const authored = buttons.map((button) => button.outerHTML)
		const stopping = createVeneerPlayer(host)
		teardown.add(() => stopping.destroy())
		const reaction = `player-reaction-${crypto.randomUUID()}`
		const destroys = createRecorder<readonly []>()
		customElements.define(
			reaction,
			class extends HTMLButtonElement {
				static get observedAttributes(): string[] {
					return ['aria-pressed', 'aria-disabled']
				}
				attributeChangedCallback(): void {
					destroys.handler()
					stopping.destroy()
				}
			},
			{ extends: 'button' },
		)
		const first = document.createElement('button', { is: reaction })
		first.setAttribute('commandfor', 'reaction')
		first.setAttribute('command', '--captions')
		root.prepend(first)
		stopping.media.addTextTrack('captions').mode = 'showing'
		stopping.media.textTracks.dispatchEvent(new Event('change'))
		expect([destroys.count > 0, stopping.destroyed]).toStrictEqual([true, true])
		expect(buttons.map((button) => button.outerHTML)).toStrictEqual(authored)
		expect(first.getAttributeNames()).toStrictEqual(['commandfor', 'command'])
	})

	it.each<
		readonly [
			part: string,
			markup: string,
			reaction: readonly ['a' | 'input' | 'p' | 'span', Readonly<Record<string, string>>, string],
			place: string,
			act: (media: HTMLMediaElement) => unknown,
		]
	>([
		[
			'track links',
			`<div data-vn-player-tracks><a href="${MIDDLE}">Route change</a></div>`,
			['a', { href: LAST ?? '', 'aria-current': 'false' }, 'aria-current'],
			'div',
			(media) => {
				media.src = MIDDLE ?? ''
				media.dispatchEvent(new Event('loadstart'))
			},
		],
		[
			'elapsed parts',
			'<b data-vn-player-elapsed></b><b data-vn-player-elapsed>Elapsed</b><b data-vn-player-duration>Whole</b>',
			['span', {}, 'hidden'],
			'b',
			(media) => media.dispatchEvent(new Event('timeupdate')),
		],
		[
			'length parts',
			'<b data-vn-player-duration></b><b data-vn-player-duration>Whole</b><input type="range" data-vn-player-seek="">',
			['span', {}, 'hidden'],
			'b',
			(media) => media.dispatchEvent(new Event('durationchange')),
		],
		[
			'seek ranges',
			'<p><input type="range" data-vn-player-seek="" disabled=""></p>',
			['input', { type: 'range', 'data-vn-player-seek': '', disabled: '' }, 'disabled'],
			'p',
			(media) => media.dispatchEvent(new Event('timeupdate')),
		],
		[
			'volume ranges',
			'<p><input type="range" data-vn-player-volume=""></p>',
			['input', { type: 'range', 'data-vn-player-volume': '' }, 'aria-valuetext'],
			'p',
			(media) => media.dispatchEvent(new Event('volumechange')),
		],
		[
			'caption parts',
			'<div><p data-vn-player-captions="">Authored</p></div>',
			['p', { 'data-vn-player-captions': '' }, 'hidden'],
			'div',
			(media) => media.textTracks.dispatchEvent(new Event('change')),
		],
	])(
		'leaves its later %s as authored when a reaction of the page destroys it between two writes',
		async (_, markup, [name, attributes, observed], place, act) => {
			const root = render(`<section><audio src="${FIRST}"></audio><div>${markup}</div></section>`)
			document.body.append(root)
			teardown.add(() => root.remove())
			const parts = requireValue(root.querySelector('section > div'))
			const authored = parts.innerHTML
			const player = createVeneerPlayer(requireValue(root.querySelector('section')))
			teardown.add(() => player.destroy())
			await waitForCondition('the length is known', () => player.media.readyState > 0)
			const reaction = buildReaction(name, attributes, observed, () => player.destroy())
			reaction.append('Reaction')
			const built = reaction.outerHTML
			requireValue(parts.querySelector(place)).prepend(reaction)
			act(player.media)
			expect([player.destroyed, reaction.outerHTML]).toStrictEqual([true, built])
			reaction.remove()
			expect(parts.innerHTML).toBe(authored)
		},
	)

	it('stays silent after its teardown while the media plays on', async () => {
		const root = render(FIXTURE)
		teardown.add(() => root.remove())
		const host = requireValue(root.querySelector('section'))
		const authored = host.cloneNode(true)
		const player = createVeneerPlayer(host)
		expect(player).toBeInstanceOf(VeneerPlayer)
		await userEvent.click(requireValue(root.querySelector('[data-outside]')))
		await player.play()
		const events = createRecorder<readonly [Event]>()
		for (const name of Object.values(VENEER_PLAYER_EVENTS))
			host.addEventListener(name, events.handler)
		player.destroy()
		expect([host.isEqualNode(authored), player.media.controls]).toStrictEqual([true, true])
		teardown.add(() => player.media.pause())
		player.pause()
		await player.play()
		requireValue(host.querySelector<HTMLButtonElement>('[command="--play"]')).click()
		await waitForDelay(50)
		expect([player.media.paused, events.count]).toStrictEqual([false, 0])
	})

	it.each([
		['its sources do not load', '<source src="data:audio/wav,"><source src="data:text/plain,x">'],
		[
			'it refuses each type',
			'<source type="audio/none" src="data:,"><source type="audio/none" src="data:,"><source type="audio/none" src="data:,">',
		],
		['it holds no source', ''],
	])('refuses a play and reports it each time where %s', async (_, sources) => {
		const root = render(
			`<section data-vn-player><audio preload="none">${sources}</audio></section>`,
		)
		teardown.add(() => root.remove())
		const errors = createRecorder<readonly [VeneerPlayerEventMap['error']]>()
		const player = createVeneerPlayer(requireValue(root.querySelector('section')), {
			on: { error: errors.handler },
		})
		teardown.add(() => player.destroy())
		for (const count of [1, 2]) {
			await player.play()
			await waitForCondition('the refusal reports', () => errors.count === count)
			await waitForCondition('the player rests', () => !player.active)
			await waitForDelay(50)
			expect(errors.count).toBe(count)
		}
		expect(errors.calls.map(([{ detail }]) => detail.error)).toStrictEqual([
			expect.objectContaining({ name: 'NotSupportedError' }),
			expect.objectContaining({ name: 'NotSupportedError' }),
		])
	})
})
