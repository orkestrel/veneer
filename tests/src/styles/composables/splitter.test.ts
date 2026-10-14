import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_splitter.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	CANVAS_COLOR,
	matchesColor,
	blendColor,
	measureContrast,
	parseColor,
	parseCSSColor,
	readBackdrop,
	readStyle,
	readToken,
	releaseMedia,
	render,
	stageMedia,
} from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { adoptSheet, readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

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
		let activated = 0
		button.addEventListener('click', () => activated++)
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
		expect(activated).toBe(2)
	})

	it('draws adaptive grips, keyboard focus, and truthful disabled chrome under each theme and axis', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section class="bg-body text-body"><div data-vn-splitter><div data-vn-pane="primary">Attachments</div><div data-vn-separator tabindex="0" role="separator" aria-label="Attachment details"></div><div data-vn-pane="secondary">Details</div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const host = requireValue(surface.firstElementChild)
		const separator = requireValue(host.querySelector('[data-vn-separator]'))
		await userEvent.tab()
		expect(document.activeElement).toBe(separator)
		expect(separator.matches(':focus-visible')).toBe(true)
		for (const mode of ['light', 'dark']) {
			surface.setAttribute('data-bs-theme', mode)
			for (const vertical of [false, true]) {
				host.toggleAttribute('data-vn-splitter-vertical', vertical)
				const edge = vertical ? 'top' : 'left'
				expect(readStyle(separator, `border-${edge}-width`, '::after')).toBe('2px')
				expect(
					matchesColor(
						readStyle(separator, `border-${edge}-color`, '::after'),
						readToken(separator, '--bs-secondary-color'),
					),
				).toBe(true)
				// The separator paints no fill of its own, so its grip reads against the surface behind
				// it: the host's, or the tinted window's under a drag.
				expect(readStyle(separator, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				const background = readBackdrop(separator, CANVAS_COLOR)
				expect(
					matchesColor(`rgba(${background.join(', ')})`, readStyle(surface, 'background-color')),
				).toBe(true)
				const grip = blendColor(
					requireValue(parseColor(readStyle(separator, `border-${edge}-color`, '::after'))),
					background,
				)
				expect(measureContrast(grip, background)).toBeGreaterThanOrEqual(3)
				expect(
					['outline-style', 'outline-width'].map((property) => readStyle(separator, property)),
				).toEqual(['solid', '2px'])
				expect(
					matchesColor(
						readStyle(separator, 'outline-color'),
						readToken(separator, '--bs-emphasis-color'),
					),
				).toBe(true)
				expect(
					measureContrast(
						requireValue(parseColor(readStyle(separator, 'outline-color'))),
						background,
					),
				).toBeGreaterThanOrEqual(3)
				for (const owner of [host, separator]) {
					owner.setAttribute('aria-disabled', 'true')
					expect(readStyle(separator, 'cursor')).toBe('not-allowed')
					expect(
						matchesColor(
							readStyle(separator, `border-${edge}-color`, '::after'),
							readToken(separator, '--bs-tertiary-color'),
						),
					).toBe(true)
					owner.removeAttribute('aria-disabled')
				}
			}
		}
		await stageMedia({ forced: true })
		expect(readStyle(separator, 'border-top-width', '::after')).toBe('2px')
		expect(parseColor(readStyle(separator, 'border-top-color', '::after'))).toEqual(
			parseCSSColor('CanvasText'),
		)
		expect(parseColor(readStyle(separator, 'outline-color'))).toEqual(parseCSSColor('Highlight'))
		separator.setAttribute('aria-disabled', 'true')
		expect(parseColor(readStyle(separator, 'border-top-color', '::after'))).toEqual(
			parseCSSColor('GrayText'),
		)
	})

	it('draws a full-length divider in the border color over a tinted host under each theme and axis', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<section class="bg-body text-body"><div data-vn-intake><div data-vn-splitter><div data-vn-pane="primary">Attachments</div><div data-vn-separator tabindex="0" role="separator" aria-label="Attachment details"></div><div data-vn-pane="secondary">Details</div></div></div></section>',
		)
		teardown.add(() => fixture.remove())
		const surface = requireValue(fixture.firstElementChild)
		const intake = requireValue(surface.firstElementChild)
		const host = requireValue(intake.firstElementChild)
		const separator = requireValue(host.querySelector('[data-vn-separator]'))
		if (!(host instanceof HTMLElement)) throw new Error('Missing splitter')
		host.style.width = '400px'
		host.style.height = '240px'
		intake.setAttribute('data-vn-over', '')
		for (const mode of ['light', 'dark']) {
			surface.setAttribute('data-bs-theme', mode)
			const tint = readStyle(intake, 'background-color')
			expect(tint).not.toBe(readStyle(surface, 'background-color'))
			for (const vertical of [false, true]) {
				host.toggleAttribute('data-vn-splitter-vertical', vertical)
				const edge = vertical ? 'top' : 'left'
				const length = vertical ? 'width' : 'height'
				const extent = vertical ? 400 : 240
				expect(readStyle(separator, `border-${edge}-style`, '::before')).toBe('solid')
				expect(readStyle(separator, `border-${edge}-width`, '::before')).toBe(
					readToken(separator, '--bs-border-width'),
				)
				expect(
					matchesColor(
						readStyle(separator, `border-${edge}-color`, '::before'),
						readToken(separator, '--bs-border-color'),
					),
				).toBe(true)
				// The divider runs the separator's whole length and the grip half of it.
				expect(readStyle(separator, length, '::before')).toBe(`${String(extent)}px`)
				expect(readStyle(separator, length, '::after')).toBe(`${String(extent / 2)}px`)
				// Neither mark fills the separator, so the host's tint shows on both sides of the divider.
				expect(readStyle(separator, 'background-color')).toBe('rgba(0, 0, 0, 0)')
				expect(readStyle(separator, 'background-image')).toBe('none')
				expect(readStyle(separator, 'background-color', '::before')).toBe('rgba(0, 0, 0, 0)')
				expect(
					matchesColor(`rgba(${readBackdrop(separator, CANVAS_COLOR).join(', ')})`, tint),
				).toBe(true)
				separator.setAttribute('aria-disabled', 'true')
				expect(
					matchesColor(
						readStyle(separator, `border-${edge}-color`, '::before'),
						readToken(separator, '--bs-border-color'),
					),
				).toBe(true)
				separator.removeAttribute('aria-disabled')
			}
		}
		await stageMedia({ forced: true })
		for (const vertical of [false, true]) {
			host.toggleAttribute('data-vn-splitter-vertical', vertical)
			expect(
				parseColor(readStyle(separator, `border-${vertical ? 'top' : 'left'}-color`, '::before')),
			).toEqual(parseCSSColor('CanvasText'))
		}
	})
})
