import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import { createTeardown, requireValue } from '@orkestrel/test'
import { readStyle, releaseMedia, stageMedia } from '@orkestrel/test/browser'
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
