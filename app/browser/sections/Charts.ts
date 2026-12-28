import type { VeneerComponentInterface } from '@src/browser'
import { writeStatus } from '@src/browser'
import { findExample } from '../helpers.js'

/** Draws each chart from the table under it, and marks the month a person picks. */
export class Charts implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #observer = new ResizeObserver((entries) => {
		for (const { target } of entries) if (target instanceof SVGSVGElement) this.#plot(target)
	})

	/** Draws and binds every chart inside the host.
	 * @param element - The element that holds the charts.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		for (const chart of element.querySelectorAll<SVGSVGElement>('[data-charts-trend]'))
			this.#trend(chart)
		for (const chart of element.querySelectorAll<SVGSVGElement>('[data-charts-plot]')) {
			this.#pick(chart)
			this.#observer.observe(chart)
		}
	}

	/** Returns the element that holds the charts. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the charts have released their listeners and their size watch. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and the size watch, and leaves each chart as it stands. */
	destroy(): void {
		this.#lifetime.abort()
		this.#observer.disconnect()
	}

	#rows(chart: Element): readonly HTMLTableRowElement[] {
		const table = findExample(chart).querySelector('details table')
		return table instanceof HTMLTableElement ? [...(table.tBodies[0]?.rows ?? [])] : []
	}

	#read(row: HTMLTableRowElement | undefined, column: number): string {
		return row?.cells[column]?.textContent.trim() ?? ''
	}

	#values(rows: readonly HTMLTableRowElement[], column: number): readonly number[] {
		return rows.map((row) => Number(this.#read(row, column).replaceAll(',', '')))
	}

	// Draws one column between its own lowest and highest value, with the mark on the last one.
	#trend(chart: SVGSVGElement): void {
		const trends = findExample(chart).querySelectorAll('[data-charts-trend]')
		const values = this.#values(this.#rows(chart), [...trends].indexOf(chart) + 1)
		const { width, height } = chart.viewBox.baseVal
		const inset = 4
		const low = Math.min(...values)
		const scale = (height - 2 * inset) / (Math.max(...values) - low || 1)
		const gap = (width - 2 * inset) / (values.length - 1)
		const points = values.map((value, index) =>
			[inset + index * gap, height - inset - (value - low) * scale].map((at) => at.toFixed(1)),
		)
		const [x = '0', y = '0'] = points.at(-1) ?? []
		const mark = chart.querySelector('circle')
		chart.querySelector('polyline')?.setAttribute('points', points.join(' '))
		mark?.setAttribute('cx', x)
		mark?.setAttribute('cy', y)
	}

	// Draws the axis and every series, one unit to the pixel, so the texts keep their size.
	#plot(chart: SVGSVGElement): void {
		const axis = chart.querySelector('[data-charts-axis]')
		const { clientWidth: width, clientHeight: height } = chart
		const rows = this.#rows(chart)
		const series = [...chart.querySelectorAll('[data-charts-series]')]
		const table = series.map((_, index) => this.#values(rows, index + 1))
		const peak = Math.max(...table.flat())
		const power = 10 ** Math.floor(Math.log10(peak))
		const step = [0.2, 0.5, 1, 2].map((part) => part * power).find((size) => peak / size <= 5)
		if (!axis || width === 0 || step === undefined) return
		chart.setAttribute('viewBox', `0 0 ${width} ${height}`)
		axis.replaceChildren()
		const count = Math.ceil(peak / step)
		const [top, bottom] = [12, height - 28]
		const levels = Array.from({ length: count + 1 }, (_, index) => {
			const y = bottom - ((bottom - top) * index) / count
			return { y, text: this.#write(axis, String(index * step), y, 'end') }
		})
		const names = rows.map((row) => this.#write(axis, this.#read(row, 0), height - 8, 'middle'))
		const name = Math.max(...names.map((text) => text.getComputedTextLength()))
		const edge = Math.max(...levels.map(({ text }) => text.getComputedTextLength()))
		const left = Math.ceil(Math.max(edge + 8, name / 2))
		const right = Math.floor(width - name / 2)
		const gap = (right - left) / (rows.length - 1)
		for (const { y, text } of levels) {
			text.setAttribute('x', String(edge))
			const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
			line.setAttribute('x1', String(left))
			line.setAttribute('x2', String(right))
			line.setAttribute('y1', String(y))
			line.setAttribute('y2', String(y))
			axis.append(line)
		}
		const every = Math.ceil((name + 8) / gap)
		for (const [index, text] of names.entries()) {
			if (index % every === 0) text.setAttribute('x', (left + index * gap).toFixed(1))
			else text.remove()
		}
		for (const [index, group] of series.entries()) {
			const points = (table[index] ?? [])
				.map((value, at) =>
					[left + at * gap, bottom - ((bottom - top) * value) / (count * step)]
						.map((place) => place.toFixed(1))
						.join(','),
				)
				.join(' ')
			group.querySelector('polyline')?.setAttribute('points', points)
			group
				.querySelector('polygon')
				?.setAttribute('points', `${left},${bottom} ${points} ${right},${bottom}`)
		}
		chart
			.querySelector('[data-charts-guide]')
			?.setAttribute('points', `${right},${top} ${right},${bottom}`)
		this.#mark(chart, Number(findExample(chart).querySelector('input')?.value ?? 0))
	}

	#write(axis: Element, words: string, y: number, anchor: string): SVGTextElement {
		const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
		text.setAttribute('y', String(y))
		text.setAttribute('text-anchor', anchor)
		text.setAttribute('dominant-baseline', 'central')
		text.textContent = words
		axis.append(text)
		return text
	}

	// Moves the guide and the mark of each series to one row of the table.
	#mark(chart: SVGSVGElement, index: number): void {
		const guide = chart.querySelector<SVGPolylineElement>('[data-charts-guide]')
		for (const line of chart.querySelectorAll<SVGPolylineElement>('g > polyline')) {
			if (index >= line.points.numberOfItems) return
			const { x, y } = line.points.getItem(index)
			const circle = line.parentElement?.querySelector('circle')
			const square = line.parentElement?.querySelector('rect')
			circle?.setAttribute('cx', String(x))
			circle?.setAttribute('cy', String(y))
			square?.setAttribute('x', String(x - 4))
			square?.setAttribute('y', String(y - 4))
			for (const point of guide?.points ?? []) point.x = x
		}
	}

	// Ties the slider, the pointer, and the status line of a chart to one picked row.
	#pick(chart: SVGSVGElement): void {
		const figure = findExample(chart)
		const range = figure.querySelector<HTMLInputElement>('input[type="range"]')
		const line = figure.querySelector<HTMLElement>('[data-vn-tone]')
		if (!range || !line) return
		const { signal } = this.#lifetime
		range.addEventListener('input', () => this.#say(chart, range, line), { signal })
		// A press on the chart leaves the focus where it is, so the keys go on from the slider.
		chart.addEventListener('mousedown', (event) => event.preventDefault(), { signal })
		for (const type of ['pointerdown', 'pointermove'] as const)
			chart.addEventListener(type, ({ clientX }) => this.#point(chart, range, line, clientX), {
				signal,
			})
	}

	#point(chart: SVGSVGElement, range: HTMLInputElement, line: HTMLElement, x: number): void {
		const points = chart.querySelector<SVGPolylineElement>('g > polyline')?.points
		if (!points || points.numberOfItems < 2) return
		const { x: first } = points.getItem(0)
		const gap = points.getItem(1).x - first
		const at = Math.round((x - chart.getBoundingClientRect().left - first) / gap)
		const index = String(Math.min(Math.max(at, 0), points.numberOfItems - 1))
		if (index === range.value) return
		range.value = index
		this.#say(chart, range, line)
	}

	#say(chart: SVGSVGElement, range: HTMLInputElement, line: HTMLElement): void {
		const index = Number(range.value)
		const row = this.#rows(chart)[index]
		const heads = row?.closest('table')?.tHead?.rows[0]
		const month = this.#read(row, 0)
		const words = [...(row?.cells ?? [])]
			.slice(1)
			.map((_, at) => `${this.#read(heads, at + 1)} ${this.#read(row, at + 1)}`)
		range.setAttribute('aria-valuetext', month)
		writeStatus(line, `${month}: ${words.join(', ')}.`, 'secondary')
		this.#mark(chart, index)
	}
}
