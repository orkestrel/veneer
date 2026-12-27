import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readAccessibilityNode,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { renderTreeFixture } from '../../../setupBrowser.js'

const teardown = createTeardown()
describe('tree composables', () => {
	afterEach(() => teardown.destroy())

	it('indents flat levels logically and draws disclosure marks without adding accessible text', async () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		// The chevron turns over a transition, so reduced motion lets each turn read at once.
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		const { host, nodes } = renderTreeFixture()
		teardown.add(() => host.remove())
		const parent = requireValue(nodes[0])
		const child = requireValue(nodes[1])
		const leaf = requireValue(nodes[2])
		for (const theme of ['light', 'dark']) {
			host.setAttribute('data-bs-theme', theme)
			for (const direction of ['ltr', 'rtl']) {
				host.dir = direction
				expect(
					Number.parseFloat(readStyle(child, 'padding-inline-start')) -
						Number.parseFloat(readStyle(parent, 'padding-inline-start')),
				).toBe(20)
				expect(
					Number.parseFloat(readStyle(leaf, 'padding-inline-start')) -
						Number.parseFloat(readStyle(parent, 'padding-inline-start')),
				).toBe(40)
				expect(readStyle(parent, 'content', '::before')).toBe('""')
				expect(readStyle(parent, 'border-right-width', '::before')).toBe('2px')
				expect(readStyle(leaf, 'visibility', '::before')).toBe('hidden')
				const closed = readStyle(parent, 'transform', '::before')
				parent.setAttribute('aria-expanded', 'true')
				expect(readStyle(parent, 'transform', '::before')).not.toBe(closed)
				expect((await readAccessibilityNode(parent)).name).toBe('Projects')
				parent.setAttribute('aria-expanded', 'false')
			}
		}
	})

	it("starts every wrapped line of a long label at its first line's text edge, for a parent and a leaf, in both directions", () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const { host, nodes } = renderTreeFixture()
		teardown.add(() => host.remove())
		// A narrow host wraps the label onto several lines beside the chevron's reserved box.
		host.style.inlineSize = '14rem'
		const rows = [requireValue(nodes[1]), requireValue(nodes[3])]
		for (const row of rows) row.textContent = 'Baltic service timetables, crossings, and port calls'
		const readings: Record<string, readonly number[]> = {}
		for (const direction of ['ltr', 'rtl']) {
			host.dir = direction
			for (const row of rows) {
				const range = document.createRange()
				range.selectNodeContents(row)
				// Each line's text starts at its leftmost fragment, or its rightmost under right to left.
				const starts = new Map<number, number>()
				for (const box of range.getClientRects()) {
					const top = Math.round(box.top)
					const start = direction === 'ltr' ? box.left : box.right
					const known = starts.get(top)
					starts.set(
						top,
						known === undefined
							? start
							: direction === 'ltr'
								? Math.min(known, start)
								: Math.max(known, start),
					)
				}
				const lines = Array.from(starts.values())
				readings[`${row.getAttribute('aria-expanded') === null ? 'leaf' : 'parent'} ${direction}`] =
					lines.map((start) => Math.abs(Math.round(start - requireValue(lines[0]))))
			}
		}
		// A label that wraps and starts every line at one edge reads aligned; any other reads its offsets.
		expect(
			Object.fromEntries(
				Object.entries(readings).map(([name, offsets]) => [
					name,
					offsets.length > 1 && offsets.every((offset) => offset === 0)
						? 'aligned'
						: offsets.join(' '),
				]),
			),
		).toStrictEqual({
			'parent ltr': 'aligned',
			'leaf ltr': 'aligned',
			'parent rtl': 'aligned',
			'leaf rtl': 'aligned',
		})
	})

	it('rounds the last visible row as Bootstrap rounds the first, while a closed branch hides the last child and after it opens', () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const fixture = render(
			'<div class="list-group" role="tree" aria-label="Folders" data-vn-tree><div class="list-group-item" role="treeitem" aria-level="1">Harbor</div><div class="list-group-item" role="treeitem" aria-level="1" aria-expanded="false">Archive</div><div class="list-group-item" role="treeitem" aria-level="2" hidden>Baltic</div><div class="list-group-item" role="treeitem" aria-level="2" hidden>Nordic</div></div>',
		)
		teardown.add(() => fixture.remove())
		const rows = Array.from(fixture.querySelectorAll('[role="treeitem"]'))
		const radius = readStyle(requireValue(rows[0]), 'border-top-left-radius')
		expect(Number.parseFloat(radius)).toBeGreaterThan(0)
		const corners = ['border-bottom-left-radius', 'border-bottom-right-radius']
		expect(
			rows
				.filter((row) => row.checkVisibility())
				.map((row) => corners.map((corner) => readStyle(row, corner))),
		).toStrictEqual([
			['0px', '0px'],
			[radius, radius],
		])
		requireValue(rows[1]).setAttribute('aria-expanded', 'true')
		for (const row of rows) row.removeAttribute('hidden')
		expect(rows.map((row) => corners.map((corner) => readStyle(row, corner)))).toStrictEqual([
			['0px', '0px'],
			['0px', '0px'],
			['0px', '0px'],
			[radius, radius],
		])
	})

	it('rounds the first visible row as Bootstrap rounds the first child, while a filter hides that child', () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const fixture = render(
			'<div class="list-group" role="tree" aria-label="Folders" data-vn-tree><div class="list-group-item" role="treeitem" aria-level="1" hidden>Harbor</div><div class="list-group-item" role="treeitem" aria-level="1">Archive</div><div class="list-group-item" role="treeitem" aria-level="1">Baltic</div></div>',
		)
		teardown.add(() => fixture.remove())
		const [, first, last] = fixture.querySelectorAll('[role="treeitem"]')
		const corners = ['border-top-left-radius', 'border-top-right-radius']
		const radius = readStyle(requireValue(last), 'border-bottom-left-radius')
		expect(Number.parseFloat(radius)).toBeGreaterThan(0)
		expect(
			[first, last].map((row) => corners.map((corner) => readStyle(requireValue(row), corner))),
		).toStrictEqual([
			[radius, radius],
			['0px', '0px'],
		])
	})

	it("draws Bootstrap's own focus ring inside a focused row, with no outline beside it", () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const { host, nodes } = renderTreeFixture()
		teardown.add(() => host.remove())
		for (const theme of ['light', 'dark']) {
			host.setAttribute('data-bs-theme', theme)
			for (const node of [requireValue(nodes[0]), requireValue(nodes[2])]) {
				node.tabIndex = 0
				node.focus()
				expect(node.matches(':focus-visible')).toBe(true)
				expect(readStyle(node, 'outline-style')).toBe('none')
				// Bootstrap's ring is 0.25rem of its translucent focus color.
				const shadow = readStyle(node, 'box-shadow')
				expect(shadow).toMatch(/ 0px 0px 0px 4px inset$/)
				expect(
					matchesColor(
						shadow.slice(0, shadow.indexOf(')') + 1),
						readToken(node, '--bs-focus-ring-color'),
					),
				).toBe(true)
				node.blur()
				// Control: the row at rest draws no ring.
				expect(readStyle(node, 'box-shadow')).toBe('none')
			}
		}
	})

	it('returns the ring inside a focused row as a Highlight outline under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const { host, nodes } = renderTreeFixture()
		teardown.add(() => host.remove())
		await stageMedia({ forced: true })
		const node = requireValue(nodes[0])
		node.tabIndex = 0
		node.focus()
		expect(node.matches(':focus-visible')).toBe(true)
		expect(readStyle(node, 'box-shadow')).toBe('none')
		expect(
			['outline-style', 'outline-width', 'outline-offset'].map((property) =>
				readStyle(node, property),
			),
		).toEqual(['solid', '2px', '-2px'])
		expect(parseColor(readStyle(node, 'outline-color'))).toEqual(parseCSSColor('Highlight'))
	})

	it("paints a current row at every level with Bootstrap's solid list-group active fill, its chevron in the row's ink, at the rest weight", () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const { host, nodes } = renderTreeFixture()
		teardown.add(() => host.remove())
		const rows = [requireValue(nodes[0]), requireValue(nodes[1]), requireValue(nodes[2])]
		for (const theme of ['light', 'dark']) {
			host.setAttribute('data-bs-theme', theme)
			for (const row of rows) {
				const weight = readStyle(row, 'font-weight')
				const edge = readStyle(row, 'border-inline-start-width')
				row.setAttribute('aria-current', 'location')
				expect(
					matchesColor(
						readStyle(row, 'background-color'),
						readToken(row, '--bs-list-group-active-bg'),
					),
				).toBe(true)
				expect(
					matchesColor(readStyle(row, 'color'), readToken(row, '--bs-list-group-active-color')),
				).toBe(true)
				expect(
					matchesColor(readStyle(row, 'border-right-color', '::before'), readStyle(row, 'color')),
				).toBe(true)
				expect([
					readStyle(row, 'font-weight'),
					readStyle(row, 'border-inline-start-width'),
				]).toEqual([weight, edge])
				row.setAttribute('aria-current', 'false')
				// Control: a row that is not current keeps the list's own surface.
				expect(
					matchesColor(
						readStyle(row, 'background-color'),
						readToken(row, '--bs-list-group-active-bg'),
					),
				).toBe(false)
				row.removeAttribute('aria-current')
			}
		}
	})

	it('retains border marks and a visible focus outline under forced colors without motion', async () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		teardown.add(() => releaseMedia())
		const { host, nodes } = renderTreeFixture()
		teardown.add(() => host.remove())
		const parent = requireValue(nodes[0])
		parent.tabIndex = 0
		parent.focus()
		await stageMedia({ forced: true, motion: false })
		expect(readStyle(parent, 'border-right-style', '::before')).toBe('solid')
		expect(readStyle(parent, 'outline-style')).toBe('solid')
		expect(Number.parseFloat(readStyle(parent, 'outline-width'))).toBeGreaterThan(0)
		expect(readStyle(parent, 'transition-duration', '::before')).toBe('0s')
	})
})
