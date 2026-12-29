import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/components/_timeline.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readPixels, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
// The second entry is the current one, so each list holds an open and a filled marker.
const ENTRIES = ['Booked', 'Loaded', 'At sea', 'Berthed']
	.map(
		(stage, index) =>
			`<li class="list-group-item"${index === 1 ? ' aria-current="step"' : ''}><strong>${stage}</strong><p class="small mb-0">2027-01-1${index}</p></li>`,
	)
	.join('')

describe('timeline components', () => {
	afterEach(() => teardown.destroy())

	it('names the timeline and its two axes and writes the timeline component partial in one components block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.components.timeline).toStrictEqual({
			base: 'timeline',
			alternate: 'timeline-alternate',
			horizontal: 'timeline-horizontal',
		})
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					foreign: readPlacement(adopted.sheet)
						.map(({ selector }) => selector)
						.filter((selector) => !selector.startsWith('.list-group.timeline')),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				foreign: [],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'stands the entries of timeline-alternate on both sides of one axis at 1280 px and in the boxes of a plain timeline at 390 px, in $name',
		async (look) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body">${[
					'timeline timeline-alternate',
					'timeline',
				]
					.map((name) => `<ol class="list-group list-group-flush ${name}">${ENTRIES}</ol>`)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const [list, plain] = [...fixture.querySelectorAll('ol')]
			if (!list || !plain) throw new Error('Missing timeline')
			await page.viewport(390, 844)
			const boxes = [list, plain].map((host) =>
				[...host.children].flatMap((item) => [
					item.getBoundingClientRect().height,
					requireValue(item.firstElementChild).getBoundingClientRect().left,
					readPixels(item, 'left', '::before'),
					readPixels(item, 'left', '::after'),
				]),
			)
			expect(boxes[0]).toStrictEqual(boxes[1])
			await page.viewport(1280, 844)
			const frame = list.getBoundingClientRect()
			const axis = frame.left + frame.width / 2
			for (const [index, item] of [...list.children].entries()) {
				const box = item.getBoundingClientRect()
				const marker =
					box.left +
					readPixels(item, 'left', '::before') +
					readPixels(item, 'width', '::before') / 2
				expect(marker).toBeCloseTo(axis, 0)
				expect(box.left + readPixels(item, 'left', '::after')).toBeCloseTo(axis, 0)
				const title = requireValue(item.firstElementChild).getBoundingClientRect()
				expect([title.right < axis - 6, title.left > axis + 6]).toStrictEqual([
					index % 2 === 0,
					index % 2 === 1,
				])
				// The current entry alone fills its marker, in its own ink.
				expect(readStyle(item, 'background-color', '::before') === readStyle(item, 'color')).toBe(
					index === 1,
				)
			}
		},
	)

	it.each(CONTRAST_LOOKS)(
		'lays the entries of timeline-horizontal in one row on one unbroken axis that a narrow region scrolls and a wide region fills, in $name',
		async (look) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body overflow-auto"><ol class="list-group list-group-horizontal timeline timeline-horizontal">${ENTRIES}</ol></div>`,
			)
			teardown.add(() => fixture.remove())
			const region = requireValue(fixture.querySelector('div'))
			const items = [...fixture.querySelectorAll('li')]
			for (const [width, scrolls] of [
				[390, true],
				[1280, false],
			] as const) {
				await page.viewport(width, 844)
				expect(region.scrollWidth > region.clientWidth).toBe(scrolls)
				const boxes = items.map((item) => item.getBoundingClientRect())
				expect(new Set(boxes.map(({ top }) => top)).size).toBe(1)
				expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThanOrEqual(192)
				const marks = items.map((item, index) => {
					const left = requireValue(boxes[index]).left + readPixels(item, 'border-left-width')
					return {
						center:
							left +
							readPixels(item, 'left', '::before') +
							readPixels(item, 'width', '::before') / 2,
						start: left + readPixels(item, 'left', '::after'),
						end: left + readPixels(item, 'left', '::after') + readPixels(item, 'width', '::after'),
						rise: readPixels(item, 'top', '::before') + readPixels(item, 'height', '::before') / 2,
						top: readPixels(item, 'top', '::after'),
						line: readPixels(item, 'border-top-width', '::after'),
						side: readPixels(item, 'border-left-width', '::after'),
						filled: readStyle(item, 'background-color', '::before') === readStyle(item, 'color'),
					}
				})
				// The axis runs from the first marker to the last one, through the middle of each.
				expect(requireValue(marks[0]).start).toBeCloseTo(requireValue(marks[0]).center, 0)
				expect(requireValue(marks.at(-1)).end).toBeCloseTo(requireValue(marks.at(-1)).center, 0)
				// One border stands between two entries, so the line meets it on both sides.
				expect(
					marks.slice(1).filter((mark, index) => mark.start - requireValue(marks[index]).end > 1.5),
				).toStrictEqual([])
				expect(marks.map(({ rise, top }) => Math.abs(rise - top) <= 1)).toStrictEqual(
					marks.map(() => true),
				)
				expect(marks.map(({ line, side }) => [line, side])).toStrictEqual(marks.map(() => [1, 0]))
				expect(marks.map(({ filled }) => filled)).toStrictEqual([false, true, false, false])
				for (const [index, item] of items.entries()) {
					const title = requireValue(item.firstElementChild).getBoundingClientRect()
					expect(title.top - requireValue(boxes[index]).top).toBeGreaterThan(
						readPixels(item, 'top', '::before') + readPixels(item, 'height', '::before'),
					)
				}
			}
		},
	)

	it('leaves the marker open on a current item with the disabled class and on a current button with the disabled attribute', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="list-group timeline">' +
				'<a class="list-group-item list-group-item-action disabled" aria-current="step" href="#a" data-case="class">Booked</a>' +
				'<a class="list-group-item list-group-item-action disabled" href="#b" data-case="class-control">Booked</a>' +
				'<button type="button" class="list-group-item list-group-item-action" aria-current="step" disabled data-case="attr">Loaded</button>' +
				'<button type="button" class="list-group-item list-group-item-action" disabled data-case="attr-control">Loaded</button>' +
				'<button type="button" class="list-group-item list-group-item-action" aria-current="step" data-case="enabled">At sea</button>' +
				'</div>',
		)
		teardown.add(() => fixture.remove())
		const markers = Object.fromEntries(
			Array.from(fixture.querySelectorAll<HTMLElement>('[data-case]'), (item) => [
				requireValue(item.dataset.case),
				{
					fill: readStyle(item, 'background-color', '::before'),
					filled: readStyle(item, 'background-color', '::before') === readStyle(item, 'color'),
				},
			]),
		)
		expect(requireValue(markers['class'])).toStrictEqual(requireValue(markers['class-control']))
		expect(requireValue(markers['class']).filled).toBe(false)
		expect(requireValue(markers['attr'])).toStrictEqual(requireValue(markers['attr-control']))
		expect(requireValue(markers['attr']).filled).toBe(false)
		expect(requireValue(markers['enabled']).filled).toBe(true)
	})

	it('leaves the marker open on an active item with the disabled class and on an active button with the disabled attribute', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="list-group timeline">' +
				'<a class="list-group-item list-group-item-action active disabled" href="#a" data-case="class">Booked</a>' +
				'<a class="list-group-item list-group-item-action disabled" href="#b" data-case="class-control">Booked</a>' +
				'<button type="button" class="list-group-item list-group-item-action active" disabled data-case="attr">Loaded</button>' +
				'<button type="button" class="list-group-item list-group-item-action" disabled data-case="attr-control">Loaded</button>' +
				'<button type="button" class="list-group-item list-group-item-action active" data-case="enabled">At sea</button>' +
				'</div>',
		)
		teardown.add(() => fixture.remove())
		const markers = Object.fromEntries(
			Array.from(fixture.querySelectorAll<HTMLElement>('[data-case]'), (entry) => [
				requireValue(entry.dataset.case),
				{
					open:
						readStyle(entry, 'background-color', '::before') ===
						readStyle(entry, 'background-color'),
					filled: readStyle(entry, 'background-color', '::before') === readStyle(entry, 'color'),
				},
			]),
		)
		expect(requireValue(markers['class'])).toStrictEqual(requireValue(markers['class-control']))
		expect(requireValue(markers['class']).filled).toBe(false)
		expect(requireValue(markers['attr'])).toStrictEqual(requireValue(markers['attr-control']))
		expect(requireValue(markers['attr']).filled).toBe(false)
		expect(requireValue(markers['enabled']).filled).toBe(true)
	})
})
