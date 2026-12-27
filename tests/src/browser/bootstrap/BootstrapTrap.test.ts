import { build, createKeyboardEvent, render } from '@orkestrel/test/browser'
import { requireValue } from '@orkestrel/test'
import { BootstrapTrap, isHTMLElement } from '@src/browser'
import {
	buildModal,
	createOracle,
	createHelperOracle,
	compareTranscripts,
	runSteps,
	type OracleStep,
} from '../../../setupBrowser.js'
import { describe, expect, it } from 'vitest'

describe('focus trap', () => {
	it('matches Bootstrap preserved focus when autofocus is false', async () => {
		const markup =
			'<button id="outside">Outside</button><div id="trap" tabindex="-1"><button id="inside">Inside</button></div>'
		const oracle = await createHelperOracle(markup)
		const engine = await createOracle({ plugin: 'Modal', markup })
		const expected = oracle.utility('FocusTrap', {
			trapElement: requireValue(oracle.document.getElementById('trap')),
			autofocus: false,
		})
		const trap = new BootstrapTrap(requireValue(engine.document.getElementById('trap')), {
			autofocus: false,
		})
		try {
			requireValue(oracle.document.getElementById('outside')).focus()
			expected.call('activate')
			const expectedFocus = oracle.document.activeElement?.id
			requireValue(engine.document.getElementById('outside')).focus()
			trap.activate()
			const actualFocus = engine.document.activeElement?.id
			expect(
				compareTranscripts(
					[
						{
							label: 'activated',
							readings: [{ path: '$', property: 'focus', value: expectedFocus }],
						},
					],
					[
						{
							label: 'activated',
							readings: [{ path: '$', property: 'focus', value: actualFocus }],
						},
					],
					[],
				),
			).toEqual({ differences: [], unused: [] })
			expect(actualFocus).toBe('outside')
			expect(trap.isActive()).toBe(true)
		} finally {
			trap.dispose()
			expected.call('deactivate')
			engine.destroy()
			oracle.destroy()
		}
	})
	it.each([false, true])('keeps autofocus destruction inactive: %s', (destroyed) => {
		const root = render('<div tabindex="-1"><button>Inside</button></div><button>Outside</button>')
		const host = requireValue(root.querySelector<HTMLElement>('div'))
		const outside = requireValue(root.lastElementChild)
		if (!(outside instanceof HTMLElement)) throw new Error('Missing outside control')
		const trap = new BootstrapTrap(host)
		host.addEventListener(
			'focus',
			() => {
				if (destroyed) trap.dispose()
			},
			{ once: true },
		)
		try {
			trap.activate()
			expect(trap.isDisposed()).toBe(destroyed)
			expect(trap.isActive()).toBe(!destroyed)
			outside.focus()
			expect(document.activeElement === outside).toBe(destroyed)
		} finally {
			trap.dispose()
			root.remove()
		}
	})
	it('matches Bootstrap focus wrapping through the shared step runner', async () => {
		const fixture = buildModal()
		const first = build('button', { attributes: { id: 'first' }, text: 'First' })
		const last = build('button', { attributes: { id: 'last' }, text: 'Last' })
		const outside = build('button', { attributes: { id: 'outside' }, text: 'Outside' })
		requireValue(fixture.element.querySelector('.modal-content')).replaceChildren(first, last)
		const root = build('section')
		root.append(fixture.element, outside)
		const oracle = await createOracle({ plugin: 'Modal', markup: root.innerHTML })
		fixture.element.style.display = 'block'
		document.body.append(root)
		const trap = new BootstrapTrap(fixture.element)
		// A forward focus from outside, the keydown a backward Tab sends, then the same outside focus.
		const steps: readonly OracleStep[] = [
			{ action: 'focus', selector: '#outside' },
			{ action: 'call', selector: '#first', method: 'shift-tab' },
			{ action: 'focus', selector: '#outside' },
		]
		try {
			oracle.call(requireValue(oracle.root.querySelector('.modal')), 'show')
			trap.activate()
			const expected = await runSteps(
				{
					root: oracle.root,
					call(element, method) {
						if (method !== 'shift-tab') throw new Error('Focus proof uses no other driver method')
						element.dispatchEvent(createKeyboardEvent('keydown', { key: 'Tab', shiftKey: true }))
					},
				},
				steps,
			)
			const actual = await runSteps(
				{
					root,
					call(element, method) {
						if (method !== 'shift-tab') throw new Error('Focus proof uses no other driver method')
						element.dispatchEvent(createKeyboardEvent('keydown', { key: 'Tab', shiftKey: true }))
					},
				},
				steps,
			)
			const comparison = compareTranscripts(
				expected.map((checkpoint) => ({
					...checkpoint,
					readings: checkpoint.readings.filter((reading) => reading.property === 'focus'),
				})),
				actual.map((checkpoint) => ({
					...checkpoint,
					readings: checkpoint.readings.filter((reading) => reading.property === 'focus'),
				})),
				[],
			)
			expect(comparison.differences).toEqual([])
			const focus = actual.map(
				(checkpoint) => checkpoint.readings.find((reading) => reading.property === 'focus')?.value,
			)
			expect(focus[1]).toBe(focus[0])
			expect(focus[2]).not.toBe(focus[0])
			expect(document.activeElement).toBe(last)
		} finally {
			trap.dispose()
			oracle.destroy()
			root.remove()
		}
	})
	it.each(['empty trap', 'empty trap without autofocus', 'second activation', 'focusable set'])(
		'matches Bootstrap trap focus for %s',
		async (scenario) => {
			const eligible = [
				'on-anchor',
				'on-button',
				'on-input',
				'on-textarea',
				'on-select',
				'on-details',
				'on-tabindex',
				'on-editable',
			]
			const contents =
				scenario === 'focusable set'
					? [
							'<button id="off-disabled" disabled>Disabled</button>',
							'<a id="on-anchor" href="#anchor">Anchor</a>',
							'<button id="on-button">Button</button>',
							'<button id="off-negative" tabindex="-1">Negative</button>',
							'<input id="on-input">',
							'<textarea id="on-textarea"></textarea>',
							'<button id="off-hidden" hidden>Hidden</button>',
							'<select id="on-select"><option>One</option></select>',
							'<details id="on-details"><summary>Details</summary>Body</details>',
							'<div id="on-tabindex" tabindex="0">Tabindex</div>',
							'<div id="on-editable" contenteditable="true">Editable</div>',
							'<input id="off-disabled-input" disabled>',
							'<button id="off-invisible" style="visibility:hidden">Invisible</button>',
						].join('')
					: scenario === 'second activation'
						? '<button id="inside">Inside</button>'
						: ''
			const markup = `<button id="outside">Outside</button><div id="trap" tabindex="-1">${contents}</div>`
			const autofocus = scenario === 'empty trap' || scenario === 'second activation'
			const steps: readonly OracleStep[] =
				scenario === 'focusable set'
					? [
							{ action: 'call', selector: '#trap', method: 'activate' },
							// Each pass focuses from outside to read the first eligible child, then removes it.
							...[...eligible, undefined].flatMap((id): OracleStep[] => [
								{ action: 'call', selector: '#outside', method: 'blur' },
								{ action: 'focus', selector: '#outside' },
								...(id === undefined
									? []
									: [{ action: 'call', selector: `#${id}`, method: 'remove' } as const]),
							]),
						]
					: scenario === 'second activation'
						? [
								{ action: 'call', selector: '#trap', method: 'activate' },
								{ action: 'focus', selector: '#inside' },
								{ action: 'call', selector: '#trap', method: 'activate' },
								{ action: 'focus', selector: '#outside' },
							]
						: [
								{ action: 'focus', selector: '#outside' },
								{ action: 'call', selector: '#trap', method: 'activate' },
								{ action: 'call', selector: '#outside', method: 'blur' },
								{ action: 'focus', selector: '#outside' },
							]
			const oracle = await createHelperOracle(markup)
			const engine = await createOracle({ plugin: 'Modal', markup })
			const expected = oracle.utility('FocusTrap', {
				trapElement: requireValue(oracle.document.getElementById('trap')),
				autofocus,
			})
			const trap = new BootstrapTrap(requireValue(engine.document.getElementById('trap')), {
				autofocus,
			})
			try {
				// Bootstrap's own list of the trap's focusable children is the declared set.
				const listed = oracle.helper('focusable', [oracle.document.getElementById('trap')])
				expect(
					Array.isArray(listed)
						? listed.map((candidate: unknown) =>
								isHTMLElement(candidate) ? candidate.id : undefined,
							)
						: listed,
				).toEqual(
					scenario === 'focusable set'
						? eligible
						: scenario === 'second activation'
							? ['inside']
							: [],
				)
				const bootstrap = await runSteps(
					{
						root: oracle.root,
						call(element, method) {
							if (method === 'activate') expected.call('activate')
							else if (method === 'blur' && isHTMLElement(element)) element.blur()
							else if (method === 'remove') element.remove()
							else throw new Error(`Unknown trap step ${method}`)
						},
					},
					steps,
				)
				const actual = await runSteps(
					{
						root: engine.root,
						call(element, method) {
							if (method === 'activate') trap.activate()
							else if (method === 'blur' && isHTMLElement(element)) element.blur()
							else if (method === 'remove') element.remove()
							else throw new Error(`Unknown trap step ${method}`)
						},
					},
					steps,
				)
				expect(compareTranscripts(bootstrap, actual, [])).toEqual({ differences: [], unused: [] })
				expect(engine.document.activeElement?.id).toBe(
					scenario === 'second activation' ? 'inside' : 'trap',
				)
				expect(trap.isActive()).toBe(true)
			} finally {
				trap.dispose()
				expected.call('deactivate')
				engine.destroy()
				oracle.destroy()
			}
		},
	)
	it('wraps forward and backward focus and leaves the deactivated control free', () => {
		const { element } = buildModal()
		element.style.display = 'block'
		const first = build('button', { text: 'First' })
		const last = build('button', { text: 'Last' })
		const outside = build('button', { text: 'Outside' })
		element.replaceChildren(first, last)
		document.body.append(element, outside)
		const trap = new BootstrapTrap(element)
		try {
			trap.activate()
			expect(document.activeElement).toBe(element)
			outside.focus()
			expect(document.activeElement).toBe(first)
			last.dispatchEvent(createKeyboardEvent('keydown', { key: 'Tab', shiftKey: true }))
			outside.focus()
			expect(document.activeElement).toBe(last)
			trap.deactivate()
			outside.focus()
			expect(document.activeElement).toBe(outside)
		} finally {
			trap.dispose()
			element.remove()
			outside.remove()
		}
	})
	it('takes focus from an earlier trap and gives the document back to it on release', () => {
		const root = render(
			'<section><div id="lower" tabindex="-1"><button id="held">Held</button></div><div id="upper" tabindex="-1"><button id="inside">Inside</button></div><button id="outside">Outside</button></section>',
		)
		const outside = requireValue(root.querySelector<HTMLElement>('#outside'))
		const lower = new BootstrapTrap(requireValue(root.querySelector<HTMLElement>('#lower')))
		const upper = new BootstrapTrap(requireValue(root.querySelector<HTMLElement>('#upper')))
		try {
			lower.activate()
			requireValue(root.querySelector<HTMLElement>('#held')).focus()
			upper.activate()
			expect(document.activeElement?.id).toBe('upper')
			expect([lower.isActive(), upper.isActive()]).toEqual([false, true])
			outside.focus()
			expect(document.activeElement?.id).toBe('inside')
			upper.deactivate()
			expect([lower.isActive(), upper.isActive()]).toEqual([true, false])
			outside.focus()
			expect(document.activeElement?.id).toBe('held')
			upper.activate()
			lower.activate()
			expect([lower.isActive(), upper.isActive()]).toEqual([true, false])
			expect(document.activeElement?.id).toBe('lower')
		} finally {
			upper.dispose()
			lower.dispose()
			root.remove()
		}
	})
	it('gives the document back to an earlier trap when the page removes the later host', () => {
		const root = render(
			'<section><div id="lower" tabindex="-1"><button id="held">Held</button></div><div id="upper" tabindex="-1"></div><button id="outside">Outside</button></section>',
		)
		const lower = new BootstrapTrap(requireValue(root.querySelector<HTMLElement>('#lower')))
		const upper = new BootstrapTrap(requireValue(root.querySelector<HTMLElement>('#upper')))
		try {
			lower.activate()
			upper.activate()
			upper.element.remove()
			expect([lower.isActive(), upper.isActive()]).toEqual([true, false])
			requireValue(root.querySelector<HTMLElement>('#outside')).focus()
			expect(document.activeElement?.id).toBe('held')
		} finally {
			upper.dispose()
			lower.dispose()
			root.remove()
		}
	})
	it('holds no document after a focus listener deactivates the trap as it activates', () => {
		const root = render(
			'<section><div tabindex="-1"><button>Inside</button></div><button id="outside">Outside</button></section>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('div'))
		const trap = new BootstrapTrap(host)
		host.addEventListener('focus', () => trap.deactivate(), { once: true })
		try {
			trap.activate()
			expect(trap.isActive()).toBe(false)
			requireValue(root.querySelector<HTMLElement>('#outside')).focus()
			expect(document.activeElement?.id).toBe('outside')
		} finally {
			trap.dispose()
			root.remove()
		}
	})
	it('owns one trap per document and focuses an empty container', () => {
		const first = build('div', { attributes: { tabindex: '-1' } })
		const second = build('div', { attributes: { tabindex: '-1' } })
		const outside = build('button')
		document.body.append(first, second, outside)
		const initial = new BootstrapTrap(first)
		const replacement = new BootstrapTrap(second, { autofocus: false })
		try {
			initial.activate()
			replacement.activate()
			expect(initial.isActive()).toBe(false)
			expect(replacement.isActive()).toBe(true)
			initial.dispose()
			outside.focus()
			expect(document.activeElement).toBe(second)
			replacement.dispose()
			replacement.activate()
			expect(replacement.isActive()).toBe(false)
		} finally {
			initial.dispose()
			replacement.dispose()
			first.remove()
			second.remove()
			outside.remove()
		}
	})
})
