import type {
	VeneerComponentInterface,
	VeneerListboxQuery,
	VeneerPaletteInterface,
} from '@src/browser'
import {
	BOOTSTRAP_MODAL_EVENTS,
	VENEER_COPIER_EVENTS,
	computeListboxMatch,
	computeListboxEntry,
	createVeneerFullscreen,
	createVeneerPalette,
	readListboxOption,
} from '@src/browser'
import { FULLSCREEN_STATUS } from '../constants.js'
import {
	delayAnswer,
	describeFound,
	findExample,
	inferModifier,
	showPane,
	writeState,
} from '../helpers.js'

/** Runs the command palette specimens from their own controls; nothing opens on load, and the sample source fetches nothing. */
export class CommandPalette implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #palettes = new Map<HTMLElement, VeneerPaletteInterface>()
	// The palettes whose sample source fails its next search.
	readonly #failing = new Set<HTMLElement>()
	// The rows a palette with a sample source shows under an empty field.
	readonly #starts = new Map<HTMLElement, readonly Element[]>()
	// Holds the steps that return each specimen to its authored state.
	readonly #resets: Array<() => void> = []
	// The choice a palette proposed last, which the click of its option carries out after the close.
	#secondary = false
	#query: string | undefined

	/** Binds every palette specimen inside the host.
	 * @param element - The element that holds the palettes, their buttons, and their state lines.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#lines()
		this.#modifiers()
		for (const host of element.querySelectorAll<HTMLElement>('[data-vn-palette]')) this.#bind(host)
		this.#pages()
		this.#note()
		this.#listen(element, 'click', (event) => {
			const option =
				event.target instanceof Element
					? event.target.closest<HTMLElement>('[data-vn-palette] [role="option"]')
					: null
			if (option) this.#run(option)
		})
	}

	/** Returns the element that holds the command palette specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners and their palettes. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every palette and listener, and returns each specimen to its authored state. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const palette of this.#palettes.values()) palette.destroy()
		for (const reset of this.#resets) reset()
		this.#palettes.clear()
		this.#failing.clear()
	}

	#listen(target: EventTarget, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Writes the state line of the specimen that holds the element.
	#say(within: Element, text: string): void {
		const line = findExample(within).querySelector<HTMLElement>('[data-palette-state]')
		if (line) writeState(line, text, 'secondary')
	}

	#lines(): void {
		for (const line of this.#element.querySelectorAll<HTMLElement>('[data-palette-state]')) {
			const text = line.children[1]?.textContent ?? ''
			this.#resets.push(() => writeState(line, text, 'secondary'))
		}
	}

	// Names the key of each shortcut as the person's keyboard does, in the page and in its templates.
	#modifiers(): void {
		const name = inferModifier(navigator.userAgent)
		const roots = [this.#element, ...this.#element.querySelectorAll('template')]
		for (const root of roots)
			for (const key of (root instanceof HTMLTemplateElement
				? root.content
				: root
			).querySelectorAll('[data-palette-modifier]')) {
				const authored = key.textContent
				if (authored === name) continue
				key.textContent = name
				this.#resets.push(() => {
					key.textContent = authored
				})
			}
	}

	#bind(host: HTMLElement): void {
		const words = host.querySelector('[data-vn-empty]')?.textContent ?? ''
		const { paletteRecent } = host.dataset
		const palette = createVeneerPalette(host, {
			describe: (count, query, barred, more) => describeFound(words, count, query, barred, more),
			...(paletteRecent === undefined
				? {}
				: { recent: { limit: 3, values: paletteRecent.split(' ') } }),
			on: {
				query: (event) => this.#ask(host, event.detail),
				select: (event) => {
					const { option, query, secondary } = event.detail
					// A row that carries the typed text has no work to do before a text stands in the field.
					if (query === '') event.preventDefault()
					this.#query = query
					this.#secondary = secondary && option.dataset.paletteSecond !== undefined
				},
				state: (event) => {
					for (const chord of host.querySelectorAll('[data-palette-chord]'))
						chord.classList.toggle(
							'invisible',
							chord.closest('[role="option"]') !== event.detail.current,
						)
				},
			},
		})
		this.#palettes.set(host, palette)
		const chords = [...host.querySelectorAll('[data-palette-chord]')]
		this.#resets.push(() => {
			for (const chord of chords) chord.classList.add('invisible')
			for (const text of host.querySelectorAll('[data-vn-query]')) text.textContent = ''
		})
		if (host.dataset.vnFilter === 'none') this.#source(host)
	}

	// Carries out a chosen option: its switch, its status, its note, and its state line.
	#run(option: HTMLElement): void {
		const { paletteSay, paletteSecond, palettePane, paletteStatus, paletteToggle } = option.dataset
		if (paletteToggle !== undefined)
			this.#switch(option, paletteToggle, option.getAttribute('aria-checked') !== 'true')
		if (paletteStatus !== undefined) this.#set(option, paletteStatus)
		if (palettePane !== undefined) this.#show(Number(palettePane))
		const text = this.#secondary ? paletteSecond : paletteSay
		if (text !== undefined)
			this.#say(option, this.#query === undefined ? text : `${text} “${this.#query}”`)
	}

	// Checks or clears an option, which shows its state in a check and speaks it.
	#check(option: Element, checked: boolean): void {
		option.setAttribute('aria-checked', String(checked))
		option.querySelector('[data-palette-check]')?.classList.toggle('invisible', !checked)
	}

	// Shows or hides a part of the list on the page. The part keeps its room, so the list stands still.
	#switch(option: Element, name: string, on: boolean): void {
		this.#check(option, on)
		const value = option.querySelector('[data-palette-value]')
		if (value) value.textContent = on ? 'On' : 'Off'
		for (const part of findExample(option).querySelectorAll('[data-palette-part]'))
			if (part.getAttribute('data-palette-part') === name) part.classList.toggle('invisible', !on)
	}

	#set(option: Element, status: string): void {
		const host = option.closest('[data-vn-palette]')
		for (const choice of host?.querySelectorAll<HTMLElement>('[data-palette-status]') ?? [])
			this.#check(choice, choice.dataset.paletteStatus === status)
		const value = host?.querySelector('[data-palette-value]')
		if (value) value.textContent = status
	}

	#pages(): void {
		for (const option of this.#element.querySelectorAll('[data-palette-toggle]')) {
			const on = option.getAttribute('aria-checked') === 'true'
			const name = option.getAttribute('data-palette-toggle') ?? ''
			this.#resets.push(() => this.#switch(option, name, on))
		}
		for (const option of this.#element.querySelectorAll<HTMLElement>(
			'[data-palette-status][aria-checked="true"]',
		))
			this.#resets.push(() => this.#set(option, option.dataset.paletteStatus ?? ''))
		for (const button of this.#element.querySelectorAll<HTMLElement>('[data-palette-open]'))
			this.#listen(button, 'click', () => {
				const host = findExample(button).querySelector<HTMLElement>('[data-vn-palette]')
				if (!host) return
				this.#palettes.get(host)?.open({
					page: button.dataset.paletteOpen ?? '',
					label: button.dataset.paletteName ?? '',
				})
			})
	}

	// Reports the copy of the note and the full screen of its preview, which their own engines run.
	#note(): void {
		const note = this.#element.querySelector<HTMLElement>('#command-palette-note')
		const preview = this.#element.querySelector<HTMLElement>('#command-palette-preview')
		if (!note || !preview) return
		this.#listen(note, VENEER_COPIER_EVENTS.result, (event) => {
			const failed = event instanceof CustomEvent && 'error' in event.detail
			this.#say(note, failed ? 'The browser refused the copy.' : 'The note is copied.')
		})
		const fullscreen = createVeneerFullscreen(preview, {
			on: {
				change: (event) =>
					this.#say(
						preview,
						event.detail.active ? 'The note fills the screen.' : 'The note is back on the page.',
					),
				error: () => this.#say(preview, FULLSCREEN_STATUS.refused),
			},
		})
		this.#resets.push(() => {
			fullscreen.destroy()
			this.#show(0)
		})
	}

	// Shows the note in pane 0 and its absence in pane 1, each with the commands that apply to it.
	#show(pane: number): void {
		showPane(this.#element.querySelector('[data-palette-panes]'), pane)
		for (const option of this.#element.querySelectorAll('[data-palette-note]'))
			this.#exclude(option, pane === 1)
		const restore = this.#element.querySelector('[data-palette-pane="0"]')
		if (restore) this.#exclude(restore, pane === 0)
	}

	// Takes an option out of its list, or gives it back. The attribute is written over the palette's
	// own `hidden` too, because the palette leaves out an option that someone else hid.
	#exclude(option: Element, out: boolean): void {
		if (out) option.setAttribute('hidden', '')
		else option.removeAttribute('hidden')
	}

	// Binds the sample source of a palette: its schedule, which starts on each opening, and Retry.
	#source(host: HTMLElement): void {
		const group = host.querySelector('[data-palette-source]')
		if (!group) return
		const authored = [...group.childNodes]
		this.#starts.set(host, this.#rows(group))
		this.#listen(host, BOOTSTRAP_MODAL_EVENTS.show, () => {
			if (host.dataset.paletteFails !== undefined) this.#failing.add(host)
		})
		const retry = host.querySelector('[data-palette-retry]')
		if (retry) this.#listen(retry, 'click', () => this.#palettes.get(host)?.choices?.retry())
		this.#resets.push(() => {
			group.replaceChildren(...authored)
			host.removeAttribute('aria-busy')
			for (const option of host.querySelectorAll('[data-palette-local] [role="option"]'))
				this.#exclude(option, false)
		})
	}

	// Returns the rows the source writes, which leaves out a row that stands under every text.
	#rows(group: Element): readonly Element[] {
		return [...group.querySelectorAll('[role="option"]:not([data-vn-pinned])')]
	}

	// Answers a text the way an application's service does: later, and one time with a failure. An
	// empty field needs no service, because its rows stand on the page.
	#ask(host: HTMLElement, { query, signal }: VeneerListboxQuery): void {
		if (query.trim() === '') {
			this.#answer(host, '')
			return
		}
		delayAnswer(signal, () => {
			if (this.#failing.delete(host)) this.#palettes.get(host)?.choices?.fail()
			else this.#answer(host, query)
		})
	}

	#answer(host: HTMLElement, query: string): void {
		this.#draw(host, query)
		host.setAttribute('aria-busy', 'false')
	}

	// Writes the records that match the text, and leaves out each list and command that does not.
	#draw(host: HTMLElement, query: string): void {
		const group = host.querySelector('[data-palette-source]')
		const source = host.parentElement?.querySelector<HTMLTemplateElement>(
			'template[data-palette-records]',
		)
		if (!group || !source) return
		const rows =
			query === ''
				? (this.#starts.get(host) ?? [])
				: [...source.content.querySelectorAll<HTMLElement>('[role="option"]')]
						.filter((option) => this.#matches(option, query))
						.map((option) => option.cloneNode(true))
		for (const row of this.#rows(group)) row.remove()
		const pinned = group.querySelector('[data-vn-pinned]')
		if (pinned) pinned.before(...rows)
		else group.append(...rows)
		for (const option of host.querySelectorAll<HTMLElement>('[data-palette-local] [role="option"]'))
			this.#exclude(option, !this.#matches(option, query))
	}

	#matches(option: HTMLElement, query: string): boolean {
		const { label } = readListboxOption(option)
		const words = computeListboxEntry(label, label, option.dataset.vnKeywords ?? '')
		return computeListboxMatch(words, query) !== undefined
	}
}
