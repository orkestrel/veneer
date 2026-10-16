import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	matchesColor,
	parseColor,
	parseCSSColor,
	readStyle,
	readToken,
	releaseMedia,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { adoptSheet } from '../../../setupStyles.js'
import { readAXNode, renderTreeFixture } from '../../../setupBrowser.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

describe('tree composables', () => {
	it('indents flat levels logically and draws disclosure marks without adding accessible text', async () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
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
				expect((await readAXNode(parent)).name).toBe('Projects')
				parent.setAttribute('aria-expanded', 'false')
			}
		}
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

	it('paints a current or selected row at every level as the subtle selection paints an active option, inside select-subtle only', () => {
		for (const sheet of [bootstrap, styles]) teardown.add(adoptSheet(sheet).release)
		const { host, nodes } = renderTreeFixture()
		const scope = document.createElement('nav')
		scope.className = 'select-subtle'
		host.before(scope)
		scope.append(host)
		teardown.add(() => scope.remove())
		const rows = [requireValue(nodes[0]), requireValue(nodes[1]), requireValue(nodes[2])]
		for (const theme of ['light', 'dark']) {
			scope.setAttribute('data-bs-theme', theme)
			for (const [index, row] of rows.entries()) {
				row.setAttribute(
					index === 1 ? 'aria-selected' : 'aria-current',
					index === 1 ? 'true' : 'location',
				)
				expect(
					matchesColor(
						readStyle(row, 'background-color'),
						readToken(row, '--bs-primary-bg-subtle'),
					),
				).toBe(true)
				expect(
					matchesColor(readStyle(row, 'color'), readToken(row, '--bs-primary-text-emphasis')),
				).toBe(true)
				expect(readStyle(row, 'border-inline-start-width')).toBe('3px')
				expect(
					matchesColor(
						readStyle(row, 'border-inline-start-color'),
						readToken(row, '--bs-primary-text-emphasis'),
					),
				).toBe(true)
				row.removeAttribute('aria-selected')
				row.setAttribute('aria-current', 'false')
				// Control: a row that is not current keeps the list's own surface.
				expect(readStyle(row, 'border-inline-start-width')).toBe('1px')
				expect(
					matchesColor(
						readStyle(row, 'background-color'),
						readToken(row, '--bs-primary-bg-subtle'),
					),
				).toBe(false)
				row.removeAttribute('aria-current')
			}
		}
		// Control: outside the scope a current row keeps the stock solid current-location fill.
		scope.classList.remove('select-subtle')
		const row = requireValue(rows[0])
		row.setAttribute('aria-current', 'location')
		expect(matchesColor(readStyle(row, 'background-color'), readToken(row, '--bs-primary'))).toBe(
			true,
		)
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
