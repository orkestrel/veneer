import type {
	ComponentContext,
	VeneerPlayerInterface,
	VeneerPlayerOptions,
	VeneerPlayerEventMap,
	VeneerHoldInterface,
} from './types.js'
import { ATTRIBUTE_NAMES, VeneerError } from '@src/core'
import {
	attempt,
	isString,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	isBoolean,
} from '@orkestrel/contract'
import { VENEER_PLAYER_DEFAULTS, VENEER_PLAYER_EVENTS } from './constants.js'
import {
	bindEventMap,
	collectCommandButtons,
	emitVeneerEvent,
	matchesDisabledElement,
	projectPressed,
	readLanguage,
	readPlayerMarkup,
	renderTimerDuration,
	writeText,
	buildVeneerError,
} from './helpers.js'
import {
	isRealmVTTCue,
	isHTMLElement,
	isHTMLInputElement,
	isRealmDOMException,
	isRealmElement,
	isComponentHooks,
} from './validators.js'
import { VeneerHold } from './VeneerHold.js'

/** Binds one sound or video to the controls a page authors around it, and reads every state from the native element. */
export class VeneerPlayer implements VeneerPlayerInterface {
	// The seconds one arrow key moves the time, and the share it moves the volume.
	static #seconds: ReadonlyMap<string, number> = new Map([
		['ArrowLeft', -5],
		['ArrowRight', 5],
	])
	static #shares: ReadonlyMap<string, number> = new Map([
		['ArrowDown', -0.05],
		['ArrowUp', 0.05],
	])
	#element: HTMLElement
	#context: ComponentContext<VeneerPlayerInterface>
	#media: HTMLMediaElement
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	#hold: VeneerHoldInterface = new VeneerHold()
	// The state and the link of the last notification, so each change reports itself one time; active always reads the element.
	#failed = false
	#active: boolean
	#link: HTMLAnchorElement | undefined
	// The text track that answers to the caption part, and what ends its listener.
	#text: TextTrack | undefined
	#cues: AbortController | undefined
	readonly #authored = new Map<HTMLElement, readonly ChildNode[]>()

	/**
	 * Registers a host, takes the native controls off its media element, and writes its parts.
	 * @param element - Host that holds one `audio` or `video` element, with any of the `data-vn-player-seek`, `data-vn-player-volume`, `data-vn-player-elapsed`, `data-vn-player-duration`, `data-vn-player-tracks`, and `data-vn-player-captions` parts.
	 * @param context - Registry ownership for this component kind.
	 * @param options - Whether another player pauses this one, and initial hooks. Each leaf resolves the host's markup, then this record, the last winning.
	 * @throws Thrown for a host without a single `audio` or `video` element: VeneerError with code PLAYER_ANATOMY.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerPlayerInterface>,
		options: VeneerPlayerOptions = {},
	) {
		const names = ATTRIBUTE_NAMES.veneer.player
		const [media, ...others] = element.querySelectorAll<HTMLMediaElement>('audio, video')
		if (media === undefined || others.length > 0)
			throw new VeneerError('The player requires a single audio or video element', {
				code: 'PLAYER_ANATOMY',
				context: { count: media === undefined ? 0 : others.length + 1 },
			})
		const resolved = resolveOptions(
			{ ...readPlayerMarkup(element), ...pickDefined(options) },
			{
				exclusive: defaultOption(isBoolean, VENEER_PLAYER_DEFAULTS.exclusive),
				on: optionalOption(isComponentHooks<VeneerPlayerEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerPlayer', 'PLAYER_OPTIONS') },
		)
		this.#element = element
		this.#context = context
		this.#media = media
		this.#active = this.active
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_PLAYER_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerPlayer', 'PLAYER_OPTIONS'),
			)
			const listenerOptions = { signal: this.#lifetime.signal }
			for (const name of ['play', 'pause', 'emptied'])
				media.addEventListener(name, () => this.#change(), listenerOptions)
			for (const name of ['durationchange', 'timeupdate', 'seeking', 'emptied'])
				media.addEventListener(name, () => this.#time(), listenerOptions)
			for (const name of ['enterpictureinpicture', 'leavepictureinpicture'])
				media.addEventListener(name, () => this.#caption(), listenerOptions)
			for (const name of ['change', 'addtrack', 'removetrack'])
				media.textTracks.addEventListener(name, () => this.#caption(), listenerOptions)
			media.addEventListener('volumechange', () => this.#volume(), listenerOptions)
			media.addEventListener('loadstart', () => this.#load(), listenerOptions)
			media.addEventListener('ended', () => this.#emit('end', null), listenerOptions)
			// The error of a `source` does not bubble, so the media element hears it on the way down.
			media.addEventListener('error', (event) => this.#fail(event), {
				...listenerOptions,
				capture: true,
			})
			element.addEventListener('command', (event) => this.#command(event), listenerOptions)
			element.addEventListener('click', (event) => this.#press(event), listenerOptions)
			element.addEventListener('keydown', (event) => this.#key(event), listenerOptions)
			element.addEventListener('input', (event) => this.#drag(event), listenerOptions)
			// A media event does not bubble, so the document hears it on the way down.
			if (resolved.exclusive)
				element.ownerDocument.addEventListener(
					'play',
					(event) => {
						if (event.target !== media) this.pause()
					},
					{ ...listenerOptions, capture: true },
				)
			this.#hold.attributes.acquire(media, 'controls')
			media.controls = false
			for (const name of [names.elapsed, names.duration, names.captions])
				for (const part of this.#parts(name)) this.#authored.set(part, [...part.childNodes])
			this.#link = this.#current()
			this.#project('--play', this.#active)
			this.#mark()
			this.#time()
			this.#volume()
			this.#caption()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the player host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the one `audio` or `video` element of the host. */
	get media(): HTMLMediaElement {
		return this.#media
	}

	/** Reports whether the media plays. */
	get active(): boolean {
		return !this.#media.paused
	}

	/**
	 * Plays the media after a cancelable notification and reports any refusal.
	 * @remarks
	 * A browser refuses a play that no person asked for with a `NotAllowedError` DOMException. The error
	 * event carries the platform's value, and this promise never rejects.
	 * @returns Completion of the attempt, including prevention or refusal.
	 */
	async play(): Promise<void> {
		if (this.destroyed || this.active) return
		if (
			emitVeneerEvent(this.#element, VENEER_PLAYER_EVENTS.play, null, true).defaultPrevented ||
			this.destroyed
		)
			return
		const failure = this.#media.error
		if (!this.#sourced()) {
			this.#emit('error', { error: this.#refusal() })
			return
		}
		// A play waits without an end on sources that all failed, so they load again.
		if (this.#media.networkState === this.#media.NETWORK_NO_SOURCE) this.#media.load()
		try {
			await this.#media.play()
		} catch (error) {
			// A pause or another track ends a start that still waits, and nothing refuses it.
			if (isRealmDOMException(error) && error.name === 'AbortError') return
			// A load that fails here reports itself through the element's own error event.
			if (this.#media.error === null || this.#media.error === failure)
				this.#emit('error', { error })
		}
	}

	/** Pauses the media and keeps its time. */
	pause(): void {
		if (!this.destroyed) this.#media.pause()
	}

	/** Releases every listener, returns the native controls and the authored parts, and releases registry ownership last. The media plays on. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#cues?.abort()
		this.#unbind?.()
		for (const [part, nodes] of this.#authored) part.replaceChildren(...nodes)
		this.#authored.clear()
		// Without the part, the browser draws the cues itself.
		if (this.#text?.mode === 'hidden') this.#text.mode = 'showing'
		this.#hold.release()
		this.#context.release(this)
	}

	#parts(name: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(`[${name}]`)]
	}

	#ranges(name: string): readonly HTMLInputElement[] {
		return [...this.#element.querySelectorAll<HTMLInputElement>(`input[type="range"][${name}]`)]
	}

	#links(): readonly HTMLAnchorElement[] {
		return [
			...this.#element.querySelectorAll<HTMLAnchorElement>(
				`[${ATTRIBUTE_NAMES.veneer.player.tracks}] a[href]`,
			),
		]
	}

	// Finds the link whose media the element holds; `currentSrc` follows a write of `src` a step later.
	#current(): HTMLAnchorElement | undefined {
		const source = this.#media.src || this.#media.currentSrc
		return source === '' ? undefined : this.#links().find(({ href }) => href === source)
	}

	#emit<T>(name: keyof typeof VENEER_PLAYER_EVENTS, detail: T): void {
		if (!this.destroyed) emitVeneerEvent(this.#element, VENEER_PLAYER_EVENTS[name], detail, false)
	}

	// Reports the media that failed, or its sources one time for a load, which leaves the play without an end.
	#fail(event: Event): void {
		const media = this.#media
		if (event.target === media) this.#emit('error', { error: media.error })
		else if (media.networkState === media.NETWORK_NO_SOURCE && !this.#failed) {
			this.#failed = true
			this.#emit('error', { error: this.#refusal() })
			this.pause()
		}
	}

	#sourced(): boolean {
		const media = this.#media
		return media.src !== '' || media.srcObject !== null || media.querySelector('source') !== null
	}

	// Builds the value with which the platform refuses a play of a `src` that does not load.
	#refusal(): DOMException {
		return new (this.#media.ownerDocument.defaultView ?? window).DOMException(
			'The media element holds no source that this browser plays',
			'NotSupportedError',
		)
	}

	#change(): void {
		const active = this.active
		if (this.destroyed || active === this.#active) return
		this.#active = active
		this.#project('--play', active)
		this.#emit('change', { active })
	}

	// Marks the link of the media, and holds Previous and Next where no link stands on their side.
	#mark(): void {
		const links = this.#links()
		const link = this.#link
		for (const entry of links) {
			if (this.destroyed) return
			this.#hold.attributes.acquire(entry, 'aria-current')
			if (entry === link) entry.setAttribute('aria-current', 'true')
			else entry.removeAttribute('aria-current')
		}
		const place = link === undefined ? -1 : links.indexOf(link)
		this.#block('--previous', place <= 0)
		this.#block('--next', place + 1 >= links.length)
	}

	#load(): void {
		this.#failed = false
		const link = this.#current()
		if (this.destroyed || link === this.#link) return
		this.#link = link
		this.#mark()
		if (link !== undefined) this.#emit('track', { track: link })
	}

	#choose(link: HTMLAnchorElement, start: boolean): void {
		if (link !== this.#current()) this.#media.src = link.href
		if (start) void this.play()
	}

	#shift(count: number): void {
		const links = this.#links()
		const link = links[links.findIndex((entry) => entry === this.#current()) + count]
		if (link !== undefined) this.#choose(link, this.active)
	}

	#seek(time: number): void {
		this.#media.currentTime = Math.min(Math.max(0, time), this.#media.duration)
	}

	// A volume a person raises is one they want to hear, so it ends the mute.
	#raise(share: number): void {
		const volume = Math.round(Math.min(Math.max(0, share), 1) * 100) / 100
		this.#media.volume = volume
		if (volume > 0) this.#media.muted = false
	}

	#time(): void {
		if (this.destroyed) return
		const names = ATTRIBUTE_NAMES.veneer.player
		const { currentTime, duration } = this.#media
		const known = Number.isFinite(duration)
		for (const [name, text] of [
			[names.elapsed, this.#render(currentTime)],
			[names.duration, known ? this.#render(duration) : '-:--'],
		] as const)
			for (const part of this.#parts(name)) {
				// A page's reaction to a write can end the player, which has then restored every part.
				if (this.destroyed) return
				writeText(part, text)
			}
		for (const input of this.#ranges(names.seek)) {
			if (this.destroyed) return
			this.#hold.attributes.acquire(input, 'max')
			this.#hold.attributes.acquire(input, 'disabled')
			input.disabled = !known
			if (known && !this.destroyed) input.max = String(duration)
			if (this.destroyed) return
			input.value = String(currentTime)
			this.#say(input, this.#describe(currentTime))
		}
	}

	#volume(): void {
		if (this.destroyed) return
		const { muted, volume } = this.#media
		const share = muted ? 0 : volume
		this.#project('--mute', muted)
		for (const input of this.#ranges(ATTRIBUTE_NAMES.veneer.player.volume)) {
			if (this.destroyed) return
			input.value = String(share * Number(input.max || 100))
			this.#say(
				input,
				new Intl.NumberFormat(readLanguage(this.#element), { style: 'percent' }).format(share),
			)
		}
	}

	// Keeps the held track while it is on, or takes one that is on; with none on, keeps the held one or takes the first.
	#find(): TextTrack | undefined {
		const tracks = [...this.#media.textTracks].filter(
			({ kind }) => kind === 'captions' || kind === 'subtitles',
		)
		const held = tracks.find((track) => track === this.#text)
		const on = tracks.filter(({ mode }) => mode !== 'disabled')
		return on.find((track) => track === held) ?? on[0] ?? held ?? tracks[0]
	}

	// Draws the cues in the caption part, or lets the browser draw them where the page has no part or a small window shows no page.
	#caption(): void {
		if (this.destroyed) return
		const text = this.#find()
		if (text !== this.#text) {
			this.#cues?.abort()
			this.#cues = new AbortController()
			this.#text = text
			text?.addEventListener('cuechange', () => this.#cue(), { signal: this.#cues.signal })
		}
		const active = text !== undefined && text.mode !== 'disabled'
		if (active) {
			const mode =
				this.#floats() || this.#parts(ATTRIBUTE_NAMES.veneer.player.captions).length === 0
					? 'showing'
					: 'hidden'
			if (text.mode !== mode) text.mode = mode
		}
		this.#project('--captions', active)
		this.#block('--captions', text === undefined)
		this.#cue()
	}

	#cue(): void {
		if (this.destroyed) return
		const cues =
			this.#text?.mode === 'hidden' ? [...(this.#text.activeCues ?? [])].filter(isRealmVTTCue) : []
		for (const part of this.#parts(ATTRIBUTE_NAMES.veneer.player.captions)) {
			if (this.destroyed) return
			this.#hold.attributes.acquire(part, 'hidden')
			part.hidden = cues.length === 0
			if (this.destroyed) return
			part.replaceChildren(
				...cues.flatMap((cue, index) => [...(index === 0 ? [] : ['\n']), cue.getCueAsHTML()]),
			)
		}
	}

	#floats(): boolean {
		return this.#media.ownerDocument.pictureInPictureElement === this.#media
	}

	#command(event: Event): void {
		if (
			'source' in event &&
			isRealmElement(event.source) &&
			matchesDisabledElement(event.source, true)
		)
			return
		switch ('command' in event && isString(event.command) ? event.command : '') {
			case '--play':
				if (this.active) this.pause()
				else void this.play()
				return
			case '--mute':
				this.#media.muted = !this.#media.muted
				return
			case '--captions':
				if (this.#text === undefined) return
				this.#text.mode = this.#text.mode === 'disabled' ? 'showing' : 'disabled'
				this.#caption()
				return
			case '--previous':
				this.#shift(-1)
				return
			case '--next':
				this.#shift(1)
				return
		}
	}

	// A plain press on a link plays its media; every other press keeps the link's own behavior.
	#press(event: MouseEvent): void {
		if (event.defaultPrevented || event.button !== 0) return
		if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
		const link = isRealmElement(event.target) ? event.target.closest('a[href]') : null
		const track = this.#links().find((entry) => entry === link)
		if (track === undefined) return
		event.preventDefault()
		this.#choose(track, true)
	}

	#drag(event: Event): void {
		const input = event.target
		if (!isHTMLInputElement(input) || input.type !== 'range') return
		const names = ATTRIBUTE_NAMES.veneer.player
		if (input.hasAttribute(names.seek)) this.#seek(input.valueAsNumber)
		if (input.hasAttribute(names.volume))
			this.#raise(input.valueAsNumber / Number(input.max || 100))
	}

	#key(event: KeyboardEvent): void {
		const target = event.target
		if (event.defaultPrevented || event.isComposing || !isRealmElement(target)) return
		if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
		const range = isHTMLInputElement(target) && target.type === 'range'
		// A field keeps every key, and a range keeps its arrows.
		if (
			!range &&
			(target.matches('input, select, textarea') ||
				(isHTMLElement(target) && target.isContentEditable))
		)
			return
		const { currentTime, duration, muted, volume } = this.#media
		const seconds = VeneerPlayer.#seconds.get(event.key)
		const share = VeneerPlayer.#shares.get(event.key)
		// Space presses the button that holds the focus.
		if (
			event.key.toLowerCase() === 'k' ||
			(event.key === ' ' && target.closest('button, summary') === null)
		) {
			event.preventDefault()
			if (event.repeat) return
			if (this.active) this.pause()
			else void this.play()
		} else if (!range && seconds !== undefined && Number.isFinite(duration)) {
			event.preventDefault()
			this.#seek(currentTime + seconds)
		} else if (!range && share !== undefined) {
			event.preventDefault()
			// A muted sound is as low as it goes, and keeps the volume that its mute brings back.
			if (!muted || share > 0) this.#raise((muted ? 0 : volume) + share)
		}
	}

	#project(command: string, active: boolean): void {
		projectPressed(
			collectCommandButtons(this.#element, command),
			this.#hold,
			() => active,
			this.#lifetime.signal,
		)
	}

	// A held button keeps the focus, so a person at the last track loses no place.
	#block(command: string, held: boolean): void {
		for (const button of collectCommandButtons(this.#element, command)) {
			if (this.destroyed) return
			this.#hold.attributes.acquire(button, 'aria-disabled')
			button.setAttribute('aria-disabled', String(held))
		}
	}

	#say(input: HTMLInputElement, text: string): void {
		this.#hold.attributes.acquire(input, 'aria-valuetext')
		if (input.getAttribute('aria-valuetext') !== text) input.setAttribute('aria-valuetext', text)
	}

	// Drops the hours that stand at zero, and the leading zero of the minutes.
	#render(seconds: number): string {
		return renderTimerDuration(seconds * 1000).replace(/^00:0?/u, '')
	}

	#describe(seconds: number): string {
		const whole = Math.floor(seconds)
		return new Intl.DurationFormat(readLanguage(this.#element), {
			style: 'long',
			secondsDisplay: 'always',
		}).format({
			hours: Math.floor(whole / 3600),
			minutes: Math.floor(whole / 60) % 60,
			seconds: whole % 60,
		})
	}
}
