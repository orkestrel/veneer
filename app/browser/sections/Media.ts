import type { ComponentInterface } from '@src/browser'
import { BOOTSTRAP_CAROUSEL_EVENTS, createBootstrapCarousel } from '@src/browser'
import { isNumber, isObject } from '@orkestrel/contract'
import { showPane, writeState } from '../helpers.js'

/** Runs the picture, carousel, and card strip specimens from their own controls; no slide moves on load. */
export class Media implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #stillness = matchMedia('(prefers-reduced-motion: reduce)')
	// The carousels that a person started with Play, and those that stand in view.
	readonly #playing = new Set<HTMLElement>()
	readonly #seen = new Set<HTMLElement>()
	// The fill of each playing carousel's current segment.
	readonly #fills = new Map<HTMLElement, Animation>()
	// The card each strip is on its way to, so a fast second press counts from there.
	readonly #aims = new Map<HTMLElement, number>()

	/** Binds every specimen inside the host.
	 * @param element - The element that holds the picture and carousel specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#name()
		this.#count()
		this.#pick()
		this.#play()
		this.#strip()
	}

	/** Returns the element that holds the specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener, stops each playing carousel, and clears its fill. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const host of this.#playing) createBootstrapCarousel(host).pause()
		for (const fill of this.#fills.values()) fill.cancel()
		this.#playing.clear()
		this.#fills.clear()
	}

	#find(selector: string, root: Element = this.#element): readonly HTMLElement[] {
		return [...root.querySelectorAll<HTMLElement>(selector)]
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#carousel(part: Element): HTMLElement | null | undefined {
		return part.closest('figure')?.querySelector<HTMLElement>('.carousel')
	}

	#index(host: HTMLElement): number {
		return this.#find('.carousel-item', host).findIndex((item) => item.classList.contains('active'))
	}

	// Each file carries its name as a parameter of its data URL, because the page fetches no file.
	#name(): void {
		for (const picture of this.#element.querySelectorAll('img')) {
			const line = picture.closest('figure')?.querySelector('[data-media-file]')
			if (!line) continue
			this.#write(line, picture)
			this.#listen(picture, 'load', () => this.#write(line, picture))
		}
	}

	#write(line: Element, picture: HTMLImageElement): void {
		const name = /;name=([^;,]+)/u.exec(picture.currentSrc)?.[1]
		if (picture.complete && name !== undefined) line.textContent = name
	}

	#count(): void {
		for (const line of this.#find('[data-media-count]')) {
			const host = this.#carousel(line)
			if (!host) continue
			this.#listen(host, BOOTSTRAP_CAROUSEL_EVENTS.change, () =>
				writeState(
					line,
					`${this.#index(host) + 1} of ${this.#find('.carousel-item', host).length}`,
					'secondary',
				),
			)
		}
	}

	// The engine marks the current indicator inside `carousel-indicators` alone, so the script marks a
	// picker that stands anywhere else, as each slide starts to move.
	#pick(): void {
		for (const picker of this.#find('[data-media-pick]')) {
			const host = this.#carousel(picker)
			if (host)
				this.#slide(host, (index) => {
					for (const [position, button] of this.#find('[data-bs-slide-to]', picker).entries()) {
						button.classList.toggle('active', position === index)
						if (position === index) button.setAttribute('aria-current', 'true')
						else button.removeAttribute('aria-current')
					}
				})
		}
	}

	#slide(host: HTMLElement, execute: (index: number) => void): void {
		this.#listen(host, BOOTSTRAP_CAROUSEL_EVENTS.slide, (event) => {
			const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
			if (event.defaultPrevented || !isObject(detail)) return
			if ('to' in detail && isNumber(detail.to)) execute(detail.to)
		})
	}

	#play(): void {
		for (const button of this.#find('[data-media-play]')) {
			const host = this.#carousel(button)
			if (!host) continue
			this.#slide(host, (index) => this.#fill(host, index))
			this.#listen(button, 'click', () => {
				const playing = !this.#playing.has(host)
				showPane(button.querySelector('.level'), playing ? 1 : 0)
				// A slide that moves by itself stays silent; one that a person picks is read out.
				host.querySelector('.carousel-inner')?.setAttribute('aria-live', playing ? 'off' : 'polite')
				if (playing) {
					this.#playing.add(host)
					if (!this.#fills.has(host)) this.#fill(host, this.#index(host))
					this.#turn(host)
					return
				}
				this.#playing.delete(host)
				createBootstrapCarousel(host).pause()
				this.#fills.get(host)?.pause()
			})
			for (const name of ['mouseenter', 'mouseleave'])
				this.#listen(host, name, () => this.#turn(host))
			this.#listen(document, 'visibilitychange', () => this.#turn(host))
			this.#listen(this.#stillness, 'change', () => {
				if (this.#playing.has(host)) this.#fill(host, this.#index(host))
				this.#turn(host)
			})
			const sight = new IntersectionObserver((entries) => {
				if (entries.at(-1)?.isIntersecting) this.#seen.add(host)
				else this.#seen.delete(host)
				this.#turn(host)
			})
			sight.observe(host)
			this.#lifetime.signal.addEventListener('abort', () => sight.disconnect(), { once: true })
		}
	}

	#held(host: HTMLElement): boolean {
		return !this.#seen.has(host) || document.hidden || host.matches(':hover')
	}

	// Runs or stops a playing carousel and its fill together: under a pointer, out of view, and in a
	// hidden tab both wait.
	#turn(host: HTMLElement): void {
		if (!this.#playing.has(host)) return
		const fill = this.#fills.get(host)
		if (this.#held(host)) {
			createBootstrapCarousel(host).pause()
			fill?.pause()
			return
		}
		createBootstrapCarousel(host).start()
		if (fill === undefined) return
		// The engine gives the slide a whole interval again, so the rest of the segment takes that long.
		fill.updatePlaybackRate(1 - (fill.effect?.getComputedTiming().progress ?? 0))
		fill.play()
	}

	// Fills each segment before the current one, and grows the current one over the carousel's
	// interval. A carousel that rests, or a reader who prefers reduced motion, sees it full.
	#fill(host: HTMLElement, index: number): void {
		this.#fills.get(host)?.cancel()
		this.#fills.delete(host)
		const moving = this.#playing.has(host) && !this.#stillness.matches
		const bars = this.#find('.progress-bar', host.closest('figure') ?? host)
		for (const [position, bar] of bars.entries())
			bar.classList.toggle('flex-grow-1', position < index || (position === index && !moving))
		if (!moving) return
		const fill = bars[index]?.animate(
			{ flexGrow: [0, 1] },
			{ duration: Number(host.dataset.bsInterval), fill: 'forwards' },
		)
		if (fill === undefined) return
		this.#fills.set(host, fill)
		if (this.#held(host)) fill.pause()
	}

	#strip(): void {
		for (const strip of this.#find('[data-media-strip]')) {
			const figure = strip.closest('figure')
			if (!figure) continue
			const cards = [...strip.children].filter((card) => card instanceof HTMLElement)
			const moves = this.#find('[data-media-move]', figure)
			for (const button of moves)
				this.#listen(button, 'click', () => {
					if (button.getAttribute('aria-disabled') !== 'true')
						this.#move(strip, cards, Number(button.dataset.mediaMove))
				})
			this.#listen(strip, 'scrollend', () => {
				this.#aims.delete(strip)
				this.#bound(strip, moves)
			})
			// A strip that changes width can leave its end without a scroll.
			const size = new ResizeObserver(() => this.#bound(strip, moves))
			size.observe(strip)
			this.#lifetime.signal.addEventListener('abort', () => size.disconnect(), { once: true })
			this.#listen(strip, 'scrollsnapchange', (event) => {
				const index = cards.findIndex((card) => card === Reflect.get(event, 'snapTargetInline'))
				const name = cards[index]?.querySelector('.card-title')?.textContent.trim()
				const line = figure.querySelector<HTMLElement>('[data-tone]')
				if (line && name !== undefined)
					writeState(line, `Card ${index + 1} of ${cards.length}: ${name}`, 'secondary')
			})
		}
	}

	// Marks the button that has no card left on its side. It stays focusable, so the focus holds.
	#bound(strip: HTMLElement, moves: readonly HTMLElement[]): void {
		const room = strip.scrollWidth - strip.clientWidth
		for (const button of moves) {
			const spent =
				button.dataset.mediaMove === '1' ? strip.scrollLeft > room - 1 : strip.scrollLeft < 1
			button.setAttribute('aria-disabled', String(spent))
		}
	}

	// Scrolls to the card one step from the current one, which is the first whose start edge is in view.
	#move(strip: HTMLElement, cards: readonly HTMLElement[], step: number): void {
		const origin = cards[0]?.offsetLeft ?? 0
		const current = cards.findIndex((card) => card.offsetLeft - origin > strip.scrollLeft - 1)
		const index = Math.max(0, Math.min(cards.length - 1, (this.#aims.get(strip) ?? current) + step))
		this.#aims.set(strip, index)
		strip.scrollTo({
			left: (cards[index]?.offsetLeft ?? origin) - origin,
			behavior: this.#stillness.matches ? 'instant' : 'smooth',
		})
	}
}
