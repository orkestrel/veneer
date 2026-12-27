import type { VeneerWizardEventMap, VeneerWizardNotice } from '@src/browser'
import { createForm } from '@orkestrel/form'
import {
	VENEER_WIZARD_EVENTS,
	VeneerRegistry,
	VeneerWizard,
	createVeneerCombobox,
	createVeneerForm,
	createVeneerWizard,
	createVeneerWizardPlugin,
} from '@src/browser'
import { createRecorder, requireValue } from '@orkestrel/test'
import { build, pressKeys, readAccessibilityNode, render } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { createPortFormDocument, findBookingParts, readWizard } from '../../setupBrowser.js'

// Three steps: a text field with a rule, a set of radios beside a field no check reads, and a check.
const FIXTURE = `
	<form id="booking" data-vn-wizard>
		<ol data-vn-wizard-markers>
			<li><button type="button">Parcel</button></li>
			<li><button type="button">Pickup</button></li>
			<li><button type="button">Terms</button></li>
		</ol>
		<p role="status" data-vn-wizard-status>Authored line</p>
		<fieldset name="parcel" data-vn-wizard-step>
			<legend>Parcel</legend>
			<input name="weight" aria-label="Weight" inputmode="numeric" pattern="[0-9]+" value="120" required>
			<input name="goods" aria-label="Goods" value="Tiles" required>
			<button type="button" commandfor="booking" command="--next">Next</button>
		</fieldset>
		<fieldset name="pickup" data-vn-wizard-step>
			<legend>Pickup</legend>
			<input type="radio" name="slot" value="morning" aria-label="Morning" required>
			<input type="radio" name="slot" value="evening" aria-label="Evening" required>
			<input name="dock" aria-label="Dock" required disabled>
			<button type="button" commandfor="booking" command="--previous">Back</button>
			<button type="button" commandfor="booking" command="--next">Next</button>
		</fieldset>
		<fieldset name="terms" data-vn-wizard-step>
			<legend>Terms</legend>
			<input type="checkbox" name="accepted" aria-label="Accepted" required>
			<button type="button" commandfor="booking" command="--previous">Back</button>
			<button type="submit">Book</button>
		</fieldset>
	</form>
`

