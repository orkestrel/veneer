import type { MatrixCase } from '@orkestrel/test'
import type {
	VeneerAutocompleteInterface,
	VeneerComboboxInterface,
	VeneerListboxInterface,
	VeneerPaletteInterface,
	VeneerTaggerInterface,
} from '@src/browser'
import {
	buildMatrixSubjects,
	createRecorder,
	filterMatrixDistinct,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
	waitForDelay,
} from '@orkestrel/test'
import { build, createKeyboardEvent, render, sendProtocol } from '@orkestrel/test/browser'
import {
	VENEER_AUTOCOMPLETE_EVENTS,
	VENEER_COMBOBOX_EVENTS,
	VENEER_PALETTE_EVENTS,
	VENEER_TAGGER_EVENTS,
	VeneerListbox,
	createVeneerAutocomplete,
	createVeneerCombobox,
	createVeneerPalette,
	createVeneerTagger,
	readListboxAnatomy,
	createBootstrapAlert,
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createBootstrapButton,
	createBootstrapCarousel,
	createBootstrapCollapse,
	createBootstrapDropdown,
	createVeneer,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPopover,
	createBootstrapScrollspy,
	createBootstrapTab,
	createBootstrapToast,
	createBootstrapTooltip,
} from '@src/browser'
import { describe, expect, it } from 'vitest'
import {
	BROWSER_PROOFS,
	buildButton,
	buildDropdown,
	buildModal,
	createOracle,
	readTouchListeners,
	renderComboboxFixture,
	renderListboxFixture,
	renderPaletteFixture,
	renderStatusFixture,
	DepartureLedger,
} from '../../setupBrowser.js'
import { readDepartures } from '../../setup.js'
import 'bootstrap/dist/css/bootstrap.css'
import guide from '../../../guides/veneer.md?raw'
import autocompleteMatrix from '../../fixtures/matrices/autocomplete.md?raw'
import comboboxMatrix from '../../fixtures/matrices/combobox.md?raw'
import listboxMatrix from '../../fixtures/matrices/listbox.md?raw'
import paletteMatrix from '../../fixtures/matrices/palette.md?raw'
import taggerMatrix from '../../fixtures/matrices/tagger.md?raw'

const ledger = new DepartureLedger(readDepartures(guide, 'Engine departures'), 'integration')

// The two ways a person dismisses the tooltip and the dropdown.
const DISMISSALS: Readonly<
	Record<'outside' | 'leave', (toggle: HTMLElement, outside: HTMLElement) => void>
> = {
	outside: (_toggle, outside) => {
		outside.focus()
		outside.click()
	},
	leave: (toggle, outside) => {
		toggle.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: outside }))
	},
}

const KEY_GUARDS: Readonly<Record<string, KeyboardEventInit>> = {
	nothing: {},
	shift: { shiftKey: true },
	alt: { altKey: true },
	control: { ctrlKey: true },
	meta: { metaKey: true },
	composing: { isComposing: true },
	repeat: { repeat: true },
	prevented: {},
}

const LISTBOX_STATES: Readonly<
	Record<string, (listbox: VeneerListboxInterface, option: HTMLElement) => void>
> = {
	closed: () => undefined,
	armed: (listbox, option) => {
		listbox.activate(option)
	},
	open: (listbox) => {
		listbox.expand()
		listbox.activate(undefined)
	},
	active: (listbox, option) => {
		listbox.expand()
		listbox.activate(option)
	},
	destroyed: (listbox) => listbox.destroy(),
}

const LISTBOX_READINGS: Readonly<Record<string, string>> = {
	'false/false': 'closed',
	'false/true': 'armed',
	'true/false': 'open',
	'true/true': 'active',
}

const LISTBOX_KEYS: Readonly<Record<string, KeyboardEventInit>> = {
	down: { key: 'ArrowDown' },
	up: { key: 'ArrowUp' },
	lower: { key: 'ArrowDown', altKey: true },
	raise: { key: 'ArrowUp', altKey: true },
	home: { key: 'Home' },
	end: { key: 'End' },
	enter: { key: 'Enter' },
	tab: { key: 'Tab' },
	escape: { key: 'Escape' },
}

const LISTBOX_EVENTS: Readonly<
	Record<
		string,
		(listbox: VeneerListboxInterface, option: HTMLElement, outside: HTMLElement) => void
	>
> = {
	expand: (listbox) => {
		listbox.expand()
	},
	collapse: (listbox) => {
		listbox.collapse()
	},
	activate: (listbox, option) => {
		listbox.activate(option)
	},
	clear: (listbox) => {
		listbox.activate(undefined)
	},
	next: (listbox) => {
		listbox.next()
	},
	previous: (listbox) => {
		listbox.previous()
	},
	match: ({ input }) => {
		input.value = 'gd'
		input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	miss: ({ input }) => {
		input.value = 'zz'
		input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	...Object.fromEntries(
		Object.entries(LISTBOX_KEYS).map(([name, options]) => [
			name,
			({ input }: VeneerListboxInterface) => {
				input.dispatchEvent(createKeyboardEvent('keydown', options))
			},
		]),
	),
	press: (_listbox, option) => option.click(),
	leave: (_listbox, _option, outside) => outside.focus(),
	withhold: (_listbox, option) => option.setAttribute('hidden', ''),
	disable: (_listbox, option) => option.setAttribute('aria-disabled', 'true'),
	replace: (listbox) => listbox.listbox.replaceChildren(),
	destroy: (listbox) => listbox.destroy(),
}

const FIELD_TEXT: Readonly<Record<string, string>> = { blank: ' ', match: 'g', miss: 'zz' }

const FIELD_DOORS: Readonly<
	Record<string, (field: VeneerAutocompleteInterface | VeneerComboboxInterface) => void>
> = {
	type: ({ input }) => {
		input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	press: ({ input }) => input.click(),
	show: (field) => {
		field.show()
	},
	down: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown' }))
	},
	up: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowUp' }))
	},
	lower: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
	},
}

