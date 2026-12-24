import { requireValue, waitForCondition } from '@orkestrel/test'
import { describeTree, pressKeys, readName, readText } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	COMPONENT_WAIT,
	buildShowcase,
	destroyShowcase,
	enterPage,
	readBarEdges,
	readScrollspySelection,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

describe('Article', () => {
	it.each([320, 360, 390, 440])(
		'keeps phone article navigation and comparison actions deliberately stacked at %s',
		async (width) => {
			const original = { width: innerWidth, height: innerHeight }
			try {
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
				const caption = requireValue(
					document.querySelector('#article-figure figcaption'),
				).getBoundingClientRect()
				const full = page
					.getByRole('button', { name: 'Full screen', exact: true })
					.element()
					.getBoundingClientRect()
				console.info('Phone Article geometry', {
					width,
					brand: brand.left,
					related: related.left,
					caption: caption.width,
					full: full.width,
				})
				expect.soft(related.left).toBe(brand.left)
				expect.soft(related.top).toBeGreaterThanOrEqual(brand.bottom)
				expect.soft(full.width).toBe(caption.width)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
				await page.viewport(original.width, original.height)
			}
		},
	)

	// D7
	it('keeps Copy and its following output in the code block wrapper', async () => {
		try {
			await buildShowcase()
			await enterPage('Article')
			const snippet = requireValue(document.getElementById('article-snippet'))
			const wrapper = requireValue(snippet.closest('pre')?.parentElement)
			const copy = requireValue(wrapper.querySelector('[data-article-copy="snippet"]'))
			expect(wrapper.classList.contains('position-relative')).toBe(true)
			expect(copy.nextElementSibling?.localName).toBe('output')
			expect(copy.parentElement?.classList.contains('top-0')).toBe(true)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	// D7
	it('shares a fixed readonly sample address across navigation', async () => {
		try {
			await buildShowcase()
			await enterPage('Article')
			const link = requireValue(
				document.querySelector<HTMLInputElement>('input[data-article-link]'),
			)
			expect(link.value).toBe('https://harborline.example/journal/shipment-timeline')
			expect(link.readOnly).toBe(true)
			expect(link.classList.contains('form-control-sm')).toBe(true)
			expect(link.parentElement?.classList.contains('input-group')).toBe(true)
			await page.getByRole('link', { name: 'Related reading', exact: true }).click()
			expect(link.value).toBe('https://harborline.example/journal/shipment-timeline')
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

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

	it('starts the table of contents level with the article at rest from lg', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			const start = requireValue(
				requireValue(document.querySelector('[data-article-body]')).firstElementChild,
			)
			const toc = page.getByRole('navigation', { name: 'In this article', exact: true }).element()
			expect(getComputedStyle(requireValue(toc.parentElement)).position).toBe('sticky')
			expect(
				Math.abs(toc.getBoundingClientRect().top - start.getBoundingClientRect().top),
			).toBeLessThanOrEqual(1)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('marks Intake at rest and Lessons at the page end from lg, with nothing after the last section', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			const contents = { navigation: 'In this article' }
			await waitForCondition(
				'the contents mark Intake at rest',
				() => readScrollspySelection(contents) === 'Intake',
				COMPONENT_WAIT,
			)
			// No spacer follows the last section, so the article ends with its last paragraph.
			const lessons = requireValue(document.getElementById('article-lessons'))
			const article = requireValue(document.querySelector('[data-article-body]'))
			expect(lessons.nextElementSibling).toBeNull()
			expect(
				Math.abs(
					article.getBoundingClientRect().bottom -
						requireValue(lessons.lastElementChild).getBoundingClientRect().bottom,
				),
			).toBeLessThanOrEqual(1)
			await pressKeys('{End}')
			await settleShowcaseScroll()
			await waitForCondition(
				'the contents mark Lessons at the page end',
				() => readScrollspySelection(contents) === 'Lessons',
				COMPONENT_WAIT,
			)
			expect(Math.ceil(scrollY + innerHeight)).toBeGreaterThanOrEqual(
				document.documentElement.scrollHeight - 1,
			)
			await pressKeys('{Home}')
			await settleShowcaseScroll()
			await waitForCondition(
				'the contents mark Intake again at the top',
				() => readScrollspySelection(contents) === 'Intake',
				COMPONENT_WAIT,
			)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it('adds nothing above the tools beyond the row gutter below lg', async () => {
		try {
			await page.viewport(390, 844)
			await buildShowcase()
			await enterPage('Article')
			const body = requireValue(document.querySelector('[data-article-body]'))
			const share = page.getByRole('region', { name: 'Share', exact: true }).element()
			const gutter = 1.5 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
			expect(
				Math.abs(share.getBoundingClientRect().top - body.getBoundingClientRect().bottom - gutter),
			).toBeLessThanOrEqual(1)
		} finally {
			destroyShowcase()
			history.replaceState(null, '', location.pathname)
		}
	})

	it.each([
		{ width: 1280, height: 900 },
		{ width: 390, height: 844 },
	])(
		'aligns the Article bar controls with the body content edges within one pixel at $width × $height',
		async ({ width, height }) => {
			try {
				await page.viewport(width, height)
				await buildShowcase()
				await enterPage('Article')
				const bar = requireValue(document.querySelector<HTMLElement>('[data-article-bar]'))
				const body = requireValue(document.querySelector<HTMLElement>('[data-article-body]'))
				const aside = page
					.getByRole('complementary', { name: 'Article tools', exact: true })
					.element()
				// The page body's content edges: the article leads at every width, and the aside trails from
				// lg while the article trails below it.
				const trailing = width >= 992 ? aside : body
				const lead =
					body.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(body).paddingLeft)
				const trail =
					trailing.getBoundingClientRect().right -
					Number.parseFloat(getComputedStyle(trailing).paddingRight)
				const [aligned, padded] = readBarEdges(bar, lead, trail)
				expect(Math.abs(aligned.lead)).toBeLessThanOrEqual(1)
				const related = page.getByRole('link', { name: 'Related reading', exact: true }).element()
				expect(
					Math.abs(width < 576 ? related.getBoundingClientRect().left - lead : aligned.trail),
				).toBeLessThanOrEqual(1)
				// Control: extra bar padding on both sides moves the controls inside the body's edges.
				expect(padded.lead).toBeGreaterThan(1)
				expect(padded.trail).toBeLessThan(-1)
			} finally {
				destroyShowcase()
				history.replaceState(null, '', location.pathname)
			}
		},
		120_000,
	)

	it('dismisses footnotes with Escape, another footnote, and an outside click', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			await page.getByRole('button', { name: 'Footnote 1', exact: true }).click()
			await expect
				.element(
					page
						.getByRole('tooltip')
						.getByText(
							"The four feeds were two carrier APIs, the customs broker's daily file, and the dock scanners.",
							{ exact: true },
						),
				)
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

	it('names the snippet Copy and the Share card Copy apart while each still shows the word Copy', async () => {
		try {
			await page.viewport(1280, 900)
			await buildShowcase()
			await enterPage('Article')
			const copies = [...document.querySelectorAll('[data-article-copy]')]
			expect(copies.map((copy) => copy.getAttribute('data-article-copy'))).toStrictEqual([
				'snippet',
				'link',
			])
			expect(copies.map((copy) => readName(copy))).toStrictEqual(['Copy snippet', 'Copy link'])
			expect(
				copies.map((copy) =>
					[...copy.childNodes]
						.filter(
							(node) => !(node instanceof Element && node.classList.contains('visually-hidden')),
						)
						.map((node) => node.textContent)
						.join('')
						.trim(),
				),
			).toStrictEqual(['Copy', 'Copy'])
			const tree = describeTree(page.getByRole('main').element())
				.split('\n')
				.map((line) => line.trim())
			expect(
				tree.flatMap((line) => /^button "(Copy[^"]*)"/u.exec(line)?.slice(1) ?? []),
			).toStrictEqual(['Copy snippet', 'Copy link'])
			// Control: the same two buttons without their subjects would share one name.
			expect(new Set(copies.map((copy) => copy.textContent?.trim().split(/\s+/u)[0])).size).toBe(1)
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
				.getByRole('button', { name: 'Copy snippet', exact: true })
			const link = page
				.getByRole('region', { name: 'Share', exact: true })
				.getByRole('button', { name: 'Copy link', exact: true })
			const snippetButton = snippet.element()
			const linkButton = link.element()
			const snippetOutput = requireValue(snippetButton.nextElementSibling)
			const linkOutput = requireValue(linkButton.nextElementSibling)
			await snippet.click()
			await waitForCondition(
				'the snippet copy reports locally',
				() => readText(snippetOutput) === 'Copied',
			)
			expect(readText(linkOutput)).toBe('')
			// Each button reports its own copy in the success paint of its own fill or outline.
			expect(readName(snippetButton)).toBe('Copied')
			expect(snippetButton.classList.contains('btn-outline-success')).toBe(true)
			expect(readName(linkButton)).toBe('Copy link')
			await link.click()
			await waitForCondition(
				'the article link copy reports locally',
				() => readText(linkOutput) === 'Copied',
			)
			expect(readText(snippetOutput)).toBe('Copied')
			expect(readName(linkButton)).toBe('Copied')
			expect(linkButton.classList.contains('btn-success')).toBe(true)
			expect(linkButton.classList.contains('btn-primary')).toBe(false)
			await waitForCondition(
				'both copy buttons rest again',
				() => readName(snippetButton) === 'Copy snippet' && readName(linkButton) === 'Copy link',
				{ budget: 5_000 },
			)
			expect(linkButton.classList.contains('btn-primary')).toBe(true)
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
