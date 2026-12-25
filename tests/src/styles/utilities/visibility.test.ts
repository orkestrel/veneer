import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_visibility.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, readPixels, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { waitForPaint } from '../../../setupBrowser.js'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('visibility utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the class and writes the visibility utility partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.content.visibility.auto).toBe('content-visibility-auto')
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => [
						selector,
						declarations.map(({ property, value }) => `${property}: ${value}`),
					]),
				}
			} finally {
				adopted.release()
			}
		})
		const size = TOKEN_NAMES.veneer.content.visibility.size
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				declarations: [
					[
						'.content-visibility-auto',
						[
							`${size}: 1.5rem`,
							'content-visibility: auto',
							`contain-intrinsic-block-size: auto var(${size})`,
						],
					],
				],
			})),
		)
	})

	it('leaves the rows far from the region undrawn at the size of a drawn one, keeps the last size of a row that leaves, and finds the text of a row it never drew, beside a list without the class', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['list-group-item content-visibility-auto', 'list-group-item']
				.map(
					(name, list) =>
						`<div class="svh-25 overflow-auto"><ul class="list-group list-group-flush">${Array.from(
							{ length: 300 },
							(_, index) => `<li class="${name}"><span>Parcel ${list}-${index}</span></li>`,
						).join('')}</ul></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const regions = [...fixture.querySelectorAll<HTMLElement>('.overflow-auto')]
		const [region, plain] = regions
		if (!region || !plain) throw new Error('Missing region')
		const first = requireValue(region.querySelector<HTMLElement>('li'))
		const lead = requireValue(first.firstElementChild)
		// The browser judges the rows on its first frame and draws the near ones on the next.
		const second = requireValue(region.querySelector('li:nth-child(2) > span'))
		await waitForPaint()
		await waitForCondition('the browser draws the first rows', () =>
			second.checkVisibility({ contentVisibilityAuto: true }),
		)
		const drawn = regions.map((host) =>
			[...host.querySelectorAll('span')].map((text) =>
				text.checkVisibility({ contentVisibilityAuto: true }),
			),
		)
		expect(drawn.map((rows) => [rows[0], rows.at(-1)])).toStrictEqual([
			[true, false],
			[true, true],
		])
		expect(requireValue(drawn[0]).filter(Boolean).length).toBeLessThan(150)
		// The rows out of view stand in for one line, so the list keeps the scroll length of drawn rows.
		expect(region.scrollHeight).toBe(plain.scrollHeight)
		lead.insertAdjacentHTML('afterend', '<br><em>Two pallets</em>')
		const height = first.getBoundingClientRect().height
		await waitForPaint()
		region.scrollTop = region.scrollHeight
		await waitForCondition(
			'the browser leaves the first row undrawn',
			() => !lead.checkVisibility({ contentVisibilityAuto: true }),
		)
		expect(first.getBoundingClientRect().height).toBe(height)
		// A row the browser never drew stays in the document for the text search of the browser.
		const middle = requireValue(region.querySelectorAll('span')[150])
		expect(middle.checkVisibility({ contentVisibilityAuto: true })).toBe(false)
		expect(Reflect.apply(Reflect.get(window, 'find'), window, ['Parcel 0-150'])).toBe(true)
		expect(getSelection()?.toString()).toBe('Parcel 0-150')
		getSelection()?.removeAllRanges()
	})

	it('stands a skipped row in for the length of its Veneer property, and starts the count of a numbered list again in each row', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<div class="svh-25 overflow-auto">${['content-visibility-auto', '']
				.map(
					(name) =>
						`<ol class="list-group list-group-numbered">${Array.from(
							{ length: 200 },
							() => `<li class="list-group-item ${name}"><span>Parcel</span></li>`,
						).join('')}</ol>`,
				)
				.join('')}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [marked, plain] = [...fixture.querySelectorAll('ol')]
		if (!marked || !plain) throw new Error('Missing list')
		const last = requireValue(marked.lastElementChild)
		if (!(last instanceof HTMLElement)) throw new Error('Missing row')
		last.style.setProperty(TOKEN_NAMES.veneer.content.visibility.size, '100px')
		await waitForPaint()
		const chrome = ['padding-top', 'padding-bottom', 'border-top-width', 'border-bottom-width']
			.map((property) => readPixels(last, property))
			.reduce((sum, length) => sum + length, 0)
		expect(readStyle(last, 'content-visibility')).toBe('auto')
		expect(last.getBoundingClientRect().height).toBe(100 + chrome)
		// The mark before the text widens with its digits where the count runs on.
		const indents = [marked, plain].map((list) => {
			const [one, twelfth] = [0, 11].map((index) => {
				const row = requireValue(list.children[index])
				row.scrollIntoView()
				return (
					requireValue(row.firstElementChild).getBoundingClientRect().left -
					row.getBoundingClientRect().left
				)
			})
			return requireValue(twelfth) > requireValue(one)
		})
		expect(indents).toStrictEqual([false, true])
	})
})
