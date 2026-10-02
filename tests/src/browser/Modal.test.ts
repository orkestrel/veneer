import type { OracleStep } from '../../setupBrowser.js'
import { requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { createEngine, createModal } from '../../../src/browser/factories.js'
import { readDepartures } from '../../setup.js'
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
						else if (method === 'dispose') modal.destroy()
					},
				},
				steps,
			)
			expect(compareTranscripts(expected, actual, [])).toEqual({ differences: [], unused: [] })
			for (const instrument of [
				'class',
				'style',
				'aria-modal',
				'focus',
				'added[0]',
				'events[0].name',
			]) {
				const checkpoint = requireValue(actual[0])
				const reading = requireValue(
					checkpoint.readings.find((candidate) => candidate.property.includes(instrument)),
				)
				const control = [
					{
						...checkpoint,
						readings: checkpoint.readings.map((candidate) =>
							candidate === reading ? { ...candidate, value: 'incorrect' } : candidate,
						),
					},
					...actual.slice(1),
				]
				expect(compareTranscripts(expected, control, []).differences.length).toBeGreaterThan(0)
			}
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
		'fixed and sticky',
		'destroy opening',
		'trap',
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
		if (scenario === 'Escape refused') {
			fixture.element.setAttribute('data-bs-keyboard', 'false')
			fixture.element.setAttribute('data-bs-backdrop', 'static')
		}
		if (scenario === 'overflow')
			requireValue(fixture.element.querySelector('.modal-content')).append(
				build('div', { attributes: { style: 'height:2000px' } }),
			)
		if (scenario === 'overlap')
			requireValue(fixture.element.querySelector('.modal-content')).append(next)
		const style = build('style', {
			text:
				scenario === 'destroy opening'
					? '.modal-backdrop{transition-duration:1s!important}'
					: // The overlap case races the first modal's fade-out against the second backdrop's fade-in, so it runs without transitions.
						scenario === 'transition none' || scenario === 'overlap'
						? '.modal,.modal-dialog,.modal-backdrop{transition:none!important}'
						: '',
		})
		const navbar = build('nav', {
			classes: 'fixed-top',
			attributes: { style: 'width:100%;padding-right:7px' },
			text: 'Navigation',
		})
		const sticky = build('div', {
			classes: 'sticky-top',
			attributes: { style: 'width:100%;padding-right:5px;margin-right:3px' },
			text: 'Sticky',
		})
		const steps: OracleStep[] = [
			{
				action: 'call',
				selector: '#modal',
				method: 'open',
				...(scenario === 'show veto' || scenario === 'destroy opening'
					? {}
					: { until: 'shown.bs.modal' }),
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
		if (scenario === 'trap') steps.push({ action: 'focus', selector: '#opener' })
		if (scenario === 'overflow')
			steps.push({ action: 'call', selector: '#modal', method: 'update' })
		if (scenario === 'overlap')
			steps.push(
				{ action: 'click', selector: '#next', until: 'shown.bs.modal' },
				{ action: 'call', selector: '#sibling', method: 'hide', until: 'hidden.bs.modal' },
			)
		else if (scenario === 'destroy opening')
			steps.push({ action: 'call', selector: '#modal', method: 'dispose' })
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
				style.outerHTML +
				(scenario === 'fixed and sticky' ? navbar.outerHTML + sticky.outerHTML : ''),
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
						if (method === 'update') {
							if (element.scrollHeight <= oracle.document.documentElement.clientHeight)
								throw new Error('Oracle fixture must overflow')
							return oracle.call(element, 'handleUpdate')
						}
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
			).then((checkpoints) =>
				checkpoints.map((checkpoint) => ({
					...checkpoint,
					label: `modal:${scenario}:${checkpoint.label}`,
				})),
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
			if (scenario === 'fixed and sticky') document.body.append(navbar, sticky)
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
							else if (method === 'dispose') modal.destroy()
							else if (method === 'update') {
								if (element.scrollHeight <= document.documentElement.clientHeight)
									throw new Error('Engine fixture must overflow')
								modal.update()
							} else if (method === 'settle')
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
				).then((checkpoints) =>
					checkpoints.map((checkpoint) => ({
						...checkpoint,
						label: `modal:${scenario}:${checkpoint.label}`,
					})),
				)

				const departures = readDepartures(
					`### Engine departures

| Scenario | Path | Bootstrap | Engine | Reason | Proof |
| --- | --- | --- | --- | --- | --- |
| modal:overlap:2:click | $::writes[1].data-bs-overflow.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[1].data-bs-overflow.after | hidden | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[2].data-bs-padding-right.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[2].data-bs-padding-right.after | 0px | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[3].class.before | ["modal-open"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[3].class.after | ["modal-open"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[4]::writes[4].added[0] | {"parent":"$","tag":"div","classes":["fade","modal-backdrop","show"]} | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[4]::writes[5].class.before | ["fade","modal-backdrop"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[4]::writes[5].class.after | ["fade","modal-backdrop","show"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[6].style.before | [["display","block",""]] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[6].style.after | [["display","none",""]] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[7].aria-hidden.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[7].aria-hidden.after | true | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[8].aria-modal.before | true | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[8].aria-modal.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[9].role.before | dialog | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[9].role.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[3]::writes[10].class.before | ["fade","modal-backdrop","show"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[3]::writes[10].class.after | ["fade","modal-backdrop"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[11].style.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[11].style.after | [["display","block",""]] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[12].aria-hidden.before | true | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[12].aria-hidden.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[13].aria-modal.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[13].aria-modal.after | true | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[14].role.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[14].role.after | dialog | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[15].class.before | ["fade","modal"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[15].class.after | ["fade","modal","show"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[3]::writes[16].removed[0] | {"parent":"$","tag":"div","classes":["fade","modal-backdrop"]} | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[17].class.before | ["modal-open"] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[17].class.after | [] | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[18].data-bs-overflow.before | hidden | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[18].data-bs-overflow.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[19].data-bs-padding-right.before | 0px | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[19].data-bs-padding-right.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[1].class.before | <absent> | ["modal-open"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[1].class.after | <absent> | ["modal-open"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[4]::writes[2].added[0] | <absent> | {"parent":"$","tag":"div","classes":["fade","modal-backdrop","show"]} | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[4]::writes[3].class.before | <absent> | ["fade","modal-backdrop"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[4]::writes[3].class.after | <absent> | ["fade","modal-backdrop","show"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[4].style.before | <absent> | [["display","block",""]] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[4].style.after | <absent> | [["display","none",""]] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[5].aria-hidden.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[5].aria-hidden.after | <absent> | true | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[6].aria-modal.before | <absent> | true | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[6].aria-modal.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[7].role.before | <absent> | dialog | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[1]::writes[7].role.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[3]::writes[8].class.before | <absent> | ["fade","modal-backdrop","show"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[3]::writes[8].class.after | <absent> | ["fade","modal-backdrop"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[3]::writes[9].removed[0] | <absent> | {"parent":"$","tag":"div","classes":["fade","modal-backdrop"]} | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[10].style.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[10].style.after | <absent> | [["display","block",""]] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[11].aria-hidden.before | <absent> | true | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[11].aria-hidden.after | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[12].aria-modal.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[12].aria-modal.after | <absent> | true | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[13].role.before | <absent> | <absent> | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[13].role.after | <absent> | dialog | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[14].class.before | <absent> | ["fade","modal"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $/div[2]::writes[14].class.after | <absent> | ["fade","modal","show"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[15].class.before | <absent> | ["modal-open"] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:overlap:2:click | $::writes[15].class.after | <absent> | [] | Without transitions the shared overlapping lock skips repeated saves and the hide and show writes settle in one order. | Modal.test.ts: matches Bootstrap for overlap |
| modal:destroy opening:2:call | $::class | ["modal-open"] | [] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::style | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]] | [] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::writes[1].style.before | <absent> | [["overflow-x","hidden",""],["overflow-y","hidden",""],["padding-right","0px",""]] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::writes[1].style.after | <absent> | [["padding-right","0px",""]] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::writes[2].style.before | <absent> | [["padding-right","0px",""]] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::writes[2].style.after | <absent> | [] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::writes[3].class.before | <absent> | ["fade","modal"] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::writes[3].class.after | <absent> | ["fade","modal"] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::writes[4].style.before | <absent> | <absent> | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::writes[4].style.after | <absent> | [["display","none",""]] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::writes[5].aria-hidden.before | <absent> | true | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::writes[5].aria-hidden.after | <absent> | true | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::writes[6].class.before | <absent> | ["modal-open"] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $::writes[6].class.after | <absent> | [] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |
| modal:destroy opening:2:call | $/div[1]::style | <absent> | [["display","none",""]] | Teardown aborts completion and releases owned state. | Modal.test.ts: matches Bootstrap for destroy opening |`,
					'Engine departures',
				).filter((row) => row.scenario.startsWith(`modal:${scenario}:`))
				expect(compareTranscripts(expected, actual, departures)).toEqual({
					differences: [],
					unused: [],
				})
				for (const row of departures) {
					expect(
						compareTranscripts(
							expected,
							actual,
							departures.filter((candidate) => candidate !== row),
						).differences.length,
					).toBeGreaterThan(0)
					expect(
						compareTranscripts(
							expected,
							actual,
							departures.map((candidate) =>
								candidate === row ? { ...candidate, engine: 'incorrect' } : candidate,
							),
						).differences.length,
					).toBeGreaterThan(0)
				}
				expect(
					compareTranscripts(
						actual,
						expected,
						departures.map((row) => ({ ...row, bootstrap: row.engine, engine: row.bootstrap })),
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				engine.destroy()
				opener.remove()
				fixture.element.remove()
				sibling.element.remove()
				style.remove()
				navbar.remove()
				sticky.remove()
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
			await waitForDelay(550)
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
