import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/components/_insets.scss?inline'
import { createTeardown, requireValue, waitForCondition } from '@orkestrel/test'
import { adoptSheet, readRootToken, render, sendProtocol } from '@orkestrel/test/browser'
import { TOKEN_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
const INSETS = { top: 47, right: 12, bottom: 34, left: 11 }
const NAMES = TOKEN_NAMES.veneer.inset
// Each host stands beside the distances it keeps from the top, the right, the bottom, and the left
// edge of a phone with the insets; an edge no Bootstrap rule pins reads undefined.
const PARTS = [
	['navbar fixed-top', [47, 12, undefined, 11]],
	['fixed-bottom alert alert-info mb-0', [undefined, 12, 34, 11]],
	['offcanvas offcanvas-start show', [47, undefined, 34, 11]],
	['offcanvas offcanvas-end show', [47, 12, 34, undefined]],
	['offcanvas offcanvas-top show', [47, 12, undefined, 11]],
	['offcanvas offcanvas-bottom show', [undefined, 12, 34, 11]],
	['offcanvas-lg offcanvas-end show', [47, 12, 34, undefined]],
	['toast-container position-fixed bottom-0 end-0', [undefined, 12, 34, undefined]],
	['toast-container position-fixed top-0 start-0', [47, undefined, undefined, 11]],
] as const

describe('inset components', () => {
	afterEach(() => teardown.destroy())

	it('names the five insets and writes the insets component partial in one components block, beside a planted bootstrap control', () => {
		expect(NAMES).toStrictEqual({
			top: '--vn-inset-top',
			right: '--vn-inset-right',
			bottom: '--vn-inset-bottom',
			left: '--vn-inset-left',
			keyboard: '--vn-inset-keyboard',
		})
		const control = partial.replace('@layer components', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual(
			['components', 'bootstrap'].map((name) => ({
				blocks: [{ keyword: '@layer', name, layer: undefined }],
				layers: [name],
			})),
		)
	})

	it('keeps fixed bars, offcanvas panels, and a fixed toast container clear of each edge a phone reports, with the padding and the border of each part, and in the place of Bootstrap where the browser reports none', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await page.viewport(700, 390)
		const base = adoptSheet(bootstrap)
		teardown.add(() => base.release())
		const fixture = render(
			PARTS.map(([name]) => `<div class="${name}"><div class="p-2">Gate 3</div></div>`).join(''),
		)
		teardown.add(() => fixture.remove())
		teardown.add(async () => {
			await sendProtocol('Emulation.setSafeAreaInsetsOverride', { insets: {} })
		})
		const readings = []
		// Each stage names its sheets, the insets of the phone, and the bottom inset the page then reads.
		for (const [text, insets, bottom] of [
			['', {}, ''],
			[styles, {}, '0px'],
			[styles, INSETS, '34px'],
		] as const) {
			const added = adoptSheet(text)
			await sendProtocol('Emulation.setSafeAreaInsetsOverride', { insets })
			await waitForCondition(
				`the page reads a bottom inset of "${bottom}"`,
				() => readRootToken(NAMES.bottom) === bottom,
			)
			readings.push(
				[...fixture.children].map((part) => {
					const box = part.getBoundingClientRect()
					const style = getComputedStyle(part)
					return {
						edges: [box.top, innerWidth - box.right, innerHeight - box.bottom, box.left],
						frame: [style.padding, style.borderWidth],
					}
				}),
			)
			added.release()
		}
		const [stock, rest, inset] = readings
		if (!stock || !rest || !inset) throw new Error('Missing reading')
		// Under no inset, every part keeps the box Bootstrap gives it.
		expect(rest).toStrictEqual(stock)
		expect(inset.map(({ frame }) => frame)).toStrictEqual(stock.map(({ frame }) => frame))
		expect(
			inset.map(({ edges }, index) =>
				edges.map((edge, side) =>
					requireValue(PARTS[index])[1][side] === undefined ? undefined : edge,
				),
			),
		).toStrictEqual(PARTS.map(([, edges]) => [...edges]))
	})

	it('leaves a sticky bottom bar in a region and in the page, an in-flow container, an expanded responsive panel, and the stack of the toaster where Bootstrap puts them, beside a fixed bottom bar that clears the home bar', async () => {
		const original = { width: innerWidth, height: innerHeight }
		teardown.add(() => page.viewport(original.width, original.height))
		await page.viewport(1024, 600)
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div style="block-size: 300px" class="overflow-auto"><div style="block-size: 900px"></div><div class="sticky-bottom">31 entries</div></div>' +
				'<div class="position-relative"><div class="toast-container">Saved</div></div>' +
				'<div class="offcanvas-lg offcanvas-start">Filters</div>' +
				'<div class="toast-container position-fixed bottom-0 end-0 p-3" data-vn-toaster>Saved</div>' +
				'<div class="fixed-bottom">3 trucks wait</div>' +
				'<div style="block-size: 900px"></div><div class="sticky-bottom">31 entries</div>',
		)
		teardown.add(() => fixture.remove())
		teardown.add(async () => {
			await sendProtocol('Emulation.setSafeAreaInsetsOverride', { insets: {} })
		})
		await sendProtocol('Emulation.setSafeAreaInsetsOverride', { insets: INSETS })
		await waitForCondition(
			'the browser reports the insets',
			() => readRootToken(NAMES.bottom) === '34px',
		)
		const [region, relative, panel, stack, fixed] = [...fixture.children]
		if (!region || !relative || !panel || !stack || !fixed) throw new Error('Missing part')
		const bar = requireValue(fixture.lastElementChild)
		expect(
			[
				[region.getBoundingClientRect().bottom, requireValue(region.lastElementChild)] as const,
				[innerHeight, bar] as const,
				[innerHeight, fixed] as const,
			].map(([edge, part]) => edge - part.getBoundingClientRect().bottom),
		).toStrictEqual([0, 0, 34])
		const container = requireValue(relative.firstElementChild).getBoundingClientRect()
		expect([container.top, container.left]).toStrictEqual([
			relative.getBoundingClientRect().top,
			relative.getBoundingClientRect().left,
		])
		expect(panel.getBoundingClientRect().left).toBe(relative.getBoundingClientRect().left)
		expect(getComputedStyle(panel).bottom).toBe('auto')
		expect(innerHeight - stack.getBoundingClientRect().bottom).toBe(0)
	})

	it('holds a bottom bar over an open keyboard at the taller of the keyboard and the home bar', async () => {
		// Chromium raises no on-screen keyboard under test, so the case writes the height a phone reports
		// into the sheet in place of the environment variable.
		expect(styles).toContain('env(keyboard-inset-height, 0px)')
		const base = adoptSheet(bootstrap)
		teardown.add(() => base.release())
		teardown.add(async () => {
			await sendProtocol('Emulation.setSafeAreaInsetsOverride', { insets: {} })
		})
		await sendProtocol('Emulation.setSafeAreaInsetsOverride', { insets: INSETS })
		const fixture = render('<div class="fixed-bottom">3 trucks wait</div>')
		teardown.add(() => fixture.remove())
		const bar = requireValue(fixture.firstElementChild)
		const readings = []
		const tokens = []
		for (const height of ['0px', '20px', '291px']) {
			const adopted = adoptSheet(styles.replace('env(keyboard-inset-height, 0px)', height))
			try {
				await waitForCondition(
					'the browser reports the insets',
					() => readRootToken(NAMES.bottom) === '34px',
				)
				readings.push(innerHeight - bar.getBoundingClientRect().bottom)
				tokens.push(Object.values(NAMES).map((name) => readRootToken(name)))
			} finally {
				adopted.release()
			}
		}
		expect(readings).toStrictEqual([34, 34, 291])
		// The top, the right, the bottom, and the left edge, then the keyboard.
		expect(tokens).toStrictEqual(
			['0px', '20px', '291px'].map((height) => ['47px', '12px', '34px', '11px', height]),
		)
	})
})