const INTERIM_STEPS: Readonly<
	Record<string, (field: VeneerAutocompleteInterface, outside: HTMLElement) => void>
> = {
	nothing: () => undefined,
	hide: (field) => {
		field.hide()
	},
	leave: (_field, outside) => outside.focus(),
	escape: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
	},
}

const AUTOCOMPLETE_CALLS: Readonly<
	Record<string, (field: VeneerAutocompleteInterface, option: HTMLElement) => () => boolean>
> = {
	select: (field, option) => {
		const accepted = field.select(option)
		return () => accepted
	},
	show: (field) => {
		const accepted = field.show()
		return () => accepted
	},
	hide: (field) => {
		const accepted = field.hide()
		return () => accepted
	},
}

const COMBOBOX_TEXT: Readonly<Record<string, string>> = {
	kept: 'Gdańsk',
	blank: '',
	label: 'riga',
	ambiguous: 'Twin port',
	disabled: 'Closed port',
	unmatched: 'zz',
	typed: 'g',
}

const COMBOBOX_SETTLERS: Readonly<
	Record<string, (field: VeneerComboboxInterface, next: HTMLElement) => void>
> = {
	leave: (_field, next) => next.focus(),
	enter: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Enter' }))
	},
}

const COMBOBOX_CALLS: Readonly<Record<string, (field: VeneerComboboxInterface) => () => boolean>> =
	{
		select: (field) => {
			const accepted = field.select(
				requireValue(field.listbox.querySelector<HTMLElement>('[data-vn-value="kiel"]')),
			)
			return () => accepted
		},
		clear: (field) => {
			field.clear()
			const accepted = field.value === '' && field.input.value === ''
			return () => accepted
		},
		refresh: (field) => {
			field.control.value = 'kiel'
			field.refresh()
			return () => field.input.value === field.control.selectedOptions[0]?.label
		},
		show: (field) => {
			const accepted = field.show()
			return () => accepted
		},
		hide: (field) => {
			const accepted = field.hide()
			return () => accepted
		},
	}

const TAGGER_TOKENS: Readonly<Record<string, { readonly text: string; readonly value: string }>> = {
	blank: { text: '  ', value: 'booked' },
	free: { text: 'docked', value: 'docked' },
	value: { text: 'transit', value: 'transit' },
	label: { text: 'in Transit', value: 'transit' },
	withheld: { text: 'Delivered', value: 'Delivered' },
	disabled: { text: 'Held', value: 'Held' },
}

const TAGGER_OUTCOMES: Readonly<Record<string, string>> = {
	add: 'added',
	duplicate: 'duplicate',
	unlisted: 'unlisted',
	maximum: 'maximum',
}

const TAGGER_CALLS: Readonly<Record<string, (field: VeneerTaggerInterface) => () => boolean>> = {
	add: (field) => {
		const accepted = field.add('docked')
		return () => accepted
	},
	remove: (field) => {
		const accepted = field.remove('booked')
		return () => accepted
	},
	refresh: (field) => {
		requireValue(field.control.options[0]).selected = false
		field.refresh()
		return () => field.element.querySelectorAll('li').length === field.values.length
	},
	show: (field) => {
		const accepted = field.show()
		return () => accepted
	},
	hide: (field) => {
		const accepted = field.hide()
		return () => accepted
	},
}

const PALETTE_KEYS: Readonly<Record<string, KeyboardEventInit>> = {
	text: { key: 'k', code: 'KeyK' },
	code: { key: 'л', code: 'KeyK' },
	other: { key: 'j', code: 'KeyJ' },
}

const PALETTE_DOORS: Readonly<
	Record<string, (palette: VeneerPaletteInterface, option: HTMLElement) => void>
> = {
	select: (palette, option) => {
		palette.select(option)
	},
	press: (_palette, option) => {
		option.dispatchEvent(
			new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1 }),
		)
	},
	script: (_palette, option) => option.click(),
}

const PALETTE_VERDICTS: Readonly<Record<string, readonly string[]>> = {
	allowed: [],
	vetoed: [VENEER_PALETTE_EVENTS.select],
	blocked: ['hide.bs.modal'],
}

