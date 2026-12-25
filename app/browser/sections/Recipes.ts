import type { ComponentInterface } from '@src/browser'
import type { RecipeTone } from '../types.js'
import { createVeneerIntake } from '@src/browser'
import { describeFileRefusal } from '../helpers.js'

/** Runs the recipe specimens from their own controls; nothing starts on load. */
export class Recipes implements ComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #timers = new Map<HTMLElement, number>()
	// How many papers the page-wide drop took.
	#papers = 0

	/** Binds every recipe inside the host.
	 * @param element - The element that holds the recipe specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#say()
		this.#rows()
		this.#note()
		this.#drop()
		this.#work()
		this.#rate()
		this.#count()
		this.#block()
		this.#address()
	}

	/** Returns the element that holds the recipe specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the recipes have released their listeners and timers. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops the work in progress and releases every listener. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const timer of this.#timers.values()) window.clearInterval(timer)
		this.#timers.clear()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	// Stands for the application's request: the callback runs after the delay unless destroy ends it.
	#delay(owner: HTMLElement, execute: () => void): void {
		this.#timers.set(
			owner,
			window.setTimeout(() => {
				this.#timers.delete(owner)
				execute()
			}, 600),
		)
	}

	// Swaps the tint of a surface and the glyph that stands in it; no tone leaves both unpainted.
	// The neutral tone keeps its glyph and takes no fill, so a reserved line reads as space.
	#paint(surface: HTMLElement, glyph: Element, tone?: RecipeTone, busy = false): void {
		const held = surface.dataset.recipesState
		surface.classList.remove(`bg-${held}-subtle`, `text-${held}-emphasis`)
		glyph.classList.remove(`status-dot-${held}`)
		glyph.classList.toggle('status-dot', !busy)
		glyph.classList.toggle('spinner-border', busy)
		glyph.classList.toggle('spinner-border-sm', busy)
		glyph.classList.toggle('invisible', tone === undefined)
		surface.dataset.recipesState = tone ?? ''
		if (tone === undefined) return
		surface.classList.toggle(`bg-${tone}-subtle`, tone !== 'secondary')
		surface.classList.add(`text-${tone}-emphasis`)
		if (!busy) glyph.classList.add(`status-dot-${tone}`)
	}

	// Writes a state line: its tint, its glyph, and its words. Equal words stay unwritten, so the
	// live region speaks each phase one time.
	#state(line: HTMLElement, text: string, tone?: RecipeTone, busy = false): void {
		const [glyph, words] = line.children
		if (glyph === undefined || words === undefined) return
		if (words.textContent === text) return
		this.#paint(line, glyph, tone, busy)
		words.textContent = text
	}

	// Shows one pane of a level swap, whose cell keeps the size of its largest pane.
	#swap(level: Element | null, index: number): void {
		for (const [position, pane] of [...(level?.children ?? [])].entries())
			pane.classList.toggle('active', position === index)
	}

	// Names the current local time as the 24-hour clock reads it.
	#clock(): string {
		return new Date().toTimeString().slice(0, 5)
	}

	#say(): void {
		for (const button of this.#element.querySelectorAll<HTMLButtonElement>('[data-recipes-say]')) {
			const line = button.closest('.card')?.querySelector('[data-recipes-line]')
			this.#listen(button, 'click', () => {
				if (line) line.textContent = button.dataset.recipesSay ?? ''
			})
		}
	}

	#rows(): void {
		const list = this.#element.querySelector<HTMLElement>('[data-recipes-rows]')
		const line = list?.closest('.card')?.querySelector('[data-recipes-line]')
		if (!list || !line) return
		const rows = list.querySelectorAll<HTMLButtonElement>('button')
		for (const row of rows)
			this.#listen(row, 'click', () => {
				for (const other of rows) {
					other.classList.toggle('active', other === row)
					if (other === row) other.setAttribute('aria-current', 'true')
					else other.removeAttribute('aria-current')
				}
				line.textContent = row.dataset.recipesDetail ?? ''
			})
	}

	#note(): void {
		const form = this.#element.querySelector<HTMLFormElement>('[data-recipes-note]')
		const box = form?.querySelector<HTMLElement>('[data-recipes-field]')
		const chip = box?.querySelector('[data-recipes-chip]')
		const name = chip?.querySelector('span')
		const remove = chip?.querySelector('button')
		const input = box?.querySelector('input')
		const line = form?.querySelector('[data-recipes-line]')
		if (!form || !box || !chip || !name || !remove || !input || !line) return
		for (const button of form.querySelectorAll<HTMLButtonElement>('[data-recipes-pick]'))
			this.#listen(button, 'click', () => {
				const code = button.dataset.recipesPick ?? ''
				name.textContent = code
				remove.setAttribute('aria-label', `Remove ${code}`)
				if (!chip.isConnected) box.prepend(chip)
				line.textContent = ''
				input.focus()
			})
		// The box wears its ring while it holds focus, so a press inside it leaves focus in the input.
		this.#listen(box, 'mousedown', (event) => {
			if (event.target === input) return
			event.preventDefault()
			input.focus()
		})
		this.#listen(box, 'click', (event) => {
			if (event.target === remove) chip.remove()
		})
		this.#listen(input, 'keydown', (event) => {
			if (event instanceof KeyboardEvent && event.key === 'Backspace' && input.value === '')
				chip.remove()
		})
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			const open = chip.isConnected
			const written = input.value.trim() !== ''
			line.textContent = !open
				? 'Open a parcel first.'
				: written
					? `Added to ${name.textContent}.`
					: 'Enter a note first.'
			if (open && written) input.value = ''
			else input.focus()
		})
	}

	#drop(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-vn-intake]')
		const input = host?.querySelector('input')
		const line = host?.querySelector<HTMLElement>('[data-recipes-state]')
		const browse = host?.querySelector<HTMLElement>('[data-recipes-browse]')
		if (!host || !input || !line || !browse) return
		const intake = createVeneerIntake(host, input, {
			on: {
				accept: (event) => {
					const { files } = event.detail
					this.#papers += files.length
					const added = files.length === 1 ? files[0]?.name : `${files.length} files`
					// The count changes with each batch, so an equal batch still changes the line.
					this.#state(line, `Added ${added}. ${this.#papers} held on this page.`, 'success')
				},
				refuse: (event) => {
					const { files, issues } = event.detail
					const [issue] = issues
					if (!issue) return
					// The unreadable-entry sentence runs past the two lines the status reserves on a phone.
					const reason =
						issue.reason === 'payload'
							? 'An entry could not be read as a file.'
							: describeFileRefusal(issue, files)
					this.#state(line, `Refused. ${reason}`, 'danger')
				},
			},
		})
		this.#lifetime.signal.addEventListener('abort', () => intake.destroy(), { once: true })
		this.#listen(browse, 'click', () => input.click())
	}

	#work(): void {
		const run = this.#element.querySelector<HTMLElement>('[data-recipes-run]')
		const card = run?.closest('.card')
		const line = card?.querySelector<HTMLElement>('[data-recipes-state]')
		const fault = card?.querySelector('input')
		if (!run || !card || !line || !fault) return
		this.#listen(run, 'click', () => {
			const timer = this.#timers.get(run)
			if (timer !== undefined) {
				const left =
					12 - Number(card.querySelector<HTMLElement>('[data-recipes-count]')?.dataset.recipesCount)
				this.#finish(
					run,
					line,
					'secondary',
					'Stopped',
					`Stopped. ${left} ${left === 1 ? 'check' : 'checks'} not run.`,
				)
				return
			}
			const started = performance.now()
			const failing = fault.checked
			this.#swap(run.firstElementChild, 1)
			this.#advance(run, line, 0, false)
			this.#timers.set(
				run,
				window.setInterval(
					() => this.#advance(run, line, performance.now() - started, failing),
					100,
				),
			)
		})
	}

	// Draws the working line for the time spent. Each step runs three checks of 200 ms.
	#advance(run: HTMLElement, line: HTMLElement, spent: number, failing: boolean): void {
		const card = run.closest('.card')
		const steps = card?.querySelectorAll<HTMLElement>('[data-recipes-phase]') ?? []
		const fault = [...steps].findIndex((step) => step.dataset.recipesFault !== undefined)
		const limit = failing ? fault * 3 + 1 : steps.length * 3
		const done = Math.min(limit, Math.floor(spent / 200))
		const count = card?.querySelector<HTMLElement>('[data-recipes-count]')
		const time = card?.querySelector('time')
		if (!count || !time) return
		count.dataset.recipesCount = String(done)
		count.textContent = `${String(done).padStart(2, '\u00a0')} of ${steps.length * 3}`
		const seconds = Math.floor(spent / 1000)
		time.dateTime = `PT${seconds}S`
		time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
		for (const [index, step] of [...steps].entries()) {
			if (done >= index * 3 + 3) this.#step(step, 'success', 'Done')
			else if (done >= index * 3) this.#step(step, 'primary', 'Working')
			else this.#step(step, 'light', 'Waiting')
		}
		const current = steps[Math.floor(done / 3)]
		if (done < limit) this.#state(line, current?.dataset.recipesPhase ?? '', 'primary', true)
		else if (failing)
			this.#finish(run, line, 'danger', 'Failed', current?.dataset.recipesFault ?? '')
		else this.#finish(run, line, 'success', 'Done', `Done. ${limit} checks passed.`)
	}

	// Ends the work: the step in progress takes the ending, and each step after it reads Skipped.
	#finish(run: HTMLElement, line: HTMLElement, tone: RecipeTone, word: string, text: string): void {
		window.clearInterval(this.#timers.get(run))
		this.#timers.delete(run)
		for (const step of run
			.closest('.card')
			?.querySelectorAll<HTMLElement>('[data-recipes-phase]') ?? []) {
			const held = step.querySelector<HTMLElement>('.badge')?.dataset.recipesState
			if (held === 'primary') this.#step(step, tone, word)
			else if (held === 'light') this.#step(step, 'secondary', 'Skipped')
		}
		this.#state(line, text, tone)
		this.#swap(run.firstElementChild, 0)
	}

	#step(step: HTMLElement, tone: RecipeTone, word: string): void {
		const glyph = step.firstElementChild
		const badge = step.querySelector<HTMLElement>('.badge')
		if (!glyph || !badge || badge.textContent === word) return
		this.#paint(badge, glyph, tone)
		badge.textContent = word
	}

	#rate(): void {
		const form = this.#element.querySelector<HTMLFormElement>('[data-recipes-rate]')
		const input = form?.querySelector('input')
		const save = form?.querySelector<HTMLButtonElement>('[type="submit"]')
		const undo = form?.querySelector<HTMLButtonElement>('[data-recipes-undo]')
		const line = form?.querySelector<HTMLElement>('[data-recipes-state]')
		if (!form || !input || !save || !undo || !line) return
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			if (this.#timers.has(form)) return
			const typed = input.value.trim()
			const rate = Number(typed)
			const refusal =
				typed !== '' && !/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/u.test(typed)
					? 'Enter it as 148.50.'
					: rate === 0
						? 'Enter a rate.'
						: rate > 200
							? 'The limit is 200.00.'
							: undefined
			this.#hold(save, true)
			input.readOnly = true
			undo.classList.add('invisible')
			this.#state(line, '')
			this.#delay(form, () => {
				this.#hold(save, false)
				input.readOnly = false
				input.classList.toggle('is-invalid', refusal !== undefined)
				input.setAttribute('aria-invalid', String(refusal !== undefined))
				if (refusal !== undefined) {
					this.#state(line, `Not saved. ${refusal}`, 'danger')
					return
				}
				const text = rate.toFixed(2)
				// The field's default value is the saved value, so Undo restores the value it replaced.
				undo.dataset.recipesUndo = input.defaultValue
				input.defaultValue = text
				input.value = text
				this.#state(line, `Saved ${text} at ${this.#clock()}.`, 'success')
				undo.classList.remove('invisible')
			})
		})
		this.#listen(undo, 'click', () => {
			const text = undo.dataset.recipesUndo ?? ''
			input.defaultValue = text
			input.value = text
			save.focus()
			undo.classList.add('invisible')
			this.#state(line, `Undone. The rate is ${text}.`, 'secondary')
		})
	}

	// Paints a button as disabled and leaves it focusable, so the person who pressed it keeps their
	// place; the listener refuses a press while the button is held.
	#hold(button: HTMLElement, held: boolean): void {
		this.#swap(button.querySelector('.level'), held ? 1 : 0)
		button.setAttribute('aria-disabled', String(held))
	}

	#count(): void {
		const read = this.#element.querySelector<HTMLElement>('[data-recipes-read]')
		const badge = read?.querySelector<HTMLElement>('[data-recipes-badge]')
		const [figure, noun] = badge?.children ?? []
		if (!read || !badge || !figure || !noun) return
		for (const button of [
			read,
			...this.#element.querySelectorAll<HTMLElement>('[data-recipes-add]'),
		])
			this.#listen(button, 'click', () => {
				const count =
					button === read
						? 0
						: Number(badge.dataset.recipesBadge) + Number(button.dataset.recipesAdd)
				badge.dataset.recipesBadge = String(count)
				badge.classList.toggle('invisible', count === 0)
				figure.textContent = count > 99 ? '99+' : String(count)
				noun.textContent = count === 1 ? ' unread notice' : ' unread notices'
			})
	}

	#block(): void {
		const block = this.#element.querySelector<HTMLElement>('[data-recipes-block]')
		const card = block?.closest('.card')
		const load = card?.querySelector<HTMLElement>('[data-recipes-load]')
		const retry = block?.querySelector<HTMLElement>('[data-recipes-retry]')
		const offline = card?.querySelector('input')
		if (!block || !load || !retry || !offline) return
		for (const button of [load, retry])
			this.#listen(button, 'click', () => {
				if (this.#timers.has(block)) return
				// Retry leaves with the failed pane, so focus moves to the button that stays.
				if (button === retry) load.focus()
				load.setAttribute('aria-disabled', 'true')
				block.setAttribute('aria-busy', 'true')
				this.#swap(block.firstElementChild, 0)
				this.#delay(block, () => {
					load.setAttribute('aria-disabled', 'false')
					block.setAttribute('aria-busy', 'false')
					this.#swap(block.firstElementChild, offline.checked ? 2 : 1)
				})
			})
	}

	#address(): void {
		const form = this.#element.querySelector<HTMLFormElement>('[data-recipes-address]')
		const input = form?.querySelector('input')
		const save = form?.querySelector<HTMLElement>('[type="submit"]')
		const fill = form?.querySelector<HTMLElement>('[data-recipes-fill]')
		const line = form?.querySelector<HTMLElement>('[data-recipes-state]')
		if (!form || !input || !save || !fill || !line) return
		this.#listen(input, 'input', () => this.#state(line, 'Unsaved changes', 'warning'))
		this.#listen(fill, 'click', () => {
			if (this.#timers.has(form)) return
			input.value = fill.dataset.recipesFill ?? ''
			this.#state(line, 'Unsaved changes', 'warning')
		})
		this.#listen(form, 'submit', (event) => {
			event.preventDefault()
			if (this.#timers.has(form)) return
			save.setAttribute('aria-disabled', 'true')
			input.readOnly = true
			this.#state(line, 'Saving', 'primary')
			this.#delay(form, () => {
				save.setAttribute('aria-disabled', 'false')
				input.readOnly = false
				if (input.value.trim() === '') this.#state(line, 'Not saved. Enter an address.', 'danger')
				else this.#state(line, `Saved at ${this.#clock()}`, 'success')
			})
		})
	}
}
