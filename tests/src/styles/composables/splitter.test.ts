import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/composables/_splitter.scss?inline'
import { createRecorder, createTeardown, requireValue } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	adoptSheet,
	matchesColor,
	parseCSSColor,
	parseColor,
	pressKeys,
	readBackdrop,
	readColorContrast,
	readStyle,
	readToken,
	releaseMedia,
	releasePointer,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { CONTRAST_LOOKS, renderSplitterLook } from '../../../setupBrowser.js'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

// The grip is two rem long and three border widths thick; its ring is Bootstrap's four-pixel shadow.
const GRIP = 32
const THICK = 3
const RING = 4

describe('splitter composables', () => {
	it('places interaction chrome in composables and scopes every selector to the splitter host', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		expect(readAtPlacement(adopted.sheet)).toContainEqual({
			keyword: '@layer',
			name: 'composables',
			layer: undefined,
		})
		expect(
			readPlacement(adopted.sheet).every(
				({ layer, selector }) =>
					layer === 'composables' && selector.startsWith('[data-vn-splitter]'),
			),
		).toBe(true)
	})

	it('projects axis cursors and selection during resizing while child controls remain usable', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section class="bg-body text-body"><div data-vn-splitter><div data-vn-pane="primary"><button type="button">Remove attachment</button></div><div data-vn-separator tabindex="0" role="separator" aria-label="Attachment details"></div><div data-vn-pane="secondary">Details</div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const host = fixture.querySelector('[data-vn-splitter]')
		if (!(host instanceof HTMLElement)) throw new Error('Missing splitter')
		host.style.height = '240px'
		const separator = requireValue(host.querySelector('[data-vn-separator]'))
		const pane = requireValue(host.firstElementChild)
		const button = requireValue(pane.querySelector('button'))
		const clicks = createRecorder<[Event]>()
		button.addEventListener('click', clicks.handler)
		for (const vertical of [false, true]) {
			host.toggleAttribute('data-vn-splitter-vertical', vertical)
			expect(readStyle(separator, 'cursor')).toBe(vertical ? 'row-resize' : 'col-resize')
			host.setAttribute('data-vn-resizing', '')
			for (const element of [host, pane]) {
				expect(readStyle(element, 'cursor')).toBe(vertical ? 'row-resize' : 'col-resize')
				expect(readStyle(element, 'user-select')).toBe('none')
			}
			expect(readStyle(button, 'pointer-events')).toBe('auto')
			await userEvent.click(button)
			host.removeAttribute('data-vn-resizing')
			expect(readStyle(pane, 'user-select')).not.toBe('none')
		}
		expect(clicks.count).toBe(2)
	})

	it('draws a small grip centered on the divider, quiet at rest and in the primary emphasis color on hover and while resizing, in four looks and both axes', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, host, separator } = renderSplitterLook(look)
			teardown.add(() => fixture.remove())
			for (const vertical of [false, true]) {
				host.toggleAttribute('data-vn-splitter-vertical', vertical)
				const label = `${look.name} ${vertical ? 'vertical' : 'horizontal'}`
				const edge = vertical ? 'top' : 'left'
				const box = separator.getBoundingClientRect()
				// A short pill across the divider, where a tall bar read as a stray line.
				expect(readStyle(separator, vertical ? 'width' : 'height', '::after'), `${label}`).toBe(
					`${String(GRIP)}px`,
				)
				expect(readStyle(separator, vertical ? 'height' : 'width', '::after'), `${label}`).toBe(
					`${String(THICK)}px`,
				)
				expect(readStyle(separator, 'border-top-left-radius', '::after'), `${label}`).not.toBe(
					'0px',
				)
				// Automatic margins split the free space, so the grip sits at the center of the separator.
				expect(readStyle(separator, 'margin-left', '::after'), `${label}`).toBe(
					`${String((box.width - (vertical ? GRIP : THICK)) / 2)}px`,
				)
				expect(readStyle(separator, 'margin-top', '::after'), `${label}`).toBe(
					`${String((box.height - (vertical ? THICK : GRIP)) / 2)}px`,
				)
				const rest = readStyle(separator, `border-${edge}-color`, '::after')
				expect(matchesColor(rest, readToken(separator, '--bs-secondary-color')), `${label}`).toBe(
					true,
				)
				expect(readColorContrast(separator, rest), `${label}`).toBeGreaterThanOrEqual(3)
				try {
					await userEvent.hover(separator)
					const hovered = readStyle(separator, `border-${edge}-color`, '::after')
					expect(
						matchesColor(hovered, readToken(separator, '--bs-primary-text-emphasis')),
						`${label}`,
					).toBe(true)
					expect(readColorContrast(separator, hovered), `${label}`).toBeGreaterThanOrEqual(3)
				} finally {
					await releasePointer()
				}
				expect(
					matchesColor(
						readStyle(separator, `border-${edge}-color`, '::after'),
						readToken(separator, '--bs-secondary-color'),
					),
					`${label}`,
				).toBe(true)
				host.setAttribute('data-vn-resizing', '')
				const resizing = readStyle(separator, `border-${edge}-color`, '::after')
				expect(
					matchesColor(resizing, readToken(separator, '--bs-primary-text-emphasis')),
					`${label}`,
				).toBe(true)
				expect(readColorContrast(separator, resizing), `${label}`).toBeGreaterThanOrEqual(3)
				host.removeAttribute('data-vn-resizing')
			}
		}
	})

	it('draws one ring around the grip alone when the separator takes keyboard focus, in four looks and both axes', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, host, separator, start } = renderSplitterLook(look)
			teardown.add(() => fixture.remove())
			for (const vertical of [false, true]) {
				host.toggleAttribute('data-vn-splitter-vertical', vertical)
				const label = `${look.name} ${vertical ? 'vertical' : 'horizontal'}`
				start.focus()
				await pressKeys('{Tab}')
				expect(document.activeElement, `${label}`).toBe(separator)
				expect(separator.matches(':focus-visible'), `${label}`).toBe(true)
				// The separator paints no ring of its own, so no stroke runs its whole length and meets the
				// edges of the card, the toolbar, or the pane beside it.
				expect(
					['outline-style', 'box-shadow'].map((property) => readStyle(separator, property)),
					`${label}`,
				).toEqual(['none', 'none'])
				// Bootstrap's ring, a shadow of the ring width in the ring color, haloes the grip pill.
				expect(readStyle(separator, 'outline-style', '::after'), `${label}`).toBe('none')
				const ring = readToken(separator, '--bs-focus-ring-color')
				expect(readStyle(separator, 'box-shadow', '::after'), `${label}`).toBe(
					`${ring} 0px 0px 0px ${String(RING)}px`,
				)
				expect(readStyle(separator, 'border-top-left-radius', '::after'), `${label}`).not.toBe(
					'0px',
				)
				// Every look, One Half included, draws Bootstrap's translucent ring, which reads under 3:1.
				expect(readColorContrast(separator, ring) >= 3, `${label}`).toBe(false)
				// The ring's outer edge lies inside the separator on both axes.
				const box = separator.getBoundingClientRect()
				const reach = RING * 2
				expect(vertical ? box.width : box.height, `${label}`).toBeGreaterThan(GRIP + reach)
				expect(vertical ? box.height : box.width, `${label}`).toBeGreaterThan(THICK + reach)
				// The resting colors stay on the grip while it holds the ring.
				expect(
					matchesColor(
						readStyle(separator, `border-${vertical ? 'top' : 'left'}-color`, '::after'),
						readToken(separator, '--bs-secondary-color'),
					),
					`${label}`,
				).toBe(true)
			}
		}
	})

	it('leaves a collapsed separator no divider and no resting grip, and draws its ring inside the pane edge, in both axes and directions', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, host, separator, start } = renderSplitterLook(look, { collapsed: true })
			teardown.add(() => fixture.remove())
			for (const vertical of [false, true])
				for (const direction of ['ltr', 'rtl']) {
					host.toggleAttribute('data-vn-splitter-vertical', vertical)
					host.dir = direction
					const label = `${look.name} ${vertical ? 'vertical' : 'horizontal'} ${direction}`
					// The card's own edge is the pane edge, so there is no divider, and nothing marks the
					// handle while it holds no focus.
					separator.blur()
					expect(readStyle(separator, 'display', '::before'), `${label}`).toBe('none')
					expect(readStyle(separator, 'visibility', '::after'), `${label}`).toBe('hidden')
					start.focus()
					await pressKeys('{Tab}')
					// The separator keeps no footprint and still takes keyboard focus.
					expect(document.activeElement, `${label}`).toBe(separator)
					expect(separator.matches(':focus-visible'), `${label}`).toBe(true)
					expect(readStyle(separator, 'visibility', '::after'), `${label}`).toBe('visible')
					expect(readStyle(separator, 'box-shadow', '::after'), `${label}`).toBe(
						`${readToken(separator, '--bs-focus-ring-color')} 0px 0px 0px ${String(RING)}px`,
					)
					// The grip sits half a rem inside the pane's leading edge, so the ring clears the edge.
					const side = vertical ? 'top' : direction === 'rtl' ? 'right' : 'left'
					expect(readStyle(separator, side, '::after'), `${label}`).toBe('8px')
				}
		}
	})

	it('draws truthful disabled chrome and keeps every mark in a system color under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, host, separator } = renderSplitterLook(look)
			teardown.add(() => fixture.remove())
			for (const vertical of [false, true]) {
				host.toggleAttribute('data-vn-splitter-vertical', vertical)
				const label = `${look.name} ${vertical ? 'vertical' : 'horizontal'}`
				const edge = vertical ? 'top' : 'left'
				for (const owner of [host, separator]) {
					owner.setAttribute('aria-disabled', 'true')
					expect(readStyle(separator, 'cursor'), `${label}`).toBe('not-allowed')
					expect(
						matchesColor(
							readStyle(separator, `border-${edge}-color`, '::after'),
							readToken(separator, '--bs-tertiary-color'),
						),
						`${label}`,
					).toBe(true)
					// A disabled separator answers a hover with its disabled color, not the active tint.
					try {
						await userEvent.hover(separator)
						expect(
							matchesColor(
								readStyle(separator, `border-${edge}-color`, '::after'),
								readToken(separator, '--bs-tertiary-color'),
							),
							`${label}`,
						).toBe(true)
					} finally {
						await releasePointer()
					}
					owner.removeAttribute('aria-disabled')
				}
			}
		}
		const { fixture, host, separator, start } = renderSplitterLook(requireValue(CONTRAST_LOOKS[0]))
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		for (const vertical of [false, true]) {
			host.toggleAttribute('data-vn-splitter-vertical', vertical)
			const edge = vertical ? 'top' : 'left'
			expect(readStyle(separator, `border-${edge}-width`, '::before')).toBe('1px')
			for (const mark of ['::before', '::after'])
				expect(parseColor(readStyle(separator, `border-${edge}-color`, mark))).toEqual(
					parseCSSColor('CanvasText'),
				)
			host.setAttribute('data-vn-resizing', '')
			expect(parseColor(readStyle(separator, `border-${edge}-color`, '::after'))).toEqual(
				parseCSSColor('Highlight'),
			)
			host.removeAttribute('data-vn-resizing')
			start.focus()
			await pressKeys('{Tab}')
			expect(document.activeElement).toBe(separator)
			// Forced colors drop the shadow, so the ring returns as a Highlight outline on the grip.
			expect(readStyle(separator, 'box-shadow', '::after')).toBe('none')
			expect(readStyle(separator, 'outline-style', '::after')).toBe('solid')
			expect(parseColor(readStyle(separator, 'outline-color', '::after'))).toEqual(
				parseCSSColor('Highlight'),
			)
			separator.setAttribute('aria-disabled', 'true')
			expect(parseColor(readStyle(separator, `border-${edge}-color`, '::after'))).toEqual(
				parseCSSColor('GrayText'),
			)
			separator.removeAttribute('aria-disabled')
		}
	})

	it('draws a full-length divider in the border color over a tinted host in four looks and both axes', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const { fixture, surface, host, separator } = renderSplitterLook(look, { over: true })
			teardown.add(() => fixture.remove())
			const intake = requireValue(host.parentElement)
			const tint = readStyle(intake, 'background-color')
			expect(tint, `${look.name}`).not.toBe(readStyle(surface, 'background-color'))
			for (const vertical of [false, true]) {
				host.toggleAttribute('data-vn-splitter-vertical', vertical)
				const label = `${look.name} ${vertical ? 'vertical' : 'horizontal'}`
				const edge = vertical ? 'top' : 'left'
				const length = vertical ? 'width' : 'height'
				expect(readStyle(separator, `border-${edge}-style`, '::before'), `${label}`).toBe('solid')
				expect(readStyle(separator, `border-${edge}-width`, '::before'), `${label}`).toBe(
					readToken(separator, '--bs-border-width'),
				)
				expect(
					matchesColor(
						readStyle(separator, `border-${edge}-color`, '::before'),
						readToken(separator, '--bs-border-color'),
					),
					`${label}`,
				).toBe(true)
				// The divider runs the separator's whole length and the grip two rem of it.
				expect(readStyle(separator, length, '::before'), `${label}`).toBe(
					vertical ? '400px' : '240px',
				)
				expect(readStyle(separator, length, '::after'), `${label}`).toBe(`${String(GRIP)}px`)
				// Neither mark fills the separator, so the host's tint shows on both sides of the divider.
				expect(readStyle(separator, 'background-color'), `${label}`).toBe('rgba(0, 0, 0, 0)')
				expect(readStyle(separator, 'background-image'), `${label}`).toBe('none')
				expect(readStyle(separator, 'background-color', '::before'), `${label}`).toBe(
					'rgba(0, 0, 0, 0)',
				)
				expect(
					matchesColor(`rgba(${readBackdrop(separator, CANVAS_COLOR).join(', ')})`, tint),
					`${label}`,
				).toBe(true)
				// The grip reads 3:1 against the tint itself, at rest and while resizing.
				expect(
					readColorContrast(separator, readStyle(separator, `border-${edge}-color`, '::after')),
					`${label}`,
				).toBeGreaterThanOrEqual(3)
				host.setAttribute('data-vn-resizing', '')
				expect(
					readColorContrast(separator, readStyle(separator, `border-${edge}-color`, '::after')),
					`${label}`,
				).toBeGreaterThanOrEqual(3)
				host.removeAttribute('data-vn-resizing')
				separator.setAttribute('aria-disabled', 'true')
				expect(
					matchesColor(
						readStyle(separator, `border-${edge}-color`, '::before'),
						readToken(separator, '--bs-border-color'),
					),
					`${label}`,
				).toBe(true)
				separator.removeAttribute('aria-disabled')
			}
		}
		const { fixture, host, separator } = renderSplitterLook(requireValue(CONTRAST_LOOKS[0]), {
			over: true,
		})
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		for (const vertical of [false, true]) {
			host.toggleAttribute('data-vn-splitter-vertical', vertical)
			expect(
				parseColor(readStyle(separator, `border-${vertical ? 'top' : 'left'}-color`, '::before')),
			).toEqual(parseCSSColor('CanvasText'))
		}
	})
})
