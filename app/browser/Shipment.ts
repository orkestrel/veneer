import type { FormSubmission } from '@orkestrel/form'
import type {
	VeneerAttachInterface,
	VeneerAttachRefusal,
	VeneerAutocompleteInterface,
	VeneerCalendarInterface,
	VeneerCalendarRange,
	VeneerComboboxInterface,
	VeneerFormInterface,
	VeneerIntakeIssue,
	VeneerListboxQuery,
	VeneerWizardInterface,
} from '@src/browser'
import type { PageInterface } from './types.js'
import {
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	VENEER_WIZARD_EVENTS,
	computeMatch,
	createVeneerAttach,
	createVeneerAutocomplete,
	createVeneerCalendar,
	createVeneerCombobox,
	createVeneerForm,
	createVeneerWizard,
	isCalendarDay,
	returnFocus,
	shiftCalendarDay,
} from '@src/browser'
import {
	SHIPMENT_ACCOUNTS,
	SHIPMENT_CLOSED_DAY,
	SHIPMENT_FIRST_CODE,
	SHIPMENT_PLACES,
	SHIPMENT_REFUSED_WINDOW,
} from './constants.js'
import { buildElement, delayAnswer, describeMatches } from './helpers.js'

/**
 * Runs the four-step shipment order page: account combobox, place autocompletes, retained papers,
 * ranged collection calendar, review, and receipt.
 *
 * @remarks
 * Constructed before the shell's root Veneer scope boots, so every step engine registers with its
 * page options first. Resetting the form through Another restores the calendar, wizard, attachments,
 * and combobox through their native form reset listeners without direct clear or show calls.
 *
 * @example
 * ```ts
 * const shipment = new Shipment(document, stage)
 * shipment.reveal()
 * shipment.destroy()
 * ```
 */
export class Shipment implements PageInterface {
	readonly #owner: Document
	readonly #formElement: HTMLFormElement
	readonly #receiptSection: HTMLElement
	readonly #receiptTitle: HTMLElement
	readonly #codeNode: HTMLElement
	readonly #summaryNode: HTMLElement
	readonly #statusOutput: HTMLOutputElement
	readonly #failedAlert: HTMLElement
	readonly #retryButton: HTMLButtonElement
	readonly #bookButton: HTMLButtonElement
	readonly #reviewBackButton: HTMLButtonElement
	readonly #goodsStep: HTMLFieldSetElement
	readonly #collectionStep: HTMLFieldSetElement
	readonly #reviewStep: HTMLFieldSetElement
	readonly #accountSelect: HTMLSelectElement
	readonly #originInput: HTMLInputElement
	readonly #destinationInput: HTMLInputElement
	readonly #palletsInput: HTMLInputElement
	readonly #weightInput: HTMLInputElement
	readonly #hazardousInput: HTMLInputElement
	readonly #referenceInput: HTMLInputElement
	readonly #windowInput: HTMLInputElement
	readonly #papersHost: HTMLElement
	readonly #browseButton: HTMLButtonElement
	readonly #papersEmpty: HTMLElement
	readonly #papersList: HTMLUListElement
	readonly #papersOutput: HTMLOutputElement
	readonly #calendarHost: HTMLElement
	readonly #windowOutput: HTMLOutputElement
	readonly #reviewRoute: HTMLElement
	readonly #reviewGoods: HTMLElement
	readonly #reviewCollection: HTMLElement
	readonly #combobox: VeneerComboboxInterface
	readonly #places: readonly VeneerAutocompleteInterface[]
	readonly #attach: VeneerAttachInterface
	readonly #calendar: VeneerCalendarInterface
	#form: VeneerFormInterface
	readonly #wizard: VeneerWizardInterface
	readonly #lifetime = new AbortController()
	readonly #monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' })
	#window: VeneerCalendarRange | undefined
	#anchorDay: string | undefined
	#busy = false
	#narvikFailed = false
	#deskFailed = false
	#dropFocus = false
	#sequence = SHIPMENT_FIRST_CODE

