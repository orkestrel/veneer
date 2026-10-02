import type { OracleStep } from '../../setupBrowser.js'
import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { createEngine, createModal } from '../../../src/browser/factories.js'
import { buildModal, compareTranscripts, createOracle, runSteps } from '../../setupBrowser.js'
import 'bootstrap/dist/css/bootstrap.css'

describe('modal', () => {
	it('matches Bootstrap show and hide writes, events, and focus', async () => {
		const fixture = buildModal({ fade: true })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const steps: readonly OracleStep[] = [
			{ action: 'click', selector: '#opener', until: 'shown.bs.modal' },
			{ action: 'click', selector: '.btn-close', until: 'hidden.bs.modal' },
		]
		const oracle = await createOracle({
			plugin: 'Modal',
			markup: opener.outerHTML + fixture.markup,
		})
		const expected = await runSteps(oracle, steps)
		oracle.destroy()
		const contents = document.createDocumentFragment()
		contents.append(...document.body.childNodes)
		const original = document.body.getAttribute('style')
		document.body.removeAttribute('style')
		document.body.append(opener, fixture.element)
		const engine = createEngine(document)
		try {
			const actual = await runSteps(
				{
					root: document.body,
					call(element, method) {
						const modal = createModal(
							requireValue(element instanceof HTMLElement ? element : undefined),
						)
						if (method === 'show') modal.show()
						else if (method === 'hide') modal.hide()
					},
				},
				steps,
			)
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
		} finally {
			engine.destroy()
			opener.remove()
			fixture.element.remove()
			document.body.append(contents)
			document.body.removeAttribute('class')
			if (original === null) document.body.removeAttribute('style')
			else document.body.setAttribute('style', original)
		}
	})

	it.each([
		'methods',
		'focus disabled',
		'static backdrop',
		'Escape refused',
		'drag out',
		'overflow',
		'show veto',
		'hide veto',
		'transition none',
		'overlap',
		'saved overflow',
	])('matches Bootstrap for %s', async (scenario) => {
		const fixture = buildModal({ fade: scenario !== 'methods' })
		const opener = build('button', {
			attributes: { id: 'opener', 'data-bs-toggle': 'modal', 'data-bs-target': '#modal' },
			text: 'Open',
		})
		const sibling = buildModal({ id: 'sibling', fade: true })
		const next = build('button', {
			attributes: { id: 'next', 'data-bs-toggle': 'modal', 'data-bs-target': '#sibling' },
			text: 'Next',
		})
		if (scenario === 'focus disabled') fixture.element.setAttribute('data-bs-focus', 'false')
		if (scenario === 'static backdrop') fixture.element.setAttribute('data-bs-backdrop', 'static')
		if (scenario === 'Escape refused') fixture.element.setAttribute('data-bs-keyboard', 'false')
		if (scenario === 'overflow')
			requireValue(fixture.element.querySelector('.modal-content')).append(
				build('div', { styles: { height: '2000px' } }),
			)
		if (scenario === 'overlap')
			requireValue(fixture.element.querySelector('.modal-content')).append(next)
		const style = build('style', {
			text:
				scenario === 'transition none'
					? '.modal,.modal-dialog,.modal-backdrop{transition:none!important}'
					: '',
		})
		const steps: OracleStep[] = [
			{
				action: 'call',
				selector: '#modal',
				method: 'open',
				...(scenario === 'show veto' ? {} : { until: 'shown.bs.modal' }),
			},
		]
		if (scenario === 'static backdrop')
			steps.push(
				{ action: 'click', selector: '#modal', until: 'hidePrevented.bs.modal' },
				{ action: 'call', selector: '#modal', method: 'settle' },
			)
		if (scenario === 'Escape refused')
			steps.push(
				{ action: 'key', selector: '#modal', key: 'Escape', until: 'hidePrevented.bs.modal' },
				{ action: 'call', selector: '#modal', method: 'settle' },
			)
		if (scenario === 'drag out') steps.push({ action: 'call', selector: '#modal', method: 'drag' })
		if (scenario === 'focus disabled') steps.push({ action: 'focus', selector: '#opener' })
		if (scenario === 'overflow')
			steps.push({ action: 'call', selector: '#modal', method: 'update' })
		if (scenario === 'overlap')
			steps.push(
				{ action: 'click', selector: '#next', until: 'shown.bs.modal' },
				{ action: 'call', selector: '#sibling', method: 'hide', until: 'hidden.bs.modal' },
			)
		else if (scenario !== 'show veto')
			steps.push({
				action: 'call',
				selector: '#modal',
				method: 'hide',
				...(scenario === 'hide veto' ? {} : { until: 'hidden.bs.modal' }),
			})
		const oracle = await createOracle({
			plugin: 'Modal',
			markup:
				opener.outerHTML +
				fixture.element.outerHTML +
				(scenario === 'overlap' ? sibling.markup : '') +
				style.outerHTML,
		})
		try {
			const target = requireValue(oracle.root.querySelector<HTMLElement>('#modal'))
			if (scenario === 'saved overflow') oracle.root.style.overflow = 'auto'
			if (scenario === 'show veto' || scenario === 'hide veto')
				target.addEventListener(
					scenario === 'show veto' ? 'show.bs.modal' : 'hide.bs.modal',
					(event) => event.preventDefault(),
				)
			const expected = await runSteps(
				{
					...oracle,
					async call(element, method) {
						if (method === 'open')
							return oracle.call(element, 'show', [oracle.root.querySelector('#opener')])
						if (method === 'update') return oracle.call(element, 'handleUpdate')
						if (method === 'settle')
							return waitForCondition(
								'Bootstrap static transition',
								() =>
									!element.classList.contains('modal-static') &&
									element.getAttribute('style')?.includes('overflow-y') !== true,
							)
						if (method === 'drag') {
							requireValue(element.querySelector('.modal-dialog')).dispatchEvent(
								createPointerEvent('mousedown'),
							)
							element.dispatchEvent(createPointerEvent('click'))
							return
						}
						return oracle.call(element, method)
					},
				},
				steps,
			)
			oracle.destroy()
			const contents = document.createDocumentFragment()
			contents.append(...document.body.childNodes)
			const original = document.body.getAttribute('style')
			document.body.removeAttribute('style')
			if (scenario === 'saved overflow') document.body.style.overflow = 'auto'
			document.body.append(opener, fixture.element)
			if (scenario === 'overlap') document.body.append(sibling.element)
			document.body.append(style)
			if (scenario === 'show veto' || scenario === 'hide veto')
				fixture.element.addEventListener(
					scenario === 'show veto' ? 'show.bs.modal' : 'hide.bs.modal',
					(event) => event.preventDefault(),
				)
			const engine = createEngine(document)
			try {
				const actual = await runSteps(
					{
						root: document.body,
						async call(element, method) {
							const modal = createModal(
								requireValue(element instanceof HTMLElement ? element : undefined),
							)
							if (method === 'open') modal.show(opener)
							else if (method === 'hide') modal.hide()
							else if (method === 'update') modal.update()
							else if (method === 'settle')
								await waitForCondition(
									'Engine static transition',
									() =>
										!element.classList.contains('modal-static') &&
										element.getAttribute('style')?.includes('overflow-y') !== true,
								)
							else if (method === 'drag') {
								requireValue(element.querySelector('.modal-dialog')).dispatchEvent(
									createPointerEvent('mousedown'),
								)
								element.dispatchEvent(createPointerEvent('click'))
							}
						},
					},
					steps,
				)
				expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			} finally {
				engine.destroy()
				opener.remove()
				fixture.element.remove()
				sibling.element.remove()
				style.remove()
				document.body.append(contents)
				document.body.removeAttribute('class')
				if (original === null) document.body.removeAttribute('style')
				else document.body.setAttribute('style', original)
			}
		} finally {
			oracle.destroy()
		}
	})

	it('aborts an opening modal and releases its lock and registry without a late shown event', async () => {
		const fixture = buildModal({ fade: true })
		document.body.append(fixture.element)
		const engine = createEngine(document)
		const modal = createModal(fixture.element)
		const events: string[] = []
		fixture.element.addEventListener('shown.bs.modal', (event) => events.push(event.type))
		try {
			modal.show()
			expect(modal.phase).toBe('showing')
			modal.destroy()
			await waitForDelay(0)
			expect(modal.destroyed).toBe(true)
			expect(modal.phase).toBe('hidden')
			expect(document.body.style.overflow).not.toBe('hidden')
			expect(document.querySelector('.modal-backdrop')).toBeNull()
			expect(events).toEqual([])
			expect(createModal(fixture.element)).not.toBe(modal)
		} finally {
			engine.destroy()
			fixture.element.remove()
		}
	})
})
