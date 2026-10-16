import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import themes from '../../../../dist/src/styles/themes/index.css?raw'
import partial from '../../../../src/styles/modifiers/_contrast.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import {
	FOCUSABLE_SELECTOR,
	matchesColor,
	parseColor,
	parseCSSColor,
	pressKeys,
	readContrast,
	readStyle,
	readToken,
	releaseMedia,
	stageMedia,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import {
	BOUNDARY_CONTROLS,
	CONTRAST_LOOKS,
	FOCUS_CONTROLS,
	collectBoundaryBoxes,
	readFocusRing,
	readFocusWalk,
	readMarkContrast,
	renderContrastLook,
} from '../../../setupBrowser.js'
import { adoptSheet, readAtPlacement, readPlacement, scanSheetRules } from '../../../setupStyles.js'

const teardown = createTeardown()
afterEach(() => teardown.destroy())

const FOCUS = CLASS_NAMES.veneer.modifiers.contrast.focus
const CHECK = CLASS_NAMES.veneer.modifiers.contrast.check
const REST = ['check', 'radio', 'switch']
const KEPT = ['checked', 'mixed', 'invalid', 'valid']

describe('contrast modifiers', () => {
	it('writes the contrast modifier partial in one modifiers block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer modifiers', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const [owned, planted] = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					scopes: [
						...new Set(readPlacement(adopted.sheet).map(({ selector }) => selector.split(' ')[0])),
					],
					conditions: scanSheetRules(adopted.sheet).flatMap(({ rule, layer }) =>
						rule instanceof CSSMediaRule ? [`${layer} ${rule.conditionText}`] : [],
					),
				}
			} finally {
				adopted.release()
			}
		})
		expect(requireValue(owned).layers).toEqual(['modifiers'])
		expect(requireValue(planted).layers).toEqual(['bootstrap'])
		expect(requireValue(owned).scopes).toEqual([
			`.${CLASS_NAMES.veneer.modifiers.contrast.outline}`,
			`.${FOCUS}`,
			`.${CHECK}`,
		])
		expect(requireValue(planted).scopes).toEqual(requireValue(owned).scopes)
		expect(requireValue(owned).blocks).toEqual([
			{ keyword: '@layer', name: 'modifiers', layer: undefined },
		])
		expect(requireValue(owned).conditions).toEqual(['modifiers (forced-colors: active)'])
		expect(requireValue(planted).conditions).toEqual(['bootstrap (forced-colors: active)'])
	})

	it("draws one solid ring at 3:1 on every focusable control in four looks, where the stock ring reads under 3:1 except One Half's lifted field and nav-link ring", async () => {
		// A field's shadow transitions in, so reduced motion reads the ring it settles on.
		teardown.add(() => releaseMedia())
		await stageMedia({ motion: false })
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const scoped = renderContrastLook(look, FOCUS, FOCUS_CONTROLS)
			// Only these stock families supply negative controls; the scoped walk covers every family.
			const stock = renderContrastLook(
				look,
				'',
				'<button type="button" class="btn btn-primary">Save</button><input class="form-control" aria-label="Berth"><ul class="nav nav-pills"><li class="nav-item"><a class="nav-link" href="#dock">Dock</a></li></ul>',
			)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			const root = requireValue(scoped.firstElementChild)
			const stops = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
				(element) => !element.hasAttribute('data-start') && !element.hasAttribute('data-end'),
			)
			const readings = await readFocusWalk(scoped)
			// The walk reaches every focusable control the markup declares, on both surfaces.
			expect(readings.length, `${look.name}`).toBe(stops.length)
			expect(readings.length, `${look.name}`).toBeGreaterThan(40)
			expect(readToken(root, '--bs-focus-ring-width')).toBe('0.25rem')
			for (const reading of readings) {
				const label = `${look.name} ${reading.name}`
				expect(reading.visible, `${label}`).toBe(true)
				expect(reading.style, `${label}`).toBe('solid')
				expect(reading.width, `${label}`).toBe(4)
				expect(reading.shadow, `${label}`).toBe('none')
				// The ring is the emphasis color of the control's own color mode.
				expect(matchesColor(reading.color, reading.emphasis), `${label}`).toBe(true)
				expect(requireValue(reading.ratio), `${label}`).toBeGreaterThanOrEqual(3)
			}
			console.info(
				'Focus ring',
				JSON.stringify({
					look: look.name,
					lowest: Math.min(...readings.map(({ ratio }) => requireValue(ratio))),
				}),
			)
			// Each stock family reads under the bar on both surfaces, except where One Half lifts the ring
			// color a field and a nav link draw; a button draws its own variant shadow.
			const stockReadings = await readFocusWalk(stock)
			expect(
				stockReadings.map(({ name }) => name),
				`${look.name}`,
			).toEqual([
				'button.btn.btn-primary',
				'input.form-control',
				'a.nav-link',
				'button.btn.btn-primary',
				'input.form-control',
				'a.nav-link',
			])
			for (const name of ['button.btn.btn-primary', 'input.form-control', 'a.nav-link']) {
				for (const reading of stockReadings.filter((candidate) => candidate.name === name))
					expect(
						reading.ratio !== undefined && reading.ratio >= 3,
						`${look.name} stock ${name}`,
					).toBe(look.pack && name !== 'button.btn.btn-primary')
			}
			expect(
				requireValue(stockReadings.find(({ name }) => name === 'button.btn.btn-primary')).shadow,
			).not.toBe('none')
		}
	})

	it('draws the ring of a field inside an input group within the field, beside the outer ring of a plain field', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const markup =
			'<input class="form-control mb-2" aria-label="Plain"><div class="input-group"><input class="form-control" aria-label="Password"><button type="button" class="btn btn-secondary">Show</button></div>'
		for (const look of CONTRAST_LOOKS) {
			const fixture = renderContrastLook(look, FOCUS, markup)
			teardown.add(() => fixture.remove())
			const readings = await readFocusWalk(fixture)
			// Each surface holds a plain field, a grouped field, and a grouped button. The grouped field
			// draws its ring inside its box by the ring's own width, so no stroke reaches the button.
			expect(
				readings.map(({ offset }) => offset),
				`${look.name}`,
			).toEqual([2, -4, 2, 2, -4, 2])
			expect(
				readings.map(({ width }) => width),
				`${look.name}`,
			).toEqual([4, 4, 4, 4, 4, 4])
		}
	})

	it.each(CONTRAST_LOOKS)(
		'lifts a success outline button to 4.5:1 on its surface, and a copied one in the success surface, in $name',
		(look) => {
			for (const text of [bootstrap, styles, themes]) {
				const adopted = adoptSheet(text)
				teardown.add(() => adopted.release())
			}
			const fixture = renderContrastLook(
				look,
				CLASS_NAMES.veneer.modifiers.contrast.outline,
				'<button type="button" class="btn btn-outline-success">Approve</button><button type="button" class="btn btn-outline-success" data-vn-copied>Copied</button>',
			)
			teardown.add(() => fixture.remove())
			for (const button of fixture.querySelectorAll('button')) {
				expect(readContrast(button), `${look.name} ${button.textContent}`).toBeGreaterThanOrEqual(
					4.5,
				)
			}
		},
	)

	it('leaves the ring to elements that own their focus: a focus-ring helper, a modal, every offcanvas, and a splitter separator', async () => {
		await page.viewport(390, 844)
		teardown.add(() => page.viewport(1280, 720))
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = renderContrastLook(
			requireValue(CONTRAST_LOOKS[0]),
			FOCUS,
			'<a class="focus-ring py-1 px-2" href="#helper">Helper</a><div class="modal show d-block position-static" tabindex="-1" data-owner="modal"></div><div class="offcanvas offcanvas-start show" tabindex="-1" data-owner="offcanvas"></div><div class="offcanvas-lg offcanvas-start show" tabindex="-1" data-owner="drawer"></div><div data-vn-splitter><div data-vn-separator tabindex="0" role="separator" aria-label="Size"></div></div><h2 class="h6" tabindex="-1" data-owner="heading">Heading</h2>',
		)
		teardown.add(() => fixture.remove())
		const readings = await readFocusWalk(fixture)
		const helper = requireValue(readings.find(({ name }) => name.startsWith('a.focus-ring')))
		// The helper keeps Bootstrap's own ring: no outline, and its own shadow.
		expect(helper.width).toBe(0)
		expect(helper.shadow).not.toBe('none')
		// The splitter draws Bootstrap's ring as a shadow around its grip, and no outline.
		const grip = requireValue(readings.find(({ name }) => name === 'div'))
		expect(grip.width).toBe(0)
		expect(grip.shadow).not.toBe('none')
		for (const owner of ['modal', 'offcanvas', 'drawer']) {
			const element = requireValue(fixture.querySelector<HTMLElement>(`[data-owner="${owner}"]`))
			element.focus()
			expect(element.matches(':focus-visible'), `${owner}`).toBe(true)
			expect(readFocusRing(element).width, `${owner}`).toBe(0)
		}
		// Navigation keeps focus and its announcement without painting a control around the title.
		const heading = requireValue(fixture.querySelector<HTMLElement>('[data-owner="heading"]'))
		heading.focus()
		expect(heading.matches(':focus-visible')).toBe(true)
		expect(document.activeElement).toBe(heading)
		expect(readFocusRing(heading).width).toBe(0)
		// An operable heading and a heading in the tab order retain the control ring.
		heading.setAttribute('role', 'button')
		expect(readFocusRing(heading).width).toBe(4)
		heading.removeAttribute('role')
		heading.tabIndex = 0
		expect(readFocusRing(heading).width).toBe(4)
	})

	it('paints the rest boundary of check boxes, radios, and switches at 3:1 in four looks and keeps every other state', async () => {
		for (const text of [bootstrap, styles, themes]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		for (const look of CONTRAST_LOOKS) {
			const scoped = renderContrastLook(look, `${CHECK} ${FOCUS}`, BOUNDARY_CONTROLS)
			const stock = renderContrastLook(look, '', BOUNDARY_CONTROLS)
			teardown.add(() => scoped.remove())
			teardown.add(() => stock.remove())
			for (const fixture of [scoped, stock])
				for (const box of collectBoundaryBoxes(fixture, 'mixed')) box.indeterminate = true
			console.info(
				'Rest boundary',
				JSON.stringify({
					look: look.name,
					scoped: REST.flatMap((state) =>
						collectBoundaryBoxes(scoped, state).map((box) =>
							Number(readMarkContrast(box).toFixed(2)),
						),
					),
					stock: REST.flatMap((state) =>
						collectBoundaryBoxes(stock, state).map((box) =>
							Number(readMarkContrast(box).toFixed(2)),
						),
					),
				}),
			)
			for (const state of REST) {
				expect(collectBoundaryBoxes(scoped, state), `${look.name} ${state}`).toHaveLength(2)
				for (const box of collectBoundaryBoxes(scoped, state))
					expect(readMarkContrast(box), `${look.name} ${state}`).toBeGreaterThanOrEqual(3)
				// The stock boundary is Bootstrap's `--bs-border-color`, which falls under the bar.
				for (const box of collectBoundaryBoxes(stock, state))
					expect(readMarkContrast(box), `${look.name} stock ${state}`).toBeLessThan(3)
			}
			for (const state of KEPT)
				for (const [index, box] of collectBoundaryBoxes(scoped, state).entries()) {
					const counterpart = requireValue(collectBoundaryBoxes(stock, state)[index])
					for (const property of ['border-top-color', 'background-color'])
						expect(readStyle(box, property), `${look.name} ${state} ${property}`).toBe(
							readStyle(counterpart, property),
						)
				}
			for (const box of [
				...collectBoundaryBoxes(scoped, 'checked'),
				...collectBoundaryBoxes(scoped, 'mixed'),
			])
				expect(
					matchesColor(readStyle(box, 'background-color'), readToken(box, '--bs-primary')),
					`${look.name} checked fill`,
				).toBe(true)
			// A disabled box at rest takes the same boundary, and a focused box keeps it, so the ring is
			// the one cue that changes on focus.
			const box = requireValue(collectBoundaryBoxes(scoped, 'check')[0])
			const resting = readStyle(box, 'border-top-color')
			expect(
				readStyle(requireValue(collectBoundaryBoxes(scoped, 'disabled')[0]), 'border-top-color'),
				`${look.name}`,
			).toBe(resting)
			requireValue(scoped.querySelector<HTMLElement>('[data-start]')).focus()
			await pressKeys('{Tab}')
			expect(document.activeElement, `${look.name}`).toBe(box)
			expect(box.matches(':focus-visible'), `${look.name}`).toBe(true)
			expect(readStyle(box, 'border-top-color'), `${look.name}`).toBe(resting)
		}
	})

	it('draws the ring in the Highlight color under forced colors', async () => {
		teardown.add(() => releaseMedia())
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = renderContrastLook(
			requireValue(CONTRAST_LOOKS[0]),
			FOCUS,
			'<button type="button" class="btn btn-primary">Save</button><input type="checkbox" class="btn-check" id="focus-toggle"><label class="btn btn-outline-primary" for="focus-toggle">Toggle</label>',
		)
		teardown.add(() => fixture.remove())
		await stageMedia({ forced: true })
		const readings = await readFocusWalk(fixture)
		expect(readings).toHaveLength(4)
		for (const reading of readings) {
			expect(reading.style, `${reading.name}`).toBe('solid')
			expect(parseColor(reading.color), `${reading.name}`).toEqual(parseCSSColor('Highlight'))
		}
	})
})
