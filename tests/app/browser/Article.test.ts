import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { describeTree, readName, readRole, readText, waitForFrame } from '@orkestrel/test/browser'
import { hasButtonText } from '@src/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	buildShowcase,
	enterPage,
	openArticleContents,
	readPageFit,
	resetShowcase,
	settleShowcaseScroll,
	waitForPaint,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Article', () => {
	beforeAll(async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Article')
	})

	afterAll(() => resetShowcase(VIEWPORT))

	it('names the snippet Copy and the Share card Copy apart while each shows its icon alone', () => {
		const copies = [...document.querySelectorAll('[data-article-copy]')]
		expect(copies.map((copy) => copy.getAttribute('data-article-copy'))).toStrictEqual([
			'snippet',
			'link',
		])
		expect(copies.map((copy) => readName(copy))).toStrictEqual(['Copy snippet', 'Copy link'])
		// Each button shows its icon alone.
		expect(copies.map((copy) => hasButtonText(copy))).toStrictEqual([false, false])
		expect(copies.map((copy) => copy.getAttribute('title'))).toStrictEqual([
			'Copy snippet',
			'Copy link',
		])
		const tree = describeTree(page.getByRole('main').element())
			.split('\n')
			.map((line) => line.trim())
		expect(
			tree.flatMap((line) => /^button "(Copy[^"]*)"/u.exec(line)?.slice(1) ?? []),
		).toStrictEqual(['Copy snippet', 'Copy link'])
		// Control: the same two buttons without their subjects would share one name.
		expect(new Set(copies.map((copy) => copy.textContent?.trim().split(/\s+/u)[0])).size).toBe(1)
	})

	// Each act lands while the footnote still opens, except the clicks, which wait for it to rest.
	it.each([
		{ act: 'Escape', open: [], run: () => userEvent.keyboard('{Escape}') },
		{
			act: 'a click inside it',
			open: ['Footnote 1'],
			run: () => page.getByRole('tooltip').getByRole('heading').click(),
		},
		{
			act: 'a click on its own trigger',
			open: [],
			run: () => page.getByRole('button', { name: '1, footnote', exact: true }).click(),
		},
		{
			act: 'a click on another footnote',
			open: ['Footnote 2'],
			run: () => page.getByRole('button', { name: '2, footnote', exact: true }).click(),
		},
		{
			act: 'a click elsewhere',
			open: [],
			run: () => page.getByRole('heading', { name: 'Lessons', exact: true }).click(),
		},
	])('leaves $open.length footnotes open after $act', async ({ open, run }) => {
		const footnotes = page.getByRole('tooltip').getByRole('heading')
		try {
			await page.getByRole('button', { name: '1, footnote', exact: true }).click()
			expect(footnotes.elements().map((heading) => heading.textContent)).toEqual(['Footnote 1'])
			await run()
			await waitForCondition(
				'the footnotes of the act stay open alone',
				() =>
					footnotes
						.elements()
						.map((heading) => heading.textContent)
						.join() === open.join(),
			)
			// A persistent popover waits 100 ms before a click closes it, so the result holds past that.
			await waitForDelay(150)
			await waitForPaint()
			expect(footnotes.elements().map((heading) => heading.textContent)).toEqual(open)
		} finally {
			await userEvent.keyboard('{Escape}')
			await waitForCondition('no footnote stays open', () => footnotes.elements().length === 0)
		}
	})

	it('reaches Related reading and keeps the quote caption secondary', async () => {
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
	})

	it.each([390])(
		'keeps the brand and Related reading in one row and the footnotes inside their lines at %i px',
		async (width) => {
			await page.viewport(width, 844)
			await buildShowcase()
			await enterPage('Article')
			const brand = page
				.getByRole('link', { name: 'Harborline Engineering', exact: true })
				.element()
				.getBoundingClientRect()
			const related = page
				.getByRole('link', { name: 'Related reading', exact: true })
				.element()
				.getBoundingClientRect()
			const full = page.getByRole('button', { name: 'Full screen', exact: true }).element()
			const label = requireValue(document.querySelector('[data-article-bar] .text-truncate'))
			const paragraph = requireValue(document.querySelector('#article sup')?.closest('p'))
			const rows = paragraph.getBoundingClientRect().height / 24
			expect.soft(related.left).toBeGreaterThan(brand.right)
			expect.soft(related.top).toBeLessThan(brand.bottom)
			expect.soft(label.scrollWidth).toBe(label.clientWidth)
			expect.soft(full.textContent?.trim()).toBe('')
			expect.soft(full.getAttribute('title')).toBe('Full screen')
			// A raised box would add a fraction of a line to the paragraph that holds the footnote.
			expect.soft(rows).toBe(Math.round(rows))
		},
	)

	it.each([
		{
			act: 'its close button',
			lands: 'Contents',
			run: () => page.getByRole('button', { name: 'Close contents', exact: true }).click(),
		},
		{ act: 'Escape', lands: 'Contents', run: () => userEvent.keyboard('{Escape}') },
		{
			act: 'a link to another section',
			lands: 'Lessons',
			run: () => page.getByRole('link', { name: 'Lessons', exact: true }).click(),
		},
		{
			act: 'a link to the section of the address',
			lands: 'Handover',
			run: () => page.getByRole('link', { name: 'Handover', exact: true }).click(),
		},
		{ act: 'the Back button', lands: 'Timeline', run: () => history.back() },
	])('closes the contents drawer after $act and gives the focus to $lands', async (row) => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Article')
		for (const name of ['Timeline', 'Handover']) {
			await openArticleContents()
			await page.getByRole('link', { name, exact: true }).click()
			await settleShowcaseScroll()
		}
		await openArticleContents()
		const panel = requireValue(document.getElementById('article-contents'))
		expect(readRole(panel)).toBe('dialog')
		expect(panel.contains(document.activeElement)).toBe(true)
		await row.run()
		await waitForCondition(
			'the drawer closes and the focus lands',
			() =>
				panel.matches(':not(.show, .hiding)') &&
				readName(requireValue(document.activeElement)) === row.lands,
		)
		await settleShowcaseScroll()
		expect(document.body.style.overflow).toBe('')
		// The page rests where the focus stands, under the banner and inside the window.
		const { top } = requireValue(document.activeElement).getBoundingClientRect()
		expect(top).toBeLessThan(innerHeight)
	})

	it('stands the same list beside the article from lg, with no button that opens it', async () => {
		await page.viewport(390, 844)
		await buildShowcase()
		await enterPage('Article')
		const list = requireValue(document.getElementById('article-toc'))
		const opener = page.getByRole('button', { name: 'Contents', exact: true })
		await openArticleContents()
		await page.viewport(1280, 844)
		await waitForCondition(
			'the drawer becomes the sidebar',
			() => document.querySelector('#article-contents.show') === null,
		)
		expect(document.querySelectorAll('[data-article-body] ~ * nav, #article-toc')).toHaveLength(1)
		expect(document.getElementById('article-toc')).toBe(list)
		expect(list.checkVisibility()).toBe(true)
		expect(list.closest('[role="dialog"]')).toBeNull()
		expect(opener.elements()).toHaveLength(0)
	})

	it.each([
		{ width: 390, height: 844 },
		{ width: 1280, height: 900 },
	] as const)(
		'grows the reading line from 0 as the article reaches the banner to 100% as the last reaches the foot at $width px',
		async ({ width, height }) => {
			await page.viewport(width, height)
			await buildShowcase()
			await enterPage('Article')
			const article = requireValue(document.querySelector('[data-article-body]'))
			const lines = [...document.querySelectorAll('.progress-scroll')]
			expect(lines).toHaveLength(1)
			const line = requireValue(lines[0])
			expect(article.firstElementChild).toBe(line)
			expect(line.getAttribute('aria-hidden')).toBe('true')
			const bar = requireValue(line.querySelector('.progress-bar'))
			const banner = requireValue(document.querySelector('[data-workbench-banner]'))
			const sticky = banner.getBoundingClientRect().height

			const last = requireValue(article.querySelector('#article-lessons > p:last-child'))
			const start = Math.round(article.getBoundingClientRect().top + scrollY - sticky)
			const end = Math.round(last.getBoundingClientRect().bottom + scrollY - innerHeight)
			const middle = Math.round((start + end) / 2)
			const shares = []
			for (const target of [start, middle, end]) {
				window.scrollTo({ top: target, behavior: 'instant' })
				await waitForFrame()
				await waitForFrame()
				shares.push((bar.getBoundingClientRect().width / line.getBoundingClientRect().width) * 100)
			}
			expect(requireValue(shares[0])).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(shares[1]) - 50)).toBeLessThanOrEqual(1)
			expect(Math.abs(requireValue(shares[2]) - 100)).toBeLessThanOrEqual(1)
		},
	)

	it('renders the author card with Topics underneath and keeps the byline on one line', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Article')
		const article = requireValue(document.querySelector<HTMLElement>('[data-article-body]'))
		const byline = requireValue(article.querySelector<HTMLElement>('[data-article-byline]'))
		const author = requireValue(document.querySelector<HTMLElement>('[data-article-author]'))
		const topics = requireValue(author.nextElementSibling)
		expect(topics.getAttribute('aria-label')).toBe('Topics')
		expect(byline.querySelector('[aria-label="Topics"]')).toBeNull()
		expect(author.previousElementSibling).toBe(article)
		expect(author.querySelectorAll('button, a')).toHaveLength(0)
		expect(author.querySelector('.avatar')?.textContent?.trim()).toBe('MH')
		expect(readText(requireValue(author.querySelector('.avatar')))).toBe('')
		expect(readText(author)).toContain('Mira Haddad')
		expect(readText(author)).toContain('Operations editor, Rotterdam')
		expect([...topics.querySelectorAll('.badge')].map(readText)).toStrictEqual([
			'Engineering',
			'Shipment tracking',
		])
		for (const width of [390, 1280]) {
			await page.viewport(width, 844)
			const parts = [...byline.querySelectorAll(':scope > div > span')].map((node) =>
				node.getBoundingClientRect(),
			)
			expect(Math.abs(requireValue(parts[0]).top - requireValue(parts[1]).top)).toBeLessThan(2)
			expect(readPageFit()).toStrictEqual({
				repeated: 'nothing',
				sideways: 'fits',
				spill: 'nothing',
				region: width === 390 ? 'scrolls' : 'fits',
			})
		}
	})

	it('lays three Related cards in one column at 390 px and three at 1280 px, opens Mail, and keeps two cards in the aside', async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Article')
		const aside = requireValue(document.querySelector('div:has(> [data-article-body]) + div'))
		expect(aside.querySelector('#article-contents')).not.toBeNull()
		expect(aside.querySelector('#article-share-title')).not.toBeNull()
		expect(aside.querySelector('#article-related')).toBeNull()
		const related = requireValue(document.getElementById('article-related'))
		const cards = [...related.querySelectorAll('.card')]
		expect(cards).toHaveLength(3)
		expect(
			cards.map((card) => [
				readText(requireValue(card.querySelector('a.stretched-link'))),
				card.querySelector('a.stretched-link')?.getAttribute('href'),
			]),
		).toStrictEqual([
			['Launch Harborline Track', '#launch'],
			["Run today's dispatch", '#dispatch'],
			['Work through the dispatch inbox', '#mail'],
		])
		const wideBoxes = cards.map((card) => card.getBoundingClientRect())
		expect(new Set(wideBoxes.map((box) => Math.round(box.top))).size).toBe(1)
		expect(requireValue(wideBoxes[1]).left).toBeGreaterThan(requireValue(wideBoxes[0]).right - 1)
		expect(requireValue(wideBoxes[2]).left).toBeGreaterThan(requireValue(wideBoxes[1]).right - 1)
		await page.viewport(390, 844)
		const narrowBoxes = cards.map((card) => card.getBoundingClientRect())
		expect(new Set(narrowBoxes.map((box) => Math.round(box.left))).size).toBe(1)
		expect(requireValue(narrowBoxes[1]).top).toBeGreaterThanOrEqual(
			requireValue(narrowBoxes[0]).bottom - 1,
		)
		expect(requireValue(narrowBoxes[2]).top).toBeGreaterThanOrEqual(
			requireValue(narrowBoxes[1]).bottom - 1,
		)
		await page.viewport(1280, 900)
		await page
			.getByRole('region', { name: 'Related', exact: true })
			.getByRole('link', { name: 'Work through the dispatch inbox', exact: true })
			.click()
		await waitForCondition(
			'related card arrives at Mail',
			() => document.title === 'Mail · Veneer showcase',
		)
	})
})
