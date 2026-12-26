import type { ComponentInterface, VeneerPlayerInterface } from '@src/browser'
import {
	createVeneerPlayer,
	createVeneerPopout,
	isBrowserElement,
	renderTimerDuration,
} from '@src/browser'
import { showPane, writeState } from '../helpers.js'

/** Writes the sample sounds and the sample clip into their players, and says what each player does; nothing plays on load. */
export class Player implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/**
	 * Writes a tone as a WAV file at 8 bits and 4000 samples a second.
	 * @param notes - The frequency of each note in hertz; each one lasts a second and fades.
	 * @returns The file as a data URL.
	 * @example
	 * audio.src = Player.tone([523, 659])
	 */
	static tone(notes: readonly number[]): string {
		const rate = 4000
		const length = notes.length * rate
		const bytes = new Uint8Array(44 + length)
		const view = new DataView(bytes.buffer)
		for (const [at, word] of [
			[0, 'RIFF'],
			[8, 'WAVEfmt '],
			[36, 'data'],
		] as const)
			bytes.set(Player.#text(word), at)
		for (const [at, value] of [
			[4, 36 + length],
			[16, 16],
			[24, rate],
			[28, rate],
			[40, length],
		] as const)
			view.setUint32(at, value, true)
		for (const [at, value] of [
			[20, 1],
			[22, 1],
			[32, 1],
			[34, 8],
		] as const)
			view.setUint16(at, value, true)
		for (let index = 0; index < length; index += 1) {
			const second = (index % rate) / rate
			const fade = Math.min(second * 50, 1) * (1 - second)
			const wave = Math.sin(2 * Math.PI * (notes[Math.floor(index / rate)] ?? 0) * second)
			bytes[44 + index] = 128 + Math.round(60 * fade * wave)
		}
		return `data:audio/wav;base64,${Player.#encode(bytes)}`
	}

	/**
	 * Draws a dock camera and writes its pictures as a WebM file, one picture a second.
	 * @param seconds - The length of the clip.
	 * @returns The file as a data URL, or empty where the browser writes no WebP picture.
	 * @example
	 * video.src = Player.film(12)
	 */
	static film(seconds: number): string {
		const canvas = document.createElement('canvas')
		canvas.width = 640
		canvas.height = 360
		const pen = canvas.getContext('2d', { alpha: false })
		if (pen === null) return ''
		const frames = Array.from({ length: seconds }, (_, second) => {
			Player.#draw(pen, second)
			// A WebP picture holds the same VP8 frame that a WebM file does.
			const picture = atob(canvas.toDataURL('image/webp', 0.7).split(',')[1] ?? '')
			const at = picture.indexOf('VP8 ') + 4
			const size = Player.#text(picture.slice(at, at + 4)).reduceRight(
				(total, byte) => total * 256 + byte,
				0,
			)
			return at < 4 ? [] : Player.#text(picture.slice(at + 4, at + 4 + size))
		})
		if (frames.some((frame) => frame.length === 0)) return ''
		const length = new DataView(new ArrayBuffer(8))
		length.setFloat64(0, seconds * 1000)
		const file = [
			...Player.#box(
				[0x1a, 0x45, 0xdf, 0xa3],
				Player.#box([0x42, 0x82], Player.#text('webm')),
				Player.#box([0x42, 0x87], [2]),
				Player.#box([0x42, 0x85], [2]),
			),
			...Player.#box(
				[0x18, 0x53, 0x80, 0x67],
				Player.#box(
					[0x15, 0x49, 0xa9, 0x66],
					Player.#box([0x2a, 0xd7, 0xb1], Player.#number(1_000_000)),
					Player.#box([0x44, 0x89], [...new Uint8Array(length.buffer)]),
					Player.#box([0x4d, 0x80], Player.#text('Veneer')),
					Player.#box([0x57, 0x41], Player.#text('Veneer')),
				),
				Player.#box(
					[0x16, 0x54, 0xae, 0x6b],
					Player.#box(
						[0xae],
						Player.#box([0xd7], [1]),
						Player.#box([0x73, 0xc5], [1]),
						Player.#box([0x83], [1]),
						Player.#box([0x86], Player.#text('V_VP8')),
						Player.#box(
							[0xe0],
							Player.#box([0xb0], Player.#number(canvas.width)),
							Player.#box([0xba], Player.#number(canvas.height)),
						),
					),
				),
				...frames.map((frame, second) =>
					Player.#box(
						[0x1f, 0x43, 0xb6, 0x75],
						Player.#box([0xe7], Player.#number(second * 1000)),
						Player.#box([0xa3], [0x81, 0, 0, 0x80], frame),
					),
				),
			),
		]
		return `data:video/webm;base64,${Player.#encode(Uint8Array.from(file))}`
	}

	/**
	 * Writes the media of every player inside the host, and binds each player and each button of the small window.
	 * @param element - The element that holds the specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const part of element.querySelectorAll<HTMLElement>('[data-player-tone]')) {
			const tone = Player.tone((part.dataset.playerTone ?? '').split(' ').map(Number))
			part.setAttribute(part.matches('a') ? 'href' : 'src', tone)
		}
		for (const source of element.querySelectorAll<HTMLElement>('[data-player-film]')) {
			source.setAttribute('src', Player.film(Number(source.dataset.playerFilm)))
			source.closest('video')?.load()
		}
		for (const host of element.querySelectorAll<HTMLElement>('[data-vn-player]')) this.#bind(host)
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have stopped. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops every player, brings a player in the small window back, and releases every control. */
	destroy(): void {
		this.#lifetime.abort()
	}

	static #draw(pen: CanvasRenderingContext2D, second: number): void {
		const truck = Math.min(second * 60, 180)
		const pallets = Math.min(Math.max(0, second - 5), 2)
		for (const [color, left, top, width, height] of [
			['#46525e', 0, 0, 640, 250],
			['#2a3138', 0, 250, 640, 110],
			['#1b2025', 430, 80, 150, 170],
			['#d8dee4', 60 + truck, 100, 190, 130],
			['#c1570c', 20 + truck, 150, 40, 80],
			['#111418', 80 + truck, 225, 34, 34],
			['#111418', 200 + truck, 225, 34, 34],
			...Array.from(
				{ length: pallets },
				(_, index) => ['#b98a4e', 450 + index * 62, 200, 54, 50] as const,
			),
		] as const) {
			pen.fillStyle = color
			pen.fillRect(left, top, width, height)
		}
		pen.fillStyle = '#ffffff'
		pen.font = '600 26px monospace'
		pen.fillText(`14:02:${String(second).padStart(2, '0')}`, 24, 44)
		pen.fillText('DOCK 4', 458, 64)
	}

	static #text(text: string): readonly number[] {
		return Array.from(text, (letter) => letter.charCodeAt(0))
	}

	static #number(value: number): readonly number[] {
		return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]
	}

	// Writes one element of a WebM file: its id, its size in four bytes, and what it holds.
	static #box(
		id: readonly number[],
		...parts: ReadonlyArray<readonly number[]>
	): readonly number[] {
		const body = parts.flat()
		return [...id, ...Player.#number(body.length | 0x10000000), ...body]
	}

	static #encode(bytes: Uint8Array): string {
		return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
	}

	#hold(component: ComponentInterface): void {
		this.#lifetime.signal.addEventListener('abort', () => component.destroy(), { once: true })
	}

	#bind(host: HTMLElement): void {
		const line = host.closest('figure')?.querySelector<HTMLElement>('[data-tone]')
		if (!line) return
		const player = createVeneerPlayer(host, {
			on: {
				change: () => this.#say(line, player),
				track: () => this.#say(line, player),
				end: () => writeState(line, `${this.#name(player)} ended.`, 'secondary'),
				error: () => writeState(line, `This browser did not play ${this.#name(player)}.`, 'danger'),
			},
		})
		this.#hold(player)
		this.#lifetime.signal.addEventListener('abort', () => player.media.pause(), { once: true })
		// The host can stand in another document, so each one is watched by itself.
		const observer = new MutationObserver((records) => {
			for (const { target } of records) this.#paint(target)
		})
		observer.observe(host, { subtree: true, attributeFilter: ['aria-pressed'] })
		this.#lifetime.signal.addEventListener('abort', () => observer.disconnect(), { once: true })
		for (const button of host.querySelectorAll('button')) {
			this.#paint(button)
			const target = button.command === '--popout' ? button.commandForElement : null
			if (isBrowserElement(target)) this.#float(target, line)
		}
	}

	#float(target: HTMLElement, line: HTMLElement): void {
		this.#hold(
			createVeneerPopout(target, {
				on: {
					change: ({ detail }) =>
						writeState(
							line,
							detail.active ? 'In a small window on top.' : 'Back on the page.',
							'secondary',
						),
					error: () => writeState(line, 'This browser opened no small window.', 'danger'),
				},
			}),
		)
	}

	// Shows the state of a pressed button: its second glyph where it has two, and the active paint where it has one.
	#paint(button: Node): void {
		if (!isBrowserElement(button)) return
		const pressed = button.ariaPressed === 'true'
		const level = button.querySelector('.level')
		if (level) showPane(level, pressed ? 1 : 0)
		else button.classList.toggle('active', pressed)
	}

	#say(line: HTMLElement, player: VeneerPlayerInterface): void {
		const { active, media } = player
		const name = this.#name(player)
		// Another player of the figure that starts has the line, and an end reports itself.
		const others = [...(line.closest('figure')?.querySelectorAll('audio') ?? [])]
		if (active) writeState(line, `${name} plays.`, 'secondary')
		else if (
			!media.ended &&
			media.error === null &&
			media.networkState !== media.NETWORK_NO_SOURCE &&
			!others.some((other) => !other.paused)
		)
			writeState(
				line,
				media.currentTime === 0
					? `${name} is ready.`
					: `${name} paused at ${renderTimerDuration(media.currentTime * 1000).slice(4)}.`,
				'secondary',
			)
	}

	#name({ element }: VeneerPlayerInterface): string {
		return (
			element.querySelector('[aria-current="true"] [data-player-name]')?.textContent ??
			element.querySelector('[data-player-name]')?.textContent ??
			''
		)
	}
}
