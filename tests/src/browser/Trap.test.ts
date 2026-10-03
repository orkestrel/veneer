import { build, render } from '@orkestrel/test/browser'
import { requireValue } from '@orkestrel/test'
import { Trap } from '@src/browser'
import {
	buildModal,
	createKeyboardEvent,
	createOracle,
	compareTranscripts,
	runSteps,
} from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'

describe('focus trap', () => {
	it.each([false, true])('keeps autofocus destruction inactive: %s', (destroyed) => {
		const root = render('<div tabindex="-1"><button>Inside</button></div><button>Outside</button>')
		const host = requireValue(root.querySelector<HTMLElement>('div'))
		const outside = requireValue(root.lastElementChild)
		if (!(outside instanceof HTMLElement)) throw new Error('Missing outside control')
		const trap = new Trap(host)
		host.addEventListener(
			'focus',
			() => {
				if (destroyed) trap.destroy()
			},
			{ once: true },
		)
		try {
			trap.activate()
			expect(trap.destroyed).toBe(destroyed)
			expect(trap.active).toBe(!destroyed)
			outside.focus()
			expect(document.activeElement === outside).toBe(destroyed)
		} finally {
			trap.destroy()
			root.remove()
		}
	})
	it('matches Bootstrap focus wrapping through the shared step runner', async () => {
		const fixture = buildModal()
		const first = build('button', { text: 'First' })
		const last = build('button', { text: 'Last' })
		const outside = build('button', { attributes: { id: 'outside' }, text: 'Outside' })
		requireValue(fixture.element.querySelector('.modal-content')).replaceChildren(first, last)
		const root = build('section')
		root.append(fixture.element, outside)
		const oracle = await createOracle({ plugin: 'Modal', markup: root.innerHTML })
		fixture.element.style.display = 'block'
		document.body.append(root)
		const trap = new Trap(fixture.element)
		try {
			oracle.call(requireValue(oracle.root.querySelector('.modal')), 'show')
			trap.activate()
			const expected = await runSteps(oracle, [{ action: 'focus', selector: '#outside' }])
			const actual = await runSteps(
				{
					root,
					call() {
						throw new Error('Focus proof uses no driver method')
					},
				},
				[{ action: 'focus', selector: '#outside' }],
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
			expect(document.activeElement).toBe(first)
		} finally {
			trap.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('wraps forward and backward focus and leaves the deactivated control free', () => {
		const { element } = buildModal()
		element.style.display = 'block'
		const first = build('button', { text: 'First' })
		const last = build('button', { text: 'Last' })
		const outside = build('button', { text: 'Outside' })
		element.replaceChildren(first, last)
		document.body.append(element, outside)
		const trap = new Trap(element)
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
			trap.destroy()
			element.remove()
			outside.remove()
		}
	})
	it('owns one trap per document and focuses an empty container', () => {
		const first = build('div', { attributes: { tabindex: '-1' } })
		const second = build('div', { attributes: { tabindex: '-1' } })
		const outside = build('button')
		document.body.append(first, second, outside)
		const initial = new Trap(first)
		const replacement = new Trap(second, { autofocus: false })
		try {
			initial.activate()
			replacement.activate()
			expect(initial.active).toBe(false)
			expect(replacement.active).toBe(true)
			initial.destroy()
			outside.focus()
			expect(document.activeElement).toBe(second)
			replacement.destroy()
			replacement.activate()
			expect(replacement.active).toBe(false)
		} finally {
			initial.destroy()
			replacement.destroy()
			first.remove()
			second.remove()
			outside.remove()
		}
	})
})
