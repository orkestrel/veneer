import { requireValue, waitForCondition } from '@orkestrel/test'
import { render } from '@orkestrel/test/browser'
import { Tree } from '@app/browser'
import { createVeneer, createVeneerTreePlugin } from '@src/browser'
import { describe, expect, it } from 'vitest'
import markup from '../../../../app/browser/sections/tree.html?raw'

describe('Tree', () => {
	it('opens a folder of the archive after the answer, names the folder that is offline, and answers nothing after its end', async () => {
		const host = render(markup)
		const scope = createVeneer(host, { plugins: [createVeneerTreePlugin()] })
		const tree = new Tree(host)
		const sources = [...host.querySelectorAll<HTMLElement>('[data-folder-source]')]
		const line = requireValue(sources[0]?.closest('figure')?.querySelector('output'))
		for (const row of sources) {
			row.click()
			await waitForCondition('the archive answers', () =>
				/^(?:\d+ folders opened|The archive is offline\. Open it to retry\.)$/u.test(line.value),
			)
			row.dataset.said = line.value
			line.value = ''
		}
		expect(new Set(sources.map((row) => row.dataset.said))).toStrictEqual(
			new Set(['2 folders opened', 'The archive is offline. Open it to retry.']),
		)
		tree.destroy()
		expect([tree.destroyed, tree.element]).toStrictEqual([true, host])
		scope.destroy()
	})

	it('counts the lanes that a check selects', () => {
		const host = render(markup)
		const scope = createVeneer(host, { plugins: [createVeneerTreePlugin()] })
		const tree = new Tree(host)
		const lanes = requireValue(host.querySelector('[data-vn-tree][data-vn-checkable]'))
		const line = requireValue(lanes.closest('figure')?.querySelector('output'))
		requireValue(
			lanes.querySelector<HTMLElement>('[data-vn-tree-check], input, [role="treeitem"]'),
		).click()
		expect(line.value).toMatch(/^(?:No|\d+) lanes? selected$/u)
		tree.destroy()
		scope.destroy()
	})
})
