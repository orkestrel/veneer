import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { pressKeys, render } from '@orkestrel/test/browser'
import { createVeneer, VeneerRegistry } from '@src/browser'
import { collectScript, createRemotePlugin, renderScript } from '@app/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { FRAGMENTS } from '../../../../app/browser/constants.js'
import {
	COMPONENT_WAIT,
	buildShowcase,
	enterShowcaseRegion,
	readSuggestionList,
	resetShowcase,
	resolveSpecimen,
	waitForPaint,
} from '../../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Remote', () => {
	describe('remote fields at 390 px', { timeout: 60_000 }, () => {
		beforeEach(async () => {
			await page.viewport(1280, 844)
			await buildShowcase()
		})

		afterEach(async () => {
			await resetShowcase(VIEWPORT)
		})

		it('shows the loading row, then the ports in the order of the source, and drops a superseded search', async () => {
			await enterShowcaseRegion('Suggestion lists')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Source filter')
			const field = requireValue(figure.querySelector('input'))
			const host = requireValue(figure.querySelector('[data-remote-suggestions]'))
			await page.elementLocator(field).click()
			expect(readSuggestionList(field).open).toBe(false)
			await pressKeys('gda')
			await waitForCondition('the search runs', () => host.getAttribute('aria-busy') === 'true')
			expect(readSuggestionList(field).rows).toStrictEqual(['Searching ports…'])
			field.select()
			await pressKeys('ro')
			await waitForCondition(
				'the later text is answered',
				() => host.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			await waitForPaint()
			expect(readSuggestionList(field).options).toStrictEqual(['Rotterdam', 'Rostock', 'Rosyth'])
			expect(readSuggestionList(field).rows).toStrictEqual([])
			await waitForCondition(
				'the count is spoken',
				() => figure.querySelector('output')?.textContent === '3 ports',
				COMPONENT_WAIT,
			)
			expect(
				figure.querySelectorAll('.card-body :is([aria-live], [role="status"], output)'),
			).toHaveLength(1)
			await pressKeys('{ArrowDown}{Enter}')
			expect(field.value).toBe('Rotterdam')
		})

		it('shows a row in place of an empty answer and stops a running search on Escape', async () => {
			await enterShowcaseRegion('Suggestion lists')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Source filter')
			const field = requireValue(figure.querySelector('input'))
			await page.elementLocator(field).click()
			await pressKeys('zz')
			await waitForCondition(
				'the empty answer shows',
				() => readSuggestionList(field).rows[0] === 'No matching ports',
				COMPONENT_WAIT,
			)
			field.select()
			await pressKeys('ham')
			await waitForCondition('the next search runs', () => readSuggestionList(field).open)
			await pressKeys('{Escape}')
			await waitForDelay(1000)
			expect([field.value, readSuggestionList(field).open]).toStrictEqual(['ham', false])
		})

		it('asks for more letters under the minimum and searches from two letters on', async () => {
			await enterShowcaseRegion('Autocomplete')
			await page.viewport(390, 844)
			const figure = resolveSpecimen('Minimum length')
			const field = requireValue(figure.querySelector('input'))
			const host = requireValue(figure.querySelector('[data-remote-suggestions]'))
			await page.elementLocator(field).click()
			await pressKeys('h')
			await waitForPaint()
			expect(readSuggestionList(field).rows).toStrictEqual(['Type 2 letters to search.'])
			expect(host.getAttribute('aria-busy')).not.toBe('true')
			await pressKeys('a')
			await waitForPaint()
			expect(readSuggestionList(field).rows).toStrictEqual(['Searching ports…'])
			await waitForCondition(
				'the answer lists the ports',
				() => readSuggestionList(field).options.length > 0,
				COMPONENT_WAIT,
			)
			expect(readSuggestionList(field).options).toStrictEqual(['Hamburg', 'Bremerhaven'])
			expect(readSuggestionList(field).rows).toStrictEqual([])
		})

		it.each([844, 420])(
			'shows a failed search with a Retry of 40 px at 390 by %i, and lists the depots after a press on it',
			async (height) => {
				await enterShowcaseRegion('Autocomplete')
				await page.viewport(390, height)
				const figure = resolveSpecimen('Failed search')
				const field = requireValue(figure.querySelector('input'))
				const retry = page
					.elementLocator(figure)
					.getByRole('button', { name: 'Retry', exact: true })
				field.scrollIntoView({ behavior: 'instant', block: 'center' })
				await page.elementLocator(field).click()
				await pressKeys('k')
				await waitForCondition(
					'the search fails',
					() => readSuggestionList(field).rows[0] === 'The search failed. Retry',
					COMPONENT_WAIT,
				)
				await waitForPaint()
				const { inside, covers, options } = readSuggestionList(field)
				expect([inside, covers, options]).toStrictEqual([true, false, []])
				expect(retry.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(40)
				await waitForCondition(
					'the failure is spoken',
					() => figure.querySelector('output')?.textContent === 'The search failed.',
					COMPONENT_WAIT,
				)
				await retry.click()
				expect(document.activeElement).toBe(field)
				expect(readSuggestionList(field).rows).toStrictEqual(['Searching depots…'])
				await waitForCondition(
					'the retry is answered',
					() => readSuggestionList(field).options.length === 2,
					COMPONENT_WAIT,
				)
				expect(readSuggestionList(field).options).toStrictEqual(['Kiel', 'Klaipėda'])
				await pressKeys('{ArrowDown}{Enter}')
				expect(field.value).toBe('Kiel')
			},
		)
	})

	it('starts no search until a person types, and returns the field to its authored markup when its scope is destroyed', async () => {
		const root = render(requireValue(FRAGMENTS['suggestion-lists']))
		const host = requireValue(root.querySelector<HTMLElement>('[data-remote-suggestions]'))
		const authored = host.innerHTML
		const scope = createVeneer(root, { plugins: [createRemotePlugin()] })
		const remote = requireValue(new VeneerRegistry(document).component(createRemotePlugin(), host))
		const input = requireValue(host.querySelector('input'))
		const listbox = requireValue(host.querySelector('[role="listbox"]'))
		try {
			expect(remote.element).toBe(host)
			await waitForDelay(800)
			expect([listbox.children.length, host.hasAttribute('aria-busy')]).toStrictEqual([0, false])
			input.focus()
			await pressKeys('gd')
			await waitForCondition(
				'the sample source answers',
				() => listbox.children.length === 1,
				COMPONENT_WAIT,
			)
			expect(host.getAttribute('aria-busy')).toBe('false')
			await pressKeys('{Backspace}')
			await waitForCondition(
				'the sample source starts again',
				() => host.getAttribute('aria-busy') === 'true',
			)
			scope.destroy()
			expect(remote.destroyed).toBe(true)
			await waitForDelay(1000)
			expect(host.innerHTML).toBe(authored)
			expect(input.value).toBe('')
			expect(new VeneerRegistry(document).component(createRemotePlugin(), host)).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('restores aria-busy on destroy after a settled query and omits hand-written aria-busy and fail calls from playground code', async () => {
		const root = render(requireValue(FRAGMENTS['suggestion-lists']))
		const host = requireValue(root.querySelector<HTMLElement>('[data-remote-suggestions]'))
		const input = requireValue(host.querySelector('input'))
		const listbox = requireValue(host.querySelector('[role="listbox"]'))
		const script = renderScript(collectScript(host, [createRemotePlugin()], []))
		const scope = createVeneer(root, { plugins: [createRemotePlugin()] })
		try {
			input.focus()
			await pressKeys('gd')
			await waitForCondition(
				'the sample source settles',
				() => listbox.children.length === 1 && host.getAttribute('aria-busy') === 'false',
				COMPONENT_WAIT,
			)
			scope.destroy()
			expect(host.hasAttribute('aria-busy')).toBe(false)
			expect(script).not.toContain('aria-busy')
			expect(script).not.toContain('.fail(')
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})
