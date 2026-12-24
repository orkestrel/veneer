import { requireValue, waitForCondition } from '@orkestrel/test'
import { describeTree, readName } from '@orkestrel/test/browser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	buildShowcase,
	enterPage,
	resetShowcase,
	settleShowcaseScroll,
} from '../../setupBrowser.js'

const VIEWPORT = Object.freeze({ width: innerWidth, height: innerHeight })

describe('Article', () => {
	beforeAll(async () => {
		await page.viewport(1280, 900)
		await buildShowcase()
		await enterPage('Article')
	})

	afterAll(() => resetShowcase(VIEWPORT))

	it('names the snippet Copy and the Share card Copy apart while each still shows the word Copy', () => {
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
		'keeps phone article navigation and comparison actions deliberately stacked at %s',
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
			const caption = requireValue(
				document.querySelector('#article-figure figcaption'),
			).getBoundingClientRect()
			const full = page
				.getByRole('button', { name: 'Full screen', exact: true })
				.element()
				.getBoundingClientRect()
			expect.soft(related.left).toBe(brand.left)
			expect.soft(related.top).toBeGreaterThanOrEqual(brand.bottom)
			expect.soft(full.width).toBe(caption.width)
		},
	)
})
