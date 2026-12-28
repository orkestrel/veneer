import type { VeneerComponentInterface, VeneerFormInterface } from '@src/browser'
import { createVeneerForm, createVeneerInterval } from '@src/browser'
import type { FieldTone } from '../types.js'

/** Runs the field and range specimens from their own controls; nothing starts on load. */
export class Fields implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds every pattern inside the host.
	 * @param element - The element that holds the field specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#files()
		this.#weights()
		this.#formats()
		this.#steppers()
		this.#messages()
		this.#carriers()
		this.#pickers()
		this.#edits()
		this.#values()
		this.#prices()
		this.#spans()
		this.#loads()
	}

	/** Returns the element that holds the field specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener. */
	destroy(): void {
		this.#lifetime.abort()
	}

	#listen(target: HTMLElement, name: string, execute: (event: Event) => void): void {
		target.addEventListener(name, execute, { signal: this.#lifetime.signal })
	}

	#hosts(name: string): readonly HTMLElement[] {
		return [...this.#element.querySelectorAll<HTMLElement>(`[data-fields-${name}]`)]
	}

	// Moves the tint and the glyph of one state together; the glyph's symbol ends in the tone. A status
	// line takes no fill in the neutral tone, and a badge and a joined glyph take one in every tone.
	#tint(state: HTMLElement, tone: FieldTone): void {
		const held = state.dataset.fieldsState
		if (held === undefined || held === tone) return
		state.classList.remove(`bg-${held}-subtle`, `text-${held}-emphasis`)
		state.classList.toggle(
			`bg-${tone}-subtle`,
			tone !== 'secondary' || state.querySelector('[role="status"]') === null,
		)
		state.classList.add(`text-${tone}-emphasis`)
		state.dataset.fieldsState = tone
		const glyph = state.querySelector('use')
		glyph?.setAttribute('href', (glyph.getAttribute('href') ?? '').replace(/[^-]+$/u, tone))
	}

	// Writes the live line only when its words change, so a held state speaks one time.
	#say(host: ParentNode, text: string, tone: FieldTone): void {
		const line = host.querySelector('[role="status"]')
		const state = line?.closest<HTMLElement>('[data-fields-state]')
		if (!line || !state) return
		this.#tint(state, tone)
		if (line.textContent !== text) line.textContent = text
	}

	#mark(input: HTMLInputElement, refused: boolean): void {
		input.classList.toggle('is-invalid', refused)
		input.setAttribute('aria-invalid', String(refused))
	}

	#files(): void {
		for (const host of this.#hosts('files')) {
			const rows = [...host.querySelectorAll<HTMLElement>('[data-fields-file]')]
			for (const row of rows) {
				const input = row.querySelector('input')
				const state = row.querySelector<HTMLElement>('[data-fields-state]')
				const word = row.querySelector('[data-fields-word]')
				const name = row.querySelector('[data-fields-name]')
				if (!input || !state || !word || !name) continue
				this.#listen(input, 'change', () => {
					const file = input.files?.[0]
					const refused = file !== undefined && !/\.pdf$/iu.test(file.name)
					// A refused file leaves the field, so no form sends it.
					if (refused) input.value = ''
					this.#tint(state, refused ? 'danger' : file ? 'success' : 'secondary')
					word.textContent = refused ? 'Refused' : file ? 'Attached' : 'Missing'
					name.textContent = file?.name ?? 'No file'
					const held = rows.filter((entry) => entry.querySelector('input')?.files?.length).length
					this.#say(
						host,
						refused
							? 'Refused. Choose a PDF file.'
							: held === rows.length
								? `All ${held} files attached.`
								: `${held} of ${rows.length} files attached.`,
						refused ? 'danger' : held === rows.length ? 'success' : 'secondary',
					)
				})
			}
		}
	}

	#weights(): void {
		for (const host of this.#hosts('weight')) {
			const input = host.querySelector('input')
			const glyph = host.querySelector<HTMLElement>('.input-group [data-fields-state]')
			if (!input || !glyph) continue
			const limit = Number(input.dataset.fieldsLimit)
			this.#listen(input, 'input', () => {
				const { valid, rangeOverflow } = input.validity
				const blank = input.value === '' && valid
				const over = input.valueAsNumber > limit
				const tone = blank ? 'secondary' : !valid ? 'danger' : over ? 'warning' : 'success'
				for (const edge of ['warning', 'success'])
					input.classList.toggle(`border-${edge}`, edge === tone)
				this.#mark(input, tone === 'danger')
				this.#tint(glyph, tone)
				this.#say(
					host,
					blank
						? 'No weight written.'
						: rangeOverflow
							? 'Too heavy. No truck takes this weight.'
							: !valid
								? 'Not a weight in whole kilograms.'
								: over
									? 'Over the limit. The rate rises.'
									: 'Inside the lane limit.',
					tone,
				)
			})
		}
	}

	// Returns the text in its written form, or nothing for a text that has none.
	#format(kind: string | undefined, text: string): string | undefined {
		if (kind === 'card') {
			const digits = text.replace(/[\s-]/gu, '')
			return /^\d{16}$/u.test(digits) ? digits.replace(/\d{4}(?=\d)/gu, '$& ') : undefined
		}
		if (kind === 'date') {
			const parts =
				/^(\d{4})(\d{2})(\d{2})$/u.exec(text) ??
				/^(\d{4})[\s./-](\d{1,2})[\s./-](\d{1,2})$/u.exec(text)
			const [year = '', month = '', day = ''] = parts?.slice(1) ?? []
			const date = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00Z`)
			// A day past the month's end parses as a day of the month after it.
			return date.getUTCDate() === Number(day)
				? [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-')
				: undefined
		}
		const amount = text.replace(/[\s,]/gu, '')
		return /^\d{1,12}(?:\.\d{1,2})?$/u.test(amount) ? this.#money(Number(amount)) : undefined
	}

	#money(amount: number): string {
		return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
	}

	// Formats on `change`, which fires when the reader leaves the field, so the caret never moves.
	#formats(): void {
		for (const host of this.#hosts('formats'))
			for (const input of host.querySelectorAll<HTMLInputElement>('[data-fields-format]'))
				this.#listen(input, 'change', () => {
					const label = input.labels?.[0]?.textContent.trim() ?? ''
					const text = input.value.trim()
					const written = this.#format(input.dataset.fieldsFormat, text)
					const refused = text !== '' && written === undefined
					input.value = written ?? text
					this.#mark(input, refused)
					this.#say(
						host,
						refused
							? `${label} needs ${input.dataset.fieldsNeed}.`
							: text === ''
								? `${label} is empty.`
								: `${label} written.`,
						refused ? 'danger' : text === '' ? 'secondary' : 'success',
					)
				})
	}

	#steppers(): void {
		for (const host of this.#hosts('stepper')) {
			const input = host.querySelector('input')
			const buttons = [...host.querySelectorAll<HTMLElement>('[data-fields-step]')]
			if (!input) continue
			for (const button of buttons)
				this.#listen(button, 'click', () => {
					if (button.getAttribute('aria-disabled') === 'true') return
					if (button.dataset.fieldsStep === 'up') input.stepUp()
					else input.stepDown()
					this.#step(host, input, buttons)
				})
			this.#listen(input, 'input', () => this.#step(host, input, buttons))
		}
	}

	// Holds a button back at its limit by `aria-disabled`, so the button keeps the focus it has.
	#step(host: HTMLElement, input: HTMLInputElement, buttons: readonly HTMLElement[]): void {
		const valid = input.validity.valid && input.value !== ''
		const [full, least] = [input.value === input.max, input.value === input.min]
		for (const button of buttons) {
			const held = button.dataset.fieldsStep === 'up' ? full : least
			button.classList.toggle('disabled', held)
			button.setAttribute('aria-disabled', String(held))
		}
		this.#mark(input, !valid)
		this.#say(
			host,
			!valid
				? `Book ${input.min} to ${input.max} pallets.`
				: full
					? `Trailer full at ${input.max} pallets.`
					: `${input.value} of ${input.max} pallets booked.`,
			!valid ? 'danger' : full ? 'warning' : 'secondary',
		)
	}

	#messages(): void {
		for (const form of this.#hosts('message')) {
			const text = form.querySelector('textarea')
			const count = form.querySelector('[data-fields-count]')
			if (!(form instanceof HTMLFormElement) || !text || !count) continue
			const adapter = createVeneerForm(form, {
				guarded: false,
				on: {
					submit: () => {
						adapter.document.clear()
						count.textContent = '0'
						this.#say(form, 'Sent to Northline Freight.', 'success')
						text.focus()
					},
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => adapter.destroy(), { once: true })
			this.#listen(text, 'input', () => this.#count(form, text, count))
			for (const button of form.querySelectorAll<HTMLElement>('[data-fields-wrap]'))
				this.#listen(button, 'click', () => {
					const mark = button.dataset.fieldsWrap ?? ''
					const { selectionStart: start, selectionEnd: end, value } = text
					this.#write(
						form,
						text,
						count,
						`${value.slice(0, start)}${mark}${value.slice(start, end)}${mark}${value.slice(end)}`,
						[start + mark.length, end + mark.length],
					)
				})
			for (const button of form.querySelectorAll<HTMLElement>('[data-fields-prefix]'))
				this.#listen(button, 'click', () => {
					const mark = button.dataset.fieldsPrefix ?? ''
					const { selectionStart: start, selectionEnd: end, value } = text
					const line = value.lastIndexOf('\n', start - 1) + 1
					const marked = value.startsWith(mark, line)
					const shift = marked ? -mark.length : mark.length
					this.#write(
						form,
						text,
						count,
						`${value.slice(0, line)}${marked ? '' : mark}${value.slice(marked ? line + mark.length : line)}`,
						[Math.max(line, start + shift), Math.max(line, end + shift)],
					)
				})
		}
	}

	// Writes a mark and gives the caret back. A mark that passes the limit leaves the text alone,
	// because `maxlength` holds back typing and no script.
	#write(
		form: HTMLElement,
		text: HTMLTextAreaElement,
		count: Element,
		value: string,
		[start, end]: readonly [number, number],
	): void {
		text.focus()
		if (value.length > text.maxLength) {
			this.#say(form, 'No room for this mark.', 'warning')
			return
		}
		text.value = value
		text.dispatchEvent(new Event('input', { bubbles: true }))
		text.setSelectionRange(start, end)
		this.#count(form, text, count)
	}

	#count(form: HTMLElement, text: HTMLTextAreaElement, count: Element): void {
		count.textContent = String(text.value.length)
		if (text.value.length >= text.maxLength)
			this.#say(form, `At the limit of ${text.maxLength} characters.`, 'warning')
		else this.#say(form, 'Nothing sent.', 'secondary')
	}

	#carriers(): void {
		for (const host of this.#hosts('carrier')) {
			const input = host.querySelector('input')
			if (!input) continue
			this.#listen(input, 'change', () => {
				const listed = [...(input.list?.options ?? [])].some(({ value }) => value === input.value)
				this.#say(
					host,
					input.value === ''
						? 'No carrier chosen.'
						: listed
							? 'Carrier on the lane list.'
							: 'Carrier not on the lane list.',
					input.value === '' ? 'secondary' : listed ? 'success' : 'warning',
				)
			})
		}
	}

	#pickers(): void {
		for (const host of this.#hosts('pickers')) {
			const fields = [
				...host.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
			]
			for (const button of host.querySelectorAll<HTMLElement>('[data-fields-picker]')) {
				const field = fields.find(({ id }) => id === button.dataset.fieldsPicker)
				if (!field) continue
				this.#listen(button, 'click', () => {
					// The field takes focus first, so the reader lands on it when its picker closes.
					field.focus()
					field.showPicker()
				})
			}
			this.#listen(host, 'change', () => {
				const values = fields.map(({ value }) => value).filter((value) => value !== '')
				const whole = values.length === fields.length
				this.#say(
					host,
					values.length === 0
						? 'No pickup set.'
						: whole
							? `Pickup set for ${values.join(', ')}.`
							: `${values.join(', ')} chosen. Pickup not set.`,
					whole ? 'success' : 'secondary',
				)
			})
		}
	}

	#edits(): void {
		for (const form of this.#hosts('edit')) {
			const text = form.querySelector<HTMLElement>('[data-fields-text]')
			const input = form.querySelector('input')
			const open = form.querySelector<HTMLElement>('[data-fields-open]')
			const save = form.querySelector<HTMLElement>('[type="submit"]')
			const cancel = form.querySelector<HTMLElement>('[data-fields-cancel]')
			if (!(form instanceof HTMLFormElement) || !text || !input || !open || !save || !cancel)
				continue
			const adapter = createVeneerForm(form, {
				guarded: false,
				on: {
					submit: ({ detail: { submission } }) => {
						const value =
							typeof submission.values.instruction === 'string'
								? submission.values.instruction.trim()
								: ''
						adapter.document.accept(submission)
						text.textContent = value
						this.#swap([input, save, cancel], [text, open])
						open.focus()
						this.#say(form, 'Instruction saved.', 'success')
					},
				},
			})
			this.#lifetime.signal.addEventListener('abort', () => adapter.destroy(), { once: true })
			this.#listen(open, 'click', () => {
				adapter.document.clear()
				this.#swap([text, open], [input, save, cancel])
				input.select()
			})
			this.#listen(cancel, 'click', () =>
				this.#keep(form, adapter, [input, save, cancel], [text, open]),
			)
			this.#listen(input, 'keydown', (event) => {
				if (event instanceof KeyboardEvent && event.key === 'Escape')
					this.#keep(form, adapter, [input, save, cancel], [text, open])
			})
		}
	}

	#keep(
		form: HTMLElement,
		adapter: VeneerFormInterface,
		hidden: readonly HTMLElement[],
		[text, open]: readonly [HTMLElement, HTMLElement],
	): void {
		adapter.document.clear()
		this.#swap(hidden, [text, open])
		open.focus()
		this.#say(form, 'Change dropped.', 'secondary')
	}

	#swap(hidden: readonly HTMLElement[], shown: readonly HTMLElement[]): void {
		for (const node of hidden) node.classList.add('d-none')
		for (const node of shown) node.classList.remove('d-none')
	}

	#values(): void {
		for (const host of this.#hosts('value')) {
			const input = host.querySelector('input')
			const output = host.querySelector('output')
			if (input && output)
				this.#listen(input, 'input', () => {
					output.value = input.value
				})
		}
	}

	// Reads the price while the thumb moves and speaks it when the thumb rests.
	#prices(): void {
		for (const host of this.#hosts('price')) {
			const input = host.querySelector('input')
			const total = host.querySelector('[data-fields-total]')
			const rows = [...host.querySelectorAll<HTMLElement>('[data-fields-floor]')]
			if (!input || !total || !host.parentElement) continue
			const quote = host.parentElement
			this.#listen(input, 'input', () => {
				const row = rows.findLast(
					({ dataset }) => Number(dataset.fieldsFloor) <= input.valueAsNumber,
				)
				for (const entry of rows) {
					entry.classList.toggle('table-active', entry === row)
					if (entry === row) entry.setAttribute('aria-current', 'true')
					else entry.removeAttribute('aria-current')
				}
				total.textContent = this.#money(input.valueAsNumber * Number(row?.dataset.fieldsRate))
			})
			this.#listen(input, 'change', () =>
				this.#say(
					quote,
					`${input.value} ${input.value === '1' ? 'pallet costs' : 'pallets cost'} ${total.textContent} EUR.`,
					'secondary',
				),
			)
		}
	}

	#spans(): void {
		for (const host of this.#hosts('span')) {
			const rates = (host.dataset.fieldsSpan ?? '').split(' ').map(Number)
			const track = host.querySelector<HTMLElement>('[data-vn-interval]')
			const [low, high] = host.querySelectorAll<HTMLInputElement>('[type="range"]')
			const [least, most] = host.querySelectorAll<HTMLInputElement>('[type="number"]')
			const quote = host.parentElement
			if (!track || !low || !high || !least || !most || !quote) continue
			const interval = createVeneerInterval(track)
			const gap = Number(track.dataset.vnGap ?? 0)
			this.#listen(track, 'input', () => {
				least.value = String(interval.low)
				most.value = String(interval.high)
			})
			this.#listen(host, 'change', (event) => {
				const field = event.target === least ? least : event.target === most ? most : undefined
				if (field !== undefined) {
					const value = field.valueAsNumber
					// `refresh()` keeps `high`, so a written `high` must clear `low + gap`.
					if (!Number.isNaN(value))
						if (field === least) low.value = String(value)
						else high.value = String(Math.max(value, interval.low + gap))
					interval.refresh()
					least.value = String(interval.low)
					most.value = String(interval.high)
				}
				const count = rates.filter((rate) => rate >= interval.low && rate <= interval.high).length
				this.#say(
					quote,
					`${count === 0 ? 'No' : count} ${count === 1 ? 'carrier asks' : 'carriers ask'} ${interval.low} to ${interval.high} EUR.`,
					count === 0 ? 'warning' : 'secondary',
				)
			})
		}
	}

	#loads(): void {
		for (const host of this.#hosts('load')) {
			const input = host.querySelector('input')
			const output = host.querySelector('output')
			const progress = host.querySelector('progress')
			const meter = host.querySelector('meter')
			const share = host.querySelector('[data-fields-share]')
			const tonnes = host.querySelector('[data-fields-tonnes]')
			if (!input || !output || !progress || !meter || !share || !tonnes) continue
			this.#listen(input, 'input', () => {
				const pallets = input.valueAsNumber
				const weight = pallets * Number(host.dataset.fieldsLoad)
				output.value = input.value
				progress.value = pallets
				meter.value = weight
				share.textContent = `${Math.round((pallets / progress.max) * 100)}%`
				tonnes.textContent = weight.toFixed(1)
				this.#say(
					host,
					weight > meter.high
						? 'Over the axle limit.'
						: weight > meter.low
							? 'Near the axle limit.'
							: 'Inside the axle limit.',
					weight > meter.high ? 'danger' : weight > meter.low ? 'warning' : 'success',
				)
			})
		}
	}
}
