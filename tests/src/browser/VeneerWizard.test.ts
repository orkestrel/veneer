import type { MatrixCase } from '@orkestrel/test'
import type { VeneerWizardEventMap, VeneerWizardNotice } from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import {
	VENEER_WIZARD_EVENTS,
	VeneerRegistry,
	VeneerWizard,
	createVeneerAutocomplete,
	createVeneerCalendar,
	createVeneerCombobox,
	createVeneerConfirm,
	createVeneerForm,
	createVeneerWizard,
	createVeneerWizardPlugin,
} from '@src/browser'
import {
	createRecorder,
	filterMatrixRows,
	parseMatrix,
	requireValue,
	scanMatrixCases,
	waitForDelay,
} from '@orkestrel/test'
import {
	adoptSheet,
	build,
	createKeyboardEvent,
	pressKeys,
	readAccessibilityNode,
	readStyle,
	render,
	walkFocus,
} from '@orkestrel/test/browser'
import bootstrap from '../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../dist/src/styles/index.css?raw'
import wizardMatrix from '../../fixtures/matrices/wizard.md?raw'
import { describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import {
	createPortFormDocument,
	findBookingParts,
	findCalendarDay,
	readWizard,
	recordWindowErrors,
} from '../../setupBrowser.js'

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
			const written = 'fieldset[hidden], [aria-current]'
			expect(host.querySelectorAll(written)).toHaveLength(3)
			wizard.destroy()
			expect(wizard.hold).toBe(hold)
			expect(host.hasAttribute('data-export-proof')).toBe(false)
			expect(host.querySelectorAll(written)).toHaveLength(0)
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
		const seats: unknown[] = []
		for (const name of Object.values(VENEER_WIZARD_EVENTS))
			form.addEventListener(name, () =>
				seats.push([name, wizard.step.name, document.activeElement?.localName]),
			)
		try {
			await userEvent.click(requireValue(parcel.querySelector('button')))
			expect(seats).toStrictEqual([
				['show.vn.wizard', 'parcel', 'button'],
				['change.vn.wizard', 'pickup', 'legend'],
			])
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
		const adapter = createVeneerForm(form, { document: model, guarded: false })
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
			const adapter = kind === 'bound' ? createVeneerForm(form, { document: model }) : undefined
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

	it('returns to the first step on form reset through show and change, clears refusal marks on every step, and restores the status line', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, weight, morning } = findBookingParts(root)
		const goods = requireValue(form.querySelector<HTMLInputElement>('[name="goods"]'))
		const events = createRecorder<readonly [string, string, string]>()
		const refused = new Set<HTMLElement>()
		const wizard = createVeneerWizard(form, {
			refuse: (step) => [...refused].filter((element) => step.contains(element)),
			on: {
				show: ({ detail }) => events.handler('show', detail.from.name, detail.to.name),
				change: ({ detail }) => events.handler('change', detail.from.name, detail.to.name),
			},
		})
		try {
			// Refuse on step 1 with a page-refused control, then reset on step 1: no move proposed, marks cleared, status says step 1.
			refused.add(goods)
			expect(wizard.show(pickup)).toBe(false)
			expect([goods.classList.contains('is-invalid'), readWizard(form).line]).toStrictEqual([
				true,
				'Parcel: 1 field needs attention.',
			])
			events.clear()
			form.reset()
			await waitForDelay(5)
			expect([
				wizard.step,
				goods.classList.contains('is-invalid'),
				parcel.classList.contains('was-validated'),
				readWizard(form).line,
				events.calls,
			]).toStrictEqual([parcel, false, false, 'Step 1 of 3: Parcel', []])

			// Move to step 2, leave refusal marks on step 2, then reset: moves to step 1 through show and change without checking anything.
			refused.clear()
			expect(wizard.show(pickup)).toBe(true)
			expect(wizard.show(terms)).toBe(false)
			expect([pickup.classList.contains('was-validated'), readWizard(form).line]).toStrictEqual([
				true,
				'Pickup: 1 field needs attention.',
			])
			// Even an invalid step 2 moves back on reset without checking anything.
			events.clear()
			morning.focus()
			form.reset()
			await waitForDelay(5)
			expect([
				wizard.step,
				pickup.classList.contains('was-validated'),
				readWizard(form).line,
				document.activeElement,
				events.calls,
			]).toStrictEqual([
				parcel,
				false,
				'Step 1 of 3: Parcel',
				parcel.querySelector('legend'),
				[
					['show', 'pickup', 'parcel'],
					['change', 'pickup', 'parcel'],
				],
			])

			// A prevented show.vn.wizard keeps the step while still clearing refusal marks and restoring its step sentence.
			expect(wizard.show(pickup)).toBe(true)
			expect(wizard.show(terms)).toBe(false)
			weight.value = ''
			form.addEventListener(VENEER_WIZARD_EVENTS.show, (event) => event.preventDefault(), {
				once: true,
			})
			form.reset()
			await waitForDelay(5)
			expect([
				wizard.step,
				pickup.classList.contains('was-validated'),
				readWizard(form).line,
			]).toStrictEqual([pickup, false, 'Step 2 of 3: Pickup'])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('focuses the first step heading on reset only where focus stood in the form or in the hidden step', async () => {
		const root = render(
			`${FIXTURE}<button type="reset" form="booking" id="outer-reset">Reset outside</button>`,
		)
		const { form, parcel, pickup } = findBookingParts(root)
		const outer = requireValue(root.querySelector<HTMLButtonElement>('#outer-reset'))
		const inner = build('button', { attributes: { type: 'reset' }, text: 'Reset inside' })
		pickup.append(inner)
		const seats: unknown[] = []
		const wizard = createVeneerWizard(form, {
			on: { change: ({ detail }) => seats.push([detail.to, document.activeElement]) },
		})
		try {
			// Reset from a button outside the form leaves focus outside the form.
			expect(wizard.show(pickup)).toBe(true)
			await userEvent.click(outer)
			await waitForDelay(5)
			expect([wizard.step, document.activeElement]).toStrictEqual([parcel, outer])
			expect(seats).toStrictEqual([
				[pickup, pickup.querySelector('legend')],
				[parcel, outer],
			])

			// Reset from a button inside the hidden step moves focus to the first step heading.
			expect(wizard.show(pickup)).toBe(true)
			await userEvent.click(inner)
			await waitForDelay(5)
			expect([wizard.step, document.activeElement]).toStrictEqual([
				parcel,
				parcel.querySelector('legend'),
			])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('answers a reset that a live VeneerForm prevents to write its defaults and ignores a reset that the page cancels', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup } = findBookingParts(root)
		const model = createForm({
			fields: [
				{ name: 'weight', control: 'text', default: '120', rule: { required: true } },
				{ name: 'goods', control: 'text', default: 'Tiles', rule: { required: true } },
			],
		})
		const wizard = createVeneerWizard(form)
		const adapter = createVeneerForm(form, { document: model, guarded: false })
		try {
			// Live VeneerForm prevents native reset and writes its defaults: wizard returns to step 1.
			expect(wizard.show(pickup)).toBe(true)
			form.reset()
			await waitForDelay(5)
			expect(wizard.step).toBe(parcel)

			// A page listener canceling ahead of VeneerForm leaves the wizard on step 2.
			expect(wizard.show(pickup)).toBe(true)
			document.addEventListener('reset', (event) => event.preventDefault(), {
				capture: true,
				once: true,
			})
			form.reset()
			await waitForDelay(5)
			expect(wizard.step).toBe(pickup)

			// Without VeneerForm, a canceled reset leaves the wizard on step 2.
			adapter.destroy()
			form.addEventListener('reset', (event) => event.preventDefault(), { once: true })
			form.reset()
			await waitForDelay(5)
			expect(wizard.step).toBe(pickup)
		} finally {
			wizard.destroy()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('returns to the first step when a page calls form.reset() while a native or VeneerForm submit is under way', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, morning, accepted } = findBookingParts(root)
		const model = createForm({
			fields: [
				{ name: 'weight', control: 'text', default: '120', rule: { required: true } },
				{ name: 'goods', control: 'text', default: 'Tiles', rule: { required: true } },
			],
		})
		const receipts = createRecorder<readonly [AbortSignal]>()
		const wizard = createVeneerWizard(form)
		const adapter = createVeneerForm(form, {
			document: model,
			guarded: false,
			binding: {
				on: {
					submit: (receipt) => {
						receipts.handler(receipt.signal)
					},
				},
			},
		})
		try {
			// Live VeneerForm submit pending in flight: page calls form.reset() before acknowledgement.
			morning.checked = true
			accepted.checked = true
			expect(wizard.show(terms)).toBe(true)
			await userEvent.click(requireValue(terms.querySelector('[type="submit"]')))
			expect([receipts.count, model.pending !== undefined]).toStrictEqual([1, true])
			form.reset()
			await waitForDelay(5)
			expect([
				wizard.step,
				model.pending,
				receipts.calls[0]?.[0].aborted,
				morning.checked,
				accepted.checked,
			]).toStrictEqual([parcel, undefined, true, false, false])

			// Native submit handler calling form.reset() synchronously while on the last step.
			adapter.destroy()
			morning.checked = true
			accepted.checked = true
			expect(wizard.show(terms)).toBe(true)
			form.addEventListener(
				'submit',
				(event) => {
					event.preventDefault()
					form.reset()
				},
				{ once: true },
			)
			await userEvent.click(requireValue(terms.querySelector('[type="submit"]')))
			await waitForDelay(5)
			expect([wizard.step, morning.checked, accepted.checked]).toStrictEqual([parcel, false, false])
			expect(wizard.show(pickup)).toBe(true)
		} finally {
			wizard.destroy()
			adapter.destroy()
			model.destroy()
			root.remove()
		}
	})

	it('combines page refusals with native ones across move forward, jump, and submit sweep, orders by document, marks controls alone, and focuses the first Tab stop of a non-control', async () => {
		const root = render(`
			<form id="booking-cal" data-vn-wizard>
				<p role="status" data-vn-wizard-status></p>
				<fieldset name="dates" data-vn-wizard-step>
					<legend>Dates</legend>
					<div id="step-calendar" data-vn-calendar data-vn-calendar-month="2027-03"></div>
					<input name="reference" aria-label="Reference" value="NL-42" required>
					<button type="button" commandfor="booking-cal" command="--next">Next</button>
				</fieldset>
				<fieldset name="cargo" data-vn-wizard-step>
					<legend>Cargo</legend>
					<input name="weight" aria-label="Weight" value="120" required>
					<button type="button" commandfor="booking-cal" command="--next">Next</button>
				</fieldset>
				<fieldset name="confirm" data-vn-wizard-step>
					<legend>Confirm</legend>
					<button type="submit">Send</button>
				</fieldset>
			</form>
			<div id="outside-el" tabindex="0">Outside</div>
		`)
		const form = requireValue(root.querySelector('form'))
		const [dates, cargo, confirm] = form.querySelectorAll('fieldset')
		const calHost = requireValue(root.querySelector<HTMLElement>('#step-calendar'))
		const reference = requireValue(form.querySelector<HTMLInputElement>('[name="reference"]'))
		const weight = requireValue(form.querySelector<HTMLInputElement>('[name="weight"]'))
		const outside = requireValue(root.querySelector<HTMLElement>('#outside-el'))
		const calendar = createVeneerCalendar(calHost)
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const extra = new Map<HTMLFieldSetElement, readonly HTMLElement[]>()
		const wizard = createVeneerWizard(form, {
			refuse: (step) => [
				...(step === dates && calendar.value === undefined ? [calHost] : []),
				...(extra.get(step) ?? []),
			],
		})
		try {
			// Calendar alone refused on move forward: no class on calendar or step, count 1, focus lands on active day.
			await userEvent.click(requireValue(dates?.querySelector('button[command="--next"]')))
			expect([
				wizard.step,
				calHost.classList.length,
				dates?.classList.contains('was-validated'),
				form.querySelector('[role="status"]')?.textContent,
				document.activeElement,
			]).toStrictEqual([
				dates,
				0,
				false,
				'Dates: 1 field needs attention.',
				findCalendarDay(calHost, '2027-03-01'),
			])

			// Combined with a native invalid input and an outside element and a duplicate: outside dropped, duplicate counted once, ordered by document (calendar before reference).
			reference.value = ''
			extra.set(requireValue(dates), [reference, outside, reference])
			await userEvent.click(requireValue(dates?.querySelector('button[command="--next"]')))
			expect([
				wizard.step,
				form.querySelector('[role="status"]')?.textContent,
				document.activeElement,
				reference.classList.contains('is-invalid'),
				dates?.classList.contains('was-validated'),
				calHost.classList.length,
			]).toStrictEqual([
				dates,
				'Dates: 2 fields need attention.',
				findCalendarDay(calHost, '2027-03-01'),
				true,
				true,
				0,
			])

			// Page-refused valid control alone takes is-invalid, no was-validated on step, and clears when repaired.
			calendar.select('2027-03-10')
			reference.value = 'NL-42'
			extra.set(requireValue(dates), [reference])
			expect(wizard.show(requireValue(cargo))).toBe(false)
			expect([
				reference.classList.contains('is-invalid'),
				dates?.classList.contains('was-validated'),
				document.activeElement,
				form.querySelector('[role="status"]')?.textContent,
			]).toStrictEqual([true, false, reference, 'Dates: 1 field needs attention.'])

			// The mark stays through a key that the page still refuses and leaves at the first one it takes.
			await userEvent.type(reference, '7')
			expect(reference.classList.contains('is-invalid')).toBe(true)
			extra.set(requireValue(dates), [])
			await userEvent.type(reference, '8')
			expect(reference.classList.contains('is-invalid')).toBe(false)
			extra.set(requireValue(dates), [reference])
			expect(wizard.show(requireValue(cargo))).toBe(false)

			// Jump from step 1 to step 3 stops at step 2 when refuse holds step 2.
			extra.set(requireValue(dates), [outside])
			extra.set(requireValue(cargo), [weight])
			expect(wizard.show(requireValue(confirm))).toBe(false)
			expect([wizard.step, reference.classList.contains('is-invalid')]).toStrictEqual([
				cargo,
				false,
			])

			// Sweep on last step returns to step 1 when calendar was cleared again.
			extra.clear()
			expect(wizard.show(requireValue(confirm))).toBe(true)
			calendar.clear()
			await userEvent.click(requireValue(confirm?.querySelector('[type="submit"]')))
			expect([
				submits.count,
				wizard.step,
				form.querySelector('[role="status"]')?.textContent,
				document.activeElement,
			]).toStrictEqual([
				0,
				dates,
				'Dates: 1 field needs attention.',
				findCalendarDay(calHost, '2027-03-10'),
			])

			// Choosing a day lets the last step submit.
			calendar.select('2027-03-10')
			expect(wizard.show(requireValue(confirm))).toBe(true)
			await userEvent.click(requireValue(confirm?.querySelector('[type="submit"]')))
			expect(submits.count).toBe(1)
		} finally {
			wizard.destroy()
			calendar.destroy()
			root.remove()
		}
	})

	it('lets a throwing refuse handler reach the caller without changing the step or submitting, and refuses a non-function refuse option', () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, morning, accepted } = findBookingParts(root)
		const submits = createRecorder<readonly [Event]>()
		form.addEventListener('submit', (event) => {
			event.preventDefault()
			submits.handler(event)
		})
		const failure = new Error('Refuse failed')
		const thrown = new Set<HTMLFieldSetElement>()
		const errors = createRecorder<readonly [ErrorEvent]>()
		const release = recordWindowErrors(window, errors.handler)
		const wizard = createVeneerWizard(form, {
			refuse: (step) => {
				for (const cause of thrown.has(step) ? [failure] : []) throw cause
				return []
			},
		})
		try {
			// Move forward throws.
			thrown.add(parcel)
			expect(attempt(() => wizard.show(pickup))).toStrictEqual({ success: false, error: failure })
			expect(wizard.step).toBe(parcel)

			// Jump throws on middle step.
			thrown.clear()
			thrown.add(pickup)
			expect(attempt(() => wizard.show(terms))).toStrictEqual({ success: false, error: failure })
			expect(wizard.step).toBe(parcel)

			// Sweep on last submit throws, prevents submit, and keeps the last step.
			thrown.clear()
			morning.checked = true
			accepted.checked = true
			expect(wizard.show(terms)).toBe(true)
			thrown.add(parcel)
			requireValue(terms.querySelector<HTMLButtonElement>('[type="submit"]')).click()
			expect([wizard.step, submits.count, errors.calls.at(-1)?.[0].error]).toStrictEqual([
				terms,
				0,
				failure,
			])

			wizard.destroy()
			expect(attempt(() => createVeneerWizard(form, JSON.parse('{"refuse":"bad"}')))).toMatchObject(
				{ success: false, error: { code: 'WIZARD_OPTIONS' } },
			)
		} finally {
			release()
			wizard.destroy()
			root.remove()
		}
	})

	it.each([
		['a key that no option has', { depth: 2 }],
		['a describe that is no function', { describe: 'Step' }],
		['a refuse that is no function', { refuse: 'weight' }],
		['hooks that are no record', { on: 'change' }],
	])('refuses %s with WIZARD_OPTIONS, and changes nothing', (_name, options) => {
		const root = render(FIXTURE)
		const { form } = findBookingParts(root)
		const authored = root.innerHTML
		try {
			expect(() => Reflect.apply(createVeneerWizard, undefined, [form, options])).toThrow(
				expect.objectContaining({ code: 'WIZARD_OPTIONS' }),
			)
			expect(root.innerHTML).toBe(authored)
		} finally {
			root.remove()
		}
	})

	it('shows the feedback of each input, select, and textarea that a step refuses, and writes no class on a returned part of another kind', () => {
		const sheet = adoptSheet(bootstrap)
		const feedback = '<p class="invalid-feedback">Enter an answer.</p>'
		const root = render(`
			<form data-vn-wizard>
				<p role="status" data-vn-wizard-status></p>
				<fieldset name="load" data-vn-wizard-step><legend>Load</legend>
					<div><input name="weight" aria-label="Weight" required>${feedback}</div>
					<div><select name="goods" aria-label="Goods" required><option value=""></option><option>Tiles</option></select>${feedback}</div>
					<div><textarea name="care" aria-label="Care" required></textarea>${feedback}</div>
					<div><input name="note" aria-label="Note">${feedback}</div>
					<div data-part tabindex="0">Days</div>
				</fieldset>
				<fieldset name="route" data-vn-wizard-step><legend>Route</legend></fieldset>
			</form>
		`)
		const form = requireValue(root.querySelector('form'))
		const [load, route] = form.querySelectorAll('fieldset')
		const part = requireValue(root.querySelector<HTMLElement>('[data-part]'))
		const [weight, goods, care] = [
			requireValue(root.querySelector('input')),
			requireValue(root.querySelector('select')),
			requireValue(root.querySelector('textarea')),
		]
		const returned = new Set<HTMLElement>()
		const wizard = createVeneerWizard(form, { refuse: () => [...returned] })
		try {
			for (const [answer, refused, line, validated, marks, shown] of [
				[
					'',
					[],
					'Load: 3 fields need attention.',
					true,
					[false, false, false, false],
					[true, true, true, false],
				],
				[
					'Tiles',
					[part, care, goods, weight],
					'Load: 4 fields need attention.',
					false,
					[true, true, true, false],
					[true, true, true, false],
				],
				[
					'Tiles',
					[part],
					'Load: 1 field needs attention.',
					false,
					[false, false, false, false],
					[false, false, false, false],
				],
			] as const) {
				for (const field of [weight, goods, care]) field.value = answer
				returned.clear()
				for (const element of refused) returned.add(element)
				expect(wizard.show(requireValue(route))).toBe(false)
				expect([
					readWizard(form).line,
					load?.classList.contains('was-validated'),
					[weight, goods, care, part].map((element) => element.classList.contains('is-invalid')),
					[...root.querySelectorAll('.invalid-feedback')].map(
						(element) => readStyle(element, 'display') === 'block',
					),
				]).toStrictEqual([line, validated, marks, shown])
				expect([part.className, document.activeElement]).toStrictEqual([
					'',
					line.startsWith('Load: 1') ? part : weight,
				])
			}
		} finally {
			wizard.destroy()
			root.remove()
			sheet.release()
		}
	})

	it('asks refuse for each step that a move forward or the last submit checks, and at each input and change of a field that wears its mark', async () => {
		const root = render(FIXTURE)
		const { form, parcel, pickup, terms, weight, morning, accepted } = findBookingParts(root)
		const goods = requireValue(form.querySelector<HTMLInputElement>('[name="goods"]'))
		form.addEventListener('submit', (event) => event.preventDefault())
		const asked: string[] = []
		const refused = new Set<HTMLElement>()
		const wizard = createVeneerWizard(form, {
			refuse: (step) => {
				asked.push(step.name)
				return [...refused]
			},
		})
		try {
			expect(asked.splice(0)).toStrictEqual([])
			expect([wizard.show(pickup), asked.splice(0)]).toStrictEqual([true, ['parcel']])
			expect([wizard.show(parcel), asked.splice(0)]).toStrictEqual([true, []])
			morning.checked = true
			accepted.checked = true
			expect([wizard.show(terms), asked.splice(0)]).toStrictEqual([true, ['parcel', 'pickup']])
			await userEvent.click(requireValue(terms.querySelector('[type="submit"]')))
			expect(asked.splice(0)).toStrictEqual(['parcel', 'pickup', 'terms'])
			wizard.show(parcel)
			refused.add(weight)
			expect([wizard.show(pickup), asked.splice(0)]).toStrictEqual([false, ['parcel']])
			for (const [field, name, left, marked, calls] of [
				[weight, 'input', weight, true, ['parcel']],
				[weight, 'change', weight, true, ['parcel']],
				[goods, 'input', weight, true, []],
				[weight, 'change', goods, false, ['parcel']],
				[weight, 'input', goods, false, []],
			] as const) {
				refused.clear()
				refused.add(left)
				field.dispatchEvent(new Event(name, { bubbles: true }))
				expect([weight.classList.contains('is-invalid'), asked.splice(0)]).toStrictEqual([
					marked,
					calls,
				])
			}
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('finds a step by its name in form.elements, and a list where a field has the same name', () => {
		const root = render(FIXTURE)
		const { form, parcel, weight } = findBookingParts(root)
		const wizard = createVeneerWizard(form)
		try {
			expect(form.elements.namedItem('parcel')).toBe(parcel)
			weight.name = 'parcel'
			const both = form.elements.namedItem('parcel')
			expect(both instanceof RadioNodeList ? [...both] : both).toStrictEqual([parcel, weight])
		} finally {
			wizard.destroy()
			root.remove()
		}
	})

	it('closes the open list with no active row and also moves the wizard when Enter is pressed in a combobox or an autocomplete inside a step', async () => {
		const root = render(`
			<form id="enter-wizard" data-vn-wizard>
				<fieldset name="combo" data-vn-wizard-step>
					<legend>Combo</legend>
					<div data-vn-combobox>
						<select name="port" aria-label="Port">
							<option value=""></option>
							<option value="OSL">Oslo</option>
							<option value="GDN">Gdansk</option>
						</select>
						<input type="text" aria-label="Port" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="enter-ports" autocomplete="off" hidden>
						<div popover="manual"><div id="enter-ports" role="listbox" aria-label="Ports"></div><p data-vn-empty hidden>None</p></div>
					</div>
					<button type="button" commandfor="enter-wizard" command="--next">Next</button>
				</fieldset>
				<fieldset name="auto" data-vn-wizard-step>
					<legend>Auto</legend>
					<div data-vn-autocomplete>
						<input type="text" name="city" aria-label="City" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="enter-cities" autocomplete="off">
						<div popover="manual"><div id="enter-cities" role="listbox" aria-label="Cities"><div role="option">Oslo</div><div role="option">Gdansk</div></div></div>
					</div>
					<button type="button" commandfor="enter-wizard" command="--next">Next</button>
				</fieldset>
				<fieldset name="done" data-vn-wizard-step>
					<legend>Done</legend>
					<button type="submit">Send</button>
				</fieldset>
			</form>
		`)
		const form = requireValue(root.querySelector('form'))
		const [, autoStep, doneStep] = form.querySelectorAll('fieldset')
		const combobox = createVeneerCombobox(
			requireValue(root.querySelector<HTMLElement>('[data-vn-combobox]')),
		)
		const autocomplete = createVeneerAutocomplete(
			requireValue(root.querySelector<HTMLElement>('[data-vn-autocomplete]')),
		)
		const wizard = createVeneerWizard(form)
		try {
			// Combobox: list open with no active row -> Enter closes the list and moves to step 2.
			combobox.input.focus()
			expect(combobox.show()).toBe(true)
			combobox.choices?.activate(undefined)
			expect([combobox.shown, combobox.current]).toStrictEqual([true, undefined])
			await pressKeys('{Enter}')
			expect([combobox.shown, wizard.step]).toStrictEqual([false, autoStep])

			// Autocomplete: list open with no active row -> Enter closes the list and moves to step 3.
			autocomplete.input.focus()
			expect(autocomplete.show()).toBe(true)
			expect([autocomplete.shown, autocomplete.current]).toStrictEqual([true, undefined])
			await pressKeys('{Enter}')
			expect([autocomplete.shown, wizard.step]).toStrictEqual([false, doneStep])
		} finally {
			wizard.destroy()
			combobox.destroy()
			autocomplete.destroy()
			root.remove()
		}
	})

	it('shows the authored feedback host sentence on a refused Next when VeneerForm shares the form', async () => {
		const root = render(`
			<form id="sentence-wizard" data-vn-wizard data-vn-form>
				<fieldset name="parcel" data-vn-wizard-step>
					<legend>Parcel</legend>
					<input name="weight" aria-label="Weight" pattern="[0-9]+" required>
					<div class="invalid-feedback" data-vn-feedback="weight">Enter a weight in kilograms.</div>
					<button type="button" commandfor="sentence-wizard" command="--next">Next</button>
				</fieldset>
				<fieldset name="done" data-vn-wizard-step>
					<legend>Done</legend>
					<button type="submit">Send</button>
				</fieldset>
			</form>
		`)
		const form = requireValue(root.querySelector('form'))
		const [parcelStep, doneStep] = form.querySelectorAll('fieldset')
		const weight = requireValue(form.querySelector<HTMLInputElement>('input[name="weight"]'))
		const feedback = requireValue(form.querySelector<HTMLElement>('[data-vn-feedback="weight"]'))
		const next = requireValue(form.querySelector<HTMLButtonElement>('button[command="--next"]'))
		const adapter = createVeneerForm(form, { guarded: false })
		const wizard = createVeneerWizard(form)
		try {
			await userEvent.click(next)
			expect([
				wizard.step,
				document.activeElement,
				weight.classList.contains('is-invalid'),
				feedback.classList.contains('d-block'),
				feedback.textContent,
			]).toStrictEqual([parcelStep, weight, true, true, 'Enter a weight in kilograms.'])

			await userEvent.fill(weight, 'abc')
			await userEvent.click(next)
			expect([
				wizard.step,
				feedback.classList.contains('d-block'),
				feedback.textContent,
			]).toStrictEqual([parcelStep, true, 'Enter a weight in kilograms.'])

			await userEvent.fill(weight, '42')
			await userEvent.click(next)
			expect(wizard.step).toBe(doneStep)
		} finally {
			wizard.destroy()
			adapter.destroy()
			root.remove()
		}
	})

	it('holds danger on a refused wizard status tone and restores the authored tone on move, reset, and destroy', async () => {
		const proof =
			'holds danger on a refused wizard status tone and restores the authored tone on move, reset, and destroy'
		const tonedModes = ['ancestor', 'self', 'absent'] as const
		const exits = ['move', 'reset', 'destroy'] as const
		const editedModes = [false, true] as const
		const cases: MatrixCase[] = []
		for (const toned of tonedModes) {
			for (const exit of exits) {
				for (const edited of editedModes) {
					const statusMarkup =
						toned === 'ancestor'
							? '<div class="status-wrap" data-vn-tone="secondary"><p role="status" data-vn-wizard-status>Step 1 of 2: Parcel</p></div>'
							: toned === 'self'
								? '<p role="status" data-vn-tone="secondary" data-vn-wizard-status>Step 1 of 2: Parcel</p>'
								: '<p role="status" data-vn-wizard-status>Step 1 of 2: Parcel</p>'
					const root = render(`
						<form id="tone-wizard" data-vn-wizard>
							${statusMarkup}
							<fieldset name="parcel" data-vn-wizard-step>
								<legend>Parcel</legend>
								<input name="weight" aria-label="Weight" required>
								<button type="button" commandfor="tone-wizard" command="--next">Next</button>
							</fieldset>
							<fieldset name="done" data-vn-wizard-step>
								<legend>Done</legend>
								<button type="button" commandfor="tone-wizard" command="--previous">Back</button>
								<button type="submit">Send</button>
							</fieldset>
						</form>
					`)
					const form = requireValue(root.querySelector('form'))
					const [, doneStep] = form.querySelectorAll('fieldset')
					const weight = requireValue(form.querySelector<HTMLInputElement>('input[name="weight"]'))
					const next = requireValue(
						form.querySelector<HTMLButtonElement>('button[command="--next"]'),
					)
					const carrier =
						toned === 'ancestor'
							? requireValue(form.querySelector<HTMLElement>('.status-wrap'))
							: requireValue(form.querySelector<HTMLElement>('[data-vn-wizard-status]'))
					const wizard = createVeneerWizard(form)
					try {
						next.click()
						const refusedRaw = carrier.getAttribute('data-vn-tone')
						const refusedTone =
							toned === 'absent'
								? refusedRaw === null
									? 'untouched'
									: 'written'
								: refusedRaw === 'danger'
									? 'danger'
									: 'other'
						for (const value of edited && toned !== 'absent' ? ['info'] : [])
							carrier.setAttribute('data-vn-tone', value)
						for (const step of exit === 'move' ? [requireValue(doneStep)] : []) {
							weight.value = '42'
							wizard.show(step)
						}
						for (const target of exit === 'reset' ? [form] : []) {
							target.reset()
							await waitForDelay(5)
						}
						for (const target of exit === 'destroy' ? [wizard] : []) target.destroy()
						const afterRaw = carrier.getAttribute('data-vn-tone')
						const afterTone =
							toned === 'absent'
								? afterRaw === null
									? 'untouched'
									: 'written'
								: afterRaw === 'secondary'
									? 'authored'
									: afterRaw === 'info'
										? 'page'
										: 'other'
						cases.push({
							subject: { toned, exit, edited },
							observed: {
								'refused-tone': refusedTone,
								'after-tone': afterTone,
								'tone-proof': proof,
							},
						})
					} finally {
						wizard.destroy()
						root.remove()
					}
				}
			}
		}
		expect(cases).toHaveLength(18)
		const matrix = filterMatrixRows(
			parseMatrix('wizard', wizardMatrix),
			(row) => row.section === 'Refusal tone',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])

		// Form reset on step 2 with a prevented show event still writes the step sentence and restores the authored tone.
		const preventedRoot = render(`
			<form id="tone-prevented-wizard" data-vn-wizard>
				<div class="status-wrap" data-vn-tone="secondary"><p role="status" data-vn-wizard-status>Step 1 of 2: Parcel</p></div>
				<fieldset name="parcel" data-vn-wizard-step>
					<legend>Parcel</legend>
					<input name="weight" aria-label="Weight" value="42" required>
					<button type="button" commandfor="tone-prevented-wizard" command="--next">Next</button>
				</fieldset>
				<fieldset name="done" data-vn-wizard-step>
					<legend>Done</legend>
					<input name="city" aria-label="City" required>
					<button type="submit">Send</button>
				</fieldset>
			</form>
		`)
		const preventedForm = requireValue(preventedRoot.querySelector('form'))
		const preventedCarrier = requireValue(preventedForm.querySelector<HTMLElement>('.status-wrap'))
		const [, secondStep] = preventedForm.querySelectorAll('fieldset')
		const submit = requireValue(
			preventedForm.querySelector<HTMLButtonElement>('button[type="submit"]'),
		)
		const preventedWizard = createVeneerWizard(preventedForm)
		try {
			preventedWizard.show(requireValue(secondStep))
			submit.click()
			expect(preventedCarrier.getAttribute('data-vn-tone')).toBe('danger')
			preventedForm.addEventListener(VENEER_WIZARD_EVENTS.show, (event) => event.preventDefault(), {
				once: true,
			})
			preventedForm.reset()
			await waitForDelay(5)
			expect([preventedWizard.step, preventedCarrier.getAttribute('data-vn-tone')]).toStrictEqual([
				secondStep,
				'secondary',
			])
		} finally {
			preventedWizard.destroy()
			preventedRoot.remove()
		}
	})

	it('shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order', async () => {
		const proof =
			'shares one toned status line between VeneerWizard and VeneerConfirm in every hold and end order'
		const engines = ['wizard', 'confirm'] as const
		const editedModes = [false, true] as const
		const cases: MatrixCase[] = []
		for (const firstHold of engines) {
			for (const firstEnd of engines) {
				for (const edited of editedModes) {
					const root = render(`
						<form id="shared-tone-wizard" data-vn-wizard>
							<div class="status-wrap" data-vn-tone="secondary">
								<output for="shared-clear-btn" data-vn-wizard-status>Step 1 of 2: Parcel</output>
							</div>
							<fieldset name="parcel" data-vn-wizard-step>
								<legend>Parcel</legend>
								<div data-hold-note>Note</div>
								<button id="shared-clear-btn" type="button" class="btn btn-body" data-vn-confirm-kept>Clear</button>
								<button type="button" commandfor="shared-tone-wizard" command="--next">Next</button>
							</fieldset>
							<fieldset name="done" data-vn-wizard-step>
								<legend>Done</legend>
								<button type="submit">Send</button>
							</fieldset>
						</form>
					`)
					document.body.append(root)
					const form = requireValue(root.querySelector('form'))
					const [, doneStep] = form.querySelectorAll('fieldset')
					const carrier = requireValue(form.querySelector<HTMLElement>('.status-wrap'))
					const note = requireValue(form.querySelector<HTMLElement>('[data-hold-note]'))
					const clearButton = requireValue(
						form.querySelector<HTMLButtonElement>('#shared-clear-btn'),
					)
					const wizard = createVeneerWizard(form, {
						refuse: (step) => (step.contains(note) ? [note] : []),
					})
					const confirm = createVeneerConfirm(clearButton, {
						duration: 0,
						describe: () => 'Press Clear again.',
					})
					try {
						const acquireOrder =
							firstHold === 'wizard'
								? (['wizard', 'confirm'] as const)
								: (['confirm', 'wizard'] as const)
						for (const engine of acquireOrder) {
							for (const step of engine === 'wizard' ? [requireValue(doneStep)] : [])
								wizard.show(step)
							for (const button of engine === 'confirm' ? [clearButton] : []) button.click()
						}
						for (const value of edited ? ['info'] : []) carrier.setAttribute('data-vn-tone', value)
						const endOrder =
							firstEnd === 'wizard'
								? (['wizard', 'confirm'] as const)
								: (['confirm', 'wizard'] as const)
						const observedTones: Array<string | null> = []
						for (const engine of endOrder) {
							for (const target of engine === 'wizard' ? [form] : []) {
								target.reset()
								await waitForDelay(5)
							}
							for (const button of engine === 'confirm' ? [clearButton] : [])
								button.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
							observedTones.push(carrier.getAttribute('data-vn-tone'))
						}
						const [midRaw, finalRaw] = observedTones
						const midTone =
							midRaw === 'danger'
								? 'danger'
								: midRaw === 'warning'
									? 'warning'
									: midRaw === 'info'
										? 'page'
										: 'other'
						const finalTone =
							finalRaw === 'secondary' ? 'authored' : finalRaw === 'info' ? 'page' : 'other'
						cases.push({
							subject: { 'first-hold': firstHold, 'first-end': firstEnd, edited },
							observed: { 'mid-tone': midTone, 'final-tone': finalTone, 'shared-proof': proof },
						})
					} finally {
						confirm.destroy()
						wizard.destroy()
						root.remove()
					}
				}
			}
		}
		expect(cases).toHaveLength(8)
		const matrix = filterMatrixRows(
			parseMatrix('wizard', wizardMatrix),
			(row) => row.section === 'Shared tone',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])

		// Focus handoff: confirm armed, then wizard refuses a focusable input (disarming confirm through focusout), then wizard moves -> authored tone returns.
		const handoffRoot = render(`
			<form id="handoff-wizard" data-vn-wizard>
				<div class="status-wrap" data-vn-tone="secondary">
					<output for="handoff-clear-btn" data-vn-wizard-status>Step 1 of 2: Parcel</output>
				</div>
				<fieldset name="parcel" data-vn-wizard-step>
					<legend>Parcel</legend>
					<input name="weight" aria-label="Weight" required>
					<button id="handoff-clear-btn" type="button" class="btn btn-body" data-vn-confirm-kept>Clear</button>
					<button type="button" commandfor="handoff-wizard" command="--next">Next</button>
				</fieldset>
				<fieldset name="done" data-vn-wizard-step>
					<legend>Done</legend>
					<button type="submit">Send</button>
				</fieldset>
			</form>
		`)
		document.body.append(handoffRoot)
		const handoffForm = requireValue(handoffRoot.querySelector('form'))
		const [, handoffDone] = handoffForm.querySelectorAll('fieldset')
		const handoffCarrier = requireValue(handoffForm.querySelector<HTMLElement>('.status-wrap'))
		const handoffWeight = requireValue(
			handoffForm.querySelector<HTMLInputElement>('input[name="weight"]'),
		)
		const handoffClear = requireValue(
			handoffForm.querySelector<HTMLButtonElement>('#handoff-clear-btn'),
		)
		const handoffWizard = createVeneerWizard(handoffForm)
		const handoffConfirm = createVeneerConfirm(handoffClear, {
			duration: 0,
			describe: () => 'Press Clear again.',
		})
		try {
			handoffClear.click()
			expect([handoffConfirm.armed, handoffCarrier.getAttribute('data-vn-tone')]).toStrictEqual([
				true,
				'warning',
			])
			handoffWizard.show(requireValue(handoffDone))
			expect([handoffConfirm.armed, handoffCarrier.getAttribute('data-vn-tone')]).toStrictEqual([
				false,
				'danger',
			])
			handoffWeight.value = '42'
			handoffWizard.show(requireValue(handoffDone))
			expect(handoffCarrier.getAttribute('data-vn-tone')).toBe('secondary')
		} finally {
			handoffConfirm.destroy()
			handoffWizard.destroy()
			handoffRoot.remove()
		}
	})

	it('holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules', async () => {
		const proof =
			'holds a level wizard at its tallest step and keeps hidden steps out of the tab order and the tree, as wizard.md rules'
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		const cases: MatrixCase[] = []
		try {
			for (const wrapper of ['level', 'plain'] as const) {
				const root = render(`
					<div style="inline-size: 480px">
						<button type="button">Before</button>
						<form id="height-wizard" data-vn-wizard>
							<div class="${wrapper === 'level' ? 'level' : ''}" data-height-wrapper>
								<fieldset name="first" data-vn-wizard-step>
									<legend class="float-none p-0 m-0" style="block-size: 20px; line-height: 20px">First</legend>
									<div style="block-size: 100px"><button type="button">First action</button></div>
								</fieldset>
								<fieldset name="middle" data-vn-wizard-step>
									<legend class="float-none p-0 m-0" style="block-size: 20px; line-height: 20px">Middle</legend>
									<div style="block-size: 300px"><button type="button">Middle action</button></div>
								</fieldset>
								<fieldset name="last" data-vn-wizard-step>
									<legend class="float-none p-0 m-0" style="block-size: 20px; line-height: 20px">Last</legend>
									<div style="block-size: 200px"><button type="button">Last action</button></div>
								</fieldset>
							</div>
						</form>
						<button type="button">After</button>
					</div>
				`)
				const form = requireValue(root.querySelector('form'))
				const box = requireValue(root.querySelector<HTMLElement>('[data-height-wrapper]'))
				const steps = [...form.querySelectorAll<HTMLFieldSetElement>('fieldset')]
				const before = requireValue(root.querySelector<HTMLElement>('button'))
				const wizard = createVeneerWizard(form)
				try {
					for (const [shown, index, ownHeight, groupName, actionName] of [
						['first', 0, 120, 'First', 'First action'],
						['middle', 1, 320, 'Middle', 'Middle action'],
						['last', 2, 220, 'Last', 'Last action'],
					] as const) {
						const active = requireValue(steps[index])
						wizard.show(active)
						const wrapperHeight = Math.round(box.getBoundingClientRect().height)
						const hiddenHeights = steps
							.filter((step) => step !== active)
							.map((step) => Math.round(step.getBoundingClientRect().height))
						const height =
							wrapperHeight === 320 && hiddenHeights.every((value) => value === 320)
								? 'tallest'
								: wrapperHeight === ownHeight && hiddenHeights.every((value) => value === 0)
									? 'own'
									: 'other'
						before.focus()
						const stops = (await walkFocus((element) => element.textContent === 'After')).map(
							(element) => element.textContent,
						)
						const actions = ['First action', 'Middle action', 'Last action'].filter(
							(name) =>
								page.elementLocator(root).getByRole('button', { name, exact: true }).elements()
									.length > 0,
						)
						const groups = ['First', 'Middle', 'Last'].filter(
							(name) =>
								page.elementLocator(root).getByRole('group', { name, exact: true }).elements()
									.length > 0,
						)
						const hiddenOk =
							stops.join('|') === `Before|${actionName}|After` &&
							actions.join('|') === actionName &&
							groups.join('|') === groupName
						cases.push({
							subject: { wrapper, shown },
							observed: {
								height,
								'hidden-step': hiddenOk ? 'yes' : 'no',
								'height-proof': proof,
							},
						})
					}
				} finally {
					wizard.destroy()
					root.remove()
				}
			}
		} finally {
			for (const adopted of sheets) adopted.release()
		}
		expect(cases).toHaveLength(6)
		const matrix = filterMatrixRows(
			parseMatrix('wizard', wizardMatrix),
			(row) => row.section === 'Height',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})
})