describe('decision matrix parity', () => {
	it('moves the listbox between the states listbox.md rules for every event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(LISTBOX_STATES),
			event: Object.keys(LISTBOX_EVENTS),
			popup: [true, false],
			automatic: [true, false],
		})) {
			const fixture = renderListboxFixture({ popup: subject.popup === true })
			const outside = build('button', { text: 'Outside' })
			fixture.root.append(outside)
			const option = requireValue(fixture.options[1])
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: subject.automatic === true,
				select: () => undefined,
			})
			try {
				fixture.input.focus()
				requireValue(LISTBOX_STATES[String(subject.from)])(listbox, option)
				requireValue(LISTBOX_EVENTS[String(subject.event)])(listbox, option, outside)
				await Promise.resolve()
				const expanded = fixture.input.getAttribute('aria-expanded') === 'true'
				const descendant = fixture.input.getAttribute('aria-activedescendant')
				expect([listbox.expanded, listbox.active?.id ?? null]).toEqual([expanded, descendant])
				cases.push({
					subject,
					observed: {
						to: listbox.destroyed
							? 'destroyed'
							: requireValue(LISTBOX_READINGS[`${expanded}/${descendant !== null}`]),
					},
				})
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, filterMatrixDistinct(cases))).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'listbox-6', 'to', 'closed'), cases).map(
				({ rule }) => rule,
			),
		).toContain('outcome')
	})

	it('prevents and commits on the listbox keys listbox.md rules under every held key', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Key guards',
		)
		const cases = buildMatrixSubjects({
			from: ['closed', 'armed', 'open', 'active'],
			key: ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Tab', 'Escape'],
			held: ['nothing', 'shift', 'alt', 'control', 'meta', 'composing'],
			popup: [true, false],
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture({ popup: subject.popup === true })
			const commits = createRecorder<readonly [HTMLElement, string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: commits.handler,
			})
			try {
				requireValue(LISTBOX_STATES[String(subject.from)])(
					listbox,
					requireValue(fixture.options[1]),
				)
				const event = createKeyboardEvent('keydown', {
					key: String(subject.key),
					...KEY_GUARDS[String(subject.held)],
				})
				fixture.input.dispatchEvent(event)
				return {
					subject,
					observed: {
						default: event.defaultPrevented ? 'prevented' : 'kept',
						commit: commits.calls[0]?.[1] ?? 'nothing',
					},
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('opens the autocomplete popup over the text autocomplete.md rules for every door', () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Opening',
		)
		const cases = buildMatrixSubjects({
			door: ['type', 'show', 'down', 'up', 'lower'],
			text: Object.keys(FIELD_TEXT),
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture()
			const field = createVeneerAutocomplete(fixture.host)
			try {
				fixture.input.value = requireValue(FIELD_TEXT[String(subject.text)])
				requireValue(FIELD_DOORS[String(subject.door)])(field)
				const listed = fixture.options.filter((option) => !option.hidden)
				return {
					subject,
					observed: {
						popup: fixture.frame.matches(':popover-open') ? 'open' : 'closed',
						active:
							[
								{ name: 'nothing', option: undefined },
								{ name: 'first', option: listed[0] },
								{ name: 'last', option: listed.at(-1) },
							].find(({ option }) => option === field.active)?.name ?? 'another',
					},
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers a remote autocomplete response as autocomplete.md rules after every dismissal', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Remote responses',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			interim: Object.keys(INTERIM_STEPS),
			loading: [true, false],
			results: [true, false],
		})) {
			const fixture = renderListboxFixture()
			const outside = build('button', { text: 'Outside' })
			fixture.root.append(outside)
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.frame.append(
				...(subject.loading === true
					? [build('p', { text: 'Searching', attributes: { 'data-vn-loading': '', hidden: '' } })]
					: []),
			)
			const queries = createRecorder<readonly [CustomEvent<{ readonly signal: AbortSignal }>]>()
			const field = createVeneerAutocomplete(fixture.host, { on: { query: queries.handler } })
			try {
				fixture.input.focus()
				fixture.input.value = 'os'
				requireValue(FIELD_DOORS.type)(field)
				await waitForCondition('the field emits its query', () => queries.count === 1)
				requireValue(INTERIM_STEPS[String(subject.interim)])(field, outside)
				fixture.listbox.replaceChildren(
					...(subject.results === true
						? [build('div', { text: 'Oslo', attributes: { role: 'option' } })]
						: []),
				)
				fixture.host.setAttribute('aria-busy', 'false')
				await waitForDelay(0)
				cases.push({
					subject,
					observed: {
						late: fixture.frame.matches(':popover-open') ? 'open' : 'closed',
						request: queries.calls[0]?.[0].detail.signal.aborted === true ? 'aborted' : 'live',
					},
				})
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers the calls autocomplete.md rules inside each event of an autocomplete commit', () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Reentrant calls',
		)
		const cases = buildMatrixSubjects({
			during: ['idle', 'select', 'input', 'change', 'settled'],
			call: Object.keys(AUTOCOMPLETE_CALLS),
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture()
			const field = createVeneerAutocomplete(fixture.host)
			const answers: Array<() => boolean> = []
			const call = requireValue(AUTOCOMPLETE_CALLS[String(subject.call)])
			const other = requireValue(fixture.options[2])
			const source = {
				select: { target: fixture.host, name: VENEER_AUTOCOMPLETE_EVENTS.select },
				input: { target: fixture.input, name: 'input' },
				change: { target: fixture.input, name: 'change' },
				settled: { target: fixture.host, name: VENEER_AUTOCOMPLETE_EVENTS.change },
				idle: { target: fixture.root, name: 'idle' },
			}
			const entry = requireValue(
				Object.entries(source).find(([name]) => name === subject.during),
			)[1]
			try {
				for (const opened of subject.call === 'hide' ? [field] : []) opened.show()
				entry.target.addEventListener(entry.name, () => answers.push(call(field, other)), {
					once: true,
				})
				fixture.root.dispatchEvent(new Event('idle'))
				for (const option of subject.during === 'idle' ? [] : [requireValue(fixture.options[5])])
					field.select(option)
				return {
					subject,
					observed: { answer: requireValue(answers[0])() ? 'accepted' : 'refused' },
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('settles combobox text as combobox.md rules for every trigger, veto, and earlier refusal', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Settlement',
		)
		const cases = buildMatrixSubjects({
			text: ['kept', 'blank', 'label', 'ambiguous', 'disabled', 'unmatched'],
			empty: ['offered', 'disabled', 'absent'],
			prior: [true, false],
			vetoed: [true, false],
			by: Object.keys(COMBOBOX_SETTLERS),
		}).map((subject): MatrixCase => {
			const fixture = renderComboboxFixture({
				blank: subject.empty !== 'absent',
				value: 'gdansk',
			})
			const closed = new Option('Closed port', 'closed')
			closed.disabled = true
			fixture.control.append(new Option('Twin port', 'one'), new Option('Twin port', 'two'), closed)
			requireValue(fixture.control.options[0]).disabled = subject.empty === 'disabled'
			const field = createVeneerCombobox(fixture.host)
			const settle = requireValue(COMBOBOX_SETTLERS[String(subject.by)])
			try {
				for (const text of subject.prior === true ? ['zz'] : []) {
					fixture.input.focus()
					fixture.input.value = text
					settle(field, fixture.next)
					expect(fixture.input.validity.customError).toBe(true)
				}
				for (const name of subject.vetoed === true ? [VENEER_COMBOBOX_EVENTS.select] : [])
					fixture.host.addEventListener(name, (event) => event.preventDefault())
				fixture.input.focus()
				fixture.input.value = requireValue(COMBOBOX_TEXT[String(subject.text)])
				settle(field, fixture.next)
				expect(fixture.control.validity.customError).toBe(fixture.input.validity.customError)
				return {
					subject,
					observed: {
						value: requireValue(
							{ gdansk: 'kept', riga: 'matched', '': 'emptied' }[field.value],
							`Unexpected value ${field.value}`,
						),
						field:
							[
								{ name: 'blank', text: '' },
								{ name: 'label', text: field.control.selectedOptions[0]?.label },
							].find(({ text }) => text === fixture.input.value)?.name ?? 'typed',
						validity: fixture.input.validity.customError ? 'refused' : 'valid',
					},
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('opens the combobox over the options combobox.md rules for every door', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Opening',
		)
		const cases = buildMatrixSubjects({
			door: Object.keys(FIELD_DOORS),
			text: ['kept', 'typed', 'blank'],
			chosen: [true, false],
		})
			.filter(({ door, text, chosen }) =>
				text === 'kept' ? door !== 'type' : text === 'typed' || chosen === true,
			)
			.map((subject): MatrixCase => {
				const fixture = renderComboboxFixture({ blank: false })
				fixture.control.value = subject.chosen === true ? 'kiel' : ''
				const field = createVeneerCombobox(fixture.host)
				const kept = fixture.input.value
				try {
					fixture.input.value =
						subject.text === 'kept' ? kept : requireValue(COMBOBOX_TEXT[String(subject.text)])
					requireValue(FIELD_DOORS[String(subject.door)])(field)
					const options = Array.from(
						fixture.listbox.querySelectorAll<HTMLElement>('[role="option"]'),
					)
					const listed = options.filter((option) => !option.hidden)
					expect(field.visible).toBe(true)
					return {
						subject,
						observed: {
							listed: listed.length === options.length ? 'every' : 'matches',
							active:
								[
									{ name: 'nothing', option: undefined },
									{ name: 'chosen', option: field.option },
									{ name: 'first', option: listed[0] },
									{ name: 'last', option: listed.at(-1) },
								].find(({ option }) => option === field.active)?.name ?? 'another',
						},
					}
				} finally {
					field.destroy()
					fixture.root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers the calls combobox.md rules inside each event of a combobox commit', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Reentrant calls',
		)
		const cases = buildMatrixSubjects({
			during: ['idle', 'select', 'input', 'change', 'settled'],
			call: Object.keys(COMBOBOX_CALLS),
		}).map((subject): MatrixCase => {
			const fixture = renderComboboxFixture({ value: 'gdansk' })
			const field = createVeneerCombobox(fixture.host)
			const commits = subject.during === 'idle' ? [] : ['riga']
			const answers: Array<() => boolean> = []
			const call = requireValue(COMBOBOX_CALLS[String(subject.call)])
			const source = {
				select: { target: fixture.host, name: VENEER_COMBOBOX_EVENTS.select },
				input: { target: fixture.control, name: 'input' },
				change: { target: fixture.control, name: 'change' },
				settled: { target: fixture.host, name: VENEER_COMBOBOX_EVENTS.change },
				idle: { target: fixture.root, name: 'idle' },
			}
			const entry = requireValue(
				Object.entries(source).find(([name]) => name === subject.during),
			)[1]
			try {
				for (const opened of subject.call === 'hide' ? [field] : []) opened.show()
				entry.target.addEventListener(entry.name, () => answers.push(call(field)), { once: true })
				fixture.root.dispatchEvent(new Event('idle'))
				for (const value of commits)
					field.select(
						requireValue(fixture.listbox.querySelector<HTMLElement>(`[data-vn-value="${value}"]`)),
					)
				return {
					subject,
					observed: { answer: requireValue(answers[0])() ? 'accepted' : 'refused' },
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('opens and closes the palette on the shortcut palette.md rules under every guard', () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Shortcut',
		)
		const cases = buildMatrixSubjects({
			held: ['control', 'meta', 'nothing', 'alt', 'shift'],
			key: Object.keys(PALETTE_KEYS),
			fault: ['nothing', 'repeat', 'composing', 'prevented'],
			other: [true, false],
			phase: ['hidden', 'shown'],
		}).map((subject): MatrixCase => {
			const fixture = renderPaletteFixture()
			const palette = createVeneerPalette(fixture.host, { key: 'k' })
			const dialog = buildModal({ id: 'other-dialog' }).element
			document.body.append(dialog)
			const other = createBootstrapModal(dialog)
			const stop = new AbortController()
			try {
				for (const modal of [
					...(subject.phase === 'shown' ? [palette.modal] : []),
					...(subject.other === true ? [other] : []),
				])
					modal.show()
				const event = createKeyboardEvent('keydown', {
					...PALETTE_KEYS[String(subject.key)],
					ctrlKey: ['control', 'alt', 'shift'].includes(String(subject.held)),
					...KEY_GUARDS[String(subject.held)],
					...KEY_GUARDS[String(subject.fault)],
				})
				for (const target of subject.fault === 'prevented' ? [window] : [])
					target.addEventListener('keydown', (key) => key.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				document.body.dispatchEvent(event)
				return {
					subject,
					observed: {
						act:
							palette.modal.phase === subject.phase
								? 'nothing'
								: palette.modal.visible
									? 'opens'
									: 'closes',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				}
			} finally {
				stop.abort()
				palette.destroy()
				other.destroy()
				dialog.remove()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('runs a palette option as often as palette.md rules in every phase', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Activation',
		)
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({
				phase: ['shown'],
				target: ['source', 'copy', 'stale', 'disabled', 'foreign'],
				verdict: Object.keys(PALETTE_VERDICTS),
				by: Object.keys(PALETTE_DOORS),
			}).filter(({ target, by }) => target !== 'foreign' || by === 'select'),
			...buildMatrixSubjects({
				phase: ['hiding', 'showing'],
				target: ['source'],
				verdict: ['allowed'],
				by: Object.keys(PALETTE_DOORS),
			}),
			{ phase: 'hidden', target: 'source', verdict: 'allowed', by: 'select' },
		]) {
			const animated = subject.phase === 'hiding' || subject.phase === 'showing'
			const fixture = renderPaletteFixture({ fade: animated })
			const palette = createVeneerPalette(fixture.host)
			const source = requireValue(fixture.options[4])
			const foreign = build('div', { attributes: { role: 'option' } })
			fixture.root.append(foreign)
			const clicks = createRecorder<readonly [Event]>()
			try {
				for (const modal of subject.phase === 'shown' ? [palette.modal] : []) {
					modal.show()
					palette.select(source)
					modal.show()
				}
				for (const modal of animated ? [palette.modal] : []) modal.show()
				for (const modal of subject.phase === 'hiding' ? [palette.modal] : []) {
					await waitForCondition('the palette shows', () => modal.phase === 'shown')
					modal.hide()
				}
				expect(palette.modal.phase).toBe(subject.phase)
				const targets: Readonly<Record<string, HTMLElement | null | undefined>> = {
					source,
					copy: fixture.recent?.querySelector<HTMLElement>('[role="option"]'),
					stale: fixture.recent?.querySelector<HTMLElement>('[role="option"]'),
					disabled: fixture.options[7],
					foreign,
				}
				for (const option of subject.target === 'stale' ? [source] : [])
					option.setAttribute('aria-disabled', 'true')
				for (const name of requireValue(PALETTE_VERDICTS[String(subject.verdict)]))
					fixture.host.addEventListener(name, (event) => event.preventDefault())
				fixture.root.addEventListener('click', clicks.handler)
				const target = requireValue(targets[String(subject.target)])
				requireValue(PALETTE_DOORS[String(subject.by)])(palette, target)
				await waitForCondition(
					'the palette settles',
					() => palette.modal.phase === 'shown' || palette.modal.phase === 'hidden',
				)
				cases.push({
					subject,
					observed: {
						runs: ['never', 'once'][clicks.count] ?? 'again',
						shown: palette.modal.phase,
					},
				})
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('admits and refuses tagger tokens in the order tagger.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tagger', taggerMatrix),
			(row) => row.section === 'Admission',
		)
		const flags = [true, false]
		const settled = createRecorder<readonly [string]>()
		const entries = buildMatrixSubjects({
			available: flags,
			token: Object.keys(TAGGER_TOKENS),
			held: flags,
			strict: flags,
			full: flags,
		}).map((subject) => {
			const token = requireValue(TAGGER_TOKENS[String(subject.token)])
			const held = subject.held === true ? [token.value] : []
			const fixture = renderStatusFixture({ held })
			const reasons = createRecorder<readonly [string]>()
			const field = createVeneerTagger(fixture.host, {
				strict: subject.strict === true,
				maximum: subject.full === true ? held.length : held.length + 1,
				describe: ({ reason }) => {
					reasons.handler(reason)
					return reason
				},
			})
			reasons.clear()
			expect(field.show()).toBe(true)
			fixture.input.value = token.text
			fixture.input.readOnly = subject.available !== true
			const accepted = field.add(token.text)
			reasons.clear()
			return {
				subject,
				fixture,
				field,
				reasons,
				accepted,
				popup: field.visible ? 'open' : 'closed',
				text: fixture.input.value === '' ? 'cleared' : 'kept',
			}
		})
		const last = renderStatusFixture()
		const sentinel = createVeneerTagger(last.host, {
			describe: ({ reason }) => {
				settled.handler(reason)
				return reason
			},
		})
		try {
			sentinel.add('docked')
			await waitForCondition('every notice settles', () =>
				settled.calls.some(([reason]) => reason === 'add'),
			)
			const cases = entries.map(({ subject, reasons, accepted, popup, text }): MatrixCase => {
				const outcome =
					TAGGER_OUTCOMES[reasons.calls.find(([reason]) => reason !== 'label')?.[0] ?? ''] ??
					'ignored'
				expect(outcome === 'added').toBe(accepted)
				return { subject, observed: { outcome, popup, text } }
			})
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		} finally {
			sentinel.destroy()
			last.root.remove()
			for (const { field, fixture } of entries) {
				field.destroy()
				fixture.root.remove()
			}
		}
	})

	it('acts on the tagger field keys tagger.md rules under every guard', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tagger', taggerMatrix),
			(row) => row.section === 'Field keys',
		)
		const flags = [true, false]
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			key: ['Enter', 'Backspace', 'ArrowLeft'],
			guard: ['nothing', 'shift', 'control', 'meta', 'alt', 'composing', 'prevented'],
			draft: flags,
			active: flags,
			tokens: flags,
		})) {
			const held = subject.tokens === true ? ['booked'] : []
			const fixture = renderStatusFixture({ held })
			const field = createVeneerTagger(fixture.host)
			const stop = new AbortController()
			try {
				field.show()
				for (const value of subject.active === true ? ['transit'] : [])
					requireValue(field.choices).activate(fixture.option(value))
				fixture.input.value = subject.draft === true ? 'docked' : ''
				fixture.input.setSelectionRange(0, 0)
				for (const target of subject.guard === 'prevented' ? [window] : [])
					target.addEventListener('keydown', (key) => key.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				const event = createKeyboardEvent('keydown', {
					key: String(subject.key),
					...KEY_GUARDS[String(subject.guard)],
				})
				fixture.input.dispatchEvent(event)
				const entered = document.activeElement?.closest('[data-vn-tokens]') ?? null
				await waitForDelay(0)
				const values = field.values.map(({ value }) => value)
				cases.push({
					subject,
					observed: {
						act:
							[
								{ name: 'enters', done: entered !== null },
								{ name: 'adds', done: values.includes('docked') },
								{ name: 'picks', done: values.includes('transit') },
								{ name: 'removes', done: values.length < held.length },
							].find(({ done }) => done)?.name ?? 'nothing',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				})
			} finally {
				stop.abort()
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers the calls tagger.md rules inside each event of a tagger commit', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tagger', taggerMatrix),
			(row) => row.section === 'Reentrant calls',
		)
		const cases = buildMatrixSubjects({
			during: ['idle', 'input', 'change', 'settled'],
			call: Object.keys(TAGGER_CALLS),
		}).map((subject): MatrixCase => {
			const fixture = renderStatusFixture({ held: ['booked'] })
			const field = createVeneerTagger(fixture.host)
			const commits = subject.during === 'idle' ? [] : ['transit']
			const answers: Array<() => boolean> = []
			const call = requireValue(TAGGER_CALLS[String(subject.call)])
			const source = {
				input: { target: fixture.control, name: 'input' },
				change: { target: fixture.control, name: 'change' },
				settled: { target: fixture.host, name: VENEER_TAGGER_EVENTS.change },
				idle: { target: fixture.root, name: 'idle' },
			}
			const entry = requireValue(
				Object.entries(source).find(([name]) => name === subject.during),
			)[1]
			try {
				for (const opened of subject.call === 'hide' ? [field] : []) opened.show()
				entry.target.addEventListener(entry.name, () => answers.push(call(field)), { once: true })
				fixture.root.dispatchEvent(new Event('idle'))
				for (const value of commits) field.add(value)
				return {
					subject,
					observed: { answer: requireValue(answers[0])() ? 'accepted' : 'refused' },
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})
})

describe('browser composition', () => {
	it('retains each touch workaround owner through overlap and first release', async () => {
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const markup =
			'<section><button title="Hint" data-bs-animation="false">Hint</button><div class="dropdown"><button data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu">Menu</div></div></section>'
		const native = await createOracle({ plugin: 'Tooltip', markup })
		const oracle = await createOracle({ plugin: 'Tooltip', markup })
		const tip = createBootstrapTooltip(
			requireValue(native.root.querySelector<HTMLElement>('[title]')),
		)
		const dropdown = createBootstrapDropdown(
			requireValue(native.root.querySelector<HTMLElement>('[data-bs-toggle]')),
		)
		const expectedTip = oracle.construct(
			requireValue(oracle.root.querySelector('[title]')),
			'Tooltip',
		)
		const expectedDropdown = oracle.construct(
			requireValue(oracle.root.querySelector('[data-bs-toggle]')),
			'Dropdown',
		)
		const actual: string[] = []
		const expected: string[] = []
		try {
			expect('ontouchstart' in native.document.documentElement).toBe(true)
			for (const { component, peer, method } of [
				{ component: tip, peer: expectedTip, method: 'show' },
				{ component: dropdown, peer: expectedDropdown, method: 'show' },
				{ component: tip, peer: expectedTip, method: 'hide' },
				{ component: dropdown, peer: expectedDropdown, method: 'hide' },
			] as const) {
				component[method]()
				peer.call(method)
				actual.push(
					String(await readTouchListeners(requireValue(native.root.querySelector('section')))),
				)
				expected.push(
					String(await readTouchListeners(requireValue(oracle.root.querySelector('section')))),
				)
			}
			expect(actual).toEqual(['1', '2', '1', '0'])
			expect(expected).toEqual(['1', '1', '0', '0'])
			expect(
				ledger.compare(
					[
						{
							label: 'touch-ownership',
							readings: expected.map((value, index) => ({
								path: 'host',
								property: String(index),
								value,
							})),
						},
					],
					[
						{
							label: 'touch-ownership',
							readings: actual.map((value, index) => ({
								path: 'host',
								property: String(index),
								value,
							})),
						},
					],
					ledger.rows.filter((row) => row.scenario === 'touch-ownership'),
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			tip.destroy()
			dropdown.destroy()
			native.destroy()
			oracle.destroy()
			await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: false })
		}
	})
	it('restores and migrates a single replacement tip title with Bootstrap final state', async () => {
		const host = build('button', { text: 'Help', attributes: { title: 'Helpful title' } })
		document.body.append(host)
		const oracle = await createOracle({ plugin: 'Tooltip', markup: host.outerHTML })
		const expectedHost = requireValue(oracle.root.querySelector('button'))
		const expected = oracle.construct(expectedHost, 'Tooltip')
		const initial = createBootstrapTooltip(host)
		const recorder = new MutationObserver(() => undefined)
		recorder.observe(host, {
			attributes: true,
			attributeOldValue: true,
			attributeFilter: ['title'],
		})
		const replacement = createBootstrapTooltip(host, { animation: false })
		try {
			expect(initial.destroyed).toBe(true)
			expect(recorder.takeRecords().map((record) => record.oldValue)).toEqual([
				null,
				'Helpful title',
			])
			expected.call('dispose')
			const rebuilt = oracle.construct(expectedHost, 'Tooltip', { animation: false })
			expect(host.getAttribute('title')).toBe(expectedHost.getAttribute('title'))
			expect(host.getAttribute('data-bs-original-title')).toBe(
				expectedHost.getAttribute('data-bs-original-title'),
			)
			expect(host.hasAttribute('title')).toBe(false)
			rebuilt.call('dispose')
		} finally {
			recorder.disconnect()
			replacement.destroy()
			initial.destroy()
			oracle.destroy()
			host.remove()
		}
	})
	it.each([false, true])(
		'keeps a factory tooltip and dropdown independent across hover and click, open first %s',
		async (openFirst) => {
			for (const closeFirst of [false, true]) {
				const fixture = buildDropdown()
				fixture.toggle.setAttribute('title', 'Menu help')
				fixture.toggle.setAttribute('aria-describedby', 'author-help')
				fixture.toggle.style.setProperty('anchor-name', '--author-menu')
				const outside = build('button', { text: 'Outside' })
				fixture.element.append(outside)
				document.body.append(fixture.element)
				const scope = createVeneer(fixture.element, { plugins: createBootstrapPlugins() })
				const dropdown = createBootstrapDropdown(fixture.toggle)
				const tooltip = createBootstrapTooltip(fixture.toggle, { animation: false })
				try {
					for (const toggle of openFirst ? [fixture.toggle] : []) toggle.click()
					fixture.toggle.dispatchEvent(
						new MouseEvent('mouseover', { bubbles: true, relatedTarget: outside }),
					)
					for (const toggle of openFirst ? [] : [fixture.toggle]) toggle.click()
					await waitForCondition(
						'tooltip and dropdown open',
						() => tooltip.phase === 'shown' && dropdown.visible,
					)
					const panel = requireValue(tooltip.panel)
					const tipAnchor = panel.style.getPropertyValue('position-anchor')
					const menuAnchor = fixture.menu.style.getPropertyValue('position-anchor')
					expect(
						fixture.toggle.style.getPropertyValue('anchor-name').split(/,\s*/u).sort(),
					).toEqual(['--author-menu', tipAnchor, menuAnchor].sort())
					expect(fixture.toggle.getAttribute('aria-describedby')?.split(/\s+/u)).toEqual([
						'author-help',
						panel.id,
					])
					expect(document.activeElement).toBe(fixture.toggle)
					const [first, second] = closeFirst
						? [DISMISSALS.outside, DISMISSALS.leave]
						: [DISMISSALS.leave, DISMISSALS.outside]
					first(fixture.toggle, outside)
					expect(tooltip.visible).toBe(true)
					expect(dropdown.visible).toBe(!closeFirst)
					expect(
						fixture.toggle.style.getPropertyValue('anchor-name').split(/,\s*/u).sort(),
					).toEqual(
						(closeFirst
							? ['--author-menu', tipAnchor]
							: ['--author-menu', tipAnchor, menuAnchor]
						).sort(),
					)
					second(fixture.toggle, outside)
					await waitForCondition(
						'tooltip and dropdown closed',
						() => tooltip.phase === 'hidden' && !dropdown.visible,
					)
					expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe('--author-menu')
					expect(fixture.toggle.getAttribute('aria-describedby')).toBe('author-help')
					expect(document.activeElement).toBe(outside)
				} finally {
					tooltip.destroy()
					dropdown.destroy()
					scope.destroy()
					fixture.element.remove()
				}
			}
		},
	)
	it('requires every departure scenario to be claimed by its named proof filter', () => {
		const rows = readDepartures(guide, 'Engine departures')
		const control = {
			...requireValue(rows[0]),
			scenario: 'unclaimed-mechanic',
			proof: 'bootstrap/BootstrapButton.test.ts: planted control',
		}
		const unclaimed = [...rows, control].filter((row) => {
			const source = BROWSER_PROOFS[`./src/browser/${row.proof.split(':')[0]}`]
			if (typeof source !== 'string') return true
			return (
				!source.includes(`row.scenario === '${row.scenario}'`) &&
				!source.includes('ledger.rows.filter((row) => row.scenario === label)') &&
				!Array.from({ length: row.scenario.length }, (_, index) =>
					row.scenario.slice(0, index + 1),
				).some((prefix) => source.includes(`row.scenario.startsWith('${prefix}')`))
			)
		})
		expect(unclaimed.map((row) => row.scenario)).toEqual(['unclaimed-mechanic'])
	})
	it('drives every plugin on one page through the document scope and releases the page', async () => {
		const root = render(`
			<div class="alert show" id="notice"><button data-bs-dismiss="alert">Dismiss alert</button></div>
			<button id="pressed" data-bs-toggle="button">Toggle</button>
			<button id="open-modal" data-bs-toggle="modal" data-bs-target="#dialog">Open modal</button>
			<div id="dialog" class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
				<div class="dropdown"><button id="menu" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu"><button class="dropdown-item">Action</button></div></div>
				<button id="hint" data-bs-toggle="tooltip" data-bs-trigger="click" data-bs-animation="false" title="Helpful hint">Hint</button>
				<button data-bs-dismiss="modal">Close modal</button>
			</div></div></div>
			<nav class="nav"><button id="disclosure-tab" class="nav-link active" data-bs-toggle="tab" data-bs-target="#disclosure-pane">Disclosure</button><button id="message-tab" class="nav-link" data-bs-toggle="tab" data-bs-target="#message-pane">Message</button></nav>
			<div class="tab-content"><div class="tab-pane active show" id="disclosure-pane"><button id="expand" data-bs-toggle="collapse" data-bs-target="#details">Expand</button><div id="details" class="collapse"><p>Details</p></div></div>
			<div class="tab-pane" id="message-pane"><div id="message" class="toast show" data-bs-animation="false" data-bs-autohide="false"><button data-bs-dismiss="toast">Dismiss toast</button></div></div></div>
			<div id="slides" class="carousel"><div class="carousel-inner"><div class="carousel-item active">First slide</div><div class="carousel-item">Second slide</div></div><button id="next" data-bs-target="#slides" data-bs-slide="next">Next</button></div>
			<button id="open-panel" data-bs-toggle="offcanvas" data-bs-target="#panel">Open panel</button><div id="panel" class="offcanvas offcanvas-start" tabindex="-1"><button data-bs-dismiss="offcanvas">Close panel</button></div>
			<button id="help" data-bs-toggle="popover" data-bs-animation="false" data-bs-content="More information">Help</button>
			<nav id="chapters"><a href="#chapter-one">One</a><a id="chapter-link" href="#chapter-two">Two</a></nav>
			<div id="reader" data-bs-spy="scroll" data-bs-target="#chapters" data-bs-smooth-scroll="true" style="height:100px;overflow:auto"><section id="chapter-one" style="height:250px">One</section><section id="chapter-two" style="height:250px">Two</section></div>
		`)
		document.body.append(root)
		const engine = createVeneer(document, {
			plugins: [
				...createBootstrapPlugins(),
				createBootstrapTooltipPlugin({ boot: true }),
				createBootstrapPopoverPlugin({ boot: true }),
			],
		})
		try {
			const alert = createBootstrapAlert(requireValue(root.querySelector<HTMLElement>('#notice')))
			const tooltip = createBootstrapTooltip(requireValue(root.querySelector<HTMLElement>('#hint')))
			const popover = createBootstrapPopover(requireValue(root.querySelector<HTMLElement>('#help')))
			const spy = createBootstrapScrollspy(requireValue(root.querySelector<HTMLElement>('#reader')))
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="alert"]')).click()
			expect(alert.destroyed).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#pressed')).click()
			const button = createBootstrapButton(
				requireValue(root.querySelector<HTMLElement>('#pressed')),
			)
			expect(button.active).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#open-modal')).click()
			const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('#dialog')))
			await waitForCondition('modal opened', () => modal.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('#menu')).click()
			const dropdown = createBootstrapDropdown(
				requireValue(root.querySelector<HTMLElement>('#menu')),
			)
			expect(dropdown.visible).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#hint')).click()
			await waitForCondition('tooltip opened', () => tooltip.visible)
			expect(tooltip.visible).toBe(true)
			expect(dropdown.visible).toBe(false)
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="modal"]')).click()
			await waitForCondition(
				'modal and tooltip closed',
				() => modal.phase === 'hidden' && !tooltip.visible,
			)
			requireValue(root.querySelector<HTMLElement>('#expand')).click()
			const collapse = createBootstrapCollapse(
				requireValue(root.querySelector<HTMLElement>('#details')),
			)
			await waitForCondition('collapse opened', () => collapse.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('#message-tab')).click()
			const tab = createBootstrapTab(requireValue(root.querySelector<HTMLElement>('#message-tab')))
			expect(tab.active).toBe(true)
			expect(tab.panel?.id).toBe('message-pane')
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="toast"]')).click()
			const toast = createBootstrapToast(requireValue(root.querySelector<HTMLElement>('#message')))
			expect(toast.visible).toBe(false)
			requireValue(root.querySelector<HTMLElement>('#next')).click()
			const carousel = createBootstrapCarousel(
				requireValue(root.querySelector<HTMLElement>('#slides')),
			)
			expect(carousel.index).toBe(1)
			requireValue(root.querySelector<HTMLElement>('#open-panel')).click()
			const offcanvas = createBootstrapOffcanvas(
				requireValue(root.querySelector<HTMLElement>('#panel')),
			)
			await waitForCondition('offcanvas opened', () => offcanvas.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="offcanvas"]')).click()
			await waitForCondition('offcanvas closed', () => offcanvas.phase === 'hidden')
			requireValue(root.querySelector<HTMLElement>('#help')).click()
			await waitForCondition('popover opened', () => popover.visible)
			expect(popover.visible).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#chapter-link')).click()
			await waitForCondition(
				'scrollspy selected second chapter',
				() => spy.current?.id === 'chapter-link',
			)
			engine.destroy()
			for (const component of [
				alert,
				button,
				carousel,
				collapse,
				dropdown,
				modal,
				offcanvas,
				popover,
				spy,
				tab,
				toast,
				tooltip,
			])
				expect(component.destroyed).toBe(true)
			expect(
				document.querySelector('.tooltip, .popover, .modal-backdrop, .offcanvas-backdrop'),
			).toBeNull()
		} finally {
			engine.destroy()
			root.remove()
		}
	})

	it('closes a modal dropdown from outside its scope and destroys only the nested components', async () => {
		const root = build('section')
		const modal = buildModal()
		const dropdown = buildDropdown()
		const nestedButton = buildButton({ id: 'nested-button' })
		const outerButton = buildButton({ id: 'outer-button' })
		requireValue(modal.element.querySelector('.modal-content')).append(
			dropdown.element,
			nestedButton.element,
		)
		root.append(modal.element, outerButton.element)
		document.body.append(root)
		const documentScope = createVeneer(document, { plugins: createBootstrapPlugins() })
		const nestedScope = createVeneer(modal.element, { plugins: createBootstrapPlugins() })
		const notifications = createRecorder<readonly [Event]>()
		nestedButton.element.addEventListener('toggle.vn.button', notifications.handler)
		try {
			expect(createVeneer(document, { plugins: createBootstrapPlugins() })).toBe(documentScope)
			expect(createVeneer(modal.element, { plugins: createBootstrapPlugins() })).toBe(nestedScope)
			createBootstrapModal(modal.element).show()
			await waitForCondition('modal opened', () => modal.element.classList.contains('show'))
			nestedButton.element.click()
			expect(notifications.count).toBe(1)
			const inner = createBootstrapButton(nestedButton.element)
			expect(inner.active).toBe(true)
			dropdown.toggle.click()
			const menu = createBootstrapDropdown(dropdown.toggle)
			expect(menu.visible).toBe(true)
			outerButton.element.click()
			expect(menu.visible).toBe(false)
			const outer = createBootstrapButton(outerButton.element)
			expect(outer.active).toBe(true)
			nestedScope.destroy()
			expect(inner.destroyed).toBe(true)
			expect(menu.destroyed).toBe(true)
			expect(outer.destroyed).toBe(false)
			outerButton.element.click()
			expect(outer.active).toBe(false)
			nestedButton.element.click()
			expect(notifications.count).toBe(2)
			const replacement = createBootstrapButton(nestedButton.element)
			expect(replacement).not.toBe(inner)
			documentScope.destroy()
			expect(outer.destroyed).toBe(true)
			expect(replacement.destroyed).toBe(true)
		} finally {
			createBootstrapModal(modal.element).destroy()
			nestedScope.destroy()
			documentScope.destroy()
			root.remove()
		}
	})
	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
