import type { OracleStep } from '../../setupBrowser.js'
import { createRecorder, requireValue } from '@orkestrel/test'
import { waitForFrame } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createDropdown, createEngine } from '../../../src/browser/factories.js'
import {
	buildDropdown,
	compareTranscripts,
	createOracle,
	recordTranscript,
	runSteps,
} from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('Dropdown oracle', () => {
	it.each([
		'true',
		'false',
		'inside',
		'outside',
		'form',
		'Tab',
		'keys',
		'navbar',
		'disabled',
		'show veto',
		'hide veto',
		'destroy',
	])('matches static interactions: %s', async (scenario) => {
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.toggle.setAttribute('data-bs-display', 'static')
		if (['true', 'false', 'inside', 'outside'].includes(scenario))
			fixture.toggle.setAttribute('data-bs-auto-close', scenario)
		if (scenario === 'navbar') {
			fixture.element.classList.add('navbar')
			fixture.toggle.removeAttribute('data-bs-display')
		}
		if (scenario === 'disabled') fixture.toggle.disabled = true
		fixture.menu.innerHTML =
			'<li><button class="dropdown-item" id="first">First</button></li><li><button class="dropdown-item" id="second">Second</button></li><li><input id="input"></li>'
		const outside = document.createElement('button')
		outside.id = 'outside'
		outside.textContent = 'Outside'
		fixture.element.append(outside)
		const steps: OracleStep[] = [{ action: 'click', selector: '#toggle' }]
		if (scenario === 'keys')
			steps.splice(
				0,
				1,
				{ action: 'key', selector: '#toggle', key: 'ArrowUp' },
				{ action: 'key', selector: '#second', key: 'ArrowDown' },
				{ action: 'key', selector: '#second', key: 'ArrowUp' },
				{ action: 'key', selector: '#first', key: 'ArrowUp' },
				{ action: 'key', selector: '#first', key: 'Escape' },
				{ action: 'key', selector: '#toggle', key: 'ArrowDown' },
				{ action: 'key', selector: '#input', key: 'ArrowDown' },
				{ action: 'key', selector: '#input', key: 'Escape' },
			)
		else if (scenario === 'Tab')
			steps.push(
				{ action: 'key', selector: '#first', key: 'Tab' },
				{ action: 'key', selector: '#outside', key: 'Tab' },
			)
		else if (scenario === 'destroy')
			steps.push({ action: 'call', selector: '#toggle', method: 'dispose' })
		else
			steps.push(
				{ action: 'click', selector: scenario === 'form' ? '#input' : '#first' },
				{ action: 'click', selector: '#outside' },
				{ action: 'click', selector: '#toggle' },
			)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const controller = new AbortController()
		try {
			if (scenario.endsWith(' veto')) {
				const name = `${scenario.startsWith('show') ? 'show' : 'hide'}.bs.dropdown`
				fixture.toggle.addEventListener(name, (event) => event.preventDefault(), {
					signal: controller.signal,
				})
				oracle.document
					.getElementById('toggle')
					?.addEventListener(name, (event) => event.preventDefault())
			}
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.document.getElementById('dropdown')) },
				steps,
			)
			oracle.destroy()
			const actual = await runSteps(
				{
					root: fixture.element,
					call(element, method) {
						if (element instanceof HTMLElement && method === 'dispose')
							createDropdown(element).destroy()
					},
				},
				steps,
			)
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			controller.abort()
			engine.destroy()
			fixture.element.remove()
			oracle.destroy()
		}
	})

	it('clears a scoped dropdown on a document click outside its boot root', async () => {
		const fixture = buildDropdown()
		fixture.toggle.id = 'toggle'
		fixture.toggle.setAttribute('data-bs-display', 'static')
		const root = document.createElement('section')
		const outside = document.createElement('button')
		outside.id = 'outside'
		outside.textContent = 'Outside the boot scope'
		root.append(fixture.element, outside)
		const oracle = await createOracle({ plugin: 'Dropdown', markup: root.outerHTML })
		document.body.append(root)
		const engine = createEngine(fixture.element)
		const steps: readonly OracleStep[] = [
			{ action: 'click', selector: '#toggle' },
			{ action: 'click', selector: '#outside' },
		]
		try {
			const expected = await runSteps(
				{ ...oracle, root: requireValue(oracle.document.querySelector('section')) },
				steps,
			)
			oracle.destroy()
			const actual = await runSteps({ root, call() {} }, steps)
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			engine.destroy()
			root.remove()
			oracle.destroy()
		}
	})

	it.each([false, true])(
		'resolves the enabled menu toggle for Escape with a preceding disabled toggle: %s',
		async (disabled) => {
			const fixture = buildDropdown()
			fixture.toggle.id = 'toggle'
			fixture.toggle.setAttribute('data-bs-display', 'static')
			const item = requireValue(fixture.menu.querySelector<HTMLElement>('.dropdown-item'))
			item.id = 'item'
			if (disabled) {
				const unavailable = fixture.toggle.cloneNode(true)
				if (!(unavailable instanceof HTMLButtonElement)) throw new Error('Missing button clone')
				unavailable.id = 'unavailable'
				unavailable.disabled = true
				fixture.toggle.before(unavailable)
			}
			const oracle = await createOracle({ plugin: 'Dropdown', markup: fixture.element.outerHTML })
			document.body.append(fixture.element)
			const engine = createEngine(fixture.element)
			const steps: readonly OracleStep[] = [
				{ action: 'click', selector: '#toggle' },
				{ action: 'key', selector: '#item', key: 'Escape' },
			]
			try {
				const expectedRoot = requireValue(oracle.document.getElementById('dropdown'))
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				expect(expectedRoot.querySelector('.dropdown-menu.show')).toBeNull()
				expect(oracle.document.activeElement?.id).toBe('toggle')
				expect(
					requireValue(expected[1])
						.readings.filter((reading) => /^events\[\d+\]\.name$/u.test(reading.property))
						.map((reading) => reading.value),
				).toEqual(['hide.bs.dropdown', 'hidden.bs.dropdown'])
				oracle.destroy()
				const actual = await runSteps({ root: fixture.element, call() {} }, steps)
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			} finally {
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
			}
		},
	)

	it('binds typed hooks, releases the registry, and refuses work after destruction', () => {
		const fixture = buildDropdown()
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const hook = createRecorder<readonly [Event]>()
		const component = createDropdown(fixture.toggle, {
			position: { display: 'static' },
			on: { open: hook.handler },
		})
		try {
			expect(createDropdown(fixture.toggle)).toBe(component)
			component.show()
			expect(component.visible).toBe(true)
			expect(component.menu).toBe(fixture.menu)
			expect(component.placement).toBeUndefined()
			expect(hook.count).toBe(1)
			component.hide()
			component.destroy()
			component.destroy()
			component.show()
			expect(component.destroyed).toBe(true)
			expect(component.visible).toBe(false)
			fixture.toggle.dispatchEvent(new Event('shown.bs.dropdown'))
			expect(hook.count).toBe(1)
			expect(createDropdown(fixture.toggle)).not.toBe(component)
		} finally {
			engine.destroy()
			fixture.element.remove()
		}
	})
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

	it.each(
		['dropdown', 'dropup', 'dropend', 'dropstart', 'dropup-center', 'dropdown-center'].flatMap(
			(parent) =>
				['', 'dropdown-menu-end', 'dropdown-menu-lg-end'].flatMap((alignment) =>
					[800, 1100].map((width) => ({ parent, alignment, width })),
				),
		),
	)(
		'matches dynamic writes for $parent/$alignment at $width',
		async ({ parent, alignment, width }) => {
			await page.viewport(width, 896)
			const fixture = buildDropdown()
			fixture.element.className = parent
			if (alignment) fixture.menu.classList.add(alignment)
			fixture.element.style.cssText = 'position:fixed;left:300px;top:300px'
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
					await runSteps({ ...oracle, root: expectedRoot }, [
						{ action: 'click', selector: 'button' },
					])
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
				expect(fixture.menu.getAttribute('data-popper-placement')).toBe(
					expectedRoot.querySelector('.dropdown-menu')?.getAttribute('data-popper-placement'),
				)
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
				const [expectedWrites, actualWrites] = [expected, actual].map((transcript) =>
					requireValue(transcript[0])
						.readings.filter((reading) => /^writes\[\d+\]\.(?!style\.)/u.test(reading.property))
						.map((reading) => ({
							...reading,
							property: reading.property.replace(/^writes\[\d+\]\./u, ''),
						})),
				)
				expect(actualWrites).toEqual(expectedWrites)
				const [expectedState, actualState] = [expected, actual].map((transcript) =>
					requireValue(transcript[0]).readings.filter(
						(reading) => !reading.property.startsWith('writes[') && reading.property !== 'style',
					),
				)
				expect(actualState).toEqual(expectedState)
			} finally {
				engine.destroy()
				fixture.element.remove()
				oracle.destroy()
				await page.viewport(414, 896)
			}
		},
	)
})
