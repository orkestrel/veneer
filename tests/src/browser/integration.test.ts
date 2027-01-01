import type { FormSubmission } from '@orkestrel/form'
import type { GridInterface } from '@orkestrel/table'
import type { MatrixCase } from '@orkestrel/test'
import type {
	ComponentContract,
	BootstrapAlertOptions,
	BootstrapCollapseInterface,
	BootstrapDropdownInterface,
	BootstrapDropdownOptions,
	BootstrapModalInterface,
	BootstrapOffcanvasInterface,
	BootstrapPopoverInterface,
	BootstrapToastInterface,
	BootstrapTooltipInterface,
	FocusReturnOptions,
	VeneerComponentInterface,
	VeneerAttachEventMap,
	VeneerAttachInterface,
	VeneerAutocompleteInterface,
	VeneerComboboxInterface,
	VeneerConfirmInterface,
	VeneerCopierEventMap,
	VeneerCopierInterface,
	VeneerCopierOptions,
	VeneerDragInterface,
	VeneerDragOptions,
	VeneerFormInterface,
	VeneerIntakeBatch,
	VeneerIntakeEventMap,
	VeneerIntakeInterface,
	VeneerListboxInterface,
	VeneerListboxQuery,
	VeneerMenuInterface,
	VeneerPaletteInterface,
	VeneerPasswordInterface,
	VeneerResizerInterface,
	VeneerSplitterInterface,
	VeneerTableInterface,
	VeneerTaggerInterface,
	VeneerTimerEventMap,
	VeneerTimerInterface,
	VeneerTimerOptions,
	VeneerCalendarEventMap,
	VeneerCalendarInterface,
	VeneerToasterInterface,
	VeneerToasterSeverity,
	VeneerTreeInterface,
	VeneerWizardInterface,
} from '@src/browser'
import { attempt } from '@orkestrel/contract'
import { createForm, extractChanges } from '@orkestrel/form'
import { createGrid } from '@orkestrel/table'
import {
	buildMatrixSubjects,
	captureError,
	createRecorder,
	filterMatrixDistinct,
	filterMatrixRows,
	parseMatrix,
	replaceMatrixOutcome,
	requireValue,
	scanMatrixCases,
	waitForCondition,
	waitForDelay,
	waitForEvent,
} from '@orkestrel/test'
import {
	adoptSheet,
	build,
	createDragEvent,
	createKeyboardEvent,
	createPointerEvent,
	parkPointer,
	pressKeys,
	readProtocolPoint,
	readStyle,
	releaseMedia,
	releaseTouch,
	render,
	sendProtocol,
	stageMedia,
	tapTouch,
	waitForFrame,
} from '@orkestrel/test/browser'
import {
	BOOTSTRAP_DROPDOWN_HOVER_DELAY,
	VENEER_AUTOCOMPLETE_EVENTS,
	VENEER_CALENDAR_EVENTS,
	VENEER_COMBOBOX_EVENTS,
	VENEER_CONFIRM_DEFAULTS,
	VENEER_CONFIRM_EVENTS,
	VENEER_FORM_EVENTS,
	VENEER_ATTACH_EVENTS,
	VENEER_INTAKE_EVENTS,
	VENEER_LISTBOX_STATUS_DELAY,
	VENEER_PALETTE_EVENTS,
	VENEER_PASSWORD_EVENTS,
	VENEER_PASSWORD_RULES,
	VENEER_RESIZER_EVENTS,
	VENEER_SPLITTER_EVENTS,
	VENEER_TABLE_EVENTS,
	VENEER_TAGGER_EVENTS,
	VENEER_CLOCK_EVENTS,
	VENEER_TIME_EVENTS,
	VENEER_TIMER_EVENTS,
	VENEER_TREE_EVENTS,
	VENEER_TREE_PREFIX_DURATION,
	VENEER_WIZARD_EVENTS,
	VeneerListbox,
	VeneerRegistry,
	VeneerTree,
	createVeneerAttach,
	createVeneerAutocomplete,
	createVeneerAutocompletePlugin,
	createVeneerCalendar,
	createVeneerCombobox,
	createVeneerConfirm,
	createVeneerCopier,
	createVeneerDrag,
	createVeneerDragPlugin,
	createVeneerEditor,
	createVeneerForm,
	createVeneerFormPlugin,
	createVeneerFullscreen,
	createVeneerIntake,
	createVeneerInterval,
	createVeneerMenuPlugin,
	createVeneerPalette,
	createVeneerPalettePlugin,
	createVeneerPassword,
	createVeneerResizer,
	createVeneerSplitter,
	createVeneerTable,
	createVeneerTagger,
	createVeneerClock,
	createVeneerTime,
	createVeneerTimer,
	createVeneerToaster,
	createVeneerTreePlugin,
	createVeneerWake,
	createVeneerWizard,
	createVeneerPlayer,
	createVeneerPopout,
	createVeneerOverflowPlugin,
	createVeneerRovePlugin,
	describeListboxCount,
	destroyComponent,
	describeTaggerNotice,
	readListboxAnatomy,
	returnFocus,
	createBootstrapAlert,
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createBootstrapButton,
	createBootstrapCarousel,
	createBootstrapCollapse,
	createBootstrapCollapsePlugin,
	createBootstrapDropdown,
	createBootstrapDropdownPlugin,
	createVeneer,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapPopover,
	createBootstrapScrollspy,
	createBootstrapTab,
	createBootstrapToast,
	createBootstrapToastPlugin,
	createVeneerToasterPlugin,
	createBootstrapTooltip,
} from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, isVeneerError } from '@src/core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { page as browserPage, commands, server, userEvent } from 'vitest/browser'
import {
	BROWSER_PROOFS,
	COMPONENT_WAIT,
	buildButton,
	buildDragHandlers,
	buildDropdown,
	buildModal,
	createAdapterFormDocument,
	createAdapterTableDocument,
	createCommandButton,
	createOracle,
	dispatchFilesDrop,
	dispatchIntakeSelection,
	dragMouse,
	findCalendarDay,
	findWizardStep,
	observeWizard,
	readOverflow,
	readRove,
	resizeOverflow,
	resizeWindow,
	buildSilence,
	observePlayer,
	recordClip,
	renderAlone,
	nameCalendarValue,
	pressMouse,
	readCDPField,
	readListboxOptions,
	readTouchListeners,
	recordWindowErrors,
	releaseMouse,
	releaseNativeDrag,
	renderAttachFixture,
	renderComboboxFixture,
	renderDetailTable,
	renderDragGroup,
	driveIntervalSettlement,
	renderIntakeFixture,
	renderIntervalFixture,
	renderListboxFixture,
	renderPaletteFixture,
	renderResizerFixture,
	renderSplitterFixture,
	renderStatusFixture,
	renderTagsFixture,
	renderTreeOutline,
	VUE_ENGINES,
	buildVueEngine,
	DepartureLedger,
} from '../../setupBrowser.js'
import { readDepartures, readSkillFences } from '../../setup.js'
import 'bootstrap/dist/css/bootstrap.css'
import guide from '../../../guides/veneer.md?raw'
import patterns from '../../../skills/enterprise-veneer/references/patterns.md?raw'
import attachMatrix from '../../fixtures/matrices/attach.md?raw'
import autocompleteMatrix from '../../fixtures/matrices/autocomplete.md?raw'
import calendarMatrix from '../../fixtures/matrices/calendar.md?raw'
import closerMatrix from '../../fixtures/matrices/closer.md?raw'
import comboboxMatrix from '../../fixtures/matrices/combobox.md?raw'
import collapseMatrix from '../../fixtures/matrices/collapse.md?raw'
import confirmMatrix from '../../fixtures/matrices/confirm.md?raw'
import copierMatrix from '../../fixtures/matrices/copier.md?raw'
import listboxMatrix from '../../fixtures/matrices/listbox.md?raw'
import dragMatrix from '../../fixtures/matrices/drag.md?raw'
import dropdownMatrix from '../../fixtures/matrices/dropdown.md?raw'
import formMatrix from '../../fixtures/matrices/form.md?raw'
import intakeMatrix from '../../fixtures/matrices/intake.md?raw'
import intervalMatrix from '../../fixtures/matrices/interval.md?raw'
import menuMatrix from '../../fixtures/matrices/menu.md?raw'
import paletteMatrix from '../../fixtures/matrices/palette.md?raw'
import passwordMatrix from '../../fixtures/matrices/password.md?raw'
import playerMatrix from '../../fixtures/matrices/player.md?raw'
import pressedMatrix from '../../fixtures/matrices/pressed.md?raw'
import regainMatrix from '../../fixtures/matrices/regain.md?raw'
import resetMatrix from '../../fixtures/matrices/reset.md?raw'
import resizerMatrix from '../../fixtures/matrices/resizer.md?raw'
import returnMatrix from '../../fixtures/matrices/return.md?raw'
import roveMatrix from '../../fixtures/matrices/rove.md?raw'
import overflowMatrix from '../../fixtures/matrices/overflow.md?raw'
import splitterMatrix from '../../fixtures/matrices/splitter.md?raw'
import tableMatrix from '../../fixtures/matrices/table.md?raw'
import taggerMatrix from '../../fixtures/matrices/tagger.md?raw'
import clockMatrix from '../../fixtures/matrices/clock.md?raw'
import timeMatrix from '../../fixtures/matrices/time.md?raw'
import timerMatrix from '../../fixtures/matrices/timer.md?raw'
import tipMatrix from '../../fixtures/matrices/tip.md?raw'
import toasterMatrix from '../../fixtures/matrices/toaster.md?raw'
import treeMatrix from '../../fixtures/matrices/tree.md?raw'
import wizardMatrix from '../../fixtures/matrices/wizard.md?raw'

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

// Each act that takes an edited rate out of the view or returns it, and the cells that the act leaves.
const RATE_VIEWS: ReadonlyArray<
	readonly [(grid: GridInterface, scope: HTMLElement) => unknown, readonly string[]]
> = [
	[() => undefined, ['Delft 14 changed', 'Essen 2 saved']],
	[
		(grid) => grid.sort.set({ column: 'lane', direction: 'descending' }),
		['Ghent 3 saved', 'Essen 2 saved'],
	],
	[(grid) => grid.sort.remove(), ['Delft 14 changed', 'Essen 2 saved']],
	[
		(_grid, scope) =>
			userEvent.fill(requireValue(scope.querySelector('[data-table-filter]')), 'Ghent'),
		['Ghent 3 saved'],
	],
	[
		(_grid, scope) => userEvent.clear(requireValue(scope.querySelector('[data-table-filter]'))),
		['Delft 14 changed', 'Essen 2 saved'],
	],
	[
		(_grid, scope) =>
			userEvent.click(requireValue(scope.querySelector('[data-table-move="next"]'))),
		['Ghent 3 saved'],
	],
	[
		(_grid, scope) =>
			userEvent.click(requireValue(scope.querySelector('[data-table-move="previous"]'))),
		['Delft 14 changed', 'Essen 2 saved'],
	],
]

const KEY_GUARDS: Readonly<Record<string, KeyboardEventInit>> = {
	nothing: {},
	shift: { shiftKey: true },
	alt: { altKey: true },
	control: { ctrlKey: true },
	meta: { metaKey: true },
	composing: { isComposing: true },
	coded: { keyCode: 229 },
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
		listbox.show()
		listbox.activate(undefined)
	},
	active: (listbox, option) => {
		listbox.show()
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
	pagedown: { key: 'PageDown' },
	pageup: { key: 'PageUp' },
	enter: { key: 'Enter' },
	tab: { key: 'Tab' },
	escape: { key: 'Escape' },
}

const LISTBOX_EVENTS: Readonly<
	Record<
		string,
		(
			listbox: VeneerListboxInterface,
			option: HTMLElement,
			outside: HTMLElement,
		) => Promise<void> | void
	>
> = {
	expand: (listbox) => {
		listbox.show()
	},
	collapse: (listbox) => {
		listbox.hide()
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
	vanish: async ({ element }) => {
		element.style.cssText = 'position: absolute; inset-block-start: -400px'
		// The browser reports an intersection with the frame after the move.
		await waitForDelay(80)
	},
	withhold: (_listbox, option) => option.setAttribute('hidden', ''),
	disable: (_listbox, option) => option.setAttribute('aria-disabled', 'true'),
	replace: (listbox) => listbox.listbox.replaceChildren(),
	destroy: (listbox) => listbox.destroy(),
}

const LISTBOX_ANSWERS: Readonly<Record<string, (listbox: VeneerListboxInterface) => void>> = {
	running: () => undefined,
	short: () => undefined,
	answered: ({ element }) => element.setAttribute('aria-busy', 'false'),
	failed: (listbox) => {
		listbox.fail()
	},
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
	fail: (field) => {
		field.choices?.fail()
	},
	retry: (field) => {
		field.choices?.retry()
	},
}

// Each ends the promise the hook returned for the first query.
const QUERY_ANSWERS: Readonly<Record<string, (answer: PromiseWithResolvers<void>) => void>> = {
	absent: () => undefined,
	resolved: (answer) => answer.resolve(),
	rejected: (answer) => answer.reject(new Error('The source is down')),
	overtaken: (answer) => answer.reject(new Error('The first source is down')),
}

// Each composes one engine that asks its source through the hook a caller hands it, and names the
// section of its matrix that rules the answer. A palette rules it among the states of its source, where
// a query that no promise ended is a late one.
const QUERY_ENGINES = [
	{
		scope: 'autocomplete',
		source: autocompleteMatrix,
		section: 'Returned promises',
		outcomes: ['failure', 'busy'],
		rule: (promise: string) => ({ promise }),
		render: () => renderListboxFixture(),
		create: (host: HTMLElement, query: () => Promise<void> | void) =>
			createVeneerAutocomplete(host, { on: { query } }),
	},
	{
		scope: 'combobox',
		source: comboboxMatrix,
		section: 'Returned promises',
		outcomes: ['failure', 'busy'],
		rule: (promise: string) => ({ promise }),
		render: () => renderComboboxFixture(),
		create: (host: HTMLElement, query: () => Promise<void> | void) =>
			createVeneerCombobox(host, { on: { query } }),
	},
	{
		scope: 'palette',
		source: paletteMatrix,
		section: 'Source',
		outcomes: ['failure', 'loading'],
		rule: (promise: string) => ({
			work: promise === 'rejected' ? 'failed' : promise === 'resolved' ? 'early' : 'late',
		}),
		render: () => renderPaletteFixture(),
		create: (host: HTMLElement, query: () => Promise<void> | void) => {
			const palette = createVeneerPalette(host, { delay: 0, on: { query } })
			palette.modal.show()
			return palette
		},
	},
] as const

// Each withholds a field that stands in a fieldset, and `free` leaves it.
const FIELD_GATES: Readonly<
	Record<string, (field: HTMLInputElement | HTMLSelectElement, input: HTMLInputElement) => unknown>
> = {
	free: () => undefined,
	disabled: (field) => field.setAttribute('disabled', ''),
	fieldset: (field) => field.closest('fieldset')?.setAttribute('disabled', ''),
	readonly: (_field, input) => input.setAttribute('readonly', ''),
}

const LISTBOX_GATES: typeof FIELD_GATES = {
	...FIELD_GATES,
	prevented: (field) =>
		field.nextElementSibling?.addEventListener('beforetoggle', (event) => event.preventDefault()),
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

const COMBOBOX_CAUSES: Readonly<Record<string, (field: VeneerComboboxInterface) => void>> = {
	refresh: (field) => field.refresh(),
	reset: ({ control }) => control.form?.reset(),
	change: ({ control }) => {
		control.dispatchEvent(new Event('change', { bubbles: true }))
	},
	pageshow: () => {
		window.dispatchEvent(new PageTransitionEvent('pageshow'))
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
	limit: 'limit',
}

// Pastes into a field of two tokens that holds Booked, so the first added token fills it.
const TAGGER_BATCHES: Readonly<Record<string, string>> = {
	distinct: 'Customs, Docked',
	repeated: 'Customs, Docked, Loaded',
	parted: 'Booked, Customs, Booked',
}

// No event reports a write of `readOnly`, and a change of the select draws the tokens during a composition.
const TAGGER_BLOCKS: Readonly<
	Record<string, (fixture: ReturnType<typeof renderStatusFixture>, blocked: boolean) => void>
> = {
	select: ({ control }, blocked) => {
		control.disabled = blocked
	},
	fieldset: ({ host }, blocked) => {
		requireValue(host.closest('fieldset')).disabled = blocked
	},
	readonly: ({ control, input }, blocked) => {
		input.readOnly = blocked
		control.dispatchEvent(new Event('change'))
	},
	composing: ({ control, input }, blocked) => {
		input.dispatchEvent(new CompositionEvent(blocked ? 'compositionstart' : 'compositionend'))
		for (const drawn of blocked ? [control] : []) drawn.dispatchEvent(new Event('change'))
	},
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
		return () => field.element.querySelectorAll('li').length === field.tokens.length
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

// The sheet keeps a closed searchable panel in the layout, and no panel here takes time to move.
const COLLAPSE_STYLES =
	'<style>[hidden="until-found" i] { display: block !important } .collapsing { transition: none !important }</style>'

const COLLAPSE_CALLS: Readonly<Record<string, (collapse: BootstrapCollapseInterface) => void>> = {
	show: (collapse) => collapse.show(),
	hide: (collapse) => collapse.hide(),
	toggle: (collapse) => collapse.toggle(),
	dispose: (collapse) => collapse.dispose(),
	match: (collapse) =>
		void collapse.element.dispatchEvent(new Event('beforematch', { bubbles: true })),
}

const COLLAPSE_HIDDEN: Readonly<Record<string, string>> = {
	bare: '',
	plain: 'hidden',
	found: 'hidden="until-found"',
}

// The calls that bring a closed panel to each moment, and the event that ends the last of them.
const COLLAPSE_MOMENTS: Readonly<
	Record<string, ReadonlyArray<readonly [call: string, end?: string]>>
> = {
	hidden: [],
	showing: [['show']],
	shown: [['show', 'shown.bs.collapse']],
	hiding: [['show', 'shown.bs.collapse'], ['hide']],
	again: [
		['show', 'shown.bs.collapse'],
		['hide', 'hidden.bs.collapse'],
	],
	disposed: [['show', 'shown.bs.collapse'], ['dispose']],
}

// The matrix word of each value the `hidden` attribute of a panel takes, absence included.
const COLLAPSE_SEALS: Readonly<Record<string, string>> = {
	null: 'bare',
	'': 'plain',
	'until-found': 'found',
}

const PALETTE_KEYS: Readonly<Record<string, KeyboardEventInit>> = {
	text: { key: 'k', code: 'KeyK' },
	code: { key: 'л', code: 'KeyK' },
	other: { key: 'j', code: 'KeyJ' },
	place: { key: 'e', code: 'KeyK' },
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

const PALETTE_WRITES: Readonly<Record<string, (option: HTMLElement) => void>> = {
	kept: () => undefined,
	hidden: (option) => option.setAttribute('hidden', ''),
	disabled: (option) => option.setAttribute('aria-disabled', 'true'),
	renamed: (option) => {
		option.textContent = 'Mute the desk'
	},
	checked: (option) => option.setAttribute('aria-checked', 'true'),
}

const PALETTE_PAGE =
	'<div role="group" aria-label="Choose a status" data-vn-page="status"><div role="option" class="dropdown-item" data-vn-confirm>Booked</div></div>'

const PALETTE_STEPS: Readonly<
	Record<string, (palette: VeneerPaletteInterface, options: KeyboardEventInit) => void>
> = {
	escape: ({ input }, options) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', ...options }))
	},
	backspace: ({ input }, options) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Backspace', ...options }))
	},
	button: ({ element }) => {
		element.querySelector<HTMLElement>('.chip button')?.click()
	},
}

const PALETTE_ENDS: Readonly<Record<string, (palette: VeneerPaletteInterface) => unknown>> = {
	move: (palette) => palette.choices?.next(),
	type: ({ input }) => {
		input.value = 'n'
		return input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	time: () => waitForDelay(VENEER_CONFIRM_DEFAULTS.duration),
	turn: (palette) => palette.open({ page: 'status' }),
	close: (palette) => palette.modal.hide(),
	filter: (palette) => palette.choices?.filter('zebra'),
	run: ({ current: active }) =>
		active?.dispatchEvent(
			new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 2 }),
		),
}

// Each step leaves an opened page for the place it names.
const PALETTE_PLACES: Readonly<
	Record<string, (palette: VeneerPaletteInterface, input: HTMLInputElement) => unknown>
> = {
	first: (_palette, input) =>
		input.dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }),
		),
	opened: () => undefined,
	closed: (palette) => palette.modal.hide(),
	destroyed: (palette) => palette.destroy(),
}

const PALETTE_CHANGES: Readonly<Record<string, (palette: VeneerPaletteInterface) => unknown>> = {
	type: ({ input }) => {
		input.value = 'zq'
		return input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	turn: (palette) => palette.open({ page: 'status' }),
	close: (palette) => palette.modal.hide(),
	return: ({ element }) => element.querySelector<HTMLElement>('.chip button')?.click(),
}

const PALETTE_WRITERS: Readonly<Record<string, (palette: VeneerPaletteInterface) => unknown>> = {
	show: (palette) => palette.modal.show(),
	shortcut: () =>
		document.dispatchEvent(createKeyboardEvent('keydown', { key: 'k', ctrlKey: true })),
	open: (palette) => palette.open({ page: 'status' }),
	comeback: requireValue(PALETTE_CHANGES.return),
	person: requireValue(PALETTE_CHANGES.type),
}

const PALETTE_KINDS: Readonly<Record<string, readonly [name: string, value: string] | undefined>> =
	{
		plain: undefined,
		link: undefined,
		confirm: ['data-vn-confirm', ''],
		stay: ['data-vn-stay', ''],
		opens: ['data-vn-opens', 'status'],
	}

// Each boots one host that asks for the key K, and returns what ends the boot.
const PALETTE_BOOTS: Readonly<
	Record<string, (root: HTMLElement, host: HTMLElement) => () => void>
> = {
	plugin: (root) => {
		const scope = createVeneer(root, { plugins: [createVeneerPalettePlugin({ shortcut: 'k' })] })
		return () => scope.destroy()
	},
	factory: (_root, host) => {
		captureError(() => createVeneerPalette(host, { shortcut: 'k' }))
		return () =>
			new VeneerRegistry(document).component(createVeneerPalettePlugin(), host)?.destroy()
	},
}

const SPLITTER_POINTER = 1

const SPLITTER_KEYS: Readonly<Record<string, string>> = {
	arrow: 'ArrowRight',
	home: 'Home',
	enter: 'Enter',
	escape: 'Escape',
}

const SPLITTER_CALLS: Readonly<
	Record<
		string,
		(
			splitter: VeneerSplitterInterface,
			separator: HTMLElement,
			options?: KeyboardEventInit,
		) => unknown
	>
> = {
	resize: (splitter) => splitter.resize(60),
	collapse: (splitter) => splitter.collapse(),
	expand: (splitter) => splitter.expand(),
	...Object.fromEntries(
		Object.entries(SPLITTER_KEYS).map(([name, key]) => [
			name,
			(_splitter: VeneerSplitterInterface, separator: HTMLElement, options?: KeyboardEventInit) =>
				separator.dispatchEvent(createKeyboardEvent('keydown', { key, ...options })),
		]),
	),
	press: (_splitter, separator) => pressMouse(readProtocolPoint(separator, { x: 12, y: 20 })),
	drag: (_splitter, separator) => dragMouse(readProtocolPoint(separator, { x: 132, y: 20 })),
	release: (_splitter, separator) => releaseMouse(readProtocolPoint(separator, { x: 12, y: 20 })),
	cancel: (_splitter, separator) =>
		separator.dispatchEvent(createPointerEvent('pointercancel', { pointerId: SPLITTER_POINTER })),
	lost: async (_splitter, separator) => {
		await dragMouse(readProtocolPoint(separator, { x: 12, y: 24 }))
		separator.releasePointerCapture(SPLITTER_POINTER)
		await dragMouse(readProtocolPoint(separator, { x: 12, y: 28 }))
	},
	blur: () => window.dispatchEvent(new Event('blur')),
	disable: ({ element }) => element.setAttribute('aria-disabled', 'true'),
	disconnect: ({ element }) => element.remove(),
	geometry: ({ element }) => {
		element.style.width = '640px'
	},
	grow: async ({ element }) => {
		element.style.height = '340px'
		await waitForFrame()
		await waitForFrame()
	},
	destroy: (splitter) => splitter.destroy(),
}

const SPLITTER_STATES: Readonly<Record<string, readonly string[]>> = {
	expanded: [],
	collapsed: ['collapse'],
	grabbed: ['press'],
	destroyed: ['destroy'],
}

const SPLITTER_TRAVEL: Readonly<Record<string, readonly [number, number]>> = {
	larger: [120, 0],
	smaller: [-8, 0],
	across: [0, 30],
}

const SPLITTER_READY: Readonly<Record<string, (splitter: VeneerSplitterInterface) => unknown>> = {
	expand: (splitter) => splitter.collapse(),
	'expand/same': () => undefined,
	'collapse/same': (splitter) => splitter.collapse(),
	'resize/same': (splitter) => splitter.resize(60),
	'arrow/same': (splitter) => splitter.resize(90),
	'home/same': (splitter) => splitter.resize(10),
}

const SPLITTER_FAULTS: Readonly<Record<string, (host: HTMLElement, signal: AbortSignal) => void>> =
	{
		host: (host) => host.setAttribute('aria-disabled', 'true'),
		separator: (host) =>
			requireValue(host.querySelector('[data-vn-separator]')).setAttribute('aria-disabled', 'true'),
		hidden: (host) => {
			host.hidden = true
			host.style.display = 'none'
		},
		vetoed: (host, signal) => {
			for (const name of [VENEER_SPLITTER_EVENTS.resize, VENEER_SPLITTER_EVENTS.start])
				host.addEventListener(name, (event) => event.preventDefault(), { signal })
		},
		prevented: (_host, signal) =>
			window.addEventListener('keydown', (event) => event.preventDefault(), {
				capture: true,
				signal,
			}),
	}

const DROPDOWN_MARKUP =
	'<div class="dropdown"><button type="button">Actions</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Archive</button><button type="button" class="dropdown-item" aria-disabled="true">Restore</button><p>Recent files</p><input aria-label="File name" /></div></div><button type="button" data-page>Page</button>'

const DROPDOWN_TARGETS: Readonly<Record<string, string>> = {
	toggle: '.dropdown > button',
	item: '.dropdown-item',
	locked: '[aria-disabled="true"]',
	content: 'p',
	field: 'input',
	page: '[data-page]',
}

const DROPDOWN_CLOSES: Readonly<
	Record<string, NonNullable<BootstrapDropdownOptions['autoClose']>>
> = {
	both: true,
	inner: 'inside',
	outer: 'outside',
	neither: false,
}

const DROPDOWN_RELEASES: Readonly<Record<string, (target: Element) => void>> = {
	click: (target) =>
		void target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })),
	secondary: (target) =>
		void target.dispatchEvent(
			new MouseEvent('click', { bubbles: true, composed: true, button: 2 }),
		),
	tab: (target) => void target.dispatchEvent(createKeyboardEvent('keyup', { key: 'Tab' })),
	enter: (target) => void target.dispatchEvent(createKeyboardEvent('keyup', { key: 'Enter' })),
}

const DROPDOWN_CALLS: Readonly<Record<string, (dropdown: BootstrapDropdownInterface) => void>> = {
	show: (dropdown) => dropdown.show(),
	hide: (dropdown) => dropdown.hide(),
	toggle: (dropdown) => dropdown.toggle(),
	destroy: (dropdown) => dropdown.dispose(),
}

const DROPDOWN_REQUESTS: Readonly<
	Record<string, { readonly call: 'show' | 'hide'; readonly event: string; readonly end: string }>
> = {
	show: { call: 'show', event: 'show.bs.dropdown', end: 'shown.bs.dropdown' },
	open: { call: 'show', event: 'shown.bs.dropdown', end: 'shown.bs.dropdown' },
	hide: { call: 'hide', event: 'hide.bs.dropdown', end: 'hidden.bs.dropdown' },
	close: { call: 'hide', event: 'hidden.bs.dropdown', end: 'hidden.bs.dropdown' },
}

const CLOSER_MARKUP =
	'<button type="button" data-page>Page</button><div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" data-seat>Save</button></div></div></div><div class="offcanvas offcanvas-end" tabindex="-1"><button type="button" data-seat>Track</button></div><div class="dropdown"><button type="button" data-bs-toggle="dropdown">Actions</button><div class="dropdown-menu"><button type="button" class="dropdown-item" data-seat>Archive</button></div></div>'

const CLOSER_BACKDROPS: Readonly<Record<string, boolean | 'static'>> = {
	dimmed: true,
	static: 'static',
	none: false,
}

// A dropdown has no option that refuses a close, so its toggle vetoes the hide event.
const CLOSER_LAYERS: Readonly<
	Record<
		string,
		(
			root: HTMLElement,
			keyboard: boolean,
			backdrop: boolean | 'static',
		) => BootstrapModalInterface | BootstrapOffcanvasInterface | BootstrapDropdownInterface
	>
> = {
	modal: (root, keyboard, backdrop) =>
		createBootstrapModal(requireValue(root.querySelector<HTMLElement>('.modal')), {
			backdrop,
			focus: false,
			keyboard,
		}),
	offcanvas: (root, keyboard, backdrop) =>
		createBootstrapOffcanvas(requireValue(root.querySelector<HTMLElement>('.offcanvas')), {
			backdrop,
			keyboard,
			scroll: true,
		}),
	dropdown: (root, keyboard) => {
		const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown > button'))
		if (!keyboard) toggle.addEventListener('hide.bs.dropdown', (event) => event.preventDefault())
		return createBootstrapDropdown(toggle)
	},
}

const PANEL_MARKUP =
	'<button type="button" data-seat="opener" data-bs-toggle="collapse" data-bs-target="#collapse">Depots</button><div id="KIND" class="CLASSES" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" data-bs-dismiss="KIND" data-bs-target="#KIND">Close</button><div class="dropdown" data-place="inside"><button type="button" data-seat="toggle" data-bs-toggle="dropdown">Account</button><div class="dropdown-menu"><button type="button" class="dropdown-item" data-seat="item">Profile</button></div></div></div></div></div><div class="dropdown" data-place="beside"><button type="button" data-bs-toggle="dropdown">Lanes</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Fjord</button></div></div>'

const PANEL_WIDTHS = { narrow: 800, near: 1100, wide: 1200 }

const PANELS: Readonly<
	Record<
		string,
		{
			readonly kind: string
			readonly classes: string
			readonly create: (
				element: HTMLElement,
			) => BootstrapOffcanvasInterface | BootstrapModalInterface | BootstrapCollapseInterface
		}
	>
> = {
	offcanvas: {
		kind: 'offcanvas',
		classes: 'offcanvas offcanvas-start',
		create: (element) => createBootstrapOffcanvas(element, { returnFocus: true }),
	},
	responsive: {
		kind: 'offcanvas',
		classes: 'offcanvas-lg offcanvas-start',
		create: (element) => createBootstrapOffcanvas(element, { returnFocus: true }),
	},
	modal: {
		kind: 'modal',
		classes: 'modal fade',
		create: (element) => createBootstrapModal(element, { returnFocus: true }),
	},
	collapse: {
		kind: 'collapse',
		classes: 'collapse',
		create: (element) => createBootstrapCollapse(element, { toggle: false }),
	},
}

const PANEL_WAYS: Readonly<
	Record<
		string,
		(
			root: HTMLElement,
			panel: BootstrapOffcanvasInterface | BootstrapModalInterface | BootstrapCollapseInterface,
		) => Promise<void>
	>
> = {
	backdrop: async () => {
		const point = readProtocolPoint(document.documentElement, { x: 700, y: 500 })
		await pressMouse(point)
		await waitForFrame()
		await releaseMouse(point)
	},
	call: async (_root, panel) => panel.hide(),
	reopen: async (_root, panel) => {
		panel.hide()
		panel.show()
	},
	button: async (root) =>
		requireValue(
			root.querySelector<HTMLElement>('[data-bs-dismiss="offcanvas"], [data-bs-dismiss="modal"]') ??
				root.querySelector<HTMLElement>('[data-seat="opener"]'),
		).click(),
	escape: async () => void (await pressKeys('{Escape}')),
	widen: async () => resizeWindow(PANEL_WIDTHS.wide),
}

const TOGGLE_MARKUP =
	'<div class="dropdown"><button type="button" class="btn CLASSES" data-bs-toggle="dropdown">Account</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Profile</button></div></div>'

const TOGGLE_HOMES: Readonly<Record<string, string>> = {
	drawer: `<div class="offcanvas-lg offcanvas-start" tabindex="-1">${TOGGLE_MARKUP}</div>`,
	navbar: `<nav class="navbar navbar-expand-lg"><div class="collapse navbar-collapse">${TOGGLE_MARKUP}</div></nav>`,
	utility: `<div class="d-none d-lg-block">${TOGGLE_MARKUP}</div>`,
	page: TOGGLE_MARKUP,
	unseen: TOGGLE_MARKUP.replace('CLASSES', 'd-none'),
}

const MENU_CLOSERS: Readonly<
	Record<string, { readonly markup: string; readonly hide: (root: Element) => void }>
> = {
	toast: {
		markup: `<div class="toast fade show" data-bs-autohide="false"><div class="toast-body">${TOGGLE_MARKUP}</div></div>`,
		hide: (root) => createBootstrapToast(requireValue(root.querySelector('.toast'))).hide(),
	},
	tab: {
		markup: `<div class="nav nav-tabs"><button type="button" class="nav-link active" data-bs-toggle="tab" data-bs-target="#crate">Crate</button><button type="button" class="nav-link" data-bs-toggle="tab" data-bs-target="#pallet" data-other>Pallet</button></div><div class="tab-content"><div class="tab-pane fade show active" id="crate">${TOGGLE_MARKUP}</div><div class="tab-pane fade" id="pallet">Pallet</div></div>`,
		hide: (root) => createBootstrapTab(requireValue(root.querySelector('[data-other]'))).show(),
	},
}

const SUBMENU_MARKUP =
	'<div class="position-fixed top-0" style="ROOM"><button type="button" class="btn p-0" data-bs-toggle="dropdown" data-level="root">Shipment</button><div class="dropdown-menu" style="min-width:0;width:var(--outer)"><button type="button" class="dropdown-item">Track</button><div class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" data-level="second">Carrier</button><div class="dropdown-menu" style="min-width:0;width:100px"><button type="button" class="dropdown-item">Northline</button><div class="dropend"><button type="button" class="dropdown-item dropdown-toggle" data-bs-toggle="dropdown" data-level="third">Abroad</button><div class="dropdown-menu" style="min-width:0;width:100px"><button type="button" class="dropdown-item">Oslo</button><button type="button" class="dropdown-item">Riga</button></div></div><button type="button" class="dropdown-item">Skagen</button></div></div><button type="button" class="dropdown-item">Print</button></div></div><button type="button" data-page>Page</button>'

const SUBMENU_KEYS: Readonly<Record<string, string>> = {
	ahead: 'ArrowRight',
	back: 'ArrowLeft',
	enter: 'Enter',
	space: ' ',
	escape: 'Escape',
	arrow: 'ArrowDown',
}

const SUBMENU_ROOMS = {
	end: 'left:0;--outer:100px',
	start: 'right:0;--outer:100px',
	both: 'left:calc(50% - 50px);--outer:100px',
	neither: 'left:0;--outer:100vw',
}

const SUBMENU_INPUTS: Readonly<Record<string, (target: Element) => Promise<void>>> = {
	rest: async (target) => {
		target.dispatchEvent(createPointerEvent('pointermove', { bubbles: true, pointerType: 'mouse' }))
		await waitForDelay(BOOTSTRAP_DROPDOWN_HOVER_DELAY + 30)
	},
	finger: async (target) => {
		target.dispatchEvent(createPointerEvent('pointermove', { bubbles: true, pointerType: 'touch' }))
		await waitForDelay(BOOTSTRAP_DROPDOWN_HOVER_DELAY + 30)
	},
	mouse: async (target) => {
		target.dispatchEvent(
			createPointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'mouse' }),
		)
	},
	tap: async (target) => {
		target.dispatchEvent(
			createPointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'touch' }),
		)
	},
}

const TOASTER_CONTROL = '<button type="button">Open</button>'

const TOASTER_TEMPLATE =
	'<template data-vn-toast><div class="toast" data-bs-animation="false" data-bs-autohide="false"><span class="toast-body" data-vn-toast-text></span></div></template>'

const TOASTER_DOORS: Readonly<
	Record<
		string,
		(toaster: VeneerToasterInterface, severity: VeneerToasterSeverity) => HTMLElement | undefined
	>
> = {
	push: (toaster, severity) => toaster.push({ text: 'Order received', severity }),
	adopt: ({ element }, severity) => {
		const toast = build('div', {
			classes: 'toast',
			attributes: {
				'data-bs-animation': 'false',
				'data-bs-autohide': 'false',
				'data-vn-severity': severity,
			},
			text: 'Order received',
		})
		element.append(toast)
		return toast
	},
}

const TOASTER_VERDICTS: Readonly<Record<string, readonly string[]>> = {
	allowed: [],
	refused: ['admit.vn.toaster'],
	blocked: ['show.bs.toast'],
}

const TOASTER_ENDINGS: Readonly<
	Record<string, (toaster: VeneerToasterInterface, toast: HTMLElement) => unknown>
> = {
	moved: (_toaster, toast) =>
		toast.contains(document.activeElement)
			? toast.querySelector<HTMLElement>(':focus')?.blur()
			: sendProtocol('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 }),
	hidden: (toaster, toast) => toaster.toasts.get(toast)?.hide(),
	removed: (_toaster, toast) => toast.remove(),
	lifted: (_toaster, toast) =>
		toast.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [] })),
	returned: () => {
		Reflect.deleteProperty(document, 'hidden')
		document.dispatchEvent(new Event('visibilitychange'))
	},
}

const TOASTER_CONTENTS: Readonly<Record<string, string>> = {
	control: TOASTER_CONTROL,
	bare: '',
	negative: '<p tabindex="-1">Sent</p>',
}

// Each hold stands in a toast of the stack, whose first and second toasts leave a gap between them.
const TOASTER_HOLDS: Readonly<Record<string, (toast: HTMLElement) => unknown>> = {
	over: (toast) =>
		sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			...readProtocolPoint(toast, { x: 150, y: 40 }),
		}),
	gap: (toast) =>
		sendProtocol('Input.dispatchMouseEvent', {
			type: 'mouseMoved',
			...readProtocolPoint(toast, { x: 150, y: 40 }),
		}).then(() =>
			sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseMoved',
				...readProtocolPoint(toast, { x: 150, y: 130 }),
			}),
		),
	visible: async (toast) => {
		toast.querySelector('button')?.focus()
		await pressKeys('{Tab}')
	},
	quiet: async (toast) => {
		await userEvent.click(requireValue(toast.querySelector('button')))
		await parkPointer()
	},
	touch: (toast) =>
		toast.dispatchEvent(createPointerEvent('pointerdown', { pointerType: 'touch' })),
	hidden: () => {
		Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
		document.dispatchEvent(new Event('visibilitychange'))
	},
	modal: (toast) =>
		toast.parentElement?.after(
			build('div', { attributes: { 'aria-modal': 'true' }, text: 'Dialog' }),
		),
}

const TOASTER_SEATS: Readonly<Record<string, string>> = {
	shown: '#shown',
	waiting: '#waiting',
	host: '[data-vn-toaster]',
}

const TIP_MARKUP =
	'<button type="button" data-bs-animation="false" data-bs-title="Opens the order">Order</button>'

const TIP_EVENTS: Readonly<
	Record<string, (tip: BootstrapTooltipInterface, trigger: HTMLElement) => unknown>
> = {
	enter: (_tip, trigger) =>
		trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true })),
	exit: (_tip, trigger) =>
		trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, cancelable: true })),
	elapse: () => waitForDelay(300),
	show: (tip) => tip.show(),
	hide: (tip) => tip.hide(),
	toggle: (tip) => tip.toggle(),
	destroy: (tip) => tip.dispose(),
}

const TIP_STATES: Readonly<Record<string, readonly string[]>> = {
	hidden: [],
	crossed: ['enter', 'exit', 'elapse'],
	waiting: ['enter'],
	held: ['enter', 'elapse'],
	shown: ['show'],
	leaving: ['show', 'toggle'],
	destroyed: ['destroy'],
}

const TIP_TRIGGERS: Readonly<Record<string, () => Event>> = {
	hover: () => new MouseEvent('mouseover', { bubbles: true }),
	focus: () => new FocusEvent('focusin', { bubbles: true }),
	click: () => new MouseEvent('click', { bubbles: true }),
	mouseout: () => new MouseEvent('mouseout', { bubbles: true }),
	focusout: () => new FocusEvent('focusout', { bubbles: true }),
}

const TIP_FAULTS: Readonly<
	Record<string, (tip: BootstrapTooltipInterface, trigger: HTMLElement) => void>
> = {
	nothing: () => undefined,
	empty: () => undefined,
	vetoed: (_tip, trigger) =>
		trigger.addEventListener('show.bs.tooltip', (event) => event.preventDefault()),
	detached: (_tip, trigger) => trigger.remove(),
	destroyed: (tip) => tip.dispose(),
}

// The place of a trigger beside the change that befalls it; a component opens and closes the place.
const TIP_CHANGES: Readonly<
	Record<
		string,
		{
			readonly home: string
			readonly component?: (home: HTMLElement) => {
				readonly show: () => void
				readonly hide: () => void
				readonly dispose: () => void
			}
			readonly change?: (trigger: HTMLElement, home: HTMLElement) => unknown
		}
	>
> = {
	hidden: { home: '<p data-home>%tip%</p>', change: (_trigger, home) => (home.hidden = true) },
	removed: { home: '<p data-home>%tip%</p>', change: (_trigger, home) => home.remove() },
	inert: {
		home: '<p data-home>%tip%</p>',
		change: (_trigger, home) => home.toggleAttribute('inert', true),
	},
	disabled: {
		home: '<p data-home>%tip%</p>',
		change: (trigger) => trigger.toggleAttribute('disabled', true),
	},
	scrolled: {
		home: '<div data-home style="block-size: 80px; overflow: auto">%tip%<div style="block-size: 600px"></div></div>',
		change: (_trigger, home) => home.scrollTo(0, 400),
	},
	unseen: {
		home: '<div data-home style="block-size: 80px; overflow: auto"><a href="#order" data-bs-animation="false" data-bs-title="Opens the order">Order</a><div style="block-size: 600px"></div></div>',
		change: async (trigger, home) => {
			home.scrollTo(0, 400)
			await waitForDelay(100)
			trigger.hidden = true
		},
	},
	pane: {
		home: '<div data-home><ul class="nav nav-tabs" role="tablist"><li class="nav-item"><button type="button" class="nav-link active" role="tab" data-bs-toggle="tab" data-bs-target="#berths">Berths</button></li><li class="nav-item"><button type="button" class="nav-link" role="tab" data-bs-toggle="tab" data-bs-target="#cranes">Cranes</button></li></ul><div class="tab-content"><div class="tab-pane active" id="berths" role="tabpanel">%tip%</div><div class="tab-pane" id="cranes" role="tabpanel">Crane 7</div></div></div>',
		change: (_trigger, home) =>
			createBootstrapTab(
				requireValue(home.querySelector<HTMLElement>('[data-bs-target="#cranes"]')),
			).show(),
	},
	collapse: {
		home: '<div data-home class="collapse">%tip%</div>',
		component: (home) => createBootstrapCollapse(home),
	},
	offcanvas: {
		home: '<div data-home class="offcanvas offcanvas-start" tabindex="-1" aria-label="Orders">%tip%</div>',
		component: (home) => createBootstrapOffcanvas(home),
	},
	modal: {
		home: '<div data-home class="modal" tabindex="-1" aria-label="Orders"><div class="modal-dialog"><div class="modal-content">%tip%</div></div></div>',
		component: (home) => createBootstrapModal(home),
	},
}

const TIP_SCOPES =
	'<section id="berths"><button type="button" data-bs-toggle="popover" data-bs-trigger="manual" data-bs-placement="bottom" data-vn-popover="berth" data-bs-auto-close="%close%">Berth</button> <button type="button" data-bs-toggle="popover" data-bs-content="Pier 2">Pier</button> <button type="button">Next</button> <button type="button" data-bs-toggle="tooltip" data-bs-title="Crane 7">Crane</button></section><section id="ports"><button type="button" data-bs-toggle="popover" data-bs-content="Kiel">Port</button></section><template data-vn-popover="berth"><div class="popover"><div class="popover-arrow"></div><h3 class="popover-header">Berth 4</h3><div class="popover-body"><button type="button">Why</button> <button type="button" data-bs-dismiss="popover">Close</button></div></div></template>'

const TIP_ACTS: Readonly<
	Record<
		string,
		(
			root: HTMLElement,
			tip: BootstrapPopoverInterface,
			nested: BootstrapPopoverInterface,
		) => unknown
	>
> = {
	trigger: (_root, tip) => userEvent.click(tip.element),
	panel: (_root, tip) => userEvent.click(requireValue(tip.tip?.querySelector('h3'))),
	nested: async (_root, _tip, nested) => {
		nested.show()
		await userEvent.click(requireValue(nested.tip))
	},
	control: (_root, tip) =>
		userEvent.click(requireValue(tip.tip?.querySelector('[data-bs-dismiss]'))),
	elsewhere: (root) => userEvent.click(requireValue(root.querySelectorAll('button')[2])),
	tip: (root) =>
		createBootstrapPopover(
			requireValue(root.querySelector<HTMLElement>('[data-bs-content="Pier 2"]')),
		).show(),
	hint: (root) =>
		createBootstrapTooltip(
			requireValue(root.querySelector<HTMLElement>('[data-bs-title="Crane 7"]')),
		).show(),
	abandoned: async (root, tip) => {
		requireValue(tip.tip).dispatchEvent(createPointerEvent('pointerdown'))
		requireValue(root.querySelectorAll('button')[2]).focus()
		await userEvent.keyboard('{Enter}')
	},
	foreign: (root) =>
		createBootstrapPopover(
			requireValue(root.querySelector<HTMLElement>('[data-bs-content="Kiel"]')),
		).show(),
}

const TIP_ENTRIES: Readonly<Record<string, (trigger: HTMLElement, panel: HTMLElement) => void>> = {
	pointer: (trigger, panel) => {
		trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: panel }))
		panel.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: trigger }))
		trigger.blur()
	},
	focus: (trigger, panel) => {
		requireValue(panel.querySelector('button')).focus()
		trigger.dispatchEvent(
			new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }),
		)
	},
}

const TIP_VISITS: Readonly<Record<string, (trigger: HTMLElement, panel: HTMLElement) => void>> = {
	'pointer inside': () => undefined,
	'focus inside': () => undefined,
	'pointer left': (_trigger, panel) =>
		panel.dispatchEvent(
			new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }),
		),
	'focus left': (_trigger, panel) => requireValue(panel.querySelector('button')).blur(),
	'pointer returned': (trigger, panel) => {
		panel.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: trigger }))
		trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, relatedTarget: panel }))
	},
	'focus returned': (trigger) => trigger.focus(),
}

// The events a tap sends on the trigger, in order, and those a tap elsewhere takes away.
const TIP_TAPS: Readonly<Record<string, (trigger: HTMLElement) => void>> = {
	first: (trigger) => {
		trigger.dispatchEvent(createPointerEvent('pointerdown', { pointerType: 'touch' }))
		trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
		trigger.focus()
		trigger.click()
	},
	second: (trigger) => {
		trigger.dispatchEvent(createPointerEvent('pointerdown', { pointerType: 'touch' }))
		trigger.click()
	},
	elsewhere: (trigger) => {
		document.body.dispatchEvent(createPointerEvent('pointerdown', { pointerType: 'touch' }))
		trigger.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }))
		trigger.blur()
		document.body.click()
	},
}

const DRAG_POINT: Readonly<PointerEventInit> = {
	pointerType: 'touch',
	clientX: 40,
	clientY: 40,
	button: 0,
}

const DRAG_EVENTS: Readonly<
	Record<
		string,
		(drag: VeneerDragInterface, grip: HTMLElement, options?: KeyboardEventInit) => Event | undefined
	>
> = {
	dragstart: () => createDragEvent('dragstart', { clientX: 40, clientY: 40 }),
	press: () => createPointerEvent('pointerdown', DRAG_POINT),
	slide: () => createPointerEvent('pointermove', { ...DRAG_POINT, clientY: 60 }),
	lift: () => createPointerEvent('pointerup', { ...DRAG_POINT, clientY: 30 }),
	drop: () => createDragEvent('drop', { clientX: 40, clientY: 30 }),
	dragend: () => createDragEvent('dragend'),
	abort: () => createPointerEvent('pointercancel', DRAG_POINT),
	escape: () => createKeyboardEvent('keydown', { key: 'Escape' }),
	key: (_drag, _grip, options) =>
		createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, ...options }),
	command: (_drag, grip) => {
		grip.parentElement?.querySelector<HTMLElement>('[command="--next"]')?.click()
		return undefined
	},
	end: (drag) => {
		drag.abort()
		return undefined
	},
	destroy: (drag) => {
		drag.destroy()
		return undefined
	},
	remove: (_drag, grip) => {
		grip.closest('li')?.remove()
		return undefined
	},
}

const DRAG_STATES: Readonly<Record<string, readonly string[]>> = {
	idle: [],
	armed: ['press'],
	native: ['dragstart'],
	touch: ['press', 'slide'],
	destroyed: ['destroy'],
}

const DRAG_GRABS: Readonly<Record<string, readonly string[]>> = {
	drag: ['dragstart'],
	touch: ['press', 'slide'],
	key: ['key'],
	command: ['command'],
}

const DRAG_FAULTS: Readonly<
	Record<string, (host: HTMLElement, item: HTMLElement, signal: AbortSignal) => void>
> = {
	disabled: (_host, item) => item.setAttribute('aria-disabled', 'true'),
	button: (_host, item) => {
		item.querySelector('[draggable]')?.removeAttribute('draggable')
		item.draggable = true
	},
	vetoed: (host, _item, signal) =>
		host.addEventListener('start.vn.drag', (event) => event.preventDefault(), { signal }),
	prevented: (_host, _item, signal) =>
		window.addEventListener('keydown', (event) => event.preventDefault(), {
			capture: true,
			signal,
		}),
}

const DRAG_RULES: Readonly<Record<string, VeneerDragOptions>> = {
	absent: {},
	admits: { refuse: () => undefined },
	refuses: { refuse: () => 'The list is full.' },
}

// Each input holds the item over a point, then lets it go there; a key and a command hold nothing.
const DRAG_ROUTES: Readonly<
	Record<
		string,
		{
			readonly hold: (grip: HTMLElement, point: PointerEventInit) => void
			readonly drop: (grip: HTMLElement, point: PointerEventInit, own: boolean) => void
		}
	>
> = {
	drag: {
		hold: (grip, point) => {
			grip.dispatchEvent(createDragEvent('dragstart', { clientX: 40, clientY: 40 }))
			document
				.elementFromPoint(point.clientX ?? 0, point.clientY ?? 0)
				?.dispatchEvent(createDragEvent('dragover', point))
		},
		drop: (_grip, point) => {
			document
				.elementFromPoint(point.clientX ?? 0, point.clientY ?? 0)
				?.dispatchEvent(createDragEvent('drop', point))
		},
	},
	touch: {
		hold: (grip, point) => {
			grip.dispatchEvent(createPointerEvent('pointerdown', DRAG_POINT))
			grip.dispatchEvent(
				createPointerEvent('pointermove', { ...DRAG_POINT, clientX: 60, clientY: 60 }),
			)
			grip.dispatchEvent(createPointerEvent('pointermove', { ...DRAG_POINT, ...point }))
		},
		drop: (grip, point) => {
			grip.dispatchEvent(createPointerEvent('pointerup', { ...DRAG_POINT, ...point }))
		},
	},
	key: {
		hold: () => undefined,
		drop: (grip, _point, own) => {
			const key = own ? 'ArrowDown' : 'ArrowRight'
			grip.dispatchEvent(createKeyboardEvent('keydown', { key, altKey: true }))
		},
	},
	command: {
		hold: () => undefined,
		drop: (grip, _point, own) => {
			const command = own ? '--next' : '--forward'
			grip.parentElement?.querySelector<HTMLElement>(`[command="${command}"]`)?.click()
		},
	},
}

// Each crossing holds the item over the group host; every input but the abort lets it go there.
const DRAG_CROSSINGS: Readonly<
	Record<string, (grip: HTMLElement, point: PointerEventInit) => void>
> = {
	...Object.fromEntries(
		Object.entries(DRAG_ROUTES).map(([by, route]) => [
			by,
			(grip: HTMLElement, point: PointerEventInit) => {
				route.hold(grip, point)
				route.drop(grip, point, false)
			},
		]),
	),
	abort: (grip, point) => {
		DRAG_ROUTES.touch?.hold(grip, point)
		grip.dispatchEvent(createPointerEvent('pointercancel', { ...DRAG_POINT, ...point }))
	},
}

const DRAG_CALLS: Readonly<Record<string, (drag: VeneerDragInterface) => void>> = {
	end: (drag) => drag.abort(),
	destroy: (drag) => drag.destroy(),
	refresh: (drag) => drag.refresh(),
}

const DRAG_ACTS: Readonly<Record<string, (event: Event, drag: VeneerDragInterface) => void>> = {
	nothing: () => undefined,
	veto: (event) => event.preventDefault(),
	end: (_event, drag) => drag.abort(),
	destroy: (_event, drag) => drag.destroy(),
	reorder: (_event, { element }) => element.prepend(...Array.from(element.children).slice(-1)),
}

const DRAG_GUARDS: Readonly<Record<string, KeyboardEventInit>> = {
	bare: { altKey: false },
	shift: { shiftKey: true },
	control: { ctrlKey: true },
	meta: { metaKey: true },
	composing: { isComposing: true },
}

const INTAKE_STEPS: Readonly<
	Record<
		string,
		(
			intake: VeneerIntakeInterface,
			child: HTMLElement,
			transfer: DataTransfer,
			signal: AbortSignal,
		) => void
	>
> = {
	enter: ({ element }, _child, dataTransfer) => {
		element.dispatchEvent(createDragEvent('dragenter', { dataTransfer }))
	},
	move: ({ element }, _child, dataTransfer) => {
		element.dispatchEvent(createDragEvent('dragover', { dataTransfer }))
	},
	leave: ({ element }, _child, dataTransfer) => {
		element.dispatchEvent(createDragEvent('dragleave', { dataTransfer }))
	},
	exit: ({ element }, _child, dataTransfer) => {
		element.dispatchEvent(
			createDragEvent('dragleave', { dataTransfer, relatedTarget: document.body }),
		)
	},
	drop: ({ element }, _child, dataTransfer) => {
		element.dispatchEvent(createDragEvent('drop', { dataTransfer }))
	},
	inner: (_intake, child, dataTransfer) => {
		child.dispatchEvent(createDragEvent('drop', { dataTransfer }))
	},
	escape: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
	},
	composing: ({ input }) => {
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', isComposing: true }))
	},
	prevented: ({ input }, _child, _transfer, signal) => {
		input.addEventListener('keydown', (event) => event.preventDefault(), { signal })
		input.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
	},
	blur: () => {
		window.dispatchEvent(new Event('blur'))
	},
	exterior: (_intake, _child, dataTransfer) => {
		document.documentElement.dispatchEvent(createDragEvent('dragleave', { dataTransfer }))
	},
	destroy: (intake) => intake.destroy(),
}

const INTAKE_STATES: Readonly<Record<string, readonly string[]>> = {
	away: [],
	over: ['enter'],
	nested: ['enter', 'enter'],
	destroyed: ['enter', 'destroy'],
}

const INTAKE_READINGS: Readonly<Record<string, string>> = {
	'false/false': 'away',
	'true/false': 'over',
	'true/true': 'nested',
}

const INTAKE_FAULTS: Readonly<
	Record<string, (intake: VeneerIntakeInterface, signal: AbortSignal) => void>
> = {
	host: ({ element }) => element.setAttribute('aria-disabled', 'true'),
	input: ({ input }) => {
		input.disabled = true
	},
	fieldset: ({ input }) => {
		const fieldset = document.createElement('fieldset')
		fieldset.disabled = true
		input.replaceWith(fieldset)
		fieldset.append(input)
	},
	detached: ({ element }) => element.remove(),
	invalid: ({ input }) => {
		input.accept = '.pdf'
	},
	vetoed: ({ element }, signal) =>
		element.addEventListener(VENEER_INTAKE_EVENTS.intake, (event) => event.preventDefault(), {
			signal,
		}),
	ended: ({ element, input }, signal) =>
		element.addEventListener(
			VENEER_INTAKE_EVENTS.intake,
			() => {
				input.disabled = true
			},
			{ signal },
		),
	destroyed: (intake) => intake.destroy(),
	field: ({ element }) => {
		const field = document.createElement('input')
		field.type = 'text'
		field.setAttribute('data-intake-target', '')
		element.append(field)
	},
	bare: ({ element }) => {
		const field = document.createElement('input')
		field.type = 'text'
		field.setAttribute('data-intake-target', '')
		element.append(field)
	},
	prevented: ({ element }, signal) => {
		const child = document.createElement('button')
		child.type = 'button'
		child.setAttribute('data-intake-target', '')
		child.addEventListener('paste', (event) => event.preventDefault(), { signal })
		element.append(child)
	},
}

const INTAKE_DOORS: Readonly<
	Record<
		string,
		(intake: VeneerIntakeInterface, files: readonly File[], fault?: string) => readonly Event[]
	>
> = {
	picker: ({ input }, files) => {
		dispatchIntakeSelection(input, files)
		return []
	},
	drop: ({ element }, files) => {
		const dataTransfer = new DataTransfer()
		dataTransfer.setData('text/plain', 'PL-107')
		for (const file of files) dataTransfer.items.add(file)
		const event = createDragEvent('drop', { dataTransfer })
		element.dispatchEvent(event)
		return [event]
	},
	paste: ({ element }, files, fault) => {
		const clipboardData = new DataTransfer()
		for (const text of fault === 'bare' ? [] : ['PL-107']) clipboardData.setData('text/plain', text)
		for (const file of files) clipboardData.items.add(file)
		const event = new ClipboardEvent('paste', {
			bubbles: true,
			cancelable: true,
			clipboardData,
		})
		;(element.querySelector('[data-intake-target]') ?? element).dispatchEvent(event)
		return [event]
	},
}

const INTAKE_ACCEPTS: Readonly<Record<string, string>> = {
	open: '',
	match: '.txt',
	miss: '.pdf',
	malformed: 'text/*',
}

// The files each drop writes under one folder of `tmp/drag`, what it drops of them, and the names a
// folder field delivers, in order.
const INTAKE_CARGO: Readonly<
	Record<
		string,
		{
			readonly written: readonly string[]
			readonly emptied: readonly string[]
			readonly dropped: readonly string[]
			readonly names: readonly string[]
		}
	>
> = {
	files: {
		written: ['loose.txt', 'second.txt'],
		emptied: [],
		dropped: ['loose.txt', 'second.txt'],
		names: ['loose.txt', 'second.txt'],
	},
	folder: {
		written: ['lane/south.txt', 'lane/north.txt'],
		emptied: [],
		dropped: ['lane'],
		names: ['north.txt', 'south.txt'],
	},
	deep: {
		written: [
			'port/quay.txt',
			'port/inner/crane.txt',
			'port/inner/last/bay.txt',
			'port/arrive.txt',
		],
		emptied: [],
		dropped: ['port'],
		names: ['arrive.txt', 'crane.txt', 'bay.txt', 'quay.txt'],
	},
	mixed: {
		written: ['lane/south.txt', 'lane/north.txt', 'loose.txt'],
		emptied: [],
		dropped: ['lane', 'loose.txt'],
		names: ['north.txt', 'south.txt', 'loose.txt'],
	},
	hollow: {
		written: ['hollow/gone.txt'],
		emptied: ['hollow/gone.txt'],
		dropped: ['hollow'],
		names: [],
	},
}

// Stands in for a folder that the browser fails to list, which no host here can produce on demand.
const LOST_TRANSFER = Object.freeze({
	types: ['Files'],
	files: [],
	items: [
		{
			kind: 'file',
			getAsFile: () => new File([], 'lost'),
			webkitGetAsEntry: () => ({
				name: 'lost',
				isFile: false,
				isDirectory: true,
				createReader: () => ({
					readEntries: (_resolve: unknown, reject: (error: DOMException) => void) =>
						reject(new DOMException('The folder is gone', 'NotFoundError')),
				}),
			}),
		},
	],
})

const COPIER_HOSTS: Readonly<Record<string, string>> = {
	table:
		'<table class="table" id="lanes" onclick="return false"><tbody><tr><th scope="row">Port\n of Gdynia</th><td>412</td></tr></tbody></table>',
	field: '<input value="  NWF-55120 ">',
	section: '<section>Lane\n four<br>Gate two</section>',
	image: `<span>Code\n of the parcel <img alt="DSP-2048" src="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8"><path d="M0 0h6v8H0z"/></svg>')}"></span>`,
	blank: '<span>Code\n of the parcel <img alt="DSP-2048"></span>',
	vector:
		'<span>Code\n of the parcel <svg role="img" aria-label="DSP-2048" width="12" height="8" viewBox="0 0 12 8"><path d="M0 0h6v8H0z"/></svg></span>',
}

const COPIER_OPTIONS: Readonly<Record<string, VeneerCopierOptions>> = {
	plain: {},
	html: { format: 'text/html' },
	png: { format: 'image/png' },
	svg: { format: 'image/svg+xml' },
}

// A browser that does not report the types, and one that refuses the item.
const COPIER_PLANTS: Readonly<Record<string, () => void>> = {
	false: () =>
		Object.defineProperty(ClipboardItem, 'supports', { value: () => false, configurable: true }),
	refused: () =>
		Object.defineProperty(navigator.clipboard, 'write', {
			value: () => Promise.reject(new DOMException('Planted refusal', 'NotAllowedError')),
			configurable: true,
		}),
}

const COPIER_MOMENTS: Readonly<
	Record<
		string,
		(copier: VeneerCopierInterface, later: VeneerCopierInterface) => void | Promise<void>
	>
> = {
	superseded: (_copier, later) => later.copy(),
	destroyed: (copier) => copier.destroy(),
}

// The ways each host can be read as plain text, told apart by its line breaks and its label.
const COPIER_TEXTS: Readonly<Record<string, (host: HTMLElement) => string | undefined>> = {
	value: (host) => (host instanceof HTMLInputElement ? host.value : undefined),
	trimmed: (host) => host.textContent.trim() || undefined,
	rendered: (host) => host.innerText.trim() || undefined,
	alternative: (host) => (host.querySelector('img, svg') === null ? undefined : 'DSP-2048'),
}

const ATTACH_FAULTS: Readonly<
	Record<string, (attach: VeneerAttachInterface, block: HTMLFieldSetElement) => void>
> = {
	input: ({ intake }) => {
		intake.input.disabled = true
	},
	fieldset: (_attach, block) => {
		block.disabled = true
	},
	destroyed: (attach) => attach.destroy(),
}

const ATTACH_DOORS: Readonly<
	Record<string, (attach: VeneerAttachInterface, file: File, button: HTMLButtonElement) => boolean>
> = {
	remove: (attach, file) => attach.remove(file),
	clear: (attach) => attach.clear(),
	press: (attach, _file, button) => {
		const before = attach.files.length
		button.click()
		return attach.files.length < before
	},
}

const ATTACH_STEPS: Readonly<
	Record<
		string,
		(attach: VeneerAttachInterface, held: File, added: File, button: HTMLButtonElement) => void
	>
> = {
	nothing: () => undefined,
	read: () => undefined,
	pick: ({ intake }, _held, added) => dispatchIntakeSelection(intake.input, [added]),
	drop: ({ element }, _held, added) => dispatchFilesDrop(element, [added]),
	remove: (attach, held) => {
		attach.remove(held)
	},
	clear: (attach) => {
		attach.clear()
	},
	press: (_attach, _held, _added, button) => button.click(),
	refused: ({ intake }, _held, added) => {
		intake.input.accept = '.pdf'
		dispatchIntakeSelection(intake.input, [added])
	},
	picked: () => undefined,
	again: ({ intake }) => intake.input.form?.reset(),
	destroy: (attach) => attach.destroy(),
}

// `bound` stands in for `@orkestrel/form`, which writes the controls in the event that it prevents.
const FORM_RESETS: Readonly<Record<string, (event: Event, form: HTMLFormElement) => void>> = {
	allowed: () => undefined,
	prevented: (event) => event.preventDefault(),
	bound: (event, form) => {
		event.preventDefault()
		for (const field of form.querySelectorAll('input')) {
			field.value = field.defaultValue
			field.checked = field.defaultChecked
		}
		for (const field of form.querySelectorAll('textarea')) field.value = field.defaultValue
		for (const option of form.querySelectorAll('option')) option.selected = option.defaultSelected
	},
}

const ATTACH_READINGS: Readonly<Record<string, string>> = {
	'': 'empty',
	'a.txt,b.txt': 'kept',
	'b.txt': 'reduced',
	'a.txt,b.txt,c.txt': 'appended',
	'c.txt': 'picked',
}

const ATTACH_BINDINGS: Readonly<
	Record<
		string,
		{
			readonly start: readonly string[]
			readonly folder?: boolean
			readonly act: (
				attach: VeneerAttachInterface,
				held: readonly File[],
				added: File,
				button: HTMLButtonElement | null,
			) => void
		}
	>
> = {
	drop: {
		start: ['a.txt'],
		act: ({ intake }, _held, added) => {
			requireValue(INTAKE_DOORS.drop)(intake, [added])
		},
	},
	paste: {
		start: ['a.txt'],
		act: ({ intake }, _held, added) => {
			requireValue(INTAKE_DOORS.paste)(intake, [added])
		},
	},
	pick: {
		start: ['a.txt'],
		act: ({ intake }, _held, added) => {
			requireValue(INTAKE_DOORS.picker)(intake, [added])
		},
	},
	remove: {
		start: ['a.txt', 'b.txt'],
		act: (attach, held) => {
			attach.remove(requireValue(held[0]))
		},
	},
	press: {
		start: ['a.txt', 'b.txt'],
		act: (_attach, _held, _added, button) => {
			requireValue(button).click()
		},
	},
	clear: {
		start: ['a.txt', 'b.txt'],
		act: (attach) => {
			attach.clear()
		},
	},
	empty: {
		start: [],
		act: (attach) => {
			attach.clear()
		},
	},
	refused: {
		start: ['a.txt', 'b.txt'],
		act: ({ intake }, _held, added) => {
			requireValue(INTAKE_DOORS.drop)(intake, [added])
		},
	},
	repick: {
		start: ['a.txt', 'b.txt'],
		act: ({ intake }, _held, added) => {
			requireValue(INTAKE_DOORS.picker)(intake, [added])
		},
	},
	folder: {
		start: ['a.txt'],
		folder: true,
		act: ({ intake }, held, added) => {
			requireValue(INTAKE_DOORS.picker)(intake, [...held, added])
		},
	},
	nested: {
		start: ['a.txt', 'b.txt'],
		act: (attach) => {
			attach.intake.input.addEventListener('input', () => attach.clear(), { once: true })
			attach.clear()
		},
	},
}

const FORM_STEPS: Readonly<
	Record<
		string,
		(form: VeneerFormInterface, input: HTMLInputElement, receipt: FormSubmission) => void
	>
> = {
	nothing: () => undefined,
	edit: (_form, input) => {
		input.value = `${input.value} revised`
		input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	revert: (_form, input) => {
		input.value = 'Dispatch'
		input.dispatchEvent(new InputEvent('input', { bubbles: true }))
	},
	blur: (_form, input) => {
		input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
	},
	submit: ({ element }) => element.requestSubmit(),
	accept: ({ document: model }, _input, receipt) => {
		model.accept(model.pending ?? receipt)
	},
	abort: ({ document: model }, _input, receipt) => {
		model.abort(model.pending ?? receipt)
	},
	clear: ({ document: model }) => model.clear(),
	reset: ({ element }) => element.reset(),
	disable: ({ document: model }) => model.disable('title'),
	enable: ({ document: model }) => model.enable('title'),
	destroy: (form) => form.destroy(),
	end: ({ document: model }) => model.destroy(),
	settle: ({ document: model }) => {
		model.submit()
	},
}

const FORM_STATES: Readonly<Record<string, readonly string[]>> = {
	clean: [],
	dirty: ['edit'],
	sent: ['edit', 'submit'],
	destroyed: ['edit', 'destroy'],
	ended: ['edit', 'end'],
	settled: ['edit', 'settle'],
}

const FORM_READINGS: Readonly<Record<string, string>> = {
	'false/false': 'clean',
	'false/true': 'clean',
	'true/false': 'dirty',
	'true/true': 'sent',
}

const TABLE_PHASES: Readonly<Record<string, string>> = {
	hidden: 'empty',
	showing: 'opening',
	shown: 'open',
	hiding: 'closing',
}

const TABLE_STATES: Readonly<Record<string, readonly string[]>> = {
	closed: [],
	opening: ['press'],
	open: ['press', 'settle'],
	closing: ['press', 'settle', 'press'],
	destroyed: ['press', 'settle', 'destroy'],
}

const TABLE_STEPS: Readonly<
	Record<string, (table: VeneerTableInterface, control: Element) => void | Promise<void>>
> = {
	press: ({ binding }, control) => {
		control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
		binding.refresh()
	},
	vetoed: ({ element, binding }, control) => {
		element.addEventListener('hide.bs.collapse', (event) => event.preventDefault(), {
			capture: true,
		})
		control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
		binding.refresh()
	},
	clear: ({ document: model, binding }) => {
		model.expansion.clear('row-0')
		binding.refresh()
	},
	settle: (table) =>
		waitForCondition(
			'every panel ends its transition',
			() =>
				!Array.from(table.collapses.values()).some(
					({ phase }) => phase === 'showing' || phase === 'hiding',
				),
		),
	filter: async (table) => {
		table.document.filter.set({ column: '0', operator: 'equals', value: 'A' })
		table.binding.refresh()
		await waitForCondition(
			'every panel ends its transition behind the filter',
			() =>
				!Array.from(table.collapses.values()).some(
					({ phase }) => phase === 'showing' || phase === 'hiding',
				),
		)
		table.document.filter.remove()
		table.binding.refresh()
	},
	destroy: (table) => table.destroy(),
}

const TABLE_ACTS: Readonly<Record<string, (collapse: BootstrapCollapseInterface) => void>> = {
	hides: () => undefined,
	vetoes: ({ element }) =>
		element.addEventListener('hide.bs.collapse', (event) => event.preventDefault()),
	leaving: (collapse) => collapse.hide(),
	opening: (collapse) => collapse.show(),
	hidden: () => undefined,
}

const TABLE_VERDICTS: Readonly<Record<string, (table: VeneerTableInterface) => void>> = {
	vetoed: ({ element }) =>
		element.addEventListener(VENEER_TABLE_EVENTS.sort, (event) => event.preventDefault()),
	destroyed: (table) =>
		table.element.addEventListener(VENEER_TABLE_EVENTS.sort, () => table.destroy()),
}

const TABLE_VIEWS: Readonly<Record<string, (table: VeneerTableInterface) => void>> = {
	shown: () => undefined,
	sorted: ({ document: model }) => {
		model.sort.set({ column: '0', direction: 'ascending' })
	},
	returned: ({ document: model, binding }) => {
		model.filter.set({ column: '0', operator: 'equals', value: 'A' })
		binding.refresh()
		model.filter.remove()
	},
	destroyed: (table) => table.destroy(),
}

// Each field with a list: letters that leave one option, its value, and the letters of another option.
const PROOF_LISTS = [
	{
		name: 'autocomplete',
		letters: 'ham',
		value: 'hamburg',
		others: 'ki',
		place: () => renderListboxFixture({ form: true }),
		create: (
			host: HTMLElement,
			query?: (event: CustomEvent<VeneerListboxQuery>) => Promise<void>,
		) => createVeneerAutocomplete(host, query ? { on: { query } } : {}),
	},
	{
		name: 'combobox',
		letters: 'ham',
		value: 'hamburg',
		others: 'ki',
		place: () => renderComboboxFixture({ form: true }),
		create: (
			host: HTMLElement,
			query?: (event: CustomEvent<VeneerListboxQuery>) => Promise<void>,
		) => createVeneerCombobox(host, query ? { on: { query } } : {}),
	},
	{
		name: 'tagger',
		letters: 'oper',
		value: 'ops@example.test',
		others: 'cr',
		place: () => renderTagsFixture(),
		create: (
			host: HTMLElement,
			query?: (event: CustomEvent<VeneerListboxQuery>) => Promise<void>,
		) => createVeneerTagger(host, query ? { on: { query } } : {}),
	},
]

// The palette, which writes no field of a form, in its shown modal.
const PROOF_PALETTE = {
	name: 'palette',
	letters: 'z',
	place: () => renderPaletteFixture(),
	create: (host: HTMLElement, query: (event: CustomEvent<VeneerListboxQuery>) => Promise<void>) => {
		const palette = createVeneerPalette(host, { on: { query } })
		palette.modal.show()
		return palette
	},
}

const PROOF_PICKS: ReadonlyArray<readonly [string, (option: HTMLElement) => Promise<void>]> = [
	['press', (option) => userEvent.click(option)],
	['tap', (option) => tapTouch(option, COMPONENT_WAIT)],
]

const TABLE_MOTION = '<style>.collapsing{transition-duration:60ms!important}</style>'

// Each act of form.md on a form with a summary: the values of its required field, whether its binding
// waits for a blur, and the act itself.
const SUMMARY_ACTS: Readonly<
	Record<
		string,
		{
			readonly values: readonly string[]
			readonly defer?: boolean
			readonly act: (
				adapter: VeneerFormInterface,
				host: HTMLFormElement,
				receipts: readonly FormSubmission[],
			) => void
		}
	>
> = {
	blur: {
		values: ['', 'Dispatch'],
		act: (_adapter, host) => {
			for (const field of host.querySelectorAll('input')) field.focus()
			requireValue(host.querySelector('button')).focus()
		},
	},
	'defer-blur': {
		values: ['', 'Dispatch'],
		defer: true,
		act: (_adapter, host) => {
			for (const field of host.querySelectorAll('input')) field.focus()
			requireValue(host.querySelector('button')).focus()
		},
	},
	submit: { values: ['', 'Dispatch'], act: (_adapter, host) => host.requestSubmit() },
	'defer-submit': {
		values: ['', 'Dispatch'],
		defer: true,
		act: (_adapter, host) => host.requestSubmit(),
	},
	'server-refuse': {
		values: ['Dispatch'],
		act: ({ document: model }, host, receipts) => {
			host.requestSubmit()
			model.abort(requireValue(receipts[0]))
			model.invalidate('title', 'Already registered.')
		},
	},
	'server-accept': {
		values: ['Dispatch'],
		act: ({ document: model }, host, receipts) => {
			host.requestSubmit()
			model.accept(requireValue(receipts[0]))
		},
	},
	'server-abort': {
		values: ['Dispatch'],
		act: ({ document: model }, host, receipts) => {
			host.requestSubmit()
			model.abort(requireValue(receipts[0]))
		},
	},
	'edit-after-settle': {
		values: ['Dispatch'],
		act: ({ document: model }, host, receipts) => {
			host.requestSubmit()
			model.accept(requireValue(receipts[0]))
			model.fill('title', '')
		},
	},
	duplicate: {
		values: ['Dispatch'],
		act: (_adapter, host) => {
			host.requestSubmit()
			host.requestSubmit()
		},
	},
	clear: {
		values: [''],
		act: ({ document: model }, host) => {
			host.requestSubmit()
			model.clear()
		},
	},
	reset: {
		values: [''],
		act: (_adapter, host) => {
			host.requestSubmit()
			host.reset()
		},
	},
	'blur-after-clear': {
		values: [''],
		act: ({ document: model }, host) => {
			host.requestSubmit()
			model.clear()
			for (const field of host.querySelectorAll('input')) field.focus()
			requireValue(host.querySelector('button')).focus()
		},
	},
	destroy: {
		values: ['', 'Dispatch'],
		act: (adapter, host) => {
			host.requestSubmit()
			adapter.destroy()
		},
	},
}

// Each container of splitter.md that takes the box of the separator away, and gives it back.
const DORMANT_SURFACES: Readonly<Record<string, (separator: HTMLElement, away: boolean) => void>> =
	{
		'd-none': (separator, away) => {
			separator.style.display = away ? 'none' : ''
		},
		'hidden-host': (separator, away) => {
			requireValue(separator.parentElement).style.display = away ? 'none' : 'flex'
		},
		'closed-details': (separator, away) => {
			requireValue(separator.closest('details')).open = !away
		},
		'hidden-tab': (separator, away) => {
			requireValue(separator.closest<HTMLElement>('.tab-pane')).style.display = away
				? 'none'
				: 'block'
		},
	}

// The write that changes nothing of an option, then each change that renders its row again.
const OPTION_CHANGES: Readonly<Record<string, (option: HTMLOptionElement) => void>> = {
	unchanged: (option) => option.setAttribute('value', option.value),
	value: (option) => option.setAttribute('value', 'gdy'),
	label: (option) => option.setAttribute('label', 'Port of Gdynia'),
	text: (option) => {
		option.textContent = 'Port of Gdynia'
	},
	disabled: (option) => {
		option.disabled = true
	},
	hidden: (option) => {
		option.hidden = true
	},
	order: (option) => requireValue(option.parentElement).append(option),
}

// Each part names its place and how it opened.
const TABLE_PARTS = `
	<section>
		<table data-table-key="load">
			<thead><tr><th data-table-column="load" data-table-cell="text">Load</th></tr></thead>
			<tbody></tbody>
			<tfoot><tr><td data-part="table hidden" data-vn-empty hidden>None</td><td data-part="table shown" data-vn-empty>None</td></tr></tfoot>
		</table>
		<p data-part="scope hidden" data-vn-empty hidden>None</p><p data-part="scope shown" data-vn-empty>None</p>
		<table><tbody><tr><td data-part="nested hidden" data-vn-empty hidden>None</td><td data-part="nested shown" data-vn-empty>None</td></tr></tbody></table>
		<div><div role="listbox" aria-label="Docks"><p data-part="foreign hidden" data-vn-empty hidden>None</p></div><p data-part="foreign shown" data-vn-empty>None</p></div>
		<div><div role="listbox" aria-label="Ports"><p data-part="foreign shown" data-vn-empty>None</p></div><p data-part="foreign hidden" data-vn-empty hidden>None</p></div>
	</section>
	<p data-part="apart hidden" data-vn-empty hidden>None</p><p data-part="apart shown" data-vn-empty>None</p>`

const TABLE_COUNTS: Readonly<Record<string, (table: VeneerTableInterface) => void>> = {
	zero: ({ document: model }) => model.rows.remove(),
	rows: () => undefined,
	past: ({ document: model }) => model.pagination.move(5),
	destroyed: (table) => {
		table.document.rows.remove()
		table.binding.refresh()
		table.destroy()
	},
}

const TABLE_SCROLLERS: Readonly<Record<string, string>> = {
	block: 'height: 120px; width: 180px; overflow: auto',
	document: '',
	plain: 'height: 2400px; width: 180px; overflow: auto',
}

const TABLE_CAUSES: Readonly<Record<string, (table: VeneerTableInterface) => void>> = {
	first: () => undefined,
	page: ({ document: model }) => model.pagination.move(2),
	filter: ({ document: model }) =>
		model.filter.set({ column: 'load', operator: 'contains', text: 'NL-1' }),
	order: ({ document: model }) => model.sort.set({ column: 'load', direction: 'descending' }),
	same: ({ document: model }) => model.pagination.move(1),
	edit: ({ document: model }) => model.rows.update({ load: 'NL-10', port: 'Gdynia' }),
	select: ({ document: model }) => model.selection.toggle('NL-10'),
	destroy: (table) => {
		table.destroy()
		table.document.pagination.move(2)
	},
}

const CONFIRM_STEPS: Readonly<Record<string, (confirm: VeneerConfirmInterface) => unknown>> = {
	press: ({ element }) =>
		element.dispatchEvent(
			new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1 }),
		),
	run: ({ element }) =>
		element.dispatchEvent(
			new PointerEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 2 }),
		),
	escape: ({ element }) => element.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' })),
	leave: ({ element }) => element.blur(),
	elapse: () => waitForDelay(40),
	destroy: (confirm) => confirm.destroy(),
	// Chromium clicks the focused button for a trusted key alone, so the browser sends this one.
	repeat: async () => {
		const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }
		await sendProtocol('Input.dispatchKeyEvent', {
			...enter,
			type: 'keyDown',
			text: '\r',
			autoRepeat: true,
		})
		await sendProtocol('Input.dispatchKeyEvent', { ...enter, type: 'keyUp' })
	},
}

const CONFIRM_STATES: Readonly<Record<string, readonly string[]>> = {
	resting: [],
	armed: ['press'],
	destroyed: ['press', 'destroy'],
}

const CONFIRM_DURATIONS: Readonly<Record<string, number>> = {
	positive: 20,
	zero: 0,
	infinite: Number.POSITIVE_INFINITY,
	huge: 3_000_000_000,
}

const CONFIRM_HOOKS: Readonly<Record<string, { readonly name: string; readonly presses: number }>> =
	{
		when: { name: 'when', presses: 1 },
		describe: { name: 'describe', presses: 1 },
		arm: { name: VENEER_CONFIRM_EVENTS.arm, presses: 1 },
		disarm: { name: VENEER_CONFIRM_EVENTS.disarm, presses: 2 },
	}

const CLOCK_ZONES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
	absent: {},
	known: { [ATTRIBUTE_NAMES.veneer.clock.zone]: 'Asia/Singapore' },
	unknown: { [ATTRIBUTE_NAMES.veneer.clock.zone]: 'Northline/Depot' },
}

const TIME_VALUES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
	absent: {},
	valid: { datetime: '2026-10-07T17:00:00Z' },
	invalid: { datetime: 'Wednesday' },
}

const TIMER_STEPS: Readonly<Record<string, (timer: VeneerTimerInterface) => unknown>> = {
	start: (timer) => timer.start(),
	pause: (timer) => timer.pause(),
	resume: (timer) => timer.resume(),
	lap: (timer) => timer.lap(),
	clear: (timer) => timer.clear(),
	elapse: () => waitForDelay(80),
	destroy: (timer) => timer.destroy(),
}

// A deadline runs from its construction, so its steps before the event change nothing.
const TIMER_PHASES: Readonly<Record<string, readonly string[]>> = {
	idle: [],
	active: ['start'],
	paused: ['start', 'pause'],
	ended: ['start', 'elapse'],
	destroyed: ['destroy'],
}

const TIMER_LENGTHS: Readonly<Record<string, () => VeneerTimerOptions>> = {
	up: () => ({}),
	down: () => ({ duration: 50 }),
	until: () => ({ deadline: new Date(Date.now() + 50) }),
}

const TIMER_REACHED: Readonly<Record<string, readonly string[]>> = {
	up: ['idle', 'active', 'paused', 'destroyed'],
	down: ['idle', 'active', 'paused', 'ended', 'destroyed'],
	until: ['active', 'ended', 'destroyed'],
}

const PASSWORD_ACCOUNT = 'dana.keller'

const PASSWORD_TEXTS: Readonly<Record<string, string>> = {
	blank: '',
	lower: 'freight',
	upper: 'NORTH',
	digit: '4207',
	symbol: '-/+',
	space: '   ',
	long: 'northlinefreight',
	other: PASSWORD_ACCOUNT,
	recased: 'Dana.Keller',
}

const PASSWORD_MARKUP = `<form><input id="password-account" value="${PASSWORD_ACCOUNT}"><div id="password-host" data-vn-password data-vn-password-duration="60"><span data-vn-password-caps hidden>Caps Lock is on</span><input type="password" name="password" minlength="12"><button type="button" command="--reveal" commandfor="password-host">Show password</button>${VENEER_PASSWORD_RULES.map((rule) => `<p data-vn-password-rule="${rule}" data-vn-password-field="password-account">${rule}</p>`).join('')}</div></form>`

const PASSWORD_VIEWS: Readonly<Record<string, (password: VeneerPasswordInterface) => unknown>> = {
	hidden: () => undefined,
	revealed: (password) => password.reveal(),
	destroyed: (password) => password.destroy(),
}

const PASSWORD_STEPS: Readonly<Record<string, (password: VeneerPasswordInterface) => unknown>> = {
	press: ({ element }) => element.querySelector('button')?.click(),
	reveal: (password) => password.reveal(),
	conceal: (password) => password.conceal(),
	wait: ({ input }) => {
		input.focus()
		input.blur()
		return waitForDelay(120)
	},
	return: ({ input }) => {
		input.focus()
		input.blur()
		input.focus()
		return waitForDelay(120)
	},
	submit: ({ input }) => input.form?.requestSubmit(),
	read: ({ input }) => new FormData(input.form ?? undefined),
	destroy: (password) => password.destroy(),
}

const PASSWORD_SIGNALS: Readonly<Record<string, (input: HTMLInputElement) => unknown>> = {
	with: (input) => input.dispatchEvent(new KeyboardEvent('keydown', { modifierCapsLock: true })),
	without: (input) => input.dispatchEvent(new KeyboardEvent('keyup', { modifierCapsLock: false })),
	leave: (input) => input.dispatchEvent(new FocusEvent('blur')),
}

// Each entry holds the text, then the rules the page requires; the case takes the match rule out.
const PASSWORD_REQUIRED: Readonly<Record<string, readonly [string, readonly string[]]>> = {
	nothing: ['Freight-Lane-42', ['length', 'digit']],
	optional: ['freight', ['lower']],
	required: ['Freight-42', ['length']],
	both: ['freight', ['length', 'lower']],
}

// The 15th is refused, so a range from the 10th to the 17th runs across it.
const CALENDAR_DAYS: Readonly<Record<string, string>> = {
	same: '2027-03-10',
	earlier: '2027-03-08',
	later: '2027-03-12',
	across: '2027-03-17',
	refused: '2027-03-15',
}

// A press after teardown finds no button, as a person does.
const CALENDAR_STEPS: Readonly<Record<string, (calendar: VeneerCalendarInterface) => unknown>> = {
	...Object.fromEntries(
		Object.entries(CALENDAR_DAYS).map(([name, day]) => [
			name,
			({ element }: VeneerCalendarInterface) =>
				element.querySelector(`time[datetime="${day}"]`)?.closest('button')?.click(),
		]),
	),
	clear: (calendar) => calendar.clear(),
	destroy: (calendar) => calendar.destroy(),
}

// A second press on the same day closes a range of one day, and a calendar of single days opens none.
const CALENDAR_STATES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
	day: { empty: [], chosen: ['same'], destroyed: ['destroy'] },
	range: { empty: [], open: ['same'], chosen: ['same', 'same'], destroyed: ['destroy'] },
}

const CALENDAR_HANDLERS: Readonly<
	Record<string, (calendar: VeneerCalendarInterface, event: Event) => unknown>
> = {
	prevents: (_calendar, event) => event.preventDefault(),
	clears: (calendar) => calendar.clear(),
	destroys: (calendar) => calendar.destroy(),
}

const CALENDAR_SOURCES: Readonly<
	Record<string, (calendar: VeneerCalendarInterface, day: string) => unknown>
> = {
	press: ({ element }, day) => findCalendarDay(element, day).click(),
	key: async ({ element }, day) => {
		findCalendarDay(element, day).focus()
		await pressKeys('{Enter}')
	},
	call: (calendar, day) => calendar.select(day),
	'bad text': (calendar) => calendar.select('15 March 2027'),
	'prevented select': (calendar, day) => {
		calendar.element.addEventListener(VENEER_CALENDAR_EVENTS.select, (event) =>
			event.preventDefault(),
		)
		calendar.select(day)
	},
}

const CALENDAR_REDRAWS: Readonly<
	Record<
		string,
		{
			readonly draw: (calendar: VeneerCalendarInterface) => unknown
			readonly caption: string
			readonly first: string
		}
	>
> = {
	next: {
		draw: (calendar) => calendar.select('2027-04-15'),
		caption: 'April 2027',
		first: '2027-04-01',
	},
	refresh: {
		draw: (calendar) => calendar.refresh(),
		caption: 'March 2027',
		first: '2027-03-01',
	},
}

const CALENDAR_MOVES: Readonly<
	Record<
		string,
		Readonly<
			Record<string, (root: HTMLElement, calendar: VeneerCalendarInterface) => Promise<unknown>>
		>
	>
> = {
	command: {
		same: () => pressKeys('{Enter}'),
		another: () => pressKeys('{Tab}{Enter}'),
	},
	key: {
		// The 15th has a day after it in every month.
		same: async (_root, calendar) => {
			calendar.select(`${calendar.month}-15`)
			await pressKeys('{Tab}{Tab}{ArrowRight}')
		},
		another: () => pressKeys('{Tab}{Tab}{PageDown}'),
	},
	press: {
		same: (root) =>
			userEvent.click(requireValue(root.querySelector('td > :not(.calendar-day-outside)'))),
		another: (root) =>
			userEvent.click(requireValue([...root.querySelectorAll('.calendar-day-outside')].at(-1))),
	},
	call: {
		same: async (_root, calendar) => calendar.select(`${calendar.month}-15`),
		another: async (_root, calendar) => calendar.select('2020-01-15'),
	},
}

const WIZARD_KINDS: ReadonlyArray<readonly [kind: string, markup: string]> = [
	['text', '<input name="city" aria-label="City" required>'],
	[
		'barred',
		'<input name="city" aria-label="City" required><input name="dock" aria-label="Dock" required disabled>',
	],
	[
		'radios',
		'<input type="radio" name="slot" value="a" aria-label="Morning" required><input type="radio" name="slot" value="b" aria-label="Evening" required>',
	],
	[
		'combobox',
		`<div data-vn-combobox>
			<select name="port" aria-label="Port" required><option value=""></option><option value="OSL">Oslo</option></select>
			<input type="text" aria-label="Port" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="wizard-ports" autocomplete="off" hidden>
			<div popover="manual"><div id="wizard-ports" role="listbox" aria-label="Ports"></div><p data-vn-empty hidden>None</p></div>
		</div>`,
	],
]
const WIZARD_MARKUP = `
	<form id="wizard-form">
		<ol data-vn-wizard-markers><li><button type="button">First</button></li><li><button type="button">Middle</button></li><li><button type="button">Last</button></li></ol>
		${['first', 'middle', 'last']
			.map(
				(name) =>
					`<fieldset name="${name}" data-vn-wizard-step><legend>${name}</legend><input name="${name}-field" aria-label="${name}" value="Answer" required></fieldset>`,
			)
			.join('')}
		<button type="button" commandfor="wizard-form" command="--previous" data-press="back">Back</button>
		<button type="button" commandfor="wizard-form" command="--next" data-press="next">Next</button>
		<button type="submit" data-press="submit">Send</button>
		<button type="reset" data-press="reset">Reset</button>
	</form>
`

const WIZARD_HANDLERS: Readonly<
	Record<string, (wizard: VeneerWizardInterface, event: Event) => unknown>
> = {
	prevents: (_wizard, event) => event.preventDefault(),
	shows: (wizard) => wizard.show(findWizardStep(wizard.element, 'last')),
	destroys: (wizard) => wizard.destroy(),
}

// Each place a press starts from, and how a wizard gets there.
const WIZARD_PLACES: Readonly<Record<string, (wizard: VeneerWizardInterface) => unknown>> = {
	first: (wizard) => wizard.show(findWizardStep(wizard.element, 'first')),
	middle: (wizard) => wizard.show(findWizardStep(wizard.element, 'middle')),
	last: (wizard) => wizard.show(findWizardStep(wizard.element, 'last')),
	destroyed: (wizard) => wizard.destroy(),
}

// Each caller that asks a wizard's refuse handler.
const WIZARD_CALLERS: Readonly<Record<string, (wizard: VeneerWizardInterface) => unknown>> = {
	next: ({ element }) =>
		requireValue(element.querySelector<HTMLElement>('[data-press="next"]')).click(),
	jump: (wizard) => wizard.show(findWizardStep(wizard.element, 'last')),
	submit: ({ element }) =>
		requireValue(element.querySelector<HTMLElement>('[data-press="submit"]')).click(),
}

// Three links in the order of a list, each to a file of its own.
const PLAYER_TRACKS = ['first', 'middle', 'last'].map(
	(name, index) => `<a href="${buildSilence(20 + index)}" data-name="${name}">${name}</a>`,
)
const PLAYER_MARKUP = `
	<section id="player-host">
		<audio></audio>
		<div data-vn-player-tracks>${PLAYER_TRACKS.join('')}</div>
		${['previous', 'play', 'next', 'mute'].map((name) => `<button type="button" commandfor="player-host" command="--${name}">${name}</button>`).join('')}
		<input type="range" aria-label="Time" data-vn-player-seek>
		<input type="text" aria-label="Note">
	</section>
	<a href="#player-host" data-outside>Outside</a>
`

const PLAYER_KEYS: Readonly<Record<string, KeyboardEventInit>> = {
	space: { key: ' ' },
	k: { key: 'k' },
	left: { key: 'ArrowLeft' },
	right: { key: 'ArrowRight' },
	up: { key: 'ArrowUp' },
	down: { key: 'ArrowDown' },
	'control k': { key: 'k', ctrlKey: true },
}

const PLAYER_TARGETS: Readonly<Record<string, string>> = {
	link: '#player-host a',
	button: '#player-host button',
	range: 'input[type="range"]',
	field: 'input[type="text"]',
	page: '[data-outside]',
}

// The modes a track of the page stands in before the player binds, none where the page has no track.
const PLAYER_TEXTS: Readonly<Record<string, readonly TextTrackMode[]>> = {
	absent: [],
	off: ['disabled'],
	on: ['showing'],
	second: ['disabled', 'showing'],
}

// Each small change a key can make, read from half the volume at 10 seconds.
const PLAYER_CHANGES: Readonly<Record<string, string>> = {
	'5 0.5': 'seeks back',
	'15 0.5': 'seeks on',
	'10 0.55': 'louder',
	'10 0.45': 'softer',
	'10 0.5': 'nothing',
}

const ROVE_WAYS: Readonly<Record<string, string>> = {
	row: '',
	mirrored: 'dir="rtl"',
	column: 'aria-orientation="vertical"',
}

const ROVE_KEYS: Readonly<Record<string, KeyboardEventInit>> = {
	right: { key: 'ArrowRight' },
	left: { key: 'ArrowLeft' },
	down: { key: 'ArrowDown' },
	up: { key: 'ArrowUp' },
	home: { key: 'Home' },
	end: { key: 'End' },
	modified: { key: 'ArrowRight', ctrlKey: true },
}

const ROVE_KINDS: Readonly<Record<string, string>> = {
	button: '<button data-kind>Item</button>',
	link: '<a data-kind href="#item">Item</a>',
	checkbox: '<input data-kind type="checkbox" aria-label="Item">',
	held: '<button data-kind aria-disabled="true">Item</button>',
	field: '<input data-kind aria-label="Item">',
	disabled: '<button data-kind disabled>Item</button>',
	hidden: '<button data-kind hidden>Item</button>',
	inside: '<div class="dropdown-menu show"><button data-kind>Item</button></div>',
}

const ROVE_NEXT: Readonly<Record<string, string>> = {
	menu: '<div class="dropdown"><button data-next data-bs-toggle="dropdown">Next</button><div class="dropdown-menu"><button class="dropdown-item">Entry</button></div></div>',
	plain: '<button data-next>Next</button>',
}

// Each item is 80 px wide, and More is 70 px wide.
const OVERFLOW_MARKUP = `
	<div data-frame>
		<ul class="nav nav-tabs" role="tablist" data-vn-overflow>
			${['Parcels', 'Lanes', 'Drivers', 'Claims']
				.map(
					(name) =>
						`<li class="nav-item"><button type="button" class="nav-link" style="box-sizing: border-box; width: 80px; padding-inline: 0" data-bs-toggle="tab" data-bs-target="#overflow-${name}">${name}</button></li>`,
				)
				.join('')}
			<li class="nav-item dropdown" data-vn-overflow-more hidden>
				<button type="button" class="nav-link dropdown-toggle" style="box-sizing: border-box; width: 70px; padding-inline: 0" data-bs-toggle="dropdown" data-bs-return-focus="true" aria-expanded="false">More</button>
				<ul class="dropdown-menu"></ul>
			</li>
		</ul>
		<div class="tab-content">${['Parcels', 'Lanes', 'Drivers', 'Claims'].map((name) => `<div class="tab-pane" id="overflow-${name}">${name}</div>`).join('')}</div>
	</div>
`

// Buttons that stand in the row alone, so that the display class of each is the one that places it in the menu.
const OVERFLOW_BUTTONS = `
	<div data-frame>
		<div class="d-flex text-nowrap" role="toolbar" aria-label="Format" data-vn-overflow>
			${['Bold', 'Italic', 'Quote', 'Link'].map((name) => `<button type="button" id="overflow-${name}">${name}</button>`).join('')}
			<div class="dropdown" data-vn-overflow-more hidden>
				<button type="button" class="btn btn-body btn-sm dropdown-toggle" data-bs-toggle="dropdown" data-bs-return-focus="true" aria-expanded="false">More</button>
				<div class="dropdown-menu"></div>
			</div>
		</div>
	</div>
`

// Each change starts from a row that folds one item, but the wider one, which starts from two.
const OVERFLOW_CHANGES: Readonly<Record<string, (host: HTMLElement) => unknown>> = {
	narrower: (host) => host.parentElement?.style.setProperty('width', '250px'),
	wider: (host) => host.parentElement?.style.setProperty('width', '320px'),
	added: (host) => {
		const item = document.createElement('li')
		item.innerHTML = '<button type="button" style="width: 80px">Quotes</button>'
		host.prepend(item)
	},
	removed: (host) => host.firstElementChild?.remove(),
}

// What holds the row still, and what lets it go.
const OVERFLOW_HOLDS: Readonly<
	Record<
		string,
		readonly [hold: (host: HTMLElement) => unknown, free: (host: HTMLElement) => unknown]
	>
> = {
	rest: [() => undefined, () => undefined],
	press: [
		(host) => host.dispatchEvent(createPointerEvent('pointerdown', { bubbles: true })),
		(host) => host.dispatchEvent(createPointerEvent('pointerup', { bubbles: true })),
	],
	menu: [
		(host) => host.querySelector<HTMLElement>('.dropdown-toggle')?.click(),
		(host) => host.querySelector<HTMLElement>('.dropdown-toggle')?.click(),
	],
}

const OVERFLOW_MARKS: Readonly<Record<string, readonly [name: string, value: string]>> = {
	active: ['class', 'dropdown-item nav-link active'],
	page: ['aria-current', 'page'],
	denied: ['aria-current', 'false'],
}

const POPOUT_HOSTS: Readonly<Record<string, string>> = {
	video: '<video id="popout-host"></video>',
	refused: '<video id="popout-host" disablepictureinpicture></video>',
	element: '<section id="popout-host"></section>',
}

// The `aria-pressed` of a bound button in each phase of its engine, none after a teardown.
const PRESSED_PHASES: Readonly<Record<string, string>> = { pressed: 'true', released: 'false' }

// Each engine that states itself on its command button, with its host, its command, and the call that turns it.
const PRESSED_ENGINES: Readonly<
	Record<
		string,
		readonly [
			command: string,
			markup: string,
			create: (
				host: HTMLElement,
			) => readonly [engine: VeneerComponentInterface, turn: () => unknown],
		]
	>
> = {
	fullscreen: [
		'--fullscreen',
		'<section id="pressed-host">Yard map</section>',
		(host) => {
			const fullscreen = createVeneerFullscreen(host)
			return [fullscreen, () => fullscreen.toggle()]
		},
	],
	wake: [
		'--wake',
		'<section id="pressed-host">Departures</section>',
		(host) => {
			const wake = createVeneerWake(host)
			return [wake, () => wake.toggle()]
		},
	],
	password: [
		'--reveal',
		'<div id="pressed-host" data-vn-password><input type="password" aria-label="Password"></div>',
		(host) => {
			const password = createVeneerPassword(host)
			return [password, () => password.reveal() || password.conceal()]
		},
	],
	player: [
		'--mute',
		`<section id="pressed-host"><audio src="${buildSilence(20)}"></audio></section>`,
		(host) => {
			const player = createVeneerPlayer(host)
			return [
				player,
				() => {
					player.media.muted = !player.media.muted
				},
			]
		},
	],
	popout: [
		'--popout',
		'<video id="pressed-host" muted></video>',
		(host) => {
			const popout = createVeneerPopout(host)
			return [popout, () => popout.toggle()]
		},
	],
	window: [
		'--popout',
		'<section id="pressed-host">Yard map</section>',
		(host) => {
			const popout = createVeneerPopout(host)
			return [popout, () => popout.toggle()]
		},
	],
}

// Each change returns the choice that the controls default to after it.
const RESET_ENGINES: Readonly<
	Record<
		string,
		(
			trees: ConstructorParameters<typeof VeneerTree>[1],
			drags: ConstructorParameters<typeof VeneerTree>[2],
		) => {
			readonly root: HTMLElement
			readonly component: VeneerComponentInterface
			readonly liveForm?: boolean
			readonly field?: HTMLInputElement
			readonly status?: Element
			readonly changes: Readonly<Record<string, () => string>>
			readonly settled: () => string
			readonly shown: () => string
			readonly held: () => string
		}
	>
> = {
	tagger: () => {
		const { root, host, control, input } = renderStatusFixture({ held: ['booked'] })
		const tags = createVeneerTagger(host)
		return {
			root,
			component: tags,
			field: input,
			status: requireValue(root.querySelector('[data-vn-tagger] + [data-vn-status]')),
			changes: {
				replaced: () => {
					tags.remove('booked')
					tags.add('transit')
					return 'booked'
				},
				added: () => {
					tags.add('transit')
					return 'booked'
				},
				accepted: () => {
					tags.add('transit')
					for (const option of control.options) option.defaultSelected = true
					tags.add('customs')
					return 'booked,transit'
				},
				typed: () => 'booked',
			},
			settled: () => '',
			shown: () =>
				Array.from(host.querySelectorAll('[data-vn-tokens] > li'), (chip) => chip.textContent).join(
					',',
				),
			held: () => tags.tokens.map(({ label }) => label).join(','),
		}
	},
	tree: (trees, drags) => {
		const root = render(TREE_CHECKS)
		const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
		const boxes = Array.from(root.querySelectorAll('input'))
		return {
			root,
			component: new VeneerTree(host, trees, drags),
			changes: {
				replaced: () => {
					boxes[1]?.click()
					return 'false,false,false,false,false'
				},
			},
			settled: () => '',
			shown: () => Array.from(host.children, (row) => row.getAttribute('aria-checked')).join(','),
			held: () => boxes.map((box) => (box.indeterminate ? 'mixed' : box.checked)).join(','),
		}
	},
	combobox: () => {
		const { root, host, control, input, listbox } = renderComboboxFixture({
			form: true,
			value: 'kiel',
		})
		const combobox = createVeneerCombobox(host)
		return {
			root,
			component: combobox,
			field: input,
			changes: {
				replaced: () => {
					combobox.select(
						requireValue(listbox.querySelector<HTMLElement>('[data-vn-value="tallinn"]')),
					)
					return 'Kiel'
				},
				typed: () => 'Kiel',
			},
			settled: () => control.selectedOptions[0]?.label ?? '',
			shown: () => listbox.querySelector('[data-vn-chosen]')?.textContent ?? '',
			held: () => control.selectedOptions[0]?.label ?? '',
		}
	},
	calendar: () => {
		const root = render(
			'<form><input name="note" value="Initial"><div data-vn-calendar data-vn-calendar-month="2027-03"></div></form>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-calendar]'))
		const calendar = createVeneerCalendar(host)
		return {
			root,
			component: calendar,
			liveForm: true,
			changes: {
				replaced: () => {
					calendar.select('2027-04-08')
					return '2027-03/'
				},
			},
			settled: () => '',
			shown: () =>
				`${calendar.month}/${host.querySelector('.active time')?.getAttribute('datetime') ?? ''}`,
			held: () => `${calendar.month}/${calendar.value?.start ?? ''}`,
		}
	},
	wizard: () => {
		const root = render(
			`<form id="reset-wizard"><p role="status" data-vn-wizard-status></p>${[
				'first',
				'middle',
				'last',
			]
				.map(
					(name) =>
						`<fieldset name="${name}" data-vn-wizard-step><legend>${name}</legend><input name="${name}" value="Answer" required></fieldset>`,
				)
				.join('')}</form>`,
		)
		const form = requireValue(root.querySelector('form'))
		const wizard = createVeneerWizard(form)
		return {
			root,
			component: wizard,
			liveForm: true,
			status: requireValue(form.querySelector('[data-vn-wizard-status]')),
			changes: {
				replaced: () => {
					wizard.show(findWizardStep(form, 'middle'))
					return 'first'
				},
			},
			settled: () => '',
			shown: () => findWizardStep(form).name,
			held: () => wizard.step.name,
		}
	},
	editor: () => {
		const root = render(
			'<form><div data-vn-editor><div contenteditable="true" data-vn-editor-region></div><textarea name="note" hidden data-vn-editor-control>&lt;p&gt;One&lt;/p&gt;</textarea></div></form>',
		)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-editor]'))
		const control = requireValue(root.querySelector('textarea'))
		const editor = createVeneerEditor(host)
		return {
			root,
			component: editor,
			liveForm: true,
			changes: {
				replaced: () => {
					editor.region.focus()
					editor.region.innerHTML = '<p>Two</p>'
					editor.region.dispatchEvent(new InputEvent('input', { bubbles: true }))
					return '<p>One</p>'
				},
			},
			settled: () => '',
			shown: () => editor.region.innerHTML,
			held: () => control.value,
		}
	},
}

const MENU_MARKUP =
	'<div data-within tabindex="-1"><button type="button" data-early>Early</button><div class="dropdown"><button type="button" class="dropdown-toggle" data-bs-toggle="dropdown" data-vn-menu data-vn-targets="menu-card">Actions</button><div class="dropdown-menu"><button type="button" class="dropdown-item">Open</button></div></div><div id="menu-card" tabindex="0">Card <button type="button" data-share>Share</button></div></div><button type="button" data-page>Page</button>'

const MENU_STEPS: Readonly<
	Record<string, (menu: VeneerMenuInterface, target: HTMLElement) => unknown>
> = {
	invoke: (_menu, target) =>
		target.dispatchEvent(
			new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }),
		),
	show: ({ dropdown }) => dropdown.show(),
	hide: ({ dropdown }) => dropdown.hide(),
	item: ({ dropdown }) => {
		const item = dropdown.menu?.querySelector<HTMLElement>('.dropdown-item')
		item?.focus()
		item?.click()
	},
	escape: () =>
		requireValue(document.activeElement).dispatchEvent(
			createKeyboardEvent('keydown', { key: 'Escape' }),
		),
	key: () => document.body.dispatchEvent(createKeyboardEvent('keydown', { key: 'a' })),
	press: () => document.body.dispatchEvent(createPointerEvent('pointerdown')),
	focus: ({ dropdown }) => dropdown.element.focus(),
	destroy: (menu) => menu.destroy(),
}

const MENU_STATES: Readonly<Record<string, readonly string[]>> = {
	idle: [],
	plain: ['show'],
	session: ['invoke'],
	armed: ['invoke', 'item'],
	destroyed: ['invoke', 'destroy'],
}

const MENU_CLOSES: Readonly<
	Record<string, (menu: VeneerMenuInterface, page: HTMLElement, options: KeyboardEventInit) => void>
> = {
	escape: (_menu, _page, options) => {
		requireValue(document.activeElement).dispatchEvent(
			createKeyboardEvent('keydown', { key: 'Escape', ...options }),
		)
	},
	item: ({ dropdown }) =>
		dropdown.menu?.querySelector<HTMLElement>('.dropdown-item:not(:disabled)')?.click(),
	hide: ({ dropdown }) => dropdown.hide(),
	toggle: ({ dropdown }) => {
		dropdown.element.focus()
		dropdown.element.click()
	},
	page: (_menu, page) => {
		page.focus()
		page.click()
	},
	tab: (_menu, page) => {
		page.focus()
		page.dispatchEvent(createKeyboardEvent('keyup', { key: 'Tab' }))
	},
}

const RESIZER_CALLS: Readonly<
	Record<
		string,
		(
			resizer: VeneerResizerInterface,
			separator: HTMLElement,
			options?: KeyboardEventInit,
		) => unknown
	>
> = {
	resize: (resizer) => resizer.resize(1, 22),
	clear: (resizer) => resizer.clear(),
	...Object.fromEntries(
		Object.entries({ arrow: 'ArrowRight', home: 'Home', enter: 'Enter', escape: 'Escape' }).map(
			([name, key]) => [
				name,
				(_resizer: VeneerResizerInterface, separator: HTMLElement, options?: KeyboardEventInit) =>
					separator.dispatchEvent(createKeyboardEvent('keydown', { key, ...options })),
			],
		),
	),
	double: (_resizer, separator) =>
		separator.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })),
	press: ({ element }, separator) => {
		// Bootstrap scrolls smoothly, so an earlier case's focus can still move the page under the
		// press; a fixed host stays where its point was read.
		element.parentElement?.style.setProperty('position', 'fixed')
		return pressMouse(readProtocolPoint(separator, { x: 12, y: 12 }))
	},
	secondary: (_resizer, separator) =>
		separator.dispatchEvent(createPointerEvent('pointerdown', { button: 2, isPrimary: true })),
	drag: (_resizer, separator) => dragMouse(readProtocolPoint(separator, { x: 22, y: 12 })),
	release: (_resizer, separator) => releaseMouse(readProtocolPoint(separator, { x: 12, y: 12 })),
	disabled: (_resizer, separator) => {
		separator.setAttribute('aria-disabled', 'true')
		return releaseMouse(readProtocolPoint(separator, { x: 12, y: 12 }))
	},
	cancel: (_resizer, separator) =>
		separator.dispatchEvent(createPointerEvent('pointercancel', { pointerId: SPLITTER_POINTER })),
	lost: async (_resizer, separator) => {
		await dragMouse(readProtocolPoint(separator, { x: 12, y: 14 }))
		separator.releasePointerCapture(SPLITTER_POINTER)
		await dragMouse(readProtocolPoint(separator, { x: 12, y: 16 }))
	},
	blur: () => window.dispatchEvent(new Event('blur')),
	viewport: () => window.dispatchEvent(new Event('resize')),
	disable: (_resizer, separator) => separator.setAttribute('aria-disabled', 'true'),
	disconnect: ({ element }) => element.remove(),
	separator: (_resizer, separator) => separator.remove(),
	destroy: (resizer) => resizer.destroy(),
}

const RESIZER_STATES: Readonly<Record<string, readonly string[]>> = {
	authored: [],
	held: ['resize'],
	grabbed: ['press'],
	destroyed: ['destroy'],
}

const RESIZER_TRAVEL: Readonly<Record<string, readonly [number, number]>> = {
	forward: [12, 0],
	backward: [-12, 0],
	across: [0, 9],
}

const RESIZER_ROOMS: Readonly<Record<string, readonly number[]>> = {
	free: [],
	spent: [100],
	least: [0],
}

const RESIZER_READY: Readonly<Record<string, readonly number[]>> = {
	clear: [22],
	enter: [22],
	double: [22],
	'clear/same': [],
	'enter/same': [],
	'double/same': [],
	'resize/same': [22],
	'arrow/same': [100],
	'home/same': [0],
}

const RESIZER_FAULTS: Readonly<
	Record<string, (table: HTMLTableElement, separator: HTMLElement, signal: AbortSignal) => void>
> = {
	host: (table) => table.setAttribute('aria-disabled', 'true'),
	separator: (_table, separator) => separator.setAttribute('aria-disabled', 'true'),
	hidden: (table) => {
		table.style.display = 'none'
	},
	vetoed: (table, _separator, signal) => {
		for (const name of [VENEER_RESIZER_EVENTS.resize, VENEER_RESIZER_EVENTS.start])
			table.addEventListener(name, (event) => event.preventDefault(), { signal })
	},
	prevented: (_table, _separator, signal) =>
		window.addEventListener('keydown', (event) => event.preventDefault(), {
			capture: true,
			signal,
		}),
}

const TREE_MARKUP = `<div role="tree" aria-label="Folders">${[
	['Inbox', 1],
	['Projects', 1, 'aria-expanded="true"'],
	['Notes', 2],
	['Reports', 2],
	['Baltic', 2, 'aria-expanded="false"'],
	['Brief', 3],
	['Tasks', 2],
	['Ports', 1],
]
	.map(
		([name, level, extra = '']) =>
			`<div role="treeitem" aria-level="${level}" ${extra}>${name}</div>`,
	)
	.join('')}</div>`

const TREE_ROWS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
	leaf: { name: 'Reports', next: 'Baltic', previous: 'Notes' },
	closed: { name: 'Baltic', next: 'Tasks', previous: 'Reports' },
	open: { name: 'Baltic', next: 'Brief', previous: 'Reports' },
}

const TREE_ENDS: Readonly<Record<string, string>> = {
	first: 'Inbox',
	last: 'Ports',
	parent: 'Projects',
}

const TREE_REQUESTS: Readonly<
	Record<string, (tree: VeneerTreeInterface, branch: HTMLElement, child: HTMLElement) => unknown>
> = {
	expand: (tree, branch) => tree.expand(branch),
	collapse: (tree, branch) => tree.collapse(branch),
	reveal: (tree, _branch, child) => tree.reveal(child),
	refresh: (tree) => tree.refresh(),
	click: (_tree, branch) => branch.click(),
	destroy: (tree) => tree.destroy(),
	...Object.fromEntries(
		Object.entries({ right: 'ArrowRight', left: 'ArrowLeft', enter: 'Enter', star: '*' }).map(
			([name, key]) => [
				name,
				(_tree: VeneerTreeInterface, branch: HTMLElement) =>
					branch.dispatchEvent(createKeyboardEvent('keydown', { key })),
			],
		),
	),
}

const TREE_STATES: Readonly<Record<string, readonly string[]>> = {
	closed: [],
	open: ['expand'],
	destroyed: ['expand', 'destroy'],
}

const TREE_FILTERS: Readonly<Record<string, { readonly stop: string; readonly query: string }>> = {
	shown: { stop: 'Reports', query: 'reports' },
	covered: { stop: 'Brief', query: 'baltic' },
	hidden: { stop: 'Reports', query: 'inbox' },
	empty: { stop: 'Reports', query: 'zzz' },
}

const TREE_STEPS: Readonly<
	Record<
		string,
		{
			readonly at: number
			readonly key: string
			readonly command: string
			readonly parent?: number
			readonly before?: number
		}
	>
> = {
	down: { at: 0, key: 'ArrowDown', command: '--next', before: 5 },
	boundary: { at: 0, key: 'ArrowUp', command: '--previous', before: 3 },
	capped: { at: 5, key: 'ArrowRight', command: '--indent', parent: 3 },
}

const TREE_FAULTS: Readonly<
	Record<string, (tree: VeneerTreeInterface, node: HTMLElement, signal: AbortSignal) => void>
> = {
	disabled: (_tree, node) => node.setAttribute('aria-disabled', 'true'),
	host: ({ element }) => element.setAttribute('aria-disabled', 'true'),
	filtered: (tree) => tree.filter('Guides'),
	vetoed: ({ element }, _node, signal) =>
		element.addEventListener(VENEER_TREE_EVENTS.move, (event) => event.preventDefault(), {
			signal,
		}),
	stale: ({ element }, _node, signal) =>
		element.addEventListener(
			VENEER_TREE_EVENTS.move,
			() =>
				element.append(
					build('div', { attributes: { role: 'treeitem', 'aria-level': '1' }, text: 'Notes' }),
				),
			{ signal },
		),
	prevented: (_tree, _node, signal) =>
		window.addEventListener('keydown', (event) => event.preventDefault(), {
			capture: true,
			signal,
		}),
}

const TREE_CALLS: Readonly<
	Record<string, (tree: VeneerTreeInterface, rows: readonly HTMLElement[]) => void>
> = {
	move: (tree, rows) => {
		tree.move(requireValue(rows[5]), { parent: rows[3] })
	},
	filter: (tree) => tree.filter('Guides'),
	disable: ({ element }) => element.setAttribute('aria-disabled', 'true'),
	destroy: (tree) => tree.destroy(),
}

// A branch of two items and a third that a case disables or removes, then a branch that loads.
const TREE_CHECKS = `<form><div role="tree" aria-label="Lanes" data-vn-checkable>${[
	['Northeast', 1, 'aria-expanded="true"'],
	['Newark to Boston', 2],
	['Albany to Buffalo', 2],
	['Erie to Toledo', 2],
	['Midwest', 1, 'aria-expanded="false" data-vn-lazy'],
]
	.map(
		([name, level, extra = '']) =>
			`<div role="treeitem" aria-level="${level}" ${extra}><label><input type="checkbox" aria-label="${name}"></label><span>${name}</span></div>`,
	)
	.join('')}</div></form>`

const TREE_PRESSES: Readonly<Record<string, (node: HTMLElement, key: KeyboardEvent) => unknown>> = {
	space: (node, key) => node.dispatchEvent(key),
	box: (node) => node.querySelector('input')?.click(),
	label: (node) => node.querySelector('label')?.click(),
	name: (node) => node.querySelector('span')?.click(),
}

const TREE_BARS: Readonly<
	Record<string, (host: HTMLElement, node: HTMLElement, box: HTMLInputElement) => void>
> = {
	nothing: () => {},
	row: (_host, node) => node.setAttribute('aria-disabled', 'true'),
	box: (_host, _node, box) => {
		box.disabled = true
	},
	host: (host) => host.setAttribute('aria-disabled', 'true'),
	absent: (_host, _node, box) => box.remove(),
}

// Each step leaves the items of its parent in a state the parent must read again.
const TREE_LATERS: Readonly<
	Record<
		string,
		(
			tree: VeneerTreeInterface,
			rows: readonly HTMLElement[],
			boxes: readonly HTMLInputElement[],
			above: boolean,
		) => unknown
	>
> = {
	load: (tree, rows) => tree.expand(requireValue(rows[4])),
	refresh: (tree, _rows, boxes, above) => {
		requireValue(boxes[1]).checked = !above
		tree.refresh()
	},
	detach: (_tree, rows) => rows[3]?.remove(),
	reset: (tree, _rows, boxes, above) => {
		requireValue(boxes[1]).checked = !above
		tree.refresh()
		boxes[1]?.form?.reset()
	},
	destroy: (tree) => tree.destroy(),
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
				await requireValue(LISTBOX_EVENTS[String(subject.event)])(listbox, option, outside)
				await Promise.resolve()
				const expanded = fixture.input.getAttribute('aria-expanded') === 'true'
				const descendant = fixture.input.getAttribute('aria-activedescendant')
				expect([listbox.shown, listbox.current?.id ?? null]).toEqual([expanded, descendant])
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
			key: [
				...['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'],
				...['Enter', 'Tab', 'Escape'],
			],
			held: Object.keys(KEY_GUARDS),
			popup: [true, false],
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture({ popup: subject.popup === true })
			const commits = createRecorder<readonly [HTMLElement, string]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: commits.handler,
			})
			const stop = new AbortController()
			try {
				requireValue(LISTBOX_STATES[String(subject.from)])(
					listbox,
					requireValue(fixture.options[1]),
				)
				for (const target of subject.held === 'prevented' ? [window] : [])
					target.addEventListener('keydown', (each) => each.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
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
				stop.abort()
				listbox.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leaves the listbox as listbox.md rules on a key another listener prevented', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Prevented keys',
		)
		const stop = new AbortController()
		window.addEventListener('keydown', (event) => event.preventDefault(), {
			capture: true,
			signal: stop.signal,
		})
		try {
			const cases = buildMatrixSubjects({
				from: ['closed', 'armed', 'open', 'active'],
				key: Object.keys(LISTBOX_KEYS),
				held: ['prevented'],
				popup: [true, false],
			}).map((subject): MatrixCase => {
				const fixture = renderListboxFixture({ popup: subject.popup === true })
				const option = requireValue(fixture.options[1])
				const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
					select: () => undefined,
				})
				try {
					requireValue(LISTBOX_STATES[String(subject.from)])(listbox, option)
					const { shown: expanded, current: active } = listbox
					fixture.input.dispatchEvent(
						createKeyboardEvent('keydown', LISTBOX_KEYS[String(subject.key)]),
					)
					return {
						subject,
						observed: {
							list: listbox.shown === expanded && listbox.current === active ? 'kept' : 'changed',
						},
					}
				} finally {
					listbox.destroy()
					fixture.root.remove()
				}
			})
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		} finally {
			stop.abort()
		}
	})

	it('shows, paints, counts, and offers a listbox row as listbox.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Row rules',
		)
		const texts: Readonly<Record<string, string>> = {
			match: 'Kiel',
			keywords: 'Gdańsk',
			aside: 'Gdańsk <span data-vn-aside>Kiel</span>',
			miss: 'Gdańsk',
		}
		const sources: Readonly<Record<string, readonly [string, string]>> = {
			local: ['aria-busy', 'false'],
			remote: ['data-vn-filter', 'none'],
			busy: ['aria-busy', 'true'],
			kept: ['aria-busy', 'true'],
		}
		const cases = buildMatrixSubjects({
			row: ['plain', 'pinned'],
			text: Object.keys(texts),
			source: Object.keys(sources),
			bar: ['nothing', 'disabled'],
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture()
			const option = requireValue(fixture.options[0])
			option.innerHTML = requireValue(texts[String(subject.text)])
			option.toggleAttribute('data-vn-pinned', subject.row === 'pinned')
			option.setAttribute('aria-disabled', String(subject.bar === 'disabled'))
			option.setAttribute('data-vn-keywords', subject.text === 'keywords' ? 'Kiel' : '')
			fixture.listbox.replaceChildren(option)
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: () => undefined,
			})
			try {
				for (const shown of subject.source === 'kept' ? [listbox] : []) shown.show()
				fixture.host.setAttribute(...requireValue(sources[String(subject.source)]))
				const count = listbox.filter('kiel')
				return {
					subject,
					observed: {
						display: option.hidden ? 'hidden' : 'shown',
						paint: CSS.highlights.has('vn-match') ? 'painted' : 'plain',
						tally: count === 1 ? 'counted' : 'omitted',
						candidate: listbox.activate(option) ? 'offered' : 'refused',
					},
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leads automatic activation with the option listbox.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Automatic lead',
		)
		const cases = buildMatrixSubjects({
			matches: ['some', 'zero'],
			bar: ['nothing', 'disabled'],
			source: ['local', 'remote', 'busy'],
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture()
			const pinned = requireValue(fixture.options[0])
			const match = requireValue(fixture.options[1])
			pinned.setAttribute('data-vn-pinned', '')
			pinned.setAttribute('aria-disabled', String(subject.bar === 'disabled'))
			fixture.listbox.replaceChildren(pinned, ...(subject.matches === 'some' ? [match] : []))
			fixture.host.setAttribute('data-vn-filter', subject.source === 'remote' ? 'none' : 'text')
			fixture.host.setAttribute('aria-busy', String(subject.source === 'busy'))
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: true,
				select: () => undefined,
			})
			try {
				listbox.filter('gdy')
				return {
					subject,
					observed: {
						lead:
							[
								{ name: 'nothing', option: undefined },
								{ name: 'match', option: match },
								{ name: 'pinned', option: pinned },
							].find(({ option }) => option === listbox.current)?.name ?? 'another',
					},
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('activates the better of two listbox rows as listbox.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Best match',
		)
		const names: Readonly<Record<string, string>> = {
			whole: 'Port',
			label: 'Portland',
			word: 'New Port',
			part: 'Airport',
			keywords: 'Kiel',
		}
		const cases = buildMatrixSubjects({
			earlier: Object.keys(names),
			later: Object.keys(names),
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture()
			const [earlier, later] = [subject.earlier, subject.later].map((name) =>
				build('div', {
					attributes: { role: 'option', 'data-vn-keywords': name === 'keywords' ? 'port' : '' },
					text: requireValue(names[String(name)]),
				}),
			)
			fixture.listbox.replaceChildren(requireValue(earlier), requireValue(later))
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				automatic: true,
				select: () => undefined,
			})
			try {
				listbox.filter('port')
				return {
					subject,
					observed: {
						best:
							[
								{ name: 'earlier', option: earlier },
								{ name: 'later', option: later },
							].find(({ option }) => option === listbox.current)?.name ?? 'another',
					},
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('scrolls the label of a listbox group as listbox.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Group labels',
		)
		const cases = ['first', 'later'].map((place): MatrixCase => {
			const fixture = renderListboxFixture({ groups: true })
			fixture.frame.style.cssText = 'display: block; max-block-size: 160px; overflow-y: auto'
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: () => undefined,
			})
			const label = requireValue(fixture.listbox.querySelectorAll('[role="presentation"]')[1])
			try {
				listbox.show()
				listbox.activate(fixture.options.at(-1))
				listbox.activate(fixture.options[place === 'first' ? 8 : 9])
				const top = label.getBoundingClientRect().top
				return {
					subject: { place },
					observed: {
						title: top >= fixture.frame.getBoundingClientRect().top ? 'scrolled' : 'left',
					},
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('lists, notes, and announces the answer of a listbox query as listbox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Query answers',
		)
		const sentences: Readonly<Record<string, string>> = {
			'': 'nothing',
			'16 results': 'count',
			'The port search failed.': 'failure',
			'Type two or more letters.': 'least',
		}
		const cases = await Promise.all(
			buildMatrixSubjects({ answer: Object.keys(LISTBOX_ANSWERS), listed: [true, false] }).map(
				async (subject): Promise<MatrixCase> => {
					const fixture = renderListboxFixture({ rows: ['slow', 'failed', 'short'] })
					const presses = createRecorder<readonly [HTMLElement, string]>()
					const queries = createRecorder<readonly [string]>()
					const option = requireValue(fixture.options[0])
					fixture.host.setAttribute('data-vn-filter', 'none')
					const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
						min: 2,
						query: ({ query }) => queries.handler(query),
						select: presses.handler,
					})
					try {
						for (const text of subject.listed === true ? ['gd'] : []) {
							fixture.input.value = text
							fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
							await waitForDelay(10)
							fixture.host.setAttribute('aria-busy', 'false')
							await Promise.resolve()
						}
						const count = queries.count
						fixture.input.value = subject.answer === 'short' ? 'g' : 'gda'
						fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
						// Absence window: a query with no delay leaves in the task after its text.
						await waitForDelay(10)
						expect(queries.count - count).toBe(subject.answer === 'short' ? 0 : 1)
						requireValue(LISTBOX_ANSWERS[String(subject.answer)])(listbox)
						await Promise.resolve()
						const rows = option.hidden ? 'hidden' : 'shown'
						const notice =
							(
								[
									['loading', 'slow'],
									['failed', 'failed'],
									['short', 'short'],
								] as const
							).find(
								([, name]) =>
									fixture.frame.querySelector(`[data-vn-${name}]:not([hidden])`) !== null,
							)?.[0] ?? 'nothing'
						await waitForDelay(VENEER_LISTBOX_STATUS_DELAY + 60)
						const output = requireValue(fixture.host.querySelector('output'))
						const status = sentences[output.textContent] ?? output.textContent
						option.click()
						return {
							subject,
							observed: { rows, notice, status, pressed: presses.calls[0]?.[1] ?? 'nothing' },
						}
					} finally {
						listbox.destroy()
						fixture.root.remove()
					}
				},
			),
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('asks a source on a press of the listbox field as listbox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Field presses',
		)
		const cases = await Promise.all(
			buildMatrixSubjects({
				event: ['press'],
				field: ['blank', 'typed'],
				past: ['nothing', 'same', 'other', 'dismissed'],
			}).map(async (subject): Promise<MatrixCase> => {
				const fixture = renderListboxFixture({ rows: ['slow'] })
				const queries = createRecorder<readonly [string]>()
				const option = requireValue(fixture.options[0])
				const text = subject.field === 'blank' ? '' : 'gd'
				const typed: Readonly<Record<string, readonly string[]>> = {
					nothing: [],
					same: [text],
					other: ['gdy'],
					dismissed: ['gdy', text],
				}
				fixture.host.setAttribute('data-vn-filter', 'none')
				const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
					pressable: true,
					query: ({ query }) => queries.handler(query),
					select: () => undefined,
				})
				try {
					for (const [index, value] of requireValue(typed[String(subject.past)]).entries()) {
						// The second text of a dismissed query waits for a debounce that the collapse ends.
						fixture.host.setAttribute('data-vn-debounce', index === 0 ? '0' : '60000')
						fixture.input.value = value
						fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
						// Absence window: a query with no delay leaves in the task after its text.
						await waitForDelay(10)
						expect(queries.count).toBe(1)
						if (index === 0) fixture.host.setAttribute('aria-busy', 'false')
						await Promise.resolve()
					}
					listbox.hide()
					fixture.host.setAttribute('data-vn-debounce', '0')
					fixture.input.value = text
					const count = queries.count
					fixture.input.click()
					const opens = option.hidden ? 'loading' : 'rows'
					expect(listbox.shown).toBe(true)
					expect(fixture.frame.querySelector('[data-vn-slow]:not([hidden])') !== null).toBe(
						option.hidden,
					)
					await waitForDelay(10)
					const asked = queries.calls.slice(count).map(([query]) => query)
					return {
						subject,
						observed: {
							asked: asked.length === 0 ? 'nothing' : asked.join() === text ? 'text' : 'another',
							opens,
						},
					}
				} finally {
					listbox.destroy()
					fixture.root.remove()
				}
			}),
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('asks a source on an opening of the listbox field as listbox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Remote openings',
		)
		const cases: MatrixCase[] = []
		// One field at a time stands in view, because a field out of view closes its list.
		for (const subject of buildMatrixSubjects({
			event: ['expand', 'down', 'up', 'lower'],
			field: ['blank', 'typed'],
			popup: [true, false],
			past: ['nothing', 'same', 'other', 'dismissed'],
		})) {
			const text = subject.field === 'blank' ? '' : 'gd'
			const typed: Readonly<Record<string, readonly string[]>> = {
				nothing: [],
				same: [text],
				other: ['gdy'],
				dismissed: ['gdy', text],
			}
			const fixture = renderListboxFixture({ rows: ['slow'], popup: subject.popup === true })
			const queries = createRecorder<readonly [string]>()
			const option = requireValue(fixture.options[0])
			fixture.host.setAttribute('data-vn-filter', 'none')
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				query: ({ query }) => queries.handler(query),
				select: () => undefined,
			})
			try {
				for (const [index, value] of requireValue(typed[String(subject.past)]).entries()) {
					// The second text of a dismissed query waits for a debounce that the collapse ends.
					fixture.host.setAttribute('data-vn-debounce', index === 0 ? '0' : '60000')
					fixture.input.value = value
					fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
					// Absence window: a query with no delay leaves in the task after its text.
					await waitForDelay(10)
					expect(queries.count).toBe(1)
					fixture.host.setAttribute('aria-busy', index === 0 ? 'false' : 'true')
					await Promise.resolve()
				}
				listbox.hide()
				fixture.host.setAttribute('data-vn-debounce', '0')
				fixture.input.value = text
				const count = queries.count
				await requireValue(LISTBOX_EVENTS[String(subject.event)])(listbox, option, fixture.root)
				const opens = option.hidden ? 'loading' : 'rows'
				expect(listbox.shown).toBe(true)
				expect(fixture.frame.querySelector('[data-vn-slow]:not([hidden])') !== null).toBe(
					option.hidden,
				)
				await waitForDelay(10)
				const asked = queries.calls.slice(count).map(([query]) => query)
				cases.push({
					subject,
					observed: {
						asked: asked.length === 0 ? 'nothing' : asked.join('|') === text ? 'text' : 'another',
						opens,
					},
				})
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('words the counting sentence of the listbox as listbox.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Status',
		)
		const sentences: Readonly<Record<string, string>> = {
			'1 result': 'count',
			'1 result, not available': 'unavailable',
			'No results': 'empty',
		}
		const cases = buildMatrixSubjects({
			matches: ['some', 'zero'],
			disabled: ['some', 'zero'],
		}).map((subject): MatrixCase => {
			const text = describeListboxCount(
				subject.matches === 'some' ? 1 : 0,
				'gd',
				subject.disabled === 'some' ? 1 : 0,
			)
			return { subject, observed: { sentence: sentences[text] ?? text } }
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('hands the active option to the replacement listbox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Active replacement',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			value: ['same', 'other'],
			bar: ['nothing', 'disabled', 'withheld'],
		})) {
			const fixture = renderListboxFixture()
			const active = requireValue(fixture.options[1])
			const replacement = build('div', {
				attributes: {
					role: 'option',
					'data-vn-value': subject.value === 'same' ? 'gdynia' : 'gdynia-north',
					'aria-disabled': String(subject.bar === 'disabled'),
				},
				text: 'Gdynia',
			})
			replacement.toggleAttribute('hidden', subject.bar === 'withheld')
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: () => undefined,
			})
			try {
				listbox.show()
				listbox.activate(active)
				active.replaceWith(replacement)
				await Promise.resolve()
				cases.push({
					subject,
					observed: {
						successor:
							[
								{ name: 'clears', option: undefined },
								{ name: 'follows', option: replacement },
							].find(({ option }) => option === listbox.current)?.name ?? 'another',
					},
				})
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('commits an active pinned row on the keys listbox.md rules while a query waits', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Waiting keys',
		)
		const waits: Readonly<Record<string, { readonly typed: string; readonly delay: string }>> = {
			nothing: { typed: '', delay: '0' },
			debounce: { typed: 'g', delay: '60000' },
			request: { typed: 'g', delay: '0' },
		}
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			key: ['Enter', 'Tab'],
			wait: Object.keys(waits),
			popup: [true, false],
		})) {
			const fixture = renderListboxFixture({ popup: subject.popup === true })
			const pinned = requireValue(fixture.options[0])
			const queries = createRecorder<readonly [string]>()
			const commits = createRecorder<readonly [HTMLElement, string]>()
			const wait = requireValue(waits[String(subject.wait)])
			pinned.setAttribute('data-vn-pinned', '')
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.host.setAttribute('data-vn-debounce', wait.delay)
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				query: ({ query }) => queries.handler(query),
				select: commits.handler,
			})
			try {
				fixture.input.focus()
				for (const data of wait.typed)
					fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true, data }))
				// Absence window: a query with no delay leaves in the task after its text.
				await waitForDelay(10)
				expect(queries.count).toBe(subject.wait === 'request' ? 1 : 0)
				listbox.show()
				expect(listbox.activate(pinned)).toBe(true)
				fixture.input.dispatchEvent(createKeyboardEvent('keydown', { key: String(subject.key) }))
				cases.push({ subject, observed: { taken: commits.calls[0]?.[1] ?? 'nothing' } })
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('filters composed text at the phases listbox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Composed text',
		)
		const cases: MatrixCase[] = []
		for (const query of ['unsent', 'sent']) {
			const fixture = renderListboxFixture()
			const queries = createRecorder<readonly [string]>()
			const filters = createRecorder<readonly [string]>()
			const texts = query === 'sent' ? queries : filters
			fixture.host.setAttribute('data-vn-filter', query === 'sent' ? 'none' : 'text')
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				query: (request) => queries.handler(request.query),
				when: (_count, text) => {
					filters.handler(text)
					return true
				},
				select: () => undefined,
			})
			try {
				fixture.input.focus()
				await sendProtocol('Input.imeSetComposition', {
					text: 'gd',
					selectionStart: 2,
					selectionEnd: 2,
				})
				// Absence windows: a query leaves in the task after its text.
				await waitForDelay(20)
				const composed = texts.count
				await sendProtocol('Input.insertText', { text: 'gd' })
				await waitForDelay(20)
				for (const [phase, count] of [
					['compose', composed],
					['commit', texts.count - composed],
				] as const)
					cases.push({
						subject: { phase, query },
						observed: { filter: count === 1 ? 'ran' : count === 0 ? 'skipped' : 'repeated' },
					})
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it.each([
		{
			change: 'expansion',
			act: (listbox: VeneerListboxInterface) => {
				listbox.hide()
				listbox.show()
				listbox.hide()
			},
		},
		{
			change: 'active',
			act: (listbox: VeneerListboxInterface) => {
				listbox.next()
				listbox.next()
			},
		},
		{
			change: 'count',
			act: ({ listbox }: VeneerListboxInterface) =>
				listbox.lastElementChild?.setAttribute('hidden', ''),
		},
		{
			change: 'reverted',
			act: (listbox: VeneerListboxInterface) => {
				listbox.next()
				listbox.previous()
			},
		},
		{
			change: 'destroyed',
			act: (listbox: VeneerListboxInterface) => {
				listbox.next()
				listbox.destroy()
			},
		},
	])(
		'reports the listbox state as listbox.md rules for the $change changes of one task',
		async ({ change, act }) => {
			const matrix = filterMatrixRows(
				parseMatrix('listbox', listboxMatrix),
				(row) => row.section === 'State report',
			)
			const fixture = renderListboxFixture()
			const reports = createRecorder<readonly [unknown]>()
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				state: reports.handler,
				select: () => undefined,
			})
			try {
				listbox.show()
				listbox.next()
				await waitForCondition('the opened state reports', () => reports.count === 1)
				act(listbox)
				// Absence window: a report leaves in the task after its change.
				await waitForDelay(20)
				const report = ['nothing', 'one'][reports.count - 1] ?? 'repeated'
				expect(
					scanMatrixCases(matrix, [{ subject: { change }, observed: { report } }]),
				).toStrictEqual([])
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		},
	)

	it('opens the autocomplete popup over the text autocomplete.md rules for every door', () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Opening',
		)
		const doors = { ...FIELD_DOORS, plain: requireValue(FIELD_DOORS.press) }
		const texts: Readonly<Record<string, string>> = { ...FIELD_TEXT, short: 'g' }
		const cases = buildMatrixSubjects({
			door: Object.keys(doors),
			text: Object.keys(texts),
		}).map((subject): MatrixCase => {
			const fixture = renderListboxFixture({ rows: ['short'] })
			fixture.host.toggleAttribute('data-vn-pressable', subject.door === 'press')
			fixture.host.setAttribute('data-vn-min', subject.text === 'short' ? '2' : '0')
			const field = createVeneerAutocomplete(fixture.host)
			try {
				fixture.input.value = requireValue(texts[String(subject.text)])
				requireValue(Object.entries(doors).find(([name]) => name === subject.door))[1](field)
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
							].find(({ option }) => option === field.current)?.name ?? 'another',
					},
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('asks a source on an opening of the autocomplete field as autocomplete.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Remote openings',
		)
		const cases: MatrixCase[] = []
		// One field at a time stands in view, because a field out of view closes its list.
		for (const subject of buildMatrixSubjects({
			door: ['show', 'down', 'up', 'lower', 'press'],
			text: ['blank', 'match'],
			past: ['nothing', 'same', 'other', 'dismissed'],
		})) {
			const text = subject.text === 'blank' ? '' : 'g'
			const typed: Readonly<Record<string, readonly string[]>> = {
				nothing: [],
				same: [text],
				other: ['gdy'],
				dismissed: ['gdy', text],
			}
			const fixture = renderListboxFixture({ rows: ['slow'] })
			const queries = createRecorder<readonly [string]>()
			const option = requireValue(fixture.options[0])
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.host.toggleAttribute('data-vn-pressable', subject.door === 'press')
			const field = createVeneerAutocomplete(fixture.host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				for (const [index, value] of requireValue(typed[String(subject.past)]).entries()) {
					// The second text of a dismissed query waits for a debounce that `hide` ends.
					fixture.host.setAttribute('data-vn-debounce', index === 0 ? '0' : '60000')
					fixture.input.value = value
					requireValue(FIELD_DOORS.type)(field)
					// Absence window: a query with no delay leaves in the task after its text.
					await waitForDelay(10)
					expect(queries.count).toBe(1)
					fixture.host.setAttribute('aria-busy', index === 0 ? 'false' : 'true')
					await Promise.resolve()
				}
				field.hide()
				fixture.host.setAttribute('data-vn-debounce', '0')
				fixture.input.value = text
				const count = queries.count
				requireValue(FIELD_DOORS[String(subject.door)])(field)
				const opens = option.hidden ? 'loading' : 'options'
				expect(field.shown).toBe(true)
				expect(fixture.frame.querySelector('[data-vn-slow]:not([hidden])') !== null).toBe(
					option.hidden,
				)
				await waitForDelay(10)
				const asked = queries.calls.slice(count).map(([query]) => query)
				cases.push({
					subject,
					observed: {
						asked: asked.length === 0 ? 'nothing' : asked.join('|') === text ? 'text' : 'another',
						opens,
					},
				})
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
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
					? [build('p', { text: 'Searching', attributes: { 'data-vn-slow': '', hidden: '' } })]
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

	it.each(QUERY_ENGINES)(
		'fails a query on the promise its hook returns as the $scope matrix rules',
		async ({ scope, source, section, outcomes, rule, render: renderFixture, create }) => {
			const matrix = filterMatrixRows(parseMatrix(scope, source), (row) => row.section === section)
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({ promise: Object.keys(QUERY_ANSWERS) })) {
				const fixture = renderFixture()
				fixture.host.setAttribute('data-vn-filter', 'none')
				const failed = build('p', {
					text: 'The search failed.',
					attributes: { 'data-vn-failed': '', hidden: '' },
				})
				fixture.frame.append(failed)
				const answers: Array<PromiseWithResolvers<void>> = []
				const engine = create(fixture.host, () => {
					const answer = Promise.withResolvers<void>()
					answers.push(answer)
					return subject.promise === 'absent' ? undefined : answer.promise
				})
				try {
					fixture.input.focus()
					for (const [index, text] of (subject.promise === 'overtaken'
						? ['z', 'zq']
						: ['z']
					).entries()) {
						fixture.input.value = text
						fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
						await waitForCondition('the source is asked', () => answers.length === index + 1)
					}
					requireValue(QUERY_ANSWERS[String(subject.promise)])(requireValue(answers[0]))
					// Absence window: a settled promise reaches the engine in microtasks, before a later task.
					await waitForDelay(10)
					const observed = {
						failure: failed.hidden ? 'hides' : 'shows',
						busy: fixture.host.getAttribute('aria-busy') === 'true' ? 'holds' : 'ends',
						loading: fixture.host.hasAttribute('data-vn-slow') ? 'shows' : 'hides',
					}
					cases.push({
						subject: rule(String(subject.promise)),
						observed: Object.fromEntries(outcomes.map((outcome) => [outcome, observed[outcome]])),
					})
				} finally {
					engine.destroy()
					fixture.root.remove()
				}
			}
			expect(cases).toHaveLength(4)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		},
	)

	it('borrows a datalist as autocomplete.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Borrowed list',
		)
		const cases = buildMatrixSubjects({ source: [true, false], authored: [true, false] }).map(
			(subject): MatrixCase => {
				const fixture = renderListboxFixture()
				const id = `matrix-ports-${crypto.randomUUID()}`
				const source = build('datalist', { attributes: { id } })
				source.append(build('option', { attributes: { value: 'Oslo' } }))
				fixture.input.setAttribute('list', id)
				fixture.host.append(...(subject.source === true ? [source] : []))
				fixture.listbox.replaceChildren(
					...(subject.authored === true ? fixture.options.slice(0, 1) : []),
				)
				const built = captureError(() => createVeneerAutocomplete(fixture.host))
				try {
					const [option] = fixture.listbox.querySelectorAll('[role="option"]')
					return {
						subject,
						observed: {
							options: isVeneerError(built)
								? 'refused'
								: option?.textContent === 'Oslo'
									? 'rendered'
									: 'authored',
							list: fixture.input.hasAttribute('list') ? 'kept' : 'taken',
						},
					}
				} finally {
					new VeneerRegistry(document)
						.component(createVeneerAutocompletePlugin(), fixture.host)
						?.destroy()
					fixture.root.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('opens the listbox past the gates listbox.md rules', () => {
		const cases = Object.entries(LISTBOX_GATES).map(([gate, close]): MatrixCase => {
			const fixture = renderListboxFixture()
			const fieldset = build('fieldset')
			fixture.host.before(fieldset)
			fieldset.append(fixture.host)
			const listbox = new VeneerListbox(readListboxAnatomy(fixture.host), {
				select: () => undefined,
			})
			try {
				close(fixture.input, fixture.input)
				listbox.show()
				return {
					subject: { gate },
					observed: { expansion: listbox.shown ? 'shown' : 'refused' },
				}
			} finally {
				listbox.destroy()
				fixture.root.remove()
			}
		})
		const matrix = filterMatrixRows(
			parseMatrix('listbox', listboxMatrix),
			(row) => row.section === 'Opening gate',
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it.each([
		{
			scope: 'autocomplete',
			source: autocompleteMatrix,
			render: renderListboxFixture,
			create: createVeneerAutocomplete,
		},
		{
			scope: 'combobox',
			source: comboboxMatrix,
			render: renderComboboxFixture,
			create: createVeneerCombobox,
		},
	])(
		'commits a pressed row of the $scope into the fields its matrix rules',
		({ scope, source, render: draw, create }) => {
			const cases = Object.entries(FIELD_GATES).map(([gate, close]): MatrixCase => {
				const { root, host, input } = draw()
				const fieldset = build('fieldset')
				host.before(fieldset)
				fieldset.append(host)
				const field = create(host)
				try {
					expect(field.show()).toBe(true)
					const before = input.value
					close(host.querySelector('select') ?? input, input)
					requireValue(host.querySelectorAll<HTMLElement>('[role="option"]')[3]).click()
					return {
						subject: { gate },
						observed: { commits: input.value === before ? 'nothing' : 'written' },
					}
				} finally {
					field.destroy()
					root.remove()
				}
			})
			const matrix = filterMatrixRows(
				parseMatrix(scope, source),
				(row) => row.section === 'Unavailable field',
			)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		},
	)

	it('spaces a completed word as autocomplete.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('autocomplete', autocompleteMatrix),
			(row) => row.section === 'Completed words',
		)
		const rests: Readonly<Record<string, string>> = { space: ' x', newline: '\nx', end: '' }
		const cases = Object.entries(rests).map(([after, rest]): MatrixCase => {
			const fixture = renderListboxFixture()
			const area = build('textarea', { attributes: { autocomplete: 'off' } })
			fixture.input.replaceWith(area)
			fixture.host.setAttribute('data-vn-caret', '@')
			const field = createVeneerAutocomplete(fixture.host)
			try {
				area.value = `@g${rest}`
				area.setSelectionRange(2, 2)
				field.select(requireValue(fixture.options[7]))
				return {
					subject: { after },
					observed: {
						gap:
							[
								{ name: 'written', value: `kiel ${rest}` },
								{ name: 'kept', value: `kiel${rest}` },
							].find(({ value }) => value === area.value)?.name ?? area.value,
					},
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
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
				const refusals = createRecorder<readonly [Event]>()
				fixture.host.addEventListener(VENEER_COMBOBOX_EVENTS.refuse, refusals.handler)
				fixture.input.focus()
				fixture.input.value = requireValue(COMBOBOX_TEXT[String(subject.text)])
				settle(field, fixture.next)
				const refused = fixture.input.validity.customError
				expect([
					fixture.control.validity.customError,
					fixture.input.getAttribute('aria-invalid'),
					fixture.input.classList.contains(CLASS_NAMES.bootstrap.components.is.invalid),
				]).toEqual([refused, refused ? 'true' : null, refused])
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
						validity: refused ? 'refused' : 'valid',
						event: requireValue(['nothing', 'refuse'][refusals.count]),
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
					expect(field.shown).toBe(true)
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
								].find(({ option }) => option === field.current)?.name ?? 'another',
							mark:
								[
									{ name: 'nothing', marked: [] },
									{ name: 'chosen', marked: ['Kiel'] },
								].find(
									({ marked }) =>
										marked.join() ===
										readListboxOptions(
											fixture.listbox,
											`[${ATTRIBUTE_NAMES.veneer.combobox.chosen}]`,
										).join(),
								)?.name ?? 'another',
						},
					}
				} finally {
					field.destroy()
					fixture.root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('asks a source on an opening of the combobox field as combobox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Remote openings',
		)
		const texts: Readonly<Record<string, string>> = { kept: 'Kiel', typed: 'g', blank: '' }
		const cases: MatrixCase[] = []
		// One field at a time stands in view, because a field out of view closes its list.
		for (const subject of buildMatrixSubjects({
			door: ['press', 'show', 'down', 'up', 'lower'],
			text: Object.keys(texts),
			chosen: [true, false],
			past: ['nothing', 'same', 'other', 'dismissed'],
		}).filter(({ text, chosen }) => text !== 'kept' || chosen === true)) {
			const text = requireValue(texts[String(subject.text)])
			const typed: Readonly<Record<string, readonly string[]>> = {
				nothing: [],
				same: [text],
				other: ['gdy'],
				dismissed: ['gdy', text],
			}
			const fixture = renderComboboxFixture({ value: subject.chosen === true ? 'kiel' : '' })
			const loading = build('p', {
				text: 'Searching',
				attributes: { 'data-vn-slow': '', hidden: '' },
			})
			fixture.frame.append(loading)
			fixture.host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const field = createVeneerCombobox(fixture.host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				for (const [index, value] of requireValue(typed[String(subject.past)]).entries()) {
					// The second text of a dismissed query waits for a debounce that `hide` ends.
					fixture.host.setAttribute('data-vn-debounce', index === 0 ? '0' : '60000')
					fixture.input.value = value
					requireValue(FIELD_DOORS.type)(field)
					// Absence window: a query with no delay leaves in the task after its text.
					await waitForDelay(10)
					expect(queries.count).toBe(1)
					fixture.host.setAttribute('aria-busy', index === 0 ? 'false' : 'true')
					await Promise.resolve()
				}
				field.hide()
				fixture.host.setAttribute('data-vn-debounce', '0')
				fixture.input.value = text
				const count = queries.count
				requireValue(FIELD_DOORS[String(subject.door)])(field)
				const rows = readListboxOptions(fixture.listbox).length
				expect([field.shown, rows > 0]).toStrictEqual([true, loading.hidden])
				await waitForDelay(10)
				const asked = queries.calls.slice(count).map(([query]) => query)
				cases.push({
					subject,
					observed: {
						asked: asked.length === 0 ? 'nothing' : asked.join('|') === text ? 'text' : 'another',
						opens: rows > 0 ? 'rows' : 'loading',
					},
				})
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leaves the active option of an answer to a blank combobox field or a chosen label as combobox.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Remote answers',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			text: ['kept', 'blank'],
			moved: [true, false],
			offered: [true, false],
		})) {
			const fixture = renderComboboxFixture({ value: 'kiel' })
			const chosen = requireValue(fixture.control.selectedOptions[0])
			const pinned = new Option('Add a port', 'create')
			pinned.setAttribute(ATTRIBUTE_NAMES.veneer.listbox.pinned, '')
			fixture.control.append(pinned)
			fixture.host.setAttribute('data-vn-filter', 'none')
			const queries = createRecorder<readonly [string]>()
			const field = createVeneerCombobox(fixture.host, {
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				fixture.input.value = subject.text === 'kept' ? 'Kiel' : ''
				requireValue(FIELD_DOORS.type)(field)
				await waitForCondition('the text is asked', () => queries.count === 1)
				for (const door of subject.moved === true ? [FIELD_DOORS.down] : [])
					requireValue(door)(field)
				expect(field.current?.textContent).toBe(subject.moved === true ? 'Add a port' : undefined)
				chosen.hidden = subject.offered === false
				fixture.host.setAttribute('aria-busy', 'false')
				// The select's own rows render in a later microtask than the answer.
				await waitForDelay()
				expect(readListboxOptions(fixture.listbox).length).toBeGreaterThan(1)
				cases.push({
					subject,
					observed: {
						lead:
							[
								{ name: 'nothing', text: undefined },
								{ name: 'pinned', text: 'Add a port' },
								{ name: 'chosen', text: 'Kiel' },
							].find(({ text }) => text === field.current?.textContent)?.name ?? 'another',
					},
				})
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers a press on the combobox as combobox.md rules for every popup state and text', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Press',
		)
		const cases = buildMatrixSubjects({
			popup: ['open', 'closed'],
			text: ['kept', 'typed', 'blank'],
		}).map((subject): MatrixCase => {
			const fixture = renderComboboxFixture({ value: 'gdansk' })
			const field = createVeneerCombobox(fixture.host)
			const { input } = fixture
			try {
				input.focus()
				input.value = requireValue(COMBOBOX_TEXT[String(subject.text)])
				for (const opened of subject.popup === 'open' ? [field] : []) opened.show()
				input.setSelectionRange(input.value.length, input.value.length)
				input.click()
				const span = [input.selectionStart, input.selectionEnd].join()
				return {
					subject,
					observed: {
						result: field.shown ? 'open' : 'closed',
						selection:
							[
								{ name: 'nothing', span: [input.value.length, input.value.length].join() },
								{ name: 'all', span: [0, input.value.length].join() },
							].find((entry) => entry.span === span)?.name ?? 'another',
					},
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers Escape on the combobox as combobox.md rules for every popup state, text, and earlier refusal', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Escape',
		)
		const cases = buildMatrixSubjects({
			popup: ['open', 'closed'],
			text: ['kept', 'typed'],
			prior: [true, false],
		})
			.filter(({ text, prior }) => text === 'typed' || prior === false)
			.map((subject): MatrixCase => {
				const fixture = renderComboboxFixture({ value: 'gdansk' })
				const field = createVeneerCombobox(fixture.host)
				const passed = createRecorder<readonly [Event]>()
				fixture.root.addEventListener('keydown', passed.handler)
				const { input } = fixture
				try {
					input.focus()
					input.value = requireValue(COMBOBOX_TEXT[String(subject.text)])
					for (const settle of subject.prior === true
						? [requireValue(COMBOBOX_SETTLERS.enter)]
						: [])
						settle(field, fixture.next)
					expect(input.validity.customError).toBe(subject.prior)
					for (const opened of subject.popup === 'open' ? [field] : []) opened.show()
					const before = passed.count
					const event = createKeyboardEvent('keydown', { key: 'Escape' })
					input.dispatchEvent(event)
					expect(field.shown).toBe(false)
					expect(event.defaultPrevented).toBe(passed.count === before)
					return {
						subject,
						observed: {
							reply:
								passed.count > before ? 'passes' : subject.popup === 'open' ? 'closes' : 'undoes',
							after: input.value === COMBOBOX_TEXT.kept ? 'label' : 'typed',
							refusal: input.validity.customError ? 'refused' : 'valid',
						},
					}
				} finally {
					field.destroy()
					fixture.root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('lists the empty-value option of the combobox as combobox.md rules for every text and source', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Empty-value option',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			text: ['kept', 'typed', 'blank'],
			source: ['local', 'remote'],
		})) {
			const fixture = renderComboboxFixture({ value: 'gdansk' })
			fixture.host.setAttribute(
				ATTRIBUTE_NAMES.veneer.listbox.filter,
				subject.source === 'remote' ? 'none' : 'contains',
			)
			const field = createVeneerCombobox(fixture.host, {
				on: {
					query: () => {
						fixture.control.append(new Option('Port of Oslo', 'oslo'))
						fixture.host.setAttribute('aria-busy', 'false')
					},
				},
			})
			try {
				fixture.input.focus()
				fixture.input.value =
					subject.text === 'typed' ? 'port' : requireValue(COMBOBOX_TEXT[String(subject.text)])
				fixture.input.click()
				await waitForCondition(
					'the list shows its rows or its empty row',
					() => field.shown && fixture.host.getAttribute('aria-busy') !== 'true',
				)
				const option = requireValue(
					fixture.listbox.querySelector<HTMLElement>(
						`[${ATTRIBUTE_NAMES.veneer.listbox.value}=""]`,
					),
				)
				cases.push({ subject, observed: { aside: option.hidden ? 'hidden' : 'listed' } })
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('writes the classes combobox.md rules on each element the combobox renders', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Rendered elements',
		)
		const forms: Readonly<Record<string, string>> = {
			'small text-uppercase fw-semibold font-monospace text-body-secondary px-3 pt-2 pb-1':
				'capitals',
			'dropdown-item ps-4': 'indent',
			'dropdown-item': 'nothing',
		}
		const fixture = renderComboboxFixture({ groups: true })
		const field = createVeneerCombobox(fixture.host)
		try {
			const cases = Object.entries({
				label: '[role="group"] > [role="presentation"]',
				member: '[role="group"] > [role="option"]',
				single: '[role="listbox"] > [role="option"]',
			}).map(([element, selector]): MatrixCase => {
				const { className } = requireValue(fixture.host.querySelector(selector))
				return { subject: { element }, observed: { form: forms[className] ?? className } }
			})
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		} finally {
			field.destroy()
			fixture.root.remove()
		}
	})

	it('reflects the select into the combobox as combobox.md rules for every cause and written value', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Reflection',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			cause: Object.keys(COMBOBOX_CAUSES),
			written: [true, false],
		})) {
			const fixture = renderComboboxFixture({ form: true, value: 'gdansk' })
			const changes = createRecorder<readonly [Event]>()
			fixture.host.addEventListener(VENEER_COMBOBOX_EVENTS.change, changes.handler)
			const field = createVeneerCombobox(fixture.host)
			try {
				for (const value of subject.written === true ? ['kiel'] : []) field.control.value = value
				fixture.input.focus()
				fixture.input.value = requireValue(COMBOBOX_TEXT.unmatched)
				requireValue(COMBOBOX_SETTLERS.enter)(field, fixture.next)
				expect(fixture.input.validity.customError).toBe(true)
				requireValue(COMBOBOX_CAUSES[String(subject.cause)])(field)
				await waitForDelay()
				cases.push({
					subject,
					observed: {
						reflected:
							fixture.input.value === fixture.control.selectedOptions[0]?.label ? 'label' : 'typed',
						standing: fixture.input.validity.customError ? 'refused' : 'valid',
						announced: changes.count > 0 ? 'change' : 'nothing',
					},
				})
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('keeps or closes an open combobox list as combobox.md rules for each change of an option', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Option mutations',
		)
		const cases: MatrixCase[] = []
		for (const [name, change] of Object.entries(OPTION_CHANGES)) {
			const mutation = name === 'unchanged' ? name : 'changed'
			const { root, host, control, input } = renderComboboxFixture()
			const combobox = createVeneerCombobox(host)
			try {
				input.focus()
				input.value = 'gd'
				input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				input.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown' }))
				const active = requireValue(combobox.current)
				change(requireValue(control.querySelector<HTMLOptionElement>('option[value="gdynia"]')))
				// Absence window: the observer of the select runs after the write; 50 ms covers a late close.
				await waitForDelay(50)
				const kept = combobox.shown && combobox.current === active && input.value === 'gd'
				cases.push({
					subject: { mutation },
					observed: { open: kept ? 'kept' : combobox.shown ? 'moved' : 'closed' },
				})
			} finally {
				combobox.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'combobox-65', 'open', 'kept'), cases),
		).toHaveLength(Object.keys(OPTION_CHANGES).length - 1)
	})

	it('writes the custom validity of a combobox input as combobox.md rules for each select, refusal, and order of the engines', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Constraint validity',
		)
		const message = 'Choose a port from the list.'
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			select: ['required-empty', 'required-chosen', 'optional', 'disabled'],
			refused: [true, false],
			order: ['combobox-first', 'form-first'],
		})) {
			const { root, host, control, input } = renderComboboxFixture({
				form: true,
				required: String(subject.select).startsWith('required'),
				...(subject.select === 'required-chosen' ? { value: 'kiel' } : {}),
			})
			const form = requireValue(root instanceof HTMLFormElement ? root : undefined)
			const makers = ['combobox-first', 'form-first']
			const ready = subject.order === 'form-first' ? makers.toReversed() : makers
			const engines: Array<{ destroy(): void }> = []
			// The form writes its own words on the select, and the input takes the ones that stand at a read.
			const given = new Set<string>()
			try {
				const fault = captureError(() => {
					for (const maker of ready) {
						engines.push(
							maker === 'form-first'
								? createVeneerForm(form, { guarded: false })
								: createVeneerCombobox(host, { message }),
						)
						given.add(control.validationMessage)
					}
				})
				for (const field of [input].filter(() => subject.refused === true)) {
					field.focus()
					field.value = 'Paris'
					field.blur()
				}
				control.disabled = subject.select === 'disabled'
				await waitForCondition(
					'the input mirrors the state of the select',
					() => input.disabled === control.disabled,
				)
				const absent = !input.required && !input.hasAttribute('required')
				// A disabled input reports no message, so the reading enables it.
				input.disabled = false
				const words = input.validity.customError ? input.validationMessage : ''
				cases.push({
					subject,
					observed: {
						attribute: absent ? 'absent' : 'present',
						custom:
							words === ''
								? 'empty'
								: words === message
									? 'refusal'
									: given.has(words)
										? 'select'
										: words,
						binds: fault === undefined ? 'yes' : 'no',
					},
				})
			} finally {
				for (const engine of engines) engine.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'combobox-66', 'custom', 'empty'), cases),
		).toHaveLength(2)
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

	it('answers the combobox keys as combobox.md rules under every guard', () => {
		const matrix = filterMatrixRows(
			parseMatrix('combobox', comboboxMatrix),
			(row) => row.section === 'Key guards',
		)
		const cases = buildMatrixSubjects({
			key: ['Enter', 'Escape', 'ArrowDown', 'ArrowUp'],
			guard: ['nothing', 'prevented', 'composing', 'held'],
		}).map((subject): MatrixCase => {
			const fixture = renderComboboxFixture({ value: 'gdansk' })
			const field = createVeneerCombobox(fixture.host)
			const stop = new AbortController()
			try {
				for (const target of subject.guard === 'prevented' ? [window] : [])
					target.addEventListener('keydown', (event) => event.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				fixture.input.focus()
				fixture.input.value = requireValue(COMBOBOX_TEXT.label)
				fixture.input.dispatchEvent(
					createKeyboardEvent('keydown', {
						key: String(subject.key),
						...(subject.guard === 'composing' ? { keyCode: 229 } : {}),
						...(subject.guard === 'held' ? { repeat: true } : {}),
					}),
				)
				return {
					subject,
					observed: {
						response:
							field.shown ||
							field.value !== 'gdansk' ||
							fixture.input.value !== COMBOBOX_TEXT.label ||
							fixture.input.validity.customError
								? 'acts'
								: 'nothing',
					},
				}
			} finally {
				stop.abort()
				field.destroy()
				fixture.root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it.each(['absent', 'host', 'foreign'])(
		'opens and closes the palette on the shortcut palette.md rules under every guard: full screen=%s',
		async (screen) => {
			const matrix = filterMatrixRows(
				parseMatrix('palette', paletteMatrix),
				(row) => row.section === 'Shortcut',
			)
			const stage = build('section')
			const fill = build('button', { attributes: { type: 'button' }, text: 'Fill' })
			stage.append(fill)
			document.body.append(stage)
			const filled: Readonly<Record<string, Element>> = {
				host: document.documentElement,
				foreign: stage,
			}
			fill.addEventListener('click', () => void filled[screen]?.requestFullscreen())
			await userEvent.click(fill)
			await parkPointer()
			await waitForCondition(
				'the element fills the screen',
				() => document.fullscreenElement === (filled[screen] ?? null),
			)
			const cases = buildMatrixSubjects({
				held: ['control', 'meta', 'nothing', 'alt', 'shift'],
				key: Object.keys(PALETTE_KEYS),
				fault: ['nothing', 'repeat', 'composing', 'prevented'],
				other: [true, false],
				screen: [screen],
				phase: ['hidden', 'shown'],
			}).map((subject): MatrixCase => {
				const fixture = renderPaletteFixture()
				const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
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
									: palette.modal.isShown()
										? 'opens'
										: 'closes',
							default: event.defaultPrevented ? 'prevented' : 'kept',
						},
					}
				} finally {
					stop.abort()
					palette.destroy()
					other.dispose()
					dialog.remove()
					fixture.root.remove()
				}
			})
			// The first of the three runs entered no full screen, so there is none to leave.
			await document.exitFullscreen().catch(() => undefined)
			stage.remove()
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		},
	)

	it('starts Recent as palette.md rules for a kept value', () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Recent start',
		)
		const values: Readonly<Record<string, string>> = { known: 'notify', unknown: 'missing' }
		const cases = buildMatrixSubjects({ origin: Object.keys(values) }).map(
			(subject): MatrixCase => {
				const fixture = renderPaletteFixture()
				const palette = createVeneerPalette(fixture.host, {
					recent: { values: [requireValue(values[String(subject.origin)])] },
				})
				try {
					palette.modal.show()
					return {
						subject,
						observed: {
							starts: fixture.recent?.querySelector('[role="option"]') ? 'yes' : 'no',
						},
					}
				} finally {
					palette.destroy()
					fixture.root.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('goes back as palette.md rules for each step', () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Steps back',
		)
		const cases = buildMatrixSubjects({
			step: Object.keys(PALETTE_STEPS),
			fault: ['nothing', 'repeat', 'composing'],
			armed: [true, false],
			text: ['typed', 'blank'],
			page: ['opened', 'first'],
		})
			.filter(
				({ step, fault, page: open }) =>
					step !== 'button' || (open === 'opened' && fault === 'nothing'),
			)
			.map((subject): MatrixCase => {
				const fixture = renderPaletteFixture()
				fixture.listbox.insertAdjacentHTML('beforeend', PALETTE_PAGE)
				const option = requireValue(fixture.options[4])
				option.setAttribute('data-vn-confirm', '')
				const booked = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-page] *'))
				const palette = createVeneerPalette(fixture.host)
				const opened = subject.page === 'opened'
				try {
					palette.modal.show()
					for (const name of opened ? ['status'] : []) palette.open({ page: name })
					for (const text of subject.text === 'typed' ? [opened ? 'booked' : 'notify'] : []) {
						fixture.input.value = text
						fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
					}
					const typed = fixture.input.value
					for (const target of subject.armed === true ? [opened ? booked : option] : [])
						palette.select(target)
					expect(fixture.host.querySelector('[data-vn-armed]') !== null).toBe(subject.armed)
					requireValue(PALETTE_STEPS[String(subject.step)])(
						palette,
						requireValue(KEY_GUARDS[String(subject.fault)]),
					)
					return {
						subject,
						observed: {
							goes: requireValue(
								[
									{ name: 'closes', held: !palette.modal.isShown() },
									{ name: 'back', held: opened && fixture.host.querySelector('.chip') === null },
									{ name: 'clears', held: fixture.input.value !== typed },
									{
										name: 'disarms',
										held:
											subject.armed === true &&
											fixture.host.querySelector('[data-vn-armed]') === null,
									},
									{ name: 'nothing', held: true },
								].find(({ held }) => held),
							).name,
						},
					}
				} finally {
					palette.destroy()
					fixture.root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('keeps an option armed as palette.md rules for every event', { timeout: 20_000 }, async () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Gate',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({ event: Object.keys(PALETTE_ENDS) })) {
			const fixture = renderPaletteFixture()
			fixture.listbox.insertAdjacentHTML('beforeend', PALETTE_PAGE)
			const option = requireValue(fixture.options[4])
			option.setAttribute('data-vn-confirm', '')
			const palette = createVeneerPalette(fixture.host)
			try {
				palette.modal.show()
				palette.select(option)
				expect(option.hasAttribute('data-vn-armed')).toBe(true)
				await requireValue(PALETTE_ENDS[String(subject.event)])(palette)
				// The listbox reports a change of its active option one task later.
				await waitForDelay(30)
				cases.push({
					subject,
					observed: { gate: option.hasAttribute('data-vn-armed') ? 'kept' : 'dropped' },
				})
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('runs each kind of option and hands on its detail as palette.md rules', () => {
		const matrix = parseMatrix('palette', paletteMatrix)
		const kinds = filterMatrixRows(matrix, (row) => row.section === 'Option kinds')
		const details = filterMatrixRows(matrix, (row) => row.section === 'Selection detail')
		const seconds: MatrixCase[] = []
		const cases = buildMatrixSubjects({
			kind: Object.keys(PALETTE_KINDS),
			armed: [true, false],
			join: ['nothing', 'control', 'meta', 'shift'],
			verdict: ['allowed', 'vetoed'],
		})
			.filter(({ kind, armed }) => kind === 'confirm' || armed === false)
			.map((subject): MatrixCase => {
				const fixture = renderPaletteFixture()
				fixture.listbox.insertAdjacentHTML('beforeend', PALETTE_PAGE)
				const option = requireValue(fixture.options[subject.kind === 'link' ? 1 : 4])
				for (const [name, value] of [PALETTE_KINDS[String(subject.kind)] ?? []])
					for (const attribute of name === undefined ? [] : [name])
						option.setAttribute(attribute, value ?? '')
				const clicks = createRecorder<readonly [Event]>()
				// The root ends the click, so a link leaves no trace in the browser.
				fixture.root.addEventListener('click', (event) => {
					clicks.handler(event)
					event.preventDefault()
				})
				const palette = createVeneerPalette(fixture.host, {
					on: {
						select: ({ detail }) => {
							seconds.push({
								subject: { join: requireValue(subject.join) },
								observed: { second: detail.secondary ? 'yes' : 'no' },
							})
						},
					},
				})
				try {
					palette.modal.show()
					for (const target of subject.armed === true ? [option] : []) palette.select(target)
					for (const name of requireValue(PALETTE_VERDICTS[String(subject.verdict)]))
						fixture.host.addEventListener(name, (event) => event.preventDefault())
					option.dispatchEvent(
						new MouseEvent('click', {
							bubbles: true,
							cancelable: true,
							detail: 1,
							...KEY_GUARDS[String(subject.join)],
						}),
					)
					return {
						subject,
						observed: {
							fires: ['never', 'once'][clicks.count] ?? 'again',
							ends: palette.modal.phase,
						},
					}
				} finally {
					palette.destroy()
					fixture.root.remove()
				}
			})
		expect(scanMatrixCases(kinds, cases)).toStrictEqual([])
		expect(new Set(seconds.map(({ subject }) => subject.join)).size).toBe(4)
		expect(scanMatrixCases(details, seconds)).toStrictEqual([])
	})

	it('hands on the typed text and says that more match as palette.md rules', async () => {
		const matrix = parseMatrix('palette', paletteMatrix)
		const texts = buildMatrixSubjects({ words: [true, false] }).map((subject): MatrixCase => {
			const fixture = renderPaletteFixture()
			fixture.listbox.insertAdjacentHTML(
				'beforeend',
				'<div role="option" data-vn-pinned>Find <span data-vn-query></span></div>',
			)
			const finder = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-pinned]'))
			const details = createRecorder<readonly [string | undefined]>()
			const palette = createVeneerPalette(fixture.host, {
				on: { select: ({ detail }) => details.handler(detail.query) },
			})
			try {
				palette.modal.show()
				fixture.input.value = 'notify'
				fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				palette.select(subject.words === true ? finder : requireValue(fixture.options[4]))
				expect(details.count).toBe(1)
				return {
					subject,
					observed: { carries: details.calls[0]?.[0] === 'notify' ? 'yes' : 'no' },
				}
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		})
		const queries: Readonly<Record<string, string>> = { within: 'board', beyond: 'the' }
		const limits: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({ matches: Object.keys(queries) })) {
			const fixture = renderPaletteFixture()
			fixture.listbox.insertAdjacentHTML(
				'beforeend',
				'<div role="option" data-vn-pinned data-vn-more>All results</div>',
			)
			const more = requireValue(fixture.listbox.querySelector<HTMLElement>('[data-vn-more]'))
			const palette = createVeneerPalette(fixture.host, { limit: 2 })
			try {
				palette.modal.show()
				fixture.input.value = requireValue(queries[String(subject.matches)])
				fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				await waitForDelay(VENEER_LISTBOX_STATUS_DELAY + 50)
				const status = requireValue(fixture.host.querySelector('output')).textContent
				expect(status).toMatch(/result/u)
				limits.push({
					subject,
					observed: {
						more: more.hidden ? 'hides' : 'shows',
						status: status.endsWith(', and more') ? 'more' : 'whole',
					},
				})
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Typed text'),
				texts,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Limit'),
				limits,
			),
		).toStrictEqual([])
	})

	it('shows the work of a source and ends an overtaken query as palette.md rules', async () => {
		const matrix = parseMatrix('palette', paletteMatrix)
		const delay = 80
		const waits: Readonly<Record<string, number>> = { early: 0, late: delay + 40, failed: 0 }
		const works: MatrixCase[] = []
		const changes: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({ work: ['resting', 'early', 'late', 'failed'] }),
			...buildMatrixSubjects({ change: Object.keys(PALETTE_CHANGES) }),
		]) {
			const fixture = renderPaletteFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.listbox.insertAdjacentHTML('beforeend', PALETTE_PAGE)
			fixture.frame.insertAdjacentHTML(
				'beforeend',
				'<p data-vn-slow hidden>Searching</p><p data-vn-failed hidden>The search failed.</p>',
			)
			const queries = createRecorder<readonly [AbortSignal]>()
			const palette = createVeneerPalette(fixture.host, {
				delay,
				on: { query: ({ detail }) => queries.handler(detail.signal) },
			})
			try {
				palette.modal.show()
				for (const text of subject.work === 'resting' ? [] : ['z']) {
					fixture.input.value = text
					fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
					await waitForCondition('the source is asked', () => queries.count === 1)
				}
				await waitForDelay(waits[String(subject.work)] ?? 0)
				for (const listbox of subject.work === 'failed' ? [palette.choices] : []) listbox?.fail()
				for (const work of subject.work === undefined ? [] : [subject.work])
					works.push({
						subject: { work },
						observed: {
							loading:
								['hides', 'half', 'shows'][
									[
										fixture.host.hasAttribute('data-vn-slow'),
										fixture.frame.querySelector('p[data-vn-slow]:not([hidden])') !== null,
									].filter((shown) => shown).length
								] ?? 'half',
							failure: fixture.frame.querySelector('[data-vn-failed]:not([hidden])')
								? 'shows'
								: 'hides',
						},
					})
				for (const change of subject.change === undefined ? [] : [String(subject.change)]) {
					for (const target of change === 'return' ? [palette] : []) target.open({ page: 'status' })
					const running = queries.calls.map(([signal]) => signal).find((signal) => !signal.aborted)
					queries.clear()
					requireValue(PALETTE_CHANGES[change])(palette)
					const aborted = running?.aborted === true
					// Absence window: a query leaves after its debounce, one task here.
					await waitForDelay(30)
					changes.push({
						subject,
						observed: {
							request: aborted ? 'aborted' : queries.count === 1 ? 'asked' : 'kept',
						},
					})
				}
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Source'),
				works,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Overtaken query'),
				changes,
			),
		).toStrictEqual([])
	})

	it('asks a source for the text of a page as soon as palette.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Asked text',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({ writer: Object.keys(PALETTE_WRITERS) })) {
			const fixture = renderPaletteFixture()
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.listbox.insertAdjacentHTML('beforeend', PALETTE_PAGE)
			const queries = createRecorder<readonly [string]>()
			const palette = createVeneerPalette(fixture.host, {
				shortcut: 'k',
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				palette.modal.show()
				for (const target of subject.writer === 'open' ? [palette] : [])
					target.open({ page: 'status' })
				// No answer comes, so the next text of this page has no rows that answer it.
				fixture.input.value = 'z'
				fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				await waitForCondition('the source is asked', () => queries.count === 1)
				for (const target of subject.writer === 'comeback' ? [palette] : [])
					target.open({ page: 'status' })
				for (const target of ['show', 'shortcut', 'open'].includes(String(subject.writer))
					? [palette]
					: [])
					target.modal.hide()
				fixture.host.setAttribute('data-vn-debounce', '60000')
				queries.clear()
				requireValue(PALETTE_WRITERS[String(subject.writer)])(palette)
				await waitForFrame()
				cases.push({
					subject,
					observed: { sent: ['delayed', 'instant'][queries.count] ?? 'repeated' },
				})
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leads the answer of a source with the row palette.md rules, whatever stood before it', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Answer lead',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			before: ['loading', 'failed', 'retry', 'choice'],
			found: ['some', 'zero'],
		})) {
			const fixture = renderPaletteFixture({ recent: false })
			fixture.host.setAttribute('data-vn-filter', 'none')
			fixture.frame.insertAdjacentHTML(
				'beforeend',
				'<p data-vn-slow hidden>Searching</p><p data-vn-failed hidden>The search failed.</p>',
			)
			const pinned = requireValue(fixture.options[0])
			const match = requireValue(fixture.options[1])
			pinned.setAttribute('data-vn-pinned', '')
			const queries = createRecorder<readonly [string]>()
			const palette = createVeneerPalette(fixture.host, {
				delay: 0,
				on: { query: ({ detail }) => queries.handler(detail.query) },
			})
			try {
				palette.modal.show()
				const texts = subject.before === 'failed' ? ['z', 'zq'] : ['z']
				for (const [index, text] of texts.entries()) {
					fixture.input.value = text
					fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
					await waitForCondition('the source is asked', () => queries.count === index + 1)
					const fails = index === 0 && ['failed', 'retry'].includes(String(subject.before))
					for (const listbox of fails ? [palette.choices] : []) listbox?.fail()
				}
				for (const listbox of subject.before === 'retry' ? [palette.choices] : []) listbox?.retry()
				await waitForCondition('the wait shows', () => fixture.host.hasAttribute('data-vn-slow'))
				for (const listbox of subject.before === 'choice' ? [palette.choices] : []) listbox?.next()
				fixture.listbox.replaceChildren(pinned, ...(subject.found === 'some' ? [match] : []))
				fixture.host.setAttribute('aria-busy', 'false')
				await Promise.resolve()
				cases.push({
					subject,
					observed: {
						leads:
							[
								{ name: 'match', option: match },
								{ name: 'pinned', option: pinned },
							].find(({ option }) => option === palette.current)?.name ?? 'another',
					},
				})
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('marks the option under a pointer and passes the options by Tab as palette.md rules', async () => {
		const matrix = parseMatrix('palette', paletteMatrix)
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		const option = requireValue(fixture.options[4])
		try {
			palette.modal.show()
			const pointers = buildMatrixSubjects({
				pointer: ['mouse', 'touch', 'pen'],
				moved: [true, false],
			}).map((subject): MatrixCase => {
				palette.choices?.activate(requireValue(fixture.options[0]))
				option.dispatchEvent(
					new PointerEvent('pointermove', {
						bubbles: true,
						pointerType: String(subject.pointer),
						movementY: subject.moved === true ? 4 : 0,
					}),
				)
				return { subject, observed: { marks: palette.current === option ? 'yes' : 'no' } }
			})
			fixture.input.focus()
			const stops: Array<Element | null> = [document.activeElement]
			for (const keys of ['{Tab}', '{Shift>}{Tab}{/Shift}', '{Tab}', '{Tab}', '{Tab}']) {
				await userEvent.keyboard(keys)
				stops.push(document.activeElement)
			}
			const tabs = [
				{ stop: 'option', reached: stops.some((stop) => stop?.role === 'option') },
				{ stop: 'field', reached: stops.slice(1).includes(fixture.input) },
				{ stop: 'close', reached: stops.some((stop) => stop?.matches('.btn-close') === true) },
			].map(({ stop, reached }): MatrixCase => ({
				subject: { stop },
				observed: { tab: reached ? 'yes' : 'no' },
			}))
			expect(
				scanMatrixCases(
					filterMatrixRows(matrix, (row) => row.section === 'Pointer'),
					pointers,
				),
			).toStrictEqual([])
			expect(
				scanMatrixCases(
					filterMatrixRows(matrix, (row) => row.section === 'Tab stops'),
					tabs,
				),
			).toStrictEqual([])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
	})

	it('claims the shortcut and closes an open menu as palette.md rules', () => {
		const matrix = parseMatrix('palette', paletteMatrix)
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const registry = new VeneerRegistry(document)
		try {
			const claims = buildMatrixSubjects({
				door: Object.keys(PALETTE_BOOTS),
				claim: ['free', 'taken'],
			}).map((subject): MatrixCase => {
				const holder = renderPaletteFixture()
				const fixture = renderPaletteFixture()
				const first = createVeneerPalette(
					holder.host,
					subject.claim === 'taken' ? { shortcut: 'k' } : {},
				)
				const release = requireValue(PALETTE_BOOTS[String(subject.door)])(
					fixture.root,
					fixture.host,
				)
				try {
					const palette = registry.component(createVeneerPalettePlugin(), fixture.host)
					document.body.dispatchEvent(
						createKeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true }),
					)
					return {
						subject,
						observed: {
							boots: palette ? 'yes' : 'no',
							chord: palette?.modal.isShown() === true ? 'yes' : 'no',
						},
					}
				} finally {
					release()
					first.destroy()
					holder.root.remove()
					fixture.root.remove()
				}
			})
			expect(
				scanMatrixCases(
					filterMatrixRows(matrix, (row) => row.section === 'Claims'),
					claims,
				),
			).toStrictEqual([])
			expect(errors.calls).toEqual([[expect.objectContaining({ code: 'PALETTE_KEY' })]])
		} finally {
			stop()
		}
		const items =
			'<div class="dropdown-menu"><button type="button" class="dropdown-item">Kiel</button></div>'
		const menus = [
			{ stand: 'beside', markup: items },
			{ stand: 'wrapped', markup: `<div>${items}</div>` },
		].map(({ stand, markup }): MatrixCase => {
			const fixture = renderPaletteFixture()
			const menu = render(
				`<div class="dropdown"><button type="button" data-bs-toggle="dropdown">Ports</button>${markup}</div>`,
			)
			const dropdown = createBootstrapDropdown(requireValue(menu.querySelector('button')))
			const palette = createVeneerPalette(fixture.host, { shortcut: 'k' })
			try {
				dropdown.show()
				expect(dropdown.isShown()).toBe(true)
				document.body.dispatchEvent(
					createKeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true }),
				)
				return {
					subject: { phase: 'hidden', stand },
					observed: { menu: dropdown.isShown() ? 'stays' : 'closes' },
				}
			} finally {
				palette.destroy()
				dropdown.dispose()
				menu.remove()
				fixture.root.remove()
			}
		})
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Open menu'),
				menus,
			),
		).toStrictEqual([])
	})

	it('shows the placeholder palette.md rules on each page, after a close, and after teardown', () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Page placeholder',
		)
		const cases = buildMatrixSubjects({
			place: Object.keys(PALETTE_PLACES),
			given: [true, false],
			marked: [true, false],
		}).map((subject): MatrixCase => {
			const fixture = renderPaletteFixture()
			fixture.input.placeholder = 'own'
			fixture.listbox.insertAdjacentHTML('beforeend', PALETTE_PAGE)
			const page = requireValue(fixture.listbox.querySelector('[data-vn-page="status"]'))
			for (const words of subject.marked === true ? ['container'] : [])
				page.setAttribute('data-vn-placeholder', words)
			const palette = createVeneerPalette(fixture.host)
			try {
				palette.open({
					page: 'status',
					...(subject.given === true ? { placeholder: 'target' } : {}),
				})
				requireValue(PALETTE_PLACES[String(subject.place)])(palette, fixture.input)
				return { subject, observed: { prompt: fixture.input.placeholder } }
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		})
		expect(cases).toHaveLength(16)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'palette-74', 'prompt', 'container'), cases),
		).not.toStrictEqual([])
	})

	it('writes the height of the view on the palette host as palette.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Height',
		)
		const fixture = renderPaletteFixture()
		const palette = createVeneerPalette(fixture.host)
		try {
			const cases = (['hide', 'show', 'hide'] as const).map((step): MatrixCase => {
				palette.modal[step]()
				return {
					subject: { phase: palette.modal.phase },
					observed: {
						height: fixture.host.style.getPropertyValue('--vn-palette-height')
							? 'written'
							: 'absent',
					},
				}
			})
			expect(cases.map(({ subject }) => subject.phase)).toEqual(['hidden', 'shown', 'hidden'])
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		} finally {
			palette.destroy()
			fixture.root.remove()
		}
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

	it('draws a recent copy as palette.md rules when the author changes its source', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Recent copies',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			source: Object.keys(PALETTE_WRITES),
			moment: ['closed', 'shown'],
		})) {
			const fixture = renderPaletteFixture()
			const palette = createVeneerPalette(fixture.host)
			const source = requireValue(fixture.options[4])
			const write = requireValue(PALETTE_WRITES[String(subject.source)])
			try {
				palette.modal.show()
				expect(palette.select(source)).toBe(true)
				for (const modal of subject.moment === 'shown' ? [palette.modal] : []) modal.show()
				write(source)
				for (const modal of subject.moment === 'closed' ? [palette.modal] : []) modal.show()
				await waitForDelay(0)
				const copy = requireValue(fixture.recent).querySelector('[role="option"]')
				cases.push({
					subject,
					observed: {
						copy: requireValue(
							[
								{ name: 'absent', held: !copy?.checkVisibility() },
								{ name: 'disabled', held: copy?.getAttribute('aria-disabled') === 'true' },
								{
									name: 'renewed',
									held:
										copy?.textContent === 'Mute the desk' ||
										copy?.getAttribute('aria-checked') === 'true',
								},
								{ name: 'enabled', held: true },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('fills no list as palette.md rules when another listener prevents the show', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('palette', paletteMatrix),
			(row) => row.section === 'Prevented show',
		)
		const cases: MatrixCase[] = []
		for (const fade of [false, true]) {
			const fixture = renderPaletteFixture({ fade })
			const states = createRecorder<readonly [Event]>()
			const palette = createVeneerPalette(fixture.host, { on: { state: states.handler } })
			const stop = new AbortController()
			try {
				palette.modal.show()
				await waitForCondition('the palette shows', () => palette.modal.phase === 'shown')
				// The narrowed list outlives the close, so a show that fills the list changes its count.
				fixture.input.value = 'print'
				fixture.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				expect(palette.choices?.count).toBe(1)
				palette.modal.hide()
				await waitForCondition('the palette hides', () => palette.modal.phase === 'hidden')
				// No event marks a report that never comes; a report waits one task, and this covers several.
				await waitForDelay(30)
				states.clear()
				fixture.host.addEventListener('show.bs.modal', (event) => event.preventDefault(), {
					signal: stop.signal,
				})
				palette.modal.show()
				await waitForDelay(30)
				expect(palette.modal.phase).toBe('hidden')
				cases.push({
					label: `a prevented show: fade=${String(fade)}`,
					subject: { show: 'prevented' },
					observed: {
						active: requireValue(
							[
								{ name: 'nothing', held: palette.current === undefined },
								{ name: 'first', held: palette.current === fixture.options[0] },
								{ name: 'another', held: true },
							].find(({ held }) => held),
						).name,
						reports: states.count > 0 ? 'yes' : 'no',
					},
				})
			} finally {
				stop.abort()
				palette.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the tip between the states tip.md rules for every event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases = await Promise.all(
			buildMatrixSubjects({
				from: Object.keys(TIP_STATES),
				event: Object.keys(TIP_EVENTS),
			}).map(async (subject): Promise<MatrixCase> => {
				const root = render(TIP_MARKUP)
				const trigger = requireValue(root.querySelector('button'))
				const tip = createBootstrapTooltip(trigger, {
					delay: { show: 150, hide: 150 },
					trigger: 'hover',
				})
				const readings: string[] = []
				try {
					for (const step of requireValue(TIP_STATES[String(subject.from)]))
						await requireValue(TIP_EVENTS[step])(tip, trigger)
					await requireValue(TIP_EVENTS[String(subject.event)])(tip, trigger)
					readings.push(tip.isShown() ? 'open' : 'closed')
					await waitForDelay(300)
					readings.push(tip.isShown() ? 'open' : 'closed')
					tip[tip.isShown() ? 'toggle' : 'show']()
					await waitForDelay(300)
					readings.push(tip.isShown() ? 'open' : 'closed')
					const states: Readonly<Record<string, string>> = {
						'closed closed open': 'hidden',
						'closed closed closed': tip.isDisposed() ? 'destroyed' : 'crossed',
						'closed open open': 'waiting',
						'closed open closed': 'waiting',
						'open open open': 'held',
						'open open closed': 'shown',
						'open closed open': 'leaving',
						'open closed closed': 'leaving',
					}
					return { subject, observed: { to: requireValue(states[readings.join(' ')]) } }
				} finally {
					tip.dispose()
					root.remove()
				}
			}),
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('holds and releases the tip as tip.md rules for every active trigger', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Trigger holds',
		)
		const flags = [true, false]
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			hover: flags,
			focus: flags,
			click: flags,
			exit: ['mouseout', 'focusout', 'click'],
		}).filter(({ hover, focus, click }) => hover === true || focus === true || click === true)) {
			const root = render(TIP_MARKUP)
			const trigger = requireValue(root.querySelector('button'))
			const tip = createBootstrapTooltip(trigger, {
				trigger: 'hover focus click',
			})
			try {
				for (const name of ['hover', 'focus', 'click'].filter((each) => subject[each] === true))
					trigger.dispatchEvent(requireValue(TIP_TRIGGERS[name])())
				await waitForCondition('the tip shows', () => tip.isShown())
				trigger.dispatchEvent(requireValue(TIP_TRIGGERS[String(subject.exit)])())
				await waitForDelay(20)
				cases.push({ subject, observed: { tip: tip.isShown() ? 'stays' : 'hides' } })
			} finally {
				tip.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each tip request as tip.md rules under every fault', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Requests',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			door: ['show', 'toggle'],
			displayed: [true, false],
			enabled: [true, false],
			fault: Object.keys(TIP_FAULTS),
		})) {
			const root = render(TIP_MARKUP)
			const trigger = requireValue(root.querySelector('button'))
			trigger.toggleAttribute('data-bs-title', subject.fault !== 'empty')
			const tip = createBootstrapTooltip(trigger, {
				trigger: 'manual',
			})
			const errors = createRecorder<readonly [unknown]>()
			const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
			try {
				trigger.style.display = subject.displayed === true ? '' : 'none'
				for (const target of subject.enabled === true ? [] : [tip]) target.disable()
				requireValue(TIP_FAULTS[String(subject.fault)])(tip, trigger)
				const thrown = captureError(() => TIP_EVENTS[String(subject.door)]?.(tip, trigger))
				await waitForDelay(20)
				cases.push({
					subject,
					observed: {
						answer: requireValue(
							[
								{ name: 'throws', held: isVeneerError(thrown ?? errors.calls[0]?.[0]) },
								{ name: 'opens', held: tip.isShown() },
								{ name: 'refused', held: true },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				stop()
				tip.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('dismisses the tip on Escape as tip.md rules under every guard', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Escape',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			persistent: [true, false],
			visible: [true, false],
			guard: ['nothing', 'composing', 'prevented'],
			painted: [true, false],
			tips: ['one', 'two'],
		})) {
			const root = render(
				`<div style="block-size: 80px; overflow: auto">${TIP_MARKUP.repeat(subject.tips === 'two' ? 2 : 1)}<div style="block-size: 600px"></div></div>`,
			)
			const trigger = requireValue(root.querySelector('button'))
			const region = requireValue(root.querySelector('div'))
			const stop = new AbortController()
			const tips = Array.from(root.querySelectorAll('button'), (each) =>
				createBootstrapTooltip(each, { persistent: subject.persistent === true }),
			)
			const event = createKeyboardEvent('keydown', {
				key: 'Escape',
				isComposing: subject.guard === 'composing',
			})
			try {
				for (const target of subject.visible === true ? tips : []) target.show()
				for (const target of subject.painted === true ? [] : [region]) {
					target.scrollTo(0, 400)
					await waitForDelay(20)
				}
				for (const target of subject.guard === 'prevented' ? [window] : [])
					target.addEventListener('keydown', (each) => each.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				trigger.dispatchEvent(event)
				cases.push({
					subject,
					observed: {
						escape: tips.every((tip) => tip.isShown() === subject.visible)
							? 'stays'
							: tips.some((tip) => tip.isShown())
								? 'split'
								: 'hides',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				})
			} finally {
				stop.abort()
				for (const each of tips) each.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it.each(Object.entries(TIP_CHANGES))(
		'keeps or closes the tip as tip.md rules when its trigger is in this change: %s',
		async (name, { home, component, change }) => {
			const matrix = filterMatrixRows(
				parseMatrix('tip', tipMatrix),
				(row) => row.section === 'Trigger changes',
			)
			const root = render(home.replace('%tip%', TIP_MARKUP))
			const host = requireValue(root.querySelector<HTMLElement>('[data-home]'))
			const trigger = requireValue(root.querySelector<HTMLElement>('[data-bs-title]'))
			const owner = component?.(host)
			const tip = createBootstrapTooltip(trigger, { trigger: 'manual' })
			try {
				owner?.show()
				await waitForDelay(500)
				tip.show()
				await waitForDelay(60)
				expect(tip.isShown()).toBe(true)
				await change?.(trigger, host)
				owner?.hide()
				await waitForDelay(600)
				expect(
					scanMatrixCases(matrix, [
						{ subject: { change: name }, observed: { fate: tip.isShown() ? 'stays' : 'hides' } },
					]),
				).toStrictEqual([])
			} finally {
				tip.dispose()
				owner?.dispose()
				root.remove()
			}
		},
	)

	it.each(Object.entries(TIP_ACTS))(
		'keeps or closes the popover as tip.md rules for a press or an opening: %s',
		async (name, act) => {
			const matrix = filterMatrixRows(
				parseMatrix('tip', tipMatrix),
				(row) => row.section === 'Dismissal',
			)
			const cases: MatrixCase[] = []
			for (const outside of [true, false]) {
				const root = render(TIP_SCOPES.replace('%close%', outside ? 'outside' : 'false'))
				const scopes = ['#berths', '#ports'].map((selector) =>
					createVeneer(requireValue(root.querySelector<HTMLElement>(selector)), {
						plugins: [
							createBootstrapPopoverPlugin({ boot: true }),
							createBootstrapTooltipPlugin({ boot: true }),
						],
					}),
				)
				const tip = createBootstrapPopover(requireValue(root.querySelector('button')))
				tip.show()
				const nested = createBootstrapPopover(requireValue(tip.tip?.querySelector('button')), {
					animation: false,
					content: 'The pier is full.',
					trigger: 'manual',
				})
				try {
					await waitForCondition('the popover is shown', () => tip.phase === 'shown')
					await act(root, tip, nested)
					await waitForDelay(50)
					cases.push({
						subject: { outside, act: name },
						observed: { verdict: tip.isShown() ? 'stays' : 'hides' },
					})
				} finally {
					nested.dispose()
					for (const scope of scopes) scope.destroy()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		},
	)

	it.each(['hover', 'focus'])(
		'holds the panel as tip.md rules for a pointer or a focus inside it, with a trigger that opens on %s',
		async (opens) => {
			await parkPointer()
			const matrix = filterMatrixRows(
				parseMatrix('tip', tipMatrix),
				(row) => row.section === 'Panel holds',
			)
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({
				persistent: [true, false],
				hold: Object.keys(TIP_ENTRIES),
				at: ['inside', 'left', 'returned'],
			}).filter(({ persistent, at }) => persistent === true || at !== 'returned')) {
				const root = render('<button type="button">Order</button>')
				const trigger = requireValue(root.querySelector('button'))
				const tip = createBootstrapPopover(trigger, {
					animation: false,
					persistent: subject.persistent === true,
					trigger: opens,
					html: true,
					content: build('button', { attributes: { type: 'button' }, text: 'Open' }),
				})
				try {
					trigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
					trigger.focus()
					await waitForCondition('the popover shows', () => tip.isShown())
					const panel = requireValue(tip.tip)
					requireValue(TIP_ENTRIES[String(subject.hold)])(trigger, panel)
					await waitForDelay(20)
					requireValue(TIP_VISITS[`${String(subject.hold)} ${String(subject.at)}`])(trigger, panel)
					await waitForDelay(160)
					cases.push({
						subject: { ...subject, opens },
						observed: { keeps: tip.isShown() ? 'stays' : 'hides' },
					})
				} finally {
					tip.dispose()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		},
	)

	it('wires the popover and moves the focus as tip.md rules for every role', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Focus and role',
		)
		const roles = ['tooltip', 'dialog'] as const
		const flags = [true, false]
		const cases = roles.flatMap((role) =>
			buildMatrixSubjects({ return: flags, within: flags }).map((subject): MatrixCase => {
				const root = render(
					'<button type="button">Order</button><button type="button">Next</button>',
				)
				const [trigger, next] = root.querySelectorAll('button')
				const tip = createBootstrapPopover(requireValue(trigger), {
					animation: false,
					role,
					returnFocus: subject.return === true,
					trigger: 'manual',
					html: true,
					title: 'Order 12',
					content: build('button', { attributes: { type: 'button' }, text: 'Open' }),
				})
				try {
					tip.show()
					const panel = requireValue(tip.tip)
					const starts = panel.contains(document.activeElement) ? 'panel' : 'nowhere'
					const wiring =
						trigger?.getAttribute('aria-describedby') === panel.id
							? 'describes'
							: trigger?.getAttribute('aria-controls') === panel.id
								? 'controls'
								: 'neither'
					requireValue(subject.within === true ? panel.querySelector('button') : next).focus()
					tip.hide()
					return {
						subject: { ...subject, role },
						observed: {
							starts,
							wiring,
							ends: document.activeElement === trigger ? 'trigger' : 'nowhere',
						},
					}
				} finally {
					tip.dispose()
					root.remove()
				}
			}),
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('writes into the popover as tip.md rules for a shown and a hidden one', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Writes',
		)
		const cases = buildMatrixSubjects({ visible: [true, false], value: ['text', 'empty'] }).map(
			(subject): MatrixCase => {
				const root = render('<button type="button">Order</button>')
				const events = createRecorder<readonly [Event]>()
				const tip = createBootstrapPopover(requireValue(root.querySelector('button')), {
					animation: false,
					title: 'Order 12',
					content: 'Packing',
					trigger: 'manual',
				})
				try {
					for (const target of subject.visible === true ? [tip] : []) target.show()
					const before = tip.tip
					for (const name of ['show', 'inserted', 'shown', 'hide', 'hidden'])
						root.addEventListener(`${name}.bs.popover`, events.handler)
					tip.setContent({ '.popover-body': subject.value === 'text' ? 'Ready' : '' })
					const announces = events.count === 0 ? 'nothing' : 'events'
					const panel = tip.tip ? (tip.tip === before ? 'kept' : 'replaced') : 'absent'
					for (const target of subject.visible === true ? [] : [tip]) target.show()
					const body = tip.tip?.querySelector('.popover-body')?.textContent
					const reached = body === (subject.value === 'text' ? 'Ready' : undefined)
					return {
						subject,
						observed: {
							announces,
							panel,
							slot: !reached
								? 'stale'
								: subject.visible !== true
									? 'waits'
									: body === undefined
										? 'removed'
										: 'filled',
						},
					}
				} finally {
					tip.dispose()
					root.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('puts the popover on the side tip.md rules for the room around its trigger', () => {
		const matrix = filterMatrixRows(parseMatrix('tip', tipMatrix), (row) => row.section === 'Room')
		const cases: MatrixCase[] = []
		for (const padding of [0, 8])
			for (const subject of buildMatrixSubjects({
				room: ['enough', 'tight', 'short'],
				other: ['enough', 'short'],
			})) {
				const root = render(
					'<button type="button" style="position: fixed; inset-inline: 0; inset-block-start: 50%">Order</button>',
				)
				const trigger = requireValue(root.querySelector('button'))
				const tip = createBootstrapPopover(trigger, {
					animation: false,
					placement: 'top',
					padding,
					title: 'Order 12',
					content: 'Leaves at 06:00.',
					trigger: 'manual',
				})
				try {
					tip.show()
					// The panel stands 8 px from its trigger.
					const height = requireValue(tip.tip).offsetHeight + 8
					tip.hide()
					const start = subject.room === 'short' ? 10 : height + (subject.room === 'tight' ? 4 : 40)
					trigger.style.insetBlockStart = `${start}px`
					trigger.style.blockSize =
						subject.other === 'short' ? `${innerHeight - start - 20}px` : '30px'
					tip.show()
					cases.push({
						subject: { ...subject, padding },
						observed: {
							lands: tip.placement === 'top' ? 'requested' : 'opposite',
						},
					})
				} finally {
					tip.dispose()
					root.remove()
				}
			}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('points the arrow as tip.md rules for a trigger on one line and on two', async () => {
		const matrix = filterMatrixRows(parseMatrix('tip', tipMatrix), (row) => row.section === 'Arrow')
		const cases: MatrixCase[] = []
		for (const lines of ['one', 'two']) {
			const root = render(
				`<p style="inline-size: 300px"><span style="display: inline-block; inline-size: ${lines === 'two' ? 250 : 40}px">Rates:</span><a href="#rates">Tariffs duties</a></p>`,
			)
			const trigger = requireValue(root.querySelector('a'))
			const tip = createBootstrapPopover(trigger, {
				animation: false,
				placement: 'bottom',
				content: 'Rates change at 06:00.',
				trigger: 'manual',
			})
			try {
				expect(trigger.getClientRects()).toHaveLength(lines === 'two' ? 2 : 1)
				tip.show()
				await waitForDelay(20)
				const arrow = requireValue(tip.tip?.querySelector('.popover-arrow')).getBoundingClientRect()
				const center = arrow.left + arrow.width / 2
				cases.push({
					subject: { lines },
					observed: {
						arrow: Array.from(trigger.getClientRects()).some(
							({ left, right }) => left <= center && center <= right,
						)
							? 'text'
							: 'between',
					},
				})
			} finally {
				tip.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('puts the tooltip on the side and the edge tip.md rules for each direction', () => {
		const matrix = filterMatrixRows(parseMatrix('tip', tipMatrix), (row) => row.section === 'Sides')
		const { dir } = document.documentElement
		const cases = buildMatrixSubjects({
			side: ['top', 'right', 'bottom', 'left'],
			align: ['alone', 'start', 'end'],
			dir: ['ltr', 'rtl'],
		}).map((subject): MatrixCase => {
			const root = render(
				'<button type="button" style="position: fixed; inset-inline-start: 45%; inset-block-start: 45%; inline-size: 60px; block-size: 60px">Order</button>',
			)
			const trigger = requireValue(root.querySelector('button'))
			trigger.setAttribute(
				'data-bs-placement',
				[subject.side, subject.align].filter((part) => part !== 'alone').join('-'),
			)
			trigger.setAttribute('data-bs-title', 'Go')
			trigger.setAttribute('data-bs-trigger', 'manual')
			const tip = createBootstrapTooltip(trigger, { animation: false })
			try {
				document.documentElement.dir = String(subject.dir)
				tip.show()
				const [faces, edge = 'center'] = requireValue(tip.placement).split('-')
				return { subject, observed: { faces: requireValue(faces), edge } }
			} finally {
				document.documentElement.dir = dir
				tip.dispose()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers a tap as tip.md rules for each kind of trigger', async () => {
		const matrix = filterMatrixRows(parseMatrix('tip', tipMatrix), (row) => row.section === 'Taps')
		const cases: MatrixCase[] = []
		for (const opens of ['hover', 'focus', 'click', 'manual'])
			for (const tap of Object.keys(TIP_TAPS)) {
				const root = render(TIP_MARKUP)
				const trigger = requireValue(root.querySelector('button'))
				trigger.setAttribute('data-bs-trigger', opens)
				const tip = createBootstrapTooltip(trigger)
				try {
					for (const name of tap === 'first' ? ['first'] : ['first', tap]) {
						requireValue(TIP_TAPS[name])(trigger)
						await waitForDelay(30)
					}
					cases.push({
						subject: { opens, tap },
						observed: { shows: tip.isShown() ? 'open' : 'closed' },
					})
				} finally {
					tip.dispose()
					root.remove()
				}
			}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('fills the popover as tip.md rules for each source of its markup', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Popover content',
		)
		const cases = ['stock', 'known', 'missing', 'option'].map((template): MatrixCase => {
			const root = render(
				'<button type="button" data-bs-title="Order 12" data-bs-content="Packing" data-bs-animation="false">Order</button><template data-vn-popover="known"><div class="popover"><div class="popover-arrow"></div><div class="popover-body">Clone</div></div></template>',
			)
			const trigger = requireValue(root.querySelector('button'))
			trigger.setAttribute('data-vn-popover', template === 'missing' ? 'missing' : 'known')
			trigger.toggleAttribute('data-vn-popover', template !== 'stock')
			const tip = createBootstrapPopover(
				trigger,
				template === 'option'
					? {
							template:
								'<div class="popover"><div class="popover-arrow"></div><div class="popover-body"></div><p>Option</p></div>',
						}
					: {},
			)
			try {
				const thrown = captureError(() => tip.show())
				const text = tip.tip?.textContent ?? ''
				return {
					subject: { template },
					observed: {
						fills: isVeneerError(thrown)
							? 'refused'
							: text === 'Clone'
								? 'clone'
								: text === 'PackingOption'
									? 'option'
									: text === 'Order 12Packing'
										? 'configured'
										: text,
					},
				}
			} finally {
				tip.dispose()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('takes the options of a popover as tip.md rules for each kind of value', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Option values',
		)
		const values = {
			placement: 'left',
			customClass: 'shadow',
			content: 'Packing',
			title: 'Order 12',
		}
		const cases: MatrixCase[] = []
		for (const [option, text] of Object.entries(values))
			for (const [takes, value] of Object.entries({ value: text, result: () => text })) {
				const root = render(
					'<div style="padding:150px 180px"><button type="button" data-bs-title="Order" data-bs-content="Sorting" data-bs-animation="false">Order</button></div>',
				)
				const tip = createBootstrapPopover(requireValue(root.querySelector('button')), {
					[option]: value,
				})
				try {
					tip.show()
					await waitForFrame()
					const panel = requireValue(tip.tip)
					const shown = {
						placement: tip.placement,
						customClass: panel.classList.contains(text) ? text : panel.className,
						content: panel.querySelector('.popover-body')?.textContent,
						title: panel.querySelector('.popover-header')?.textContent,
					}
					cases.push({
						subject: { option, given: typeof value },
						observed: { takes: Reflect.get(shown, option) === text ? takes : 'nothing' },
					})
				} finally {
					tip.dispose()
					root.remove()
				}
			}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('names the trigger as tip.md rules for its text, its label, and its title', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tip', tipMatrix),
			(row) => row.section === 'Trigger name',
		)
		const flags = [true, false]
		const cases = buildMatrixSubjects({
			text: flags,
			labeled: flags,
			titled: flags,
			ended: flags,
		}).map((subject): MatrixCase => {
			const root = render(
				`<button type="button"${subject.labeled === true ? ' aria-label="Order"' : ''}${subject.titled === true ? ' data-bs-title="Opens the order"' : ''}>${subject.text === true ? 'Order' : '<i></i>'}</button>`,
			)
			const trigger = requireValue(root.querySelector('button'))
			const tip = createBootstrapTooltip(trigger)
			try {
				for (const ended of subject.ended === true ? [tip] : []) ended.dispose()
				const label = trigger.getAttribute('aria-label')
				return {
					subject,
					observed: {
						name:
							label === 'Opens the order'
								? 'title'
								: label === 'Order' || (label === null && trigger.textContent === 'Order')
									? 'own'
									: 'nothing',
					},
				}
			} finally {
				tip.dispose()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	describe('collapse.md', () => {
		it('moves the panel between the phases it rules for every call and match', () => {
			const matrix = filterMatrixRows(
				parseMatrix('collapse', collapseMatrix),
				(row) => row.section === 'Lifecycle transitions',
			)
			const steps: Readonly<Record<string, readonly string[]>> = {
				showing: ['show'],
				hiding: ['hide'],
				disposed: ['dispose'],
			}
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({
				from: ['hidden', 'showing', 'shown', 'hiding', 'disposed'],
				event: Object.keys(COLLAPSE_CALLS),
				vetoed: [true, false],
			})) {
				const from = String(subject.from)
				const root = render(
					`<div class="collapse ${['shown', 'hiding'].includes(from) ? 'show' : ''}">Lane four</div>`,
				)
				const panel = requireValue(root.querySelector<HTMLElement>('.collapse'))
				const collapse = createBootstrapCollapse(panel, { toggle: false, searchable: true })
				try {
					for (const step of steps[from] ?? []) requireValue(COLLAPSE_CALLS[step])(collapse)
					for (const name of subject.vetoed === true ? ['show', 'hide'] : [])
						panel.addEventListener(`${name}.bs.collapse`, (request) => request.preventDefault())
					requireValue(COLLAPSE_CALLS[String(subject.event)])(collapse)
					cases.push({
						subject,
						observed: {
							to: collapse.isDisposed() ? 'disposed' : collapse.phase,
						},
					})
				} finally {
					collapse.dispose()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(matrix, 'collapse-2', 'to', 'hidden'), cases).map(
					({ rule }) => rule,
				),
			).toContain('outcome')
		})

		it('takes the searchable option from the source it rules', () => {
			const matrix = filterMatrixRows(
				parseMatrix('collapse', collapseMatrix),
				(row) => row.section === 'Option sources',
			)
			const texts: Readonly<Record<string, string>> = { on: 'true', off: 'false', other: 'other' }
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({
				option: ['absent', 'on', 'off'],
				attribute: ['absent', ...Object.keys(texts)],
				config: ['absent', 'on', 'off'],
			})) {
				const root = render('<div class="collapse">Lane four</div>')
				const panel = requireValue(root.querySelector<HTMLElement>('.collapse'))
				for (const value of [texts[String(subject.attribute)] ?? []].flat())
					panel.setAttribute('data-bs-searchable', value)
				for (const searchable of subject.config === 'absent' ? [] : [subject.config === 'on'])
					panel.setAttribute('data-bs-config', JSON.stringify({ searchable }))
				const collapse = createBootstrapCollapse(panel, {
					toggle: false,
					...(subject.option === 'absent' ? {} : { searchable: subject.option === 'on' }),
				})
				try {
					cases.push({
						subject,
						observed: {
							resolves: panel.getAttribute('hidden') === 'until-found' ? 'on' : 'off',
						},
					})
				} finally {
					collapse.dispose()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})

		it('writes the hidden attribute it rules at every moment', async () => {
			const matrix = filterMatrixRows(
				parseMatrix('collapse', collapseMatrix),
				(row) => row.section === 'Hidden attribute',
			)
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({
				searchable: [true, false],
				authored: Object.keys(COLLAPSE_HIDDEN),
				moment: Object.keys(COLLAPSE_MOMENTS),
			})) {
				const root = render(
					`${COLLAPSE_STYLES}<div class="collapse" ${COLLAPSE_HIDDEN[String(subject.authored)]}>Lane four</div>`,
				)
				const panel = requireValue(root.querySelector<HTMLElement>('.collapse'))
				const collapse = createBootstrapCollapse(panel, {
					toggle: false,
					searchable: subject.searchable === true,
				})
				const ends = createRecorder<readonly [Event]>()
				for (const name of ['shown.bs.collapse', 'hidden.bs.collapse'])
					panel.addEventListener(name, ends.handler)
				try {
					for (const [call, end] of requireValue(COLLAPSE_MOMENTS[String(subject.moment)])) {
						const heard = ends.count
						requireValue(COLLAPSE_CALLS[call])(collapse)
						for (const name of end === undefined ? [] : [end])
							await waitForCondition(`${name} arrives`, () => ends.count > heard)
					}
					const hidden = requireValue(COLLAPSE_SEALS[String(panel.getAttribute('hidden'))])
					cases.push({ subject, observed: { hidden } })
				} finally {
					collapse.dispose()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})

		it('answers a match of the browser as it rules for a sibling and a veto', async () => {
			const matrix = filterMatrixRows(
				parseMatrix('collapse', collapseMatrix),
				(row) => row.section === 'Matches',
			)
			const cases: MatrixCase[] = []
			for (const [index, subject] of buildMatrixSubjects({
				sibling: ['missing', 'shown'],
				vetoed: [true, false],
			}).entries()) {
				const root = render(
					`${COLLAPSE_STYLES}<div data-lanes><button data-bs-toggle="collapse" data-bs-target="#match-${index}">Lane four</button><div id="match-${index}" class="collapse"><p id="match-text-${index}">Gate two</p></div><div class="collapse show" data-sibling>Lane five</div></div>`,
				)
				const lanes = requireValue(root.querySelector<HTMLElement>('[data-lanes]'))
				const panel = requireValue(root.querySelector<HTMLElement>('.collapse'))
				const sibling = requireValue(root.querySelector<HTMLElement>('[data-sibling]'))
				for (const absent of subject.sibling === 'missing' ? [sibling] : []) absent.remove()
				const collapse = createBootstrapCollapse(panel, {
					toggle: false,
					searchable: true,
					parent: lanes,
				})
				for (const name of subject.vetoed === true ? ['show.bs.collapse'] : [])
					panel.addEventListener(name, (request) => request.preventDefault())
				try {
					location.hash = `match-text-${index}`
					// The engine answers a match in the task after its event.
					await waitForDelay(50)
					cases.push({
						subject,
						observed: {
							panel: collapse.phase,
							trigger:
								root.querySelector('button')?.getAttribute('aria-expanded') === 'true'
									? 'expanded'
									: 'collapsed',
							after: requireValue(COLLAPSE_SEALS[String(panel.getAttribute('hidden'))]),
							beside: !sibling.isConnected
								? 'missing'
								: sibling.classList.contains('show')
									? 'shown'
									: 'hidden',
						},
					})
				} finally {
					history.replaceState(null, '', location.pathname + location.search)
					collapse.dispose()
					new VeneerRegistry(document)
						.component(createBootstrapCollapsePlugin(), sibling)
						?.dispose()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})

		it('opens the nested panels it rules for the place of the text', async () => {
			const matrix = filterMatrixRows(
				parseMatrix('collapse', collapseMatrix),
				(row) => row.section === 'Nested panels',
			)
			const cases: MatrixCase[] = []
			for (const [index, subject] of buildMatrixSubjects({
				outer: ['hidden', 'shown'],
				text: ['inner', 'outer'],
			}).entries()) {
				const root = render(
					`${COLLAPSE_STYLES}<div class="collapse ${subject.outer === 'shown' ? 'show' : ''}"><p id="nested-outer-${index}">Lane four</p><div class="collapse"><p id="nested-inner-${index}">Gate two</p></div></div>`,
				)
				const [outer, inner] = [...root.querySelectorAll<HTMLElement>('.collapse')].map((panel) =>
					createBootstrapCollapse(panel, { toggle: false, searchable: true }),
				)
				try {
					location.hash = `nested-${String(subject.text)}-${index}`
					await waitForDelay(50)
					cases.push({
						subject,
						observed: {
							around: requireValue(outer).phase,
							inner: requireValue(inner).phase,
						},
					})
				} finally {
					history.replaceState(null, '', location.pathname + location.search)
					inner?.dispose()
					outer?.dispose()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})

		it('builds the panels it rules as a scope starts', () => {
			const matrix = filterMatrixRows(
				parseMatrix('collapse', collapseMatrix),
				(row) => row.section === 'Scope start',
			)
			const marks: Readonly<Record<string, string>> = {
				attribute: 'data-bs-searchable="true"',
				config: `data-bs-config='{"searchable":true}'`,
				off: 'data-bs-searchable="false"',
				bare: '',
			}
			const cases: MatrixCase[] = []
			for (const mark of Object.keys(marks)) {
				const root = render(`<div class="collapse" ${marks[mark]}>Lane four</div>`)
				const panel = requireValue(root.querySelector<HTMLElement>('.collapse'))
				const plugin = createBootstrapCollapsePlugin()
				const scope = createVeneer(root, { plugins: [plugin] })
				try {
					const built = new VeneerRegistry(document).component(plugin, panel) !== undefined
					cases.push({
						subject: { mark },
						observed: {
							built: built ? 'yes' : 'no',
							starts: requireValue(COLLAPSE_SEALS[String(panel.getAttribute('hidden'))]),
						},
					})
				} finally {
					scope.destroy()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})
	})

	it('admits a toast as toaster.md rules for every door, place, and verdict', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Admission',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			by: Object.keys(TOASTER_DOORS),
			place: ['free', 'full'],
			modal: [true, false],
			verdict: Object.keys(TOASTER_VERDICTS),
			severity: ['status', 'alert'],
		})) {
			const occupant =
				subject.place === 'full'
					? '<div class="toast" data-bs-animation="false" data-bs-autohide="false">First</div>'
					: ''
			const root = render(
				`<div data-vn-toaster data-vn-limit="1" data-vn-overlay>${TOASTER_TEMPLATE}${occupant}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const asks = createRecorder<readonly [Event]>()
			const toaster = createVeneerToaster(host)
			try {
				host.addEventListener('admit.vn.toaster', asks.handler)
				for (const name of requireValue(TOASTER_VERDICTS[String(subject.verdict)]))
					host.addEventListener(name, (event) => event.preventDefault())
				root.append(
					...(subject.modal === true
						? [build('div', { attributes: { 'aria-modal': 'true' }, text: 'Dialog' })]
						: []),
				)
				const toast = requireValue(
					TOASTER_DOORS[String(subject.by)]?.(
						toaster,
						subject.severity === 'alert' ? 'alert' : 'status',
					),
				)
				await waitForDelay(0)
				cases.push({
					subject,
					observed: {
						toast: requireValue(
							[
								{ name: 'removed', held: !toast.isConnected },
								{ name: 'shown', held: toast.classList.contains('show') },
								{ name: 'waiting', held: toaster.toasts.has(toast) },
								{ name: 'hidden', held: true },
							].find(({ held }) => held),
						).name,
						asked: asks.count > 0 ? 'yes' : 'no',
					},
				})
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('gives a place that an admission listener frees to the toast toaster.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Freed places',
		)
		const cases: MatrixCase[] = []
		const status =
			'<div class="toast" data-bs-animation="false" data-bs-autohide="false">Sent</div>'
		const alert = status.replace('class', 'data-vn-severity="alert" class')
		for (const [waits, place, queue] of [
			['before', 0, [status, alert]],
			['after', 1, [alert, status]],
			['behind', 2, [status, alert, status]],
		] as const) {
			const root = render(`<div data-vn-toaster data-vn-limit="1">${status}</div>`)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const first = requireValue(host.querySelector<HTMLElement>('.toast'))
			const toaster = createVeneerToaster(host)
			try {
				// The first toast holds the one place, so the listener hears the alert first.
				host.addEventListener('admit.vn.toaster', () => toaster.toasts.get(first)?.hide(), {
					once: true,
				})
				host.insertAdjacentHTML('beforeend', queue.join(''))
				await waitForDelay(0)
				const toast = host.querySelectorAll('.toast')[place + 1]
				cases.push({
					subject: { waits },
					observed: { fills: toast?.classList.contains('show') ? 'shown' : 'waiting' },
				})
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(3)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leaves a toast on the timer toaster.md rules for every severity, control, and autohide', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Persistence',
		)
		const subjects = buildMatrixSubjects({
			severity: ['status', 'alert'],
			interactive: Object.keys(TOASTER_CONTENTS),
			autohide: ['absent', 'on', 'off'],
		})
		const root = render(
			`<div data-vn-toaster data-vn-limit="${subjects.length}">${subjects
				.map(
					({ severity, interactive, autohide }) =>
						`<div class="toast" data-bs-animation="false" data-bs-delay="20" data-vn-severity="${severity}"${autohide === 'absent' ? '' : ` data-bs-autohide="${autohide === 'on'}"`}><span class="toast-body">Sent</span><button data-bs-dismiss="toast">Close</button>${TOASTER_CONTENTS[String(interactive)]}</div>`,
				)
				.join('')}</div>`,
		)
		const toasts = Array.from(root.querySelectorAll('.toast'))
		const toaster = createVeneerToaster(
			requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
		)
		try {
			expect(toasts.every((toast) => toast.classList.contains('show'))).toBe(true)
			await waitForDelay(250)
			const cases = subjects.map((subject, index) => ({
				subject,
				observed: { leaves: toasts[index]?.classList.contains('show') ? 'stays' : 'elapses' },
			}))
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		} finally {
			toaster.destroy()
			root.remove()
		}
	})

	it('pauses the stack timers as toaster.md rules under every hold', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Timer holds',
		)
		const cases: MatrixCase[] = []
		const idle = { hover: 'away', focus: 'absent', touch: false, view: 'shown', modal: false }
		// One hold at a time: the tree case proves that the rules answer every combination.
		for (const subject of [
			idle,
			{ ...idle, hover: 'over' },
			{ ...idle, hover: 'gap' },
			{ ...idle, focus: 'visible' },
			{ ...idle, focus: 'quiet' },
			{ ...idle, touch: true },
			{ ...idle, view: 'hidden' },
			{ ...idle, modal: true },
		]) {
			const root = render(
				`<div data-vn-toaster data-vn-overlay><div class="toast" style="position:fixed;left:200px;top:100px;width:200px;height:60px" data-bs-animation="false" data-bs-delay="600" data-bs-autohide="true">${TOASTER_CONTROL}${TOASTER_CONTROL}</div><div class="toast" style="position:fixed;left:200px;top:300px;width:200px;height:60px" data-bs-animation="false" data-bs-autohide="false">Other</div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const toast = requireValue(host.querySelector<HTMLElement>('.toast'))
			const toaster = createVeneerToaster(host)
			try {
				expect(toast.classList.contains('show')).toBe(true)
				for (const name of [
					subject.hover,
					subject.focus,
					subject.touch ? 'touch' : '',
					subject.view,
					subject.modal ? 'modal' : '',
				])
					await TOASTER_HOLDS[name]?.(toast)
				await waitForDelay(400)
				const paused = host.hasAttribute('data-vn-paused')
				await waitForDelay(600)
				expect(paused).toBe(toast.classList.contains('show'))
				cases.push({
					subject,
					observed: { timers: toast.classList.contains('show') ? 'paused' : 'run' },
				})
			} finally {
				Reflect.deleteProperty(document, 'hidden')
				toaster.destroy()
				root.remove()
				await parkPointer()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('resumes the stack timers as toaster.md rules when a hold ends', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Hold endings',
		)
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({ holder: ['pointer'], ended: ['moved', 'hidden', 'removed'] }),
			...buildMatrixSubjects({ holder: ['focus'], ended: ['moved', 'removed'] }),
			{ holder: 'touch', ended: 'lifted' },
			{ holder: 'view', ended: 'returned' },
		]) {
			const root = render(
				`<div data-vn-toaster><div class="toast" id="held" style="position:fixed;left:200px;top:100px;width:200px;height:60px" data-bs-animation="false" data-bs-autohide="false">${TOASTER_CONTROL}${TOASTER_CONTROL}</div><div class="toast" id="other" style="position:fixed;left:200px;top:300px;width:200px;height:60px" data-bs-animation="false" data-bs-autohide="true" data-bs-delay="400">Other</div></div>`,
			)
			const held = requireValue(root.querySelector<HTMLElement>('#held'))
			const other = requireValue(root.querySelector<HTMLElement>('#other'))
			const toaster = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				await requireValue(
					TOASTER_HOLDS[
						{ pointer: 'over', focus: 'visible', view: 'hidden' }[String(subject.holder)] ?? 'touch'
					],
				)(held)
				await waitForDelay(500)
				expect(other.classList.contains('show')).toBe(true)
				await requireValue(TOASTER_ENDINGS[String(subject.ended)])(toaster, held)
				held.style.display = subject.ended === 'hidden' ? 'none' : ''
				await waitForDelay(900)
				cases.push({
					subject,
					observed: { resumes: other.classList.contains('show') ? 'no' : 'yes' },
				})
			} finally {
				Reflect.deleteProperty(document, 'hidden')
				toaster.destroy()
				root.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('names the reason of a release as toaster.md rules for each cause, with and without swipes', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Release reasons',
		)
		await sendProtocol('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			cause: ['timer', 'dismiss', 'call', 'escape', 'swipe', 'clear'],
			swipe: [true, false],
		})) {
			const root = render(
				`<div data-vn-toaster><div class="toast" data-vn-silent data-bs-animation="false" ${subject.cause === 'timer' ? 'data-bs-delay="20"' : 'data-bs-autohide="false"'}><button type="button" data-bs-dismiss="toast">Close</button></div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const button = requireValue(root.querySelector('button'))
			const node = requireValue(root.querySelector<HTMLElement>('.toast'))
			const reasons = createRecorder<readonly [string]>()
			const plugin = createVeneerToasterPlugin({
				swipeable: subject.swipe === true,
				on: { release: ({ detail }) => reasons.handler(detail.reason) },
			})
			const scope = createVeneer(root, { plugins: [plugin, createBootstrapToastPlugin()] })
			const stack = requireValue(new VeneerRegistry(document).component(plugin, host))
			const pen = { pointerType: 'pen', pointerId: 7, isPrimary: true }
			const acts: Readonly<Record<string, readonly Event[]>> = {
				dismiss: [new MouseEvent('click', { bubbles: true, cancelable: true })],
				escape: [createKeyboardEvent('keydown', { key: 'Escape' })],
				swipe: [
					createPointerEvent('pointerdown', { ...pen, clientX: 40 }),
					createPointerEvent('pointerup', { ...pen, clientX: 200 }),
				],
			}
			try {
				button.focus()
				for (const event of acts[String(subject.cause)] ?? [])
					(subject.cause === 'swipe' ? node : button).dispatchEvent(event)
				for (const toast of [stack.toasts.get(node)].filter(() => subject.cause === 'call'))
					toast?.hide()
				for (const part of [stack].filter(() => subject.cause === 'clear')) part.clear()
				button.blur()
				await waitForDelay(100)
				cases.push({ subject, observed: { reason: reasons.calls[0]?.[0] ?? 'unsent' } })
			} finally {
				scope.destroy()
				root.remove()
			}
		}
		await releaseTouch()
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'toaster-45', 'reason', 'clear'), cases),
		).toHaveLength(4)
	})

	it('speaks each part of a toast as toaster.md rules, and nothing of a silent one', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Speech',
		)
		const parts: Readonly<Record<string, string>> = {
			title: '<p data-vn-toast-title>Manifest</p>',
			body: '<p data-vn-toast-text>Manifest</p>',
			control: '<button type="button">Manifest</button>',
			small: '<small>Manifest</small>',
			hidden: '<i aria-hidden="true">Manifest</i>',
		}
		const stacks = buildMatrixSubjects({
			part: Object.keys(parts),
			silent: [true, false],
		}).map((subject) => {
			const root = render(
				`<div data-vn-toaster><div class="toast"${subject.silent === true ? ' data-vn-silent' : ''} data-bs-animation="false" data-bs-autohide="false"><div class="toast-body">${parts[String(subject.part)]}</div></div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const words = createRecorder<readonly [string]>()
			const observer = new MutationObserver(() =>
				words.handler(host.querySelector('output')?.textContent ?? ''),
			)
			observer.observe(host, { childList: true, subtree: true })
			return { subject, root, words, observer, stack: createVeneerToaster(host) }
		})
		try {
			await waitForCondition('a channel speaks a title', () =>
				requireValue(stacks[1]).words.calls.some(([text]) => text !== ''),
			)
			// Absence window: a channel speaks within a frame of the show, so 300 ms covers a late text.
			await waitForDelay(300)
			const cases = stacks.map(({ subject, words }): MatrixCase => ({
				subject,
				observed: {
					spoken: words.calls.some(([text]) => text.includes('Manifest')) ? 'yes' : 'no',
				},
			}))
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(matrix, 'toaster-50', 'spoken', 'no'), cases),
			).toHaveLength(2)
		} finally {
			for (const { stack, observer, root } of stacks) {
				observer.disconnect()
				stack.destroy()
				root.remove()
			}
		}
	})

	it('answers a push as toaster.md rules for every template, severity, and key', () => {
		const matrix = parseMatrix('toaster', toasterMatrix)
		const pushes: MatrixCase[] = []
		const answers: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			template: ['first', 'named', 'missing', 'malformed'],
			known: [true, false],
		})) {
			const root = render(
				`<div data-vn-toaster>${TOASTER_TEMPLATE}<template data-vn-toast="named"><div class="toast"><i data-vn-toast-text></i></div></template><template data-vn-toast="malformed"><div class="toast"></div></template></div>`,
			)
			const toaster = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			const input = {
				text: 'Order received',
				...(subject.template === 'first' ? {} : { template: String(subject.template) }),
			}
			Reflect.set(input, 'severity', subject.known === true ? 'status' : 'warning')
			try {
				const error = captureError(() => toaster.push(input))
				pushes.push({ subject, observed: { pushes: error === undefined ? 'clones' : 'throws' } })
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		for (const subject of buildMatrixSubjects({
			match: ['shown', 'waiting', 'leaving', 'absent'],
		})) {
			const root = render(
				'<div data-vn-toaster data-vn-limit="1"><template data-vn-toast><div class="toast" data-bs-autohide="false"><i data-vn-toast-text></i></div></template></div>',
			)
			const toaster = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				toaster.push({ text: 'First', key: 'first' })
				toaster.push({ text: 'Second', key: 'second' })
				for (const toast of subject.match === 'leaving' ? toaster.toasts.values() : []) toast.hide()
				const count = toaster.toasts.size
				toaster.push({
					text: 'Again',
					key: { waiting: 'second', absent: 'third' }[String(subject.match)] ?? 'first',
				})
				answers.push({
					subject,
					observed: { answers: toaster.toasts.size > count ? 'adds' : 'rewrites' },
				})
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, ({ section }) => section === 'Pushes'),
				pushes,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, ({ section }) => section === 'Repeats'),
				answers,
			),
		).toStrictEqual([])
	})

	it('keeps room for the stack and times the line as toaster.md rules', async () => {
		const matrix = parseMatrix('toaster', toasterMatrix)
		const rooms: MatrixCase[] = []
		const lines: MatrixCase[] = []
		const places: Readonly<Record<string, string>> = {
			foot: 'position:fixed;bottom:0',
			head: 'position:fixed;top:0',
			flow: '',
		}
		for (const subject of buildMatrixSubjects({
			edge: Object.keys(places),
			showing: [true, false],
		})) {
			const root = render(
				`<div data-vn-toaster style="${places[String(subject.edge)]}">${subject.showing === true ? '<div class="toast" data-bs-animation="false" data-bs-autohide="false">Sent</div>' : ''}</div>`,
			)
			const toaster = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				await waitForFrame()
				const size = document.documentElement.style.getPropertyValue('--vn-toaster-size')
				rooms.push({ subject, observed: { room: size === '' ? 'empty' : 'held' } })
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		for (const subject of buildMatrixSubjects({ slot: [true, false], autohide: ['on', 'off'] })) {
			const root = render(
				`<div data-vn-toaster><div class="toast" data-bs-animation="false" data-bs-autohide="${subject.autohide === 'on'}">Sent${subject.slot === true ? '<div data-vn-toast-time></div>' : ''}</div></div>`,
			)
			const toaster = createVeneerToaster(
				requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]')),
			)
			try {
				const toast = requireValue(root.querySelector<HTMLElement>('.toast'))
				const delay = toast.style.getPropertyValue('--vn-toast-delay')
				lines.push({ subject, observed: { line: delay === '' ? 'empty' : 'drawn' } })
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, ({ section }) => section === 'Room'),
				rooms,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, ({ section }) => section === 'Time left'),
				lines,
			),
		).toStrictEqual([])
	})

	it('hands focus off from a hidden toast as toaster.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Focus hand-off',
		)
		const flags = [true, false]
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			focused: flags,
			next: flags,
			previous: flags,
			origin: flags,
		})) {
			const root = render(
				`<button type="button" data-origin>Page</button><div data-vn-toaster>${[
					subject.previous,
					true,
					subject.next,
				]
					.map(
						(control, index) =>
							`<div class="toast" data-order="${index}" data-bs-animation="false" data-bs-autohide="false">${control === true ? TOASTER_CONTROL : 'Sent'}</div>`,
					)
					.join('')}</div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const origin = requireValue(root.querySelector<HTMLElement>('[data-origin]'))
			const toaster = createVeneerToaster(host)
			const [previous, middle, next] = Array.from(host.querySelectorAll<HTMLElement>('.toast'))
			try {
				origin.focus()
				for (const target of subject.focused === true ? [middle] : [])
					target?.querySelector('button')?.focus()
				for (const target of subject.origin === true ? [] : [origin]) target.remove()
				const before = document.activeElement
				toaster.toasts.get(requireValue(middle))?.hide()
				const focused = document.activeElement
				cases.push({
					subject,
					observed: {
						lands: requireValue(
							[
								{ name: 'kept', held: focused === before },
								{ name: 'next', held: next?.contains(focused) === true },
								{ name: 'previous', held: previous?.contains(focused) === true },
								{ name: 'origin', held: focused === origin },
								{ name: 'host', held: focused === host },
								{ name: 'another', held: true },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				toaster.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers Escape in the toast stack as toaster.md rules under every guard', () => {
		const matrix = filterMatrixRows(
			parseMatrix('toaster', toasterMatrix),
			(row) => row.section === 'Escape',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			seat: Object.keys(TOASTER_SEATS),
			guard: ['nothing', 'composing', 'prevented', 'vetoed'],
		})) {
			const root = render(
				'<div data-vn-toaster data-vn-limit="1"><div class="toast" id="shown" data-bs-animation="false" data-bs-autohide="false">Sent</div><div class="toast" id="waiting" data-bs-animation="false" data-bs-autohide="false">Saved</div></div>',
			)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-toaster]'))
			const shown = requireValue(host.querySelector('#shown'))
			const seat = requireValue(root.querySelector(TOASTER_SEATS[String(subject.seat)] ?? 'none'))
			const toaster = createVeneerToaster(host)
			const event = createKeyboardEvent('keydown', {
				key: 'Escape',
				isComposing: subject.guard === 'composing',
			})
			try {
				for (const name of { prevented: ['keydown'], vetoed: ['hide.bs.toast'] }[
					String(subject.guard)
				] ?? [])
					root.addEventListener(name, (each) => each.preventDefault(), { capture: true })
				seat.dispatchEvent(event)
				cases.push({
					subject,
					observed: {
						escape: shown.classList.contains('show') ? 'stays' : 'hides',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				})
			} finally {
				toaster.destroy()
				root.remove()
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
				limit: subject.full === true ? held.length : held.length + 1,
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
				popup: field.shown ? 'open' : 'closed',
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
			guard: ['nothing', 'shift', 'control', 'meta', 'alt', 'composing', 'coded', 'prevented'],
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
				const values = field.tokens.map(({ value }) => value)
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

	it('disables and enables the removal buttons of the tagger as tagger.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tagger', taggerMatrix),
			(row) => row.section === 'Removal controls',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			block: Object.keys(TAGGER_BLOCKS),
			moment: ['adopted', 'later'],
		})) {
			const fixture = renderStatusFixture({ held: ['booked'] })
			const fieldset = document.createElement('fieldset')
			fixture.host.replaceWith(fieldset)
			fieldset.append(fixture.host)
			const block = requireValue(TAGGER_BLOCKS[String(subject.block)])
			for (const early of subject.moment === 'adopted' ? [block] : []) early(fixture, true)
			const field = createVeneerTagger(fixture.host, {
				render: ({ label }) =>
					Object.assign(document.createElement('button'), { type: 'button', textContent: label }),
			})
			const [own, removal] = [...fixture.host.querySelectorAll<HTMLButtonElement>('li button')]
			try {
				for (const blocked of [true, false]) {
					block(fixture, blocked)
					await waitForDelay(0)
					const phase = blocked ? 'blocked' : 'released'
					cases.push(
						{
							subject: { ...subject, phase, button: 'remove' },
							observed: {
								control: requireValue(removal).matches(':disabled') ? 'disabled' : 'enabled',
							},
						},
						{
							subject: { ...subject, phase, button: 'page' },
							observed: { control: requireValue(own).disabled ? 'disabled' : 'kept' },
						},
					)
				}
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers a press and each key on a button of a tagger chip as tagger.md rules, with and without a neighbor', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tagger', taggerMatrix),
			(row) => row.section === 'Chip controls',
		)
		const keys = ['Enter', 'Space', 'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Escape']
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			button: ['remove', 'page'],
			input: ['press', ...keys],
			neighbor: [true, false],
		})) {
			const fixture = renderStatusFixture({ held: ['booked', 'transit'] })
			const field = createVeneerTagger(fixture.host, {
				render: ({ label }) =>
					Object.assign(document.createElement('button'), { type: 'button', textContent: label }),
			})
			const answers = createRecorder<readonly [boolean]>()
			const stop = new AbortController()
			const name = subject.input === 'press' ? 'click' : 'keydown'
			fixture.root.addEventListener(name, (event) => answers.handler(event.defaultPrevented), stop)
			try {
				const chips = [...fixture.host.querySelectorAll('[data-vn-tokens] > li')]
				// The neighbor of a left arrow stands before its chip, and of each other input after it.
				const first = (subject.input === 'ArrowLeft') !== subject.neighbor
				const [chip, other] = first ? chips : chips.toReversed()
				const [button, next] = [chip, other].map((item) =>
					requireValue(
						requireValue(item).querySelector<HTMLButtonElement>(
							subject.button === 'page' ? 'button:not(.chip-remove)' : '.chip-remove',
						),
					),
				)
				requireValue(button).focus()
				await (subject.input === 'press'
					? userEvent.click(requireValue(button))
					: userEvent.keyboard(subject.input === 'Space' ? ' ' : `{${subject.input}}`))
				await waitForDelay(0)
				const focused = document.activeElement
				cases.push({
					subject,
					observed: {
						chip: field.tokens.length === 2 ? 'kept' : 'removed',
						focus:
							focused === button
								? 'kept'
								: focused === next
									? 'neighbor'
									: focused === fixture.input
										? 'input'
										: String(focused?.tagName),
						event: requireValue(answers.calls[0])[0] ? 'prevented' : 'kept',
					},
				})
			} finally {
				stop.abort()
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'tagger-35', 'focus', 'neighbor'), cases),
		).toHaveLength(2)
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

	it('says each sentence of a pasted batch one time as tagger.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tagger', taggerMatrix),
			(row) => row.section === 'Batches',
		)
		const cases: MatrixCase[] = []
		for (const [batch, text] of Object.entries(TAGGER_BATCHES)) {
			const fixture = renderStatusFixture({ held: ['booked'] })
			const said: string[] = []
			const field = createVeneerTagger(fixture.host, {
				limit: 2,
				describe: (notice) => {
					const sentence = describeTaggerNotice(notice)
					said.push(...(notice.reason === 'label' ? [] : [sentence]))
					return sentence
				},
			})
			const clipboardData = new DataTransfer()
			clipboardData.setData('text/plain', text)
			try {
				fixture.input.dispatchEvent(
					new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }),
				)
				const output = requireValue(fixture.root.querySelector('[data-vn-status]'))
				await waitForCondition('the batch is said', () => output.textContent !== '')
				const words = output.textContent
				const last = requireValue(said.at(-1))
				cases.push({
					subject: { batch },
					observed: {
						said: said.every((sentence) => words.split(sentence).length === 2)
							? 'once'
							: 'repeated',
						place: words.indexOf(last) === words.length - last.length ? 'last' : 'earlier',
					},
				})
			} finally {
				field.destroy()
				fixture.root.remove()
			}
		}
		expect(cases).toHaveLength(3)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the dropdown between the states dropdown.md rules for every event', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: ['closed', 'open', 'destroyed'],
			event: ['show', 'hide', 'toggle', 'click', 'tab', 'destroy'],
			disabled: [true, false],
			vetoed: [true, false],
		})) {
			const root = render(DROPDOWN_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown > button'))
			const page = requireValue(root.querySelector('[data-page]'))
			const dropdown = createBootstrapDropdown(toggle)
			const event = String(subject.event)
			const steps = { open: ['show'], destroyed: ['destroy'] }[String(subject.from)] ?? []
			try {
				for (const step of steps) requireValue(DROPDOWN_CALLS[step])(dropdown)
				toggle.classList.toggle('disabled', subject.disabled === true)
				for (const name of subject.vetoed === true ? ['show', 'hide'] : [])
					toggle.addEventListener(`${name}.bs.dropdown`, (request) => request.preventDefault())
				for (const type of ['click', 'keyup'])
					page.addEventListener(type, (release) => dropdown.dismiss(release))
				DROPDOWN_CALLS[event]?.(dropdown)
				DROPDOWN_RELEASES[event]?.(page)
				cases.push({
					subject,
					observed: {
						to: requireValue(
							[
								{ name: 'destroyed', held: dropdown.isDisposed() },
								{ name: 'open', held: dropdown.isShown() },
								{ name: 'closed', held: true },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				dropdown.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('dismisses a dropdown on the events dropdown.md rules for every option', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Dismissal',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			autoClose: Object.keys(DROPDOWN_CLOSES),
			release: Object.keys(DROPDOWN_RELEASES),
			target: Object.keys(DROPDOWN_TARGETS),
		})) {
			const root = render(DROPDOWN_MARKUP)
			const dropdown = createBootstrapDropdown(
				requireValue(root.querySelector<HTMLElement>('.dropdown > button')),
				{ autoClose: requireValue(DROPDOWN_CLOSES[String(subject.autoClose)]) },
			)
			const target = root.querySelector(requireValue(DROPDOWN_TARGETS[String(subject.target)]))
			try {
				dropdown.show()
				for (const type of ['click', 'keyup'])
					root.addEventListener(type, (release) => dropdown.dismiss(release))
				requireValue(DROPDOWN_RELEASES[String(subject.release)])(requireValue(target))
				cases.push({
					subject,
					observed: { menu: dropdown.isShown() ? 'open' : 'closed' },
				})
			} finally {
				dropdown.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('returns focus after a dropdown close as dropdown.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Focus after a close',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			returnFocus: [true, false],
			by: ['item', 'content', 'page', 'hide'],
			focus: ['menu', 'body', 'elsewhere'],
		})) {
			const root = render(DROPDOWN_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown > button'))
			const dropdown = createBootstrapDropdown(toggle, {
				returnFocus: subject.returnFocus === true,
			})
			const target = root.querySelector(DROPDOWN_TARGETS[String(subject.by)] ?? 'none')
			const seat = {
				menu: root.querySelector<HTMLElement>('.dropdown-item'),
				elsewhere: root.querySelector<HTMLElement>('[data-page]'),
			}[String(subject.focus)]
			try {
				dropdown.show()
				toggle.blur()
				seat?.focus()
				const before = document.activeElement
				expect(before).toBe(seat ?? document.body)
				root.addEventListener('click', (release) => dropdown.dismiss(release))
				for (const element of target ? [target] : []) DROPDOWN_RELEASES.click?.(element)
				dropdown.hide()
				expect(dropdown.isShown()).toBe(false)
				cases.push({
					subject,
					observed: {
						lands:
							[
								{ name: 'toggle', element: toggle },
								{ name: 'kept', element: before },
							].find(({ element }) => element === document.activeElement)?.name ?? 'another',
					},
				})
			} finally {
				dropdown.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers the calls dropdown.md rules inside each dropdown event', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Calls inside events',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			during: Object.keys(DROPDOWN_REQUESTS),
			call: Object.keys(DROPDOWN_CALLS),
		})) {
			const root = render(DROPDOWN_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown > button'))
			const dropdown = createBootstrapDropdown(toggle)
			const { call, event, end } = requireValue(DROPDOWN_REQUESTS[String(subject.during)])
			const inner = requireValue(DROPDOWN_CALLS[String(subject.call)])
			const ends = createRecorder<readonly [Event]>()
			try {
				for (const opened of call === 'hide' ? [dropdown] : []) opened.show()
				toggle.addEventListener(end, ends.handler)
				toggle.addEventListener(event, () => inner(dropdown), { once: true })
				dropdown[call]()
				cases.push({
					subject,
					observed: {
						leaves: dropdown.isShown() ? 'open' : 'closed',
						completes: ['never', 'once', 'twice'][ends.count] ?? 'again',
					},
				})
			} finally {
				dropdown.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each submenu key as dropdown.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Submenu keys',
		)
		const cases = buildMatrixSubjects({
			parent: ['root', 'submenu'],
			seat: ['opener', 'item'],
			submenu: ['closed', 'open'],
			key: Object.keys(SUBMENU_KEYS),
		})
			.filter(({ seat, submenu }) => seat === 'opener' || submenu === 'open')
			.map((subject): MatrixCase => {
				const root = render(SUBMENU_MARKUP.replace('ROOM', SUBMENU_ROOMS.end))
				const levels = [...root.querySelectorAll<HTMLElement>('[data-level]')]
				const menus = [...root.querySelectorAll<HTMLElement>('.dropdown-menu')]
				const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
				const depth = subject.parent === 'root' ? 1 : 2
				const opener = requireValue(levels[depth])
				const menu = requireValue(menus[depth])
				const parent = requireValue(menus[depth - 1])
				const items = menu.querySelectorAll<HTMLElement>('.dropdown-item')
				const before = subject.seat === 'opener' ? opener : requireValue(items[0])
				try {
					for (const level of levels.slice(0, subject.submenu === 'open' ? depth + 1 : depth))
						createBootstrapDropdown(level).show()
					before.focus()
					before.dispatchEvent(
						createKeyboardEvent('keydown', { key: SUBMENU_KEYS[String(subject.key)] ?? '' }),
					)
					return {
						subject,
						observed: {
							level: menu.classList.contains('show') ? 'open' : 'closed',
							outer: parent.classList.contains('show') ? 'open' : 'closed',
							goes:
								[
									{ name: 'opener', element: opener },
									{
										name: 'next',
										element:
											subject.seat === 'item' ? items[1] : opener.parentElement?.nextElementSibling,
									},
									{ name: subject.seat === 'item' ? 'kept' : 'first', element: items[0] },
									{ name: 'owner', element: levels[depth - 1] },
								].find(({ element }) => element === document.activeElement)?.name ?? 'another',
						},
					}
				} finally {
					scope.destroy()
					root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each pointer on a submenu item as dropdown.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Submenu pointer',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			input: Object.keys(SUBMENU_INPUTS),
			spot: ['opener', 'beside'],
			submenu: ['closed', 'open'],
			stands: ['side', 'inline'],
		}).filter(({ input, spot }) => spot === 'opener' || input === 'rest' || input === 'finger')) {
			const room = subject.stands === 'side' ? SUBMENU_ROOMS.end : SUBMENU_ROOMS.neither
			const root = render(SUBMENU_MARKUP.replace('ROOM', room))
			const levels = [...root.querySelectorAll<HTMLElement>('[data-level]')]
			const menus = [...root.querySelectorAll<HTMLElement>('.dropdown-menu')]
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const target = subject.spot === 'opener' ? levels[1] : root.querySelector('.dropdown-item')
			try {
				for (const level of levels.slice(0, subject.submenu === 'open' ? 2 : 1))
					createBootstrapDropdown(level).show()
				await requireValue(SUBMENU_INPUTS[String(subject.input)])(requireValue(target))
				cases.push({
					subject,
					observed: { shows: menus[1]?.classList.contains('show') === true ? 'open' : 'closed' },
				})
			} finally {
				scope.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('closes the levels of a menu on the presses dropdown.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Submenu presses',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			autoClose: Object.keys(DROPDOWN_CLOSES),
			press: ['opener', 'item', 'page'],
		})) {
			const root = render(SUBMENU_MARKUP.replace('ROOM', SUBMENU_ROOMS.end))
			const levels = [...root.querySelectorAll<HTMLElement>('[data-level]')]
			const menus = [...root.querySelectorAll<HTMLElement>('.dropdown-menu')]
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const target = {
				opener: levels[1],
				item: menus[1]?.querySelector('.dropdown-item'),
				page: root.querySelector('[data-page]'),
			}[String(subject.press)]
			try {
				createBootstrapDropdown(requireValue(levels[0]), {
					autoClose: requireValue(DROPDOWN_CLOSES[String(subject.autoClose)]),
				}).show()
				createBootstrapDropdown(requireValue(levels[1])).show()
				await SUBMENU_INPUTS.mouse?.(requireValue(target))
				const open = menus.map((menu) => menu.classList.contains('show')).slice(0, 2)
				cases.push({
					subject,
					observed: {
						levels: { 'true true': 'open', 'false false': 'closed' }[open.join(' ')] ?? 'mixed',
					},
				})
			} finally {
				scope.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('closes the submenus of a closing root as dropdown.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Submenu closes',
		)
		const cases = buildMatrixSubjects({ vetoed: [true, false], disabled: [true, false] }).map(
			(subject): MatrixCase => {
				const root = render(SUBMENU_MARKUP.replace('ROOM', SUBMENU_ROOMS.end))
				const levels = [...root.querySelectorAll<HTMLElement>('[data-level]')]
				const menus = [...root.querySelectorAll<HTMLElement>('.dropdown-menu')]
				const opener = requireValue(levels[1])
				const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
				const outer = createBootstrapDropdown(requireValue(levels[0]))
				try {
					outer.show()
					createBootstrapDropdown(opener).show()
					opener.classList.toggle('disabled', subject.disabled === true)
					for (const vetoed of subject.vetoed === true ? [opener] : [])
						vetoed.addEventListener('hide.bs.dropdown', (request) => request.preventDefault())
					outer.hide()
					expect(outer.isShown()).toBe(false)
					return {
						subject,
						observed: { inner: menus[1]?.classList.contains('show') === true ? 'open' : 'closed' },
					}
				} finally {
					scope.destroy()
					root.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('opens a submenu where dropdown.md rules for the room beside its item', () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Submenu layout',
		)
		const rooms = Object.entries(SUBMENU_ROOMS)
		const cases = buildMatrixSubjects({ room: rooms.map(([room]) => room) }).map(
			(subject): MatrixCase => {
				const [, room] = requireValue(rooms.find(([name]) => name === subject.room))
				const root = render(SUBMENU_MARKUP.replace('ROOM', room))
				const levels = [...root.querySelectorAll<HTMLElement>('[data-level]')]
				const menus = [...root.querySelectorAll<HTMLElement>('.dropdown-menu')]
				const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
				try {
					for (const level of levels.slice(0, 2)) createBootstrapDropdown(level).show()
					const opener = requireValue(levels[1]).getBoundingClientRect()
					const submenu = requireValue(menus[1]).getBoundingClientRect()
					return {
						subject,
						observed: {
							opens:
								[
									{ name: 'end', held: submenu.left >= opener.right },
									{ name: 'start', held: submenu.right <= opener.left },
									{ name: 'inline', held: submenu.top >= opener.bottom },
								].find(({ held }) => held)?.name ?? 'over',
						},
					}
				} finally {
					scope.destroy()
					root.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers a press, a key, and an arrow on a locked menu item as dropdown.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Locked items',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			mark: ['locked', 'plain'],
			act: ['press', 'enter', 'space', 'arrow'],
			holder: ['root', 'submenu'],
		})) {
			const root = render(SUBMENU_MARKUP.replace('ROOM', SUBMENU_ROOMS.end))
			const levels = [...root.querySelectorAll<HTMLElement>('[data-level]')]
			const menus = [...root.querySelectorAll<HTMLElement>('.dropdown-menu')]
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const depth = subject.holder === 'root' ? 1 : 2
			const before = requireValue(levels[depth])
			const item = requireValue(
				before.parentElement?.parentElement?.querySelector<HTMLElement>(
					':scope > .dropdown-item:last-child',
				),
			)
			const presses = createRecorder<readonly [Event]>()
			window.addEventListener('click', presses.handler)
			try {
				item.setAttribute('aria-disabled', String(subject.mark === 'locked'))
				for (const level of levels.slice(0, 2)) createBootstrapDropdown(level).show()
				for (const element of [subject.act === 'arrow' ? before : item]) element.focus()
				for (const element of subject.act === 'press' ? [item] : []) element.click()
				for (const key of { enter: ['{Enter}'], space: [' '], arrow: ['{ArrowDown}'] }[
					String(subject.act)
				] ?? [])
					await pressKeys(key)
				const open = menus.slice(0, depth).map((menu) => menu.classList.contains('show'))
				const held = presses.calls.map(([event]) => event.defaultPrevented)
				cases.push({
					subject,
					observed: {
						answers:
							{
								'true, true, true': 'nothing',
								'false, false, false': 'runs',
								'true, true, ': document.activeElement === item ? 'reached' : 'passed',
							}[[requireValue(open[0]), requireValue(open.at(-1)), held.join(' ')].join(', ')] ??
							'mixed',
					},
				})
			} finally {
				window.removeEventListener('click', presses.handler)
				scope.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it.each([
		['offcanvas', 'Panel closes'],
		['responsive', 'Panel closes'],
		['modal', 'Panel closes'],
		['collapse', 'Panel closes'],
		['offcanvas', 'Panel closes beside the menu'],
		['responsive', 'Panel closes beside the menu'],
		['modal', 'Panel closes beside the menu'],
		['collapse', 'Panel closes beside the menu'],
	])('closes the menus dropdown.md rules as a panel closes: %s, %s', async (name, section) => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === section,
		)
		const beside = section === 'Panel closes beside the menu'
		const { kind, classes, create } = requireValue(PANELS[name])
		const cases: MatrixCase[] = []
		const paced = document.createElement('style')
		paced.textContent =
			'.offcanvas,.offcanvas-lg,.offcanvas-backdrop,.modal,.modal-dialog,.collapsing{transition-duration:60ms!important}'
		for (const subject of buildMatrixSubjects({
			panel: [name],
			way: beside
				? ['call']
				: name === 'collapse'
					? ['call', 'reopen', 'button']
					: Object.keys(PANEL_WAYS),
			motion: [true, false],
			...(beside ? {} : { vetoed: [true, false] }),
		})) {
			await browserPage.viewport(PANEL_WIDTHS.narrow, 600)
			await stageMedia({ motion: subject.motion === true })
			const root = render(PANEL_MARKUP.replaceAll('KIND', kind).replaceAll('CLASSES', classes))
			for (const style of subject.motion === true ? [paced] : []) root.append(style)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const host = requireValue(root.querySelector<HTMLElement>(`#${kind}`))
			const panel = create(host)
			const toggle = requireValue(
				root.querySelector<HTMLElement>(
					`[data-place="${beside ? 'beside' : 'inside'}"] [data-bs-toggle="dropdown"]`,
				),
			)
			const menu = createBootstrapDropdown(toggle)
			const tells = createRecorder<readonly [Event]>()
			toggle.addEventListener('hidden.bs.dropdown', tells.handler)
			try {
				requireValue(root.querySelector<HTMLElement>('[data-seat="opener"]')).focus()
				panel.show()
				await waitForCondition('the panel is shown', () => panel.phase === 'shown')
				menu.show()
				for (const item of beside ? [] : root.querySelectorAll<HTMLElement>('[data-seat="item"]'))
					item.focus()
				for (const wire of subject.vetoed === true ? [`hide.bs.${kind}`] : [])
					host.addEventListener(wire, (event) => event.preventDefault())
				await requireValue(PANEL_WAYS[String(subject.way)])(root, panel)
				await waitForCondition(
					'the panel settles',
					() => panel.phase === 'shown' || panel.phase === 'hidden',
				)
				// The browser takes focus from an element that lost its box in the frame after it.
				await waitForFrame()
				await waitForFrame()
				const seat = document.activeElement
				cases.push({
					subject,
					observed: beside
						? { apart: menu.isShown() ? 'open' : 'closed' }
						: {
								ends: panel.isShown() ? 'open' : 'closed',
								held: menu.isShown() ? 'open' : 'closed',
								tells: ['never', 'once'][tells.count] ?? 'again',
								rests:
									seat === host
										? 'panel'
										: (seat?.getAttribute('data-seat') ??
											(seat === document.body ? 'page' : 'another')),
							},
				})
			} finally {
				scope.destroy()
				menu.dispose()
				panel.dispose()
				root.remove()
				await releaseMedia()
				await browserPage.viewport(414, 896)
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('closes a menu whose toggle leaves the view as dropdown.md rules for every resize', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Toggle leaves the view',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			home: Object.keys(TOGGLE_HOMES),
			resize: ['narrow', 'near'],
			motion: [true, false],
			vetoed: [true, false],
		})) {
			await browserPage.viewport(PANEL_WIDTHS.wide, 600)
			await stageMedia({ motion: subject.motion === true })
			const root = render(
				requireValue(TOGGLE_HOMES[String(subject.home)]).replace('CLASSES', 'btn-secondary'),
			)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const toggle = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const menu = createBootstrapDropdown(toggle)
			const tells = createRecorder<readonly [Event]>()
			toggle.addEventListener('hidden.bs.dropdown', tells.handler)
			for (const wire of subject.vetoed === true ? ['hide.bs.dropdown'] : [])
				toggle.addEventListener(wire, (event) => event.preventDefault())
			try {
				menu.show()
				expect(menu.isShown()).toBe(true)
				requireValue(root.querySelector<HTMLElement>('.dropdown-item')).focus()
				await resizeWindow(subject.resize === 'narrow' ? PANEL_WIDTHS.narrow : PANEL_WIDTHS.near)
				// The browser takes focus from an element that lost its box in the frame after it.
				await waitForFrame()
				await waitForFrame()
				cases.push({
					subject,
					observed: {
						falls: document.activeElement === document.body ? 'page' : 'item',
						stays: menu.isShown() ? 'open' : 'closed',
						sends: ['never', 'once'][tells.count] ?? 'again',
					},
				})
			} finally {
				scope.destroy()
				menu.dispose()
				root.remove()
				await releaseMedia()
				await browserPage.viewport(414, 896)
			}
		}
		expect(
			scanMatrixCases(matrix, cases).map(({ id, detail }) => `${id}: ${detail}`),
		).toStrictEqual([])
	})

	it('closes a menu with the toast or the pane that holds it as dropdown.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('dropdown', dropdownMatrix),
			(row) => row.section === 'Toast and pane closes',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			closer: Object.keys(MENU_CLOSERS),
			motion: [true, false],
			vetoed: [true, false],
		})) {
			await stageMedia({ motion: subject.motion === true })
			const { markup, hide } = requireValue(MENU_CLOSERS[String(subject.closer)])
			const root = render(markup)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const toggle = requireValue(root.querySelector<HTMLElement>('[data-bs-toggle="dropdown"]'))
			const menu = createBootstrapDropdown(toggle)
			const told = createRecorder<readonly [Event]>()
			const hidden = createRecorder<readonly [Event]>()
			toggle.addEventListener('hidden.bs.dropdown', told.handler)
			root.addEventListener(`hidden.bs.${String(subject.closer)}`, hidden.handler)
			for (const wire of subject.vetoed === true ? ['hide.bs.dropdown'] : [])
				toggle.addEventListener(wire, (event) => event.preventDefault())
			try {
				menu.show()
				expect(menu.isShown()).toBe(true)
				hide(root)
				await waitForCondition('the holder of the menu is hidden', () => hidden.count === 1)
				cases.push({
					subject,
					observed: {
						kept: menu.isShown() ? 'open' : 'closed',
						told: ['never', 'once'][told.count] ?? 'again',
					},
				})
			} finally {
				scope.destroy()
				menu.dispose()
				root.remove()
				await releaseMedia()
			}
		}
		expect(
			scanMatrixCases(matrix, cases).map(({ id, detail }) => `${id}: ${detail}`),
		).toStrictEqual([])
	})

	it('moves the drag host between the states drag.md rules for every event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(DRAG_STATES),
			event: Object.keys(DRAG_EVENTS),
		})) {
			const root = renderDragGroup()
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const item = requireValue(host.firstElementChild)
			const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
			const drag = createVeneerDrag(host)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const states: string[] = []
			try {
				for (const step of [
					...requireValue(DRAG_STATES[String(subject.from)]),
					String(subject.event),
				]) {
					const event = requireValue(DRAG_EVENTS[step])(drag, grip)
					for (const each of event ? [event] : []) grip.dispatchEvent(each)
					// The host reads a removal of its item in the microtask that follows it.
					await Promise.resolve()
				}
				const held = item.hasAttribute('data-vn-grabbed')
				for (const each of held ? [drag] : []) each.abort(true)
				// The document hears the finger, whose item can stand outside it.
				for (const event of held ? [] : [DRAG_EVENTS.slide?.(drag, grip)])
					host.dispatchEvent(requireValue(event))
				states.push(held ? 'held' : 'free', String(item.hasAttribute('data-vn-grabbed')))
				cases.push({
					subject,
					observed: {
						to: drag.destroyed
							? 'destroyed'
							: requireValue(
									{
										'held true': 'touch',
										'held false': 'native',
										'free true': 'armed',
										'free false': 'idle',
									}[states.join(' ')],
								),
					},
				})
			} finally {
				scope.destroy()
				drag.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('admits a grab as drag.md rules for every input and fault', () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Grab admission',
		)
		const common = ['nothing', 'disabled', 'vetoed', 'unresolved']
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({ by: ['drag', 'touch'], fault: [...common, 'handle', 'button'] }),
			...buildMatrixSubjects({
				by: ['key'],
				fault: [...common, 'button', 'prevented', ...Object.keys(DRAG_GUARDS)],
			}),
			...buildMatrixSubjects({ by: ['command'], fault: common }),
		]) {
			const root = renderDragGroup()
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const item = requireValue(host.querySelector<HTMLElement>('li'))
			const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
			const fault = String(subject.fault)
			const seat = fault === 'handle' ? item : grip
			const stop = new AbortController()
			const starts = createRecorder<readonly [Event]>()
			const drag = createVeneerDrag(host, {
				selection: () => (fault === 'unresolved' ? [item, item] : []),
			})
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				DRAG_FAULTS[fault]?.(host, item, stop.signal)
				host.addEventListener('start.vn.drag', starts.handler, { signal: stop.signal })
				const events = requireValue(DRAG_GRABS[String(subject.by)]).map((step) => {
					const event = DRAG_EVENTS[step]?.(drag, grip, DRAG_GUARDS[fault])
					for (const each of event ? [event] : []) seat.dispatchEvent(each)
					return event
				})
				cases.push({
					subject,
					observed: {
						answer: starts.calls.some(([event]) => !event.defaultPrevented) ? 'starts' : 'refused',
						...Object.fromEntries(
							events
								.filter((event) => event !== undefined && !event.type.startsWith('pointer'))
								.map((event) => ['default', event?.defaultPrevented ? 'prevented' : 'kept']),
						),
					},
				})
			} finally {
				stop.abort()
				scope.destroy()
				drag.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('drops an item where drag.md rules for a native drag and a touch', () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Drops',
		)
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({ by: ['drag', 'touch'], target: ['own'], slot: ['same', 'other'] }),
			...buildMatrixSubjects({
				by: ['drag', 'touch'],
				target: ['group', 'foreign', 'page'],
				slot: ['other'],
			}),
		]) {
			const root = renderDragGroup(
				subject.target === 'foreign' ? ['parcels', 'letters'] : ['parcels', 'parcels'],
			)
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const dock = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const grip = requireValue(host.querySelector<HTMLElement>('[draggable]'))
			const ends = createRecorder<readonly [CustomEvent<{ readonly outcome: string }>]>()
			const drag = createVeneerDrag(host, { on: { end: ends.handler } })
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const list = subject.target === 'own' ? host : dock
			const box = list.getBoundingClientRect()
			const point =
				subject.target === 'page'
					? { clientX: 500, clientY: 100 }
					: {
							clientX: box.left + 20,
							clientY: subject.slot === 'same' ? box.top + 5 : box.bottom - 5,
						}
			const land = document.elementFromPoint(point.clientX, point.clientY) ?? document.body
			const steps: Readonly<Record<string, ReadonlyArray<readonly [Element, Event]>>> = {
				drag: [
					[grip, createDragEvent('dragstart', { clientX: 40, clientY: 40 })],
					[land, createDragEvent('dragover', point)],
					[land, createDragEvent('drop', point)],
					[grip, createDragEvent('dragend')],
				],
				touch: [
					[grip, createPointerEvent('pointerdown', DRAG_POINT)],
					[grip, createPointerEvent('pointermove', { ...DRAG_POINT, clientY: 60 })],
					[grip, createPointerEvent('pointermove', { ...DRAG_POINT, ...point })],
					[grip, createPointerEvent('pointerup', { ...DRAG_POINT, ...point })],
				],
			}
			try {
				for (const [target, event] of requireValue(steps[String(subject.by)]))
					target.dispatchEvent(event)
				cases.push({
					subject,
					observed: { result: ends.calls.map(([{ detail }]) => detail.outcome).join('|') },
				})
			} finally {
				scope.destroy()
				drag.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('refuses an item as drag.md rules for every input, host, and rule', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Refusals',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			by: ['drag', 'touch', 'key', 'command'],
			target: ['own', 'group'],
			rule: Object.keys(DRAG_RULES),
		})) {
			const root = renderDragGroup()
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const dock = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const item = requireValue(host.firstElementChild)
			const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
			const list = subject.target === 'own' ? host : dock
			const options = requireValue(DRAG_RULES[String(subject.rule)])
			const ends = createRecorder<readonly [CustomEvent<{ readonly outcome: string }>]>()
			const drags = [
				createVeneerDrag(host, { ...options, on: { end: ends.handler } }),
				createVeneerDrag(dock, options),
			]
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const box = list.getBoundingClientRect()
			const point = { clientX: box.left + 20, clientY: box.bottom - 5 }
			const route = requireValue(DRAG_ROUTES[String(subject.by)])
			list.classList.add('drag-success')
			try {
				route.hold(grip, point)
				const paint = list.classList.contains('drag-danger') ? 'danger' : 'kept'
				route.drop(grip, point, subject.target === 'own')
				const output = requireValue(list.nextElementSibling)
				await waitForCondition('the host speaks', () => output.textContent !== '')
				cases.push({
					subject,
					observed: {
						lands: ends.calls.map(([{ detail }]) => detail.outcome).join('|'),
						paint,
						said: output.textContent === 'The list is full.' ? 'reason' : 'position',
					},
				})
				expect(list.className).toBe('drag-success')
			} finally {
				scope.destroy()
				for (const drag of drags) drag.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(24)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'drag-35', 'lands', 'moved'), cases).map(
				({ id }) => id,
			),
		).toContain('drag-35')
	})

	it('enables a drag button and asks the rule as drag.md rules for each availability, step, and rule', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Availability',
		)
		const steps: Readonly<Record<string, string>> = {
			own: '--next',
			edge: '--previous',
			peer: '--forward',
		}
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			limited: [true, false],
			authored: ['enabled', 'disabled'],
			step: Object.keys(steps),
			rule: ['absent', 'admits', 'refuses'],
		})) {
			const root = renderDragGroup()
			const button = requireValue(
				root.querySelector<HTMLButtonElement>(
					`[aria-label="Desk lamp ${steps[String(subject.step)]}"]`,
				),
			)
			// The one button that stays is the one that a question of the rule can come from.
			for (const other of root.querySelectorAll('button[command]'))
				for (const part of [other].filter((item) => item !== button)) part.remove()
			button.disabled = subject.authored === 'disabled'
			const asks = createRecorder<readonly []>()
			const limited = subject.limited === true
			const paint = Array.from(root.querySelectorAll('ul'), ({ className }) => className)
			const drags = Array.from(root.querySelectorAll<HTMLElement>('ul'), (host) =>
				subject.rule === 'absent'
					? createVeneerDrag(host, { limited })
					: createVeneerDrag(host, {
							limited,
							refuse: () => {
								asks.handler()
								return subject.rule === 'refuses' ? 'The dock is full.' : undefined
							},
						}),
			)
			try {
				asks.clear()
				for (const drag of drags) drag.refresh()
				await waitForDelay(20)
				const words = Array.from(root.querySelectorAll('output'), ({ value }) => value).join('')
				const painted = Array.from(root.querySelectorAll('ul'), ({ className }) => className)
				cases.push({
					subject,
					observed: {
						button: button.disabled ? 'disabled' : 'enabled',
						reads: asks.count === 0 ? 'no' : 'yes',
						notice:
							words === '' && painted.join() === paint.join() ? 'nothing' : words + painted.join(),
					},
				})
			} finally {
				for (const drag of drags) drag.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'drag-67', 'button', 'enabled'), cases),
		).toHaveLength(1)
	})

	it('ends a drag step as drag.md rules when a listener interferes', () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Interference',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			by: ['key', 'command'],
			during: ['start', 'move'],
			act: Object.keys(DRAG_ACTS),
		})) {
			const root = renderDragGroup()
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const grip = requireValue(host.querySelector<HTMLElement>('[draggable]'))
			const ends = createRecorder<readonly [CustomEvent<{ readonly outcome: string }>]>()
			const drag = createVeneerDrag(host, { on: { end: ends.handler } })
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				host.addEventListener(`${String(subject.during)}.vn.drag`, (event) =>
					DRAG_ACTS[String(subject.act)]?.(event, drag),
				)
				const event = DRAG_EVENTS[String(subject.by)]?.(drag, grip)
				for (const each of event ? [event] : []) grip.dispatchEvent(each)
				cases.push({
					subject,
					observed: {
						ended: ends.calls.map(([{ detail }]) => detail.outcome).join('|') || 'nothing',
					},
				})
			} finally {
				scope.destroy()
				drag.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('settles a crossing as drag.md rules after a handler ends, destroys, or refreshes a host', () => {
		const matrix = filterMatrixRows(
			parseMatrix('drag', dragMatrix),
			(row) => row.section === 'Calls inside a crossing',
		)
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({
				by: Object.keys(DRAG_ROUTES),
				during: ['start', 'refuse', 'move', 'commit', 'describe', 'end'],
				call: Object.keys(DRAG_CALLS),
				asks: ['source', 'peer'],
			}),
			...buildMatrixSubjects({
				by: ['abort'],
				during: ['start', 'refuse', 'end'],
				call: Object.keys(DRAG_CALLS),
				asks: ['source', 'peer'],
			}),
		]) {
			const root = renderDragGroup(undefined, '', true)
			const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const dock = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const grip = requireValue(host.querySelector<HTMLElement>('[draggable]'))
			const during = String(subject.during)
			const ends = createRecorder<readonly [string]>()
			const { commit, ...handlers } = buildDragHandlers(root)
			const options = during === 'commit' ? { ...handlers, commit } : handlers
			const drags = {
				source: createVeneerDrag(host, options),
				peer: createVeneerDrag(dock, options),
			}
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const box = dock.getBoundingClientRect()
			try {
				root.addEventListener('end.vn.drag', (event) =>
					ends.handler(event instanceof CustomEvent ? String(event.detail.outcome) : 'none'),
				)
				root.addEventListener(
					['start', 'move', 'end'].includes(during) ? `${during}.vn.drag` : during,
					() =>
						DRAG_CALLS[String(subject.call)]?.(drags[subject.asks === 'peer' ? 'peer' : 'source']),
					{ once: true },
				)
				DRAG_CROSSINGS[String(subject.by)]?.(grip, {
					clientX: box.left + 20,
					clientY: box.bottom - 5,
				})
				const crosses = ends.calls.join('|') || 'nothing'
				const left = root.querySelector(
					'[data-vn-grabbed], [data-vn-insert], [data-vn-over], .drag-danger',
				)
				ends.clear()
				for (const list of [dock, host])
					list
						.querySelector('[draggable]')
						?.dispatchEvent(createKeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }))
				cases.push({
					subject,
					observed: {
						crosses,
						left: left?.outerHTML ?? 'nothing',
						next: ends.count === 2 ? [...new Set(ends.calls.flat())].join('|') : 'nothing',
					},
				})
			} finally {
				scope.destroy()
				for (const drag of Object.values(drags)) drag.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(162)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the splitter between the states splitter.md rules for every event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('splitter', splitterMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(SPLITTER_STATES),
			event: [
				...['resize', 'collapse', 'expand', 'arrow', 'home', 'enter', 'press', 'drag'],
				...['release', 'escape', 'cancel', 'lost', 'blur', 'disable', 'grow', 'destroy'],
			],
			collapsible: [true, false],
			origin: ['expanded', 'collapsed'],
		}).filter(
			({ from, collapsible, origin }) =>
				(from !== 'collapsed' || (collapsible === true && origin === 'expanded')) &&
				(origin !== 'collapsed' || (collapsible === true && from === 'grabbed')),
		)) {
			const { host, separator } = renderSplitterFixture()
			const splitter = createVeneerSplitter(host, { collapsible: subject.collapsible === true })
			try {
				for (const step of [subject.origin, subject.from].flatMap(
					(state) => SPLITTER_STATES[String(state)] ?? [],
				))
					await requireValue(SPLITTER_CALLS[step])(splitter, separator)
				expect(splitter.captured).toBe(subject.from === 'grabbed')
				await requireValue(SPLITTER_CALLS[String(subject.event)])(splitter, separator)
				await waitForDelay(0)
				cases.push({
					subject,
					observed: {
						to: requireValue(
							[
								{ name: 'destroyed', held: splitter.destroyed },
								{ name: 'grabbed', held: splitter.captured },
								{ name: 'collapsed', held: splitter.collapsed },
								{ name: 'expanded', held: true },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				splitter.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('restores and reports each splitter gesture ending as splitter.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('splitter', splitterMatrix),
			(row) => row.section === 'Gesture endings',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			origin: ['expanded', 'collapsed'],
			moved: [true, false],
			ending: [
				...['release', 'escape', 'cancel', 'lost', 'blur'],
				...['disable', 'disconnect', 'geometry', 'destroy'],
			],
		})) {
			const { host, separator } = renderSplitterFixture()
			const changes = createRecorder<readonly [CustomEvent<{ readonly by: string }>]>()
			const ends = createRecorder<readonly [CustomEvent<{ readonly aborted: boolean }>]>()
			const splitter = createVeneerSplitter(host, {
				collapsible: true,
				on: { change: changes.handler, end: ends.handler },
			})
			try {
				for (const step of requireValue(SPLITTER_STATES[String(subject.origin)]))
					await requireValue(SPLITTER_CALLS[step])(splitter, separator)
				const origin = splitter.size
				await requireValue(SPLITTER_CALLS.press)(splitter, separator)
				for (const step of subject.moved === true ? ['drag'] : []) {
					await requireValue(SPLITTER_CALLS[step])(splitter, separator)
					await waitForCondition('the gesture changes the size', () => splitter.size !== origin)
				}
				const before = splitter.size
				changes.clear()
				await requireValue(SPLITTER_CALLS[String(subject.ending)])(splitter, separator)
				await waitForCondition('the gesture ends', () => !splitter.captured)
				cases.push({
					subject,
					observed: {
						size:
							[
								{ name: 'kept', size: before },
								{ name: 'origin', size: origin },
							].find(({ size }) => size === splitter.size)?.name ?? 'another',
						restore: changes.calls.some(([{ detail }]) => detail.by === 'restore')
							? 'sent'
							: 'nothing',
						end:
							ends.calls
								.map(([{ detail }]) => (detail.aborted ? 'aborted' : 'committed'))
								.join('|') || 'nothing',
					},
				})
			} finally {
				splitter.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('ends a splitter gesture on Escape as splitter.md rules under every guard', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('splitter', splitterMatrix),
			(row) => row.section === 'Escape',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			door: ['escape'],
			guard: ['nothing', 'composing', 'prevented'],
		})) {
			const { host, separator } = renderSplitterFixture()
			const splitter = createVeneerSplitter(host)
			const stop = new AbortController()
			const event = createKeyboardEvent('keydown', {
				key: 'Escape',
				...KEY_GUARDS[String(subject.guard)],
			})
			try {
				await requireValue(SPLITTER_CALLS.press)(splitter, separator)
				await waitForCondition('the press starts a gesture', () => splitter.captured)
				SPLITTER_FAULTS[String(subject.guard)]?.(host, stop.signal)
				separator.dispatchEvent(event)
				cases.push({
					subject,
					observed: {
						gesture: splitter.captured ? 'continues' : 'ends',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				})
			} finally {
				stop.abort()
				splitter.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('keeps a splitter as splitter.md rules at each step while each container takes its box away', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('splitter', splitterMatrix),
			(row) => row.section === 'Dormant',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			surface: Object.keys(DORMANT_SURFACES),
			step: ['construct', 'vanish', 'request', 'appear', 'destroy'],
		})) {
			const { host, separator } = renderSplitterFixture()
			const root = render(
				'<details open><summary>Panes</summary><div class="tab-pane"></div></details>',
			)
			requireValue(root.querySelector('.tab-pane')).append(host)
			const stage = requireValue(DORMANT_SURFACES[String(subject.surface)])
			const events = createRecorder<readonly [Event]>()
			stage(separator, true)
			const authored = host.outerHTML
			stage(separator, subject.step !== 'vanish')
			const splitter = createVeneerSplitter(host, {
				size: 35,
				collapsible: true,
				on: {
					start: events.handler,
					resize: events.handler,
					change: events.handler,
					end: events.handler,
				},
			})
			try {
				stage(separator, subject.step !== 'appear')
				await waitForCondition(
					'the splitter reads the box of its separator',
					() => separator.hasAttribute('role') === (subject.step === 'appear'),
				)
				const asks = [splitter].filter(() => subject.step === 'request')
				const answers = asks.flatMap((part) => [part.resize(60), part.collapse(), part.expand()])
				for (const event of asks.flatMap(() => [
					createKeyboardEvent('keydown', { key: 'ArrowRight' }),
					createPointerEvent('pointerdown', { pointerId: 14, button: 0, isPrimary: true }),
				]))
					separator.dispatchEvent(event)
				for (const part of [splitter].filter(() => subject.step === 'destroy')) part.destroy()
				await waitForFrame()
				const held = [splitter.size, splitter.collapsed, splitter.captured].join()
				cases.push({
					subject,
					observed: {
						markup:
							host.outerHTML === authored
								? 'authored'
								: host.style.getPropertyValue('--vn-splitter-size') === '35' &&
									  separator.getAttribute('aria-valuenow') === '35'
									? 'projected'
									: 'changed',
						kept: held === '35,false,false' && !answers.includes(true) ? 'retained' : held,
						notice: events.count === 0 ? 'silent' : events.count,
					},
				})
			} finally {
				splitter.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'splitter-43', 'markup', 'authored'), cases),
		).toHaveLength(4)
	})

	it('moves a splitter pane along the travel splitter.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('splitter', splitterMatrix),
			(row) => row.section === 'Gesture travel',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			origin: ['expanded', 'collapsed'],
			travel: Object.keys(SPLITTER_TRAVEL),
		})) {
			const { host, separator } = renderSplitterFixture()
			const moves = createRecorder<readonly [Event]>()
			const splitter = createVeneerSplitter(host, { collapsible: true })
			try {
				for (const step of requireValue(SPLITTER_STATES[String(subject.origin)]))
					await requireValue(SPLITTER_CALLS[step])(splitter, separator)
				const origin = splitter.size
				const point = readProtocolPoint(separator, { x: 12, y: 20 })
				const [x, y] = requireValue(SPLITTER_TRAVEL[String(subject.travel)])
				await pressMouse(point)
				separator.addEventListener('pointermove', moves.handler)
				await dragMouse({ x: point.x + x, y: point.y + y })
				await waitForCondition('the separator reads the move', () => moves.count > 0)
				cases.push({
					subject,
					observed: { pane: splitter.size === origin ? 'kept' : 'moves' },
				})
			} finally {
				splitter.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each splitter request as splitter.md rules under every fault', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('splitter', splitterMatrix),
			(row) => row.section === 'Requests',
		)
		const keys = ['arrow', 'home', 'enter']
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({
				door: ['resize', 'collapse', 'expand', ...keys],
				fault: ['nothing', 'host', 'separator', 'hidden', 'vetoed', 'reentrant'],
			}),
			...buildMatrixSubjects({
				door: keys,
				fault: ['shift', 'control', 'meta', 'alt', 'composing', 'prevented'],
			}),
			...buildMatrixSubjects({
				door: ['resize', 'collapse', 'expand', 'arrow', 'home'],
				fault: ['same'],
			}),
			...buildMatrixSubjects({
				door: ['press'],
				fault: ['nothing', 'host', 'separator', 'vetoed'],
			}),
		]) {
			const { host, separator } = renderSplitterFixture()
			const splitter = createVeneerSplitter(host, { collapsible: true })
			const stop = new AbortController()
			const fault = String(subject.fault)
			const request = requireValue(SPLITTER_CALLS[String(subject.door)])
			const ready =
				SPLITTER_READY[`${String(subject.door)}/${fault}`] ?? SPLITTER_READY[String(subject.door)]
			const { signal } = stop
			const events = createRecorder<readonly [Event]>()
			const answers: boolean[] = []
			try {
				ready?.(splitter)
				const before = splitter.size
				SPLITTER_FAULTS[fault]?.(host, signal)
				for (const name of ['keydown', 'pointerdown'])
					window.addEventListener(name, events.handler, { signal })
				for (const inner of fault === 'reentrant' ? [request] : []) {
					host.addEventListener(
						VENEER_SPLITTER_EVENTS.resize,
						() => {
							void inner(splitter, separator)
							answers.push(splitter.size !== before)
						},
						{ once: true },
					)
					expect(splitter.resize(55)).toBe(true)
				}
				for (const outer of fault === 'reentrant' ? [] : [request]) {
					await outer(splitter, separator, KEY_GUARDS[fault])
					answers.push(splitter.size !== before || splitter.captured)
				}
				cases.push({
					subject,
					observed: {
						answer: requireValue(answers[0]) ? 'accepted' : 'refused',
						...Object.fromEntries(
							events.calls.map(([event]) => [
								'default',
								event.defaultPrevented ? 'prevented' : 'kept',
							]),
						),
					},
				})
			} finally {
				stop.abort()
				splitter.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the intake hover as intake.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('intake', intakeMatrix),
			(row) => row.section === 'Hover transitions',
		)
		const cases = [
			{ receptive: [true], fault: 'nothing' },
			{ receptive: [false], fault: 'host' },
			{ receptive: [false], fault: 'input' },
			{ receptive: [false], fault: 'fieldset' },
		].flatMap(({ receptive, fault }) =>
			buildMatrixSubjects({
				from: Object.keys(INTAKE_STATES),
				event: Object.keys(INTAKE_STEPS),
				receptive,
			}).map((subject): MatrixCase => {
				const { host } = renderIntakeFixture()
				const inner = renderIntakeFixture()
				host.append(inner.host)
				const intake = createVeneerIntake(host)
				const child = createVeneerIntake(inner.host)
				const transfer = new DataTransfer()
				transfer.items.add(new File(['PL-107'], 'manifest.txt'))
				const stop = new AbortController()
				try {
					for (const step of requireValue(INTAKE_STATES[String(subject.from)]))
						requireValue(INTAKE_STEPS[step])(intake, inner.host, transfer, stop.signal)
					INTAKE_FAULTS[fault]?.(intake, stop.signal)
					requireValue(INTAKE_STEPS[String(subject.event)])(
						intake,
						inner.host,
						transfer,
						stop.signal,
					)
					const { over, destroyed } = intake
					expect(host.hasAttribute('data-vn-over')).toBe(over)
					host.dispatchEvent(createDragEvent('dragleave', { dataTransfer: transfer }))
					return {
						subject,
						observed: {
							to: destroyed ? 'destroyed' : requireValue(INTAKE_READINGS[`${over}/${intake.over}`]),
						},
					}
				} finally {
					stop.abort()
					child.destroy()
					intake.destroy()
					host.remove()
				}
			}),
		)
		expect(scanMatrixCases(matrix, cases, 'today')).toStrictEqual([])
	})

	it('admits each intake batch as intake.md rules under every fault', () => {
		const matrix = filterMatrixRows(
			parseMatrix('intake', intakeMatrix),
			(row) => row.section === 'Admission',
		)
		const faults = [
			'nothing',
			'host',
			'input',
			'fieldset',
			'detached',
			'invalid',
			'vetoed',
			'ended',
			'destroyed',
			'busy',
		]
		const cases = [
			...buildMatrixSubjects({ door: ['picker'], fault: [...faults, 'empty'] }),
			...buildMatrixSubjects({ door: ['drop'], fault: [...faults, 'text'] }),
			...buildMatrixSubjects({
				door: ['paste'],
				fault: [...faults, 'text', 'field', 'bare', 'prevented'],
			}),
		].map((subject): MatrixCase => {
			const { host, input } = renderIntakeFixture()
			const seen = createRecorder<readonly [CustomEvent<VeneerIntakeBatch>]>()
			const intake = createVeneerIntake(host, {
				on: { intake: seen.handler, accept: seen.handler, refuse: seen.handler },
			})
			const stop = new AbortController()
			const fault = String(subject.fault)
			const file = new File(['PL-107'], 'manifest.txt')
			const deliver = requireValue(INTAKE_DOORS[String(subject.door)])
			const files = fault === 'empty' || fault === 'text' ? [] : [file]
			const events: Event[] = []
			try {
				INTAKE_FAULTS[fault]?.(intake, stop.signal)
				for (const outer of fault === 'busy' ? [new File(['PL-108'], 'first.txt')] : []) {
					host.addEventListener(
						VENEER_INTAKE_EVENTS.intake,
						() => {
							events.push(...deliver(intake, files, fault))
						},
						{ once: true },
					)
					deliver(intake, [outer], 'nothing')
				}
				events.push(...(fault === 'busy' ? [] : deliver(intake, files, fault)))
				const names = seen.calls.flatMap(([event]) =>
					event.detail.files.includes(file) || files.length === 0 ? [event.type] : [],
				)
				return {
					subject,
					observed: {
						asked: names.includes(VENEER_INTAKE_EVENTS.intake) ? 'yes' : 'no',
						answer: names.includes(VENEER_INTAKE_EVENTS.accept)
							? 'accepted'
							: names.includes(VENEER_INTAKE_EVENTS.refuse)
								? 'refused'
								: 'nothing',
						...(subject.door === 'picker'
							? { selection: input.files?.length === 0 ? 'cleared' : 'kept' }
							: {}),
						...Object.fromEntries(
							events.map((event) => ['default', event.defaultPrevented ? 'prevented' : 'kept']),
						),
					},
				}
			} finally {
				stop.abort()
				intake.destroy()
				host.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers a press of a browse button as intake.md rules for each command, button, and state of the input', () => {
		const matrix = filterMatrixRows(
			parseMatrix('intake', intakeMatrix),
			(row) => row.section === 'Browse command',
		)
		const cases = buildMatrixSubjects({
			command: ['browse', 'other'],
			trigger: ['enabled', 'aria-disabled'],
			input: ['enabled', 'disabled', 'fieldset', 'detached', 'destroyed'],
		}).map((subject): MatrixCase => {
			const { host, input } = renderIntakeFixture()
			host.id = 'intake-ruled'
			const root = render(
				`<fieldset></fieldset><button type="button" commandfor="intake-ruled" command="--${subject.command}"${subject.trigger === 'enabled' ? '' : ' aria-disabled="true"'}>Browse</button>`,
			)
			const fieldset = requireValue(root.querySelector('fieldset'))
			fieldset.append(host)
			const clicks = createRecorder<readonly [Event]>()
			input.addEventListener('click', (event) => {
				event.preventDefault()
				clicks.handler(event)
			})
			const intake = createVeneerIntake(host)
			input.disabled = subject.input === 'disabled'
			fieldset.disabled = subject.input === 'fieldset'
			for (const part of [input].filter(() => subject.input === 'detached')) part.remove()
			for (const part of [intake].filter(() => subject.input === 'destroyed')) part.destroy()
			requireValue(root.querySelector('button')).click()
			intake.destroy()
			root.remove()
			return { subject, observed: { chooser: clicks.count === 0 ? 'nothing' : 'opened' } }
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'intake-44', 'chooser', 'nothing'), cases),
		).toHaveLength(1)
	})

	it('leads each intake refusal with the reason intake.md rules, by picker and by drop', () => {
		const matrix = filterMatrixRows(
			parseMatrix('intake', intakeMatrix),
			(row) => row.section === 'Refusal order',
		)
		const cases = Object.values(INTAKE_DOORS).flatMap((deliver) =>
			buildMatrixSubjects({
				surplus: ['nothing', 'count', 'multiple'],
				restriction: Object.keys(INTAKE_ACCEPTS),
				oversize: [true, false],
			}).map((subject): MatrixCase => {
				const { host, input } = renderIntakeFixture()
				input.multiple = subject.surplus !== 'multiple'
				input.accept = requireValue(INTAKE_ACCEPTS[String(subject.restriction)])
				const accepted = createRecorder<readonly [Event]>()
				const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
				const intake = createVeneerIntake(host, {
					limit: { size: 3, ...(subject.surplus === 'count' ? { count: 1 } : {}) },
					on: { accept: accepted.handler, refuse: refused.handler },
				})
				const file = new File([subject.oversize === true ? 'abcd' : 'abc'], 'manifest.txt')
				try {
					deliver(intake, subject.surplus === 'nothing' ? [file] : [file, file])
					expect(accepted.count + refused.count).toBe(1)
					return {
						subject,
						observed: {
							leads: refused.calls[0]?.[0].detail.issues[0]?.reason ?? 'nothing',
							batch: accepted.count === 1 ? 'accepted' : 'refused',
						},
					}
				} finally {
					intake.destroy()
					host.remove()
				}
			}),
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it(
		'reads each dropped folder as intake.md rules through every bound and every end',
		{ timeout: 60_000 },
		async () => {
			const matrix = filterMatrixRows(
				parseMatrix('intake', intakeMatrix),
				(row) => row.section === 'Dropped folders',
			)
			const kinds = Object.keys(INTAKE_CARGO)
			const bound = ['nothing', 'count', 'size']
			const ends = ['input', 'fieldset', 'host', 'detached', 'destroyed', 'shut']
			const root = 'tmp/drag/intake'
			for (const [kind, { written, emptied }] of Object.entries(INTAKE_CARGO)) {
				for (const path of written) await commands.writeFile(`${root}/${kind}/${path}`, 'four')
				for (const path of emptied) await commands.removeFile(`${root}/${kind}/${path}`)
			}
			const subjects = [
				...buildMatrixSubjects({
					door: ['drop'],
					field: ['plain'],
					cargo: [...kinds.filter((kind) => kind !== 'files'), 'lost'],
					bound,
					meanwhile: ['nothing'],
				}),
				...buildMatrixSubjects({
					door: ['drop'],
					field: ['folder'],
					cargo: [...kinds, 'lost'],
					bound,
					meanwhile: ['nothing'],
				}),
				...buildMatrixSubjects({
					door: ['picker'],
					field: ['folder'],
					cargo: ['files'],
					bound,
					meanwhile: ['nothing'],
				}),
				...buildMatrixSubjects({
					door: ['drop'],
					field: ['folder'],
					cargo: ['folder', 'deep', 'mixed'],
					bound: ['nothing'],
					meanwhile: ['batch', ...ends],
				}),
			]
			const cases: MatrixCase[] = []
			for (const subject of subjects) {
				const { host, input } = renderIntakeFixture()
				const meanwhile = String(subject.meanwhile)
				const cargo = INTAKE_CARGO[String(subject.cargo)]
				input.webkitdirectory = subject.field === 'folder'
				input.multiple = subject.field === 'plain'
				const accepted = createRecorder<readonly [VeneerIntakeEventMap['accept']]>()
				const refused = createRecorder<readonly [VeneerIntakeEventMap['refuse']]>()
				const stop = new AbortController()
				const intake = createVeneerIntake(host, {
					limit: {
						...(subject.bound === 'count' ? { count: 1 } : {}),
						...(subject.bound === 'size' ? { size: 3 } : {}),
					},
					on: { accept: accepted.handler, refuse: refused.handler },
				})
				const extra = new File(['x'], 'extra.txt')
				host.toggleAttribute('data-shut', meanwhile === 'shut')
				for (const shut of document.querySelectorAll('[data-shut]'))
					shut.setAttribute('aria-disabled', 'true')
				// The engine listens first, so this step falls after its drop and before the folder is read.
				host.addEventListener(
					'drop',
					() => {
						INTAKE_FAULTS[meanwhile]?.(intake, stop.signal)
						for (const shut of document.querySelectorAll('[data-shut]'))
							shut.removeAttribute('aria-disabled')
						for (const file of meanwhile === 'batch' ? [extra] : []) dispatchFilesDrop(host, [file])
					},
					{ once: true },
				)
				try {
					for (const files of subject.door === 'picker'
						? [(cargo?.names ?? []).map((name) => new File(['four'], name))]
						: [])
						dispatchIntakeSelection(input, files)
					for (const event of cargo === undefined ? [createDragEvent('drop')] : []) {
						Object.defineProperty(event, 'dataTransfer', { value: LOST_TRANSFER })
						host.dispatchEvent(event)
					}
					for (const type of subject.door === 'drop' && cargo !== undefined
						? ['dragEnter', 'dragOver', 'drop']
						: [])
						await sendProtocol('Input.dispatchDragEvent', {
							type,
							...readProtocolPoint(host),
							data: {
								items: [],
								files: cargo?.dropped.map(
									(path) => `${server.config.root}/${root}/${String(subject.cargo)}/${path}`,
								),
								dragOperationsMask: 1,
							},
						})
					// No event ends a drop that delivers nothing, so its silence is read after the longest
					// reading here has had its time.
					await (['detached', 'destroyed'].includes(meanwhile)
						? waitForDelay(100)
						: waitForCondition(
								`${JSON.stringify(subject)} settles`,
								() => accepted.count + refused.count === (meanwhile === 'batch' ? 2 : 1),
							))
					const batches = accepted.calls.map(([event]) =>
						event.detail.files.map(({ name }) => name),
					)
					cases.push({
						subject,
						observed: {
							ends: accepted.count > 0 ? 'accepted' : refused.count > 0 ? 'refused' : 'nothing',
							cites: refused.calls[0]?.[0].detail.issues[0]?.reason ?? 'nothing',
							...(accepted.count > 0
								? {
										reads: batches.some((names) => names.join() === cargo?.names.join())
											? 'every'
											: batches.join(' and '),
									}
								: {}),
						},
					})
				} finally {
					stop.abort()
					intake.destroy()
					host.remove()
				}
			}
			await browserPage.viewport(414, 896)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		},
	)

	describe('closer.md', () => {
		it('closes or keeps the one open layer on a close request as closer.md rules', async () => {
			const matrix = filterMatrixRows(
				parseMatrix('closer', closerMatrix),
				(row) => row.section === 'One layer',
			)
			const cases: MatrixCase[] = []
			for (const subject of [
				...buildMatrixSubjects({
					layer: ['modal', 'offcanvas'],
					keyboard: [true, false],
					backdrop: Object.keys(CLOSER_BACKDROPS),
					phase: ['showing', 'shown'],
					vetoed: [true, false],
				}),
				...buildMatrixSubjects({ layer: ['dropdown'], vetoed: [true, false] }),
			]) {
				const root = render(CLOSER_MARKUP)
				const kind = String(subject.layer)
				for (const modal of root.querySelectorAll('.modal'))
					modal.classList.toggle('fade', subject.phase === 'showing')
				const layer = requireValue(CLOSER_LAYERS[kind])(
					root,
					subject.keyboard !== false,
					CLOSER_BACKDROPS[String(subject.backdrop)] ?? false,
				)
				const told = createRecorder<readonly [Event]>()
				layer.element.addEventListener(`hidePrevented.bs.${kind}`, told.handler)
				for (const name of subject.vetoed === true ? [`hide.bs.${kind}`] : [])
					layer.element.addEventListener(name, (event) => event.preventDefault())
				try {
					layer.show()
					await waitForCondition(
						`the ${kind} is ${String(subject.phase)}`,
						() => !('phase' in layer) || layer.phase === subject.phase,
					)
					requireValue(layer.closer.watcher).requestClose()
					cases.push({
						subject,
						observed: {
							to: layer.isShown() ? 'open' : 'closed',
							told: told.count > 0 ? 'yes' : 'no',
							watch: layer.closer.watcher === undefined ? 'ended' : 'held',
						},
					})
				} finally {
					layer.dispose()
					root.remove()
				}
			}
			expect(cases).toHaveLength(50)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})

		it.each([
			['modal', 'offcanvas'],
			['modal', 'dropdown'],
			['offcanvas', 'modal'],
			['offcanvas', 'dropdown'],
			['dropdown', 'modal'],
			['dropdown', 'offcanvas'],
		])(
			'asks an open %s and the %s that opened after it in the order closer.md rules',
			async (lower, upper) => {
				const matrix = filterMatrixRows(
					parseMatrix('closer', closerMatrix),
					(row) => row.section === 'Two layers',
				)
				const cases: MatrixCase[] = []
				for (const subject of buildMatrixSubjects({
					upper: ['closes', 'refuses'],
					sent: ['first', 'second'],
				})) {
					const root = render(CLOSER_MARKUP)
					const first = requireValue(CLOSER_LAYERS[lower])(root, true, false)
					const second = requireValue(CLOSER_LAYERS[upper])(root, subject.upper === 'closes', false)
					try {
						first.show()
						second.show()
						await waitForCondition('both layers are shown', () =>
							[first, second].every((layer) => !('phase' in layer) || layer.phase === 'shown'),
						)
						const sent = subject.sent === 'first' ? first : second
						requireValue(sent.closer.watcher).requestClose()
						cases.push({
							subject,
							observed: {
								first: first.isShown() ? 'open' : 'closed',
								second: second.isShown() ? 'open' : 'closed',
							},
						})
					} finally {
						second.dispose()
						first.dispose()
						root.remove()
					}
				}
				expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			},
		)

		// The scope's own route answers an Escape that focus on a dropdown sends, so no dropdown opens first here.
		it.each([
			['modal', 'offcanvas'],
			['modal', 'dropdown'],
			['offcanvas', 'modal'],
			['offcanvas', 'dropdown'],
		])(
			'closes one layer for each Escape over an open %s and the %s that opened after it as closer.md rules',
			async (lower, upper) => {
				const matrix = filterMatrixRows(
					parseMatrix('closer', closerMatrix),
					(row) => row.section === 'Escape over two layers',
				)
				const cases: MatrixCase[] = []
				for (const subject of buildMatrixSubjects({
					upper: ['closes', 'refuses'],
					focus: ['first', 'second', 'page'],
				})) {
					const root = render(CLOSER_MARKUP)
					const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
					const first = requireValue(CLOSER_LAYERS[lower])(root, true, false)
					const second = requireValue(CLOSER_LAYERS[upper])(root, subject.upper === 'closes', false)
					const seat = {
						first: first.element.querySelector<HTMLElement>('[data-seat]'),
						second:
							second.element.querySelector<HTMLElement>('[data-seat]') ??
							root.querySelector<HTMLElement>('.dropdown [data-seat]'),
						page: root.querySelector<HTMLElement>('[data-page]'),
					}[String(subject.focus)]
					try {
						// A key gives the browser the press that lets each layer hold a watch of its own.
						for (const layer of [first, second]) {
							requireValue(root.querySelector<HTMLElement>('[data-page]')).focus()
							await pressKeys('x')
							layer.show()
						}
						await waitForCondition('both layers are shown', () =>
							[first, second].every((layer) => !('phase' in layer) || layer.phase === 'shown'),
						)
						requireValue(seat).focus()
						expect(document.activeElement).toBe(seat)
						await pressKeys('{Escape}')
						cases.push({
							subject,
							observed: {
								first: first.isShown() ? 'open' : 'closed',
								second: second.isShown() ? 'open' : 'closed',
							},
						})
					} finally {
						scope.destroy()
						second.dispose()
						first.dispose()
						root.remove()
					}
				}
				expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			},
		)
	})

	describe('copier.md', () => {
		// Only an asynchronous read names every type on the clipboard. It needs this permission, and it
		// needs a focused document, as a write does.
		beforeAll(async () => {
			await userEvent.click(document.body)
			await sendProtocol('Browser.setPermission', {
				permission: { name: 'clipboard-read' },
				setting: 'granted',
				origin: location.origin,
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
			})
		})

		afterAll(async () => {
			await sendProtocol('Browser.resetPermissions', {
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
			})
		})

		it('takes the format of a copier from the source copier.md rules', async () => {
			const matrix = filterMatrixRows(
				parseMatrix('copier', copierMatrix),
				(row) => row.section === 'Option sources',
			)
			const named: Readonly<Record<string, string>> = { known: 'text/html', unknown: 'text/rtf' }
			const sources: Readonly<Record<string, string>> = {
				'image/svg+xml': 'option',
				'text/html': 'markup',
			}
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({
				markup: ['absent', 'known', 'unknown'],
				option: ['absent', 'given'],
			})) {
				// The host holds what either source writes, so the format on the clipboard names its source.
				const root = render(
					'<div>Lane <svg aria-label="DSP-2048" width="12" height="8"></svg></div>',
				)
				const host = requireValue(root.querySelector<HTMLElement>('div'))
				for (const value of [named[String(subject.markup)] ?? []].flat())
					host.setAttribute('data-vn-copier-format', value)
				const copier = createVeneerCopier(
					host,
					subject.option === 'given' ? { format: 'image/svg+xml' } : {},
				)
				try {
					await copier.copy()
					cases.push({
						subject,
						observed: { source: sources[copier.format ?? ''] ?? 'nothing' },
					})
				} finally {
					copier.destroy()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})

		it(
			'writes each format beside its plain text as copier.md rules',
			{ timeout: 60_000 },
			async () => {
				const [formats, texts] = ['Written formats', 'Plain text'].map((section) =>
					filterMatrixRows(parseMatrix('copier', copierMatrix), (row) => row.section === section),
				)
				const written: MatrixCase[] = []
				const read: MatrixCase[] = []
				const held = requireValue(Object.getOwnPropertyDescriptor(ClipboardItem, 'supports'))
				for (const subject of buildMatrixSubjects({
					format: Object.keys(COPIER_OPTIONS),
					host: Object.keys(COPIER_HOSTS),
					reports: [true, false],
					item: ['granted', 'refused'],
				})) {
					const root = render(requireValue(COPIER_HOSTS[String(subject.host)]))
					const host = requireValue(root.querySelector<HTMLElement>(':scope > *'))
					for (const image of root.querySelectorAll<HTMLImageElement>('img[src]'))
						await image.decode()
					const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
					const copier = createVeneerCopier(host, {
						...COPIER_OPTIONS[String(subject.format)],
						on: { result: results.handler },
					})
					await navigator.clipboard.writeText('before')
					try {
						for (const plant of [String(subject.reports), String(subject.item)])
							COPIER_PLANTS[plant]?.()
						await copier.copy()
					} finally {
						Reflect.deleteProperty(navigator.clipboard, 'write')
						Object.defineProperty(ClipboardItem, 'supports', held)
						copier.destroy()
					}
					const item = requireValue((await navigator.clipboard.read())[0])
					const text = (await (await item.getType('text/plain')).text()).replaceAll('\r\n', '\n')
					const beside = Object.entries(COPIER_OPTIONS).find(
						([, { format }]) => format !== undefined && item.types.includes(format),
					)
					// The copier states the format that reached the clipboard, and no other.
					expect(copier.format).toBe(beside?.[1].format)
					expect(results.calls.map(([event]) => event.detail)).toStrictEqual([
						{ text, ...beside?.[1] },
					])
					written.push({ subject, observed: { beside: beside?.[0] ?? 'nothing' } })
					const reading = Object.entries(COPIER_TEXTS).find(([, find]) => find(host) === text)
					read.push({ subject, observed: { text: reading?.[0] ?? text } })
					root.remove()
				}
				expect(scanMatrixCases(requireValue(formats), written)).toStrictEqual([])
				expect(scanMatrixCases(requireValue(texts), read)).toStrictEqual([])
			},
		)

		it('follows a refused clipboard item as copier.md rules', async () => {
			const matrix = filterMatrixRows(
				parseMatrix('copier', copierMatrix),
				(row) => row.section === 'Refused items',
			)
			const cases: MatrixCase[] = []
			for (const subject of buildMatrixSubjects({
				moment: ['newest', 'superseded', 'destroyed'],
			})) {
				const root = render(
					'<table><tbody><tr><td>Gdynia</td></tr></tbody></table><pre>Later</pre>',
				)
				const [table, later] = root.querySelectorAll<HTMLElement>(':scope > *')
				const results = createRecorder<readonly [VeneerCopierEventMap['result']]>()
				const refusal = Promise.withResolvers<void>()
				const copier = createVeneerCopier(requireValue(table), {
					format: 'text/html',
					on: { result: results.handler },
				})
				const second = createVeneerCopier(requireValue(later))
				await navigator.clipboard.writeText('before')
				try {
					Object.defineProperty(navigator.clipboard, 'write', {
						value: () => refusal.promise,
						configurable: true,
					})
					const settled = copier.copy()
					for (const step of [COPIER_MOMENTS[String(subject.moment)]]) await step?.(copier, second)
					refusal.reject(new DOMException('Planted refusal', 'NotAllowedError'))
					await settled
					cases.push({
						subject,
						observed: {
							plain: (await navigator.clipboard.readText()) === 'Gdynia' ? 'written' : 'unwritten',
							answer:
								results.count === 0
									? 'nothing'
									: results.calls[0]?.[0].detail.error === undefined
										? 'copied'
										: 'failed',
						},
					})
					expect(copier.format).toBeUndefined()
				} finally {
					Reflect.deleteProperty(navigator.clipboard, 'write')
					copier.destroy()
					second.destroy()
					root.remove()
				}
			}
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		})
	})

	it('retains each batch as attach.md rules through every verdict', () => {
		const matrix = filterMatrixRows(
			parseMatrix('attach', attachMatrix),
			(row) => row.section === 'Batches',
		)
		const cases = buildMatrixSubjects({
			verdict: ['accepted', 'refused', 'vetoed', 'empty'],
			door: ['picker', 'drop'],
			multiple: ['kept', 'absent', 'lost', 'folder'],
			room: ['free', 'passed'],
		})
			.filter(({ verdict, door }) => verdict !== 'empty' || door === 'picker')
			.map((subject): MatrixCase => {
				const { form, host, input } = renderAttachFixture(
					subject.multiple === 'kept' || subject.multiple === 'lost',
				)
				input.webkitdirectory = subject.multiple === 'folder'
				const errors = createRecorder<readonly [VeneerAttachEventMap['refuse']]>()
				const held = ['a.txt', 'b.txt']
					.slice(0, subject.multiple === 'absent' ? 1 : 2)
					.map((name) => new File([name], name))
				const added = ['c.txt', 'd.txt', 'e.txt']
					.slice(0, { lost: 2, folder: 3 }[String(subject.multiple)] ?? 1)
					.map((name) => new File([name], name))
				const attach = createVeneerAttach(host, {
					limit: subject.room === 'passed' ? held.length : 9,
					on: { refuse: errors.handler },
				})
				const stop = new AbortController()
				try {
					dispatchIntakeSelection(input, held)
					expect(attach.files).toStrictEqual(held)
					input.accept = subject.verdict === 'refused' ? '.pdf' : ''
					INTAKE_FAULTS[subject.verdict === 'vetoed' ? 'vetoed' : 'nothing']?.(
						attach.intake,
						stop.signal,
					)
					for (const target of subject.multiple === 'lost' ? [host] : [])
						target.addEventListener(
							VENEER_INTAKE_EVENTS.intake,
							() => {
								input.multiple = false
							},
							{ signal: stop.signal },
						)
					requireValue(INTAKE_DOORS[String(subject.door)])(
						attach.intake,
						subject.verdict === 'empty' ? [] : added,
					)
					expect(Array.from(input.files ?? [], ({ name }) => name)).toStrictEqual(
						attach.files.map(({ name }) => name),
					)
					const readings = new Map([
						[added.map(({ name }) => name).join(','), 'replaced'],
						[[...held, ...added].map(({ name }) => name).join(','), 'appended'],
						[held.map(({ name }) => name).join(','), 'kept'],
					])
					return {
						subject,
						observed: {
							retained: requireValue(readings.get(attach.files.map(({ name }) => name).join(','))),
							error: errors.calls[0]?.[0].detail.reason ?? 'nothing',
						},
					}
				} finally {
					stop.abort()
					attach.destroy()
					form.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each attach request as attach.md rules under every fault', () => {
		const matrix = filterMatrixRows(
			parseMatrix('attach', attachMatrix),
			(row) => row.section === 'Requests',
		)
		const cases = [
			...buildMatrixSubjects({
				door: Object.keys(ATTACH_DOORS),
				fault: ['nothing', ...Object.keys(ATTACH_FAULTS)],
			}),
			{ door: 'remove', fault: 'foreign' },
		].map((subject): MatrixCase => {
			const { form, host, input, list } = renderAttachFixture()
			const block = document.createElement('fieldset')
			host.append(block)
			block.append(input)
			const attach = createVeneerAttach(host)
			const files = ['a.txt', 'b.txt'].map((name) => new File([name], name))
			try {
				dispatchIntakeSelection(input, files)
				const button = requireValue(list.querySelector('button'))
				ATTACH_FAULTS[String(subject.fault)]?.(attach, block)
				const answer = requireValue(ATTACH_DOORS[String(subject.door)])(
					attach,
					subject.fault === 'foreign' ? new File(['a.txt'], 'a.txt') : requireValue(files[0]),
					button,
				)
				expect(attach.files.length < files.length).toBe(answer)
				return { subject, observed: { answer: answer ? 'accepted' : 'refused' } }
			} finally {
				attach.destroy()
				form.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('disables the attach removal controls as attach.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('attach', attachMatrix),
			(row) => row.section === 'Removal controls',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			block: ['input', 'host', 'inner'],
			moment: ['adopted', 'later'],
			phase: ['blocked', 'released'],
		})) {
			const { form, host, input, list } = renderAttachFixture()
			const outer = document.createElement('fieldset')
			const inner = document.createElement('fieldset')
			form.append(outer)
			outer.append(host)
			host.prepend(inner)
			inner.append(input)
			const transfer = new DataTransfer()
			transfer.items.add(new File(['PL-107'], 'manifest.txt'))
			input.files = transfer.files
			const block = subject.block === 'input' ? input : subject.block === 'host' ? outer : inner
			block.disabled = subject.moment === 'adopted'
			const attach = createVeneerAttach(host, {
				render: (file) =>
					Object.assign(document.createElement('button'), {
						type: 'button',
						textContent: file.name,
					}),
			})
			try {
				await waitForDelay()
				block.disabled = true
				await waitForDelay()
				block.disabled = subject.phase === 'blocked'
				await waitForDelay()
				const [own, removal] = [...list.querySelectorAll('button')]
				cases.push(
					{
						subject: { ...subject, button: 'remove' },
						observed: {
							control: requireValue(removal).matches(':disabled') ? 'disabled' : 'enabled',
						},
					},
					{
						subject: { ...subject, button: 'page' },
						observed: { control: requireValue(own).disabled ? 'disabled' : 'kept' },
					},
				)
			} finally {
				attach.destroy()
				form.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leaves the attach files attach.md rules after each form reset', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('attach', attachMatrix),
			(row) => row.section === 'Form resets',
		)
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({
				reset: Object.keys(FORM_RESETS),
				step: Object.keys(ATTACH_STEPS),
				enabled: [true],
			}),
			...buildMatrixSubjects({
				reset: Object.keys(FORM_RESETS),
				step: ['nothing', 'read'],
				enabled: [false],
			}),
		]) {
			const { form, host, input, list } = renderAttachFixture()
			const attach = createVeneerAttach(host)
			const [held, other, added] = ['a.txt', 'b.txt', 'c.txt'].map((name) => new File([name], name))
			try {
				dispatchIntakeSelection(input, [requireValue(held), requireValue(other)])
				const button = requireValue(list.querySelector('button'))
				form.addEventListener('reset', (event) => FORM_RESETS[String(subject.reset)]?.(event, form))
				input.disabled = subject.enabled === false
				for (const pick of subject.step === 'picked' ? [requireValue(added)] : [])
					dispatchIntakeSelection(input, [pick])
				form.reset()
				const read = attach.files
				requireValue(ATTACH_STEPS[String(subject.step)])(
					attach,
					requireValue(held),
					requireValue(added),
					button,
				)
				await waitForDelay(5)
				const [submitted, retained] = [
					input.files ?? [],
					subject.step === 'read' ? read : attach.files,
				].map((files) => Array.from(files, ({ name }) => name).join(','))
				expect(list.children).toHaveLength(attach.destroyed ? 0 : attach.files.length)
				cases.push({
					subject,
					observed: {
						files:
							submitted === retained ? (ATTACH_READINGS[String(retained)] ?? 'mixed') : 'parted',
					},
				})
			} finally {
				attach.destroy()
				form.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('keeps the attached files in a bound form and reports one input event per change as attach.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('attach', attachMatrix),
			(row) => row.section === 'Form binding',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			act: Object.keys(ATTACH_BINDINGS),
			form: ['plain', 'bound'],
		})) {
			const entry = requireValue(ATTACH_BINDINGS[String(subject.act)])
			const { form, host, input, list } = renderAttachFixture(entry.folder !== true)
			input.webkitdirectory = entry.folder === true
			const adapter =
				subject.form === 'bound' ? createVeneerForm(form, { guarded: false }) : undefined
			const attach = createVeneerAttach(host, { limit: 2 })
			const held = entry.start.map((name) => new File([name], name))
			const added = new File(['c.txt'], 'c.txt')
			const inputs = createRecorder<readonly [Event]>()
			const changes = createRecorder<readonly [Event]>()
			try {
				for (const seed of held.length > 0 ? [held] : []) dispatchIntakeSelection(input, seed)
				await waitForDelay(0)
				input.addEventListener('input', inputs.handler)
				host.addEventListener(VENEER_ATTACH_EVENTS.change, changes.handler)
				entry.act(attach, held, added, list.querySelector('button'))
				await waitForDelay(0)
				const retained = attach.files.map(({ name }) => name).join(',')
				const submitted = Array.from(input.files ?? [], ({ name }) => name).join(',')
				const value = adapter?.document.values.attachments
				const stored = Array.isArray(value) ? value.join(',') : ''
				const matched = submitted === retained && (adapter === undefined || stored === retained)
				cases.push({
					subject,
					observed: {
						submitted: matched ? 'matched' : 'parted',
						signals:
							inputs.count === 1 ? 'one' : inputs.count === 0 ? 'nothing' : String(inputs.count),
						reports:
							changes.count === 1 ? 'one' : changes.count === 0 ? 'nothing' : String(changes.count),
					},
				})
			} finally {
				attach.destroy()
				adapter?.destroy()
				form.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('shows what reset.md rules in a token field, a tree, a combobox, a calendar, a wizard, and an editor after each form reset', async () => {
		const matrix = parseMatrix('reset', resetMatrix)
		const registry = new VeneerRegistry(document)
		const contexts = [
			registry.context(createVeneerTreePlugin()),
			registry.context(createVeneerDragPlugin()),
		] as const
		const cases: MatrixCase[] = []
		for (const [engine, create] of Object.entries(RESET_ENGINES))
			for (const reset of Object.keys(FORM_RESETS))
				for (const change of ['replaced', 'added', 'accepted', 'typed']) {
					const { root, component, liveForm, field, status, changes, settled, shown, held } =
						create(...contexts)
					const form = requireValue(root.closest('form') ?? root.querySelector('form'))
					const model =
						liveForm === true && reset === 'bound'
							? createForm({
									fields: [
										{
											name: engine === 'wizard' ? 'first' : 'note',
											control: engine === 'editor' ? 'editor' : 'text',
											default:
												engine === 'editor'
													? '<p>One</p>'
													: engine === 'calendar'
														? 'Initial'
														: 'Answer',
										},
									],
								})
							: undefined
					const adapter = model
						? createVeneerForm(form, { document: model, guarded: false })
						: undefined
					try {
						for (const turn of [changes[change]].filter((entry) => entry !== undefined)) {
							const defaults = turn()
							const changed = shown()
							expect(changed).toBe(held())
							for (const input of field && change === 'typed' ? [field] : []) {
								input.focus()
								input.value = 'l'
								input.dispatchEvent(new InputEvent('input', { bubbles: true }))
							}
							// The engine answers its own change before the reset, as it does after a person's.
							await waitForDelay(0)
							for (const listener of adapter ? [] : [FORM_RESETS[reset]])
								form.addEventListener('reset', (event) => listener?.(event, form))
							form.reset()
							await waitForDelay(status ? VENEER_LISTBOX_STATUS_DELAY + 60 : 5)
							const sentence = status?.textContent ?? ''
							cases.push({
								subject: { engine, reset, change },
								observed: {
									view:
										shown() !== held()
											? 'stale'
											: (new Map([
													[changed, 'kept'],
													[defaults, 'defaults'],
												]).get(shown()) ?? 'mixed'),
									text: field
										? (new Map([
												['l', 'kept'],
												[settled(), 'settled'],
											]).get(field.value) ?? 'lost')
										: 'absent',
									says: status
										? sentence === 'Tags reset.'
											? 'reset'
											: sentence === 'Step 1 of 3: first'
												? 'step'
												: 'other'
										: 'absent',
								},
							})
						}
					} finally {
						component.destroy()
						adapter?.destroy()
						model?.destroy()
						root.remove()
					}
				}
		expect(cases).toHaveLength(30)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('lands focus where attach.md rules after a removal', () => {
		const matrix = filterMatrixRows(
			parseMatrix('attach', attachMatrix),
			(row) => row.section === 'Focus after a removal',
		)
		const cases = buildMatrixSubjects({
			seat: ['removed', 'other', 'page'],
			next: [true, false],
			twin: [true, false],
		})
			.filter(({ next, twin }) => next === true || twin === false)
			.map((subject): MatrixCase => {
				const { form, host, input, list } = renderAttachFixture()
				const attach = createVeneerAttach(host)
				const outside = document.createElement('button')
				form.append(outside)
				const target = new File(['a.txt'], 'a.txt')
				const other = subject.twin === true ? target : new File(['b.txt'], 'b.txt')
				try {
					dispatchIntakeSelection(input, subject.next === true ? [target, other] : [other, target])
					const [first, second] = Array.from(list.querySelectorAll('button'))
					const seats = new Map([
						['removed', subject.next === true ? first : second],
						['other', subject.next === true ? second : first],
						['page', outside],
					])
					const start = requireValue(seats.get(String(subject.seat)))
					start.focus()
					expect(attach.remove(target)).toBe(true)
					const readings = new Map<Element | null, string>([
						[requireValue(second), 'next'],
						[input, 'heir'],
						[start, 'kept'],
					])
					return {
						subject,
						observed: { lands: requireValue(readings.get(document.activeElement)) },
					}
				} finally {
					attach.destroy()
					form.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('returns focus after alert close as regain.md rules for every place and target', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('regain', regainMatrix),
			(row) => row.section === 'Focus return',
		)
		const subjects = buildMatrixSubjects({
			seat: ['inside', 'elsewhere', 'body', 'moved'],
			target: ['found', 'empty', 'throws', 'selector', 'element', 'nothing'],
		})
		const cases: MatrixCase[] = []
		for (const subject of subjects) {
			const fade = subject.seat === 'moved'
			const root = render(
				`<div class="alert ${fade ? 'fade ' : ''}show" role="alert" style="${fade ? 'transition: opacity 0.03s linear;' : ''}"><button id="dismiss" type="button">Close</button></div><button id="outside" type="button">Outside</button><button id="moved" type="button">Moved</button><button id="target" type="button">Target</button><button id="next" type="button">Next</button>`,
			)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('.alert'))
			const dismiss = requireValue(root.querySelector<HTMLButtonElement>('#dismiss'))
			const outside = requireValue(root.querySelector<HTMLButtonElement>('#outside'))
			const moved = requireValue(root.querySelector<HTMLButtonElement>('#moved'))
			const target = requireValue(root.querySelector<HTMLButtonElement>('#target'))
			const next = requireValue(root.querySelector<HTMLButtonElement>('#next'))
			const errors = createRecorder<readonly [unknown]>()
			const stopErrors = recordWindowErrors(window, (event) => errors.handler(event.error))
			const fault = new Error('regain fallback fault')
			const options = new Map<string, BootstrapAlertOptions>([
				['found', { returnFocus: { fallback: [() => target] } }],
				['empty', { returnFocus: { fallback: [() => null] } }],
				[
					'throws',
					{
						returnFocus: {
							fallback: [
								() => {
									throw fault
								},
								next,
							],
						},
					},
				],
				['selector', { returnFocus: { fallback: ['#target'] } }],
				['element', { returnFocus: { fallback: [target] } }],
				['nothing', { returnFocus: {} }],
			])
			const alert = createBootstrapAlert(host, requireValue(options.get(String(subject.target))))
			const starters = new Map<string, () => void>([
				['inside', () => dismiss.focus()],
				['elsewhere', () => outside.focus()],
				[
					'body',
					() => {
						outside.focus()
						outside.blur()
					},
				],
				['moved', () => dismiss.focus()],
			])
			const kept = new Map<string, Element>([
				['elsewhere', outside],
				['body', document.body],
				['moved', moved],
			])
			const moves = new Map<string, () => void>([
				['inside', () => undefined],
				['elsewhere', () => undefined],
				['body', () => undefined],
				['moved', () => moved.focus()],
			])
			try {
				host.getBoundingClientRect()
				requireValue(starters.get(String(subject.seat)))()
				alert.close()
				requireValue(moves.get(String(subject.seat)))()
				await waitForCondition('alert hidden', () => alert.phase === 'hidden')
				const readings = new Map<Element | null, string>([
					[target, 'target'],
					[next, 'next'],
					[document.body, subject.seat === 'body' ? 'kept' : 'body'],
				])
				const retained = kept.get(String(subject.seat))
				const active = document.activeElement
				const lands = active === retained ? 'kept' : requireValue(readings.get(active))
				cases.push({
					subject,
					observed: {
						lands,
						error: errors.count > 0 ? 'reported' : 'nothing',
					},
				})
			} finally {
				stopErrors()
				alert.dispose()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'regain-1', 'lands', 'body'), cases).length,
		).toBeGreaterThan(0)
	})

	it('returns focus in the order return.md rules for every seat, target, and opener', () => {
		const matrix = filterMatrixRows(
			parseMatrix('return', returnMatrix),
			(row) => row.section === 'Order',
		)
		const subjects = [
			...buildMatrixSubjects({
				seat: ['inside'],
				target: ['found', 'empty', 'refused', 'throws', 'absent'],
				opener: ['stands'],
			}),
			{ seat: 'inside', target: 'empty', opener: 'gone' },
			...buildMatrixSubjects({
				seat: ['elsewhere'],
				target: ['found'],
				opener: ['stands', 'gone'],
			}),
		]
		const cases: MatrixCase[] = []
		for (const subject of subjects) {
			const root = render(
				'<button id="opener" type="button">Open</button><button id="outside" type="button">Outside</button><button id="target" type="button">Target</button><button id="refused" type="button" disabled>Refused</button><button id="fallback" type="button">Fallback</button><div id="surface" tabindex="-1"><button id="inside" type="button">Inside</button></div>',
			)
			document.body.append(root)
			const surface = requireValue(root.querySelector<HTMLElement>('#surface'))
			const inside = requireValue(root.querySelector<HTMLButtonElement>('#inside'))
			const opener = requireValue(root.querySelector<HTMLButtonElement>('#opener'))
			const outside = requireValue(root.querySelector<HTMLButtonElement>('#outside'))
			const target = requireValue(root.querySelector<HTMLButtonElement>('#target'))
			const refused = requireValue(root.querySelector<HTMLButtonElement>('#refused'))
			const fallback = requireValue(root.querySelector<HTMLButtonElement>('#fallback'))
			const calls = createRecorder<readonly []>()
			const errors = createRecorder<readonly [unknown]>()
			const stopErrors = recordWindowErrors(window, (event) => errors.handler(event.error))
			const fault = new Error('return target fault')
			const options = new Map<string, FocusReturnOptions>([
				[
					'found',
					{
						target: () => {
							calls.handler()
							return target
						},
						fallback: [fallback],
					},
				],
				[
					'empty',
					{
						target: () => {
							calls.handler()
							return undefined
						},
						fallback: [fallback],
					},
				],
				[
					'refused',
					{
						target: () => {
							calls.handler()
							return refused
						},
						fallback: [fallback],
					},
				],
				[
					'throws',
					{
						target: () => {
							calls.handler()
							throw fault
						},
						fallback: [fallback],
					},
				],
				['absent', { fallback: [fallback] }],
			])
			try {
				for (const element of subject.opener === 'gone' ? [opener] : []) element.remove()
				requireValue(
					new Map<string, HTMLElement>([
						['inside', inside],
						['elsewhere', outside],
					]).get(String(subject.seat)),
				).focus()
				returnFocus(surface, opener, requireValue(options.get(String(subject.target))))
				const active = document.activeElement
				const readings = new Map<Element | null, string>([
					[target, 'target'],
					[opener, 'opener'],
					[fallback, 'fallback'],
					[outside, calls.count === 0 ? 'kept, target uncalled' : 'kept, target called'],
				])
				cases.push({
					subject,
					observed: {
						lands: requireValue(readings.get(active)),
						error: errors.count > 0 ? 'reported' : 'nothing',
					},
				})
			} finally {
				stopErrors()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'return-1', 'lands', 'opener'), cases).length,
		).toBeGreaterThan(0)
	})

	it('shows form feedback as form.md rules after each act', () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Feedback',
		)
		const acts = new Map([['type', 'edit']])
		const cases = buildMatrixSubjects({
			last: ['nothing', 'type', 'blur', 'submit', 'reset'],
			fault: ['nothing', 'rule', 'native', 'external'],
			disabled: [true, false],
		}).map((subject): MatrixCase => {
			const root = render('<form><input name="title"></form><div></div><aside></aside>')
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const feedback = requireValue(root.querySelector<HTMLElement>('div'))
			const summary = requireValue(root.querySelector('aside'))
			input.pattern = subject.fault === 'native' ? '[0-9]+' : '.*'
			const model = createForm({
				fields: [
					{
						name: 'title',
						control: 'text',
						default: 'Dispatch',
						rule: { minimum: subject.fault === 'rule' ? 40 : 1 },
					},
				],
			})
			const receipt = Object.freeze({ values: {}, signal: new AbortController().signal })
			const form = createVeneerForm(host, {
				document: model,
				binding: { feedback: new Map([['title', feedback]]), summary },
				guarded: false,
			})
			try {
				for (const name of subject.disabled === true ? ['title'] : []) model.disable(name)
				const last = String(subject.last)
				requireValue(FORM_STEPS[acts.get(last) ?? last])(form, input, receipt)
				for (const message of subject.fault === 'external' ? ['The title is taken'] : [])
					model.invalidate('title', message)
				const message = requireValue(feedback.querySelector('[data-form-feedback]'))
				const shown = message.checkVisibility()
				return {
					subject,
					observed: {
						control: input.classList.contains('is-invalid') ? 'marked' : 'plain',
						message: shown ? 'shown' : 'hidden',
						alert: summary.classList.contains('alert-danger') ? 'shown' : 'hidden',
					},
				}
			} finally {
				form.destroy()
				model.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('shows the form summary, and tells it to each listener, as form.md rules after each act', async () => {
		const parsed = parseMatrix('form', formMatrix)
		const summaries: MatrixCase[] = []
		const orders: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			act: Object.keys(SUMMARY_ACTS),
			authored: ['hidden', 'shown', 'level'],
		})) {
			const { values, defer, act } = requireValue(SUMMARY_ACTS[String(subject.act)])
			for (const value of values) {
				const aside = `<div${subject.authored === 'level' ? ' class="tab-pane d-lg-block"' : ''} data-list${subject.authored === 'shown' ? '' : ' hidden'}></div>`
				const root = render(
					`<form><input name="title"><button type="button">Next</button></form><div${subject.authored === 'level' ? ' class="tab-content level"' : ''}>${aside}</div>`,
				)
				const host = requireValue(root.querySelector('form'))
				const summary = requireValue(root.querySelector<HTMLElement>('[data-list]'))
				const authored = summary.hidden === true
				const model = createForm({
					fields: [{ name: 'title', control: 'text', default: value, rule: { required: true } }],
				})
				const receipts: FormSubmission[] = []
				// Each listener keeps what the summary showed at each render that lists a fault.
				const reads: Readonly<Record<string, boolean[]>> = { binding: [], adapter: [] }
				const adapter = createVeneerForm(host, {
					document: model,
					guarded: false,
					binding: {
						summary,
						...(defer === true ? { defer } : {}),
						on: {
							submit: (receipt) => receipts.push(receipt),
							error: () => undefined,
							render: () => {
								const items = [...summary.querySelectorAll('li')]
								reads.binding?.push(...items.slice(0, 1).map(() => !summary.hidden))
							},
						},
					},
					on: {
						render: () => {
							const items = [...summary.querySelectorAll('li')]
							reads.adapter?.push(...items.slice(0, 1).map(() => !summary.hidden))
						},
					},
				})
				try {
					act(adapter, host, receipts)
					// A reset reads its fields in the task after it.
					await waitForDelay(0)
					const shown = !summary.hidden
					const listed = summary.querySelectorAll('li').length > 0
					summaries.push({
						subject: { ...subject, list: listed ? 'items' : 'empty' },
						observed: {
							summary:
								subject.act === 'destroy' && shown !== authored
									? 'authored'
									: shown
										? 'shown'
										: 'hidden',
						},
					})
					// An order shows only where the act turns the summary from hidden to shown.
					for (const listener of shown ? ['binding', 'adapter'] : [])
						orders.push({
							subject: { listener, act: requireValue(subject.act) },
							observed: { reads: reads[listener]?.[0] === shown ? 'after' : 'before' },
						})
				} finally {
					adapter.destroy()
					model.destroy()
					root.remove()
				}
			}
		}
		for (const [section, cases, planted, key] of [
			['Summary', summaries, 'form-26', 'summary'],
			[
				'Render order',
				orders.filter(({ subject }) => ['submit', 'server-refuse'].includes(String(subject.act))),
				'form-33',
				'reads',
			],
		] as const) {
			const matrix = filterMatrixRows(parsed, (row) => row.section === section)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(matrix, planted, key, 'hidden'), cases),
			).not.toHaveLength(0)
		}
		expect(orders).not.toHaveLength(0)
	})

	it('fills and restores a feedback host as form.md rules for each sentence, document, fault, and state of the engine', () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Feedback host sentence',
		)
		const sentence = 'Enter a code like NP-12.'
		const schema = 'The code has four letters.'
		const own = 'The code is taken.'
		// The named rule alone, and the same rule beside a custom one.
		const rules = [undefined, own].map((words) => ({
			minimum: 4,
			custom: () => words ?? true,
		}))
		const spoken = 'The browser refuses the code.'
		const faults: Readonly<
			Record<
				string,
				{ readonly value: string; readonly custom?: boolean; readonly native?: boolean }
			>
		> = {
			idle: { value: 'NPQR' },
			rule: { value: 'NP' },
			native: { value: 'npqr' },
			'rule-and-native': { value: 'np' },
			'custom-or-invalidate': { value: 'NPQR', custom: true },
			'rule-plus-custom': { value: 'NP', custom: true },
			'custom-validity': { value: 'NPQR', native: true },
		}
		const refused = Object.keys(faults).filter((field) => field !== 'idle')
		const cases = [
			...buildMatrixSubjects({ host: ['sentence'], engine: ['absent'], document: ['absent'] }),
			...buildMatrixSubjects({
				host: ['sentence'],
				engine: ['live'],
				document: ['read'],
				field: Object.keys(faults),
			}),
			...buildMatrixSubjects({ host: ['sentence'], engine: ['live'], document: ['passed'] }),
			...buildMatrixSubjects({
				host: ['empty'],
				engine: ['live'],
				document: ['passed-message'],
				field: ['rule', 'native', 'rule-and-native'],
			}),
			...buildMatrixSubjects({
				host: ['empty'],
				engine: ['live'],
				document: ['read', 'passed'],
				field: refused,
			}),
			...buildMatrixSubjects({
				host: ['sentence'],
				engine: ['ended'],
				document: ['read'],
				field: refused,
			}),
		].map((subject): MatrixCase => {
			const fault = requireValue(faults[String(subject.field ?? 'idle')])
			const root = render(
				`<style>.invalid-feedback { display: none } .d-block { display: block }</style><form><input name="code" pattern="[A-Z]*" value="${fault.value}"><div class="invalid-feedback" data-vn-feedback="code">${subject.host === 'sentence' ? sentence : ''}</div></form>`,
			)
			const form = requireValue(root.querySelector('form'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-feedback]'))
			const input = requireValue(root.querySelector('input'))
			const nodes = [...host.childNodes]
			const rule = requireValue(rules[fault.custom === true ? 1 : 0])
			const passed = String(subject.document).startsWith('passed')
			const models = [
				createForm({
					fields: [
						{
							name: 'code',
							control: 'text',
							default: fault.value,
							rule,
							...(subject.document === 'passed-message' ? { message: schema } : {}),
						},
					],
				}),
			]
			input.setCustomValidity(fault.native === true ? spoken : '')
			const live: VeneerFormInterface[] = []
			const thrown = captureError(() => {
				for (const document of subject.engine === 'absent' ? [] : models)
					live.push(
						createVeneerForm(form, {
							guarded: false,
							...(passed ? { document } : { rules: { code: rule } }),
						}),
					)
			})
			for (const target of subject.field === 'idle' ? [] : live.map(() => form))
				target.requestSubmit()
			for (const adapter of subject.engine === 'ended' ? live : []) adapter.destroy()
			const same =
				host.childNodes.length === nodes.length &&
				nodes.every((node, index) => host.childNodes[index] === node)
			const span = host.querySelector<HTMLElement>('[data-form-feedback]')
			const visible = readStyle(host, 'display') !== 'none' && span?.hidden === false
			const text = visible ? (span?.textContent ?? '') : ''
			const words: Readonly<Record<string, string>> = {
				[sentence]: 'sentence-one-time',
				[schema]: 'schema-sentence-one-time',
				[own]: 'own-words',
				[`${sentence}\n${own}`]: 'sentence-then-own',
				[spoken]: 'custom-validity',
				'': 'hidden-or-reserved',
			}
			const observed = {
				holds: same
					? thrown !== undefined
						? 'authored-untouched'
						: subject.engine === 'ended'
							? 'restored'
							: 'authored'
					: host.childNodes.length === 1 && host.firstChild === span
						? visible
							? 'span'
							: 'hidden-span'
						: 'mixed',
				words: same
					? thrown === undefined
						? readStyle(host, 'display') === 'none'
							? 'hidden-by-class'
							: 'shown'
						: isVeneerError(thrown) && thrown.code === 'FORM_OPTIONS'
							? 'throw-options'
							: 'throws'
					: subject.host === 'empty' && ![sentence, schema, ''].includes(text)
						? 'rule-or-default'
						: (words[text] ?? text),
			}
			for (const adapter of live) adapter.destroy()
			for (const model of models) model.destroy()
			root.remove()
			return { subject, observed }
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'form-52', 'words', 'own-words'), cases),
		).toHaveLength(1)
	})

	it('reserves the form feedback line as form.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Reserved line',
		)
		const cases = buildMatrixSubjects({ reserve: [true, false], shown: [true, false] }).map(
			(subject): MatrixCase => {
				const root = render('<form><input name="title"></form><div></div>')
				const host = requireValue(root.querySelector('form'))
				const input = requireValue(host.querySelector('input'))
				const feedback = requireValue(root.querySelector<HTMLElement>('div'))
				const model = createForm({
					fields: [{ name: 'title', control: 'text', rule: { required: true } }],
				})
				const form = createVeneerForm(host, {
					document: model,
					binding: { feedback: new Map([['title', feedback]]) },
					guarded: false,
					reserved: subject.reserve === true,
				})
				try {
					input.dispatchEvent(
						new FocusEvent(subject.shown === true ? 'focusout' : 'focusin', { bubbles: true }),
					)
					const message = requireValue(feedback.querySelector('[data-form-feedback]'))
					expect(message.checkVisibility()).toBe(subject.shown)
					return {
						subject,
						observed: {
							slot: getComputedStyle(feedback).display === 'none' ? 'free' : 'held',
							line: feedback.classList.contains('min-lh-1') ? 'one' : 'unset',
						},
					}
				} finally {
					form.destroy()
					model.destroy()
					root.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('announces and marks form dirtiness as form.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Dirtiness transitions',
		)
		const cases = buildMatrixSubjects({
			from: ['clean', 'dirty', 'sent', 'destroyed'],
			event: [
				...['edit', 'revert', 'submit', 'accept', 'abort'],
				...['clear', 'reset', 'disable', 'enable', 'destroy'],
			],
		}).map((subject): MatrixCase => {
			const root = render('<form><input name="title"></form>')
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const model = createAdapterFormDocument()
			const prepared = model.prepare()
			const receipt = requireValue(prepared.success ? prepared.value : undefined)
			model.abort(receipt)
			const form = createVeneerForm(host, { document: model, guarded: false })
			const notes = createRecorder<readonly [Event]>()
			const stop = new AbortController()
			window.addEventListener('submit', (event) => event.preventDefault(), { signal: stop.signal })
			try {
				for (const step of requireValue(FORM_STATES[String(subject.from)]))
					requireValue(FORM_STEPS[step])(form, input, receipt)
				for (const name of [VENEER_FORM_EVENTS.dirty, VENEER_FORM_EVENTS.clean])
					host.addEventListener(name, notes.handler)
				requireValue(FORM_STEPS[String(subject.event)])(form, input, receipt)
				expect(notes.count).toBeLessThan(2)
				return {
					subject,
					observed: {
						to: form.destroyed
							? 'destroyed'
							: requireValue(FORM_READINGS[`${model.dirty}/${model.pending !== undefined}`]),
						note: notes.calls[0]?.[0].type.split('.')[0] ?? 'nothing',
						mark: input.hasAttribute('data-vn-changed') ? 'present' : 'absent',
					},
				}
			} finally {
				stop.abort()
				form.destroy()
				model.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('holds a form departure as form.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Departure',
		)
		const cases = buildMatrixSubjects({
			guard: [true, false],
			from: Object.keys(FORM_STATES),
		}).map((subject): MatrixCase => {
			const root = render('<form><input name="title"></form>')
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const model = createAdapterFormDocument()
			const receipt = Object.freeze({ values: {}, signal: new AbortController().signal })
			const form = createVeneerForm(host, {
				document: model,
				guarded: subject.guard === true,
			})
			try {
				for (const step of requireValue(FORM_STATES[String(subject.from)]))
					requireValue(FORM_STEPS[step])(form, input, receipt)
				const leave = new Event('beforeunload', { cancelable: true })
				window.dispatchEvent(leave)
				return { subject, observed: { leave: leave.defaultPrevented ? 'held' : 'free' } }
			} finally {
				form.destroy()
				model.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases, 'today')).toStrictEqual([])
	})

	it('resolves form document ownership and markup refusals as form.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('form', formMatrix),
			(row) => row.section === 'Document source',
		)
		const cases = buildMatrixSubjects({
			source: ['absent', 'document', 'resolver-document', 'resolver-absent'],
			markup: ['valid', 'invalid'],
			options: ['valid', 'invalid'],
			path: ['factory', 'plugin'],
		}).map((subject): MatrixCase => {
			const root = render(
				subject.markup === 'valid'
					? '<form data-vn-form><input name="title" required></form>'
					: '<form data-vn-form><input required></form>',
			)
			const host = requireValue(root.querySelector('form'))
			const input = requireValue(host.querySelector('input'))
			const borrowed = createAdapterFormDocument()
			const bad = subject.options === 'invalid' ? JSON.parse('{"binding":{"summary":"bad"}}') : {}
			const reports: unknown[] = []
			const stop = recordWindowErrors(window, (event) => reports.push(event.error))
			try {
				const plugin =
					subject.source === 'absent'
						? createVeneerFormPlugin({ guarded: false, ...bad })
						: subject.source === 'document'
							? createVeneerFormPlugin({ guarded: false, ...bad, document: borrowed })
							: subject.source === 'resolver-document'
								? createVeneerFormPlugin({ guarded: false, ...bad, document: () => borrowed })
								: createVeneerFormPlugin({ guarded: false, ...bad, document: () => undefined })
				const scope =
					subject.path === 'plugin' ? createVeneer(root, { plugins: [plugin] }) : undefined
				const built =
					subject.path === 'factory'
						? attempt(() =>
								subject.source === 'absent'
									? createVeneerForm(host, { guarded: false, ...bad })
									: subject.source === 'document'
										? createVeneerForm(host, { guarded: false, ...bad, document: borrowed })
										: subject.source === 'resolver-document'
											? createVeneerForm(host, {
													guarded: false,
													...bad,
													document: () => borrowed,
												})
											: createVeneerForm(host, {
													guarded: false,
													...bad,
													document: () => undefined,
												}),
							)
						: attempt(() => new VeneerRegistry(document).component(plugin, host))
				for (const _ of subject.path === 'plugin' && built.success && built.value === undefined
					? [0]
					: []) {
					input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
					input.dispatchEvent(new Event('input', { bubbles: true }))
				}
				const adapter = built.success ? built.value : undefined
				const doc = adapter?.document
				scope?.destroy()
				adapter?.destroy()
				const expectedCode = subject.options === 'invalid' ? 'FORM_OPTIONS' : 'FORM_MARKUP'
				const owner =
					doc === undefined
						? 'unbound'
						: doc === borrowed && borrowed.status === 'editing'
							? 'caller'
							: 'adapter'
				const outcome =
					adapter !== undefined
						? 'bound'
						: !built.success && isVeneerError(built.error) && built.error.code === expectedCode
							? 'throw'
							: reports.length === 1 &&
								  isVeneerError(reports[0]) &&
								  reports[0].code === expectedCode &&
								  !host.hasAttribute('novalidate')
								? 'report-once'
								: 'other'
				expect(doc === undefined || doc === borrowed || doc.status === 'abandoned').toBe(true)
				return { subject, observed: { owner, outcome } }
			} finally {
				stop()
				borrowed.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves a table detail row through the transitions table.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Detail transitions',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(TABLE_STATES),
			event: Object.keys(TABLE_STEPS),
		})) {
			const { root, model, adapter, rows } = renderDetailTable()
			root.append(render(TABLE_MOTION))
			const control = requireValue(rows[0])
			try {
				for (const step of requireValue(TABLE_STATES[String(subject.from)]))
					await requireValue(TABLE_STEPS[step])(adapter, control)
				await requireValue(TABLE_STEPS[String(subject.event)])(adapter, control)
				adapter.binding.refresh()
				const phase = Array.from(adapter.collapses.values())[0]?.phase ?? 'hidden'
				const state = model.expansion.keys.has('row-0') ? TABLE_PHASES[phase] : 'closed'
				cases.push({
					subject,
					observed: { to: adapter.destroyed ? 'destroyed' : requireValue(state) },
				})
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('applies a table page press as table.md rules to a row in each state', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Page presses',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			row: ['closed', 'opening', 'open', 'closing'],
			others: ['closed', 'open'],
		})) {
			const { root, model, adapter, rows, page } = renderDetailTable()
			root.append(render(TABLE_MOTION))
			try {
				for (const step of requireValue(TABLE_STATES[String(subject.others)]))
					await requireValue(TABLE_STEPS[step])(adapter, requireValue(rows[1]))
				for (const step of requireValue(TABLE_STATES[String(subject.row)]))
					await requireValue(TABLE_STEPS[step])(adapter, requireValue(rows[0]))
				await requireValue(TABLE_STEPS.press)(adapter, page)
				const collapse = Array.from(adapter.collapses.values()).find(({ element }) =>
					element.textContent.endsWith(' B'),
				)
				cases.push({
					subject,
					observed: { panel: requireValue(TABLE_PHASES[requireValue(collapse).phase]) },
				})
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('clears a table row with several panels as table.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Several panels',
		)
		const cases: MatrixCase[] = []
		const acts = Object.keys(TABLE_ACTS)
		for (const subject of buildMatrixSubjects({ first: acts, second: acts })) {
			const { root, model, adapter, rows } = renderDetailTable({ panels: 2 })
			root.append(render(TABLE_MOTION))
			const control = requireValue(rows[0])
			try {
				await requireValue(TABLE_STEPS.press)(adapter, control)
				await requireValue(TABLE_STEPS.settle)(adapter, control)
				const panels = Array.from(adapter.collapses.values())
				expect(panels).toHaveLength(2)
				const pairs = [String(subject.first), String(subject.second)].map(
					(act, index) => [act, requireValue(panels[index])] as const,
				)
				for (const [act, collapse] of pairs)
					for (const target of act === 'opening' || act === 'hidden' ? [collapse] : [])
						target.hide()
				await requireValue(TABLE_STEPS.settle)(adapter, control)
				for (const [act, collapse] of pairs) requireValue(TABLE_ACTS[act])(collapse)
				await requireValue(TABLE_STEPS.press)(adapter, control)
				await requireValue(TABLE_STEPS.settle)(adapter, control)
				cases.push({
					subject,
					observed: { key: model.expansion.keys.has('row-0') ? 'held' : 'cleared' },
				})
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('lets a table sort through as table.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Sort requests',
		)
		const cases = buildMatrixSubjects({
			verdict: ['allowed', 'native', 'vetoed', 'destroyed'],
		}).map((subject): MatrixCase => {
			const root = render(
				'<table><thead><tr><th scope="col"><button>Reference</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
			)
			const host = requireValue(root.querySelector('table'))
			const model = createAdapterTableDocument(host)
			const asked = createRecorder<readonly [Event]>()
			const table = createVeneerTable(host, model, {
				binding: {
					on: {
						sort: (event) => (subject.verdict === 'native' ? event.preventDefault() : undefined),
					},
				},
				on: { sort: asked.handler },
			})
			try {
				TABLE_VERDICTS[String(subject.verdict)]?.(table)
				requireValue(host.querySelector('button')).click()
				return {
					subject,
					observed: {
						asked: asked.count > 0 ? 'yes' : 'no',
						order: model.sort.orders().length > 0 ? 'changed' : 'kept',
					},
				}
			} finally {
				table.destroy()
				model.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('marks a selected table row as table.md rules through each view', () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Selection marks',
		)
		const cases = buildMatrixSubjects({
			selected: [true, false],
			view: Object.keys(TABLE_VIEWS),
		}).map((subject): MatrixCase => {
			const { root, body, model, adapter } = renderDetailTable()
			try {
				model.selection.toggle(subject.selected === true ? 'row-0' : 'row-1')
				adapter.binding.refresh()
				requireValue(TABLE_VIEWS[String(subject.view)])(adapter)
				adapter.binding.refresh()
				const row = requireValue(body.querySelector('[data-table-key="row-0"]'))
				return {
					subject,
					observed: { mark: row.classList.contains('table-active') ? 'marked' : 'plain' },
				}
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('shows the empty parts that table.md rules for each place and each count of rows', () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Empty parts',
		)
		const cases: MatrixCase[] = []
		for (const count of Object.keys(TABLE_COUNTS)) {
			const root = render(TABLE_PARTS)
			const model = createGrid(
				{ key: 'load', columns: [{ key: 'load', cell: 'text' }] },
				{ limit: 2, rows: [{ load: 'NL-1' }, { load: 'NL-2' }, { load: 'NL-3' }] },
			)
			const adapter = createVeneerTable(requireValue(root.querySelector('table')), model, {
				binding: {
					scope: requireValue(root.querySelector('section')),
					row: (element, row) => {
						const cell = element.cells[0] ?? element.insertCell()
						cell.textContent = String(row.load)
					},
				},
			})
			try {
				requireValue(TABLE_COUNTS[count])(adapter)
				adapter.binding.refresh()
				for (const part of root.querySelectorAll<HTMLElement>('[data-part]')) {
					const [place, authored] = requireValue(part.dataset.part).split(' ')
					cases.push({
						subject: { place: requireValue(place), count, authored: requireValue(authored) },
						observed: { empty: part.hidden ? 'hidden' : 'shown' },
					})
				}
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(48)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('scrolls the table back as table.md rules for each cause of a draw and each scroller', () => {
		const matrix = filterMatrixRows(
			parseMatrix('table', tableMatrix),
			(row) => row.section === 'Scroll rewind',
		)
		const cases = buildMatrixSubjects({
			cause: Object.keys(TABLE_CAUSES),
			scroller: Object.keys(TABLE_SCROLLERS),
		}).map((subject): MatrixCase => {
			const frame = requireValue(TABLE_SCROLLERS[String(subject.scroller)])
			const root = render(
				`<div style="${frame}"><div style="height: 260px">Loads</div><table style="width: 4000px"><thead><tr><th><button type="button">Load</button></th></tr></thead><tbody></tbody></table></div><div style="height: 4000px">Yard</div>`,
			)
			const host = requireValue(root.querySelector('table'))
			const button = requireValue(root.querySelector('button'))
			const model = createGrid(
				{
					key: 'load',
					columns: [
						{ key: 'load', cell: 'text' },
						{ key: 'port', cell: 'text' },
					],
				},
				{
					limit: 12,
					rows: Array.from({ length: 24 }, (_, index) => ({
						load: `NL-${10 + index}`,
						port: 'Oslo',
					})),
				},
			)
			const box = requireValue(root.querySelector('div'))
			const page = document.documentElement
			const surface = subject.scroller === 'block' ? box : page
			// The plain box scrolls inline alone, so its block offset is the one of the page.
			const line = subject.scroller === 'document' ? page : box
			button.focus({ preventScroll: true })
			// The first draw reads the offsets that stood before the engine.
			surface.scrollTo({ top: 100, behavior: 'instant' })
			line.scrollTo({ top: line.scrollTop, left: 24, behavior: 'instant' })
			const adapter = createVeneerTable(host, model, {
				binding: {
					row: (element, row) => {
						const cell = element.cells[0] ?? element.insertCell()
						cell.style.height = '32px'
						cell.textContent = `${String(row.load)} ${String(row.port)}`
					},
				},
			})
			try {
				expect([surface.scrollTop, line.scrollLeft]).toStrictEqual([100, 24])
				requireValue(TABLE_CAUSES[String(subject.cause)])(adapter)
				adapter.binding.refresh()
				return {
					subject,
					observed: {
						block: surface.scrollTop === 100 ? 'kept' : surface.scrollTop === 0 ? 'zero' : 'moved',
						inline: line.scrollLeft === 24 ? 'kept' : 'moved',
						focus: document.activeElement === button ? 'kept' : 'moved',
					},
				}
			} finally {
				adapter.destroy()
				model.destroy()
				root.remove()
				page.scrollTo({ top: 0, left: 0, behavior: 'instant' })
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the confirmation between the states and passes the presses confirm.md rules', async () => {
		const matrix = parseMatrix('confirm', confirmMatrix)
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const presses = filterMatrixRows(matrix, (row) => row.section === 'Presses')
		const errors = createRecorder<readonly [ErrorEvent]>()
		const release = recordWindowErrors(window, errors.handler)
		const states: MatrixCase[] = []
		const pages: MatrixCase[] = []
		try {
			for (const subject of buildMatrixSubjects({
				from: Object.keys(CONFIRM_STATES),
				event: Object.keys(CONFIRM_STEPS),
				disabled: [true, false],
				verdict: ['accepts', 'declines', 'throws'],
			})) {
				const button = build('button', { text: 'Remove' })
				document.body.append(button)
				const clicks = createRecorder<readonly [Event]>()
				button.addEventListener('click', clicks.handler)
				const events = createRecorder<readonly [Event]>()
				const stop = new AbortController()
				// The gate stops the events it holds, so this listener registers ahead of it.
				for (const name of ['click', 'keydown'])
					window.addEventListener(name, events.handler, { capture: true, signal: stop.signal })
				const confirm = createVeneerConfirm(button, {
					duration: subject.event === 'elapse' ? 20 : 0,
					when: (host) => {
						if (host.dataset.verdict === 'throws') throw new Error('when failed')
						return host.dataset.verdict !== 'declines'
					},
				})
				try {
					button.focus()
					for (const step of requireValue(CONFIRM_STATES[String(subject.from)]))
						requireValue(CONFIRM_STEPS[step])(confirm)
					expect(confirm.armed).toBe(subject.from === 'armed')
					button.dataset.verdict = String(subject.verdict)
					button.setAttribute('aria-disabled', String(subject.disabled))
					clicks.clear()
					events.clear()
					await requireValue(CONFIRM_STEPS[String(subject.event)])(confirm)
					states.push({
						subject,
						observed: {
							to: confirm.destroyed ? 'destroyed' : confirm.armed ? 'armed' : 'resting',
						},
					})
					pages.push({
						subject,
						observed: {
							page: clicks.count > 0 ? 'acts' : 'held',
							native: events.calls[0]?.[0].defaultPrevented ? 'prevented' : 'kept',
						},
					})
				} finally {
					stop.abort()
					confirm.destroy()
					button.remove()
				}
			}
		} finally {
			release()
		}
		expect(errors.count).toBeGreaterThan(0)
		expect([
			...scanMatrixCases(lifecycle, states),
			...scanMatrixCases(
				presses,
				pages.filter(
					({ subject: { from, event } }) =>
						from !== 'destroyed' && ['press', 'run', 'repeat'].includes(String(event)),
				),
			),
		]).toStrictEqual([])
	})

	it('answers Escape on the confirmation as confirm.md rules under every guard', () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Escape',
		)
		const cases = buildMatrixSubjects({
			from: ['resting', 'armed'],
			disabled: [true, false],
			guard: ['nothing', 'composing', 'prevented'],
		}).map((subject): MatrixCase => {
			const button = build('button', { text: 'Remove' })
			document.body.append(button)
			const stop = new AbortController()
			const keys = createRecorder<readonly [Event]>()
			for (const target of subject.guard === 'prevented' ? [window] : [])
				target.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
			const confirm = createVeneerConfirm(button, { duration: 0 })
			const event = createKeyboardEvent('keydown', {
				key: 'Escape',
				...KEY_GUARDS[String(subject.guard)],
			})
			try {
				for (const step of requireValue(CONFIRM_STATES[String(subject.from)]))
					requireValue(CONFIRM_STEPS[step])(confirm)
				button.setAttribute('aria-disabled', String(subject.disabled))
				button.addEventListener('keydown', keys.handler)
				button.dispatchEvent(event)
				return {
					subject,
					observed: {
						label: confirm.armed ? 'armed' : 'resting',
						default: event.defaultPrevented ? 'prevented' : 'kept',
						reaches: keys.count > 0 ? 'yes' : 'no',
					},
				}
			} finally {
				stop.abort()
				confirm.destroy()
				button.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('ends the confirmation window as confirm.md rules for every duration', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Window',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({ duration: Object.keys(CONFIRM_DURATIONS) })) {
			const button = build('button', { text: 'Remove' })
			document.body.append(button)
			const confirm = createVeneerConfirm(button, {
				duration: requireValue(CONFIRM_DURATIONS[String(subject.duration)]),
			})
			try {
				button.click()
				expect(confirm.armed).toBe(true)
				// No event marks a timer that never runs, so the wait outlasts the positive window.
				await waitForDelay(60)
				cases.push({ subject, observed: { window: confirm.armed ? 'stays' : 'elapses' } })
			} finally {
				confirm.destroy()
				button.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('writes the relative text, and reports the event, that time.md rules for every value', () => {
		const cases = Object.entries(TIME_VALUES).map(([datetime, attributes]): MatrixCase => {
			const host = build('time', { text: 'Author text', attributes })
			const events = createRecorder<readonly [Event]>()
			for (const name of Object.values(VENEER_TIME_EVENTS))
				host.addEventListener(name, events.handler)
			const time = createVeneerTime(host)
			time.destroy()
			return {
				subject: { datetime },
				observed: {
					writes: host.textContent === 'Author text' ? 'nothing' : 'relative',
					reports: events.calls.map(([{ type }]) => type.split('.')[0]).join(' '),
				},
			}
		})
		const matrix = parseMatrix('time', timeMatrix)
		expect(cases).toHaveLength(3)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'time-1', 'reports', 'error'), cases),
		).not.toStrictEqual([])
	})

	it('writes the text and the attribute, and reports the event, that clock.md rules for every unit, zone, and value', () => {
		const names = ATTRIBUTE_NAMES.veneer.clock
		const cases = buildMatrixSubjects({
			unit: ['absent', 'minute', 'second', 'hour'],
			zone: Object.keys(CLOCK_ZONES),
			datetime: Object.keys(TIME_VALUES),
		}).map((subject): MatrixCase => {
			const host = build('time', {
				text: 'Author text',
				attributes: {
					...(subject.unit === 'absent' ? {} : { [names.unit]: String(subject.unit) }),
					...CLOCK_ZONES[String(subject.zone)],
					...TIME_VALUES[String(subject.datetime)],
				},
			})
			const authored = host.getAttribute('datetime')
			const events = createRecorder<readonly [Event]>()
			for (const name of Object.values(VENEER_CLOCK_EVENTS))
				host.addEventListener(name, events.handler)
			const created = attempt(() => createVeneerClock(host))
			try {
				const parts = host.textContent.match(/\d\d/gu)?.length ?? 0
				return {
					subject,
					observed: {
						writes: parts === 3 ? 'second' : parts === 2 ? 'minute' : 'nothing',
						stamp: host.getAttribute('datetime') === authored ? 'kept' : 'written',
						reports: created.success
							? events.calls.map(([{ type }]) => type.split('.')[0]).join(' ')
							: isVeneerError(created.error) && created.error.code === 'CLOCK_OPTIONS'
								? 'refusal'
								: 'another error',
					},
				}
			} finally {
				attempt(() => createVeneerClock(host).destroy())
			}
		})
		const matrix = parseMatrix('clock', clockMatrix)
		expect(cases).toHaveLength(36)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'clock-2', 'writes', 'minute'), cases),
		).not.toStrictEqual([])
	})

	it('moves the timer between the phases, and reports the events, that timer.md rules', async () => {
		const matrix = parseMatrix('timer', timerMatrix)
		const phases: MatrixCase[] = []
		const reports: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(TIMER_PHASES),
			event: Object.keys(TIMER_STEPS),
			counts: Object.keys(TIMER_LENGTHS),
		}).filter(({ from, counts }) => TIMER_REACHED[String(counts)]?.includes(String(from)))) {
			const host = document.createElement('div')
			const events = createRecorder<readonly [Event]>()
			for (const name of Object.values(VENEER_TIMER_EVENTS))
				host.addEventListener(name, events.handler)
			const timer = createVeneerTimer(host, requireValue(TIMER_LENGTHS[String(subject.counts)])())
			try {
				for (const step of requireValue(TIMER_PHASES[String(subject.from)]))
					await requireValue(TIMER_STEPS[step])(timer)
				expect(timer.destroyed ? 'destroyed' : timer.phase).toBe(subject.from)
				events.clear()
				await requireValue(TIMER_STEPS[String(subject.event)])(timer)
				phases.push({ subject, observed: { to: timer.destroyed ? 'destroyed' : timer.phase } })
				reports.push({
					subject,
					observed: {
						emits: events.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
					},
				})
			} finally {
				timer.destroy()
			}
		}
		const lifecycle = filterMatrixRows(matrix, (row) => row.section === 'Lifecycle transitions')
		const notices = filterMatrixRows(matrix, (row) => row.section === 'Events')
		expect(phases).toHaveLength(84)
		expect([
			...scanMatrixCases(lifecycle, phases),
			...scanMatrixCases(notices, reports),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(lifecycle, 'timer-8', 'to', 'active'), phases),
		).not.toStrictEqual([])
	})

	it('reports the mark, or the end, that timer.md rules for every count of marks a tick crosses', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('timer', timerMatrix),
			(row) => row.section === 'Marks',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({ crossed: [0, 1, 2, 3], left: [true, false] })) {
			const events = createRecorder<readonly [Event]>()
			const marks = createRecorder<readonly [VeneerTimerEventMap['mark']]>()
			const lengths = [350, 320, 290].slice(0, Number(subject.crossed))
			const timer = createVeneerTimer(document.createElement('div'), {
				duration: 400,
				marks: lengths,
				on: { mark: marks.handler, end: events.handler },
			})
			try {
				timer.start()
				const wake = performance.now() + (subject.left ? 150 : 420)
				// A blocked thread runs no timer, as a page that sleeps does.
				while (performance.now() < wake);
				await waitForDelay(20)
				const [mark, ...others] = marks.calls.map(([event]) => event.detail.mark)
				const said = [
					...(mark === undefined
						? []
						: [
								mark !== lengths.at(-1) || others.length > 0
									? 'another mark'
									: lengths.length === 1
										? 'the mark'
										: 'the last mark',
							]),
					...events.calls.map(() => 'the end'),
				]
				cases.push({ subject, observed: { says: said.join(' ') || 'nothing' } })
			} finally {
				timer.destroy()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the running text, and reaches zero, as timer.md rules on a visible page and a hidden one', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('timer', timerMatrix),
			(row) => row.section === 'Hidden page',
		)
		const cases = await Promise.all(
			buildMatrixSubjects({ page: ['visible', 'hidden'], runs: ['up', 'down'] }).map(
				async (subject): Promise<MatrixCase> => {
					const page =
						subject.page === 'visible' ? document : document.implementation.createHTMLDocument()
					expect(page.visibilityState).toBe(subject.page)
					const host = page.createElement('div')
					const part = page.createElement('span')
					part.setAttribute(ATTRIBUTE_NAMES.veneer.timer.value, 'second')
					host.append(part)
					page.body.append(host)
					const timer = createVeneerTimer(host, subject.runs === 'up' ? {} : { duration: 1700 })
					try {
						timer.start()
						const authored = part.textContent
						await waitForDelay(1250)
						const text = part.textContent === authored ? 'stands' : 'moves'
						expect(timer.phase).toBe('active')
						await waitForDelay(700)
						return {
							subject,
							observed: { text, zero: timer.phase === 'ended' ? 'ends' : 'never' },
						}
					} finally {
						timer.destroy()
						host.remove()
					}
				},
			),
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('marks each rule as password.md rules for every kind of text', () => {
		const matrix = filterMatrixRows(
			parseMatrix('password', passwordMatrix),
			(row) => row.section === 'Rules',
		)
		const root = render(PASSWORD_MARKUP)
		const password = createVeneerPassword(requireValue(root.querySelector<HTMLElement>('div')))
		try {
			const cases = buildMatrixSubjects({
				rule: VENEER_PASSWORD_RULES,
				text: Object.keys(PASSWORD_TEXTS),
			}).map((subject): MatrixCase => {
				password.input.value = requireValue(PASSWORD_TEXTS[String(subject.text)])
				password.input.dispatchEvent(new InputEvent('input', { bubbles: true }))
				const mark = requireValue(
					root.querySelector(`[${ATTRIBUTE_NAMES.veneer.password.rule}="${subject.rule}"]`),
				)
				return {
					subject,
					observed: {
						mark: mark.classList.contains(CLASS_NAMES.bootstrap.components.is.valid)
							? 'met'
							: 'unmet',
					},
				}
			})
			expect(cases).toHaveLength(63)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(matrix, 'password-9', 'mark', 'unmet'), cases),
			).not.toStrictEqual([])
		} finally {
			password.destroy()
			root.remove()
		}
	})

	it('shows and hides the text, and reports the state, that password.md rules for each press, call, and event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('password', passwordMatrix),
			(row) => row.section === 'Text in view',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(PASSWORD_VIEWS),
			event: Object.keys(PASSWORD_STEPS),
		})) {
			const root = render(PASSWORD_MARKUP)
			const events = createRecorder<readonly [Event]>()
			root.addEventListener('submit', (event) => event.preventDefault())
			root.addEventListener(VENEER_PASSWORD_EVENTS.state, events.handler)
			const password = createVeneerPassword(requireValue(root.querySelector<HTMLElement>('div')))
			try {
				await requireValue(PASSWORD_VIEWS[String(subject.from)])(password)
				events.clear()
				await requireValue(PASSWORD_STEPS[String(subject.event)])(password)
				const view = password.input.type === 'text' ? 'revealed' : 'hidden'
				cases.push({
					subject,
					observed: {
						to: password.destroyed ? 'destroyed' : view,
						emits: events.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
					},
				})
				expect(password.input.type).toBe(view === 'revealed' ? 'text' : 'password')
			} finally {
				password.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(24)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('shows the Caps Lock hint, and reports the state, that password.md rules for each key event and leave', () => {
		const matrix = filterMatrixRows(
			parseMatrix('password', passwordMatrix),
			(row) => row.section === 'Caps Lock',
		)
		const cases = buildMatrixSubjects({
			lock: ['off', 'on'],
			signal: Object.keys(PASSWORD_SIGNALS),
		}).map((subject): MatrixCase => {
			const root = render(PASSWORD_MARKUP)
			const events = createRecorder<readonly [Event]>()
			root.addEventListener(VENEER_PASSWORD_EVENTS.state, events.handler)
			const password = createVeneerPassword(requireValue(root.querySelector<HTMLElement>('div')))
			try {
				PASSWORD_SIGNALS[subject.lock === 'on' ? 'with' : 'without']?.(password.input)
				events.clear()
				PASSWORD_SIGNALS[String(subject.signal)]?.(password.input)
				return {
					subject,
					observed: {
						hint: requireValue(root.querySelector('span')).hidden ? 'hidden' : 'shown',
						reports: events.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
					},
				}
			} finally {
				password.destroy()
				root.remove()
			}
		})
		expect(cases).toHaveLength(6)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('holds a form back as password.md rules for the unmet rules of a page', () => {
		const matrix = filterMatrixRows(
			parseMatrix('password', passwordMatrix),
			(row) => row.section === 'Validity',
		)
		const cases = Object.entries(PASSWORD_REQUIRED).map(([missing, [text, rules]]): MatrixCase => {
			const root = render(PASSWORD_MARKUP)
			// One text cannot match another field and differ from it.
			root.querySelector(`[${ATTRIBUTE_NAMES.veneer.password.rule}="match"]`)?.remove()
			for (const rule of rules)
				root
					.querySelector(`[${ATTRIBUTE_NAMES.veneer.password.rule}="${rule}"]`)
					?.setAttribute(ATTRIBUTE_NAMES.veneer.password.required, '')
			requireValue(root.querySelector<HTMLInputElement>('[type="password"]')).value = text
			const password = createVeneerPassword(requireValue(root.querySelector<HTMLElement>('div')))
			try {
				return {
					subject: { missing },
					observed: { form: password.input.validity.customError ? 'held' : 'free' },
				}
			} finally {
				password.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('holds the choice, and reports the events, that calendar.md rules for each press and call', () => {
		const matrix = parseMatrix('calendar', calendarMatrix)
		const choices: MatrixCase[] = []
		const reports: MatrixCase[] = []
		const partials: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			takes: Object.keys(CALENDAR_STATES),
			from: ['empty', 'open', 'chosen', 'destroyed'],
			event: Object.keys(CALENDAR_STEPS),
		}).filter(({ takes, from }) => CALENDAR_STATES[String(takes)]?.[String(from)] !== undefined)) {
			const host = document.createElement('div')
			document.body.append(host)
			const events = createRecorder<readonly [Event]>()
			for (const name of Object.values(VENEER_CALENDAR_EVENTS))
				host.addEventListener(name, events.handler)
			const calendar = createVeneerCalendar(host, {
				month: '2027-03',
				ranged: subject.takes === 'range',
				refuse: (day) => day === CALENDAR_DAYS.refused,
			})
			try {
				for (const step of requireValue(
					CALENDAR_STATES[String(subject.takes)]?.[String(subject.from)],
				))
					requireValue(CALENDAR_STEPS[step])(calendar)
				partials.push({
					subject: { takes: String(subject.takes), from: String(subject.from) },
					observed: { partial: calendar.partial ? 'yes' : 'no' },
				})
				const event = String(subject.event)
				events.clear()
				requireValue(CALENDAR_STEPS[event])(calendar)
				reports.push({
					subject,
					observed: {
						emits: events.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
					},
				})
				const { destroyed } = calendar
				const value = nameCalendarValue(calendar.value, CALENDAR_DAYS[event])
				// A press on the 11th replaces a choice that is complete, and closes or misses a range that is open.
				calendar.select('2027-03-11')
				const next = nameCalendarValue(calendar.value, '2027-03-11')
				const live = value === 'nothing' ? 'empty' : next === 'the day' ? 'chosen' : 'open'
				choices.push({ subject, observed: { to: destroyed ? 'destroyed' : live, value } })
			} finally {
				calendar.destroy()
				host.remove()
			}
		}
		const kept = filterMatrixRows(matrix, (row) => row.section === 'Choices')
		const notices = filterMatrixRows(matrix, (row) => row.section === 'Events')
		const states = filterMatrixRows(matrix, (row) => row.section === 'Partial')
		expect(choices).toHaveLength(49)
		expect([
			...scanMatrixCases(kept, choices),
			...scanMatrixCases(notices, reports),
			...scanMatrixCases(
				states,
				partials.filter(({ subject }) => subject.from !== 'destroyed'),
			),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(kept, 'calendar-5', 'to', 'chosen'), choices),
		).not.toStrictEqual([])
	})

	it('says the state of a day in its cell alone, as calendar.md rules for a range', () => {
		const matrix = filterMatrixRows(
			parseMatrix('calendar', calendarMatrix),
			(row) => row.section === 'States',
		)
		const host = document.createElement('div')
		document.body.append(host)
		const calendar = createVeneerCalendar(host, { month: '2027-03', ranged: true })
		try {
			calendar.select('2027-03-08')
			calendar.select('2027-03-12')
			const cells = [...host.querySelectorAll('td:not(:has(.calendar-day-outside))')]
			const cases = Object.entries({ chosen: 8, between: 10, unchosen: 20 }).map(
				([stands, day]): MatrixCase => {
					const cell = requireValue(cells[day - 1])
					expect(cell.querySelector('[aria-pressed]')).toBeNull()
					return {
						subject: { stands },
						observed: {
							says: cell.getAttribute('aria-selected') === 'true' ? 'selected' : 'free',
						},
					}
				},
			)
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
			expect(
				scanMatrixCases(replaceMatrixOutcome(matrix, 'calendar-34', 'says', 'free'), cases),
			).not.toStrictEqual([])
		} finally {
			calendar.destroy()
			host.remove()
		}
	})

	it('answers a select handler as calendar.md rules when it prevents, clears, or destroys', () => {
		const matrix = filterMatrixRows(
			parseMatrix('calendar', calendarMatrix),
			(row) => row.section === 'Handlers of select',
		)
		const cases = buildMatrixSubjects({ handler: Object.keys(CALENDAR_HANDLERS) }).map(
			(subject): MatrixCase => {
				const host = document.createElement('div')
				const calendar = createVeneerCalendar(host, { month: '2027-03' })
				calendar.select(requireValue(CALENDAR_DAYS.same))
				const events = createRecorder<readonly [Event]>()
				for (const name of [VENEER_CALENDAR_EVENTS.select, VENEER_CALENDAR_EVENTS.change])
					host.addEventListener(name, events.handler)
				host.addEventListener(VENEER_CALENDAR_EVENTS.select, (event) =>
					CALENDAR_HANDLERS[String(subject.handler)]?.(calendar, event),
				)
				try {
					expect(calendar.select(requireValue(CALENDAR_DAYS.later))).toBe(false)
					return {
						subject,
						observed: {
							keeps: nameCalendarValue(calendar.value, CALENDAR_DAYS.later),
							reports: events.calls.map(([{ type }]) => type.split('.')[0]).join(' '),
						},
					}
				} finally {
					calendar.destroy()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the view and the focus as calendar.md rules for a command, a key, a press, and a call', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('calendar', calendarMatrix),
			(row) => row.section === 'Views',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			moves: Object.keys(CALENDAR_MOVES),
			month: ['same', 'another'],
		})) {
			const root = render(
				'<button type="button" commandfor="calendar-views" command="--today">Today</button><button type="button" commandfor="calendar-views" command="--next">Next month</button><div id="calendar-views"></div>',
			)
			const button = requireValue(root.querySelector('button'))
			const views = createRecorder<readonly [Event]>()
			const calendar = createVeneerCalendar(
				requireValue(root.querySelector<HTMLElement>('#calendar-views')),
				{ on: { view: views.handler } },
			)
			try {
				button.focus()
				await CALENDAR_MOVES[String(subject.moves)]?.[String(subject.month)]?.(root, calendar)
				const { activeElement } = document
				cases.push({
					subject,
					observed: {
						view: views.calls.map(([{ type }]) => type.split('.')[0]).join(' ') || 'nothing',
						focus: activeElement?.matches('td > [tabindex="0"]')
							? 'the day'
							: root.contains(activeElement)
								? 'the button'
								: 'nowhere',
					},
				})
			} finally {
				calendar.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'calendar-28', 'focus', 'the day'), cases),
		).not.toStrictEqual([])
	})

	it('draws the month and the marks that calendar.md rules with the list on the page and after it left', () => {
		const matrix = filterMatrixRows(
			parseMatrix('calendar', calendarMatrix),
			(row) => row.section === 'Marks',
		)
		const cases = buildMatrixSubjects({
			list: ['kept', 'removed'],
			redraw: Object.keys(CALENDAR_REDRAWS),
		}).map((subject): MatrixCase => {
			const { draw, caption, first } = requireValue(CALENDAR_REDRAWS[String(subject.redraw)])
			const root = render(
				'<ul id="calendar-listed"><li><time datetime="2027-04-01">1 April</time></li></ul><div lang="en" data-vn-calendar-month="2027-03" data-vn-calendar-marks="calendar-listed"></div>',
			)
			const host = requireValue(root.querySelector('div'))
			const calendar = createVeneerCalendar(host)
			try {
				for (const list of subject.list === 'removed' ? root.querySelectorAll('ul') : [])
					list.remove()
				const drawn = attempt(() => draw(calendar))
				const day = host.querySelector('td > :not(.calendar-day-outside) time')
				return {
					subject,
					observed: {
						marks: host.querySelector('.calendar-day-marked') === null ? 'nothing' : 'counted',
						shows:
							drawn.success &&
							host.querySelector('caption')?.textContent === caption &&
							day?.getAttribute('datetime') === first
								? 'target'
								: 'former',
					},
				}
			} finally {
				calendar.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'calendar-37', 'marks', 'counted'), cases),
		).not.toStrictEqual([])
	})

	it('refuses the days calendar.md rules at each limit and in the list of a page', () => {
		const matrix = filterMatrixRows(
			parseMatrix('calendar', calendarMatrix),
			(row) => row.section === 'Refusals',
		)
		const host = document.createElement('div')
		host.setAttribute(ATTRIBUTE_NAMES.veneer.calendar.refuse, '2027-03-10')
		const calendar = createVeneerCalendar(host, {
			month: '2027-03',
			min: '2027-03-05',
			max: '2027-03-20',
		})
		const days = new Map([
			['before', '2027-03-04'],
			['earliest', '2027-03-05'],
			['latest', '2027-03-20'],
			['after', '2027-03-21'],
			['listed', '2027-03-10'],
			['free', '2027-03-12'],
		])
		try {
			const cases = buildMatrixSubjects({ day: [...days.keys()] }).map((subject): MatrixCase => {
				const day = requireValue(days.get(String(subject.day)))
				const answer = calendar.select(day) ? 'takes' : 'refuses'
				expect(findCalendarDay(host, day).getAttribute('aria-disabled')).toBe(
					answer === 'takes' ? null : 'true',
				)
				return { subject, observed: { answer } }
			})
			expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		} finally {
			calendar.destroy()
		}
	})

	it('reports a refused choice as calendar.md rules for a press, a key, a call, bad text, and a prevented select', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('calendar', calendarMatrix),
			(row) => row.section === 'Refusal event',
		)
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({ source: ['press', 'key', 'call'], event: ['refused', 'across'] }),
			{ source: 'bad text', event: 'refused' },
			{ source: 'prevented select', event: 'earlier' },
		]) {
			const host = document.createElement('div')
			document.body.append(host)
			const refusals = createRecorder<readonly [VeneerCalendarEventMap['refuse']]>()
			const calendar = createVeneerCalendar(host, {
				month: '2027-03',
				ranged: true,
				// The day after the refused one is refused too, so a range meets two.
				refuse: (day) => day === CALENDAR_DAYS.refused || day === '2027-03-16',
				on: { refuse: refusals.handler },
			})
			try {
				calendar.select(requireValue(CALENDAR_DAYS.same))
				const day = requireValue(CALENDAR_DAYS[String(subject.event)])
				await requireValue(CALENDAR_SOURCES[String(subject.source)])(calendar, day)
				const days = refusals.calls.map(([{ detail }]) => detail.day)
				cases.push({
					subject,
					observed: {
						refuse:
							days.join(' ') === CALENDAR_DAYS.refused ? 'refuse' : days.join(' ') || 'nothing',
					},
				})
				expect(calendar.value).toStrictEqual({ start: '2027-03-10', end: '2027-03-10' })
			} finally {
				calendar.destroy()
				host.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('shows the step, and reports the events, that wizard.md rules for each press, jump, and show handler', async () => {
		const matrix = parseMatrix('wizard', wizardMatrix)
		const moves: MatrixCase[] = []
		const jumps: MatrixCase[] = []
		const handled: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(WIZARD_PLACES),
			event: ['next', 'back', 'marker', 'submit', 'reset', 'destroy'],
			fields: ['valid', 'refused'],
		})) {
			const root = render(WIZARD_MARKUP)
			const form = requireValue(root.querySelector('form'))
			form.addEventListener('submit', (event) => event.preventDefault())
			const wizard = createVeneerWizard(form)
			try {
				WIZARD_PLACES[String(subject.from)]?.(wizard)
				const field = requireValue(wizard.step.querySelector('input'))
				field.value = subject.fields === 'valid' ? field.value : ''
				const press = form.querySelector<HTMLElement>(
					subject.event === 'marker' ? 'li button' : `[data-press="${subject.event}"]`,
				)
				moves.push({
					subject,
					// A reset moves one task after its event.
					observed: await observeWizard(wizard, () =>
						Promise.all([press === null ? wizard.destroy() : press.click(), waitForDelay(5)]),
					),
				})
			} finally {
				wizard.destroy()
				root.remove()
			}
		}
		for (const subject of buildMatrixSubjects({
			from: ['first'],
			event: ['jump'],
			fields: ['valid', 'refused'],
			way: ['clear', 'open'],
		})) {
			const root = render(WIZARD_MARKUP)
			const form = requireValue(root.querySelector('form'))
			const wizard = createVeneerWizard(form)
			const [first, middle] = form.querySelectorAll('input')
			requireValue(first).value = subject.fields === 'valid' ? 'Answer' : ''
			requireValue(middle).value = subject.way === 'clear' ? 'Answer' : ''
			try {
				jumps.push({
					subject,
					observed: await observeWizard(wizard, () => wizard.show(findWizardStep(form, 'last'))),
				})
			} finally {
				wizard.destroy()
				root.remove()
			}
		}
		for (const subject of buildMatrixSubjects({ handler: Object.keys(WIZARD_HANDLERS) })) {
			const root = render(WIZARD_MARKUP)
			const form = requireValue(root.querySelector('form'))
			const wizard = createVeneerWizard(form)
			try {
				const { to: shows, emits: reports } = await observeWizard(wizard, () => {
					// The handler joins after the recorder, and hears the first proposal alone.
					form.addEventListener(
						VENEER_WIZARD_EVENTS.show,
						(event) => WIZARD_HANDLERS[String(subject.handler)]?.(wizard, event),
						{ once: true },
					)
					wizard.show(findWizardStep(form, 'middle'))
				})
				handled.push({ subject, observed: { shows, reports } })
			} finally {
				wizard.destroy()
				root.remove()
			}
		}
		const kept = filterMatrixRows(matrix, (row) => row.section === 'Moves')
		expect(moves).toHaveLength(48)
		expect([
			...scanMatrixCases(kept, moves),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Jumps'),
				jumps,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Handlers of show'),
				handled,
			),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(kept, 'wizard-4', 'to', 'middle'), moves),
		).not.toStrictEqual([])
	})

	it('moves, or stops at a prevented move, as wizard.md rules for a submit button in and outside the form and a marker without a type', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('wizard', wizardMatrix),
			(row) => row.section === 'Presses',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			press: ['inner', 'outer', 'marker'],
			verdict: ['allowed', 'prevented'],
		})) {
			const root = render(`${WIZARD_MARKUP}<button form="wizard-form">Send</button>`)
			const form = requireValue(root.querySelector('form'))
			form.addEventListener('submit', (event) => event.preventDefault())
			form.querySelector('li button')?.removeAttribute('type')
			const wizard = createVeneerWizard(form)
			try {
				wizard.show(findWizardStep(form, 'middle'))
				for (const name of subject.verdict === 'prevented' ? [VENEER_WIZARD_EVENTS.show] : [])
					form.addEventListener(name, (event) => event.preventDefault())
				const selector = { inner: '[data-press="submit"]', outer: '[form]', marker: 'li button' }[
					String(subject.press)
				]
				const button = requireValue(root.querySelector<HTMLElement>(requireValue(selector)))
				const { emits: answers } = await observeWizard(wizard, () => button.click())
				cases.push({ subject, observed: { answers } })
			} finally {
				wizard.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(6)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('marks a refused field, counts each kind of field, and opens and names each marker, as wizard.md rules', async () => {
		const matrix = parseMatrix('wizard', wizardMatrix)
		const refusals = buildMatrixSubjects({ field: ['bound', 'native'] }).map(
			(subject): MatrixCase => {
				const root = render(WIZARD_MARKUP)
				const form = requireValue(root.querySelector('form'))
				const field = requireValue(form.querySelector('input'))
				const model = createForm({
					fields: [
						{
							name: subject.field === 'bound' ? field.name : 'other',
							control: 'text',
							rule: { required: true },
						},
					],
				})
				const adapter = createVeneerForm(form, { document: model, guarded: false })
				const wizard = createVeneerWizard(form)
				try {
					field.value = ''
					wizard.show(findWizardStep(form, 'middle'))
					expect([wizard.step.name, document.activeElement]).toStrictEqual(['first', field])
					return {
						subject,
						observed: {
							marks: [
								...(field.classList.contains('is-invalid') ? ['the field'] : []),
								...(wizard.step.classList.contains('was-validated') ? ['the step'] : []),
							].join(' '),
						},
					}
				} finally {
					wizard.destroy()
					adapter.destroy()
					model.destroy()
					root.remove()
				}
			},
		)
		const counts: MatrixCase[] = []
		for (const [kind, markup] of WIZARD_KINDS) {
			const root = render(
				`<form><p data-vn-wizard-status></p><fieldset data-vn-wizard-step><legend>Route</legend>${markup}</fieldset><fieldset data-vn-wizard-step><legend>Review</legend></fieldset></form>`,
			)
			const form = requireValue(root.querySelector('form'))
			const comboboxes = [...root.querySelectorAll<HTMLElement>('[data-vn-combobox]')].map((host) =>
				createVeneerCombobox(host),
			)
			for (const { input } of comboboxes) {
				input.focus()
				await userEvent.keyboard('Ri{Escape}{Tab}')
			}
			const wizard = createVeneerWizard(form, {
				describe: ({ refused: count }) => (count === 1 ? 'one' : String(count)),
			})
			try {
				wizard.show(requireValue(form.querySelectorAll('fieldset')[1]))
				counts.push({
					subject: { kind },
					observed: { count: requireValue(form.querySelector('p')).textContent },
				})
			} finally {
				wizard.destroy()
				for (const combobox of comboboxes) combobox.destroy()
				root.remove()
			}
		}
		const root = render(WIZARD_MARKUP)
		const form = requireValue(root.querySelector('form'))
		const wizard = createVeneerWizard(form)
		wizard.show(findWizardStep(form, 'middle'))
		const markers = [...form.querySelectorAll('li')]
		const places = buildMatrixSubjects({ place: ['before', 'at', 'after'] }).map(
			(subject, index): MatrixCase => {
				const marker = requireValue(markers[index])
				return {
					subject,
					observed: {
						button: marker.querySelector('button')?.disabled === true ? 'held' : 'open',
						holds:
							marker.querySelector('.visually-hidden')?.textContent.trim() ??
							(marker.getAttribute('aria-current') === 'step' ? 'current' : 'nothing'),
					},
				}
			},
		)
		wizard.destroy()
		root.remove()
		expect([
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Refusals'),
				refusals,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Counts'),
				counts,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Markers'),
				places,
			),
		]).toStrictEqual([])
	})

	it('asks refuse on each caller, and marks, counts, and focuses returned elements as wizard.md rules', () => {
		const matrix = parseMatrix('wizard', wizardMatrix)
		const failure = new Error('Refuse failed')
		const errors = createRecorder<readonly [ErrorEvent]>()
		const release = recordWindowErrors(window, errors.handler)
		const callers: MatrixCase[] = []
		try {
			for (const subject of buildMatrixSubjects({
				caller: ['next', 'jump', 'submit'],
				page: ['clear', 'foreign', 'part', 'throws'],
			})) {
				const root = render(`${WIZARD_MARKUP}<div data-outside>Outside</div>`)
				const form = requireValue(root.querySelector('form'))
				const outside = requireValue(root.querySelector<HTMLElement>('[data-outside]'))
				const target = findWizardStep(form, subject.caller === 'jump' ? 'middle' : 'first')
				const submits = createRecorder<readonly [Event]>()
				form.addEventListener('submit', (event) => {
					event.preventDefault()
					submits.handler(event)
				})
				const armed = { active: false }
				const wizard = createVeneerWizard(form, {
					refuse: (step) => {
						for (const cause of armed.active && step === target && subject.page === 'throws'
							? [failure]
							: [])
							throw cause
						return armed.active && step === target
							? subject.page === 'foreign'
								? [outside]
								: subject.page === 'part'
									? [requireValue(step.querySelector('input'))]
									: []
							: []
					},
				})
				try {
					for (const dest of subject.caller === 'submit' ? [findWizardStep(form, 'last')] : [])
						wizard.show(dest)
					armed.active = true
					errors.clear()
					const result = attempt(() => requireValue(WIZARD_CALLERS[String(subject.caller)])(wizard))
					callers.push({
						subject,
						observed: {
							lands: wizard.step.name,
							submits: submits.count > 0 ? 'yes' : 'no',
							throws: !result.success || errors.count > 0 ? 'yes' : 'no',
						},
					})
				} finally {
					wizard.destroy()
					root.remove()
				}
			}
		} finally {
			release()
		}
		const returned = buildMatrixSubjects({
			returned: ['control', 'calendar', 'both', 'earlier'],
		}).map((subject): MatrixCase => {
			const root = render(`
				<form>
					<p data-vn-wizard-status></p>
					<fieldset name="first" data-vn-wizard-step>
						<legend>First</legend>
						<div data-vn-calendar data-vn-calendar-month="2027-03"></div>
						<input name="city" aria-label="City" value="Oslo" required>
					</fieldset>
					<fieldset name="second" data-vn-wizard-step><legend>Second</legend></fieldset>
				</form>
			`)
			const form = requireValue(root.querySelector('form'))
			const calHost = requireValue(root.querySelector<HTMLElement>('[data-vn-calendar]'))
			const field = requireValue(form.querySelector('input'))
			const calendar = createVeneerCalendar(calHost)
			const counts: Readonly<Record<number, string>> = { 1: 'one', 2: 'two' }
			const picks: Readonly<Record<string, readonly HTMLElement[]>> = {
				control: [field],
				calendar: [calHost],
				both: [field],
				earlier: [calHost],
			}
			const wizard = createVeneerWizard(form, {
				describe: ({ refused: count }) => counts[count] ?? String(count),
				refuse: () => picks[String(subject.returned)] ?? [],
			})
			try {
				field.value = subject.returned === 'both' || subject.returned === 'earlier' ? '' : 'Oslo'
				wizard.show(findWizardStep(form, 'second'))
				const marks = [
					...(field.classList.contains('is-invalid') ? ['the field'] : []),
					...(wizard.step.classList.contains('was-validated') ? ['the step'] : []),
				]
				return {
					subject,
					observed: {
						tally: requireValue(form.querySelector('p')).textContent,
						paints: marks.length === 2 ? 'both' : (marks[0] ?? 'nothing'),
						focus:
							document.activeElement === findCalendarDay(calHost, '2027-03-01')
								? 'its day'
								: document.activeElement === field
									? 'the element'
									: 'other',
					},
				}
			} finally {
				wizard.destroy()
				calendar.destroy()
				root.remove()
			}
		})
		expect([
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Page refusals'),
				callers,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Returned elements'),
				returned,
			),
		]).toStrictEqual([])
	})

	it('plays, loads, and reports what player.md rules for each command, from each track, playing and paused', async () => {
		const kept = filterMatrixRows(
			parseMatrix('player', playerMatrix),
			(row) => row.section === 'Commands',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			command: ['play', 'mute', 'previous', 'next'],
			from: ['playing', 'paused'],
			track: ['first', 'middle', 'last'],
		})) {
			const root = render(PLAYER_MARKUP)
			const host = requireValue(root.querySelector('section'))
			const link = requireValue(
				host.querySelector<HTMLAnchorElement>(`[data-name="${subject.track}"]`),
			)
			requireValue(host.querySelector('audio')).src = link.href
			const player = createVeneerPlayer(host)
			try {
				// A person has pressed the page, so the browser lets the sound start.
				await userEvent.click(requireValue(root.querySelector('[data-outside]')))
				await observePlayer(player, () => (subject.from === 'playing' ? player.play() : undefined))
				cases.push({
					subject,
					observed: await observePlayer(player, () =>
						host.querySelector<HTMLElement>(`[command="--${subject.command}"]`)?.click(),
					),
				})
			} finally {
				player.pause()
				player.destroy()
				root.remove()
			}
		}
		expect(cases).toHaveLength(24)
		expect(scanMatrixCases(kept, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(kept, 'player-13', 'plays', 'yes'), cases),
		).not.toStrictEqual([])
	}, 60_000)

	it('takes the keys, and draws the captions, that player.md rules for each focus and each track', async () => {
		const matrix = parseMatrix('player', playerMatrix)
		const keys: MatrixCase[] = []
		const captions: MatrixCase[] = []
		const root = render(PLAYER_MARKUP)
		const player = createVeneerPlayer(requireValue(root.querySelector('section')))
		const { media } = player
		media.src = buildSilence(20)
		await waitForCondition('the file loads', () => media.readyState > 0)
		// A person has pressed the page, so the browser lets the sound start; at no speed, a key alone moves the time.
		await userEvent.click(requireValue(root.querySelector('[data-outside]')))
		media.playbackRate = 0
		for (const { from, ...subject } of buildMatrixSubjects({
			target: Object.keys(PLAYER_TARGETS),
			key: Object.keys(PLAYER_KEYS),
			from: ['playing', 'paused'],
		})) {
			media.pause()
			await (from === 'playing' ? media.play() : undefined)
			media.currentTime = 10
			media.volume = 0.5
			requireValue(root.querySelector(PLAYER_TARGETS[String(subject.target)] ?? '')).dispatchEvent(
				new KeyboardEvent('keydown', {
					bubbles: true,
					cancelable: true,
					...PLAYER_KEYS[String(subject.key)],
				}),
			)
			keys.push({
				subject,
				observed: {
					does:
						player.active !== (from === 'playing')
							? 'toggles'
							: (PLAYER_CHANGES[`${media.currentTime} ${media.volume}`] ?? 'other'),
				},
			})
		}
		player.destroy()
		root.remove()
		for (const subject of buildMatrixSubjects({
			text: Object.keys(PLAYER_TEXTS),
			part: ['yes', 'no'],
		})) {
			const host = render(
				`<section id="player-host"><audio></audio><p ${subject.part === 'yes' ? 'data-vn-player-captions' : ''}></p><button commandfor="player-host" command="--captions">Captions</button></section>`,
			)
			const audio = requireValue(host.querySelector('audio'))
			const button = requireValue(host.querySelector('button'))
			for (const mode of requireValue(PLAYER_TEXTS[String(subject.text)]))
				audio.addTextTrack('captions').mode = mode
			const captioned = createVeneerPlayer(requireValue(host.querySelector('section')))
			captions.push({
				subject,
				observed: {
					mode: [...audio.textTracks].at(-1)?.mode ?? 'absent',
					button:
						button.ariaDisabled === 'true' ? 'held' : button.ariaPressed === 'true' ? 'on' : 'off',
				},
			})
			captioned.destroy()
			host.remove()
		}
		expect([
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Keys'),
				keys,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Captions'),
				captions,
			),
		]).toStrictEqual([])
	})

	it('gives way to another sound, and offers a small window, where player.md rules', async () => {
		const matrix = parseMatrix('player', playerMatrix)
		const starts: MatrixCase[] = []
		const windows: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			exclusive: ['yes', 'no'],
			starts: ['another player', 'an audio element', 'a video element'],
		})) {
			const root = render(
				`<section ${subject.exclusive === 'yes' ? 'data-vn-player-exclusive' : ''}><audio src="${buildSilence(20)}"></audio></section><section><audio src="${buildSilence(21)}"></audio></section><audio src="${buildSilence(22)}"></audio><video src="${buildSilence(23)}"></video><button>Press</button>`,
			)
			const [host, other] = root.querySelectorAll('section')
			const player = createVeneerPlayer(requireValue(host))
			const second = createVeneerPlayer(requireValue(other))
			const others: Readonly<Record<string, Pick<HTMLMediaElement, 'play'>>> = {
				'another player': second,
				'an audio element': requireValue(root.querySelector<HTMLAudioElement>('section ~ audio')),
				'a video element': requireValue(root.querySelector('video')),
			}
			try {
				await userEvent.click(requireValue(root.querySelector('button')))
				await player.play()
				await requireValue(others[String(subject.starts)]).play()
				await waitForDelay(50)
				starts.push({ subject, observed: { keeps: player.active ? 'yes' : 'no' } })
			} finally {
				player.pause()
				second.pause()
				player.destroy()
				second.destroy()
				root.remove()
			}
		}
		for (const subject of buildMatrixSubjects({
			host: Object.keys(POPOUT_HOSTS),
			page: ['alone', 'framed'],
		})) {
			const markup = `${POPOUT_HOSTS[String(subject.host)]}<button commandfor="popout-host" command="--popout">Small window</button>`
			const root = subject.page === 'alone' ? renderAlone(markup).root : render(markup)
			const popout = createVeneerPopout(
				requireValue(root.querySelector<HTMLElement>('#popout-host')),
			)
			windows.push({
				subject,
				observed: { offers: root.querySelector('button')?.hidden === false ? 'shown' : 'hidden' },
			})
			popout.destroy()
			root.remove()
		}
		expect([
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Exclusive'),
				starts,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Small windows'),
				windows,
			),
		]).toStrictEqual([])
	})

	it('resolves the promise of each platform engine that the browser refuses and reports the refusal in its event', async () => {
		const frame = document.createElement('iframe')
		frame.allow = "clipboard-write 'none'; fullscreen 'none'; screen-wake-lock 'none'"
		frame.srcdoc = '<section>Dispatch note</section>'
		const loaded = waitForEvent<readonly [Event]>((listener) => {
			frame.addEventListener('load', listener)
			return () => frame.removeEventListener('load', listener)
		}, 'the refused frame loads')
		document.body.append(frame)
		await loaded
		const host = requireValue(frame.contentDocument?.querySelector('section'))
		const refusals: unknown[] = []
		const copier = createVeneerCopier(host, {
			on: { result: ({ detail }) => refusals.push(['copier', detail.error?.name]) },
		})
		const fullscreen = createVeneerFullscreen(host, {
			on: {
				error: ({ detail }) =>
					refusals.push(['fullscreen', Reflect.get(Object(detail.error), 'name')]),
			},
		})
		const wake = createVeneerWake(host, {
			on: {
				error: ({ detail }) => refusals.push(['wake', Reflect.get(Object(detail.error), 'name')]),
			},
		})
		try {
			for (const settled of [copier.copy(), fullscreen.enter(), wake.acquire()])
				await expect(settled).resolves.toBeUndefined()
			expect(refusals.toSorted()).toStrictEqual([
				['copier', 'NotAllowedError'],
				['fullscreen', 'TypeError'],
				['wake', 'NotAllowedError'],
			])
		} finally {
			copier.destroy()
			fullscreen.destroy()
			wake.destroy()
			frame.remove()
		}
	})

	it('paints the command button of each engine that states itself as pressed.md rules', async () => {
		const matrix = parseMatrix('pressed', pressedMatrix)
		const clip = await recordClip()
		const cases: MatrixCase[] = []
		const buttons = buildMatrixSubjects({
			role: ['absent', 'button', 'option'],
			authored: [true, false],
		})
		for (const [engine, [command, markup, create]] of Object.entries(PRESSED_ENGINES)) {
			const press = render('<p>Yard</p>')
			const content = `${markup}${buttons
				.map(
					({ role, authored }) =>
						`<button type="button" commandfor="pressed-host" command="${command}" class="btn btn-secondary${authored === true ? ' active' : ''}" ${role === 'absent' ? '' : `role="${role}"`}>Turn</button>`,
				)
				.join('')}`
			// The browser moves an element that is no video from a page that stands in no frame alone.
			const root = engine === 'window' ? renderAlone(content).root : render(content)
			const [first, ...others] = root.querySelectorAll('button')
			for (const video of root.querySelectorAll('video')) {
				video.src = clip
				await waitForCondition('the clip loads', () => video.readyState > 0)
			}
			const authored = root.cloneNode(true)
			const [component, turn] = create(
				requireValue(root.querySelector<HTMLElement>('#pressed-host')),
			)
			try {
				for (const phase of ['pressed', 'released', 'pressed', 'destroyed']) {
					// A person has pressed the page, so the browser lets the engine turn on.
					for (const page of phase === 'pressed' ? press.querySelectorAll('p') : [])
						await userEvent.click(page)
					await (phase === 'destroyed' ? component.destroy() : turn())
					await waitForCondition(
						`the ${engine} button is ${phase}`,
						() => first?.ariaPressed === (PRESSED_PHASES[phase] ?? null),
					)
					for (const [index, button] of [requireValue(first), ...others].entries())
						cases.push({
							subject: { engine, phase, ...buttons[index] },
							observed: {
								pressed:
									button.ariaPressed === null
										? 'absent'
										: button.ariaPressed === 'true'
											? 'on'
											: 'off',
								active: button.classList.contains('active') ? 'worn' : 'bare',
							},
						})
				}
				expect(root.isEqualNode(authored)).toBe(true)
			} finally {
				component.destroy()
				await document.fullscreenElement?.ownerDocument.exitFullscreen()
				await document.pictureInPictureElement?.ownerDocument.exitPictureInPicture()
				root.remove()
				press.remove()
			}
		}
		URL.revokeObjectURL(clip)
		expect(cases).toHaveLength(144)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	}, 60_000)

	it('leaves the label confirm.md rules when a handler destroys the confirmation', () => {
		const matrix = filterMatrixRows(
			parseMatrix('confirm', confirmMatrix),
			(row) => row.section === 'Destroy inside a handler',
		)
		const cases = buildMatrixSubjects({ during: Object.keys(CONFIRM_HOOKS) }).map(
			(subject): MatrixCase => {
				const button = build('button', { text: 'Remove' })
				document.body.append(button)
				const { name, presses } = requireValue(CONFIRM_HOOKS[String(subject.during)])
				const clicks = createRecorder<readonly [Event]>()
				const confirm = createVeneerConfirm(button, {
					duration: 0,
					when: (host) => host.dispatchEvent(new Event('when')),
					describe: (host) => (host.dispatchEvent(new Event('describe')) ? 'Confirm' : 'Wait'),
				})
				button.addEventListener('click', clicks.handler)
				button.addEventListener(name, () => confirm.destroy(), { once: true })
				try {
					for (const press of Array.from({ length: presses }, () => CONFIRM_STEPS.press))
						press?.(confirm)
					expect(confirm.destroyed).toBe(true)
					return {
						subject,
						observed: {
							leaves:
								button.textContent === 'Remove' && !button.hasAttribute('data-vn-armed')
									? 'resting'
									: 'armed',
							press: clicks.count > 0 ? 'acts' : 'held',
						},
					}
				} finally {
					confirm.destroy()
					button.remove()
				}
			},
		)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the context menu between the states menu.md rules for every event', () => {
		const matrix = filterMatrixRows(
			parseMatrix('menu', menuMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases = buildMatrixSubjects({
			from: Object.keys(MENU_STATES),
			event: Object.keys(MENU_STEPS),
			verdict: ['allowed', 'vetoed'],
		}).map((subject): MatrixCase => {
			const root = render(MENU_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown-toggle'))
			const item = requireValue(root.querySelector<HTMLElement>('.dropdown-item'))
			const card = requireValue(root.querySelector<HTMLElement>('#menu-card'))
			const page = requireValue(root.querySelector<HTMLElement>('[data-page]'))
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
			})
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			try {
				page.focus()
				for (const step of requireValue(MENU_STATES[String(subject.from)]))
					requireValue(MENU_STEPS[step])(menu, card)
				for (const vetoed of subject.verdict === 'vetoed' ? [toggle] : [])
					vetoed.addEventListener('show.bs.dropdown', (event) => event.preventDefault())
				requireValue(MENU_STEPS[String(subject.event)])(menu, card)
				const visible = menu.dropdown.isShown()
				// An open menu shows its origin by where a close returns focus; a closed one, by where a
				// focus on the toggle lands.
				for (const probe of visible ? [item] : [page, toggle]) probe.focus()
				menu.dropdown.hide()
				const returned = document.activeElement === card
				return {
					subject,
					observed: {
						to: requireValue(
							[
								{ name: 'destroyed', held: menu.destroyed },
								{ name: 'session', held: visible && returned },
								{ name: 'plain', held: visible },
								{ name: 'armed', held: returned },
								{ name: 'idle', held: true },
							].find(({ held }) => held),
						).name,
					},
				}
			} finally {
				scope.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each context menu request as menu.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('menu', menuMatrix),
			(row) => row.section === 'Requests',
		)
		const cases = buildMatrixSubjects({
			input: ['secondary', 'key'],
			menu: ['closed', 'open'],
			toggle: ['enabled', 'disabled'],
			verdict: ['allowed', 'vetoed'],
			items: [true, false],
		}).map((subject): MatrixCase => {
			const root = render(MENU_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown-toggle'))
			const item = requireValue(root.querySelector<HTMLButtonElement>('.dropdown-item'))
			const card = requireValue(root.querySelector<HTMLElement>('#menu-card'))
			const page = requireValue(root.querySelector<HTMLElement>('[data-page]'))
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
			})
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			const event = new PointerEvent('contextmenu', {
				bubbles: true,
				cancelable: true,
				button: subject.input === 'key' ? -1 : 2,
			})
			try {
				item.disabled = subject.items === false
				for (const { dropdown } of subject.menu === 'open' ? [menu] : []) dropdown.show()
				page.focus()
				toggle.classList.toggle('disabled', subject.toggle === 'disabled')
				for (const vetoed of subject.verdict === 'vetoed' ? [toggle] : [])
					vetoed.addEventListener('show.bs.dropdown', (request) => request.preventDefault())
				card.dispatchEvent(event)
				return {
					subject,
					observed: {
						native: event.defaultPrevented ? 'prevented' : 'kept',
						focus:
							[
								{ name: 'kept', element: page },
								{ name: 'item', element: item },
								{ name: 'toggle', element: toggle },
							].find(({ element }) => element === document.activeElement)?.name ?? 'another',
					},
				}
			} finally {
				scope.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('returns context menu focus to the origin menu.md rules', () => {
		const matrix = filterMatrixRows(
			parseMatrix('menu', menuMatrix),
			(row) => row.section === 'Origins',
		)
		const cases = buildMatrixSubjects({
			focused: ['control', 'owned', 'elsewhere'],
			session: [true, false],
		}).map((subject): MatrixCase => {
			const root = render(MENU_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown-toggle'))
			const item = requireValue(root.querySelector<HTMLElement>('.dropdown-item'))
			const within = requireValue(root.querySelector<HTMLElement>('[data-within]'))
			const early = requireValue(root.querySelector<HTMLElement>('[data-early]'))
			const share = requireValue(root.querySelector<HTMLElement>('[data-share]'))
			toggle.removeAttribute('data-vn-targets')
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin({ targets: [within] })],
			})
			const menu = requireValue(
				new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
			)
			try {
				for (const earlier of subject.session === true ? [early] : []) {
					earlier.focus()
					requireValue(MENU_STEPS.invoke)(menu, within)
				}
				const seat = {
					control: share,
					owned: menu.dropdown.isShown() ? item : toggle,
					elsewhere: root.querySelector<HTMLElement>('[data-page]'),
				}[String(subject.focused)]
				seat?.focus()
				expect(document.activeElement).toBe(seat)
				requireValue(MENU_STEPS.invoke)(menu, within)
				item.focus()
				menu.dropdown.hide()
				return {
					subject,
					observed: {
						returns:
							[
								{ name: 'control', element: share },
								{ name: 'earlier', element: early },
								{ name: 'target', element: within },
							].find(({ element }) => element === document.activeElement)?.name ?? 'another',
					},
				}
			} finally {
				scope.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('lands focus where menu.md rules after every context menu close', () => {
		const matrix = filterMatrixRows(
			parseMatrix('menu', menuMatrix),
			(row) => row.section === 'Closes',
		)
		const cases = buildMatrixSubjects({
			by: Object.keys(MENU_CLOSES),
			guard: ['nothing', 'composing', 'prevented'],
			seat: ['menu', 'toggle'],
			origin: ['live', 'lost'],
		})
			.filter(({ by, guard }) => by === 'escape' || guard === 'nothing')
			.map((subject): MatrixCase => {
				const root = render(MENU_MARKUP)
				const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown-toggle'))
				const item = requireValue(root.querySelector<HTMLElement>('.dropdown-item'))
				const card = requireValue(root.querySelector<HTMLElement>('#menu-card'))
				const share = requireValue(root.querySelector<HTMLElement>('[data-share]'))
				const page = requireValue(root.querySelector<HTMLElement>('[data-page]'))
				const stop = new AbortController()
				for (const target of subject.guard === 'prevented' ? [window] : [])
					target.addEventListener('keydown', (event) => event.preventDefault(), {
						capture: true,
						signal: stop.signal,
					})
				const scope = createVeneer(root, {
					plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
				})
				const menu = requireValue(
					new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
				)
				try {
					share.focus()
					requireValue(MENU_STEPS.invoke)(menu, card)
					for (const lost of subject.origin === 'lost' ? [share] : []) lost.remove()
					for (const seat of [subject.seat === 'menu' ? item : toggle]) seat.focus()
					requireValue(MENU_CLOSES[String(subject.by)])(
						menu,
						page,
						KEY_GUARDS[String(subject.guard)] ?? {},
					)
					return {
						subject,
						observed: {
							lands:
								[
									{
										name: 'kept',
										element: menu.dropdown.isShown() ? document.activeElement : null,
									},
									{ name: 'origin', element: share },
									{ name: 'toggle', element: toggle },
									{ name: 'page', element: page },
								].find(({ element }) => element === document.activeElement)?.name ?? 'another',
						},
					}
				} finally {
					stop.abort()
					scope.destroy()
					root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('opens the context menu against what menu.md rules for every request', () => {
		const matrix = filterMatrixRows(
			parseMatrix('menu', menuMatrix),
			(row) => row.section === 'Placement',
		)
		const cases = buildMatrixSubjects({
			pointer: [true, false],
			input: ['secondary', 'key', 'press'],
			menu: ['closed', 'open'],
		})
			.filter(({ input, menu }) => input !== 'press' || menu === 'closed')
			.map((subject): MatrixCase => {
				const root = render(MENU_MARKUP)
				const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown-toggle'))
				const card = requireValue(root.querySelector<HTMLElement>('#menu-card'))
				root.style.cssText = 'position:fixed;inset:20px auto auto 20px'
				card.style.cssText = 'margin-top:200px'
				const scope = createVeneer(root, {
					plugins: [
						...createBootstrapPlugins(),
						createVeneerMenuPlugin({ detached: subject.pointer === true }),
					],
				})
				const menu = requireValue(
					new VeneerRegistry(document).component(createVeneerMenuPlugin(), toggle),
				)
				try {
					for (const { dropdown } of subject.menu === 'open' ? [menu] : []) dropdown.show()
					for (const target of subject.input === 'press' ? [toggle] : []) target.click()
					for (const target of subject.input === 'press' ? [] : [card])
						target.dispatchEvent(
							createPointerEvent('contextmenu', {
								bubbles: true,
								cancelable: true,
								button: subject.input === 'key' ? -1 : 2,
								clientX: 120,
								clientY: 400,
							}),
						)
					const box = requireValue(menu.dropdown.menu).getBoundingClientRect()
					return {
						subject,
						observed: {
							at:
								[
									{ name: 'toggle', top: toggle.getBoundingClientRect().bottom, left: 20 },
									{ name: 'origin', top: card.getBoundingClientRect().bottom, left: 20 },
									{ name: 'pointer', top: 400, left: 120 },
								].find(
									({ top, left }) => Math.abs(box.top - top) < 4 && Math.abs(box.left - left) < 4,
								)?.name ?? `another ${box.left} ${box.top}`,
						},
					}
				} finally {
					scope.destroy()
					root.remove()
				}
			})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('leaves the open menu as menu.md rules on the teardown of the context menu', () => {
		const matrix = filterMatrixRows(
			parseMatrix('menu', menuMatrix),
			(row) => row.section === 'Teardown',
		)
		const cases = buildMatrixSubjects({
			dropdown: ['constructed', 'borrowed', 'replacement'],
			menu: ['open'],
		}).map((subject): MatrixCase => {
			const root = render(MENU_MARKUP)
			const toggle = requireValue(root.querySelector<HTMLElement>('.dropdown-toggle'))
			const list = requireValue(root.querySelector<HTMLElement>('.dropdown-menu'))
			const borrowed = subject.dropdown === 'borrowed' ? createBootstrapDropdown(toggle) : undefined
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerMenuPlugin()],
			})
			const registry = new VeneerRegistry(document)
			const menu = requireValue(registry.component(createVeneerMenuPlugin(), toggle))
			try {
				expect(menu.dropdown === borrowed).toBe(subject.dropdown === 'borrowed')
				menu.dropdown.show()
				for (const target of subject.dropdown === 'replacement' ? [toggle] : [])
					createBootstrapDropdown(target, { returnFocus: true })
				expect(menu.dropdown.isDisposed()).toBe(subject.dropdown === 'replacement')
				expect(list.classList.contains('show')).toBe(true)
				requireValue(MENU_STEPS.destroy)(menu, toggle)
				const shown = list.classList.contains('show')
				const expanded = toggle.getAttribute('aria-expanded') === 'true'
				return {
					subject,
					observed: {
						leaves: requireValue(
							[
								{ name: 'open', held: shown && expanded },
								{ name: 'closed', held: !shown && !expanded },
								{ name: 'mixed', held: true },
							].find(({ held }) => held),
						).name,
					},
				}
			} finally {
				registry.component(createBootstrapDropdownPlugin(), toggle)?.dispose()
				scope.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves the resizer between the states resizer.md rules for every event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('resizer', resizerMatrix),
			(row) => row.section === 'Lifecycle transitions',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			from: Object.keys(RESIZER_STATES),
			event: [
				...['resize', 'clear', 'arrow', 'home', 'enter', 'double', 'press', 'drag'],
				...['release', 'escape', 'cancel', 'lost', 'blur', 'viewport', 'disable', 'destroy'],
			],
			origin: ['authored', 'held'],
		}).filter(({ from, origin }) => origin === 'authored' || from === 'grabbed')) {
			const { host, table, separators } = renderResizerFixture()
			const separator = requireValue(separators[1])
			const resizer = createVeneerResizer(table)
			try {
				for (const step of [subject.origin, subject.from].flatMap(
					(state) => RESIZER_STATES[String(state)] ?? [],
				))
					await requireValue(RESIZER_CALLS[step])(resizer, separator)
				expect(resizer.captured).toBe(subject.from === 'grabbed')
				await requireValue(RESIZER_CALLS[String(subject.event)])(resizer, separator)
				await waitForDelay(0)
				cases.push({
					subject,
					observed: {
						to: requireValue(
							[
								{ name: 'destroyed', held: resizer.destroyed },
								{ name: 'grabbed', held: resizer.captured },
								{ name: 'authored', held: resizer.sizes === undefined },
								{ name: 'held', held: true },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('restores and reports each resizer gesture ending as resizer.md rules', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('resizer', resizerMatrix),
			(row) => row.section === 'Gesture endings',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			origin: ['authored', 'held'],
			moved: [true, false],
			ending: [
				...['release', 'disabled', 'escape', 'cancel', 'lost'],
				...['blur', 'viewport', 'disconnect', 'separator', 'destroy'],
			],
		})) {
			const { host, table, separators } = renderResizerFixture()
			const separator = requireValue(separators[1])
			const changes = createRecorder<readonly [CustomEvent<{ readonly by: string }>]>()
			const ends = createRecorder<readonly [CustomEvent<{ readonly aborted: boolean }>]>()
			const resizer = createVeneerResizer(table, {
				on: { change: changes.handler, end: ends.handler },
			})
			try {
				for (const step of requireValue(RESIZER_STATES[String(subject.origin)]))
					await requireValue(RESIZER_CALLS[step])(resizer, separator)
				const origin = resizer.sizes
				await requireValue(RESIZER_CALLS.press)(resizer, separator)
				for (const step of subject.moved === true ? ['drag'] : []) {
					await requireValue(RESIZER_CALLS[step])(resizer, separator)
					await waitForCondition('the gesture changes the widths', () => resizer.sizes !== origin)
				}
				const before = resizer.sizes
				changes.clear()
				await requireValue(RESIZER_CALLS[String(subject.ending)])(resizer, separator)
				await waitForCondition('the gesture ends', () => !resizer.captured)
				cases.push({
					subject,
					observed: {
						sizes:
							[
								{ name: 'kept', sizes: before },
								{ name: 'origin', sizes: origin },
							].find(({ sizes }) => sizes === resizer.sizes)?.name ?? 'another',
						restore: changes.calls.some(([{ detail }]) => detail.by === 'restore')
							? 'sent'
							: 'nothing',
						end:
							ends.calls
								.map(([{ detail }]) => (detail.aborted ? 'aborted' : 'committed'))
								.join('|') || 'nothing',
					},
				})
			} finally {
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves a resizer edge along the travel resizer.md rules at every column', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('resizer', resizerMatrix),
			(row) => row.section === 'Gesture travel',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			column: [0, 1, 2],
			origin: ['authored', 'held'],
			travel: Object.keys(RESIZER_TRAVEL),
		})) {
			const { host, table, cells, separators } = renderResizerFixture()
			const column = Number(subject.column)
			const separator = requireValue(separators[column])
			const cell = requireValue(cells[column])
			const moves = createRecorder<readonly [Event]>()
			const changes = createRecorder<readonly [Event]>()
			const resizer = createVeneerResizer(table, { on: { change: changes.handler } })
			try {
				for (const step of requireValue(RESIZER_STATES[String(subject.origin)]))
					await requireValue(RESIZER_CALLS[step])(resizer, separator)
				changes.clear()
				const width = cell.getBoundingClientRect().width
				const [x, y] = requireValue(RESIZER_TRAVEL[String(subject.travel)])
				await requireValue(RESIZER_CALLS.press)(resizer, separator)
				const point = readProtocolPoint(separator, { x: 12, y: 12 })
				separator.addEventListener('pointermove', moves.handler)
				await dragMouse({ x: point.x + x, y: point.y + y })
				await waitForCondition('the separator reads the move', () => moves.count > 0)
				cases.push({
					subject,
					observed: {
						edge:
							changes.count === 0
								? 'kept'
								: cell.getBoundingClientRect().width > width
									? 'forward'
									: 'backward',
					},
				})
			} finally {
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('steps a resizer column as resizer.md rules at every column, direction, and bound', () => {
		const matrix = filterMatrixRows(
			parseMatrix('resizer', resizerMatrix),
			(row) => row.section === 'Steps',
		)
		const cases = buildMatrixSubjects({
			column: [0, 1, 2],
			direction: ['ltr', 'rtl'],
			key: ['ArrowLeft', 'ArrowRight', 'Home', 'End'],
			room: Object.keys(RESIZER_ROOMS),
		}).map((subject): MatrixCase => {
			const { host, table, cells, separators } = renderResizerFixture()
			host.dir = String(subject.direction)
			const column = Number(subject.column)
			const cell = requireValue(cells[column])
			const changes = createRecorder<readonly [Event]>()
			const resizer = createVeneerResizer(table, { on: { change: changes.handler } })
			try {
				for (const size of requireValue(RESIZER_ROOMS[String(subject.room)]))
					expect(resizer.resize(column, size)).toBe(true)
				changes.clear()
				const width = cell.getBoundingClientRect().width
				requireValue(separators[column]).dispatchEvent(
					createKeyboardEvent('keydown', { key: String(subject.key) }),
				)
				return {
					subject,
					observed: {
						column:
							changes.count === 0
								? 'kept'
								: cell.getBoundingClientRect().width > width
									? 'grows'
									: 'shrinks',
					},
				}
			} finally {
				resizer.destroy()
				host.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers each resizer request as resizer.md rules under every fault', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('resizer', resizerMatrix),
			(row) => row.section === 'Requests',
		)
		const keys = ['arrow', 'home', 'enter']
		const cases: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({
				door: ['resize', 'clear', 'double', ...keys],
				fault: ['nothing', 'host', 'separator', 'hidden', 'vetoed', 'reentrant', 'same'],
			}),
			...buildMatrixSubjects({
				door: keys,
				fault: ['shift', 'control', 'meta', 'alt', 'composing', 'prevented'],
			}),
			...buildMatrixSubjects({
				door: ['press'],
				fault: ['nothing', 'host', 'separator', 'vetoed', 'secondary'],
			}),
		]) {
			const { host, table, separators } = renderResizerFixture()
			const separator = requireValue(separators[1])
			const resizer = createVeneerResizer(table)
			const stop = new AbortController()
			const fault = String(subject.fault)
			const door = String(subject.door)
			const request = requireValue(RESIZER_CALLS[fault === 'secondary' ? fault : door])
			const { signal } = stop
			const events = createRecorder<readonly [Event]>()
			const answers: boolean[] = []
			try {
				for (const size of RESIZER_READY[`${door}/${fault}`] ?? RESIZER_READY[door] ?? [])
					expect(resizer.resize(1, size)).toBe(true)
				const before = resizer.sizes
				RESIZER_FAULTS[fault]?.(table, separator, signal)
				for (const name of ['keydown', 'pointerdown'])
					window.addEventListener(name, events.handler, { signal })
				for (const inner of fault === 'reentrant' ? [request] : []) {
					table.addEventListener(
						VENEER_RESIZER_EVENTS.resize,
						() => {
							void inner(resizer, separator)
							answers.push(resizer.sizes !== before)
						},
						{ once: true },
					)
					expect(resizer.resize(1, 23)).toBe(true)
				}
				for (const outer of fault === 'reentrant' ? [] : [request]) {
					await outer(resizer, separator, KEY_GUARDS[fault])
					answers.push(resizer.sizes !== before || resizer.captured)
				}
				cases.push({
					subject,
					observed: {
						answer: requireValue(answers[0]) ? 'accepted' : 'refused',
						...Object.fromEntries(
							events.calls.map(([event]) => [
								'default',
								event.defaultPrevented ? 'prevented' : 'kept',
							]),
						),
					},
				})
			} finally {
				stop.abort()
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('ends a resizer gesture on Escape as resizer.md rules under every guard', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('resizer', resizerMatrix),
			(row) => row.section === 'Escape',
		)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			door: ['escape'],
			guard: ['nothing', 'composing', 'prevented'],
		})) {
			const { host, table, separators } = renderResizerFixture()
			const separator = requireValue(separators[1])
			const resizer = createVeneerResizer(table)
			const stop = new AbortController()
			const event = createKeyboardEvent('keydown', {
				key: 'Escape',
				...KEY_GUARDS[String(subject.guard)],
			})
			try {
				await requireValue(RESIZER_CALLS.press)(resizer, separator)
				await waitForCondition('the press starts a gesture', () => resizer.captured)
				RESIZER_FAULTS[String(subject.guard)]?.(table, separator, stop.signal)
				separator.dispatchEvent(event)
				cases.push({
					subject,
					observed: {
						gesture: resizer.captured ? 'continues' : 'ends',
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				})
			} finally {
				stop.abort()
				resizer.destroy()
				host.remove()
				await releaseNativeDrag()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers every tree key as tree.md rules on each row and at both ends', () => {
		const matrix = parseMatrix('tree', treeMatrix)
		const registry = new VeneerRegistry(document)
		const keys = buildMatrixSubjects({
			key: ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft', '*', 'Enter'],
			dir: ['ltr', 'rtl'],
			row: Object.keys(TREE_ROWS),
			disabled: [true, false],
		}).map((subject): MatrixCase => {
			const root = render(TREE_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			host.dir = String(subject.dir)
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			const { name, ...near } = requireValue(TREE_ROWS[String(subject.row)])
			const node = requireValue(rows.find((row) => row.textContent === name))
			const branch = requireValue(rows[4])
			const clicks = createRecorder<readonly [Event]>()
			const event = createKeyboardEvent('keydown', { key: String(subject.key) })
			node.addEventListener('click', clicks.handler)
			try {
				for (const open of subject.row === 'open' ? [branch] : []) tree.expand(open)
				expect(tree.activate(node)).toBe(true)
				node.setAttribute('aria-disabled', String(subject.disabled))
				const before = branch.getAttribute('aria-expanded')
				node.dispatchEvent(event)
				const after = branch.getAttribute('aria-expanded')
				const moved = Object.entries({ ...near, ...TREE_ENDS }).find(
					([, text]) =>
						document.activeElement !== node && document.activeElement?.textContent === text,
				)
				expect(tree.current).toBe(document.activeElement)
				expect(clicks.count).toBe(subject.key === 'Enter' && subject.disabled === false ? 1 : 0)
				return {
					subject,
					observed: {
						act: requireValue(
							[
								{ name: moved?.[0], held: moved !== undefined },
								{ name: 'expands', held: before === 'false' && after === 'true' },
								{ name: 'collapses', held: before === 'true' && after === 'false' },
								{ name: 'clicks', held: clicks.count > 0 },
								{ name: 'nothing', held: true },
							].find(({ held }) => held)?.name,
						),
						default: event.defaultPrevented ? 'prevented' : 'kept',
					},
				}
			} finally {
				tree.destroy()
				root.remove()
			}
		})
		const ends = buildMatrixSubjects({
			place: ['first', 'last'],
			key: ['ArrowUp', 'ArrowDown', 'Home', 'End', 'ArrowLeft'],
		})
			.filter(({ place, key }) => place === 'first' || key !== 'ArrowLeft')
			.map((subject): MatrixCase => {
				const root = render(TREE_MARKUP)
				const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
				const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
				const tree = new VeneerTree(
					host,
					registry.context(createVeneerTreePlugin()),
					registry.context(createVeneerDragPlugin()),
				)
				const node = requireValue(
					rows.find((row) => row.textContent === TREE_ENDS[String(subject.place)]),
				)
				try {
					expect(tree.activate(node)).toBe(true)
					node.dispatchEvent(createKeyboardEvent('keydown', { key: String(subject.key) }))
					return {
						subject,
						observed: { focus: document.activeElement === node ? 'kept' : 'moves' },
					}
				} finally {
					tree.destroy()
					root.remove()
				}
			})
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Row keys'),
				keys,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Row ends'),
				ends,
			),
		).toStrictEqual([])
	})

	it('guards the tree keys as tree.md rules under every held key', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tree', treeMatrix),
			(row) => row.section === 'Key guards',
		)
		const registry = new VeneerRegistry(document)
		const cases = buildMatrixSubjects({
			held: ['nothing', 'shift', 'control', 'alt', 'meta', 'composing', 'prevented'],
			key: ['ArrowDown', 'letter', '*'],
		}).map((subject): MatrixCase => {
			const root = render(TREE_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			const node = requireValue(rows[3])
			const stop = new AbortController()
			const held = String(subject.held)
			const event = createKeyboardEvent('keydown', {
				key: subject.key === 'letter' ? 'p' : String(subject.key),
				...KEY_GUARDS[held],
			})
			try {
				expect(tree.activate(node)).toBe(true)
				TREE_FAULTS[held]?.(tree, node, stop.signal)
				node.dispatchEvent(event)
				return {
					subject,
					observed: {
						response:
							document.activeElement === node && rows[4]?.getAttribute('aria-expanded') === 'false'
								? 'nothing'
								: 'acts',
						native: event.defaultPrevented ? 'prevented' : 'kept',
					},
				}
			} finally {
				stop.abort()
				tree.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('moves a tree branch between the states tree.md rules for every event', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tree', treeMatrix),
			(row) => row.section === 'Disclosure transitions',
		)
		const registry = new VeneerRegistry(document)
		const cases = buildMatrixSubjects({
			from: Object.keys(TREE_STATES),
			event: Object.keys(TREE_REQUESTS),
			disabled: ['nothing', 'row', 'host'],
		}).map((subject): MatrixCase => {
			const root = render(TREE_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const branch = requireValue(rows[4])
			const child = requireValue(rows[5])
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			try {
				branch.focus()
				for (const step of requireValue(TREE_STATES[String(subject.from)]))
					requireValue(TREE_REQUESTS[step])(tree, branch, child)
				for (const element of { row: [branch], host: [host] }[String(subject.disabled)] ?? [])
					element.setAttribute('aria-disabled', 'true')
				requireValue(TREE_REQUESTS[String(subject.event)])(tree, branch, child)
				const expanded = branch.getAttribute('aria-expanded') === 'true'
				expect(tree.destroyed || child.hidden === !expanded).toBe(true)
				return {
					subject,
					observed: { to: tree.destroyed ? 'destroyed' : expanded ? 'open' : 'closed' },
				}
			} finally {
				tree.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('lands tree typeahead where tree.md rules after every earlier letter', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tree', treeMatrix),
			(row) => row.section === 'Typeahead',
		)
		const registry = new VeneerRegistry(document)
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			typed: ['nothing', 'same', 'other'],
			gap: ['within', 'settled', 'moved'],
			match: [true, false],
		}).filter(({ typed, match }) => typed !== 'same' || match === true)) {
			const root = render(TREE_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			const letter = subject.match === false ? 'z' : subject.typed === 'other' ? 'r' : 'p'
			try {
				expect(tree.activate(requireValue(rows[1]))).toBe(true)
				for (const key of [
					...(subject.typed === 'nothing' ? [] : ['p']),
					...(subject.gap === 'moved' ? ['ArrowUp'] : []),
				])
					requireValue(document.activeElement).dispatchEvent(
						createKeyboardEvent('keydown', { key }),
					)
				for (const delay of subject.gap === 'settled' ? [VENEER_TREE_PREFIX_DURATION + 20] : [])
					await waitForDelay(delay)
				const visible = rows.filter((row) => !row.hidden)
				const before = requireValue(tree.current)
				const at = visible.indexOf(before) + 1
				before.dispatchEvent(createKeyboardEvent('keydown', { key: letter }))
				cases.push({
					subject,
					observed: {
						lands:
							[
								{
									name: 'letter',
									element: [...visible.slice(at), ...visible.slice(0, at)].find((row) =>
										row.textContent.toLowerCase().startsWith(letter),
									),
								},
								{
									name: 'prefix',
									element: visible.find((row) =>
										row.textContent.toLowerCase().startsWith(`p${letter}`),
									),
								},
								{ name: 'kept', element: before },
							].find(({ element }) => element === document.activeElement)?.name ?? 'another',
					},
				})
			} finally {
				tree.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('restores the tree expansion and tab stop tree.md rules when a filter clears', async () => {
		const matrix = parseMatrix('tree', treeMatrix)
		const registry = new VeneerRegistry(document)
		const branches = buildMatrixSubjects({
			before: ['closed', 'open'],
			during: ['nothing', 'collapse', 'expand', 'reveal'],
			holds: [true, false],
		}).map((subject): MatrixCase => {
			const root = render(TREE_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const branch = requireValue(rows[4])
			const child = requireValue(rows[5])
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			try {
				for (const step of requireValue(TREE_STATES[String(subject.before)]))
					requireValue(TREE_REQUESTS[step])(tree, branch, child)
				tree.filter(subject.holds === true ? 'brief' : 'baltic')
				expect([branch.hidden, child.hidden]).toEqual([false, subject.holds === false])
				TREE_REQUESTS[String(subject.during)]?.(tree, branch, child)
				tree.filter('')
				return {
					subject,
					observed: {
						after: branch.getAttribute('aria-expanded') === 'true' ? 'open' : 'closed',
					},
				}
			} finally {
				tree.destroy()
				root.remove()
			}
		})
		const stops: MatrixCase[] = []
		for (const subject of [
			...buildMatrixSubjects({ filtered: Object.keys(TREE_FILTERS), origin: ['shown'] }),
			...buildMatrixSubjects({ filtered: ['covered'], origin: ['folded', 'removed'] }),
		]) {
			const root = render(TREE_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const branch = requireValue(rows[4])
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			const { stop, query } = requireValue(TREE_FILTERS[String(subject.filtered)])
			const origin = requireValue(rows.find((row) => row.textContent === stop))
			try {
				tree.expand(branch)
				expect(tree.activate(origin)).toBe(true)
				tree.filter(query)
				const under = tree.current
				for (const folded of subject.origin === 'folded' ? [branch] : [])
					expect(tree.collapse(folded)).toBe(true)
				for (const removed of subject.origin === 'removed' ? [origin] : []) removed.remove()
				await waitForDelay(0)
				tree.filter('')
				stops.push({
					subject,
					observed: {
						stop: requireValue(
							[
								{ name: 'nothing', element: undefined },
								{ name: 'kept', element: origin },
								{ name: 'ancestor', element: branch },
								{ name: 'first', element: rows[0] },
							].find(({ element }) => element === under),
						).name,
						cleared: requireValue(
							[
								{ name: 'origin', element: origin },
								{ name: 'ancestor', element: branch },
							].find(({ element }) => element === tree.current),
						).name,
					},
				})
			} finally {
				tree.destroy()
				root.remove()
			}
		}
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Filter restore'),
				branches,
			),
		).toStrictEqual([])
		expect(
			scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Tab stop under a filter'),
				stops,
			),
		).toStrictEqual([])
	})

	it('answers each tree move as tree.md rules for every door and fault', () => {
		const matrix = filterMatrixRows(
			parseMatrix('tree', treeMatrix),
			(row) => row.section === 'Moves',
		)
		const registry = new VeneerRegistry(document)
		const cases = [
			...buildMatrixSubjects({
				door: ['method', 'key', 'row', 'toolbar'],
				fault: [
					...['nothing', 'boundary', 'capped', 'disabled', 'host'],
					...['filtered', 'declined', 'vetoed', 'stale'],
				],
			}),
			...buildMatrixSubjects({
				door: ['key'],
				fault: ['composing', 'shift', 'control', 'meta', 'prevented'],
			}),
		].map((subject): MatrixCase => {
			const { root, host, rows } = renderTreeOutline()
			const fault = String(subject.fault)
			const door = String(subject.door)
			const step = requireValue(TREE_STEPS[fault] ?? TREE_STEPS.down)
			const node = requireValue(rows[step.at])
			const changes = createRecorder<readonly [Event]>()
			const events = createRecorder<readonly [Event]>()
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
				{
					on: { change: changes.handler },
					reorder: {
						refuse: () => fault === 'declined',
						...(fault === 'capped' ? { depth: 1 } : {}),
					},
				},
			)
			const stop = new AbortController()
			const { signal } = stop
			const button = createCommandButton(node, host, 'Move', step.command)
			try {
				expect(tree.activate(node)).toBe(true)
				TREE_FAULTS[fault]?.(tree, node, signal)
				for (const name of { key: ['keydown'], row: ['click'] }[door] ?? [])
					window.addEventListener(name, events.handler, { signal })
				const placement = {
					...(step.parent === undefined ? {} : { parent: rows[step.parent] }),
					...(step.before === undefined ? {} : { before: rows[step.before] }),
				}
				for (const moved of door === 'method' ? [tree] : [])
					expect(moved.move(node, placement)).toBe(fault === 'nothing')
				for (const pressed of door === 'key' ? [node] : [])
					pressed.dispatchEvent(
						createKeyboardEvent('keydown', { key: step.key, altKey: true, ...KEY_GUARDS[fault] }),
					)
				for (const clicked of {
					row: [button],
					toolbar: root.querySelectorAll<HTMLElement>(
						`[role="toolbar"] [command="${step.command}"]`,
					),
				}[door] ?? [])
					clicked.click()
				return {
					subject,
					observed: {
						answer: changes.count > 0 ? 'moved' : 'refused',
						...Object.fromEntries(
							events.calls.map(([event]) => [
								'claim',
								event.defaultPrevented ? 'prevented' : 'kept',
							]),
						),
					},
				}
			} finally {
				stop.abort()
				tree.destroy()
				root.remove()
			}
		})
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('answers the calls tree.md rules inside each tree move event', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('tree', treeMatrix),
			(row) => row.section === 'Calls inside move events',
		)
		const registry = new VeneerRegistry(document)
		const events: Readonly<Record<string, string>> = {
			move: VENEER_TREE_EVENTS.move,
			change: VENEER_TREE_EVENTS.change,
		}
		const cases: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			during: Object.keys(events),
			call: Object.keys(TREE_CALLS),
		})) {
			const { root, host, rows } = renderTreeOutline()
			const tree = new VeneerTree(
				host,
				registry.context(createVeneerTreePlugin()),
				registry.context(createVeneerDragPlugin()),
			)
			const inner = requireValue(TREE_CALLS[String(subject.call)])
			try {
				host.addEventListener(
					requireValue(events[String(subject.during)]),
					() => inner(tree, rows),
					{ once: true },
				)
				const outer = tree.move(requireValue(rows[0]), { before: rows[5] })
				// The output is written on a later task, and no event marks a sentence that never comes.
				await waitForDelay(20)
				const sentence = root.querySelector('output')?.textContent ?? ''
				cases.push({
					subject,
					observed: {
						outer: outer ? 'moved' : 'refused',
						sentence: requireValue(
							[
								{ name: 'nothing', held: sentence === '' },
								{ name: 'outer', held: sentence.startsWith('Moved Guides') },
								{ name: 'inner', held: sentence.startsWith('Moved Archive') },
							].find(({ held }) => held),
						).name,
					},
				})
			} finally {
				tree.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('writes each checkbox of a tree as tree.md rules for every press, item state, and later change', async () => {
		const matrix = parseMatrix('tree', treeMatrix)
		const registry = new VeneerRegistry(document)
		const contexts = [
			registry.context(createVeneerTreePlugin()),
			registry.context(createVeneerDragPlugin()),
		] as const
		const presses = buildMatrixSubjects({
			press: ['space', 'box', 'label', 'name'],
			bar: Object.keys(TREE_BARS),
			row: ['leaf', 'closed'],
		})
			.filter(({ press, bar }) => bar !== 'absent' || press === 'space' || press === 'name')
			.map((subject): MatrixCase => {
				const root = render(TREE_CHECKS)
				const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
				const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
				const node = requireValue(rows[subject.row === 'leaf' ? 1 : 0])
				const box = requireValue(node.querySelector('input'))
				rows[0]?.setAttribute('aria-expanded', String(subject.row === 'leaf'))
				const tree = new VeneerTree(host, ...contexts)
				const key = createKeyboardEvent('keydown', { key: ' ' })
				try {
					expect(node.getAttribute('aria-checked')).toBe('false')
					requireValue(TREE_BARS[String(subject.bar)])(host, node, box)
					tree.refresh()
					requireValue(TREE_PRESSES[String(subject.press)])(node, key)
					const effects = [
						{ name: 'toggles', held: box.checked },
						{
							name: 'expands',
							held: subject.row === 'closed' && node.getAttribute('aria-expanded') === 'true',
						},
						{ name: 'nothing', held: true },
					]
					return {
						subject,
						observed: {
							effect: requireValue(effects.find(({ held }) => held)).name,
							...(subject.press === 'space'
								? { scroll: key.defaultPrevented ? 'prevented' : 'kept' }
								: {}),
						},
					}
				} finally {
					tree.destroy()
					root.remove()
				}
			})
		const parents = buildMatrixSubjects({
			items: ['every', 'part', 'empty'],
			locked: ['nothing', 'checked', 'unchecked'],
		}).map((subject): MatrixCase => {
			const root = render(TREE_CHECKS)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const inputs = Array.from(root.querySelectorAll('input'))
			const above = requireValue(inputs[0])
			const boxes = inputs.slice(1, 3)
			const locked = requireValue(inputs[3])
			for (const [index, box] of boxes.entries())
				box.checked = subject.items === 'every' || (subject.items === 'part' && index === 0)
			locked.checked = subject.locked === 'checked'
			locked.disabled = true
			for (const row of subject.locked === 'nothing' ? [host.children[3]] : []) row?.remove()
			const tree = new VeneerTree(host, ...contexts)
			try {
				const { indeterminate, checked } = above
				const marks = indeterminate ? 'mixed' : checked ? 'checked' : 'unchecked'
				expect(host.children[0]?.getAttribute('aria-checked')).toBe(
					indeterminate ? 'mixed' : String(checked),
				)
				above.click()
				expect(new Set(boxes.map((box) => box.checked)).size).toBe(1)
				return {
					subject,
					observed: {
						marks,
						sets: boxes[0]?.checked ? 'checked' : 'unchecked',
						...(subject.locked === 'nothing'
							? {}
							: {
									lock: locked.checked === (subject.locked === 'checked') ? 'kept' : 'written',
								}),
					},
				}
			} finally {
				tree.destroy()
				root.remove()
			}
		})
		const upkeep: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			later: Object.keys(TREE_LATERS),
			above: [true, false],
		})) {
			const above = subject.above === true
			const root = render(TREE_CHECKS)
			const host = requireValue(root.querySelector<HTMLElement>('[role="tree"]'))
			const rows = Array.from(host.querySelectorAll<HTMLElement>('[role="treeitem"]'))
			const boxes = Array.from(root.querySelectorAll('input'))
			for (const box of boxes) box.defaultChecked = above
			// The row that loads carries the opposite state of its parent.
			const arrival = render(TREE_CHECKS)
			const child = requireValue(arrival.querySelector<HTMLElement>('[aria-level="2"]'))
			const extra = requireValue(child.querySelector('input'))
			extra.checked = !above
			child.remove()
			arrival.remove()
			const changes = createRecorder<readonly [unknown]>()
			const tree = new VeneerTree(host, ...contexts, {
				on: {
					change: changes.handler,
					check: changes.handler,
					request: ({ detail }) => detail.respond([child]),
				},
			})
			try {
				requireValue(TREE_LATERS[String(subject.later)])(tree, rows, boxes, above)
				// The observer, a load, and a form reset each answer on a later task.
				await waitForDelay(20)
				const arrived = subject.later === 'load'
				const item = arrived ? extra : requireValue(boxes[1])
				const parent = requireValue(rows[arrived ? 4 : 0])
				const states = (arrived ? [extra] : boxes.slice(1, 4))
					.filter((box) => host.contains(box))
					.map((box) => box.checked)
				const read = new Set(states).size > 1 ? 'mixed' : String(states[0])
				const children: Readonly<Record<string, string>> = {
					load: item.checked === !above ? 'kept' : 'checked',
					refresh: item.checked === !above ? 'kept' : 'written',
					detach: item.checked === above ? 'kept' : 'written',
					reset: item.checked === above ? 'default' : 'kept',
					destroy: item.checked === above ? 'kept' : 'written',
				}
				const mark = parent.getAttribute('aria-checked')
				upkeep.push({
					subject,
					observed: {
						child: requireValue(children[String(subject.later)]),
						parent: mark === null ? 'withdrawn' : mark === read ? 'follows' : mark,
						tells: changes.count === 0 ? 'nothing' : 'event',
					},
				})
			} finally {
				tree.destroy()
				root.remove()
			}
		}
		for (const [section, cases] of [
			['Checkbox presses', presses],
			['Parent checkboxes', parents],
			['Checkbox upkeep', upkeep],
		] as const)
			expect(
				scanMatrixCases(
					filterMatrixRows(matrix, (row) => row.section === section),
					cases,
				),
			).toStrictEqual([])
	})
})

describe('Bootstrap family contracts', () => {
	it.each([
		{
			family: 'Alert',
			create: createBootstrapAlert,
			markup: '<div data-host></div>',
			members: ['isShown()', 'phase', 'close()'],
		},
		{
			family: 'Button',
			create: createBootstrapButton,
			markup: '<button data-host></button>',
			members: ['isActive()', 'toggle(force)'],
		},
		{
			family: 'Carousel',
			create: createBootstrapCarousel,
			markup:
				'<div data-host class="carousel"><div class="carousel-item active">Kiel</div><div class="carousel-item">Oslo</div></div>',
			members: [
				'index',
				'isCycling()',
				'isSliding()',
				'next()',
				'prev()',
				'to(index)',
				'cycle()',
				'pause()',
				'resume()',
			],
		},
		{
			family: 'Collapse',
			create: createBootstrapCollapse,
			markup: '<div data-host class="collapse"></div>',
			members: ['isShown()', 'phase', 'show()', 'hide()', 'toggle()'],
		},
		{
			family: 'Dropdown',
			create: createBootstrapDropdown,
			markup:
				'<div class="dropdown"><button data-host data-bs-toggle="dropdown"></button><div class="dropdown-menu"></div></div>',
			members: [
				'isShown()',
				'menu',
				'placement',
				'show(reference)',
				'hide()',
				'toggle()',
				'update()',
			],
		},
		{
			family: 'Modal',
			create: createBootstrapModal,
			markup: '<div data-host class="modal"><div class="modal-dialog"></div></div>',
			members: [
				'isShown()',
				'phase',
				'show(relatedTarget)',
				'hide()',
				'toggle(relatedTarget)',
				'handleUpdate()',
			],
		},
		{
			family: 'Offcanvas',
			create: createBootstrapOffcanvas,
			markup: '<div data-host class="offcanvas"></div>',
			members: [
				'isShown()',
				'phase',
				'isFixed()',
				'show(relatedTarget)',
				'hide()',
				'toggle(relatedTarget)',
			],
		},
		...[
			{ family: 'Popover', create: createBootstrapPopover },
			{ family: 'Tooltip', create: createBootstrapTooltip },
		].map((tip) => ({
			...tip,
			markup: '<button data-host title="Rates"></button>',
			members: [
				'isShown()',
				'phase',
				'isEnabled()',
				'tip',
				'placement',
				'show()',
				'hide()',
				'toggle()',
				'update()',
				'enable()',
				'disable()',
				'toggleEnabled()',
				'setContent(content)',
			],
		})),
		{
			family: 'Scrollspy',
			create: createBootstrapScrollspy,
			markup: '<div data-host></div>',
			members: ['current', 'refresh()'],
		},
		{
			family: 'Tab',
			create: createBootstrapTab,
			markup:
				'<div class="nav"><button data-host data-bs-target="#berth"></button></div><div id="berth" class="tab-pane"></div>',
			members: ['isActive()', 'pane', 'show()'],
		},
		{
			family: 'Toast',
			create: createBootstrapToast,
			markup: '<div data-host class="toast"></div>',
			members: ['isShown()', 'phase', 'show()', 'hide()'],
		},
	])('holds each member of a $family, a method or a read', ({ create, markup, members }) => {
		const root = render(markup)
		const component = create(requireValue(root.querySelector<HTMLElement>('[data-host]')))
		try {
			expect(
				['element', 'isDisposed()', 'dispose()', ...members].map((member) => {
					const name = member.replace(/\(.*/u, '')
					return [member, name in component, typeof Reflect.get(component, name) === 'function']
				}),
			).toEqual(
				['element', 'isDisposed()', 'dispose()', ...members].map((member) => [
					member,
					true,
					member.endsWith(')'),
				]),
			)
		} finally {
			component.dispose()
			root.remove()
		}
	})

	it.each([
		{
			family: 'Collapse',
			create: (host: HTMLElement) => createBootstrapCollapse(host, { toggle: false }),
			markup: '<div data-host class="collapse">Kiel</div>',
			after: false,
		},
		{
			family: 'Modal',
			create: createBootstrapModal,
			markup:
				'<div data-host class="modal fade" tabindex="-1"><div class="modal-dialog">Kiel</div></div>',
			after: false,
		},
		{
			family: 'Offcanvas',
			create: createBootstrapOffcanvas,
			markup: '<div data-host class="offcanvas offcanvas-start" tabindex="-1">Kiel</div>',
			after: false,
		},
		{
			family: 'Popover',
			create: createBootstrapPopover,
			markup: '<button data-host title="Rates" data-bs-trigger="manual">Rates</button>',
			after: false,
		},
		{
			family: 'Tooltip',
			create: createBootstrapTooltip,
			markup: '<button data-host title="Rates" data-bs-trigger="manual">Rates</button>',
			after: false,
		},
		{
			family: 'Toast',
			create: (host: HTMLElement) => createBootstrapToast(host, { autohide: false }),
			markup: '<div data-host class="toast fade">Kiel</div>',
			after: true,
		},
	])(
		'reads isShown() of a $family as true from the start of its show, and through its hide: $after',
		async ({ create, markup, after }) => {
			const root = render(markup)
			const component = create(requireValue(root.querySelector<HTMLElement>('[data-host]')))
			const readings: Array<readonly [string, boolean]> = [[component.phase, component.isShown()]]
			try {
				for (const [start, ends] of [
					['show', 'shown'],
					['hide', 'hidden'],
				] as const) {
					component[start]()
					readings.push([component.phase, component.isShown()])
					await waitForCondition('the motion ends', () => component.phase === ends)
					readings.push([component.phase, component.isShown()])
				}
				expect(readings).toEqual([
					['hidden', false],
					['showing', true],
					['shown', true],
					['hiding', after],
					['hidden', false],
				])
			} finally {
				component.dispose()
				root.remove()
			}
		},
	)

	it.each(
		[
			{ family: 'modal', create: createBootstrapModal },
			{ family: 'offcanvas', create: createBootstrapOffcanvas },
		].flatMap((surface) => [
			{ ...surface, authored: 'no role', role: '', written: 'dialog', after: null },
			{
				...surface,
				authored: 'an alertdialog',
				role: 'role="alertdialog"',
				written: 'alertdialog',
				after: 'alertdialog',
			},
		]),
	)(
		'writes aria-modal and the role $written on a shown $family whose markup names $authored',
		async ({ family, create, role, written, after }) => {
			const root = render(
				`<div class="${family} ${family}-start" tabindex="-1" ${role}><div class="modal-dialog">Kiel</div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>(`.${family}`))
			const surface = create(host)
			try {
				surface.show()
				await waitForCondition('the surface shows', () => surface.phase === 'shown')
				expect([host.getAttribute('aria-modal'), host.getAttribute('role')]).toEqual([
					'true',
					written,
				])
				surface.hide()
				await waitForCondition('the surface hides', () => surface.phase === 'hidden')
				expect([host.getAttribute('aria-modal'), host.getAttribute('role')]).toEqual([null, after])
			} finally {
				surface.dispose()
				root.remove()
			}
		},
	)

	it.each(
		[
			{ family: 'modal', create: createBootstrapModal },
			{ family: 'offcanvas', create: createBootstrapOffcanvas },
		].flatMap((surface) => [
			{ ...surface, door: 'press', attribute: 'false', options: {}, lands: 'opener' },
			{ ...surface, door: 'show(opener)', attribute: 'false', options: {}, lands: 'neither' },
			{
				...surface,
				door: 'show(opener)',
				attribute: 'false',
				options: { returnFocus: true },
				lands: 'opener',
			},
			{ ...surface, door: 'show(opener)', attribute: 'true', options: {}, lands: 'opener' },
			{
				...surface,
				door: 'show()',
				attribute: 'false',
				options: { returnFocus: true },
				lands: 'before',
			},
			{ ...surface, door: 'show()', attribute: 'true', options: {}, lands: 'before' },
		]),
	)(
		'returns the focus inside a $family to $lands after an opening by $door with data-bs-return-focus $attribute and the options $options',
		async ({ family, create, door, attribute, options, lands }) => {
			const root = render(
				`<button id="before" type="button">Before</button><button id="opener" type="button" data-bs-toggle="${family}" data-bs-target="#surface">Open</button><div id="surface" class="${family} ${family}-start" tabindex="-1" data-bs-return-focus="${attribute}"><div class="modal-dialog"><button id="inside" type="button">Inside</button></div></div>`,
			)
			const opener = requireValue(root.querySelector<HTMLElement>('#opener'))
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const surface = create(requireValue(root.querySelector<HTMLElement>('#surface')), options)
			const doors = new Map([
				['press', () => opener.click()],
				['show(opener)', () => surface.show(opener)],
				['show()', () => surface.show()],
			])
			try {
				requireValue(root.querySelector<HTMLElement>('#before')).focus()
				requireValue(doors.get(door))()
				await waitForCondition('the surface shows', () => surface.phase === 'shown')
				requireValue(root.querySelector<HTMLElement>('#inside')).focus()
				surface.hide()
				await waitForCondition('the surface hides', () => surface.phase === 'hidden')
				expect(
					['before', 'opener'].find((id) => document.activeElement?.id === id) ?? 'neither',
				).toBe(lands)
			} finally {
				surface.dispose()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(
		[
			{ family: 'modal', create: createBootstrapModal },
			{ family: 'offcanvas', create: createBootstrapOffcanvas },
		].flatMap((surface) => [
			{ ...surface, gone: [], lands: 'opener' },
			{ ...surface, gone: ['opener'], lands: 'element' },
			{ ...surface, gone: ['opener', 'element'], lands: 'selector' },
			{ ...surface, gone: ['opener', 'element', 'selector'], lands: 'found' },
		]),
	)(
		'returns the focus of a $family to its $lands by the order of its fallback after these left the page: $gone',
		async ({ family, create, gone, lands }) => {
			const root = render(
				`<button id="opener" type="button">Open</button><button id="element" type="button">Element</button><button id="selector" type="button">Selector</button><div id="surface" class="${family} ${family}-start" tabindex="-1"><div class="modal-dialog"><button id="inside" type="button">Inside</button></div></div>`,
			)
			const opener = requireValue(root.querySelector<HTMLElement>('#opener'))
			const surface = create(requireValue(root.querySelector<HTMLElement>('#surface')), {
				returnFocus: {
					fallback: [
						requireValue(root.querySelector('#element')),
						'#selector',
						'#late',
						() => root.querySelector('#found'),
					],
				},
			})
			// Both stand only after the start, so the selector `#late` finds nothing and the function finds `#found`.
			root.append(
				build('button', { attributes: { id: 'late', type: 'button' }, text: 'Late' }),
				build('button', { attributes: { id: 'found', type: 'button' }, text: 'Found' }),
			)
			try {
				surface.show(opener)
				await waitForCondition('the surface shows', () => surface.phase === 'shown')
				requireValue(root.querySelector<HTMLElement>('#inside')).focus()
				for (const id of gone) root.querySelector(`#${id}`)?.remove()
				surface.hide()
				await waitForCondition('the surface hides', () => surface.phase === 'hidden')
				expect(document.activeElement?.id).toBe(lands)
			} finally {
				surface.dispose()
				root.remove()
			}
		},
	)

	it.each(
		[
			{ family: 'modal', create: createBootstrapModal },
			{ family: 'offcanvas', create: createBootstrapOffcanvas },
		].flatMap((surface) => [
			{ ...surface, backdrop: true, keyboard: true, escape: true, press: true },
			{ ...surface, backdrop: 'static' as const, keyboard: true, escape: true, press: false },
			{ ...surface, backdrop: true, keyboard: false, escape: false, press: true },
			{ ...surface, backdrop: 'static' as const, keyboard: false, escape: false, press: false },
		]),
	)(
		'closes a $family with backdrop $backdrop and keyboard $keyboard on Escape: $escape, on a press on the backdrop: $press, and sends hidePrevented for each refusal',
		async ({ family, create, backdrop, keyboard, escape, press }) => {
			const root = render(
				`<div class="${family} ${family}-end" tabindex="-1"><div class="modal-dialog"><button type="button">Inside</button></div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>(`.${family}`))
			const refusals = createRecorder<readonly [Event]>()
			const bounces = createRecorder<readonly [boolean]>()
			host.addEventListener(`hidePrevented.bs.${family}`, refusals.handler)
			const observer = new MutationObserver(() =>
				bounces.handler(host.classList.contains('modal-static')),
			)
			observer.observe(host, { attributes: true, attributeFilter: ['class'] })
			try {
				for (const [act, closes] of new Map([
					[() => userEvent.keyboard('{Escape}'), escape],
					[
						() =>
							userEvent.click(requireValue(document.elementFromPoint(5, innerHeight - 5)), {
								position: { x: 5, y: innerHeight - 5 },
							}),
						press,
					],
				])) {
					const surface = create(host, { backdrop, keyboard })
					surface.show()
					await waitForCondition('the surface shows', () => surface.phase === 'shown')
					requireValue(host.querySelector('button')).focus()
					refusals.clear()
					bounces.clear()
					await act()
					expect([surface.isShown(), refusals.count]).toEqual([!closes, Number(!closes)])
					expect(bounces.calls.flat().includes(true)).toBe(!closes && family === 'modal')
					surface.dispose()
				}
			} finally {
				observer.disconnect()
				root.remove()
			}
		},
	)
})

describe('browser composition', () => {
	// Each act runs on a live engine; each event gives what it cancels and what it carries.
	it.each<{
		readonly family: string
		readonly markup: string
		readonly run: (
			host: HTMLElement,
			on: Readonly<Record<string, (event: Event) => void>>,
			other: HTMLElement,
		) => readonly [ComponentContract, ...ReadonlyArray<() => unknown>]
		readonly events: ReadonlyArray<
			readonly [type: string, cancels: boolean, carried: Readonly<Record<string, unknown>>]
		>
	}>([
		{
			family: 'Alert',
			markup: '<div id="hook-host" class="alert">Saved</div><p id="hook-other"></p>',
			run: (host, on) => {
				const alert = createBootstrapAlert(host, { on })
				return [alert, () => alert.close()]
			},
			events: [
				['close.bs.alert', true, {}],
				['closed.bs.alert', false, {}],
			],
		},
		{
			family: 'Button',
			markup: '<button id="hook-host" class="btn">Filter</button><p id="hook-other"></p>',
			run: (host, on) => {
				const button = createBootstrapButton(host, { on })
				return [button, () => button.toggle(), () => button.toggle()]
			},
			events: [
				['toggle.vn.button', false, { detail: { active: true } }],
				['toggle.vn.button', false, { detail: { active: false } }],
			],
		},
		{
			family: 'Carousel',
			markup:
				'<div id="hook-host" class="carousel"><div class="carousel-inner"><div class="carousel-item active">Gate</div><div id="hook-other" class="carousel-item">Yard</div></div></div>',
			run: (host, on) => {
				const carousel = createBootstrapCarousel(host, { ride: false, on })
				return [carousel, () => carousel.next()]
			},
			events: [
				[
					'slide.bs.carousel',
					true,
					{ relatedTarget: 'hook-other', direction: 'left', from: 0, to: 1 },
				],
				[
					'slid.bs.carousel',
					false,
					{ relatedTarget: 'hook-other', direction: 'left', from: 0, to: 1 },
				],
			],
		},
		{
			family: 'Collapse',
			markup:
				'<div id="hook-host" class="collapse" style="transition:none">Rates</div><p id="hook-other"></p>',
			run: (host, on) => {
				const collapse = createBootstrapCollapse(host, { toggle: false, on })
				return [collapse, () => collapse.show(), () => collapse.hide()]
			},
			events: [
				['show.bs.collapse', true, {}],
				['shown.bs.collapse', false, {}],
				['hide.bs.collapse', true, {}],
				['hidden.bs.collapse', false, {}],
			],
		},
		{
			family: 'Dropdown',
			markup:
				'<div class="dropdown"><button id="hook-host" data-bs-toggle="dropdown">Lanes</button><div class="dropdown-menu"><button class="dropdown-item">Boston</button></div></div><p id="hook-other"></p>',
			run: (host, on) => {
				const dropdown = createBootstrapDropdown(host, { on })
				return [dropdown, () => dropdown.show(), () => dropdown.hide()]
			},
			events: [
				['show.bs.dropdown', true, { relatedTarget: 'hook-host' }],
				['shown.bs.dropdown', false, { relatedTarget: 'hook-host' }],
				['hide.bs.dropdown', true, { relatedTarget: 'hook-host' }],
				['hidden.bs.dropdown', false, { relatedTarget: 'hook-host' }],
			],
		},
		{
			family: 'Modal',
			markup:
				'<div id="hook-host" class="modal" tabindex="-1"><div class="modal-dialog"></div></div><button id="hook-other">Open</button>',
			run: (host, on, other) => {
				const modal = createBootstrapModal(host, { backdrop: false, keyboard: false, on })
				return [
					modal,
					() => modal.show(other),
					() => host.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' })),
					() => modal.hide(),
				]
			},
			events: [
				['show.bs.modal', true, { relatedTarget: 'hook-other' }],
				['shown.bs.modal', false, { relatedTarget: 'hook-other' }],
				['hidePrevented.bs.modal', true, {}],
				['hide.bs.modal', true, {}],
				['hidden.bs.modal', false, {}],
			],
		},
		{
			family: 'Offcanvas',
			markup:
				'<div id="hook-host" class="offcanvas offcanvas-start" style="transition:none" tabindex="-1"></div><button id="hook-other">Open</button>',
			run: (host, on, other) => {
				const offcanvas = createBootstrapOffcanvas(host, { backdrop: false, keyboard: false, on })
				return [
					offcanvas,
					() => offcanvas.show(other),
					() => host.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' })),
					() => offcanvas.hide(),
				]
			},
			events: [
				['show.bs.offcanvas', true, { relatedTarget: 'hook-other' }],
				['shown.bs.offcanvas', false, { relatedTarget: 'hook-other' }],
				['hidePrevented.bs.offcanvas', false, {}],
				['hide.bs.offcanvas', true, {}],
				['hidden.bs.offcanvas', false, {}],
			],
		},
		{
			family: 'Popover',
			markup: '<button id="hook-host">Rates</button><p id="hook-other"></p>',
			run: (host, on) => {
				const popover = createBootstrapPopover(host, { animation: false, content: 'Fee', on })
				return [popover, () => popover.show(), () => popover.hide()]
			},
			events: [
				['show.bs.popover', true, {}],
				['inserted.bs.popover', false, {}],
				['shown.bs.popover', false, {}],
				['hide.bs.popover', true, {}],
				['hidden.bs.popover', false, {}],
			],
		},
		{
			family: 'Scrollspy',
			markup:
				'<nav id="hook-nav"><a id="hook-other" class="nav-link" href="#hook-section">Terms</a></nav><div id="hook-host" data-bs-spy="scroll" style="height:100px;overflow:auto;position:relative"><div style="height:300px"></div><h2 id="hook-section" style="height:300px;margin:0">Terms</h2></div>',
			run: (host, on) => {
				const scrollspy = createBootstrapScrollspy(host, { target: '#hook-nav', on })
				return [scrollspy, () => host.scrollTo({ top: 320, behavior: 'instant' })]
			},
			events: [['activate.bs.scrollspy', false, { relatedTarget: 'hook-other' }]],
		},
		{
			family: 'Tab',
			markup:
				'<div role="tablist"><button id="hook-other" class="nav-link active" data-bs-toggle="tab" data-bs-target="#hook-first">Open</button><button id="hook-host" class="nav-link" data-bs-toggle="tab" data-bs-target="#hook-second">Paid</button></div><div class="tab-content"><div id="hook-first" class="tab-pane active"></div><div id="hook-second" class="tab-pane"></div></div>',
			run: (host, on, other) => {
				const tab = createBootstrapTab(host, { on })
				return [tab, () => tab.show(), () => createBootstrapTab(other).show()]
			},
			events: [
				['show.bs.tab', true, { relatedTarget: 'hook-other' }],
				['shown.bs.tab', false, { relatedTarget: 'hook-other' }],
				['hide.bs.tab', true, { relatedTarget: 'hook-other' }],
				['hidden.bs.tab', false, { relatedTarget: 'hook-other' }],
			],
		},
		{
			family: 'Toast',
			markup: '<div id="hook-host" class="toast">Saved</div><p id="hook-other"></p>',
			run: (host, on) => {
				const toast = createBootstrapToast(host, { animation: false, autohide: false, on })
				return [toast, () => toast.show(), () => toast.hide()]
			},
			events: [
				['show.bs.toast', true, {}],
				['shown.bs.toast', false, {}],
				['hide.bs.toast', true, {}],
				['hidden.bs.toast', false, {}],
			],
		},
		{
			family: 'Tooltip',
			markup: '<button id="hook-host">Rates</button><p id="hook-other"></p>',
			run: (host, on) => {
				const tooltip = createBootstrapTooltip(host, { animation: false, title: 'Fee', on })
				return [tooltip, () => tooltip.show(), () => tooltip.hide()]
			},
			events: [
				['show.bs.tooltip', true, {}],
				['inserted.bs.tooltip', false, {}],
				['shown.bs.tooltip', false, {}],
				['hide.bs.tooltip', true, {}],
				['hidden.bs.tooltip', false, {}],
			],
		},
	])(
		'hears each event of a $family at its host by the hook of its first word, reads what the event carries, and changes the outcome by the cancelable ones alone',
		async ({ markup, run, events }) => {
			const types = [...new Set(events.map(([type]) => type))]
			const outcomes: unknown[] = []
			for (const held of [undefined, ...types]) {
				const root = render(markup)
				const host = requireValue(root.querySelector<HTMLElement>('#hook-host'))
				const heard: unknown[] = []
				const paints: Array<string | null> = []
				root.addEventListener(String(held), (event) => event.preventDefault())
				const observer = new MutationObserver((records) =>
					paints.push(...records.map(({ oldValue }) => oldValue)),
				)
				observer.observe(root, {
					subtree: true,
					attributeFilter: ['class'],
					attributeOldValue: true,
				})
				const on = Object.fromEntries(
					types.map((type) => [
						requireValue(type.split('.')[0]),
						(event: Event) => {
							heard.push([
								event.type,
								event.target === host,
								Object.fromEntries(
									['relatedTarget', 'direction', 'from', 'to', 'detail']
										.filter((name) => Reflect.get(event, name) !== undefined)
										.map((name) => {
											const value: unknown = Reflect.get(event, name)
											return [name, value instanceof Element ? value.id : value]
										}),
								),
							])
						},
					]),
				)
				const [engine, ...acts] = run(
					host,
					on,
					requireValue(root.querySelector<HTMLElement>('#hook-other')),
				)
				try {
					for (const act of acts) {
						act()
						// No event marks an act that a handler prevented, so the wait outlasts each change.
						await waitForDelay(60)
					}
					outcomes.push({ heard, paints })
				} finally {
					observer.disconnect()
					destroyComponent(engine)
					root.remove()
				}
			}
			const [free, ...others] = outcomes
			expect(free).toHaveProperty(
				'heard',
				events.map(([type, , carried]) => [type, true, carried]),
			)
			expect(
				types.filter((_type, at) => JSON.stringify(others[at]) !== JSON.stringify(free)),
			).toStrictEqual(
				types.filter((name) => events.some(([type, cancels]) => cancels && type === name)),
			)
		},
	)

	it.each<{
		readonly family: 'modal' | 'offcanvas' | 'toast'
		readonly show: (
			host: HTMLElement,
			opener: HTMLElement,
		) => BootstrapModalInterface | BootstrapOffcanvasInterface | BootstrapToastInterface
	}>([
		{
			family: 'modal',
			show: (host, opener) => {
				const modal = createBootstrapModal(host, { returnFocus: true })
				modal.show(opener)
				return modal
			},
		},
		{
			family: 'offcanvas',
			show: (host, opener) => {
				const offcanvas = createBootstrapOffcanvas(host, { returnFocus: true })
				offcanvas.show(opener)
				return offcanvas
			},
		},
		{
			family: 'toast',
			show: (host) => {
				const toast = createBootstrapToast(host, { autohide: false })
				toast.show()
				return toast
			},
		},
	])(
		'hides a shown $family at once at dispose, with no motion, no event, no return of the focus, and no close of a menu inside it, and at hide with each',
		async ({ family, show }) => {
			const readings: unknown[] = []
			for (const act of ['hide', 'dispose'] as const) {
				const root = render(
					`<button id="end-opener">Open</button><div id="end-host" class="${family} fade" tabindex="-1"><div class="${family === 'modal' ? 'modal-dialog' : ''}"><div class="modal-content"><div class="dropdown"><button id="end-toggle" data-bs-toggle="dropdown">Lanes</button><div class="dropdown-menu"><button class="dropdown-item">Boston</button></div></div></div></div></div>`,
				)
				const host = requireValue(root.querySelector<HTMLElement>('#end-host'))
				const opener = requireValue(root.querySelector<HTMLElement>('#end-opener'))
				const toggle = requireValue(root.querySelector<HTMLElement>('#end-toggle'))
				const heard = createRecorder<readonly [string]>()
				// A toast returns a keyboard focus alone, and an earlier case can leave the page to the pointer.
				opener.focus()
				await pressKeys('{Tab}')
				opener.focus()
				const component = show(host, opener)
				const dropdown = createBootstrapDropdown(toggle)
				try {
					await waitForCondition('the surface is shown', () => component.phase === 'shown')
					toggle.focus()
					dropdown.show()
					for (const type of [
						`hide.bs.${family}`,
						`hidden.bs.${family}`,
						'hide.bs.dropdown',
						'hidden.bs.dropdown',
					])
						root.addEventListener(type, () => heard.handler(type))
					component[act]()
					const seen = host.checkVisibility({ visibilityProperty: true })
					await waitForDelay(700)
					readings.push({
						act,
						seen,
						heard: heard.calls.map(([type]) => type).toSorted(),
						returned: document.activeElement === opener,
						menu: dropdown.isShown(),
					})
				} finally {
					dropdown.dispose()
					component.dispose()
					root.remove()
				}
			}
			expect(readings).toStrictEqual([
				{
					act: 'hide',
					seen: true,
					heard: [
						`hidden.bs.${family}`,
						'hidden.bs.dropdown',
						`hide.bs.${family}`,
						'hide.bs.dropdown',
					].toSorted(),
					returned: true,
					menu: false,
				},
				{ act: 'dispose', seen: false, heard: [], returned: false, menu: true },
			])
		},
	)

	it.each<{
		readonly family: 'modal' | 'offcanvas' | 'toast'
		readonly route: string
		readonly show: (
			host: HTMLElement,
			opener: HTMLElement,
		) => BootstrapModalInterface | BootstrapOffcanvasInterface | BootstrapToastInterface
	}>([
		{
			family: 'modal',
			route: 'its option',
			show: (host, opener) => {
				const modal = createBootstrapModal(host, { returnFocus: true })
				modal.show(opener)
				return modal
			},
		},
		{
			family: 'modal',
			route: 'its opener',
			show: (host, opener) => {
				opener.click()
				return createBootstrapModal(host)
			},
		},
		{
			family: 'offcanvas',
			route: 'its option',
			show: (host, opener) => {
				const offcanvas = createBootstrapOffcanvas(host, { returnFocus: true })
				offcanvas.show(opener)
				return offcanvas
			},
		},
		{
			family: 'offcanvas',
			route: 'its opener',
			show: (host, opener) => {
				opener.click()
				return createBootstrapOffcanvas(host)
			},
		},
		{
			family: 'toast',
			route: 'its keyboard focus',
			show: (host) => {
				const toast = createBootstrapToast(host, { autohide: false })
				toast.show()
				return toast
			},
		},
	])(
		'returns the focus of a $family by $route after its hidden event, so a dispose in a later task keeps the return and one in the listener drops it',
		async ({ family, show }) => {
			const readings: unknown[] = []
			for (const late of [true, false]) {
				const root = render(
					`<button id="end-opener" data-bs-toggle="${family}" data-bs-target="#end-host">Open</button><div id="end-host" class="${family} fade" tabindex="-1"><div class="${family === 'modal' ? 'modal-dialog' : ''}"><button id="end-inner">Hold</button></div></div>`,
				)
				const host = requireValue(root.querySelector<HTMLElement>('#end-host'))
				const opener = requireValue(root.querySelector<HTMLElement>('#end-opener'))
				const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
				const focused: unknown[] = []
				// A toast returns a keyboard focus alone, and an earlier case can leave the page to the pointer.
				opener.focus()
				await pressKeys('{Tab}')
				opener.focus()
				// The page listens before the opener is pressed, so its listener runs first.
				host.addEventListener(`hidden.bs.${family}`, () => {
					focused.push(document.activeElement === opener)
					if (late) setTimeout(() => component.dispose())
					else component.dispose()
				})
				const component = show(host, opener)
				try {
					await waitForCondition('the surface is shown', () => component.phase === 'shown')
					requireValue(root.querySelector<HTMLElement>('#end-inner')).focus()
					component.hide()
					await waitForCondition('the page disposes the surface', () => component.isDisposed())
					readings.push([late, ...focused, document.activeElement === opener])
				} finally {
					component.dispose()
					scope.destroy()
					root.remove()
				}
			}
			expect(readings).toStrictEqual([
				[true, false, true],
				[false, false, false],
			])
		},
	)

	it.each([
		{
			family: 'modal',
			stays: false,
			closes: ['hidden.bs.popover', 'hidden.bs.tooltip', 'hide.bs.popover', 'hide.bs.tooltip'],
		},
		{ family: 'offcanvas', stays: true, closes: [] },
	])(
		'hides the shown $family of a scope at its destroy with no event of its own, and keeps the panel of a tip that a factory made inside it: $stays',
		async ({ family, stays, closes }) => {
			const root = render(
				`<button data-bs-toggle="${family}" data-bs-target="#end-host">Open</button><div id="end-host" class="${family}" tabindex="-1" style="transition:none"><div class="${family === 'modal' ? 'modal-dialog' : ''}"><button title="Bay 4" data-bs-content="Sealed">Hint</button></div></div>`,
			)
			const host = requireValue(root.querySelector<HTMLElement>('#end-host'))
			const trigger = requireValue(host.querySelector('button'))
			const heard = createRecorder<readonly [Event]>()
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const tips = [
				createBootstrapTooltip(trigger, { animation: false, trigger: 'manual' }),
				createBootstrapPopover(trigger, { animation: false, trigger: 'manual' }),
			]
			try {
				const shown = createRecorder<readonly [Event]>()
				host.addEventListener(`shown.bs.${family}`, shown.handler)
				requireValue(root.querySelector('button')).click()
				await waitForCondition('the surface is shown', () => shown.count === 1)
				for (const tip of tips) tip.show()
				const panels = tips.map(({ tip }) => requireValue(tip))
				for (const type of [family, 'tooltip', 'popover'])
					for (const name of ['hide', 'hidden'])
						root.addEventListener(`${name}.bs.${type}`, heard.handler)
				scope.destroy()
				expect(host.checkVisibility({ visibilityProperty: true })).toBe(false)
				// A tip closes a frame after its trigger loses its box.
				await waitForDelay(100)
				expect(heard.calls.map(([{ type }]) => type).toSorted()).toStrictEqual(closes)
				expect(tips.map((tip) => [tip.isDisposed(), tip.isShown()])).toStrictEqual([
					[false, stays],
					[false, stays],
				])
				expect(panels.map((panel) => panel.isConnected)).toStrictEqual([stays, stays])
				for (const tip of tips) tip.dispose()
				expect(panels.map((panel) => panel.isConnected)).toStrictEqual([false, false])
			} finally {
				for (const tip of tips) tip.dispose()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.for([
		...VUE_ENGINES,
		// These engines have no factory, so the engine table holds no row of them.
		buildVueEngine({
			name: 'VeneerListbox',
			markup: () => renderListboxFixture().root.innerHTML,
			host: '[data-vn-autocomplete]',
			text: 'label',
			create: (element: HTMLElement) =>
				new VeneerListbox(readListboxAnatomy(element), { select: () => {} }),
			act: (listbox) => listbox.show(),
			settled: (listbox) => listbox.shown,
		}),
		buildVueEngine({
			name: 'VeneerMenu',
			markup: () =>
				'<div class="dropdown"><button class="dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" data-vn-menu data-vn-targets="end-row">Actions</button><div class="dropdown-menu"><button class="dropdown-item" type="button">Rename</button></div></div><p id="end-row" tabindex="0">Bay 4</p>',
			host: '[data-vn-menu]',
			text: 'p',
			create: (element: HTMLElement) =>
				createVeneerMenuPlugin().create(element, new VeneerRegistry(document)),
			act: (menu) => menu.dropdown.show(),
			settled: (menu) => menu.dropdown.isShown(),
		}),
		buildVueEngine({
			name: 'VeneerOverflow',
			markup: () =>
				'<nav class="nav flex-nowrap" style="width: 200px" data-vn-overflow><a class="nav-link" style="min-width: 120px" href="#parcels">Parcels</a><a class="nav-link" style="min-width: 120px" href="#claims">Claims</a><div class="dropdown" data-vn-overflow-more hidden><button class="nav-link dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">More</button><div class="dropdown-menu"></div></div></nav>',
			host: '[data-vn-overflow]',
			text: 'a',
			create: (element: HTMLElement) =>
				createVeneerOverflowPlugin().create(element, new VeneerRegistry(document)),
			settled: (overflow) => overflow.element.querySelector('.dropdown-menu a') !== null,
		}),
		buildVueEngine({
			name: 'VeneerRove',
			markup: () =>
				'<div role="toolbar" aria-label="Manifest" data-vn-rove><button type="button">Print</button><button type="button">Share</button></div>',
			host: '[data-vn-rove]',
			text: 'button',
			create: (element: HTMLElement) =>
				createVeneerRovePlugin().create(element, new VeneerRegistry(document)),
			settled: (rove) => rove.current !== undefined,
		}),
	])(
		'fires no event at the teardown of $name, keeps each value, and restores the markup but for the listed leftovers',
		async ({ name, release }) => {
			const { authored, written, left, values, heard } = await release()
			expect(heard).toStrictEqual([])
			expect(values[1]).toStrictEqual(values[0])
			expect(written).not.toBe('')
			// The state of a replacement stays as Bootstrap leaves it; a last text, a text of the reader, and an own model stay.
			// The first list of a row holds what stays, and the second one the authored lines that it replaced.
			const stays: Readonly<
				Record<string, readonly [left: readonly string[], replaced: readonly string[]]>
			> = {
				createBootstrapScrollspy: [['nav-link active'], ['id="first-link" class="nav-link"']],
				createBootstrapDropdown: [
					['dropdown-toggle show', 'dropdown-menu show'],
					['btn-secondary dropdown-toggle"', 'class="dropdown-menu"'],
				],
				createBootstrapAlert: [['class="alert fade"'], ['class="alert fade show"']],
				createBootstrapButton: [['btn-primary active'], ['class="btn btn-primary"']],
				createBootstrapToast: [['class="toast"'], ['class="toast hide"']],
				createBootstrapModal: [['style="display: none;"'], ['id="modal" tabindex="-1"']],
				createVeneerTable: [['<th hidden="">', 'Identity</th>'], []],
				createVeneerTime: [['ago</time>'], ['</time>']],
				createVeneerClock: [
					['datetime="', '</time>'],
					['<time data-vn-clock="">', '</time>'],
				],
				createVeneerTimer: [['00:00:00.0'], ['</span>']],
				createVeneerEditor: [['<p>', 'Seal</p>'], []],
				createVeneerPopout: [['src="blob:'], ['<video id="camera" muted="">']],
				createVeneerPalette: [['aria-hidden="true"'], ['data-vn-palette=""']],
				createVeneerTagger: [['ops@example.test', 'ops@example.test'], []],
			}
			const [before, after] = [authored, left].map((markup) =>
				// The table fixture writes these marks and the hidden header cell for its own model.
				markup.replaceAll(/ (?:style|class)=""| data-table-[a-z]+="[^"]*"/gu, '').split(/(?<=>)/u),
			)
			const [kept, replaced] = stays[name] ?? [[], []]
			expect(after?.filter((line) => !before?.includes(line))).toStrictEqual(
				kept.map((text) => expect.stringContaining(text)),
			)
			expect(before?.filter((line) => !after?.includes(line))).toStrictEqual(
				replaced.map((text) => expect.stringContaining(text)),
			)
			// The other lines stand in their order, each as often as the page wrote it.
			expect(after?.filter((line) => before?.includes(line))).toStrictEqual(
				before?.filter((line) => after?.includes(line)),
			)
		},
	)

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
							results: expected.map((value, index) => ({
								path: 'host',
								property: String(index),
								value,
							})),
						},
					],
					[
						{
							label: 'touch-ownership',
							results: actual.map((value, index) => ({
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
			tip.dispose()
			dropdown.dispose()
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
			expect(initial.isDisposed()).toBe(true)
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
			replacement.dispose()
			initial.dispose()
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
						() => tooltip.phase === 'shown' && dropdown.isShown(),
					)
					const panel = requireValue(tooltip.tip)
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
					expect(tooltip.isShown()).toBe(true)
					expect(dropdown.isShown()).toBe(!closeFirst)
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
						() => tooltip.phase === 'hidden' && !dropdown.isShown(),
					)
					expect(fixture.toggle.style.getPropertyValue('anchor-name')).toBe('--author-menu')
					expect(fixture.toggle.getAttribute('aria-describedby')).toBe('author-help')
					expect(document.activeElement).toBe(outside)
				} finally {
					tooltip.dispose()
					dropdown.dispose()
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
				!source.includes('ledger.rows.filter((row) => row.scenario === scenario)') &&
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
			expect(alert.isDisposed()).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#pressed')).click()
			const button = createBootstrapButton(
				requireValue(root.querySelector<HTMLElement>('#pressed')),
			)
			expect(button.isActive()).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#open-modal')).click()
			const modal = createBootstrapModal(requireValue(root.querySelector<HTMLElement>('#dialog')))
			await waitForCondition('modal opened', () => modal.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('#menu')).click()
			const dropdown = createBootstrapDropdown(
				requireValue(root.querySelector<HTMLElement>('#menu')),
			)
			expect(dropdown.isShown()).toBe(true)
			requireValue(root.querySelector<HTMLElement>('#hint')).click()
			await waitForCondition('tooltip opened', () => tooltip.isShown())
			expect(tooltip.isShown()).toBe(true)
			expect(dropdown.isShown()).toBe(false)
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="modal"]')).click()
			await waitForCondition(
				'modal and tooltip closed',
				() => modal.phase === 'hidden' && !tooltip.isShown(),
			)
			requireValue(root.querySelector<HTMLElement>('#expand')).click()
			const collapse = createBootstrapCollapse(
				requireValue(root.querySelector<HTMLElement>('#details')),
			)
			await waitForCondition('collapse opened', () => collapse.phase === 'shown')
			requireValue(root.querySelector<HTMLElement>('#message-tab')).click()
			const tab = createBootstrapTab(requireValue(root.querySelector<HTMLElement>('#message-tab')))
			expect(tab.isActive()).toBe(true)
			expect(tab.pane?.id).toBe('message-pane')
			requireValue(root.querySelector<HTMLElement>('[data-bs-dismiss="toast"]')).click()
			const toast = createBootstrapToast(requireValue(root.querySelector<HTMLElement>('#message')))
			expect(toast.isShown()).toBe(false)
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
			await waitForCondition('popover opened', () => popover.isShown())
			expect(popover.isShown()).toBe(true)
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
				expect(component.isDisposed()).toBe(true)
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
			expect(inner.isActive()).toBe(true)
			dropdown.toggle.click()
			const menu = createBootstrapDropdown(dropdown.toggle)
			expect(menu.isShown()).toBe(true)
			outerButton.element.click()
			expect(menu.isShown()).toBe(false)
			const outer = createBootstrapButton(outerButton.element)
			expect(outer.isActive()).toBe(true)
			nestedScope.destroy()
			expect(inner.isDisposed()).toBe(true)
			expect(menu.isDisposed()).toBe(true)
			expect(outer.isDisposed()).toBe(false)
			outerButton.element.click()
			expect(outer.isActive()).toBe(false)
			nestedButton.element.click()
			expect(notifications.count).toBe(2)
			const replacement = createBootstrapButton(nestedButton.element)
			expect(replacement).not.toBe(inner)
			documentScope.destroy()
			expect(outer.isDisposed()).toBe(true)
			expect(replacement.isDisposed()).toBe(true)
		} finally {
			createBootstrapModal(modal.element).dispose()
			nestedScope.destroy()
			documentScope.destroy()
			root.remove()
		}
	})

	describe('the checks of proof.md', () => {
		it('moves the focus into a modal, an offcanvas, and a dropdown by a key on its control, and returns it on Escape', async () => {
			const root = render(
				'<button id="proof-modal-opener" data-bs-toggle="modal" data-bs-target="#proof-modal">Open</button><div class="modal" id="proof-modal" tabindex="-1" aria-label="Proof"><div class="modal-dialog"><div class="modal-content"><button>Close</button></div></div></div><button id="proof-panel-opener" data-bs-toggle="offcanvas" data-bs-target="#proof-panel">Open</button><div class="offcanvas offcanvas-start" id="proof-panel" tabindex="-1" aria-label="Proof"><button>Close</button></div><div class="dropdown"><button id="proof-menu-toggle" data-bs-toggle="dropdown">Open</button><div class="dropdown-menu"><button class="dropdown-item" id="proof-item">First</button><button class="dropdown-item">Second</button></div></div>',
			)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				for (const { opener, key, inside } of [
					{ opener: '#proof-modal-opener', key: '{Enter}', inside: '#proof-modal' },
					{ opener: '#proof-panel-opener', key: '{Enter}', inside: '#proof-panel' },
					{ opener: '#proof-menu-toggle', key: '{ArrowDown}', inside: '#proof-item' },
				]) {
					const control = requireValue(root.querySelector<HTMLElement>(opener))
					control.focus()
					await userEvent.keyboard(key)
					await waitForCondition(
						`the focus moves to ${inside}`,
						() => document.activeElement === root.querySelector(inside),
					)
					await userEvent.keyboard('{Escape}')
					await waitForCondition(
						`the focus returns to ${opener}`,
						() => document.activeElement === control,
					)
					expect(root.querySelector('.show')).toBeNull()
				}
			} finally {
				scope.destroy()
				root.remove()
			}
		})

		it('writes the value of each list field on Enter, and closes the list alone on Escape in an open modal', async () => {
			for (const { name, letters, value, others, place, create } of PROOF_LISTS) {
				const { element } = buildModal()
				const { root, host, input } = place()
				requireValue(element.querySelector('.modal-content')).append(root)
				document.body.append(element)
				const modal = createBootstrapModal(element)
				const field = create(host)
				try {
					modal.show()
					await waitForCondition(
						`the ${name} stands in a shown modal`,
						() => modal.phase === 'shown',
					)
					input.focus()
					await userEvent.keyboard(`${letters}{ArrowDown}{Enter}`)
					const form = requireValue(root instanceof HTMLFormElement ? root : undefined)
					expect([...new FormData(form).values()]).toContain(value)
					await userEvent.keyboard(`{Control>}a{/Control}${others}`)
					expect([name, field.shown]).toEqual([name, true])
					await userEvent.keyboard('{Escape}')
					expect([name, field.shown, modal.phase]).toEqual([name, false, 'shown'])
					expect(document.activeElement).toBe(input)
				} finally {
					field.destroy()
					modal.dispose()
					element.remove()
				}
			}
		})

		it('puts the option of each list field in the form by one press and by one tap, with the focus in the field', async () => {
			const readings: string[] = []
			for (const { name, letters, value, place, create } of PROOF_LISTS) {
				for (const [way, pick] of PROOF_PICKS) {
					const { root, host, input, frame } = place()
					const form = requireValue(root instanceof HTMLFormElement ? root : undefined)
					// Bootstrap's sheet alone hides an open popover, which the Veneer sheet shows.
					const sheet = adoptSheet('.dropdown-menu:popover-open { display: block }')
					const field = create(host)
					try {
						input.focus()
						await userEvent.keyboard(letters)
						expect([...new FormData(form).values()]).not.toContain(value)
						await pick(requireValue(frame.querySelector<HTMLElement>(`[data-vn-value="${value}"]`)))
						await waitForCondition(`the ${way} commits the ${name}`, () =>
							[...new FormData(form).values()].includes(value),
						)
						readings.push(
							`${name} ${way}: ${field.shown ? 'open' : 'closed'}, ${document.activeElement === input ? 'focused' : 'left'}`,
						)
					} finally {
						await releaseTouch()
						field.destroy()
						sheet.release()
						root.remove()
					}
				}
			}
			expect(readings).toEqual([
				'autocomplete press: closed, focused',
				'autocomplete tap: closed, focused',
				'combobox press: closed, focused',
				'combobox tap: closed, focused',
				'tagger press: open, focused',
				'tagger tap: open, focused',
			])
		})

		it('aborts the running query of each list engine on destroy() and changes nothing on its late answer', async () => {
			for (const { name, letters, place, create } of [...PROOF_LISTS, PROOF_PALETTE]) {
				const { root, host, input, frame } = place()
				host.setAttribute('data-vn-filter', 'none')
				host.setAttribute('data-vn-debounce', '0')
				const signals: AbortSignal[] = []
				const answer = Promise.withResolvers<void>()
				const field = create(host, ({ detail }) => {
					signals.push(detail.signal)
					return answer.promise
				})
				try {
					input.focus()
					await userEvent.keyboard(letters)
					await waitForCondition(`the ${name} asks`, () => signals.length > 0)
					expect([name, signals.at(-1)?.aborted]).toEqual([name, false])
					field.destroy()
					expect([name, signals.at(-1)?.aborted]).toEqual([name, true])
					requireValue(frame.querySelector('[role="listbox"]')).innerHTML =
						'<div role="option" class="dropdown-item">Late</div>'
					host.setAttribute('aria-busy', 'false')
					const before = [root.outerHTML, input.value]
					answer.resolve()
					await waitForDelay(60)
					expect([root.outerHTML, input.value]).toEqual(before)
					expect([name, frame.matches(':popover-open')]).toEqual([name, false])
				} finally {
					field.destroy()
					root.remove()
				}
			}
		})

		it('gives a row of tabs, a VeneerRove, a VeneerTree, and a VeneerCalendar one Tab stop, and moves inside it by an arrow key', async () => {
			for (const { markup, key } of [
				{
					markup:
						'<div class="nav nav-tabs" role="tablist"><button class="nav-link active" role="tab" data-bs-toggle="tab" data-bs-target="#proof-one" aria-selected="true">One</button><button class="nav-link" role="tab" data-bs-toggle="tab" data-bs-target="#proof-two" aria-selected="false">Two</button></div>',
					key: '{ArrowRight}',
				},
				{
					markup:
						'<div role="toolbar" aria-label="Text" data-vn-rove><button>Bold</button><button>Italic</button></div>',
					key: '{ArrowRight}',
				},
				{
					markup:
						'<div role="tree" aria-label="Folders" data-vn-tree><a role="treeitem" aria-level="1" href="#proof-first">First</a><a role="treeitem" aria-level="1" href="#proof-second">Second</a></div>',
					key: '{ArrowDown}',
				},
				{ markup: '<div data-vn-calendar></div>', key: '{ArrowRight}' },
			]) {
				const root = render(
					`<button>Before</button>${markup}<div class="tab-content"><div class="tab-pane active show" id="proof-one"></div><div class="tab-pane" id="proof-two"></div></div><button>After</button>`,
				)
				const part = requireValue(root.children[1])
				const calendars = [...root.querySelectorAll<HTMLElement>('[data-vn-calendar]')].map(
					(host) => createVeneerCalendar(host),
				)
				const scope = createVeneer(root, {
					plugins: [
						...createBootstrapPlugins(),
						createVeneerRovePlugin(),
						createVeneerTreePlugin(),
					],
				})
				try {
					root.querySelector('button')?.focus()
					await userEvent.keyboard('{Tab}')
					const stop = document.activeElement
					expect([markup, part.contains(stop)]).toEqual([markup, true])
					await userEvent.keyboard('{Tab}')
					expect(document.activeElement).toBe(root.lastElementChild)
					await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
					expect(document.activeElement).toBe(stop)
					await userEvent.keyboard(key)
					expect([markup, part.contains(document.activeElement)]).toEqual([markup, true])
					expect(document.activeElement).not.toBe(stop)
				} finally {
					scope.destroy()
					for (const calendar of calendars) calendar.destroy()
					root.remove()
				}
			}
		})

		it('changes the aria-valuenow of the separator of a VeneerSplitter and of a VeneerResizer by an arrow key', async () => {
			const panes = renderSplitterFixture()
			const columns = renderResizerFixture()
			const splitter = createVeneerSplitter(panes.host)
			const resizer = createVeneerResizer(columns.table)
			try {
				for (const separator of [panes.separator, requireValue(columns.separators[0])]) {
					const before = requireValue(separator.getAttribute('aria-valuenow') ?? undefined)
					separator.focus()
					await userEvent.keyboard('{ArrowRight}')
					expect(Number(separator.getAttribute('aria-valuenow'))).toBeGreaterThan(Number(before))
				}
			} finally {
				resizer.destroy()
				splitter.destroy()
				columns.host.remove()
				panes.host.remove()
			}
		})

		it('sends nothing from a form with an empty required field, focuses the field under its message, and acts on one press of the next button', async () => {
			// The input stands in a part of its own, so Bootstrap's sibling rule leaves the message to the engine.
			const root = render(
				'<form data-vn-form aria-label="Vessel"><div><input class="form-control" name="vessel" aria-label="Vessel" required></div><div class="invalid-feedback" data-vn-feedback="vessel">Enter the name of the vessel.</div><button type="submit">Save</button><button type="button">Cancel</button></form>',
			)
			const host = requireValue(root.querySelector('form'))
			const [save, cancel] = [...host.querySelectorAll('button')]
			const words = requireValue(root.querySelector<HTMLElement>('.invalid-feedback'))
			const sends = createRecorder<readonly [Event]>()
			const presses = createRecorder<readonly [Event]>()
			host.addEventListener('formdata', sends.handler)
			host.addEventListener(VENEER_FORM_EVENTS.submit, sends.handler)
			requireValue(cancel).addEventListener('click', presses.handler)
			const form = createVeneerForm(host)
			try {
				expect(words.checkVisibility()).toBe(false)
				await userEvent.click(requireValue(save))
				expect(sends.count).toBe(0)
				expect(document.activeElement).toBe(host.querySelector('input'))
				expect(words.checkVisibility()).toBe(true)
				expect(words.innerText).toBe('Enter the name of the vessel.')
				await userEvent.click(requireValue(cancel))
				expect(presses.count).toBe(1)
			} finally {
				form.destroy()
				root.remove()
			}
		})

		it('clears the page of an open modal when its scope is destroyed', async () => {
			const root = render(
				'<button data-bs-toggle="modal" data-bs-target="#proof-open">Open</button><div class="modal fade" id="proof-open" tabindex="-1" aria-label="Proof"><div class="modal-dialog"><div class="modal-content">Open</div></div></div>',
			)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				await userEvent.click(requireValue(root.querySelector('button')))
				await waitForCondition(
					'the modal shows',
					() => document.querySelector('.modal-backdrop.show') !== null,
				)
				expect(document.body.classList.contains('modal-open')).toBe(true)
				expect(document.body.style.overflow).toBe('hidden')
				scope.destroy()
				expect(document.querySelector('.modal-backdrop')).toBeNull()
				expect(document.body.classList.contains('modal-open')).toBe(false)
				expect(document.body.style.overflow).toBe('')
			} finally {
				scope.destroy()
				root.remove()
			}
		})
	})

	it('moves by the keys, stops at the ends, and takes the items that rove.md rules', () => {
		const matrix = parseMatrix('rove', roveMatrix)
		const keys = buildMatrixSubjects({
			way: Object.keys(ROVE_WAYS),
			key: Object.keys(ROVE_KEYS),
		}).map((subject): MatrixCase => {
			const root = render(
				`<div role="toolbar" ${ROVE_WAYS[String(subject.way)] ?? ''}>${['first', 'back', 'nothing', 'forward', 'last'].map((name) => `<button>${name}</button>`).join('')}</div>`,
			)
			const rove = createVeneerRovePlugin().create(
				requireValue(root.querySelector<HTMLElement>('div')),
				new VeneerRegistry(document),
			)
			try {
				const start = requireValue(root.querySelectorAll('button')[2])
				start.focus()
				start.dispatchEvent(
					new KeyboardEvent('keydown', {
						...ROVE_KEYS[String(subject.key)],
						bubbles: true,
						cancelable: true,
					}),
				)
				return { subject, observed: { asks: readRove(root).focus } }
			} finally {
				rove.destroy()
				root.remove()
			}
		})
		const ends = buildMatrixSubjects({
			at: ['first', 'last'],
			turn: ['back', 'forward'],
			wraps: [true, false],
		})
			.filter(({ at, turn }) => (at === 'first') === (turn === 'back'))
			.map((subject): MatrixCase => {
				const root = render(
					'<div role="toolbar"><button>first</button><button>middle</button><button>last</button></div>',
				)
				const rove = createVeneerRovePlugin({ wrap: subject.wraps === true }).create(
					requireValue(root.querySelector<HTMLElement>('div')),
					new VeneerRegistry(document),
				)
				try {
					const start = requireValue(
						[...root.querySelectorAll('button')].find((item) => item.textContent === subject.at),
					)
					start.focus()
					start.dispatchEvent(
						new KeyboardEvent('keydown', {
							...ROVE_KEYS[subject.turn === 'back' ? 'left' : 'right'],
							bubbles: true,
							cancelable: true,
						}),
					)
					return { subject, observed: { to: readRove(root).focus } }
				} finally {
					rove.destroy()
					root.remove()
				}
			})
		const items = buildMatrixSubjects({ kind: Object.keys(ROVE_KINDS) }).map(
			(subject): MatrixCase => {
				const root = render(
					`<div role="toolbar"><button>first</button>${ROVE_KINDS[String(subject.kind)] ?? ''}<button>last</button></div>`,
				)
				const rove = createVeneerRovePlugin().create(
					requireValue(root.querySelector<HTMLElement>('div')),
					new VeneerRegistry(document),
				)
				try {
					const start = requireValue(root.querySelector('button'))
					const item = requireValue(root.querySelector('[data-kind]'))
					start.focus()
					start.dispatchEvent(
						new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
					)
					return {
						subject,
						observed: {
							order: document.activeElement === item ? 'joins' : 'passed',
							stop: item.hasAttribute('tabindex') ? 'shared' : 'own',
						},
					}
				} finally {
					rove.destroy()
					root.remove()
				}
			},
		)
		const kept = filterMatrixRows(matrix, (row) => row.section === 'Keys')
		expect([keys.length, ends.length, items.length]).toStrictEqual([21, 4, 8])
		expect([
			...scanMatrixCases(kept, keys),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Ends'),
				ends,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Items'),
				items,
			),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(kept, 'rove-3', 'asks', 'back'), keys),
		).not.toStrictEqual([])
	})

	it('opens and closes the menus of a bar, and moves the focus, as rove.md rules for a key and a mouse', () => {
		const matrix = filterMatrixRows(
			parseMatrix('rove', roveMatrix),
			(row) => row.section === 'Menus of a bar',
		)
		const cases = buildMatrixSubjects({
			role: ['menubar', 'toolbar'],
			menu: ['closed', 'open'],
			by: ['key', 'mouse', 'under'],
			seat: ['item', 'inside'],
			next: Object.keys(ROVE_NEXT),
		})
			.filter(({ menu, seat }) => menu === 'open' || seat === 'item')
			.map((subject): MatrixCase => {
				const root = render(
					`<div role="${subject.role}" data-vn-rove><div class="dropdown"><button data-from data-bs-toggle="dropdown">From</button><div class="dropdown-menu"><button class="dropdown-item">Inner</button></div></div>${ROVE_NEXT[String(subject.next)] ?? ''}</div>`,
				)
				const scope = createVeneer(root, {
					plugins: [...createBootstrapPlugins(), createVeneerRovePlugin()],
				})
				const from = requireValue(root.querySelector<HTMLElement>('[data-from]'))
				const next = requireValue(root.querySelector<HTMLElement>('[data-next]'))
				const inner = requireValue(root.querySelector<HTMLElement>('.dropdown-item'))
				try {
					const dropdown = createBootstrapDropdown(from)
					dropdown[subject.menu === 'open' ? 'show' : 'hide']()
					const seat = subject.seat === 'item' ? from : inner
					seat.focus()
					const target = subject.by === 'key' ? seat : next
					target.dispatchEvent(
						subject.by === 'key'
							? new KeyboardEvent('keydown', {
									key: 'ArrowRight',
									bubbles: true,
									cancelable: true,
								})
							: createPointerEvent(subject.by === 'under' ? 'pointerover' : 'pointermove', {
									bubbles: true,
									pointerType: 'mouse',
								}),
					)
					const open = [
						...(dropdown.isShown() ? ['kept'] : []),
						...(next.classList.contains('show') ? ['next'] : []),
					]
					expect([seat, next]).toContain(document.activeElement)
					return {
						subject,
						observed: {
							opens: open.join(' ') || 'nothing',
							focus: document.activeElement === next ? 'next' : 'kept',
						},
					}
				} finally {
					scope.destroy()
					root.remove()
				}
			})
		expect(cases).toHaveLength(36)
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(matrix, 'rove-26', 'opens', 'nothing'), cases),
		).not.toStrictEqual([])
	})

	it('folds the count of items that overflow.md rules at each width, at the moment it rules', async () => {
		const matrix = parseMatrix('overflow', overflowMatrix)
		const root = render(OVERFLOW_MARKUP)
		const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
		const strip = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const overflow = createVeneerOverflowPlugin().create(strip, new VeneerRegistry(document))
		const widths: MatrixCase[] = []
		try {
			for (const subject of buildMatrixSubjects({
				width: [400, 320, 319, 310, 309, 230, 229, 150, 149, 70],
			})) {
				await resizeOverflow(frame, Number(subject.width))
				const { menu, more } = readOverflow(strip)
				widths.push({ subject, observed: { folded: menu.length, more } })
			}
		} finally {
			overflow.destroy()
			root.remove()
		}
		const moments: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			change: Object.keys(OVERFLOW_CHANGES),
			during: Object.keys(OVERFLOW_HOLDS),
		})) {
			const page = render(OVERFLOW_MARKUP)
			const host = requireValue(page.querySelector<HTMLElement>('[data-vn-overflow]'))
			requireValue(host.parentElement).style.width = subject.change === 'wider' ? '250px' : '310px'
			const scope = createVeneer(page, {
				plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
			})
			const [hold, free] = requireValue(OVERFLOW_HOLDS[String(subject.during)])
			try {
				await waitForFrame()
				await waitForFrame()
				const before = readOverflow(host).menu.length
				hold(host)
				OVERFLOW_CHANGES[String(subject.change)]?.(host)
				await waitForFrame()
				await waitForFrame()
				const held = readOverflow(host).menu.length === before
				free(host)
				await waitForFrame()
				await waitForFrame()
				expect(readOverflow(host).menu).not.toHaveLength(before)
				moments.push({ subject, observed: { moves: held ? 'after' : 'at once' } })
			} finally {
				scope.destroy()
				page.remove()
			}
		}
		const kept = filterMatrixRows(matrix, (row) => row.section === 'Fit')
		expect(moments).toHaveLength(12)
		expect([
			...scanMatrixCases(kept, widths),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Moment'),
				moments,
			),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(kept, 'overflow-2', 'folded', 2), widths),
		).not.toStrictEqual([])
	})

	it('moves the items that overflow.md rules for a narrower row', async () => {
		const matrix = filterMatrixRows(
			parseMatrix('overflow', overflowMatrix),
			(row) => row.section === 'Moves',
		)
		const cases: MatrixCase[] = []
		for (const [folds, width] of [
			['same', 235],
			['further', 200],
		] as const) {
			const root = render(OVERFLOW_MARKUP)
			const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			frame.style.width = '250px'
			const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
			const moves = createRecorder<readonly [readonly MutationRecord[]]>()
			const observer = new MutationObserver(moves.handler)
			try {
				await waitForFrame()
				await waitForFrame()
				observer.observe(host, { childList: true, subtree: true })
				await resizeOverflow(frame, width)
				const { length } = moves.calls.flatMap(([records]) =>
					records.flatMap(({ addedNodes }) =>
						[...addedNodes].filter((node) => node instanceof Element),
					),
				)
				cases.push({ subject: { folds }, observed: { moved: length } })
			} finally {
				observer.disconnect()
				overflow.destroy()
				root.remove()
			}
		}
		expect(scanMatrixCases(matrix, cases)).toStrictEqual([])
	})

	it('gives each folded item a line of the menu, and its classes back, as overflow.md rules', async () => {
		const observed: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			wears: ['bare', 'd-inline', 'd-inline-block', 'd-inline-flex'],
		})) {
			const root = render(OVERFLOW_BUTTONS)
			const frame = requireValue(root.querySelector<HTMLElement>('[data-frame]'))
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			const links = [...host.querySelectorAll<HTMLElement>(':scope > button[id]')]
			for (const link of links) link.className = `btn btn-body btn-sm ${subject.wears} gap-2`
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
			})
			try {
				await resizeOverflow(frame, 150)
				requireValue(host.querySelector<HTMLElement>('.dropdown-toggle')).click()
				await waitForFrame()
				const folded = links.filter((link) => link.closest('.dropdown-menu'))
				expect(folded.length).toBeGreaterThan(1)
				const width = requireValue(folded[0]?.parentElement).clientWidth
				const full = folded.every(
					(link) =>
						link.getBoundingClientRect().width === width &&
						getComputedStyle(link).display ===
							(subject.wears === 'd-inline-flex' ? 'flex' : 'block'),
				)
				scope.destroy()
				observed.push({
					subject,
					observed: {
						line: full ? 'full' : 'shared',
						back: links.every(
							(link) => link.className === `btn btn-body btn-sm ${subject.wears} gap-2`,
						)
							? 'authored'
							: 'changed',
					},
				})
			} finally {
				scope.destroy()
				root.remove()
			}
		}
		expect(
			scanMatrixCases(
				filterMatrixRows(parseMatrix('overflow', overflowMatrix), (row) => row.section === 'Line'),
				observed,
			),
		).toStrictEqual([])
	})

	it('hands on the focus, marks More, and shows a selected tab as overflow.md rules', async () => {
		const matrix = parseMatrix('overflow', overflowMatrix)
		const seats: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			seat: ['stays', 'folds', 'more'],
			change: ['narrower', 'wider'],
		})) {
			const root = render(OVERFLOW_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			requireValue(host.parentElement).style.width = '310px'
			const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
			try {
				const [stays, , folds] = host.querySelectorAll<HTMLElement>(':scope > li > button')
				const more = requireValue(host.querySelector<HTMLElement>('.dropdown-toggle'))
				const seat = requireValue({ stays, folds, more }[String(subject.seat)])
				seat.focus()
				await waitForFrame()
				OVERFLOW_CHANGES[String(subject.change)]?.(host)
				await waitForFrame()
				await waitForFrame()
				const last = [
					...host.querySelectorAll(':scope > li:not([data-vn-overflow-more]) > button'),
				].at(-1)
				const names = new Map([
					[last, 'last'],
					[more, 'more'],
					[seat, 'kept'],
				])
				seats.push({
					subject,
					observed: {
						focus:
							[...names].find(([element]) => element === document.activeElement)?.[1] ?? 'none',
					},
				})
			} finally {
				overflow.destroy()
				root.remove()
			}
		}
		const marks: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			item: ['row', 'folded'],
			says: Object.keys(OVERFLOW_MARKS),
		})) {
			const root = render(OVERFLOW_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			requireValue(host.parentElement).style.width = '310px'
			const overflow = createVeneerOverflowPlugin().create(host, new VeneerRegistry(document))
			try {
				const link = requireValue(
					host.querySelector(
						subject.item === 'row' ? ':scope > li > button' : '.dropdown-menu button',
					),
				)
				const [name, value] = requireValue(OVERFLOW_MARKS[String(subject.says)])
				link.setAttribute(name, value)
				await waitForFrame()
				const mark = readOverflow(host).more
				expect(host.querySelector('.dropdown-toggle')?.getAttribute('aria-current')).toBe(
					mark === 'current' ? 'true' : null,
				)
				marks.push({ subject, observed: { mark } })
			} finally {
				overflow.destroy()
				root.remove()
			}
		}
		const tabs: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			by: ['key', 'press'],
			item: ['row', 'folded'],
		})) {
			const root = render(OVERFLOW_MARKUP)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
			requireValue(host.parentElement).style.width = '310px'
			const scope = createVeneer(root, {
				plugins: [...createBootstrapPlugins(), createVeneerOverflowPlugin()],
			})
			try {
				const [, lanes, drivers, claims] =
					root.querySelectorAll<HTMLElement>('[data-bs-toggle="tab"]')
				const more = requireValue(host.querySelector<HTMLElement>('.dropdown-toggle'))
				const tab = requireValue(subject.item === 'row' ? drivers : claims)
				// The tab before the one asked for holds the focus, and an open menu shows a folded tab to a press.
				await userEvent.click(requireValue(subject.item === 'row' ? lanes : drivers))
				OVERFLOW_HOLDS[subject.by === 'press' && subject.item === 'folded' ? 'menu' : 'rest']?.[0](
					host,
				)
				await (subject.by === 'key' ? pressKeys('{ArrowRight}') : userEvent.click(tab))
				await waitForFrame()
				expect(tab.getAttribute('aria-selected')).toBe('true')
				tabs.push({
					subject,
					observed: {
						lands:
							[[tab, 'tab'] as const, [more, 'more'] as const].find(
								([element]) => element === document.activeElement,
							)?.[1] ?? 'none',
						menu: readOverflow(host).open ? 'open' : 'closed',
					},
				})
			} finally {
				scope.destroy()
				root.remove()
			}
		}
		const kept = filterMatrixRows(matrix, (row) => row.section === 'Focus')
		expect([seats.length, marks.length, tabs.length]).toStrictEqual([6, 6, 4])
		expect([
			...scanMatrixCases(kept, seats),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Current item'),
				marks,
			),
			...scanMatrixCases(
				filterMatrixRows(matrix, (row) => row.section === 'Tabs'),
				tabs,
			),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(kept, 'overflow-12', 'focus', 'kept'), seats),
		).not.toStrictEqual([])
	})

	it('holds limits, settlements, and construction faults as interval.md rules', async () => {
		const matrix = parseMatrix('interval', intervalMatrix)
		const limits: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			thumb: ['low', 'high'],
			asked: ['inside', 'past'],
			moved: [true, false],
			source: ['input', 'change'],
		})) {
			const lowStart = subject.moved ? 50 : subject.thumb === 'low' ? 70 : 50
			const highStart = subject.moved ? 80 : subject.thumb === 'high' ? 60 : 80
			const { root, host, low, high } = renderIntervalFixture({
				min: 40,
				max: 100,
				step: '5',
				low: lowStart,
				high: highStart,
				gap: 10,
			})
			const interval = createVeneerInterval(host)
			try {
				const target = subject.thumb === 'low' ? low : high
				const before = subject.thumb === 'low' ? interval.low : interval.high
				const asked =
					subject.thumb === 'low'
						? subject.asked === 'inside'
							? subject.moved
								? 65
								: before
							: 90
						: subject.asked === 'inside'
							? subject.moved
								? 70
								: before
							: 45
				const limit = subject.thumb === 'low' ? interval.high - 10 : interval.low + 10
				const seen = createRecorder<readonly [Event]>()
				target.addEventListener(String(subject.source), seen.handler)
				target.value = String(asked)
				target.dispatchEvent(new Event(String(subject.source), { bubbles: true }))
				const after = subject.thumb === 'low' ? interval.low : interval.high
				limits.push({
					subject,
					observed: {
						held:
							after === before
								? 'kept'
								: after === asked
									? 'asked'
									: after === limit
										? 'limit'
										: 'other',
						event: seen.count === 1 ? 'passes' : 'stopped',
					},
				})
			} finally {
				interval.destroy()
				root.remove()
			}
		}
		const settlements: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			source: ['reset', 'restore', 'boot', 'refresh', 'destroyed'],
			fault: ['nothing'],
		}))
			settlements.push({
				subject,
				observed: await driveIntervalSettlement(String(subject.source)),
			})
		const faults: MatrixCase[] = []
		for (const subject of buildMatrixSubjects({
			source: ['boot'],
			fault: ['anatomy', 'options'],
		})) {
			const { root, host } = renderIntervalFixture({
				min: 40,
				max: 100,
				step: '5',
				vertical: subject.fault === 'anatomy',
			})
			try {
				const result = attempt(() =>
					createVeneerInterval(host, subject.fault === 'options' ? { gap: -5 } : {}),
				)
				faults.push({
					subject,
					observed: {
						held: result.success ? 'other' : 'thrown',
						event: 'nothing',
					},
				})
			} finally {
				root.remove()
			}
		}
		const limitsRows = filterMatrixRows(matrix, (row) => row.section === 'Limits')
		const settlementRows = filterMatrixRows(matrix, (row) => row.section === 'Settlement')
		const constructionRows = filterMatrixRows(matrix, (row) => row.section === 'Construction')
		expect([
			...scanMatrixCases(limitsRows, limits),
			...scanMatrixCases(settlementRows, settlements),
			...scanMatrixCases(constructionRows, faults),
		]).toStrictEqual([])
		expect(
			scanMatrixCases(replaceMatrixOutcome(limitsRows, 'interval-5', 'event', 'passes'), limits),
		).not.toStrictEqual([])
	})

	it('holds an edited cell through a sort, a search, and a page, and focuses a refused cell that a search hides after a reveal draws it', async () => {
		const { code } = requireValue(
			readSkillFences(patterns).find((fence) => fence.code.includes('aria-label="Rates"')),
		)
		// The search stands before the form and the pager in its footer, as the section orders.
		const pager =
			'</output><button type="button" data-table-move="previous">Previous</button><button type="button" data-table-move="next">Next</button>'
		const root = render(
			`<input type="search" aria-label="Search lanes" data-table-filter="lane">${code.replace('</output>', pager)}`,
		)
		document.body.append(root)
		const search = requireValue(root.querySelector('input'))
		const form = requireValue(root.querySelector('form'))
		const cells = requireValue(form.querySelector('template'))
		const save = requireValue(form.querySelector<HTMLButtonElement>('[type="submit"]'))
		const lanes = ['Delft', 'Essen', 'Ghent']
		const grid = createGrid(
			{
				key: 'lane',
				columns: [
					{ key: 'lane', cell: 'text', label: 'Lane' },
					{ key: 'rate', cell: 'number', label: 'Rate' },
				],
			},
			{ rows: lanes.map((lane, index) => ({ lane, rate: index + 1 })), limit: 2 },
		)
		const fields = lanes.map((name) => ({
			control: 'number' as const,
			name,
			label: `Rate, ${name}`,
			rule: { required: true },
		}))
		const model = createForm({ fields }, { values: { Delft: 1, Essen: 2, Ghent: 3 } })
		const feedback = new Map(fields.map(({ name }) => [name, document.createElement('div')]))
		const receipts: FormSubmission[] = []
		const table = createVeneerTable(requireValue(form.querySelector('table')), grid, {
			binding: {
				scope: root,
				row: (element, { lane }) => {
					if (element.cells.length > 0) return
					element.append(cells.content.cloneNode(true))
					const name = String(lane)
					const input = element.querySelector('input')
					element.querySelector('th')?.append(name)
					input?.setAttribute('name', name)
					input?.setAttribute('aria-label', `Rate, ${name}`)
					input?.after(feedback.get(name) ?? '')
				},
			},
		})
		const adapter = createVeneerForm(form, {
			document: model,
			binding: {
				defer: true,
				feedback,
				reveal: (name) => {
					grid.filter.remove()
					grid.pagination.move(requireValue(grid.pagination.locate(name)))
					table.binding.refresh()
				},
				on: { submit: (receipt) => receipts.push(receipt) },
			},
		})
		try {
			await userEvent.fill(requireValue(form.querySelector('input')), '14')
			for (const [act, shown] of RATE_VIEWS) {
				await act(grid, root)
				await expect
					.poll(() =>
						Array.from(
							form.querySelectorAll('input'),
							(input) =>
								`${input.name} ${input.value} ${input.hasAttribute('data-vn-changed') ? 'changed' : 'saved'}`,
						),
					)
					.toStrictEqual(shown)
				expect([model.values.Delft, grid.rows.row('Delft')?.rate]).toStrictEqual([14, 1])
			}

			// The search hides the refused cell, which stands on the second page without it.
			await userEvent.fill(search, 'Delft')
			model.fill('Ghent', undefined)
			await userEvent.click(save)
			expect([
				document.activeElement?.getAttribute('name'),
				search.value,
				grid.pagination.page,
				receipts.length,
			]).toStrictEqual(['Ghent', '', 2, 0])
			model.fill('Ghent', 9)
			await userEvent.click(save)
			const receipt = requireValue(receipts[0])
			const rows = [...extractChanges(receipt.values, model.baseline)].map((lane) => ({
				lane,
				rate: Number(receipt.values[lane]),
			}))
			expect([grid.rows.update(rows), model.accept(receipt), model.dirty]).toStrictEqual([
				true,
				true,
				false,
			])
			expect(grid.rows.rows().map(({ rate }) => rate)).toStrictEqual([14, 2, 9])
			expect(
				Array.from(
					{ length: 2 },
					(_field, index) =>
						attempt(() =>
							createForm({
								fields: Array.from({ length: 512 + index }, (_entry, place) => ({
									control: 'number',
									name: `lane-${place}`,
									label: `Rate ${place}`,
								})),
							}),
						).success,
				),
			).toStrictEqual([true, false])
		} finally {
			adapter.destroy()
			table.destroy()
			root.remove()
		}
	})

	it('consumes every selected departure', () => {
		expect(ledger.unused).toEqual([])
		expect(ledger.unproven).toEqual([])
	})
})
