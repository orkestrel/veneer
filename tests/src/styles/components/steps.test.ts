import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'

const teardown = createTeardown()
const STEPS = CLASS_NAMES.veneer.components.steps
// An empty inline block of 1px stands on the baseline of the line that holds it.
const LEVEL = '<i data-level style="display: inline-block; width: 1px; height: 1px"></i>'
const RESET = 'class="stretched-link bg-transparent border-0 text-reset text-start p-0"'
const CURRENT = 'aria-current="step"'

describe('steps component', () => {
	afterEach(() => teardown.destroy())

	it.each([
		{ name: 'the current step', current: CURRENT, button: `${RESET} disabled` },
		{ name: 'no current step', current: '', button: `${RESET} disabled` },
		{ name: 'an enabled current step', current: CURRENT, button: RESET },
		{ name: 'a bare button', current: CURRENT, button: 'disabled' },
	])(
		'stands the number on the baseline of its word at each text size, in a column at 390 px and in a row at 1280 px, with $name',
		async ({ current, button }) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				['small', 'fs-6', 'fs-4']
					.map(
						(size) =>
							`<ol class="list-group list-group-numbered list-group-horizontal-md ${STEPS} ${size}">${[
								['Parcel', ''],
								['Pickup', current],
								['Review', ''],
							]
								.map(
									([word, state]) =>
										`<li class="list-group-item" ${state}>${LEVEL}<button type="button" ${button}>${LEVEL}${word}</button></li>`,
								)
								.join('')}</ol>`,
					)
					.join(''),
			)
			teardown.add(() => fixture.remove())
			for (const [width, direction] of [
				[390, 'column'],
				[1280, 'row'],
			] as const) {
				await page.viewport(width, 800)
				const lists = Array.from(fixture.querySelectorAll('ol'))
				expect(lists.map((list) => readStyle(list, 'flex-direction'))).toStrictEqual(
					lists.map(() => direction),
				)
				const gaps = Array.from(fixture.querySelectorAll('li'), (item) => {
					const [number, word] = Array.from(item.querySelectorAll('[data-level]'), (level) =>
						level.getBoundingClientRect(),
					)
					return Math.abs(requireValue(word).bottom - requireValue(number).bottom)
				})
				expect(gaps).toHaveLength(9)
				expect(gaps.filter((gap) => gap > 0.1)).toStrictEqual([])
			}
		},
	)

	it.each([
		{ mode: 'light', theme: 'default' },
		{ mode: 'dark', theme: 'default' },
		{ mode: 'light', theme: 'onehalf' },
		{ mode: 'dark', theme: 'onehalf' },
	])(
		'marks the completed, the later, and the refused step of a column as it marks them in a row, at 390 px and at 1280 px, in $theme $mode',
		async ({ mode, theme }) => {
			const original = { width: innerWidth, height: innerHeight }
			teardown.add(() => page.viewport(original.width, original.height))
			for (const text of [bootstrap, styles, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = render(
				`<div data-bs-theme="${mode}" data-vn-theme="${theme}" class="bg-body text-body">${[
					'',
					'list-group-horizontal',
				]
					.flatMap((direction) => [`${STEPS} ${direction}`, direction])
					.map(
						(classes) =>
							`<ol class="list-group list-group-numbered ${classes}"><li class="list-group-item">Parcel</li><li class="list-group-item" aria-invalid="true">Address</li><li class="list-group-item" ${CURRENT}>Pickup</li><li class="list-group-item">Review</li><li class="list-group-item">Paid<br>in full</li></ol>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			for (const width of [390, 1280]) {
				await page.viewport(width, 800)
				const [column, plain, row] = Array.from(fixture.querySelectorAll('ol'), (list) =>
					Array.from(list.children, (item) => [
						readStyle(item, 'color'),
						readStyle(item, 'background-color'),
						readStyle(item, 'content', '::after'),
						readStyle(item, 'background-color', '::after'),
					]),
				)
				expect(column).toStrictEqual(row)
				expect(requireValue(column).map(([, , content]) => content)).toStrictEqual([
					'""',
					'none',
					'none',
					'none',
					'none',
				])
				const differs = requireValue(column).map(
					([ink, fill], at) =>
						ink !== requireValue(plain)[at]?.[0] || fill !== requireValue(plain)[at]?.[1],
				)
				expect(differs).toStrictEqual([false, true, false, true, true])
				const heights = Array.from(requireValue(fixture.querySelector('ol')).children, (item) =>
					Math.round(item.getBoundingClientRect().height),
				)
				expect(requireValue(heights[4])).toBeGreaterThan(requireValue(heights[3]) + 10)
			}
		},
	)
})