	/**
	 * Mounts the Shipment controllers and listeners on its page stage.
	 * @param document - The owning document.
	 * @param stage - The mounted page stage holding the Shipment fragment.
	 * @throws An `Error` when the fragment lacks a required step, control, or host.
	 */
	constructor(document: Document, stage: HTMLElement) {
		this.#owner = document
		const formElement = stage.querySelector<HTMLFormElement>('form[data-shipment-form]')
		const receiptSection = stage.querySelector<HTMLElement>('[data-shipment-receipt]')
		const receiptTitle = stage.querySelector<HTMLElement>('#shipment-receipt-title')
		const codeNode = stage.querySelector<HTMLElement>('[data-shipment-code]')
		const summaryNode = stage.querySelector<HTMLElement>('[data-shipment-summary]')
		const statusOutput = stage.querySelector<HTMLOutputElement>('[data-shipment-status]')
		const failedAlert = stage.querySelector<HTMLElement>('[data-shipment-failed]')
		const retryButton = stage.querySelector<HTMLButtonElement>('[data-shipment-retry]')
		const bookButton = stage.querySelector<HTMLButtonElement>('[data-shipment-book]')
		const reviewBackButton = stage.querySelector<HTMLButtonElement>(
			'fieldset[name="step-review"] button[command="--previous"]',
		)
		const anotherButton = stage.querySelector<HTMLButtonElement>('[data-shipment-another]')
		const routeStep = stage.querySelector<HTMLFieldSetElement>('fieldset[name="step-route"]')
		const goodsStep = stage.querySelector<HTMLFieldSetElement>('fieldset[name="step-goods"]')
		const collectionStep = stage.querySelector<HTMLFieldSetElement>(
			'fieldset[name="step-collection"]',
		)
		const reviewStep = stage.querySelector<HTMLFieldSetElement>('fieldset[name="step-review"]')
		const accountHost = stage.querySelector<HTMLElement>('[data-shipment-account]')
		const accountSelect = stage.querySelector<HTMLSelectElement>('#shipment-account')
		const originInput = stage.querySelector<HTMLInputElement>('#shipment-origin')
		const destinationInput = stage.querySelector<HTMLInputElement>('#shipment-destination')
		const palletsInput = stage.querySelector<HTMLInputElement>('#shipment-pallets')
		const weightInput = stage.querySelector<HTMLInputElement>('#shipment-weight')
		const hazardousInput = stage.querySelector<HTMLInputElement>('#shipment-hazardous')
		const referenceInput = stage.querySelector<HTMLInputElement>('#shipment-reference')
		const windowInput = stage.querySelector<HTMLInputElement>('input[name="window"]')
		const papersHost = stage.querySelector<HTMLElement>('[data-shipment-papers-host]')
		const papersInput = stage.querySelector<HTMLInputElement>('#shipment-papers')
		const browseButton = stage.querySelector<HTMLButtonElement>('[data-shipment-browse]')
		const papersEmpty = stage.querySelector<HTMLElement>('[data-shipment-papers-empty]')
		const papersList = stage.querySelector<HTMLUListElement>('[data-vn-files]')
		const papersOutput = stage.querySelector<HTMLOutputElement>('[data-shipment-papers]')
		const calendarHost = stage.querySelector<HTMLElement>('#shipment-calendar')
		const windowOutput = stage.querySelector<HTMLOutputElement>('[data-shipment-window]')
		const reviewRoute = stage.querySelector<HTMLElement>('[data-shipment-review="route"]')
		const reviewGoods = stage.querySelector<HTMLElement>('[data-shipment-review="goods"]')
		const reviewCollection = stage.querySelector<HTMLElement>('[data-shipment-review="collection"]')
		const placeHosts = [...stage.querySelectorAll<HTMLElement>('[data-shipment-place]')]
		if (
			formElement === null ||
			receiptSection === null ||
			receiptTitle === null ||
			codeNode === null ||
			summaryNode === null ||
			statusOutput === null ||
			failedAlert === null ||
			retryButton === null ||
			bookButton === null ||
			reviewBackButton === null ||
			anotherButton === null ||
			routeStep === null ||
			goodsStep === null ||
			collectionStep === null ||
			reviewStep === null ||
			accountHost === null ||
			accountSelect === null ||
			originInput === null ||
			destinationInput === null ||
			palletsInput === null ||
			weightInput === null ||
			hazardousInput === null ||
			referenceInput === null ||
			windowInput === null ||
			papersHost === null ||
			papersInput === null ||
			browseButton === null ||
			papersEmpty === null ||
			papersList === null ||
			papersOutput === null ||
			calendarHost === null ||
			windowOutput === null ||
			reviewRoute === null ||
			reviewGoods === null ||
			reviewCollection === null ||
			placeHosts.length !== 2
		)
			throw new Error('Shipment fragment is incomplete')
		this.#formElement = formElement
		this.#receiptSection = receiptSection
		this.#receiptTitle = receiptTitle
		this.#codeNode = codeNode
		this.#summaryNode = summaryNode
		this.#statusOutput = statusOutput
		this.#failedAlert = failedAlert
		this.#retryButton = retryButton
		this.#bookButton = bookButton
		this.#reviewBackButton = reviewBackButton
		this.#goodsStep = goodsStep
		this.#collectionStep = collectionStep
		this.#reviewStep = reviewStep
		this.#accountSelect = accountSelect
		this.#originInput = originInput
		this.#destinationInput = destinationInput
		this.#palletsInput = palletsInput
		this.#weightInput = weightInput
		this.#hazardousInput = hazardousInput
		this.#referenceInput = referenceInput
		this.#windowInput = windowInput
		this.#papersHost = papersHost
		this.#browseButton = browseButton
		this.#papersEmpty = papersEmpty
		this.#papersList = papersList
		this.#papersOutput = papersOutput
		this.#calendarHost = calendarHost
		this.#windowOutput = windowOutput
		this.#reviewRoute = reviewRoute
		this.#reviewGoods = reviewGoods
		this.#reviewCollection = reviewCollection

		this.#populateAccounts()
		const listenerOptions = { signal: this.#lifetime.signal }
		this.#combobox = createVeneerCombobox(accountHost, {
			message: 'Choose an account from the list.',
			describe: (count, query, barred) => describeMatches('account,accounts', count, query, barred),
		})
		this.#places = placeHosts.map((host) => {
			const autocomplete = createVeneerAutocomplete(host, {
				describe: (count, query, barred) => describeMatches('place,places', count, query, barred),
				on: { query: ({ detail }) => this.#queryPlace(autocomplete, detail) },
			})
			host
				.querySelector('[data-shipment-place-retry]')
				?.addEventListener('click', () => autocomplete.choices?.retry(), listenerOptions)
			return autocomplete
		})
		this.#attach = createVeneerAttach(papersHost, {
			describe: (file) => `Remove ${file.name}`,
		})
		this.#calendar = createVeneerCalendar(calendarHost, {
			refuse: (day) => this.#isClosedDay(day),
			on: {
				change: ({ detail }) => this.#onWindowChange(detail.value),
			},
		})
		this.#form = this.#bindForm()
		this.#wizard = createVeneerWizard(formElement, {
			refuse: (step) => this.#refuseStep(step),
		})

		browseButton.addEventListener('click', () => papersInput.click(), listenerOptions)
		papersList.addEventListener(
			'click',
			(event) => {
				if (event.target instanceof Element && event.target.closest('button') !== null)
					this.#dropFocus = true
			},
			{ ...listenerOptions, capture: true },
		)
		papersHost.addEventListener(
			VENEER_INTAKE_EVENTS.refuse,
			(event) => {
				if (event instanceof CustomEvent) this.#onIntakeRefuse(event.detail.issues)
			},
			listenerOptions,
		)
		papersHost.addEventListener(
			VENEER_ATTACH_EVENTS.refuse,
			(event) => {
				if (event instanceof CustomEvent) this.#onAttachRefuse(event.detail)
			},
			listenerOptions,
		)
		papersHost.addEventListener(
			VENEER_ATTACH_EVENTS.change,
			() => this.#onAttachChange(),
			listenerOptions,
		)
		hazardousInput.addEventListener(
			'change',
			() => {
				if (!hazardousInput.checked && papersOutput.textContent === 'Add the dangerous goods note.')
					papersOutput.textContent = ''
			},
			listenerOptions,
		)
		calendarHost.addEventListener(
			'click',
			(event) => this.#onWindowClick(event.target),
			listenerOptions,
		)
		formElement.addEventListener(
			VENEER_WIZARD_EVENTS.change,
			() => this.#onStepChange(),
			listenerOptions,
		)
		formElement.addEventListener('reset', () => this.#onReset(), listenerOptions)
		for (const button of formElement.querySelectorAll<HTMLButtonElement>('[data-shipment-edit]')) {
			button.addEventListener(
				'click',
				() => {
					const target = formElement.elements.namedItem(button.dataset.shipmentEdit ?? '')
					if (target instanceof HTMLFieldSetElement) this.#wizard.show(target)
				},
				listenerOptions,
			)
		}
		retryButton.addEventListener(
			'click',
			() => {
				this.#failedAlert.hidden = true
				this.#formElement.requestSubmit()
			},
			listenerOptions,
		)
		anotherButton.addEventListener('click', () => this.#onAnother(), listenerOptions)
	}

	/** Refreshes the calendar when the Shipment page becomes active. */
	reveal(): void {
		this.#calendar.refresh()
	}

	/** Releases every listener and Veneer engine owned by the page. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#wizard.destroy()
		this.#form.destroy()
		this.#calendar.destroy()
		this.#attach.destroy()
		for (const autocomplete of this.#places) autocomplete.destroy()
		this.#combobox.destroy()
	}

	#bindForm(): VeneerFormInterface {
		return createVeneerForm(this.#formElement, {
			guarded: false,
			on: {
				submit: ({ detail }) => this.#onSubmit(detail.submission),
			},
		})
	}

	#populateAccounts(): void {
		for (const account of SHIPMENT_ACCOUNTS)
			this.#accountSelect.append(new Option(account.name, account.code))
	}

	#refuseStep(step: HTMLFieldSetElement): readonly HTMLElement[] {
		const active = this.#wizard?.step === step
		if (
			step === this.#goodsStep &&
			this.#hazardousInput.checked &&
			this.#attach.files.length === 0
		) {
			if (active) this.#papersOutput.textContent = 'Add the dangerous goods note.'
			return [this.#papersHost]
		}
		if (step === this.#collectionStep && this.#window === undefined) {
			if (active) this.#windowOutput.textContent = 'Choose a first and a last day.'
			return [this.#calendarHost]
		}
		return []
	}

	#queryPlace(autocomplete: VeneerAutocompleteInterface, request: VeneerListboxQuery): void {
		delayAnswer(request.signal, () => {
			if (this.#lifetime.signal.aborted || autocomplete.destroyed) return
			const text = request.query.trim()
			if (!this.#narvikFailed && text.toLowerCase().startsWith('nar')) {
				this.#narvikFailed = true
				autocomplete.choices?.fail()
				return
			}
			const options = SHIPMENT_PLACES.filter(
				(place) => computeMatch(place, request.query) !== undefined,
			).map((place) => {
				const option = buildElement(this.#owner, 'div', 'dropdown-item', place)
				option.setAttribute('role', 'option')
				return option
			})
			autocomplete.listbox.replaceChildren(...options)
			autocomplete.element.setAttribute('aria-busy', 'false')
		})
	}

	#onIntakeRefuse(issues: readonly VeneerIntakeIssue[]): void {
		const messages = issues.map((issue) => {
			const name = issue.file?.name ?? 'File'
			if (issue.reason === 'count') return 'Only 5 papers fit.'
			if (issue.reason === 'size') return `${name} is over 10 MB.`
			if (issue.reason === 'format') return `${name} is not a PDF or an image.`
			return 'A dropped entry could not be read as a file. Choose papers with Browse instead.'
		})
		this.#papersOutput.textContent = [...new Set(messages)].join(' ')
	}

	#onAttachRefuse(issue: VeneerAttachRefusal): void {
		if (issue.reason === 'limit') this.#papersOutput.textContent = 'Only 5 papers fit.'
		else this.#papersOutput.textContent = 'Papers could not be attached.'
	}

	#onAttachChange(): void {
		const count = this.#attach.files.length
		this.#papersEmpty.hidden = count > 0
		this.#papersList.hidden = count === 0
		if (count > 0) this.#papersOutput.textContent = ''
		if (this.#dropFocus) {
			this.#dropFocus = false
			const focused = this.#owner.activeElement
			if (count === 0 && (focused === null || focused === this.#owner.body))
				this.#browseButton.focus()
		}
	}

	#isWeekend(day: string): boolean {
		const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
		return weekday === 0 || weekday === 6
	}

	#isClosedDay(day: string): boolean {
		return day === SHIPMENT_CLOSED_DAY || this.#isWeekend(day)
	}

	#onWindowClick(target: EventTarget | null): void {
		const button = target instanceof Element ? target.closest('button') : null
		const day = button?.querySelector('time')?.dateTime
		if (!isCalendarDay(day)) return
		if (button?.getAttribute('aria-disabled') === 'true') {
			if (day === SHIPMENT_CLOSED_DAY)
				this.#windowOutput.textContent = 'The depot is closed on 17 March.'
			else if (this.#isWeekend(day))
				this.#windowOutput.textContent = 'The depot is closed at weekends.'
			else this.#windowOutput.textContent = 'Choose a day in March or April 2027.'
			return
		}
		const { value } = this.#calendar
		if (value !== undefined && (value.start === day || value.end === day)) {
			if (this.#anchorDay === undefined) {
				this.#anchorDay = day
				this.#window = undefined
				this.#syncWindow('')
				this.#windowOutput.textContent = `${this.#formatDay(day)}. Choose the last day.`
			} else {
				this.#anchorDay = undefined
				this.#window = value
				this.#syncWindow(`${value.start}/${value.end}`)
				this.#windowOutput.textContent = `${this.#formatWindow(value)}.`
			}
			return
		}
		if (this.#anchorDay !== undefined) {
			const start = day < this.#anchorDay ? day : this.#anchorDay
			const end = day < this.#anchorDay ? this.#anchorDay : day
			for (let cursor = start; cursor <= end; cursor = shiftCalendarDay(cursor, 1)) {
				if (cursor === SHIPMENT_CLOSED_DAY) {
					this.#windowOutput.textContent = 'The depot is closed on 17 March.'
					return
				}
				if (this.#isWeekend(cursor)) {
					this.#windowOutput.textContent = 'The depot is closed at weekends.'
					return
				}
			}
		}
	}

	#onWindowChange(value: VeneerCalendarRange | undefined): void {
		if (value !== undefined) return
		this.#anchorDay = undefined
		this.#window = undefined
		this.#windowInput.value = ''
		this.#windowOutput.textContent = 'No days chosen.'
	}

	#syncWindow(value: string): void {
		this.#windowInput.value = value
		if (this.#form.document.status === 'editing')
			this.#form.document.fill('window', value === '' ? undefined : value)
	}

	#onStepChange(): void {
		this.#combobox.hide()
		for (const autocomplete of this.#places) autocomplete.hide()
		if (this.#wizard.step === this.#reviewStep) this.#renderReview()
	}

	#renderReview(): void {
		const account =
			SHIPMENT_ACCOUNTS.find((entry) => entry.code === this.#accountSelect.value)?.name ??
			this.#accountSelect.value
		const origin = this.#originInput.value.trim()
		const destination = this.#destinationInput.value.trim()
		this.#reviewRoute.textContent = `${account} · ${origin} to ${destination}`

		const pallets = Number(this.#palletsInput.value)
		const weight = Number(this.#weightInput.value).toLocaleString('en')
		const files = this.#attach.files
		const parts = [
			`${pallets} ${pallets === 1 ? 'pallet' : 'pallets'}, ${weight} kg`,
			...(this.#hazardousInput.checked ? ['Hazardous goods'] : []),
			files.length === 0 ? 'No papers' : files.map((file) => file.name).join(', '),
		]
		this.#reviewGoods.textContent = parts.join(' · ')

		const range = this.#window === undefined ? 'No days chosen' : this.#formatWindow(this.#window)
		const reference = this.#referenceInput.value.trim()
		this.#reviewCollection.textContent =
			reference === '' ? `${range}.` : `${range}. Ref ${reference}.`
	}

	#onSubmit(submission: FormSubmission): void {
		if (this.#busy || this.#form.document.pending !== submission) return
		this.#busy = true
		this.#bookButton.disabled = true
		this.#reviewBackButton.disabled = true
		this.#failedAlert.hidden = true
		this.#statusOutput.textContent = 'Booking.'
		delayAnswer(submission.signal, () => this.#settleOrder(submission))
	}

	#settleOrder(submission: FormSubmission): void {
		if (
			this.#lifetime.signal.aborted ||
			this.#form.document.pending !== submission ||
			submission.signal.aborted
		)
			return
		this.#busy = false
		this.#bookButton.disabled = false
		this.#reviewBackButton.disabled = false
		this.#statusOutput.textContent = ''
		const reference = String(submission.values.reference ?? '').trim()
		if (!this.#deskFailed && reference.toLowerCase() === 'offline') {
			this.#deskFailed = true
			this.#form.document.abort(submission)
			this.#failedAlert.hidden = false
			this.#retryButton.focus()
			return
		}
		if (
			this.#window !== undefined &&
			this.#window.start >= SHIPMENT_REFUSED_WINDOW.start &&
			this.#window.end <= SHIPMENT_REFUSED_WINDOW.end
		) {
			this.#form.document.invalidate(
				'window',
				'No carrier has room on those days. Choose a wider window.',
				submission,
			)
			this.#form.document.abort(submission)
			this.#wizard.show(this.#collectionStep)
			this.#focusCalendar()
			queueMicrotask(() => {
				if (!this.#lifetime.signal.aborted && this.#wizard.step === this.#collectionStep)
					this.#focusCalendar()
			})
			return
		}
		const chosen = this.#window
		if (chosen === undefined || !this.#form.document.accept(submission)) return
		const code = `HL-${this.#sequence}`
		this.#sequence += 1
		this.#codeNode.textContent = code
		this.#summaryNode.textContent = `Baltic Cargo collects ${this.#formatCollection(chosen)}.`
		this.#receiptSection.hidden = false
		returnFocus(this.#formElement, undefined, { fallback: [this.#receiptTitle] })
		this.#formElement.hidden = true
	}

	#onAnother(): void {
		this.#form.destroy()
		this.#formElement.hidden = false
		returnFocus(this.#receiptSection, undefined, { fallback: [this.#formElement] })
		this.#receiptSection.hidden = true
		this.#formElement.reset()
		this.#form = this.#bindForm()
	}

	#onReset(): void {
		this.#busy = false
		this.#anchorDay = undefined
		this.#window = undefined
		this.#bookButton.disabled = false
		this.#reviewBackButton.disabled = false
		this.#failedAlert.hidden = true
		this.#statusOutput.textContent = ''
		this.#papersOutput.textContent = ''
		this.#windowOutput.textContent = 'No days chosen.'
		this.#windowInput.value = ''
	}

	#focusCalendar(): void {
		this.#calendarHost.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
	}

	#formatDay(day: string): string {
		const date = new Date(`${day}T00:00:00Z`)
		return `${date.getUTCDate()} ${this.#monthFormat.format(date)} ${date.getUTCFullYear()}`
	}

	#formatWindow(range: VeneerCalendarRange): string {
		const start = new Date(`${range.start}T00:00:00Z`)
		const end = new Date(`${range.end}T00:00:00Z`)
		if (range.start === range.end) return this.#formatDay(range.start)
		if (
			start.getUTCFullYear() === end.getUTCFullYear() &&
			start.getUTCMonth() === end.getUTCMonth()
		)
			return `${start.getUTCDate()} to ${end.getUTCDate()} ${this.#monthFormat.format(end)} ${end.getUTCFullYear()}`
		return `${start.getUTCDate()} ${this.#monthFormat.format(start)} to ${end.getUTCDate()} ${this.#monthFormat.format(end)} ${end.getUTCFullYear()}`
	}

	#formatCollection(range: VeneerCalendarRange): string {
		const start = new Date(`${range.start}T00:00:00Z`)
		const end = new Date(`${range.end}T00:00:00Z`)
		if (range.start === range.end) return `on ${this.#formatDay(range.start)}`
		if (
			start.getUTCFullYear() === end.getUTCFullYear() &&
			start.getUTCMonth() === end.getUTCMonth()
		)
			return `between ${start.getUTCDate()} and ${end.getUTCDate()} ${this.#monthFormat.format(end)} ${end.getUTCFullYear()}`
		return `between ${start.getUTCDate()} ${this.#monthFormat.format(start)} and ${end.getUTCDate()} ${this.#monthFormat.format(end)} ${end.getUTCFullYear()}`
	}
}
