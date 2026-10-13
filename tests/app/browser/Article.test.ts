import { requireValue, waitForCondition } from '@orkestrel/test'
import { pressKeys, readText } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	destroyShowcase,
	enterPage,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

describe('Article', () => {
	it('keeps the stuck table of contents below the banner at 1280', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			const toc = page.getByRole('navigation', { name: 'In this article', exact: true })
			const before = toc.element().getBoundingClientRect().top
			const control = page
				.getByRole('navigation', { name: 'Harborline Engineering', exact: true })
				.element()
			await toc.getByRole('link', { name: 'Handover', exact: true }).click()
			await settleShowcaseScroll()
			const top = toc.element().getBoundingClientRect().top
			expect(top).toBeLessThan(before)
			expect(top).toBeGreaterThanOrEqual(
				page.getByRole('banner').element().getBoundingClientRect().bottom,
			)
			expect(getComputedStyle(requireValue(toc.element().parentElement)).position).toBe('sticky')
			expect(control.getBoundingClientRect().bottom).toBeLessThan(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('dismisses footnotes with Escape, another footnote, and an outside click', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			await page.getByRole('button', { name: 'Footnote 1', exact: true }).click()
			await expect
				.element(page.getByRole('tooltip'))
				.toHaveTextContent(
					"The four feeds were two carrier APIs, the customs broker's daily file, and the dock scanners.",
				)
			expect(
				page
					.getByRole('button', { name: 'Footnote 2', exact: true })
					.element()
					.getAttribute('aria-describedby'),
			).toBeNull()
			await pressKeys('{Escape}')
			await waitForCondition(
				'Escape closes the footnote',
				() => page.getByRole('tooltip').elements().length === 0,
			)
			await page.getByRole('button', { name: 'Footnote 1', exact: true }).click()
			await expect.element(page.getByRole('tooltip')).toBeVisible()
			await page.getByRole('button', { name: 'Footnote 2', exact: true }).click()
			await waitForCondition(
				'only the second footnote remains',
				() =>
					page.getByRole('tooltip').elements().length === 1 &&
					readText(page.getByRole('tooltip').element()).includes('Footnote 2'),
			)
			expect(
				page
					.getByRole('button', { name: 'Footnote 1', exact: true })
					.element()
					.getAttribute('aria-describedby'),
			).toBeNull()
			await page.getByRole('heading', { name: 'Timeline', exact: true }).click()
			await waitForCondition(
				'an outside click closes the footnote',
				() => page.getByRole('tooltip').elements().length === 0,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('writes each Copy result only beside the button that requested it', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			const snippet = page
				.getByRole('region', { name: 'Timeline', exact: true })
				.getByRole('button', { name: 'Copy', exact: true })
			const link = page
				.getByRole('region', { name: 'Share', exact: true })
				.getByRole('button', { name: 'Copy', exact: true })
			const snippetOutput = requireValue(snippet.element().nextElementSibling)
			const linkOutput = requireValue(link.element().nextElementSibling)
			await snippet.click()
			await waitForCondition(
				'the snippet copy reports locally',
				() => readText(snippetOutput) === 'Copied',
			)
			expect(readText(linkOutput)).toBe('')
			await link.click()
			await waitForCondition(
				'the article link copy reports locally',
				() => readText(linkOutput) === 'Copied',
			)
			expect(readText(snippetOutput)).toBe('Copied')
			expect(
				readText(page.getByRole('region', { name: 'Timeline snippet', exact: true }).element()),
			).toContain(".filter((event) => event.parcel === 'HL-24071')")
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('reaches Related reading and keeps the quote caption secondary', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			const quote = page
				.getByRole('region', { name: 'Handover', exact: true })
				.getByRole('figure')
				.element()
			const caption = requireValue(quote.lastElementChild)
			expect(caption.localName).toBe('figcaption')
			expect(caption.classList.contains('text-body-secondary')).toBe(true)
			expect(requireValue(quote.firstElementChild).classList.contains('text-body-secondary')).toBe(
				false,
			)
			await page.getByRole('link', { name: 'Related reading', exact: true }).click()
			await settleShowcaseScroll()
			expect(location.hash).toBe('#article-related')
			await page
				.getByRole('region', { name: 'Related', exact: true })
				.getByRole('link', { name: "Run today's dispatch", exact: true })
				.click()
			await waitForCondition(
				'related reading arrives at Dispatch',
				() => document.title === 'Dispatch · Veneer showcase',
			)
			expect(
				page.getByRole('navigation', { name: 'Harborline Engineering', exact: true }).elements(),
			).toHaveLength(0)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})
})
