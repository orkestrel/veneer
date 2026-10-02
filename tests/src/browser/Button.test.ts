import type { ComponentEvent, ToggleDetail } from '@src/browser'
import type { BootstrapFixtureOptions, OracleStep } from '../../setupBrowser.js'
import { createRecorder, requireValue } from '@orkestrel/test'
import { build } from '@orkestrel/test/browser'
import { createButton, createEngine } from '@src/browser'
import { describe, expect, it } from 'vitest'
import { readDepartures } from '../../setup.js'
import { compareTranscripts, createOracle, runSteps } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

/**
 * Builds a button or anchor toggle with a nested click target.
 * @param options - Identity and text.
 * @param anchor - If true, builds an anchor; if false, builds a button.
 * @returns The host and its serialized markup.
 */
export function buildButton(options: BootstrapFixtureOptions = {}, anchor = false) {
	const element = build(anchor ? 'a' : 'button', {
		classes: 'btn btn-primary',
		attributes: {
			id: options.id ?? 'button',
			'data-bs-toggle': 'button',
			'aria-pressed': 'false',
			...(anchor ? { href: '#button', role: 'button' } : { type: 'button' }),
		},
	})
	element.append(build('span', { text: options.text ?? 'Toggle' }))
	return { element, markup: element.outerHTML }
}

/** Drives identical toggles and requires the notification departure at every step. */
export async function compareButton(steps: readonly OracleStep[], anchor = false, planted = false) {
	const root = build('div')
	const fixture = buildButton({}, anchor)
	root.append(fixture.element)
	const oracle = await createOracle({ plugin: 'Button', markup: root.outerHTML })
	const expectedRoot = requireValue(oracle.root.querySelector('div'))
	document.body.append(root)
	const engine = createEngine(root)
	const button = createButton(fixture.element)
	const events = createRecorder<readonly [Event]>()
	fixture.element.addEventListener('toggle.vn.button', events.handler)
	if (planted)
		fixture.element.addEventListener('toggle.vn.button', () =>
			fixture.element.classList.add('planted'),
		)
	const rows = readDepartures(
		`### Engine departures
| Scenario | Path | Bootstrap | Engine | Reason | Proof |
| --- | --- | --- | --- | --- | --- |
| button-toggle | $/button[1]::events[0].name | <absent> | toggle.vn.button | Notifies observers after the pressed-state write. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
| button-toggle | $/button[1]::events[0].cancelable | <absent> | true | Uses the component dispatcher; cancellation cannot undo the write. | Button.test.ts: binds typed hooks after writes and tears them down |
| button-toggle | $/button[1]::events[0].defaultPrevented | <absent> | false | Records the notification's cancellation state. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
| button-toggle | $/button[1]::events[0].relatedTarget | <absent> | <absent> | Records the notification without a related target. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
| button-toggle | $/button[1]::events[0].clickEvent | <absent> | false | Records the notification without a closing click. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
| button-toggle | $/button[1]::events[0].direction | <absent> | <absent> | Records the notification without slide properties. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
| button-toggle | $/button[1]::events[0].from | <absent> | <absent> | Records the notification without slide properties. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
| button-toggle | $/button[1]::events[0].to | <absent> | <absent> | Records the notification without slide properties. | Button.test.ts: matches button, nested child, anchor, repeat, and method toggles |
`,
		'Engine departures',
	).map((row) => ({ ...row, path: anchor ? row.path.replace('/button[1]', '/a[1]') : row.path }))
	try {
		const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
		const actual = await runSteps(
			{
				root,
				call() {
					button.toggle()
				},
			},
			steps,
		)
		return {
			events: events.count,
			comparisons: expected.map((checkpoint, index) =>
				compareTranscripts(
					[{ ...checkpoint, label: 'button-toggle' }],
					[{ ...requireValue(actual[index]), label: 'button-toggle' }],
					rows,
				),
			),
			missing: compareTranscripts(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(actual[0]), label: 'button-toggle' }],
				rows.slice(1),
			),
			orphan: compareTranscripts(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				rows,
			),
			wrong: compareTranscripts(
				[{ ...requireValue(expected[0]), label: 'button-toggle' }],
				[{ ...requireValue(actual[0]), label: 'button-toggle' }],
				rows.map((row, index) => (index === 0 ? { ...row, engine: 'wrong.vn.button' } : row)),
			),
		}
	} finally {
		button.destroy()
		engine.destroy()
		createEngine().destroy()
		root.remove()
		oracle.destroy()
	}
}

describe('Button', () => {
	it.each(['button', 'span', 'a', 'repeat', 'method'])(
		'matches button, nested child, anchor, repeat, and method toggles: %s',
		async (scenario) => {
			const result = await compareButton(
				scenario === 'method'
					? [{ action: 'call', selector: 'button', method: 'toggle' }]
					: scenario === 'repeat'
						? [
								{ action: 'click', selector: 'button' },
								{ action: 'click', selector: 'button' },
							]
						: [{ action: 'click', selector: scenario }],
				scenario === 'a',
			)
			expect(result.comparisons).toEqual(
				scenario === 'repeat'
					? [
							{ differences: [], unused: [] },
							{ differences: [], unused: [] },
						]
					: [{ differences: [], unused: [] }],
			)
			expect(result.events).toBe(scenario === 'repeat' ? 2 : 1)
			expect(result.missing.differences).toHaveLength(1)
			expect(result.orphan.unused).toHaveLength(8)
			expect(result.wrong.unused).toHaveLength(1)
			expect(result.wrong.differences).toHaveLength(2)
		},
	)
	it('reddens a planted class write', async () => {
		const result = await compareButton([{ action: 'click', selector: 'button' }], false, true)
		expect(result.comparisons[0]?.differences.length).toBeGreaterThan(0)
	})
	it('binds typed hooks after writes and tears them down', () => {
		const fixture = buildButton()
		fixture.element.setAttribute('data-bs-config', '{"active":true}')
		fixture.element.setAttribute('data-bs-active', 'true')
		const events = createRecorder<readonly [ComponentEvent<ToggleDetail>]>()
		const button = createButton(fixture.element, {
			on: {
				toggle: (event) => {
					expect(event.detail.active).toBe(fixture.element.classList.contains('active'))
					expect(fixture.element.getAttribute('aria-pressed')).toBe(String(event.detail.active))
					event.preventDefault()
					events.handler(event)
				},
			},
		})
		try {
			expect(button.active).toBe(false)
			expect(createButton(fixture.element)).toBe(button)
			button.toggle()
			expect(button.active).toBe(true)
			expect(events.calls[0]?.[0].detail).toEqual({ active: true })
			button.toggle()
			expect(events.calls[1]?.[0].detail).toEqual({ active: false })
			fixture.element.classList.add('active')
			expect(button.active).toBe(true)
			button.destroy()
			button.destroy()
			button.toggle()
			fixture.element.dispatchEvent(new Event('toggle.vn.button'))
			expect(events.count).toBe(2)
			expect(button.destroyed).toBe(true)
			expect(button.active).toBe(true)
			expect(createButton(fixture.element)).not.toBe(button)
		} finally {
			createEngine().destroy()
		}
	})
})
