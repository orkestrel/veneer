import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/onehalf/index.css?raw'
import partial from '../../../../src/styles/utilities/_print.scss?inline'
import { createRecorder, createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	readColorContrast,
	readStyle,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp } from 'vitest/browser'
import { CONTRAST_LOOKS } from '../../../setupBrowser.js'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const { base: SHEET, alone: ALONE, links: LINKS } = CLASS_NAMES.veneer.components.paper
// Every tint, shadow, and sticky position a page puts on a sheet, beside a check that prints its tick.
const CONTENT =
	'<h3 class="sticky-top bg-body-tertiary">Run 118</h3>' +
	'<p class="alert alert-success shadow">Gate open <span class="badge text-bg-primary">24</span></p>' +
	'<p class="text-body-secondary bg-warning-subtle position-sticky top-0">Fragile</p>' +
	'<table class="table table-striped table-success"><tbody><tr><td>Oslo</td></tr></tbody></table>' +
	'<input type="checkbox" class="form-check-input" checked aria-label="Sealed">' +
	'<p class="visually-hidden">Blank</p>' +
	'<a href="https://northline.example/gate">Gate rules</a> <a href="#stop">Stop 1</a> <a class="link-external" href="https://northline.example/map" target="_blank">Map</a> <a href="/gate">Gate</a>'

