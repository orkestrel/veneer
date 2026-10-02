import { requireValue } from '@orkestrel/test'
import { waitForFrame } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { createEngine } from '../../../src/browser/factories.js'
import {
	buildDropdown,
	compareTranscripts,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Dropdown oracle', () => {
	it('matches static data API show and hide and rejects a planted attribute', async () => {
		const fixture = buildDropdown()
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createEngine(fixture.element)
		try {
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.root.querySelector<HTMLElement>('#dropdown')) },
				[
					{ action: 'click', selector: 'button' },
					{ action: 'click', selector: 'button' },
				],
			)
			const actual = await runSteps({ root: fixture.element, call() {} }, [
				{ action: 'click', selector: 'button' },
				{ action: 'click', selector: 'button' },
			])
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			const planted = actual.map((checkpoint) => ({
				...checkpoint,
				readings: [...checkpoint.readings, { path: '$', property: 'data-planted', value: 'wrong' }],
			}))
			expect(compareTranscripts(expected, planted, []).differences.length).toBeGreaterThan(0)
		} finally {
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})

	it('matches dynamic placement attribute writes outside the inline style departures', async () => {
		const fixture = buildDropdown()
		fixture.element.style.cssText = 'position:fixed;left:100px;top:100px'
		const oracle = await createOracle({
			plugin: 'Dropdown',
			markup: fixture.element.outerHTML,
			frame: {},
		})
		document.body.append(fixture.element)
		const engine = createEngine(fixture.element)
		try {
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#dropdown'))
			const expected = await recordTranscript(expectedRoot, async (checkpoint) => {
				await runSteps({ ...oracle, root: expectedRoot }, [{ action: 'click', selector: 'button' }])
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				checkpoint('dropdown-dynamic')
			})
			const actual = await recordTranscript(fixture.element, async (checkpoint) => {
				await runSteps({ root: fixture.element, call() {} }, [
					{ action: 'click', selector: 'button' },
				])
				await waitForFrame()
				await waitForFrame()
				await waitForFrame()
				checkpoint('dropdown-dynamic')
			})
			expect(fixture.menu.getAttribute('data-popper-placement')).toBe('bottom-start')
			const before = requireValue(expected[0])
				.readings.filter((reading) =>
					/^writes\[\d+\]\.data-popper-placement\.(before|after)$/u.test(reading.property),
				)
				.map((reading) => ({
					path: reading.path,
					property: reading.property.replace(/^writes\[\d+\]\./u, ''),
					value: reading.value,
				}))
			const after = requireValue(actual[0])
				.readings.filter((reading) =>
					/^writes\[\d+\]\.data-popper-placement\.(before|after)$/u.test(reading.property),
				)
				.map((reading) => ({
					path: reading.path,
					property: reading.property.replace(/^writes\[\d+\]\./u, ''),
					value: reading.value,
				}))
			expect(after).toEqual(before)
		} finally {
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})
})
