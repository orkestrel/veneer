import type { OracleStep } from '../../setupBrowser.js'
import { requireValue } from '@orkestrel/test'
import { describe, expect, it } from 'vitest'
import { createEngine, createTooltip } from '../../../src/browser/factories.js'
import { buildTooltip, compareTranscripts, createOracle, runSteps } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Tooltip oracle', () => {
	it('matches manual insertion, generated relationships, and removal', async () => {
		const fixture = buildTooltip()
		const root = document.createElement('section')
		root.id = 'fixture'
		root.style.cssText = 'position:fixed;left:100px;top:100px'
		fixture.element.setAttribute('data-bs-container', '#fixture')
		root.append(fixture.element)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: root.outerHTML, frame: {} })
		document.body.append(root)
		const engine = createEngine(root)
		const component = createTooltip(fixture.element)
		const steps: readonly OracleStep[] = [
			{ action: 'call', selector: '#tooltip', method: 'show' },
			{ action: 'call', selector: '#tooltip', method: 'hide' },
		]
		try {
			const expectedRoot = requireValue(oracle.document.getElementById('fixture'))
			const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
			const actual = await runSteps(
				{
					root,
					call(_element, method) {
						if (method === 'show') component.show()
						else component.hide()
					},
				},
				steps,
			)
			const [before, after] = [expected, actual].map((transcript) =>
				transcript.map((checkpoint) => ({
					...checkpoint,
					readings: checkpoint.readings
						.filter(
							(reading) =>
								reading.property !== 'style' && !/^writes\[\d+\]\.style\./u.test(reading.property),
						)
						.map((reading) => ({
							...reading,
							property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						})),
				})),
			)
			expect(compareTranscripts(requireValue(before), requireValue(after), [])).toEqual({
				differences: [],
				unused: [],
			})
			const [expectedWrites, actualWrites] = [expected, actual].map((transcript) =>
				transcript.map((checkpoint) =>
					checkpoint.readings
						.filter((reading) => /^writes\[\d+\]\.(?!style\.)/u.test(reading.property))
						.map((reading) => ({
							...reading,
							property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						})),
				),
			)
			expect(actualWrites).toEqual(expectedWrites)
		} finally {
			component.destroy()
			engine.destroy()
			createEngine(document).destroy()
			root.remove()
			oracle.destroy()
		}
	})
})