describe('print utilities', () => {
	afterEach(() => teardown.destroy())

	it('writes the print partial in one utilities block that holds print rules alone, each on a sheet, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).map(({ keyword, layer }) => [keyword, layer]),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					conditions: [...new Set(flattenRules(adopted.sheet).map(({ context }) => context))],
					strays: flattenRules(adopted.sheet)
						.filter(({ selector }) => !selector.includes(`.${SHEET}`))
						.map(({ selector }) => selector),
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['utilities', 'bootstrap'].map((name) => ({
				blocks: [
					['@layer', undefined],
					['@page', name],
				],
				layers: [name],
				conditions: ['@media print'],
				strays: [],
			})),
		)
	})

	it.each(CONTRAST_LOOKS)(
		'takes the tints, the shadows, and the sticky positions off a printed sheet and prints it black on white, and changes nothing on the screen or outside the sheet, in $name',
		async (look) => {
			teardown.add(() => releaseMedia())
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-body text-body p-3">${[SHEET, '']
					.map(
						(name) => `<section class="${name} bg-body border shadow-sm p-4">${CONTENT}</section>`,
					)
					.join('')}</div>`,
			)
			teardown.add(() => fixture.remove())
			const readings = []
			for (const print of [false, true]) {
				await stageMedia({ print })
				readings.push(
					Array.from(fixture.querySelectorAll('section'), (sheet) => {
						const parts = [sheet, ...sheet.querySelectorAll('*')].filter(
							(part) => !part.matches('input'),
						)
						return {
							tints: parts.filter(
								(part) =>
									!['rgba(0, 0, 0, 0)', 'rgb(255, 255, 255)'].includes(
										readStyle(part, 'background-color'),
									),
							).length,
							shadows: parts.filter((part) => readStyle(part, 'box-shadow') !== 'none').length,
							sticky: parts.filter((part) => readStyle(part, 'position') === 'sticky').length,
							black: parts.every((part) => matchesColor(readStyle(part, 'color'), 'rgb(0, 0, 0)')),
							white: matchesColor(readStyle(sheet, 'background-color'), 'rgb(255, 255, 255)'),
							frame: [readStyle(sheet, 'padding-left'), readStyle(sheet, 'border-left-width')],
							hidden: readStyle(requireValue(sheet.querySelector('.visually-hidden')), 'position'),
							check: readStyle(requireValue(sheet.querySelector('input')), 'background-color'),
						}
					}),
				)
			}
			const [screen, paper] = readings
			const [sheet, plain] = requireValue(screen)
			const [printed, other] = requireValue(paper)
			// The class changes no paint on the screen, and a block without it prints as Bootstrap draws it.
			expect(sheet).toStrictEqual(plain)
			expect(other).toStrictEqual(plain)
			expect(requireValue(plain).tints).toBeGreaterThan(0)
			expect(requireValue(plain).shadows).toBeGreaterThan(0)
			expect(requireValue(plain).sticky).toBe(2)
			expect(printed).toStrictEqual({
				tints: 0,
				shadows: 0,
				sticky: 0,
				black: true,
				white: true,
				frame: ['0px', '0px'],
				hidden: 'absolute',
				check: requireValue(plain).check,
			})
			const [first] = fixture.querySelectorAll('section')
			expect(
				readColorContrast(requireValue(first), readStyle(requireValue(first), 'color')),
			).toBeCloseTo(21, 0)
		},
	)

	it('prints the address after each link that leaves the site with paper-links, and no address on the screen, for a place on the page, or without the class', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			[`${SHEET} ${LINKS}`, SHEET]
				.map((name) => `<section class="${name}">${CONTENT}</section>`)
				.join(''),
		)
		teardown.add(() => fixture.remove())
		const readings = []
		for (const print of [false, true]) {
			await stageMedia({ print })
			readings.push(
				Array.from(fixture.querySelectorAll('section'), (sheet) =>
					Array.from(
						sheet.querySelectorAll('a'),
						(link) => /[\w:/.#]*[/#]\w+/u.exec(readStyle(link, 'content', '::after'))?.[0],
					),
				),
			)
		}
		expect(readings).toStrictEqual([
			[
				[undefined, undefined, undefined, undefined],
				[undefined, undefined, undefined, undefined],
			],
			[
				['https://northline.example/gate', undefined, 'https://northline.example/map', undefined],
				[undefined, undefined, undefined, undefined],
			],
		])
	})

	it('prints a sheet with paper-alone and hides every other part of the page, and hides nothing on the screen', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			`<nav class="navbar sticky-top d-flex" data-part="nav">Northline Freight</nav><main class="p-5 bg-body-tertiary overflow-hidden" data-part="main"><div class="card shadow d-flex" data-part="card"><p data-part="note">Note</p><section class="${SHEET} ${ALONE}" data-part="sheet"><p class="d-print-none" data-part="cue">Page break</p><p data-part="stop">Stop 1</p></section></div><section class="${SHEET}" data-part="other">Stop 2</section></main>`,
		)
		teardown.add(() => fixture.remove())
		const readings = []
		for (const print of [false, true]) {
			await stageMedia({ print })
			readings.push(
				Array.from(fixture.querySelectorAll('[data-part]'), (part) => [
					part.getAttribute('data-part'),
					readStyle(part, 'display'),
				]),
			)
		}
		expect(readings).toStrictEqual([
			[
				['nav', 'flex'],
				['main', 'block'],
				['card', 'flex'],
				['note', 'block'],
				['sheet', 'block'],
				['cue', 'block'],
				['stop', 'block'],
				['other', 'block'],
			],
			[
				['nav', 'none'],
				['main', 'contents'],
				['card', 'contents'],
				['note', 'none'],
				['sheet', 'block'],
				['cue', 'none'],
				['stop', 'block'],
				['other', 'none'],
			],
		])
		// The page around the sheet is white in dark mode too, up to the edge of the paper.
		expect(readStyle(document.documentElement, 'background-color')).toBe('rgb(255, 255, 255)')
		expect(readStyle(document.documentElement, 'color-scheme')).toBe('light')
	})

	// Each row prints a letter page, 612 by 792 points, unless a page rule of the document names another.
	it.each([
		['one page for a sheet alone, and none for the text around it', '', ALONE, 300, [[612, 792]]],
		[
			'three pages for a sheet that starts and ends its own page',
			'',
			'',
			300,
			[
				[612, 792],
				[612, 792],
				[612, 792],
			],
		],
		['the paper that size names', '@page { size: A4; }', ALONE, 300, [[595, 842]]],
		['the direction that size names', '@page { size: A4 landscape; }', ALONE, 300, [[842, 595]]],
		[
			'a page turned by page-orientation',
			'@page { page-orientation: rotate-left; }',
			ALONE,
			300,
			[[792, 612]],
		],
		[
			'two pages where the margins of the sheet leave no room for its text',
			'',
			ALONE,
			960,
			[
				[612, 792],
				[612, 792],
			],
		],
		[
			'one page where a page rule for the sheet narrows its margins',
			'@page vn-paper { margin: 5mm; }',
			ALONE,
			960,
			[[612, 792]],
		],
		[
			'two pages where a rule for the first page widens its margins',
			'@page vn-paper:first { margin-top: 100mm; }',
			ALONE,
			800,
			[
				[612, 792],
				[612, 792],
			],
		],
		[
			'two pages where the older page-break-before starts one',
			'.stop + .stop { page-break-before: always; }',
			ALONE,
			100,
			[
				[612, 792],
				[612, 792],
			],
		],
		[
			'a left page at the paper that a rule for left pages names',
			'.stop + .stop { break-before: page; } @page :left { size: A5; }',
			ALONE,
			100,
			[
				[612, 792],
				[420, 595],
			],
		],
		[
			'a right page at the paper that a rule for right pages names',
			'.stop + .stop { break-before: page; } @page :right { size: A5; }',
			ALONE,
			100,
			[
				[420, 595],
				[612, 792],
			],
		],
		// Three of the five lines fit the first page, and the last two fill the second page to its end.
		...(
			[
				['two pages where a paragraph splits after its third line', '', 2],
				['a third page where orphans holds the first four lines together', 'orphans: 4;', 3],
				['a third page where widows holds the last four lines together', 'widows: 4;', 3],
			] as const
		).map(
			([subject, rule, count]) =>
				[
					subject,
					`.stop + .stop { height: auto !important; padding-bottom: 900px; line-height: 20px; ${rule} } .stop + .stop::after { white-space: pre; content: '1\\A 2\\A 3\\A 4\\A 5'; }`,
					ALONE,
					1760,
					Array.from({ length: count }, () => [612, 792]),
				] as const,
		),
	] as const)('prints %s', async (_subject, rule, name, height, pages) => {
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
		const html = `<!doctype html><html data-bs-theme="dark"><head><style>${bootstrap}</style><style>${styles}</style><style>${rule}</style></head><body><p style="height: 400px">Before</p><main class="p-5"><section class="${SHEET} ${name}"><div class="stop" style="height: ${height / 2}px"></div><div class="stop" style="height: ${height / 2}px"></div></section></main><p style="height: 400px">After</p></body></html>`
		for (const [id, method, params] of [
			[1, 'Page.setDocumentContent', { frameId: targetId, html }],
			[2, 'Page.printToPDF', { preferCSSPageSize: true }],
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
		expect(
			Array.from(pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/gu), ([, width, length]) => [
				Math.round(Number(width)),
				Math.round(Number(length)),
			]),
		).toStrictEqual(pages)
	})
})