describe('VeneerWizard', () => {
	it('exposes the hold that teardown releases, and keeps it after destruction', () => {
		const root = render(FIXTURE)
		const { form: host } = findBookingParts(root)
		const wizard = createVeneerWizard(host)
		const { hold } = wizard
		try {
			hold.attributes.acquire(host, 'data-export-proof')
			host.setAttribute('data-export-proof', 'held')
			wizard.destroy()
			expect(wizard.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('shows the first step alone, says it, and marks it as the current step without taking the focus', () => {
		const root = render(FIXTURE)
		const { form, parcel } = findBookingParts(root)
		const wizard = createVeneerWizard(form)
		try {
			expect([wizard.element, wizard.step, wizard.destroyed]).toStrictEqual([form, parcel, false])
			expect(readWizard(form)).toStrictEqual({
				shown: ['parcel'],
				line: 'Step 1 of 3: Parcel',
				current: 0,
				open: [],
			})
			expect(form.contains(document.activeElement)).toBe(false)
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('moves forward from a Next button and back from a Back button and a finished marker, and gives the focus to the heading of each step', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, morning } = findBookingParts(root)
		const moves = createRecorder<readonly [VeneerWizardEventMap['change']]>()
		const wizard = createVeneerWizard(form, {
			on: { show: moves.handler, change: moves.handler },
		})
		try {
			await userEvent.click(requireValue(parcel.querySelector('button')))
			expect(readWizard(form)).toStrictEqual({
				shown: ['pickup'],
				line: 'Step 2 of 3: Pickup',
				current: 1,
				open: ['Parcel Completed'],
			})
			expect(document.activeElement).toBe(pickup.querySelector('legend'))
			morning.checked = true
			await userEvent.click(requireValue(pickup.querySelector('[command="--next"]')))
			expect(readWizard(form)).toStrictEqual({
				shown: ['terms'],
				line: 'Step 3 of 3: Terms',
				current: 2,
				open: ['Parcel Completed', 'Pickup Completed'],
			})
			await userEvent.click(requireValue(terms.querySelector('[command="--previous"]')))
			expect([wizard.step, document.activeElement]).toStrictEqual([
				pickup,
				pickup.querySelector('legend'),
			])
			const marker = requireValue(form.querySelector('li button'))
			expect((await readAccessibilityNode(marker)).name).toBe('Parcel Completed')
			await userEvent.click(marker)
			expect(readWizard(form)).toStrictEqual({
				shown: ['parcel'],
				line: 'Step 1 of 3: Parcel',
				current: 0,
				open: [],
			})
			expect([morning.checked, document.activeElement]).toStrictEqual([
				true,
				parcel.querySelector('legend'),
			])
			expect(
				moves.calls.map(([{ type, cancelable, detail }]) => [
					type,
					cancelable,
					detail.from.name,
					detail.to.name,
				]),
			).toStrictEqual([
				['show.vn.wizard', true, 'parcel', 'pickup'],
				['change.vn.wizard', false, 'parcel', 'pickup'],
				['show.vn.wizard', true, 'pickup', 'terms'],
				['change.vn.wizard', false, 'pickup', 'terms'],
				['show.vn.wizard', true, 'terms', 'pickup'],
				['change.vn.wizard', false, 'terms', 'pickup'],
				['show.vn.wizard', true, 'pickup', 'parcel'],
				['change.vn.wizard', false, 'pickup', 'parcel'],
			])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('refuses a move from a step with a refused field, focuses the first, counts a set of radios as one, and reports no move', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, weight, morning } = findBookingParts(root)
		const goods = requireValue(form.querySelector<HTMLInputElement>('[name="goods"]'))
		const events = createRecorder<readonly [Event]>()
		const refusals = createRecorder<readonly [Event]>()
		const wizard = createVeneerWizard(form, {
			on: { show: events.handler, change: events.handler },
		})
		form.addEventListener('invalid', refusals.handler, true)
		try {
			weight.value = 'heavy'
			goods.value = ''
			const next = requireValue(parcel.querySelector('button'))
			await userEvent.click(next)
			expect([wizard.step, document.activeElement, events.count]).toStrictEqual([parcel, weight, 0])
			expect(form.querySelector('[role="status"]')?.textContent).toBe(
				'Parcel: 2 fields need attention.',
			)
			expect(refusals.calls.map(([{ target }]) => target)).toStrictEqual([weight, goods])
			expect(parcel.classList.contains('was-validated')).toBe(true)
			weight.value = '120'
			goods.value = 'Tiles'
			await userEvent.click(next)
			expect([wizard.step, parcel.classList.contains('was-validated')]).toStrictEqual([
				pickup,
				false,
			])
			await userEvent.click(requireValue(pickup.querySelector('[command="--next"]')))
			expect([wizard.step, document.activeElement]).toStrictEqual([pickup, morning])
			expect(form.querySelector('[role="status"]')?.textContent).toBe(
				'Pickup: 1 field needs attention.',
			)
			await userEvent.click(requireValue(pickup.querySelector('[command="--previous"]')))
			expect([wizard.step, pickup.classList.contains('was-validated')]).toStrictEqual([
				parcel,
				false,
			])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('moves forward on Enter in a field before the last step, and submits the whole form one time on the last', async () => {
		const root = render(FIXTURE)
		const { form, pickup, terms, weight, morning, accepted } = findBookingParts(root)
		const submits =
			createRecorder<readonly [ReadonlyArray<readonly [string, FormDataEntryValue]>]>()
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler([...new FormData(form)])
		})
		const wizard = createVeneerWizard(form)
		try {
			weight.focus()
			await pressKeys('{Enter}')
			expect([wizard.step, submits.count]).toStrictEqual([pickup, 0])
			morning.focus()
			await pressKeys('{Enter}')
			expect([wizard.step, document.activeElement, submits.count]).toStrictEqual([
				pickup,
				morning,
				0,
			])
			morning.checked = true
			await pressKeys('{Enter}')
			expect(wizard.step).toBe(terms)
			const book = requireValue(terms.querySelector('[type="submit"]'))
			await userEvent.click(book)
			expect([submits.count, document.activeElement]).toStrictEqual([0, accepted])
			expect(form.querySelector('[role="status"]')?.textContent).toBe(
				'Terms: 1 field needs attention.',
			)
			accepted.checked = true
			await userEvent.dblClick(book)
			expect(submits.calls).toStrictEqual([
				[
					[
						['weight', '120'],
						['goods', 'Tiles'],
						['slot', 'morning'],
						['accepted', 'on'],
					],
				],
			])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('lets a submit button with formnovalidate submit any step as it stands', async () => {
		const root = render(FIXTURE)
		const { form, parcel, weight } = findBookingParts(root)
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const save = document.createElement('button')
		save.formNoValidate = true
		save.textContent = 'Save'
		parcel.append(save)
		const wizard = createVeneerWizard(form)
		try {
			weight.value = ''
			await userEvent.click(save)
			expect([submits.count, wizard.step]).toStrictEqual([1, parcel])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('moves forward on a press of a submit button outside the form, and submits from the last step alone', async () => {
		const root = render(`${FIXTURE}<button form="booking">Send</button><button>Search</button>`)
		const { form, parcel, pickup, terms, weight, morning, accepted } = findBookingParts(root)
		const [send, search] = Array.from(root.querySelectorAll<HTMLElement>(':scope > button'))
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const wizard = createVeneerWizard(form)
		try {
			await userEvent.click(requireValue(search))
			expect(wizard.step).toBe(parcel)
			weight.value = ''
			await userEvent.click(requireValue(send))
			expect([wizard.step, document.activeElement, submits.count]).toStrictEqual([
				parcel,
				weight,
				0,
			])
			weight.value = '120'
			await userEvent.click(requireValue(send))
			expect([wizard.step, submits.count]).toStrictEqual([pickup, 0])
			morning.checked = true
			await userEvent.click(requireValue(send))
			expect([wizard.step, submits.count]).toStrictEqual([terms, 0])
			accepted.checked = true
			await userEvent.click(requireValue(send))
			expect(submits.count).toBe(1)
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('leaves a submit button in the form that names another form to that form', async () => {
		const root = render(`${FIXTURE}<form id="search"></form>`)
		const { form, parcel } = findBookingParts(root)
		const search = requireValue(root.querySelector<HTMLFormElement>('#search'))
		parcel.append(build('button', { attributes: { form: 'search' }, text: 'Search' }))
		const submits = createRecorder<readonly [Event]>()
		search.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const wizard = createVeneerWizard(form)
		try {
			await userEvent.click(requireValue(parcel.querySelector('[form]')))
			expect([wizard.step, submits.count]).toStrictEqual([parcel, 1])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('submits nothing on a press of a finished marker without a type whose move is prevented', async () => {
		const root = render(FIXTURE)
		const { form, pickup } = findBookingParts(root)
		const [marker] = Array.from(form.querySelectorAll('li button'))
		requireValue(marker).removeAttribute('type')
		const events = createRecorder<readonly [string]>()
		const wizard = createVeneerWizard(form)
		try {
			wizard.show(pickup)
			// An open answer of the step would stop the browser's submit before its event.
			form.noValidate = true
			for (const name of [VENEER_WIZARD_EVENTS.show, 'submit'])
				form.addEventListener(name, (event) => {
					event.preventDefault()
					events.handler(event.type)
				})
			await userEvent.click(requireValue(marker))
			expect([wizard.step, events.calls]).toStrictEqual([pickup, [[VENEER_WIZARD_EVENTS.show]]])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('moves forward by Enter in a field beside finished markers without a type, and restores them at destruction', async () => {
		const root = render(FIXTURE)
		const { form, pickup, terms, morning } = findBookingParts(root)
		const markers = Array.from(form.querySelectorAll('li button'))
		for (const marker of markers) marker.removeAttribute('type')
		const wizard = createVeneerWizard(form)
		try {
			wizard.show(pickup)
			morning.checked = true
			morning.focus()
			await userEvent.keyboard('{Enter}')
			expect(wizard.step).toBe(terms)
			wizard.destroy()
			expect(markers.filter((marker) => marker.hasAttribute('type'))).toStrictEqual([])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('shows the step whose field a submit refuses after a later answer invalidated it', async () => {
		const root = render(FIXTURE)
		const { form, parcel, terms, weight, morning, accepted } = findBookingParts(root)
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', submits.handler)
		const wizard = createVeneerWizard(form)
		try {
			morning.checked = true
			expect([wizard.show(terms), wizard.step]).toStrictEqual([true, terms])
			accepted.checked = true
			weight.setCustomValidity('The carrier takes 100 kg.')
			await userEvent.click(requireValue(terms.querySelector('[type="submit"]')))
			expect([wizard.step, document.activeElement, submits.count]).toStrictEqual([
				parcel,
				weight,
				0,
			])
			expect(form.querySelector('[role="status"]')?.textContent).toBe(
				'Parcel: 1 field needs attention.',
			)
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('stops a jump forward at the first step with a refused field, and answers a step of another form with false', () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, weight } = findBookingParts(root)
		const wizard = createVeneerWizard(form)
		try {
			expect([wizard.show(terms), wizard.step]).toStrictEqual([false, pickup])
			expect([
				form.querySelector('[role="status"]')?.textContent,
				pickup.classList.contains('was-validated'),
			]).toStrictEqual(['Step 2 of 3: Pickup', false])
			expect([wizard.show(pickup), wizard.show(parcel), wizard.step]).toStrictEqual([
				true,
				true,
				parcel,
			])
			weight.value = ''
			expect([wizard.show(terms), wizard.step, document.activeElement]).toStrictEqual([
				false,
				parcel,
				weight,
			])
			expect(wizard.show(document.createElement('fieldset'))).toBe(false)
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('keeps the step when a show handler prevents it, and lets a handler show another step or destroy the wizard', () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, morning } = findBookingParts(root)
		morning.checked = true
		const changes = createRecorder<readonly [Event]>()
		const wizard = createVeneerWizard(form, { on: { change: changes.handler } })
		try {
			form.addEventListener(VENEER_WIZARD_EVENTS.show, (event) => event.preventDefault(), {
				once: true,
			})
			expect([wizard.show(pickup), wizard.step, changes.count]).toStrictEqual([false, parcel, 0])
			form.addEventListener(VENEER_WIZARD_EVENTS.show, () => wizard.show(terms), { once: true })
			expect([wizard.show(pickup), wizard.step, changes.count]).toStrictEqual([false, terms, 1])
			form.addEventListener(VENEER_WIZARD_EVENTS.show, () => wizard.destroy(), { once: true })
			expect([wizard.show(parcel), wizard.step, changes.count]).toStrictEqual([false, terms, 1])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('touches the refused fields of a live form document, whose own feedback shows, and checks no field of another step', async () => {
		const root = render(`
			<form id="order" data-vn-wizard>
				<fieldset data-vn-wizard-step><legend>Load</legend>
					<input name="weight" type="number"><input name="note" required>
					<button type="button" commandfor="order" command="--next">Next</button>
				</fieldset>
				<fieldset data-vn-wizard-step><legend>Route</legend>
					<input name="city"><button type="submit">Book</button>
				</fieldset>
			</form>
		`)
		const form = requireValue(root.querySelector('form'))
		const [load, route] = form.querySelectorAll('fieldset')
		const weight = requireValue(form.querySelector<HTMLInputElement>('[name="weight"]'))
		const city = requireValue(form.querySelector<HTMLInputElement>('[name="city"]'))
		const model = createForm({
			fields: [
				{ name: 'weight', control: 'number', rule: { required: true, maximum: 900 } },
				{ name: 'city', control: 'text', rule: { required: true } },
			],
		})
		const wizard = createVeneerWizard(form)
		// The form document can join after the wizard, because each move looks it up.
		const adapter = createVeneerForm(form, model, { guarded: false })
		const next = requireValue(load?.querySelector('button'))
		try {
			model.fill('weight', 1200)
			await userEvent.click(next)
			expect([wizard.step, document.activeElement, weight.matches('.is-invalid')]).toStrictEqual([
				load,
				weight,
				true,
			])
			// The note stands outside the document, so the step takes the native marks for it.
			expect(load?.classList.contains('was-validated')).toBe(true)
			requireValue(form.querySelector<HTMLInputElement>('[name="note"]')).value = 'Fragile'
			model.fill('weight', 1000)
			await userEvent.click(next)
			expect([wizard.step, load?.classList.contains('was-validated')]).toStrictEqual([load, false])
			model.fill('weight', 120)
			await userEvent.click(next)
			expect([wizard.step, city.matches('.is-invalid'), model.touched.has('city')]).toStrictEqual([
				route,
				false,
				false,
			])
			await userEvent.click(requireValue(route?.querySelector('button')))
			expect([wizard.step, document.activeElement, city.matches('.is-invalid')]).toStrictEqual([
				route,
				city,
				true,
			])
		} finally {
			wizard.destroy()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('gives the focus to the text field of a combobox whose select a check refuses', () => {
		const root = render(`
			<form data-vn-wizard>
				<fieldset data-vn-wizard-step><legend>Lane</legend>
					<div data-vn-combobox>
						<label for="wizard-port">Port</label>
						<select id="wizard-port" name="port" required><option value=""></option><option value="OSL">Oslo</option></select>
						<input type="text" aria-label="Port" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="wizard-ports" autocomplete="off" hidden>
						<div popover="manual"><div id="wizard-ports" role="listbox" aria-label="Ports"></div><p data-vn-empty hidden>None</p></div>
					</div>
				</fieldset>
				<fieldset data-vn-wizard-step><legend>Date</legend></fieldset>
			</form>
		`)
		const form = requireValue(root.querySelector('form'))
		const combobox = createVeneerCombobox(
			requireValue(root.querySelector<HTMLElement>('[data-vn-combobox]')),
		)
		const wizard = createVeneerWizard(form)
		try {
			expect(wizard.show(requireValue(form.querySelectorAll('fieldset')[1]))).toBe(false)
			expect(document.activeElement).toBe(combobox.input)
		} finally {
			wizard.destroy()
			combobox.destroy()
			root.remove()
		}
	})

	it.each(['bare', 'bound'] as const)(
		'counts a combobox with text that names no option as one field and marks no other field, %s',
		async (kind) => {
			const root = render(`
				<form id="ports" data-vn-wizard>
					<p role="status" data-vn-wizard-status></p>
					<fieldset name="route" data-vn-wizard-step>
						<legend>Route</legend>
						<div data-vn-combobox>
							<select name="port" aria-label="Port" required><option value=""></option><option value="gdansk">Gdansk</option></select>
							<input type="text" aria-label="Port" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ports-list" autocomplete="off" hidden>
							<div popover="manual"><div id="ports-list" role="listbox" aria-label="Ports"></div><p data-vn-empty hidden>None</p></div>
						</div>
						<input name="note" aria-label="Note">
					</fieldset>
					<fieldset name="review" data-vn-wizard-step><legend>Review</legend></fieldset>
				</form>`)
			const form = requireValue(root.querySelector('form'))
			const model = createPortFormDocument()
			const adapter = kind === 'bound' ? createVeneerForm(form, model) : undefined
			const combobox = createVeneerCombobox(requireValue(root.querySelector('div')))
			const wizard = createVeneerWizard(form)
			try {
				const input = requireValue(root.querySelector<HTMLInputElement>('[data-vn-combobox] input'))
				input.focus()
				await userEvent.keyboard('Ri{Escape}{Tab}')
				// Control: the browser refuses both controls of the combobox.
				expect([...form.elements].filter((control) => control.matches(':invalid'))).toHaveLength(3)
				wizard.show(requireValue(root.querySelector<HTMLFieldSetElement>('[name="review"]')))
				expect(root.querySelector('[role="status"]')?.textContent).toBe(
					'Route: 1 field needs attention.',
				)
				expect(document.activeElement).toBe(input)
				expect(wizard.step.classList.contains('was-validated')).toBe(kind === 'bare')
			} finally {
				wizard.destroy()
				combobox.destroy()
				adapter?.destroy()
				model.destroy()
				root.remove()
			}
		},
	)

	it('takes every sentence and the word of a finished marker from describe', () => {
		const root = render(FIXTURE)
		const { form, pickup, terms } = findBookingParts(root)
		const notices = createRecorder<readonly [VeneerWizardNotice]>()
		const wizard = createVeneerWizard(form, {
			describe: (notice) => {
				notices.handler(notice)
				return `${notice.reason} ${notice.label}`
			},
		})
		try {
			wizard.show(pickup)
			expect(readWizard(form)).toMatchObject({
				line: 'step Pickup',
				open: ['Parcel completed Parcel'],
			})
			wizard.show(terms)
			expect(form.querySelector('[role="status"]')?.textContent).toBe('refusal Pickup')
			expect(notices.calls.at(-1)).toStrictEqual([
				{ reason: 'refusal', label: 'Pickup', position: 2, total: 3, refused: 1 },
			])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('runs without markers and without a status line', () => {
		const root = render(FIXTURE)
		const { form, pickup } = findBookingParts(root)
		form.querySelector('ol')?.remove()
		form.querySelector('p')?.remove()
		const wizard = createVeneerWizard(form)
		try {
			expect([wizard.show(pickup), wizard.step]).toStrictEqual([true, pickup])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it.each([
		['a form without a step', '[data-vn-wizard-step]', 'removeAttribute', 'data-vn-wizard-step'],
		['a step without a legend', 'legend', 'remove', ''],
		['a count of markers that differs from the steps', 'li:last-child', 'remove', ''],
		['a marker without a button', 'li:last-child button', 'remove', ''],
	] as const)(
		'refuses %s with WIZARD_ANATOMY, and changes nothing',
		(_name, part, change, name) => {
			const root = render(FIXTURE)
			const { form } = findBookingParts(root)
			for (const element of form.querySelectorAll(part)) element[change](name)
			const authored = root.innerHTML
			try {
				expect(() => createVeneerWizard(form)).toThrow(
					expect.objectContaining({ code: 'WIZARD_ANATOMY' }),
				)
				expect(root.innerHTML).toBe(authored)
			} finally {
				root.remove()
			}
		},
	)

	it('refuses a step that is no fieldset and a host that is no form with WIZARD_ANATOMY', () => {
		const root = render(
			'<form data-vn-wizard><div data-vn-wizard-step><legend>Parcel</legend></div></form><div data-vn-wizard></div>',
		)
		const registry = new VeneerRegistry(document)
		try {
			for (const host of root.querySelectorAll<HTMLElement>('[data-vn-wizard]'))
				expect(() => createVeneerWizardPlugin().create(host, registry)).toThrow(
					expect.objectContaining({ code: 'WIZARD_ANATOMY' }),
				)
		} finally {
			root.remove()
		}
	})

	it('returns the form to its authored markup at destroy, keeps the answers, and answers nothing after it', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, morning } = findBookingParts(root)
		const authored = root.innerHTML
		const wizard = createVeneerWizard(form)
		try {
			morning.checked = true
			wizard.show(terms)
			wizard.show(pickup)
			wizard.destroy()
			wizard.destroy()
			expect([wizard.destroyed, root.innerHTML, morning.checked]).toStrictEqual([
				true,
				authored,
				true,
			])
			expect([wizard.show(parcel), wizard.step]).toStrictEqual([false, pickup])
			await userEvent.click(requireValue(parcel.querySelector('button')))
			expect(root.innerHTML).toBe(authored)
			const next = createVeneerWizard(form)
			expect(next).toBeInstanceOf(VeneerWizard)
			expect([next === wizard, next.step]).toStrictEqual([false, parcel])
			next.destroy()
		} finally {
			root.remove()
		}
	})

	it('answers true for a step that a show handler showed itself, and false for one it moved away from', () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup } = findBookingParts(root)
		const wizard = createVeneerWizard(form)
		try {
			form.addEventListener('show.vn.wizard', () => wizard.show(pickup), { once: true })
			expect([wizard.show(pickup), wizard.step]).toStrictEqual([true, pickup])
			form.addEventListener('show.vn.wizard', (event) => event.preventDefault(), { once: true })
			expect([wizard.show(parcel), wizard.step]).toStrictEqual([false, pickup])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('reports the step that stands alone, whichever listener moved, and answers for the step it shows', () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, morning } = findBookingParts(root)
		const weight = requireValue(form.querySelector<HTMLInputElement>('[name="weight"]'))
		const wizard = createVeneerWizard(form)
		const changes = createRecorder<readonly [Event]>()
		form.addEventListener('change.vn.wizard', changes.handler)
		try {
			morning.checked = true
			// A listener of the focus moves on.
			requireValue(pickup.querySelector('legend')).addEventListener(
				'focus',
				() => wizard.show(terms),
				{ once: true },
			)
			expect([wizard.show(pickup), wizard.step, changes.count]).toStrictEqual([false, terms, 1])
			// A listener of the move goes away and back.
			form.addEventListener(
				'show.vn.wizard',
				() => {
					wizard.show(parcel)
					wizard.show(terms)
				},
				{ once: true },
			)
			expect([wizard.show(pickup), wizard.step]).toStrictEqual([false, terms])
			// A listener of the refusal repairs the field and shows the step.
			wizard.show(parcel)
			weight.value = ''
			weight.addEventListener(
				'invalid',
				() => {
					weight.value = '120'
					wizard.show(pickup)
				},
				{ once: true },
			)
			expect([wizard.show(pickup), wizard.step]).toStrictEqual([true, pickup])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})
})
