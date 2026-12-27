import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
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
})
