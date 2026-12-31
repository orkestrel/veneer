import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../../../dist/src/onehalf/index.css?raw'
import highcontrast from '../../../../dist/src/highcontrast/index.css?raw'
import partial from '../../../../src/styles/modifiers/_status.scss?inline'
import statusMatrix from '../../../fixtures/matrices/status.md?raw'
import type { MatrixCase } from '@orkestrel/test'
import {
	createTeardown,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrixCases,
} from '@orkestrel/test'
import {
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { CONTRAST_LOOKS, readMarkContrast } from '../../../setupBrowser.js'
import { THEME_KEYS, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const TONE_KEYS: readonly string[] = Object.freeze([...THEME_KEYS, 'purple'])
const TONES: readonly string[] = Object.freeze([...TONE_KEYS, 'absent', 'empty', 'unknown'])
const LOOKS: readonly string[] = Object.freeze(['light', 'dark', 'nested', 'onehalf', 'forced'])
const PACK_MODES = Object.freeze(
	(['default', 'onehalf', 'highcontrast'] as const).flatMap((pack) =>
		(['light', 'dark'] as const).map((mode) => ({ name: `${pack} ${mode}`, pack, mode })),
	),
)
const CONTEXTS: readonly string[] = Object.freeze(['page', 'alert', 'outer'])
const DOTS: readonly string[] = Object.freeze(['bare', 'keyed', 'small', 'live'])

describe('status modifiers', () => {
	afterEach(() => teardown.destroy())

	it('writes the status modifier partial in one modifiers block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet).filter(({ keyword }) => keyword === '@layer'),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'modifiers', layer: undefined }],
				layers: ['modifiers'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('paints every toned line and the status dots inside it as status.md rules across modes, packs, contexts, and forced colors', async () => {
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles, themes, onehalf]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const cases: MatrixCase[] = []
		for (const look of LOOKS) {
			const forced = look === 'forced'
			await stageMedia({ forced, motion: false })
			const open =
				look === 'dark'
					? '<div data-bs-theme="dark" class="bg-body text-body">'
					: look === 'nested'
						? '<div data-bs-theme="dark" class="bg-body text-body"><div data-bs-theme="light" class="bg-body text-body">'
						: look === 'onehalf'
							? '<div data-vn-theme="onehalf" data-bs-theme="dark" class="bg-body text-body">'
							: '<div data-bs-theme="light" class="bg-body text-body">'
			const close = look === 'nested' ? '</div></div>' : '</div>'
			const refs =
				TONE_KEYS.map(
					(key) => `<span class="status-dot status-dot-${key}" data-ref="${key}"></span>`,
				).join('') + '<span class="status-dot status-dot-sm" data-ref="small"></span>'
			const cells = TONES.flatMap((tone) =>
				CONTEXTS.flatMap((context) => {
					const outerKey = tone === 'warning' ? 'danger' : 'warning'
					const otherKey = tone === 'danger' ? 'success' : 'danger'
					const attr =
						tone === 'absent'
							? ''
							: tone === 'empty'
								? ' data-vn-tone=""'
								: ` data-vn-tone="${tone}"`
					const inner =
						`<p data-control>Control</p>` +
						`<span class="status-dot status-dot-${otherKey}" data-keyed-ref></span>` +
						DOTS.map((dot) => {
							const classes =
								dot === 'bare'
									? 'status-dot'
									: dot === 'keyed'
										? `status-dot status-dot-${otherKey}`
										: dot === 'small'
											? 'status-dot status-dot-sm'
											: 'status-dot status-dot-live'
							return `<p${attr} data-cell="${tone}|${context}|${dot}"><span class="${classes}" data-dot></span>Harbor status</p>`
						}).join('')
					const wrapped =
						context === 'alert'
							? `<div class="alert alert-info" data-wrap="${tone}|${context}">${inner}</div>`
							: context === 'outer'
								? `<div data-vn-tone="${outerKey}" data-wrap="${tone}|${context}">${inner}</div>`
								: `<div data-wrap="${tone}|${context}">${inner}</div>`
					return wrapped
				}),
			).join('')
			const fixture = render(`${open}${refs}${cells}${close}`)
			try {
				const canvasText = requireValue(parseCSSColor('CanvasText'))
				const canvas = requireValue(parseCSSColor('Canvas'))
				const smallMask = readStyle(
					requireValue(fixture.querySelector('[data-ref="small"]')),
					'mask-image',
				)
				for (const tone of TONES) {
					const known = TONE_KEYS.includes(tone)
					const token = `--${tone === 'purple' ? 'vn' : 'bs'}-${tone}`
					const outerKey = tone === 'warning' ? 'danger' : 'warning'
					for (const context of CONTEXTS) {
						const wrap = requireValue(fixture.querySelector(`[data-wrap="${tone}|${context}"]`))
						const control = requireValue(wrap.querySelector('[data-control]'))
						const keyedRef = requireValue(wrap.querySelector('[data-keyed-ref]'))
						for (const dot of DOTS) {
							const line = requireValue(
								wrap.querySelector(`[data-cell="${tone}|${context}|${dot}"]`),
							)
							const mark = requireValue(line.querySelector('[data-dot]'))
							const lineColor = readStyle(line, 'color')
							const lineBg = readStyle(line, 'background-color')
							const ink = forced
								? matchesColor(requireValue(parseColor(lineColor)), canvasText)
									? 'system'
									: 'other'
								: known
									? matchesColor(lineColor, readToken(line, `${token}-text-emphasis`))
										? 'emphasis'
										: 'other'
									: lineColor === readStyle(control, 'color')
										? 'kept'
										: 'changed'
							const lineBgColor = requireValue(parseColor(lineBg))
							const fill = forced
								? lineBgColor[3] === 0
									? 'clear'
									: matchesColor(lineBgColor, canvas)
										? 'canvas'
										: 'other'
								: known
									? lineBgColor[3] === 0
										? 'clear'
										: matchesColor(lineBg, readToken(line, `${token}-bg-subtle`))
											? 'subtle'
											: 'other'
									: lineBgColor[3] === 0
										? 'clear'
										: 'filled'
							const plain = requireValue(
								fixture.querySelector(`[data-ref="${known ? tone : 'secondary'}"]`),
							)
							const rest = tone === 'secondary'
							const toneIcon = known ? readToken(plain, '--vn-status-icon') : ''
							const toneShape = rest ? readToken(plain, '--vn-status-shape') : ''
							const toneColor = rest
								? readToken(plain, '--vn-status-color')
								: readToken(line, `${token}-text-emphasis`)
							const glyph =
								dot === 'keyed'
									? readToken(mark, '--vn-status-color') ===
											readToken(keyedRef, '--vn-status-color') &&
										readToken(mark, '--vn-status-icon') ===
											readToken(keyedRef, '--vn-status-icon') &&
										readToken(mark, '--vn-status-shape') ===
											readToken(keyedRef, '--vn-status-shape') &&
										readStyle(mark, 'background-color') === readStyle(keyedRef, 'background-color')
										? 'own'
										: 'repainted'
									: known
										? dot === 'bare'
											? matchesColor(readToken(mark, '--vn-status-color'), toneColor) &&
												readToken(mark, '--vn-status-icon') === toneIcon &&
												readToken(mark, '--vn-status-shape') === toneShape
												? 'tone'
												: 'other'
											: dot === 'small'
												? matchesColor(readToken(mark, '--vn-status-color'), toneColor) &&
													readStyle(mark, 'mask-image') === smallMask &&
													readToken(mark, '--vn-status-shape') === ''
													? 'small'
													: 'other'
												: matchesColor(readToken(mark, '--vn-status-color'), toneColor) &&
													  readStyle(mark, 'background-color', '::before') ===
															readStyle(mark, 'background-color', '::after') &&
													  (forced
															? matchesColor(
																	requireValue(
																		parseColor(readStyle(mark, 'background-color', '::before')),
																	),
																	canvasText,
																)
															: matchesColor(
																	readStyle(mark, 'background-color', '::before'),
																	toneColor,
																))
													? 'live'
													: 'other'
										: context === 'outer'
											? matchesColor(
													readToken(mark, '--vn-status-color'),
													readToken(line, `--bs-${outerKey}-text-emphasis`),
												)
												? 'outer'
												: 'other'
											: readToken(mark, '--vn-status-color') === ''
												? 'default'
												: 'other'
							cases.push({
								subject: { tone, look, context, dot },
								observed: { ink, fill, glyph },
							})
						}
					}
				}
			} finally {
				fixture.remove()
			}
		}
		expect(cases).toHaveLength(720)
		const matrix = filterMatrixRows(
			parseMatrix('status', statusMatrix),
			({ section }) => section === 'Tone',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	}, 60_000)

	it.each(CONTRAST_LOOKS)(
		'keeps words at 4.5:1 and a bare status dot at 3:1 for every tone key on its surface, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes, onehalf]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const pack = look.pack ? ' data-vn-theme="onehalf"' : ''
			const rows = THEME_KEYS.map(
				(key) =>
					`<p data-vn-tone="${key}" class="px-2 py-1 mb-1"><span class="status-dot me-2" aria-hidden="true"></span>Harbor berth ${key}</p>`,
			).join('')
			const fixture = render(
				`<div data-bs-theme="${look.mode}"${pack} class="bg-page text-body p-3" data-surface="page">${rows}<div class="bg-body p-3" data-surface="body"><p data-vn-tone="secondary" class="px-2 py-1 mb-0"><span class="status-dot me-2" aria-hidden="true"></span>Harbor berth secondary</p></div></div>`,
			)
			teardown.add(() => fixture.remove())
			const pageHost = requireValue(fixture.querySelector('[data-surface="page"]'))
			const ratios = THEME_KEYS.map((key) => {
				const line = requireValue(pageHost.querySelector(`:scope > [data-vn-tone="${key}"]`))
				const dot = requireValue(line.querySelector('.status-dot'))
				const text = readContrast(line)
				const mark = readMarkContrast(dot)
				return { key, text, mark }
			})
			for (const { key, text, mark } of ratios) {
				expect.soft(text, `${look.name} ${key} text`).toBeGreaterThanOrEqual(4.5)
				expect.soft(mark, `${look.name} ${key} dot`).toBeGreaterThanOrEqual(3)
			}
			const bodyLine = requireValue(
				fixture.querySelector('[data-surface="body"] [data-vn-tone="secondary"]'),
			)
			const bodyDot = requireValue(bodyLine.querySelector('.status-dot'))
			expect
				.soft(readContrast(bodyLine), `${look.name} body secondary text`)
				.toBeGreaterThanOrEqual(4.5)
			expect
				.soft(readMarkContrast(bodyDot), `${look.name} body secondary dot`)
				.toBeGreaterThanOrEqual(3)
		},
	)

	it('keeps an explicit keyed status dot on its own color, icon, and sign inside a toned line of any other key', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const controls = THEME_KEYS.map(
			(key) => `<span class="status-dot status-dot-${key}" data-control="${key}"></span>`,
		).join('')
		const pairs = THEME_KEYS.flatMap((outer) =>
			THEME_KEYS.filter((inner) => inner !== outer).map(
				(inner) =>
					`<div data-vn-tone="${outer}"><span class="status-dot status-dot-${inner}" data-pair="${outer}:${inner}"></span></div>`,
			),
		).join('')
		const fixture = render(
			`<div data-bs-theme="light">${controls}${pairs}</div><div data-bs-theme="dark">${controls}${pairs}</div>`,
		)
		teardown.add(() => fixture.remove())
		for (const scope of fixture.children) {
			const mode = scope.getAttribute('data-bs-theme')
			for (const outer of THEME_KEYS)
				for (const inner of THEME_KEYS.filter((key) => key !== outer)) {
					const dot = requireValue(scope.querySelector(`[data-pair="${outer}:${inner}"]`))
					const control = requireValue(scope.querySelector(`[data-control="${inner}"]`))
					expect(
						[
							readToken(dot, '--vn-status-color'),
							readToken(dot, '--vn-status-icon'),
							readToken(dot, '--vn-status-shape'),
							readStyle(dot, 'background-color'),
							readStyle(dot, 'mask-image'),
							getComputedStyle(dot, '::before').backgroundColor,
						],
						`${mode} ${outer} > ${inner}`,
					).toStrictEqual([
						readToken(control, '--vn-status-color'),
						readToken(control, '--vn-status-icon'),
						readToken(control, '--vn-status-shape'),
						readStyle(control, 'background-color'),
						readStyle(control, 'mask-image'),
						getComputedStyle(control, '::before').backgroundColor,
					])
				}
		}
	})

	it('hides the status dot beside an empty words sibling in a toned line and keeps it for all other cases in status.md', () => {
		for (const text of [bootstrap, styles, partial]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const proof =
			'hides the status dot beside an empty words sibling in a toned line and keeps it for all other cases in status.md'
		const carriers = ['toned', 'untoned'] as const
		const leads = ['dot', 'spinner'] as const
		const siblings = ['empty', 'space', 'words', 'child'] as const
		const markup = carriers
			.flatMap((carrier) =>
				leads.flatMap((lead) =>
					siblings.map((sibling) => {
						const attr = carrier === 'toned' ? ' data-vn-tone="secondary"' : ''
						const markClass = lead === 'dot' ? 'status-dot' : 'spinner-border spinner-border-sm'
						const body =
							sibling === 'empty'
								? ''
								: sibling === 'space'
									? '   '
									: sibling === 'words'
										? 'Ready'
										: '<span>Ready</span>'
						return `<p${attr} data-empty-case="${carrier}|${lead}|${sibling}"><span class="${markClass}" data-mark></span><span role="status">${body}</span></p>`
					}),
				),
			)
			.join('')
		const fixture = render(`<div data-bs-theme="light">${markup}</div>`)
		teardown.add(() => fixture.remove())
		const cases: MatrixCase[] = []
		for (const carrier of carriers) {
			for (const lead of leads) {
				for (const sibling of siblings) {
					const line = requireValue(
						fixture.querySelector(`[data-empty-case="${carrier}|${lead}|${sibling}"]`),
					)
					const mark = requireValue(line.querySelector('[data-mark]'))
					const visibility = readStyle(mark, 'visibility')
					expect(
						mark.getBoundingClientRect().width,
						`${carrier}|${lead}|${sibling} keeps layout box`,
					).toBeGreaterThan(0)
					cases.push({
						subject: { carrier, lead, sibling },
						observed: { visibility, 'empty-proof': proof },
					})
				}
			}
		}
		expect(cases).toHaveLength(16)
		const matrix = filterMatrixRows(
			parseMatrix('status', statusMatrix),
			({ section }) => section === 'Empty dot',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it.each(PACK_MODES)(
		'paints status-dot-purple and data-vn-tone="purple" at contrast across body, subtle surfaces, alerts, and forced colors beside unclassed controls, in $name',
		async ({ name, pack, mode }) => {
			teardown.add(() => releaseMedia())
			await stageMedia({ motion: false })
			for (const text of [bootstrap, styles, themes, onehalf, highcontrast]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const purpleDot = CLASS_NAMES.veneer.modifiers.status.dot.purple
			const fixture = render(
				`<div data-vn-theme="${pack}" data-bs-theme="${mode}" class="bg-body text-body p-3">` +
					`<span class="status-dot status-dot-primary" data-ref="primary"></span>` +
					`<span class="status-dot" data-part="control-dot"></span>` +
					`<p data-part="control-line">Plain</p>` +
					`<span class="status-dot ${purpleDot}" data-part="body-dot"></span>` +
					`<div class="bg-purple-subtle p-2"><span class="status-dot ${purpleDot}" data-part="subtle-dot"></span><span class="status-dot status-dot-primary" data-part="tinted-primary"></span></div>` +
					`<div class="alert alert-info"><span class="status-dot ${purpleDot}" data-part="alert-dot"></span></div>` +
					`<p data-vn-tone="purple" class="px-2 py-1" data-part="tone-line"><span class="status-dot" data-part="tone-dot"></span><span>Draft</span></p>` +
					'</div>',
			)
			teardown.add(() => fixture.remove())
			const host = requireValue(fixture.firstElementChild)
			const primaryRef = requireValue(host.querySelector('[data-ref="primary"]'))
			const controlDot = requireValue(host.querySelector('[data-part="control-dot"]'))
			const controlLine = requireValue(host.querySelector('[data-part="control-line"]'))
			const bodyDot = requireValue(host.querySelector('[data-part="body-dot"]'))
			const subtleDot = requireValue(host.querySelector('[data-part="subtle-dot"]'))
			const tintedPrimary = requireValue(host.querySelector('[data-part="tinted-primary"]'))
			const alertDot = requireValue(host.querySelector('[data-part="alert-dot"]'))
			const toneLine = requireValue(host.querySelector('[data-part="tone-line"]'))
			const toneDot = requireValue(host.querySelector('[data-part="tone-dot"]'))
			const expectedDotToken =
				mode === 'light' ? TOKEN_NAMES.bootstrap.purple : TOKEN_NAMES.veneer.purple.text.emphasis
			const bodyDotRatio = readMarkContrast(bodyDot)
			expect(
				matchesColor(readStyle(bodyDot, 'background-color'), readToken(bodyDot, expectedDotToken)),
				`${name} body dot color`,
			).toBe(true)
			expect(bodyDotRatio, `${name} body dot ratio`).toBeGreaterThanOrEqual(3)
			expect(readStyle(bodyDot, 'mask-image'), `${name} body dot glyph`).toBe(
				readStyle(primaryRef, 'mask-image'),
			)
			expect(readToken(bodyDot, '--vn-status-shape'), `${name} body dot plain`).toBe('')
			expect(readStyle(controlDot, 'background-color'), `${name} control dot`).toBe(
				readStyle(host, 'color'),
			)
			expect(readStyle(controlLine, 'background-color'), `${name} control line`).toBe(
				'rgba(0, 0, 0, 0)',
			)
			for (const [label, dot] of [
				['subtle', subtleDot],
				['alert', alertDot],
			] as const) {
				expect(
					matchesColor(
						readStyle(dot, 'background-color'),
						readToken(dot, TOKEN_NAMES.veneer.purple.text.emphasis),
					),
					`${name} ${label}`,
				).toBe(true)
			}
			expect(
				matchesColor(
					readStyle(tintedPrimary, 'background-color'),
					readToken(tintedPrimary, '--bs-primary-text-emphasis'),
				),
				`${name} bg-purple-subtle tint`,
			).toBe(true)
			expect(
				matchesColor(
					readStyle(toneLine, 'color'),
					readToken(toneLine, TOKEN_NAMES.veneer.purple.text.emphasis),
				),
				`${name} tone ink`,
			).toBe(true)
			expect(
				matchesColor(
					readStyle(toneLine, 'background-color'),
					readToken(toneLine, TOKEN_NAMES.veneer.purple.bg.subtle),
				),
				`${name} tone fill`,
			).toBe(true)
			expect(
				matchesColor(
					readStyle(toneDot, 'background-color'),
					readToken(toneLine, TOKEN_NAMES.veneer.purple.text.emphasis),
				),
				`${name} tone dot`,
			).toBe(true)
			expect(readContrast(toneLine), `${name} tone text ratio`).toBeGreaterThanOrEqual(4.5)
			expect(readMarkContrast(toneDot), `${name} tone dot ratio`).toBeGreaterThanOrEqual(3)
			await stageMedia({ forced: true, motion: false })
			const canvasText = requireValue(parseCSSColor('CanvasText'))
			expect(
				matchesColor(requireValue(parseColor(readStyle(bodyDot, 'background-color'))), canvasText),
				`${name} forced body dot`,
			).toBe(true)
			expect(
				matchesColor(requireValue(parseColor(readStyle(toneLine, 'color'))), canvasText),
				`${name} forced tone line`,
			).toBe(true)
		},
	)
})
