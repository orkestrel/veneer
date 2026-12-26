import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_break.scss?inline'
import { createRecorder, createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const RULES = [
	['break-inside-avoid', 'break-inside', 'avoid'],
	['break-before-page', 'break-before', 'page'],
	['break-after-page', 'break-after', 'page'],
] as const

describe('break utilities', () => {
	afterEach(() => teardown.destroy())

	it('names the classes and writes the break partial in one utilities block, beside a planted bootstrap control', () => {
		expect(CLASS_NAMES.veneer.utilities.break).toStrictEqual({
			inside: { avoid: 'break-inside-avoid' },
			before: { page: 'break-before-page' },
			after: { page: 'break-after-page' },
		})
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					rules: flattenRules(adopted.sheet).map(({ selector, declarations }) => ({
						selector,
						declarations,
					})),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
				rules: RULES.map(([selector, property, value]) => ({
					selector: `.${selector}`,
					declarations: [{ property, value, important: false }],
				})),
			})),
		)
	})

	it('sets each break on its element and changes no box on the screen', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['', ...RULES.map(([name]) => name)]
				.map((name) => `<div class="card mb-3 ${name}"><div class="card-body">Stop</div></div>`)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const [plain, ...cards] = [...fixture.querySelectorAll('.card')]
		const box = requireValue(plain).getBoundingClientRect()
		expect(
			cards.map((card, index) => {
				const [, property] = requireValue(RULES[index])
				const { width, height } = card.getBoundingClientRect()
				return [readStyle(card, property), readStyle(requireValue(plain), property), width, height]
			}),
		).toStrictEqual(RULES.map(([, , value]) => [value, 'auto', box.width, box.height]))
	})

	it('keeps a block whole at the end of a column with break-inside-avoid, where a block without the class is cut', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			['', 'break-inside-avoid']
				.map(
					(name) =>
						`<div style="columns: 2; column-fill: auto; height: 300px"><div style="height: 200px">1</div><div class="${name}" data-stop style="height: 200px">2</div></div>`,
				)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		expect(
			Array.from(fixture.querySelectorAll('[data-stop]'), (stop) => stop.getClientRects().length),
		).toStrictEqual([2, 1])
	})

	// A letter page holds less than 1056 px, so two blocks of 600 px reach over the end of the first one.
	it.each([
		['one page for three short blocks', ['', '', ''], [200, 200, 200], 1],
		[
			'two pages where the second block starts one',
			['', 'break-before-page', ''],
			[200, 200, 200],
			2,
		],
		['two pages where the first block ends one', ['break-after-page', '', ''], [200, 200, 200], 2],
		['two pages where their ends cut the blocks', ['', '', ''], [600, 600, 500], 2],
		[
			'three pages where each block stays whole',
			['', 'break-inside-avoid', 'break-inside-avoid'],
			[600, 600, 500],
			3,
		],
	])('prints %s', async (_subject, names, heights, pages) => {
		const session = cdp()
		const heard =
			createRecorder<readonly [{ readonly message: string; readonly sessionId: string }]>()
		session.on('Target.receivedMessageFromTarget', heard.handler)
		teardown.add(() => {
			session.off('Target.receivedMessageFromTarget', heard.handler)
		})
		const { targetId } = await session.send('Target.createTarget', { url: 'about:blank' })
		teardown.add(async () => {
			await session.send('Target.closeTarget', { targetId })
		})
		const { sessionId } = await session.send('Target.attachToTarget', { targetId, flatten: false })
		const blocks = names.map(
			(name, index) => `<div class="${name}" style="height: ${heights[index]}px">Stop</div>`,
		)
		const html = `<!doctype html><html data-bs-theme="light"><head><style>${bootstrap}</style><style>${styles}</style></head><body>${blocks.join('')}</body></html>`
		for (const [id, method, params] of [
			[1, 'Page.setDocumentContent', { frameId: targetId, html }],
			[2, 'Page.printToPDF', {}],
		] as const) {
			await session.send('Target.sendMessageToTarget', {
				sessionId,
				message: JSON.stringify({ id, method, params }),
			})
			await waitForCondition(
				`${method} answers`,
				() =>
					heard.calls.some(
						([event]) => event.sessionId === sessionId && event.message.startsWith(`{"id":${id},`),
					),
				{ budget: 10_000 },
			)
		}
		// A page of an earlier row can still report its end, so the answer is read by its session.
		const answer = heard.calls.findLast(([event]) => event.sessionId === sessionId)?.[0].message
		const pdf = atob(requireValue(/"data":"([^"]+)"/u.exec(requireValue(answer))?.[1]))
		expect(pdf.match(/\/Type \/Page\b/gu)).toHaveLength(pages)
	})
})
