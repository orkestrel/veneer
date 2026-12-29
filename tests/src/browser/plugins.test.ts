import type { OracleStep } from '../../setupBrowser.js'
import type { GridInterface } from '@orkestrel/table'
import type {
	ComponentContext,
	BootstrapAlertInterface,
	BootstrapAlertOptions,
	BootstrapButtonInterface,
	BootstrapButtonOptions,
	BootstrapTabOptions,
	BootstrapCarouselInterface,
	BootstrapCollapseInterface,
	BootstrapDropdownInterface,
	BootstrapModalInterface,
	BootstrapOffcanvasInterface,
	BootstrapScrollspyInterface,
	BootstrapTabInterface,
	BootstrapToastInterface,
	BootstrapTooltipInterface,
	BootstrapPopoverInterface,
	BootstrapCarousel,
	BootstrapCollapse,
	BootstrapDropdown,
	BootstrapModal,
	BootstrapOffcanvas,
	BootstrapScrollspy,
	BootstrapTab,
	BootstrapToast,
	BootstrapTooltip,
	BootstrapPopover,
	createBootstrapCarouselPlugin,
	createBootstrapCollapsePlugin,
	createBootstrapDropdownPlugin,
	createBootstrapOffcanvasPlugin,
	createBootstrapScrollspyPlugin,
	createBootstrapTabPlugin,
	createBootstrapToastPlugin,
	PluginInterface,
	VeneerComponentInterface,
	VeneerAutocompleteInterface,
	VeneerComboboxInterface,
	VeneerConfirmInterface,
	VeneerCopierInterface,
	VeneerDragInterface,
	VeneerFollowInterface,
	VeneerStickyInterface,
	VeneerFormInterface,
	VeneerFullscreenEventMap,
	VeneerFullscreenInterface,
	VeneerModeInterface,
	VeneerIntakeInterface,
	VeneerAttachInterface,
	VeneerPaletteInterface,
	VeneerResizerInterface,
	VeneerSplitterInterface,
	VeneerFloaterInterface,
	VeneerIntervalInterface,
	VeneerTableInterface,
	VeneerTaggerInterface,
	VeneerClockInterface,
	VeneerTimeInterface,
	VeneerTimerInterface,
	VeneerPasswordInterface,
	VeneerCalendarInterface,
	VeneerToasterInterface,
	VeneerTreeInterface,
	VeneerWakeEventMap,
	VeneerWakeInterface,
	VeneerWizardInterface,
	VeneerPlayerInterface,
	VeneerPopoutInterface,
	VeneerRoveInterface,
	VeneerOverflowInterface,
	VeneerEditorInterface,
	createVeneerStickyPlugin,
	createVeneerAttachPlugin,
	createVeneerResizerPlugin,
	createVeneerSplitterPlugin,
	createVeneerFloaterPlugin,
	createVeneerIntervalPlugin,
	createVeneerTaggerPlugin,
	createVeneerToasterPlugin,
} from '@src/browser'
import { FormError } from '@orkestrel/form'
import {
	buildSilence,
	createAdapterFormDocument,
	createAdapterTableDocument,
	createPortFormDocument,
} from '../../setupBrowser.js'
import {
	BOOTSTRAP_PLUGIN_SITES,
	DRAG_COMMAND_CASES,
	DRAG_COMMAND_REFUSALS,
	DRAG_COMMAND_STAGES,
	DRAG_GROUP_REFUSALS,
	DRAG_HOST_CASES,
	DRAG_POINTER_ENDS,
	DRAG_TRANSFER_AXES,
	DepartureLedger,
	countCDPListeners,
	createCodeErrorListener,
	createOracle,
	moveNativeDrag,
	moveTouchDrag,
	readCalendarDays,
	readCDPField,
	readDragListeners,
	readDragNames,
	recordTranscript,
	recordWindowErrors,
	releaseNativeDrag,
	runSteps,
	releaseTouchDrag,
	renderComboboxFixture,
	renderDragCommands,
	renderDragGroup,
	renderListboxFixture,
	renderPaletteFixture,
	renderTouchGroup,
	renderTouchList,
	startNativeDrag,
	startTouchDrag,
} from '../../setupBrowser.js'
import { attempt, isFunction, STRING_LIMIT } from '@orkestrel/contract'
import * as engines from '@src/browser'
import { ATTRIBUTE_NAMES } from '@src/core'
import { createRecorder, requireValue, waitForCondition, waitForDelay } from '@orkestrel/test'
import {
	build,
	createDragEvent,
	createKeyboardEvent,
	parkPointer,
	pressKeys,
	readProtocolPoint,
	render,
	sendProtocol,
	sendTouch,
} from '@orkestrel/test/browser'
import {
	BootstrapAlert,
	BootstrapButton,
	VeneerCopier,
	VeneerFullscreen,
	VeneerRegistry,
	createBootstrapAlertPlugin,
	createBootstrapPlugins,
	createBootstrapButtonPlugin,
	createBootstrapModal,
	createBootstrapOffcanvas,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createVeneer,
	VENEER_COPIER_EVENTS,
	createVeneerCopier,
	createVeneerCopierPlugin,
	createVeneerConfirmPlugin,
	createVeneerDrag,
	createVeneerDragPlugin,
	createVeneerForm,
	VENEER_DRAG_EVENTS,
	VENEER_DRAG_SLOP,
	VENEER_FULLSCREEN_EVENTS,
	createVeneerFullscreen,
	createVeneerFullscreenPlugin,
	createVeneerModePlugin,
	createVeneerFormPlugin,
	createVeneerTablePlugin,
	createVeneerClockPlugin,
	createVeneerTimePlugin,
	createVeneerTimerPlugin,
	createVeneerPasswordPlugin,
	createVeneerCalendarPlugin,
	VENEER_TIME_EVENTS,
	VENEER_WAKE_EVENTS,
	createVeneerWake,
	createVeneerWakePlugin,
	createVeneerWizardPlugin,
	createVeneerPlayerPlugin,
	createVeneerPopoutPlugin,
	createVeneerRovePlugin,
	createVeneerOverflowPlugin,
	createVeneerEditorPlugin,
	createVeneerAutocompletePlugin,
	createBootstrapModalPlugin,
	createVeneerPalettePlugin,
	createVeneerComboboxPlugin,
	createVeneerFollowPlugin,
	createVeneerIntakePlugin,
	createVeneerTreePlugin,
	destroyComponent,
} from '@src/browser'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import stylesheet from '../../../dist/src/bootstrap/index.css?raw'

const DRAG_POINTER_ACTIONS = new Map<string, (drag: VeneerDragInterface) => unknown>([
	['release', async () => sendTouch('touchEnd')],
	['Escape', async () => userEvent.keyboard('{Escape}')],
	['destroy', (drag) => drag.destroy()],
])

// Each refusal mutates the rendered command fixture into its refused shape.
const DRAG_REFUSAL_ACTIONS = new Map<
	string,
	(fixture: {
		readonly root: HTMLElement
		readonly item: Element
		readonly button: HTMLButtonElement
	}) => void
>([
	['first previous', ({ button }) => button.setAttribute('command', '--previous')],
	['first first', ({ button }) => button.setAttribute('command', '--first')],
	['last next', () => {}],
	['last last', ({ button }) => button.setAttribute('command', '--last')],
	['disabled item', ({ item }) => item.setAttribute('aria-disabled', 'true')],
	['unknown command', ({ button }) => button.setAttribute('command', '--Next')],
	['outside item', ({ root, button }) => root.append(button)],
	[
		'non-host',
		({ root, button }) => {
			root.id = 'command-nonhost'
			button.setAttribute('commandfor', root.id)
		},
	],
	['missing host', ({ button }) => button.setAttribute('commandfor', 'absent-command-host')],
])

// Each engine that answers a command: the plugin, a page with one button, and the event of the answer.
const COMMAND_ENGINES: ReadonlyArray<
	readonly [engine: string, create: () => PluginInterface, event: string, markup: string]
> = [
	[
		'copier',
		createVeneerCopierPlugin,
		'copy.vn.copier',
		'<p id="command-target">Bay 4</p><button type="button" command="--copy" commandfor="command-target">Run</button>',
	],
	[
		'autocomplete',
		createVeneerAutocompletePlugin,
		'input',
		'<input id="command-target" aria-label="Lane" value="Newark"><button type="button" command="--clear" commandfor="command-target">Run</button>',
	],
	[
		'follow',
		createVeneerFollowPlugin,
		'follow.vn.follow',
		'<div id="command-target" data-vn-follow style="height:80px;overflow:auto"><p style="height:300px">Loaded</p><div data-vn-follow-end></div></div><button type="button" command="--follow" commandfor="command-target">Run</button>',
	],
	[
		'fullscreen',
		createVeneerFullscreenPlugin,
		'enter.vn.fullscreen',
		'<section id="command-target">Yard map</section><button type="button" command="--fullscreen" commandfor="command-target">Run</button>',
	],
	[
		'popout',
		createVeneerPopoutPlugin,
		'enter.vn.popout',
		'<video id="command-target"></video><button type="button" command="--popout" commandfor="command-target">Run</button>',
	],
	[
		'wake',
		createVeneerWakePlugin,
		'acquire.vn.wake',
		'<section id="command-target">Departures</section><button type="button" command="--wake" commandfor="command-target">Run</button>',
	],
	[
		'mode',
		createVeneerModePlugin,
		'change.vn.mode',
		'<section id="command-target">Yard map</section><button type="button" command="--mode" commandfor="command-target" value="dark">Run</button>',
	],
	[
		'drag',
		createVeneerDragPlugin,
		'move.vn.drag',
		'<ul id="command-target" data-vn-drag aria-label="Stops"><li>Newark <button type="button" command="--next" commandfor="command-target">Run</button></li><li>Boston</li></ul>',
	],
	[
		'tree from outside',
		createVeneerTreePlugin,
		'move.vn.tree',
		'<div id="command-target" role="tree" aria-label="Stops" data-vn-tree data-vn-reorder><div role="treeitem" aria-level="1">Newark</div><div role="treeitem" aria-level="1">Boston</div></div><button type="button" command="--next" commandfor="command-target">Run</button>',
	],
	[
		'tree from a row',
		createVeneerTreePlugin,
		'move.vn.tree',
		'<div id="command-target" role="tree" aria-label="Stops" data-vn-tree data-vn-reorder><div role="treeitem" aria-level="1">Newark <button type="button" command="--next" commandfor="command-target">Run</button></div><div role="treeitem" aria-level="1">Boston</div></div>',
	],
	[
		'calendar',
		createVeneerCalendarPlugin,
		'view.vn.calendar',
		'<div id="command-target" data-vn-calendar></div><button type="button" command="--next" commandfor="command-target">Run</button>',
	],
	[
		'wizard',
		createVeneerWizardPlugin,
		'show.vn.wizard',
		'<form id="command-target" data-vn-wizard><fieldset data-vn-wizard-step><legend>Route</legend></fieldset><fieldset data-vn-wizard-step><legend>Load</legend></fieldset><button type="button" command="--next" commandfor="command-target">Run</button></form>',
	],
	[
		'player',
		createVeneerPlayerPlugin,
		'play.vn.player',
		`<section id="command-target" data-vn-player><audio src="${buildSilence(1)}"></audio><button type="button" command="--play" commandfor="command-target">Run</button></section>`,
	],
	[
		'password',
		createVeneerPasswordPlugin,
		'state.vn.password',
		'<div id="command-target" data-vn-password><input type="password" aria-label="Password"><button type="button" command="--reveal" commandfor="command-target">Run</button></div>',
	],
	[
		'intake',
		createVeneerIntakePlugin,
		'click',
		'<div id="command-target" data-vn-intake="command-files"><input type="file" id="command-files" aria-label="Files"></div><button type="button" command="--browse" commandfor="command-target">Run</button>',
	],
	[
		'editor',
		createVeneerEditorPlugin,
		'command.vn.editor',
		'<div id="command-target" data-vn-editor><button type="button" command="--heading" commandfor="command-target">Run</button><div contenteditable="true" role="textbox" aria-label="Note" aria-multiline="true" data-vn-editor-region><p>Yard</p></div></div>',
	],
]

describe('plugin factories', () => {
	it.each(COMMAND_ENGINES)(
		'answers a command press with the engine of its target alone, and refuses one from a button that aria-disabled or the class disabled turns off and that keeps the focus: %s',
		async (_engine, create, name, markup) => {
			const root = render(markup)
			const button = requireValue(root.querySelector('button'))
			const target = requireValue(root.querySelector('#command-target'))
			const heard = createRecorder<readonly [Event]>()
			// The answer goes no further where the page can cancel it, so no dialog and no window opens.
			target.addEventListener(name, (event) => event.preventDefault())
			target.addEventListener(name, heard.handler)
			const bare = createVeneer(root, { plugins: createBootstrapPlugins() })
			try {
				button.focus()
				await pressKeys('{Enter}')
				await waitForDelay(50)
				expect(heard.count).toBe(0)
				bare.destroy()

				const scope = createVeneer(root, { plugins: [create()] })
				try {
					// A log opens at its end, so the reader leaves it before the press.
					await waitForDelay(50)
					target.scrollTo({ top: 0, behavior: 'instant' })
					await waitForDelay(50)
					const started = heard.count
					// A tree takes the focus of its row at its start.
					button.focus()
					for (const [attribute, value] of [
						['aria-disabled', 'true'],
						['class', 'disabled'],
					] as const) {
						button.setAttribute(attribute, value)
						await pressKeys('{Enter}')
						await waitForDelay(50)
						expect([attribute, heard.count, document.activeElement === button]).toStrictEqual([
							attribute,
							started,
							true,
						])
						button.removeAttribute(attribute)
					}

					await pressKeys('{Enter}')
					await waitForCondition('the engine answers', () => heard.count > started)
				} finally {
					scope.destroy()
				}
			} finally {
				bare.destroy()
				root.remove()
			}
		},
	)

	it.each([
		[
			'VeneerAttach',
			engines.VENEER_ATTACH_EVENTS,
			'<div data-vn-intake="hooked-files" data-vn-attach><input type="file" id="hooked-files" multiple><ul data-vn-files></ul></div>',
		],
		[
			'VeneerAutocomplete',
			engines.VENEER_AUTOCOMPLETE_EVENTS,
			'<div data-vn-autocomplete><input type="text" autocomplete="off"><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports"><div role="option">Gdynia</div></div></div></div>',
		],
		['VeneerCalendar', engines.VENEER_CALENDAR_EVENTS, '<div data-vn-calendar></div>'],
		['VeneerClock', engines.VENEER_CLOCK_EVENTS, '<time data-vn-clock></time>'],
		[
			'VeneerCombobox',
			engines.VENEER_COMBOBOX_EVENTS,
			'<div data-vn-combobox><select><option>Gdynia</option></select><input type="text" autocomplete="off" hidden><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports"></div><p data-vn-empty>No port</p></div></div>',
		],
		[
			'VeneerConfirm',
			engines.VENEER_CONFIRM_EVENTS,
			'<button type="button" data-vn-confirm>Remove</button>',
		],
		['VeneerCopier', engines.VENEER_COPIER_EVENTS, '<code>REF-2041</code>'],
		[
			'VeneerDrag',
			engines.VENEER_DRAG_EVENTS,
			'<ul class="list-group" data-vn-drag><li class="list-group-item">Gdynia</li></ul>',
		],
		[
			'VeneerEditor',
			engines.VENEER_EDITOR_EVENTS,
			'<div data-vn-editor><div data-vn-editor-region></div></div>',
		],
		[
			'VeneerFloater',
			engines.VENEER_FLOATER_EVENTS,
			'<div style="position:absolute" data-vn-floater><button type="button" data-vn-grip>Move tools</button><div role="toolbar" aria-label="Tools"></div></div>',
		],
		[
			'VeneerFollow',
			engines.VENEER_FOLLOW_EVENTS,
			'<div data-vn-follow><p>Loaded</p><span data-vn-follow-end></span></div>',
		],
		[
			'VeneerForm',
			engines.VENEER_FORM_EVENTS,
			'<form data-vn-form><input name="port" aria-label="Port"></form>',
		],
		['VeneerFullscreen', engines.VENEER_FULLSCREEN_EVENTS, '<section>Map</section>'],
		[
			'VeneerIntake',
			engines.VENEER_INTAKE_EVENTS,
			'<div data-vn-intake="hooked-file"><input type="file" id="hooked-file"></div>',
		],
		['VeneerMode', engines.VENEER_MODE_EVENTS, '<section data-bs-theme="light">Map</section>'],
		[
			'VeneerOverflow',
			engines.VENEER_OVERFLOW_EVENTS,
			'<ul class="nav" data-vn-overflow><li class="nav-item">Map</li><li class="nav-item dropdown" data-vn-overflow-more><button type="button" data-bs-toggle="dropdown">More</button><ul class="dropdown-menu"></ul></li></ul>',
		],
		[
			'VeneerPalette',
			engines.VENEER_PALETTE_EVENTS,
			'<div class="modal" tabindex="-1" data-vn-palette><input type="text" autocomplete="off"><div class="dropdown-menu"><div role="listbox" aria-label="Actions"><div role="option">Copy</div></div><p data-vn-empty>No action</p></div></div>',
		],
		[
			'VeneerPassword',
			engines.VENEER_PASSWORD_EVENTS,
			'<div data-vn-password><input type="password"></div>',
		],
		[
			'VeneerPlayer',
			engines.VENEER_PLAYER_EVENTS,
			'<section data-vn-player><audio></audio></section>',
		],
		['VeneerPopout', engines.VENEER_POPOUT_EVENTS, '<section>Map</section>'],
		[
			'VeneerResizer',
			engines.VENEER_RESIZER_EVENTS,
			'<table data-vn-resizer><thead><tr><th>Port<span data-vn-separator aria-label="Port width"></span></th><th>Berth</th></tr></thead></table>',
		],
		[
			'VeneerSplitter',
			engines.VENEER_SPLITTER_EVENTS,
			'<div data-vn-splitter><div id="hooked-pane" data-vn-pane="primary"></div><div data-vn-separator aria-label="Ports size"></div><div data-vn-pane="secondary"></div></div>',
		],
		[
			'VeneerTable',
			engines.VENEER_TABLE_EVENTS,
			'<table data-vn-table><thead><tr><th>Port</th></tr></thead><tbody><tr><td>Gdynia</td></tr></tbody></table>',
		],
		[
			'VeneerTagger',
			engines.VENEER_TAGGER_EVENTS,
			'<div data-vn-tagger><select multiple></select><div class="form-control tags"><ul data-vn-tokens aria-label="Ports"></ul><input type="text" autocomplete="off"></div><div class="dropdown-menu" popover="manual"><div role="listbox" aria-label="Ports"></div><p data-vn-empty>No port</p></div></div>',
		],
		['VeneerTime', engines.VENEER_TIME_EVENTS, '<time datetime="2027-03-08T09:00Z"></time>'],
		['VeneerTimer', engines.VENEER_TIMER_EVENTS, '<div data-vn-timer></div>'],
		['VeneerToaster', engines.VENEER_TOASTER_EVENTS, '<div data-vn-toaster></div>'],
		[
			'VeneerTree',
			engines.VENEER_TREE_EVENTS,
			'<div role="tree" aria-label="Ports" data-vn-tree><div role="treeitem" aria-level="1">Gdynia</div></div>',
		],
		['VeneerWake', engines.VENEER_WAKE_EVENTS, '<section>Map</section>'],
		[
			'VeneerWizard',
			engines.VENEER_WIZARD_EVENTS,
			'<form data-vn-wizard><fieldset data-vn-wizard-step><legend>Port</legend></fieldset></form>',
		],
	] as const)(
		'refuses a key of on that names no event of %s, and a listener that is no function, with its options code, from the factory and from the plugin, and reads each listener one time',
		(engine, events, markup) => {
			const names = Object.keys(events)
			const reads = createRecorder<readonly [string]>()
			const registry = new VeneerRegistry(document)
			const on = {}
			for (const name of names)
				Object.defineProperty(on, name, { enumerable: true, get: () => reads.handler(name) })
			const refusals: readonly unknown[] = [
				'changed',
				{ changed: reads.handler },
				{ toString: reads.handler },
				...names.flatMap((name) => [{ [name]: 5 }, { [name]: null }]),
			]
			// VeneerOverflow alone has no factory of its own.
			const doors = [`create${engine}Plugin`, `create${engine}`].filter((name) =>
				isFunction(Reflect.get(engines, name)),
			)
			for (const door of doors) {
				const root = render(markup)
				const host = requireValue(root.querySelector<HTMLElement>(':scope > *'))
				const sources = [...root.querySelectorAll<HTMLTableElement>('[data-vn-table]')].map(
					(table) => createAdapterTableDocument(table),
				)
				const written = root.innerHTML
				const resolvers = sources.map((source) => () => source)
				const plugin: PluginInterface<VeneerComponentInterface> = Reflect.apply(
					Reflect.get(engines, `create${engine}Plugin`),
					undefined,
					resolvers,
				)
				const lead = door.endsWith('Plugin') ? resolvers : [host, ...sources]
				try {
					for (const refusal of refusals) {
						const result = attempt(() => {
							const made = Reflect.apply(Reflect.get(engines, door), undefined, [
								...lead,
								{ on: refusal },
							])
							return door.endsWith('Plugin') ? made.create(host, registry) : made
						})
						expect(result).toMatchObject({
							success: false,
							error: { code: `${engine.slice('Veneer'.length).toUpperCase()}_OPTIONS` },
						})
						expect(root.innerHTML).toBe(written)
						expect(registry.component(plugin, host)).toBeUndefined()
					}
					reads.clear()
					const made = Reflect.apply(Reflect.get(engines, door), undefined, [...lead, { on }])
					expect(door.endsWith('Plugin') ? made.create(host, registry) : made).toBe(
						registry.component(plugin, host),
					)
					expect(reads.calls.flat().toSorted()).toStrictEqual(names.toSorted())
				} finally {
					registry.component(plugin, host)?.destroy()
					root.remove()
				}
			}
		},
	)

	it('refuses an aria-disabled plain clear command before emitting input', () => {
		const root = render(
			'<input id="restricted-clear-input" value="Retained"><button type="button" command="--clear" commandfor="restricted-clear-input" aria-disabled="true">Clear</button>',
		)
		const input = requireValue(root.querySelector('input'))
		const button = requireValue(root.querySelector('button'))
		const inputs = createRecorder<readonly [Event]>()
		input.addEventListener('input', inputs.handler)
		const scope = createVeneer(root, { plugins: [createVeneerAutocompletePlugin()] })
		try {
			button.click()
			expect(input.value).toBe('Retained')
			expect(inputs.count).toBe(0)
			button.removeAttribute('aria-disabled')
			button.click()
			expect(input.value).toBe('')
			expect(inputs.count).toBe(1)
		} finally {
			scope.destroy()
			root.remove()
		}
	})
	it.each(['text', 'search'])(
		'clears a plain %s command with native events and returns focus',
		async (type) => {
			const root = render(
				`<input id="plain-clear-input" type="${type}" value="Harbor"><button type="button" command="--clear" commandfor="plain-clear-input">Clear</button>`,
			)
			document.body.append(root)
			const input = requireValue(root.querySelector('input'))
			const button = requireValue(root.querySelector('button'))
			const inputs = createRecorder<readonly [Event]>()
			const searches = createRecorder<readonly [Event]>()
			const events = createRecorder<readonly [Event]>()
			root.addEventListener('input', inputs.handler)
			root.addEventListener('search', searches.handler)
			root.addEventListener('input', events.handler)
			root.addEventListener('search', events.handler)
			const scope = createVeneer(root, { plugins: [createVeneerAutocompletePlugin()] })
			try {
				await userEvent.click(button)
				expect(input.value).toBe('')
				expect(document.activeElement).toBe(input)
				expect(inputs.count).toBe(1)
				expect(searches.count).toBe(type === 'search' ? 1 : 0)
				expect(events.calls.map(([event]) => event.type)).toEqual(
					type === 'search' ? ['input', 'search'] : ['input'],
				)
				input.value = 'Retained'
				input.readOnly = true
				await userEvent.click(button)
				expect(input.value).toBe('Retained')
				input.readOnly = false
				input.disabled = true
				await userEvent.click(button)
				expect(input.value).toBe('Retained')
				input.disabled = false
				button.setAttribute('aria-disabled', 'true')
				button.click()
				expect(input.value).toBe('Retained')
				button.removeAttribute('aria-disabled')
				const fieldset = document.createElement('fieldset')
				root.prepend(fieldset)
				fieldset.append(input)
				fieldset.disabled = true
				await userEvent.click(button)
				expect(input.value).toBe('Retained')
				expect(inputs.count).toBe(1)
				expect(searches.count).toBe(type === 'search' ? 1 : 0)
				scope.destroy()
				button.click()
				expect(input.value).toBe('Retained')
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('keeps plain clear commands within their scope and excludes other controls', async () => {
		const root = render(
			'<input id="plain-clear-password" type="password" value="Retained"><div id="plain-clear-panel">Retained</div><button type="button" command="--clear" commandfor="plain-clear-password">Clear</button>',
		)
		document.body.append(root)
		const external = document.createElement('input')
		external.id = 'plain-clear-external'
		external.value = 'Retained'
		document.body.append(external)
		const button = requireValue(root.querySelector('button'))
		const input = requireValue(root.querySelector('input'))
		const scope = createVeneer(root, { plugins: [createVeneerAutocompletePlugin()] })
		try {
			await userEvent.click(button)
			expect(input.value).toBe('Retained')
			button.setAttribute('commandfor', 'plain-clear-panel')
			await userEvent.click(button)
			expect(root.querySelector('#plain-clear-panel')?.textContent).toBe('Retained')
			button.setAttribute('commandfor', 'plain-clear-external')
			await userEvent.click(button)
			expect(external.value).toBe('Retained')
			button.setAttribute('commandfor', 'plain-clear-missing')
			await userEvent.click(button)
			expect(input.value).toBe('Retained')
		} finally {
			scope.destroy()
			root.remove()
			external.remove()
		}
	})

	it('stops a plain clear command when an input listener destroys its scope', async () => {
		const root = render(
			'<input id="plain-clear-abort" type="search" value="Harbor"><button type="button" command="--clear" commandfor="plain-clear-abort">Clear</button>',
		)
		document.body.append(root)
		const input = requireValue(root.querySelector('input'))
		const button = requireValue(root.querySelector('button'))
		const searches = createRecorder<readonly [Event]>()
		input.addEventListener('search', searches.handler)
		const scope = createVeneer(root, { plugins: [createVeneerAutocompletePlugin()] })
		input.addEventListener('input', () => scope.destroy(), { once: true })
		try {
			await userEvent.click(button)
			expect(input.value).toBe('')
			expect(searches.count).toBe(0)
			expect(document.activeElement).not.toBe(input)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('refuses aria-disabled engine routes while delivering application clicks', async () => {
		const root = render(
			'<div class="alert show"><button data-bs-dismiss="alert" aria-disabled="true">Dismiss</button></div><pre id="disabled-copy">Text</pre><button command="--copy" commandfor="disabled-copy" aria-disabled="true">Copy</button>',
		)
		document.body.append(root)
		const toggle = requireValue(root.querySelector('button'))
		const copy = requireValue(root.querySelector<HTMLButtonElement>('[command]'))
		const host = requireValue(root.querySelector('pre'))
		const clicks = createRecorder<readonly [Event]>()
		const copies = createRecorder<readonly [Event]>()
		root.addEventListener('click', clicks.handler)
		host.addEventListener(VENEER_COPIER_EVENTS.copy, copies.handler)
		const scope = createVeneer(root, {
			plugins: [createBootstrapAlertPlugin(), createVeneerCopierPlugin()],
		})
		try {
			toggle.click()
			copy.click()
			expect(clicks.count).toBe(2)
			expect(root.querySelector('.alert')).not.toBeNull()
			expect(copies.count).toBe(0)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('clears an autocomplete command through input settling and returns focus', async () => {
		const fixture = renderListboxFixture()
		const button = document.createElement('button')
		button.textContent = 'Clear destination'
		button.setAttribute('command', '--clear')
		button.setAttribute('commandfor', fixture.input.id)
		fixture.root.append(button)
		const scope = createVeneer(fixture.root, { plugins: [createVeneerAutocompletePlugin()] })
		try {
			await userEvent.fill(fixture.input, 'Gd')
			await waitForCondition(
				'suggestions open',
				() => fixture.input.getAttribute('aria-expanded') === 'true',
			)
			await userEvent.click(button)
			expect(fixture.input.value).toBe('')
			expect(document.activeElement).toBe(fixture.input)
			await waitForCondition(
				'clear settles suggestions',
				() => fixture.input.getAttribute('aria-expanded') === 'false',
			)
			fixture.input.value = 'Read only'
			fixture.input.readOnly = true
			await userEvent.click(button)
			expect(fixture.input.value).toBe('Read only')
			fixture.input.readOnly = false
			fixture.input.disabled = true
			await userEvent.click(button)
			expect(fixture.input.value).toBe('Read only')
		} finally {
			scope.destroy()
			fixture.root.remove()
		}
	})

	it('clears a combobox command through its select and returns focus', async () => {
		const fixture = renderComboboxFixture({ value: 'gdansk' })
		fixture.input.id = 'clear-combobox-input'
		const button = document.createElement('button')
		button.textContent = 'Clear selected port'
		button.setAttribute('command', '--clear')
		button.setAttribute('commandfor', fixture.input.id)
		fixture.root.append(button)
		const scope = createVeneer(fixture.root, { plugins: [createVeneerComboboxPlugin()] })
		try {
			expect(fixture.control.value).not.toBe('')
			await userEvent.click(button)
			expect(fixture.control.value).toBe('')
			expect(fixture.input.value).toBe('')
			expect(document.activeElement).toBe(fixture.input)
		} finally {
			scope.destroy()
			fixture.root.remove()
		}
	})
	it.each(['modal', 'offcanvas'])(
		'matches Bootstrap direct SVG %s opener events',
		async (family) => {
			const root = render(
				`<svg data-bs-toggle="${family}" data-bs-target="#svg-panel"><rect /></svg><div id="svg-panel" class="${family}"><div class="modal-dialog"></div></div>`,
			)
			root.tabIndex = -1
			const oracle = await createOracle({
				plugin: family === 'modal' ? 'Modal' : 'Offcanvas',
				markup: root.outerHTML,
			})
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const controller = new AbortController()
			try {
				const transcripts = []
				for (const container of [expectedRoot, root]) {
					container.focus()
					container.addEventListener(`show.bs.${family}`, (event) => event.preventDefault(), {
						signal: controller.signal,
					})
					transcripts.push(
						await recordTranscript(container, (checkpoint) => {
							requireValue(container.querySelector('rect')).dispatchEvent(
								new MouseEvent('click', { bubbles: true, cancelable: true }),
							)
							checkpoint('svg-overlay')
						}),
					)
				}
				expect(
					new DepartureLedger([], 'Veneer').compare(
						requireValue(transcripts[0]),
						requireValue(transcripts[1]),
						[],
					),
				).toEqual({ differences: [], unused: [] })
			} finally {
				controller.abort()
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each([
		[
			'modal',
			'an anchor',
			'<a href="#panel" data-bs-toggle="modal" data-bs-target="#panel">Open</a>',
			true,
		],
		[
			'modal',
			'an area',
			'<area href="#panel" alt="Open" data-bs-toggle="modal" data-bs-target="#panel">',
			true,
		],
		[
			'modal',
			'a button',
			'<button type="button" data-bs-toggle="modal" data-bs-target="#panel">Open</button>',
			false,
		],
		[
			'offcanvas',
			'an anchor',
			'<a href="#panel" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</a>',
			true,
		],
		[
			'offcanvas',
			'an area',
			'<area href="#panel" alt="Open" data-bs-toggle="offcanvas" data-bs-target="#panel">',
			true,
		],
		[
			'offcanvas',
			'a button',
			'<button type="button" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</button>',
			false,
		],
	] as const)(
		'matches Bootstrap %s opener click prevention for %s trigger',
		async (family, _shape, trigger, prevents) => {
			const root = render(
				`${trigger}<div id="panel" class="${family}" data-bs-backdrop="false"><div class="modal-dialog"></div></div>`,
			)
			root.tabIndex = -1
			const oracle = await createOracle({
				plugin: family === 'modal' ? 'Modal' : 'Offcanvas',
				markup: root.outerHTML,
			})
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const controller = new AbortController()
			try {
				const transcripts = []
				for (const container of [expectedRoot, root]) {
					container.focus()
					container.addEventListener(`show.bs.${family}`, (event) => event.preventDefault(), {
						signal: controller.signal,
					})
					transcripts.push(
						await recordTranscript(container, (checkpoint) => {
							const event = new MouseEvent('click', { bubbles: true, cancelable: true })
							requireValue(container.querySelector('[data-bs-toggle]')).dispatchEvent(event)
							checkpoint('opener-click', [
								{ path: '$', property: 'prevented', value: String(event.defaultPrevented) },
							])
						}),
					)
				}
				expect(
					new DepartureLedger([], 'Veneer').compare(
						requireValue(transcripts[0]),
						requireValue(transcripts[1]),
						[],
					),
				).toEqual({ differences: [], unused: [] })
				// Control: both realms reached the toggle route, and only an anchor or area took the click prevention.
				for (const transcript of transcripts) {
					const readings = requireValue(transcript[0]).results
					expect(readings).toContainEqual({
						path: '$',
						property: 'prevented',
						value: String(prevents),
					})
					expect(readings).toContainEqual({
						path: '$/div[1]',
						property: 'events[0].name',
						value: `show.bs.${family}`,
					})
				}
			} finally {
				controller.abort()
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each([
		[
			'an anchor with the disabled class',
			'<a href="#panel" class="disabled" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</a>',
			true,
			false,
		],
		[
			'an area with the disabled class',
			'<area href="#panel" alt="Open" class="disabled" data-bs-toggle="offcanvas" data-bs-target="#panel">',
			true,
			false,
		],
		[
			'a button with the disabled class',
			'<button type="button" class="disabled" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</button>',
			false,
			false,
		],
		[
			'a button with the disabled attribute',
			'<button type="button" disabled data-bs-toggle="offcanvas" data-bs-target="#panel">Open</button>',
			false,
			false,
		],
		[
			'a span with the disabled attribute',
			'<span disabled data-bs-toggle="offcanvas" data-bs-target="#panel">Open</span>',
			false,
			false,
		],
		[
			'a span with disabled set to false',
			'<span disabled="false" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</span>',
			false,
			true,
		],
		[
			'an enabled button',
			'<button type="button" data-bs-toggle="offcanvas" data-bs-target="#panel">Open</button>',
			false,
			true,
		],
	] as const)(
		'matches the refusal of %s as an offcanvas toggle',
		async (_shape, trigger, prevents, opens) => {
			const root = render(
				`${trigger}<div id="panel" class="offcanvas" data-bs-backdrop="false"></div>`,
			)
			root.tabIndex = -1
			const oracle = await createOracle({ plugin: 'Offcanvas', markup: root.outerHTML })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const controller = new AbortController()
			try {
				const transcripts = []
				for (const container of [expectedRoot, root]) {
					container.focus()
					container.addEventListener('show.bs.offcanvas', (event) => event.preventDefault(), {
						signal: controller.signal,
					})
					transcripts.push(
						await recordTranscript(container, (checkpoint) => {
							const event = new MouseEvent('click', { bubbles: true, cancelable: true })
							requireValue(container.querySelector('[data-bs-toggle]')).dispatchEvent(event)
							checkpoint('toggle-click', [
								{ path: '$', property: 'prevented', value: String(event.defaultPrevented) },
							])
						}),
					)
				}
				expect(
					new DepartureLedger([], 'Veneer').compare(
						requireValue(transcripts[0]),
						requireValue(transcripts[1]),
						[],
					),
				).toEqual({ differences: [], unused: [] })
				// Control: a refused toggle dispatches no show event in either realm, and an accepted one dispatches it.
				for (const transcript of transcripts) {
					const readings = requireValue(transcript[0]).results
					expect(readings).toContainEqual({
						path: '$',
						property: 'prevented',
						value: String(prevents),
					})
					expect(readings.some((reading) => reading.property === 'events[0].name')).toBe(opens)
				}
			} finally {
				controller.abort()
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each(
		['modal', 'offcanvas'].flatMap((family) =>
			(
				[
					['an area', '<area href="#panel" alt="Dismiss" data-bs-dismiss="FAMILY">', true, true],
					['an anchor', '<a href="#panel" data-bs-dismiss="FAMILY">Dismiss</a>', true, true],
					[
						'a button',
						'<button type="button" data-bs-dismiss="FAMILY">Dismiss</button>',
						false,
						true,
					],
					[
						'an anchor with the disabled class',
						'<a href="#panel" class="disabled" data-bs-dismiss="FAMILY">Dismiss</a>',
						true,
						false,
					],
					[
						'an area with the disabled class',
						'<area href="#panel" alt="Dismiss" class="disabled" data-bs-dismiss="FAMILY">',
						true,
						false,
					],
					[
						'a button with the disabled class',
						'<button type="button" class="disabled" data-bs-dismiss="FAMILY">Dismiss</button>',
						false,
						false,
					],
					[
						'a button with the disabled attribute',
						'<button type="button" disabled data-bs-dismiss="FAMILY">Dismiss</button>',
						false,
						false,
					],
					[
						'a span with the disabled attribute',
						'<span disabled data-bs-dismiss="FAMILY">Dismiss</span>',
						false,
						false,
					],
					[
						'a span with disabled set to false',
						'<span disabled="false" data-bs-dismiss="FAMILY">Dismiss</span>',
						false,
						true,
					],
				] as const
			).map(
				([shape, trigger, prevents, dismisses]) =>
					[family, shape, trigger.replace('FAMILY', family), prevents, dismisses] as const,
			),
		),
	)(
		'matches the click prevention and refusal of %s %s as a dismiss trigger',
		async (family, _shape, trigger, prevents, dismisses) => {
			const root = render(
				family === 'modal'
					? `<div id="panel" class="modal" tabindex="-1" data-bs-backdrop="false"><div class="modal-dialog"><div class="modal-content">${trigger}</div></div></div>`
					: `<div id="panel" class="offcanvas offcanvas-start" tabindex="-1" data-bs-backdrop="false" data-bs-scroll="true">${trigger}</div>`,
			)
			root.id = 'fixture'
			root.tabIndex = -1
			const oracle = await createOracle({
				plugin: family === 'modal' ? 'Modal' : 'Offcanvas',
				markup: root.outerHTML,
			})
			document.body.append(root)
			const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
			const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('#fixture'))
			try {
				const steps: readonly OracleStep[] = [
					{ action: 'call', selector: '#panel', method: 'show', until: `shown.bs.${family}` },
					dismisses
						? { action: 'click', selector: '[data-bs-dismiss]', until: `hidden.bs.${family}` }
						: { action: 'click', selector: '[data-bs-dismiss]' },
				]
				expectedRoot.focus()
				const expected = await runSteps({ ...oracle, root: expectedRoot }, steps)
				root.focus()
				const actual = await runSteps(
					{
						root,
						call: () => {
							const host = requireValue(root.querySelector<HTMLElement>('#panel'))
							if (family === 'modal') createBootstrapModal(host).show()
							else createBootstrapOffcanvas(host).show()
						},
					},
					steps,
				)
				expect(new DepartureLedger([], 'Veneer').compare(expected, actual, [])).toEqual({
					differences: [],
					unused: [],
				})
				// Control: a refused trigger leaves the panel shown in both realms, and an accepted one hides it.
				for (const transcript of [expected, actual])
					expect(transcript[1]?.results).toContainEqual({
						path: '$',
						property: 'prevented',
						value: String(prevents),
					})
				for (const container of [expectedRoot, root])
					expect(container.querySelector('#panel')?.classList.contains('show')).toBe(!dismisses)
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('matches Bootstrap modal selector failure before click prevention', async () => {
		const root = render('<a href="./page.html" data-bs-toggle="modal">Open</a>')
		root.tabIndex = -1
		const oracle = await createOracle({ plugin: 'Modal', markup: root.outerHTML })
		const expectedRoot = requireValue(oracle.root.querySelector<HTMLElement>('div'))
		const scope = createVeneer(root, { plugins: createBootstrapPlugins() })
		const controller = new AbortController()
		const stops: Array<() => void> = []
		try {
			const transcripts = []
			for (const container of [expectedRoot, root]) {
				container.focus()
				const errors = createRecorder<readonly [string]>()
				const prevention = createRecorder<readonly [boolean]>()
				container.addEventListener(
					'click',
					(event) => {
						prevention.handler(event.defaultPrevented)
						// Record routed cancellation before stopping the fixture's navigation.
						event.preventDefault()
					},
					{ signal: controller.signal },
				)
				stops.push(
					recordWindowErrors(requireValue(container.ownerDocument.defaultView), (event) =>
						errors.handler(event.message),
					),
				)
				transcripts.push(
					await recordTranscript(container, (checkpoint) => {
						const event = new MouseEvent('click', { bubbles: true, cancelable: true })
						requireValue(container.querySelector('a')).dispatchEvent(event)
						checkpoint('modal-selector', [
							{ path: '$', property: 'prevented', value: String(prevention.calls[0]?.[0]) },
							{ path: '$', property: 'errors', value: String(errors.count) },
						])
					}),
				)
			}
			expect(requireValue(transcripts[0])[0]?.results).toEqual(
				expect.arrayContaining([
					{ path: '$', property: 'prevented', value: 'false' },
					{ path: '$', property: 'errors', value: '1' },
				]),
			)
			expect(
				new DepartureLedger([], 'Veneer').compare(
					requireValue(transcripts[0]),
					requireValue(transcripts[1]),
					[],
				),
			).toEqual({ differences: [], unused: [] })
		} finally {
			controller.abort()
			for (const stop of stops) stop()
			scope.destroy()
			oracle.destroy()
			root.remove()
		}
	})
	it('declares tip boot only with an explicit true option', () => {
		for (const factory of [createBootstrapTooltipPlugin, createBootstrapPopoverPlugin]) {
			expect(factory().boot).toBeUndefined()
			expect(factory({ boot: false }).boot).toBeUndefined()
			const plugin = factory({ boot: true })
			expect(plugin.boot?.selector).toBe(`[data-bs-toggle="${plugin.name}"]`)
		}
	})
	it('pins the restricted route list and prevents disabled dismisses before refusing them', () => {
		const restricted = createBootstrapPlugins().flatMap((plugin) =>
			plugin.routes
				.filter(
					(route) =>
						route.selector.includes('data-bs-dismiss') ||
						plugin.name === 'offcanvas' ||
						plugin.name === 'tab',
				)
				.map((route) => ({ plugin, route })),
		)
		expect(restricted.map(({ plugin, route }) => [plugin.name, route.selector])).toEqual([
			['alert', '[data-bs-dismiss="alert"]'],
			['modal', '[data-bs-dismiss="modal"]'],
			['offcanvas', '[data-bs-toggle="offcanvas"]'],
			['offcanvas', '[data-bs-dismiss="offcanvas"]'],
			['tab', '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]'],
			['toast', '[data-bs-dismiss="toast"]'],
		])
		for (const { plugin, route } of restricted) {
			const root = render(
				'<div id="restricted-host" class="alert modal offcanvas toast"><div class="modal-dialog"></div></div><div class="nav"><a class="disabled" href="#restricted-host" data-bs-target="#restricted-host">Trigger</a></div>',
			)
			const trigger = requireValue(root.querySelector<HTMLElement>('a'))
			const host =
				plugin.name === 'tab'
					? trigger
					: requireValue(root.querySelector<HTMLElement>('#restricted-host'))
			const registry = new VeneerRegistry(document)
			try {
				const refused = new MouseEvent('click', { cancelable: true })
				route.execute({ trigger, event: refused, registry })
				expect(refused.defaultPrevented).toBe(true)
				expect(registry.component(plugin, host)).toBeUndefined()
				expect(host.isConnected).toBe(true)
				trigger.classList.remove('disabled')
				route.execute({ trigger, event: new MouseEvent('click', { cancelable: true }), registry })
				expect(
					plugin.name === 'alert'
						? !host.isConnected
						: registry.component(plugin, host) !== undefined,
				).toBe(true)
			} finally {
				for (const retained of [registry.component(plugin, host)].filter(
					(value) => value !== undefined,
				))
					destroyComponent(retained)
				root.remove()
			}
		}
	})
	it('matches every route and boot to the cited Bootstrap creation sites', () => {
		const plugins = createBootstrapPlugins()
		expect(plugins.map((plugin) => plugin.name)).toEqual(
			BOOTSTRAP_PLUGIN_SITES.map((site) => site.name),
		)
		for (const site of BOOTSTRAP_PLUGIN_SITES) {
			const plugin = requireValue(plugins.find((candidate) => candidate.name === site.name))
			expect(plugin.routes.map(({ event, selector }) => ({ event, selector }))).toEqual(site.routes)
			expect(plugin.boot?.selector).toBe(site.boot)
		}
	})
	it('returns named frozen plugins whose guards accept their class and refuse another', () => {
		const registry = new VeneerRegistry(document)
		const other = new BootstrapButton(
			build('button'),
			registry.context(createBootstrapButtonPlugin()),
		)
		const alert = new BootstrapAlert(build('div'), registry.context(createBootstrapAlertPlugin()))
		try {
			for (const plugin of createBootstrapPlugins()) {
				const host = build('div')
				const component = plugin.create(host, registry)
				try {
					expect(Object.isFrozen(plugin)).toBe(true)
					expect(Object.isFrozen(plugin.routes)).toBe(true)
					expect(plugin.is(component)).toBe(true)
					expect(plugin.is(undefined)).toBe(false)
					expect(plugin.is(other)).toBe(plugin.name === 'button')
					expect(registry.component(plugin, host)).toBe(component)
					expect(plugin.is(alert)).toBe(plugin.name === 'alert')
				} finally {
					destroyComponent(component)
				}
			}
		} finally {
			other.dispose()
			alert.dispose()
		}
	})
	it('returns the collection in Bootstrap bundle order', () => {
		expect(createBootstrapPlugins().map((plugin) => plugin.name)).toEqual([
			'alert',
			'button',
			'carousel',
			'collapse',
			'dropdown',
			'modal',
			'offcanvas',
			'popover',
			'scrollspy',
			'tab',
			'toast',
			'tooltip',
		])
	})
	it('registers nothing and attaches nothing when every factory is called', () => {
		const toggle = build('button', { attributes: { 'data-bs-toggle': 'button' } })
		document.body.append(toggle)
		try {
			const plugins = createBootstrapPlugins()
			toggle.click()
			expect(toggle.classList.contains('active')).toBe(false)
			for (const plugin of plugins)
				expect(new VeneerRegistry(document).component(plugin, toggle)).toBeUndefined()
		} finally {
			toggle.remove()
		}
	})

	it('routes the native command to its host only when composed', async () => {
		const root = render(
			'<button type="button" commandfor="copy-host" command="--copy">Copy</button><pre id="copy-host">  command text  </pre><textarea aria-label="Paste command"></textarea>',
		)
		document.body.append(root)
		const button = requireValue(root.querySelector('button'))
		const host = requireValue(root.querySelector('pre'))
		const paste = requireValue(root.querySelector('textarea'))
		const commands = createRecorder<readonly [CommandEvent]>()
		const results = createRecorder<readonly [Event]>()
		host.addEventListener('command', (event) => {
			if (event instanceof CommandEvent) commands.handler(event)
		})
		host.addEventListener(VENEER_COPIER_EVENTS.result, results.handler)
		const bootstrap = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			await userEvent.click(button)
			expect(commands.count).toBe(1)
			expect(commands.calls[0]?.[0].command).toBe('--copy')
			expect(commands.calls[0]?.[0].source).toBe(button)
			expect(results.count).toBe(0)
			expect(
				new VeneerRegistry(document).component(createVeneerCopierPlugin(), host),
			).toBeUndefined()
		} finally {
			bootstrap.destroy()
		}
		const scope = createVeneer(root, { plugins: [createVeneerCopierPlugin()] })
		try {
			await userEvent.click(button)
			await waitForCondition('copy result arrives', () => results.count === 1)
			expect(results.count).toBe(1)
			await userEvent.click(paste)
			await userEvent.keyboard('{Control>}v{/Control}')
			expect(paste.value).toBe('command text')
			const copier = createVeneerCopier(host)
			expect(copier.element).toBe(host)
			scope.destroy()
			expect(copier.destroyed).toBe(true)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('adopts confirmation buttons at boot and on first contact and gates the first press', async () => {
		const root = render('<button type="button" id="confirm-booted" data-vn-confirm>Remove</button>')
		document.body.append(root)
		const clicks = createRecorder<readonly [Event]>()
		root.addEventListener('click', clicks.handler)
		const scope = createVeneer(root, {
			plugins: [createVeneerConfirmPlugin({ describe: () => 'Remove now' })],
		})
		const registry = new VeneerRegistry(document)
		try {
			const booted = requireValue(root.querySelector<HTMLButtonElement>('#confirm-booted'))
			expect(registry.component(createVeneerConfirmPlugin(), booted)?.armed).toBe(false)
			await userEvent.click(booted)
			expect(booted.textContent).toBe(' Remove now')
			expect(clicks.count).toBe(0)
			await userEvent.click(booted)
			expect(booted.textContent).toBe('Remove')
			expect(clicks.count).toBe(1)
			root.insertAdjacentHTML(
				'beforeend',
				'<button type="button" id="confirm-later" data-vn-confirm>Delete</button><button type="button" id="confirm-scripted" data-vn-confirm>Discard</button>',
			)
			const later = requireValue(root.querySelector<HTMLButtonElement>('#confirm-later'))
			const scripted = requireValue(root.querySelector<HTMLButtonElement>('#confirm-scripted'))
			expect(registry.component(createVeneerConfirmPlugin(), later)).toBeUndefined()
			await userEvent.click(later)
			expect(registry.component(createVeneerConfirmPlugin(), later)?.armed).toBe(true)
			expect(clicks.count).toBe(1)
			scripted.click()
			expect(registry.component(createVeneerConfirmPlugin(), scripted)?.armed).toBe(true)
			expect(scripted.textContent).toBe(' Remove now')
			expect(clicks.count).toBe(1)
			scripted.click()
			expect(clicks.count).toBe(2)
			scope.destroy()
			expect(later.textContent).toBe('Delete')
			expect(registry.component(createVeneerConfirmPlugin(), later)).toBeUndefined()
		} finally {
			scope.destroy()
			root.remove()
			await parkPointer()
		}
	})

	it('lays data-vn-confirm-guarded over a plugin guarded option of false and guards the surface', async () => {
		const root = render(
			'<div class="modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><button type="button" class="btn btn-body" data-bs-dismiss="modal" data-vn-confirm data-vn-confirm-guarded>Close</button></div></div></div>',
		)
		document.body.append(root)
		const modalElement = requireValue(root.querySelector<HTMLElement>('.modal'))
		const button = requireValue(root.querySelector<HTMLButtonElement>('button'))
		const plugin = createVeneerConfirmPlugin({ guarded: false })
		const scope = createVeneer(root, { plugins: [plugin] })
		const modal = createBootstrapModal(modalElement, { focus: false })
		try {
			modal.show()
			await waitForCondition('the guarded plugin modal opens', () => modal.phase === 'shown')
			modal.hide()
			expect(modal.isShown()).toBe(true)
			expect(new VeneerRegistry(document).component(plugin, button)?.armed).toBe(true)
		} finally {
			modal.dispose()
			scope.destroy()
			root.remove()
		}
	})

	it('ignores other commands and keeps a nested blank scope inert', async () => {
		const root = render(
			'<div><button type="button" commandfor="nested-copy" command="--copy">Nested copy</button><pre id="nested-copy">nested</pre></div><button type="button" commandfor="other-command" command="--other">Other command</button><pre id="other-command">other</pre>',
		)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerCopierPlugin()] })
		const nested = createVeneer(requireValue(root.querySelector('div')))
		const copies = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_COPIER_EVENTS.copy, copies.handler)
		try {
			for (const button of root.querySelectorAll('button')) await userEvent.click(button)
			expect(copies.count).toBe(0)
			const other = requireValue(root.querySelector<HTMLElement>('#other-command'))
			expect(
				new VeneerRegistry(document).component(createVeneerCopierPlugin(), other),
			).toBeUndefined()
		} finally {
			nested.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('routes a --copy button of a child-frame document through a scope created on that document', () => {
		const frame = build('iframe')
		document.body.append(frame)
		const root = requireValue(frame.contentDocument)
		root.body.innerHTML =
			'<pre id="frame-copy">note</pre><button type="button" command="--copy" commandfor="frame-copy">Copy</button>'
		const host = requireValue(root.querySelector<HTMLElement>('pre'))
		const button = requireValue(root.querySelector('button'))
		const plugin = createVeneerCopierPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			button.click()
			expect(new VeneerRegistry(root).component(plugin, host)).toBeInstanceOf(VeneerCopier)
		} finally {
			scope.destroy()
			frame.remove()
		}
	})

	it('lays the data-vn-copier-format of a copier host over the format of the plugin record, and keeps the record where the host names none', async () => {
		const root = render(
			'<p id="named" data-vn-copier-format="image/svg+xml">Lane <svg aria-label="DSP-2048" width="12" height="8"></svg></p><p id="unknown" data-vn-copier-format="text/rtf">Lane 7</p><p id="plain">Lane 8</p><button command="--copy" commandfor="named">Copy</button><button command="--copy" commandfor="unknown">Copy</button><button command="--copy" commandfor="plain">Copy</button>',
		)
		const results = createRecorder<readonly [CustomEvent<{ readonly format?: string }>]>()
		const scope = createVeneer(root, {
			plugins: [createVeneerCopierPlugin({ format: 'text/html', on: { result: results.handler } })],
		})
		try {
			const formats: Array<string | undefined> = []
			for (const button of root.querySelectorAll('button')) {
				await userEvent.click(button)
				await waitForCondition('the copy ends', () => results.count === formats.length + 1)
				formats.push(results.calls.at(-1)?.[0].detail.format)
			}
			expect(formats).toStrictEqual(['image/svg+xml', 'text/html', 'text/html'])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('routes a --fullscreen button of a child-frame document through a scope created on that document', () => {
		const frame = build('iframe')
		document.body.append(frame)
		const root = requireValue(frame.contentDocument)
		root.body.innerHTML =
			'<pre id="frame-fullscreen">note</pre><button type="button" command="--fullscreen" commandfor="frame-fullscreen">Fullscreen</button>'
		const host = requireValue(root.querySelector<HTMLElement>('pre'))
		const button = requireValue(root.querySelector('button'))
		const plugin = createVeneerFullscreenPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			button.click()
			expect(new VeneerRegistry(root).component(plugin, host)).toBeInstanceOf(VeneerFullscreen)
		} finally {
			scope.destroy()
			frame.remove()
		}
	})

	it.each([
		{ guard: 'prevented', targets: [window], isComposing: false },
		{ guard: 'composing', targets: [], isComposing: true },
	])('keeps a drag a scope routes when its Escape is $guard', ({ targets, isComposing }) => {
		const root = renderDragGroup()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const item = requireValue(host.querySelector<HTMLElement>('li'))
		const grip = requireValue(item.querySelector<HTMLElement>('[draggable]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const stop = new AbortController()
		try {
			for (const target of targets)
				target.addEventListener('keydown', (event) => event.preventDefault(), {
					capture: true,
					signal: stop.signal,
				})
			grip.dispatchEvent(createDragEvent('dragstart', { clientX: 40, clientY: 40 }))
			expect(item.hasAttribute('data-vn-grabbed')).toBe(true)
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape', isComposing }))
			expect(item.hasAttribute('data-vn-grabbed')).toBe(true)
			stop.abort()
			grip.dispatchEvent(createKeyboardEvent('keydown', { key: 'Escape' }))
			expect(item.hasAttribute('data-vn-grabbed')).toBe(false)
		} finally {
			stop.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a touch drop on a host of another group', async () => {
		const { root, source, target, item, grip } = renderTouchGroup(['parcels', 'orders'])
		document.body.append(root)
		const moves = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.hasAttribute('data-vn-over')).toBe(false)
			await sendTouch('touchEnd')
			expect(item.parentElement).toBe(source)
			expect(moves.calls).toEqual([])
			expect(ends.calls[0]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], outcome: 'unchanged' },
			})
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a touch drop on an element covering a group host', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		const cover = document.createElement('div')
		cover.style.cssText = 'position:fixed;top:200px;left:20px;width:300px;height:80px;z-index:1'
		root.append(cover)
		document.body.append(root)
		const moves = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			expect(document.elementFromPoint(140, 230)).toBe(cover)
			await moveTouchDrag(cover, { x: 120, y: 30 })
			expect(target.hasAttribute('data-vn-over')).toBe(false)
			await sendTouch('touchEnd')
			expect(item.parentElement).toBe(source)
			expect(moves.calls).toEqual([])
			expect(ends.calls[0]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], outcome: 'unchanged' },
			})
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a touch drop on a group host nested inside the moved item', async () => {
		const { root, source, target, item, grip } = renderTouchGroup()
		target.style.top = '400px'
		item.append(target)
		document.body.append(root)
		const moves = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.hasAttribute('data-vn-over')).toBe(false)
			await sendTouch('touchEnd')
			expect(ends.calls[0]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], outcome: 'unchanged' },
			})
			expect(source.firstElementChild).toBe(item)
			expect(moves.calls).toEqual([])
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses a touch drop on a host of another group nested in a sibling item', async () => {
		const { root, source, target, item, grip } = renderTouchGroup(['parcels', 'orders'])
		target.style.top = '400px'
		requireValue(source.lastElementChild).append(target)
		document.body.append(root)
		const moves = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startTouchDrag(grip)
			await moveTouchDrag(target, { x: 120, y: 30 })
			expect(target.hasAttribute('data-vn-over')).toBe(false)
			await sendTouch('touchEnd')
			expect(ends.calls[0]?.[0]).toMatchObject({
				detail: { anchor: item, members: [item], outcome: 'unchanged' },
			})
			expect(source.firstElementChild).toBe(item)
			expect(moves.calls).toEqual([])
		} finally {
			await releaseTouchDrag()
			scope.destroy()
			root.remove()
		}
	})

	it.each(DRAG_POINTER_ENDS)(
		'adds four document pointer listeners for a touch session and removes them when it ends by %s',
		async (ending) => {
			const root = renderTouchList()
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const first = requireValue(host.firstElementChild)
			const grip = requireValue(first.querySelector('button'))
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			const drag = createVeneerDrag(host)
			try {
				const before = await readDragListeners(host)
				await sendProtocol('Emulation.setTouchEmulationEnabled', {
					enabled: true,
					maxTouchPoints: 1,
				})
				await sendTouch('touchStart', grip)
				expect(await readDragListeners(host)).toEqual(before.map((count) => count + 1))
				await sendTouch('touchMove', grip, { x: 20, y: 20 + VENEER_DRAG_SLOP + 1 })
				await waitForCondition('the touch session starts', () =>
					first.hasAttribute('data-vn-grabbed'),
				)
				await requireValue(DRAG_POINTER_ACTIONS.get(ending))(drag)
				expect(await readDragListeners(host)).toEqual(before)
			} finally {
				await releaseTouchDrag()
				drag.destroy()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(DRAG_GROUP_REFUSALS)(
		'refuses the crossing keys and the transfer commands between hosts with $name',
		async ({ values }) => {
			const root = renderDragGroup(values)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const item = requireValue(source.firstElementChild)
			const children = [...source.children, ...destination.children]
			const events = createRecorder<readonly [Event]>()
			const keys = createRecorder<readonly [KeyboardEvent]>()
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				root.addEventListener(name, events.handler)
			root.addEventListener('keydown', keys.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(requireValue(item.querySelector('[draggable]')))
				await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
				await userEvent.click(requireValue(item.querySelector('[command="--forward"]')))
				expect([...source.children, ...destination.children]).toEqual(children)
				expect(events.count).toBe(0)
				expect(source.nextElementSibling?.textContent).toBe('')
				expect(destination.nextElementSibling?.textContent).toBe('')
				const crossing = requireValue(keys.calls.find(([event]) => event.key === 'ArrowRight'))[0]
				expect(crossing.defaultPrevented).toBe(true)
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('skips a group host nested inside the moved item for crossing keys, --forward, and a native drop', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const after = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const grip = requireValue(item.querySelector('[draggable]'))
		const inner = document.createElement('ul')
		inner.id = 'inner'
		inner.setAttribute('data-vn-drag', 'parcels')
		inner.style.cssText =
			'position:fixed;top:400px;left:20px;width:300px;height:60px;margin:0;padding:0'
		inner.innerHTML = '<li style="height:60px">Nested parcel</li>'
		item.append(inner)
		const moves = createRecorder<readonly [Event]>()
		const ends = createRecorder<readonly [Event]>()
		const errors = createRecorder<readonly [unknown]>()
		const overs = createRecorder<readonly [DragEvent]>()
		root.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		root.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
		inner.addEventListener('dragover', overs.handler)
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(grip)
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect.soft(moves.calls.map(([event]) => event.target)).toEqual([after])
			expect.soft(item.parentElement).toBe(after)
			expect.soft(errors.calls).toEqual([])
			source.prepend(item)
			moves.clear()
			errors.clear()
			await userEvent.click(requireValue(item.querySelector('[command="--forward"]')))
			expect.soft(moves.calls.map(([event]) => event.target)).toEqual([after])
			expect.soft(item.parentElement).toBe(after)
			expect.soft(errors.calls).toEqual([])
			source.prepend(item)
			moves.clear()
			ends.clear()
			errors.clear()
			await startNativeDrag(grip)
			const child = requireValue(inner.firstElementChild)
			await moveNativeDrag(child, { x: 120, y: 30 })
			await waitForCondition('the native drag reaches the nested host', () => overs.count > 0)
			expect.soft(overs.calls.every(([event]) => !event.defaultPrevented)).toBe(true)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(child, { x: 120, y: 30 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('the native session ends', () => ends.count > 0)
			expect.soft(item.parentElement).toBe(source)
			expect.soft(moves.calls).toEqual([])
			expect.soft(errors.calls).toEqual([])
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			stop()
			root.remove()
		}
	})

	it('crosses into a group host inserted after boot by Alt+ArrowRight and --forward', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const item = requireValue(source.firstElementChild)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const shipped = document.createElement('ul')
		shipped.setAttribute('data-vn-drag', 'parcels')
		shipped.setAttribute('aria-label', 'Shipped')
		try {
			destination.before(shipped)
			await userEvent.click(requireValue(item.querySelector('[draggable]')))
			await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}')
			expect.soft(item.parentElement).toBe(shipped)
			expect.soft(shipped.nextElementSibling?.textContent).toBe('Moved to Shipped, position 1 of 1')
			const last = shipped.cloneNode(false)
			root.append(last)
			const parcel = requireValue(destination.lastElementChild)
			await userEvent.click(requireValue(parcel.querySelector('[command="--forward"]')))
			expect.soft(parcel.parentElement).toBe(last)
			expect.soft(last.nextSibling?.textContent).toBe('Moved to Shipped, position 1 of 1')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each(DRAG_COMMAND_CASES)(
		'moves in DOM order with detail, live text, and retained focus for the $command command',
		async ({ command, from, to, order }) => {
			const root = renderDragCommands()
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const item = requireValue(host.children[from])
			const button = requireValue(item.querySelector<HTMLButtonElement>(`[command="${command}"]`))
			const events = createRecorder<readonly [Event]>()
			const clicks = createRecorder<readonly [MouseEvent]>()
			const blurs = createRecorder<readonly [FocusEvent]>()
			button.addEventListener('click', clicks.handler)
			button.addEventListener('blur', blurs.handler)
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				host.addEventListener(name, events.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				host.style.cssText =
					'display:flex;flex-direction:row-reverse;direction:rtl;writing-mode:vertical-rl'
				await userEvent.click(requireValue(button.firstElementChild))
				expect(Array.from(host.children, (child) => child.getAttribute('aria-label'))).toEqual(
					order,
				)
				expect(events.calls.map(([event]) => event.type)).toEqual(Object.values(VENEER_DRAG_EVENTS))
				expect(events.calls[0]?.[0]).toMatchObject({ detail: { anchor: item, members: [item] } })
				expect(events.calls[1]?.[0]).toMatchObject({
					cancelable: true,
					detail: { anchor: item, members: [item], source: host, from: [from], to, by: 'command' },
				})
				expect(events.calls[2]?.[0]).toMatchObject({
					detail: { anchor: item, members: [item], outcome: 'moved' },
				})
				expect(root.querySelector('output')?.value).toBe(`Moved to position ${to + 1} of 4`)
				expect(document.activeElement).toBe(button)
				expect(clicks.calls[0]?.[0].isTrusted).toBe(true)
				expect(blurs.count).toBe(0)
				expect(host.querySelector('[data-vn-grabbed], [data-vn-insert]')).toBeNull()
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(DRAG_COMMAND_REFUSALS)(
		'refuses the command without events beside an admitted click: %s',
		async (refusal) => {
			const root = renderDragCommands()
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const children = Array.from(host.children)
			const item = requireValue(refusal.startsWith('last') ? children.at(-1) : children[0])
			const button = requireValue(item.querySelector<HTMLButtonElement>('button'))
			const events = createRecorder<readonly [Event]>()
			const clicks = createRecorder<readonly [MouseEvent]>()
			button.addEventListener('click', clicks.handler)
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				host.addEventListener(name, events.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				button.setAttribute('command', '--next')
				requireValue(DRAG_REFUSAL_ACTIONS.get(refusal))({ root, item, button })
				// Deliver the real click so the controller, rather than Playwright, refuses the disabled row.
				await userEvent.click(button, { force: refusal === 'disabled item' })
				expect(clicks.calls[0]?.[0].isTrusted).toBe(true)
				expect(Array.from(host.children)).toEqual(children)
				expect(events.count).toBe(0)
				expect(root.querySelector('output')?.value).toBe('')
				expect(document.activeElement).toBe(button)
				item.removeAttribute('aria-disabled')
				await userEvent.click(requireValue(children[1]?.querySelector('[command="--next"]')))
				expect(host.children[2]).toBe(children[1])
				expect(events.calls[1]?.[0]).toMatchObject({ detail: { by: 'command' } })
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(DRAG_COMMAND_STAGES)(
		'preserves order and button focus on command prevention at %s',
		async (stage) => {
			const root = renderDragCommands()
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const children = Array.from(host.children)
			const button = requireValue(host.querySelector<HTMLButtonElement>('[command="--next"]'))
			const events = createRecorder<readonly [Event]>()
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				host.addEventListener(name, events.handler)
			host.addEventListener(VENEER_DRAG_EVENTS[stage], (event) => event.preventDefault(), {
				once: true,
			})
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(button)
				expect(Array.from(host.children)).toEqual(children)
				expect(document.activeElement).toBe(button)
				expect(root.querySelector('output')?.value).toBe('')
				expect(events.calls.map(([event]) => event.type)).toEqual(
					stage === 'start' ? [VENEER_DRAG_EVENTS.start] : Object.values(VENEER_DRAG_EVENTS),
				)
				expect(events.calls.at(-1)?.[0]).toMatchObject(
					stage === 'start' ? { defaultPrevented: true } : { detail: { outcome: 'unchanged' } },
				)
				events.clear()
				await userEvent.click(button)
				expect(host.children[1]).toBe(children[0])
				expect(events.calls[1]?.[0]).toMatchObject({ detail: { by: 'command' } })
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('reads the native element reference for command host resolution where available', async () => {
		const root = renderDragCommands()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const button = requireValue(first.querySelector<HTMLButtonElement>('[command="--next"]'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			const available = 'commandForElement' in button
			const browser = await sendProtocol('Browser.getVersion')
			console.info(
				'Command host reading',
				JSON.stringify({
					browser: readCDPField(browser, ['product']),
					commandForElement: available,
					resolution: available ? 'element reference' : 'ownerDocument.getElementById',
					moveBefore: typeof host.moveBefore,
				}),
			)
			Object.assign(button, available ? { commandForElement: host } : {})
			expect(button.getAttribute('commandfor')).toBe(available ? '' : 'command-priorities')
			expect(
				available ? button.commandForElement : document.getElementById('command-priorities'),
			).toBe(host)
			await userEvent.click(button)
			expect(host.children[1]).toBe(first)
			expect(document.activeElement).toBe(button)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each(DRAG_HOST_CASES)(
		'drops on host $name through native mouse input',
		async ({ y, disabled, order, edge, neighbor }) => {
			const root = render(
				`<div data-vn-drag class="list-group" style="position:fixed;left:20px;top:20px;width:300px;padding:20px;gap:20px"><div class="list-group-item" draggable="true" style="height:60px">First</div><div class="list-group-item${disabled ? ' disabled' : ''}" style="height:60px">Second</div><div class="list-group-item" style="height:60px">Third</div></div>`,
			)
			const sheet = document.createElement('style')
			sheet.textContent = stylesheet
			root.prepend(sheet)
			document.body.append(root)
			const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
			const first = requireValue(host.firstElementChild)
			const adjacent = requireValue(host.children[neighbor])
			const drops = createRecorder<readonly [Event]>()
			const ends = createRecorder<readonly [Event]>()
			host.addEventListener('drop', drops.handler)
			host.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				const bounds = host.getBoundingClientRect()
				expect(document.elementFromPoint(bounds.left + 30, bounds.top + y)).toBe(host)
				await startNativeDrag(first)
				await moveNativeDrag(host, { x: 30, y })
				await waitForCondition('host drag has an insertion edge', () =>
					adjacent.hasAttribute('data-vn-insert'),
				)
				expect(adjacent.getAttribute('data-vn-insert')).toBe(edge)
				expect(host.hasAttribute('data-vn-over')).toBe(true)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...readProtocolPoint(host, { x: 30, y }),
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				await waitForCondition('host drop ends the session', () => ends.count === 1)
				expect(drops.calls[0]?.[0].target).toBe(host)
				expect(drops.calls[0]?.[0].isTrusted).toBe(true)
				expect(Array.from(host.children, (child) => child.textContent)).toEqual(order)
				expect(host.hasAttribute('data-vn-over')).toBe(false)
				expect(host.querySelector('[data-vn-insert], [data-vn-grabbed]')).toBeNull()
			} finally {
				await releaseNativeDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('writes insertion state only on change and clears over state on native leave and drop', async () => {
		const root = render(
			'<div data-vn-drag style="position:fixed;left:20px;top:20px;width:300px;padding:20px"><div draggable="true" style="height:60px">First</div><div style="height:60px">Second</div><div style="height:60px">Third</div></div><div data-outside style="position:fixed;left:400px;top:20px;width:100px;height:200px">Outside</div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const second = requireValue(host.children[1])
		const third = requireValue(host.lastElementChild)
		const outside = requireValue(root.querySelector('[data-outside]'))
		const mutations: MutationRecord[] = []
		const observer = new MutationObserver((records) => mutations.push(...records))
		observer.observe(host, { attributes: true, subtree: true, attributeFilter: ['data-vn-insert'] })
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(first)
			await moveNativeDrag(second, { x: 10, y: 50 })
			await waitForCondition(
				'native hover sets the leading edge',
				() => third.getAttribute('data-vn-insert') === 'top',
			)
			expect(host.hasAttribute('data-vn-over')).toBe(true)
			expect(mutations.length).toBeGreaterThan(0)
			mutations.length = 0
			await moveNativeDrag(second, { x: 12, y: 52 })
			expect(mutations).toEqual([])
			await moveNativeDrag(third, { x: 10, y: 50 })
			expect(third.getAttribute('data-vn-insert')).toBe('bottom')
			expect(mutations.length).toBeGreaterThan(0)
			await moveNativeDrag(first, { x: 10, y: 10 })
			expect(host.querySelector('[data-vn-insert]')).toBeNull()
			expect(host.hasAttribute('data-vn-over')).toBe(true)
			await moveNativeDrag(outside, { x: 10, y: 10 })
			expect(host.hasAttribute('data-vn-over')).toBe(false)
			await moveNativeDrag(third, { x: 10, y: 50 })
			expect(host.hasAttribute('data-vn-over')).toBe(true)
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(third, { x: 10, y: 50 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			expect(host.lastElementChild).toBe(first)
			expect(host.hasAttribute('data-vn-over')).toBe(false)
			expect(host.querySelector('[data-vn-insert]')).toBeNull()
		} finally {
			await releaseNativeDrag()
			observer.disconnect()
			scope.destroy()
			root.remove()
		}
	})

	it('refuses external host input and keeps grab and keyboard routes item-only', () => {
		const root = render('<div data-vn-drag draggable="true" tabindex="0"></div>')
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const events = createRecorder<readonly [Event]>()
		host.addEventListener(VENEER_DRAG_EVENTS.start, events.handler)
		const plugin = createVeneerDragPlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			for (const name of ['dragenter', 'dragover', 'dragleave', 'drop']) {
				const route = requireValue(plugin.routes.find((entry) => entry.event === name))
				expect(host.matches(route.selector)).toBe(true)
				const event = createDragEvent(name)
				host.dispatchEvent(event)
				expect(event.defaultPrevented).toBe(false)
				expect(host.hasAttribute('data-vn-over')).toBe(false)
			}
			for (const name of ['pointerdown', 'dragstart', 'dragend', 'keydown']) {
				const route = requireValue(plugin.routes.find((entry) => entry.event === name))
				expect(host.matches(route.selector)).toBe(false)
			}
			host.dispatchEvent(createDragEvent('dragstart'))
			expect(events.count).toBe(0)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('accepts a native drop beside an authored SVG child', async () => {
		const root = render(
			'<div data-vn-drag><div draggable="true" style="height:60px">First</div><svg width="200" height="80" aria-label="Diagram"><rect width="200" height="80" /></svg></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.firstElementChild)
		const target = requireValue(host.querySelector('rect'))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.dragAndDrop(first, target, { targetPosition: { x: 10, y: 70 } })
			expect(host.lastElementChild).toBe(first)
			expect(host.nextElementSibling?.textContent).toBe('Moved to position 2 of 2')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('requires composition for command and drag listeners and releases them on destroy', async () => {
		const root = renderDragCommands()
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const marker = crypto.randomUUID()
		host.id = marker
		for (const button of host.querySelectorAll('button')) button.setAttribute('commandfor', marker)
		const first = requireValue(host.firstElementChild)
		const button = requireValue(first.querySelector('[command="--next"]'))
		await sendProtocol('DOM.getDocument', { depth: -1, pierce: true })
		const search = await sendProtocol('DOM.performSearch', {
			query: `[id="${marker}"]`,
			includeUserAgentShadowDOM: true,
		})
		const searchId = readCDPField(search, ['searchId'])
		if (typeof searchId !== 'string') throw new Error('Missing search id')
		const nodes = await sendProtocol('DOM.getSearchResults', { searchId, fromIndex: 0, toIndex: 1 })
		const ids = readCDPField(nodes, ['nodeIds'])
		const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
		if (typeof nodeId !== 'number') throw new Error('Missing node id')
		const resolved = await sendProtocol('DOM.resolveNode', { nodeId })
		const hostId = readCDPField(resolved, ['object', 'objectId'])
		if (typeof hostId !== 'string') throw new Error('Missing host object')
		const owner = await sendProtocol('Runtime.callFunctionOn', {
			objectId: hostId,
			functionDeclaration: 'function () { return this.ownerDocument }',
		})
		const objectId = readCDPField(owner, ['result', 'objectId'])
		if (typeof objectId !== 'string') throw new Error('Missing document object')
		const before = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		const blank = createVeneer(root)
		try {
			const idle = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			expect(countCDPListeners(idle, 'dragstart')).toBe(countCDPListeners(before, 'dragstart'))
			expect(countCDPListeners(idle, 'click')).toBe(countCDPListeners(before, 'click'))
			expect(root.querySelector('output')).toBeNull()
			expect(new VeneerRegistry(document).component(createVeneerDragPlugin(), host)).toBeUndefined()
			await userEvent.click(button)
			expect(host.firstElementChild).toBe(first)
			blank.destroy()
			const composed = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				const active = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
				expect(countCDPListeners(active, 'click')).toBe(countCDPListeners(before, 'click') + 1)
				expect(countCDPListeners(active, 'dragstart')).toBe(
					countCDPListeners(before, 'dragstart') + 1,
				)
				expect(root.querySelectorAll('output')).toHaveLength(1)
				await userEvent.click(button)
				expect(host.children[1]).toBe(first)
			} finally {
				composed.destroy()
			}
			const after = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			expect(countCDPListeners(after, 'dragstart')).toBe(countCDPListeners(before, 'dragstart'))
			expect(countCDPListeners(after, 'click')).toBe(countCDPListeners(before, 'click'))
			await userEvent.click(button)
			expect(host.children[1]).toBe(first)
			expect(root.querySelector('output')).toBeNull()
		} finally {
			blank.destroy()
			await sendProtocol('Runtime.releaseObject', { objectId })
			await sendProtocol('Runtime.releaseObject', { objectId: hostId })
			await sendProtocol('DOM.discardSearchResults', { searchId })
			root.remove()
		}
	})

	it('refuses external text and files on a group host with no grabbed item', () => {
		const root = renderDragGroup()
		document.body.append(root)
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const hose = requireValue(destination.firstElementChild)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			const transfer = new DataTransfer()
			transfer.setData('text/plain', 'Courier manifest')
			transfer.items.add(new File(['Courier manifest'], 'manifest.txt'))
			for (const target of [destination, hose]) {
				for (const name of ['dragenter', 'dragover', 'drop']) {
					const event = createDragEvent(name, { dataTransfer: transfer })
					target.dispatchEvent(event)
					expect(event.defaultPrevented).toBe(false)
				}
			}
			expect(destination.hasAttribute('data-vn-over')).toBe(false)
			expect(destination.firstElementChild).toBe(hose)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it.each(['none', 'move'])(
		'transfers between group hosts by a real native drag with %s prevention, the source in the detail, and move on the target',
		async (prevention) => {
			const root = renderDragGroup()
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const lamp = requireValue(source.firstElementChild)
			const hose = requireValue(destination.firstElementChild)
			const bundle = requireValue(destination.lastElementChild)
			const events = createRecorder<readonly [string, Event]>()
			const types: string[][] = []
			for (const host of [source, destination])
				for (const name of Object.values(VENEER_DRAG_EVENTS))
					host.addEventListener(name, (event) => events.handler(host.id, event))
			root.addEventListener('dragstart', (event) => {
				types.push(Array.from(event.dataTransfer?.types ?? []))
			})
			const prevented = prevention === 'move' ? destination : undefined
			prevented?.addEventListener(VENEER_DRAG_EVENTS.move, (event) => event.preventDefault())
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await startNativeDrag(requireValue(lamp.querySelector('[draggable]')))
				await moveNativeDrag(hose, { x: 200, y: 30 })
				await waitForCondition(
					'group drag marks the target slot',
					() => bundle.getAttribute('data-vn-insert') === 'top',
				)
				expect(destination.hasAttribute('data-vn-over')).toBe(true)
				expect(source.hasAttribute('data-vn-over')).toBe(false)
				expect(source.querySelector('[data-vn-insert]')).toBeNull()
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...readProtocolPoint(hose, { x: 200, y: 30 }),
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				await waitForCondition('group drop ends the source session', () =>
					events.calls.some(([, event]) => event.type === VENEER_DRAG_EVENTS.end),
				)
				const moved = prevention === 'none'
				expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
					[VENEER_DRAG_EVENTS.start, source.id],
					[VENEER_DRAG_EVENTS.move, destination.id],
					[VENEER_DRAG_EVENTS.end, source.id],
				])
				expect(events.calls[1]?.[1]).toMatchObject({
					cancelable: true,
					detail: { anchor: lamp, members: [lamp], source, from: [0], to: 1, by: 'pointer' },
				})
				expect(events.calls[2]?.[1]).toMatchObject({
					detail: { anchor: lamp, members: [lamp], outcome: moved ? 'moved' : 'unchanged' },
				})
				expect(readDragNames(source)).toEqual(
					moved ? ['Trail boots', 'Gift wrap'] : ['Desk lamp', 'Trail boots', 'Gift wrap'],
				)
				expect(readDragNames(destination)).toEqual(
					moved ? ['Garden hose', 'Desk lamp', 'Book bundle'] : ['Garden hose', 'Book bundle'],
				)
				expect(destination.nextElementSibling?.textContent).toBe(
					moved ? 'Moved to Loading dock, position 2 of 3' : '',
				)
				expect(source.nextElementSibling?.textContent).toBe('')
				expect(types).toEqual([[]])
				expect(root.querySelector('[data-vn-over], [data-vn-insert], [data-vn-grabbed]')).toBeNull()
			} finally {
				await releaseNativeDrag()
				scope.destroy()
				root.remove()
			}
		},
	)

	it('drops into an empty group host through native mouse input', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		destination.replaceChildren()
		const boots = requireValue(source.children[1])
		const moves = createRecorder<readonly [Event]>()
		destination.addEventListener(VENEER_DRAG_EVENTS.move, moves.handler)
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await startNativeDrag(requireValue(boots.querySelector('[draggable]')))
			await moveNativeDrag(destination, { x: 20, y: 40 })
			await waitForCondition('empty group host takes the over state', () =>
				destination.hasAttribute('data-vn-over'),
			)
			expect(root.querySelector('[data-vn-insert]')).toBeNull()
			await sendProtocol('Input.dispatchMouseEvent', {
				type: 'mouseReleased',
				...readProtocolPoint(destination, { x: 20, y: 40 }),
				button: 'left',
				buttons: 0,
				clickCount: 1,
			})
			await waitForCondition('empty group host receives the item', () => moves.count === 1)
			expect(Array.from(destination.children)).toEqual([boots])
			expect(moves.calls[0]?.[0]).toMatchObject({
				detail: { anchor: boots, members: [boots], source, from: [1], to: 0, by: 'pointer' },
			})
			expect(destination.nextElementSibling?.textContent).toBe(
				'Moved to Loading dock, position 1 of 1',
			)
			expect(destination.hasAttribute('data-vn-over')).toBe(false)
		} finally {
			await releaseNativeDrag()
			scope.destroy()
			root.remove()
		}
	})

	it.each(DRAG_GROUP_REFUSALS)(
		'refuses a native drag between hosts with $name',
		async ({ values }) => {
			const root = renderDragGroup(values)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			const lamp = requireValue(source.firstElementChild)
			const hose = requireValue(destination.firstElementChild)
			const order = [...Array.from(source.children), ...Array.from(destination.children)]
			const ends = createRecorder<readonly [Event]>()
			const targets = createRecorder<readonly [Event]>()
			const overs = createRecorder<readonly [Event]>()
			hose.addEventListener('dragover', overs.handler)
			source.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				destination.addEventListener(name, targets.handler)
			const mutations: MutationRecord[] = []
			const observer = new MutationObserver((records) => mutations.push(...records))
			observer.observe(destination, {
				attributes: true,
				subtree: true,
				attributeFilter: ['data-vn-over', 'data-vn-insert'],
			})
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await startNativeDrag(requireValue(lamp.querySelector('[draggable]')))
				await moveNativeDrag(hose, { x: 200, y: 30 })
				await waitForCondition('native dragover reaches the destination', () => overs.count > 0)
				expect(overs.calls.every(([event]) => !event.defaultPrevented)).toBe(true)
				await waitForCondition('refused drag still grabs the source', () =>
					lamp.hasAttribute('data-vn-grabbed'),
				)
				await sendProtocol('Input.dispatchMouseEvent', {
					type: 'mouseReleased',
					...readProtocolPoint(hose, { x: 200, y: 30 }),
					button: 'left',
					buttons: 0,
					clickCount: 1,
				})
				await waitForCondition('refused drag ends the source session', () => ends.count === 1)
				expect(ends.calls[0]?.[0]).toMatchObject({
					detail: { anchor: lamp, members: [lamp], outcome: 'unchanged' },
				})
				expect([...Array.from(source.children), ...Array.from(destination.children)]).toEqual(order)
				expect(targets.count).toBe(0)
				expect(mutations).toEqual([])
				expect(destination.nextElementSibling?.textContent).toBe('')
			} finally {
				await releaseNativeDrag()
				observer.disconnect()
				scope.destroy()
				root.remove()
			}
		},
	)

	it.each(DRAG_TRANSFER_AXES)(
		'moves to the adjacent group host by the keys crossing $name hosts and keeps the grip focused',
		async ({ style, backward, forward, previous }) => {
			const root = renderDragGroup(['parcels', 'parcels'], style)
			document.body.append(root)
			const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
			const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
			requireValue(destination.lastElementChild).remove()
			const wrap = requireValue(source.lastElementChild)
			const grip = requireValue(wrap.querySelector<HTMLElement>('[draggable]'))
			const events = createRecorder<readonly [string, Event]>()
			for (const host of [source, destination])
				for (const name of Object.values(VENEER_DRAG_EVENTS))
					host.addEventListener(name, (event) => events.handler(host.id, event))
			const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
			try {
				await userEvent.click(grip)
				expect(document.activeElement).toBe(grip)
				await userEvent.keyboard(`{Alt>}{${backward}}{/Alt}`)
				expect(events.count).toBe(0)
				await userEvent.keyboard(`{Alt>}{${forward}}{/Alt}`)
				expect(readDragNames(destination)).toEqual(['Garden hose', 'Gift wrap'])
				expect(readDragNames(source)).toEqual(['Desk lamp', 'Trail boots'])
				expect(document.activeElement).toBe(grip)
				expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
					[VENEER_DRAG_EVENTS.start, source.id],
					[VENEER_DRAG_EVENTS.move, destination.id],
					[VENEER_DRAG_EVENTS.end, source.id],
				])
				expect(events.calls[1]?.[1]).toMatchObject({
					detail: { anchor: wrap, members: [wrap], source, from: [2], to: 1, by: 'keyboard' },
				})
				expect(destination.nextElementSibling?.textContent).toBe(
					'Moved to Loading dock, position 2 of 2',
				)
				events.clear()
				await userEvent.keyboard(`{Alt>}{${forward}}{/Alt}`)
				expect(events.count).toBe(0)
				await userEvent.keyboard(`{Alt>}{${backward}}{/Alt}`)
				expect(readDragNames(source)).toEqual(['Desk lamp', 'Gift wrap', 'Trail boots'])
				expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
					[VENEER_DRAG_EVENTS.start, destination.id],
					[VENEER_DRAG_EVENTS.move, source.id],
					[VENEER_DRAG_EVENTS.end, destination.id],
				])
				expect(events.calls[1]?.[1]).toMatchObject({
					detail: {
						anchor: wrap,
						members: [wrap],
						source: destination,
						from: [1],
						to: 1,
						by: 'keyboard',
					},
				})
				expect(source.nextElementSibling?.textContent).toBe(
					'Moved to Packing queue, position 2 of 3',
				)
				expect(document.activeElement).toBe(grip)
				events.clear()
				await userEvent.keyboard(`{Alt>}{${previous}}{/Alt}`)
				expect(readDragNames(source)).toEqual(['Gift wrap', 'Desk lamp', 'Trail boots'])
				expect(source.nextElementSibling?.textContent).toBe('Moved to position 1 of 3')
				expect(events.calls[1]?.[1]).toMatchObject({ detail: { source, from: [1], to: 0 } })
			} finally {
				scope.destroy()
				root.remove()
			}
		},
	)

	it('moves to the adjacent group host by --forward and --backward and names the list from its label text', async () => {
		const root = renderDragGroup()
		document.body.append(root)
		const source = requireValue(root.querySelector<HTMLElement>('#packing-queue'))
		const destination = requireValue(root.querySelector<HTMLElement>('#loading-dock'))
		const caption = document.createElement('p')
		caption.id = 'dock-caption'
		caption.innerHTML = 'Dock <b>bay</b>\n  two'
		root.append(caption)
		destination.setAttribute('aria-labelledby', 'dock-caption absent-caption')
		source.removeAttribute('aria-label')
		const lamp = requireValue(source.firstElementChild)
		const next = requireValue(lamp.querySelector('[command="--next"]'))
		const backward = requireValue(lamp.querySelector('[command="--backward"]'))
		const forward = requireValue(lamp.querySelector('[command="--forward"]'))
		const events = createRecorder<readonly [string, Event]>()
		for (const host of [source, destination])
			for (const name of Object.values(VENEER_DRAG_EVENTS))
				host.addEventListener(name, (event) => events.handler(host.id, event))
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		try {
			await userEvent.click(backward)
			expect(events.count).toBe(0)
			await userEvent.click(forward)
			expect(readDragNames(destination)).toEqual(['Desk lamp', 'Garden hose', 'Book bundle'])
			expect(document.activeElement).toBe(forward)
			expect(events.calls.map(([id, event]) => [event.type, id])).toEqual([
				[VENEER_DRAG_EVENTS.start, source.id],
				[VENEER_DRAG_EVENTS.move, destination.id],
				[VENEER_DRAG_EVENTS.end, source.id],
			])
			expect(events.calls[1]?.[1]).toMatchObject({
				detail: { anchor: lamp, members: [lamp], source, from: [0], to: 0, by: 'command' },
			})
			expect(destination.nextElementSibling?.textContent).toBe(
				'Moved to Dock bay two, position 1 of 3',
			)
			events.clear()
			expect(next.getAttribute('commandfor')).toBe(source.id)
			await userEvent.click(next)
			expect(readDragNames(destination)).toEqual(['Garden hose', 'Desk lamp', 'Book bundle'])
			expect(events.calls[1]?.[1]).toMatchObject({
				detail: { source: destination, from: [0], to: 1, by: 'command' },
			})
			expect(destination.nextElementSibling?.textContent).toBe('Moved to position 2 of 3')
			events.clear()
			await userEvent.click(forward)
			expect(events.count).toBe(0)
			await userEvent.click(backward)
			expect(readDragNames(source)).toEqual(['Trail boots', 'Desk lamp', 'Gift wrap'])
			expect(events.calls[1]?.[1]).toMatchObject({
				detail: {
					anchor: lamp,
					members: [lamp],
					source: destination,
					from: [1],
					to: 1,
					by: 'command',
				},
			})
			expect(source.nextElementSibling?.textContent).toBe('Moved to position 2 of 3')
			expect(document.activeElement).toBe(backward)
			events.clear()
			await userEvent.click(backward)
			expect(events.count).toBe(0)
			for (const [command, order] of [
				['--first', ['Desk lamp', 'Trail boots', 'Gift wrap']],
				['--last', ['Trail boots', 'Gift wrap', 'Desk lamp']],
				['--previous', ['Trail boots', 'Desk lamp', 'Gift wrap']],
			] as const) {
				await userEvent.click(requireValue(lamp.querySelector(`[command="${command}"]`)))
				expect(readDragNames(source)).toEqual(order)
			}
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps the indicator across a real nested-child crossing and reads swallowed Escape before native cancellation', async () => {
		const root = render(
			'<div data-vn-drag style="position:fixed;left:20px;top:20px;width:300px"><div draggable="true" tabindex="0" style="height:60px">First</div><div style="height:60px">Middle</div><div style="height:100px"><span style="display:block;height:40px">Nested target</span><span style="display:block;height:60px">Other child</span></div></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('[data-vn-drag]'))
		const first = requireValue(host.querySelector<HTMLElement>('[draggable]'))
		const second = requireValue(host.lastElementChild)
		const nested = requireValue(second.firstElementChild)
		const keys = createRecorder<readonly [KeyboardEvent]>()
		const ends = createRecorder<readonly [Event]>()
		const leaves: Array<{
			readonly retained: string | null
			readonly related: EventTarget | null
		}> = []
		const lifetime = new AbortController()
		const trace: unknown[] = []
		for (const name of [
			'pointerdown',
			'dragstart',
			'dragenter',
			'dragover',
			'dragleave',
			'drop',
			'dragend',
		]) {
			host.addEventListener(
				name,
				(event) => {
					trace.push({
						name,
						target: event.target instanceof Element ? event.target.textContent : null,
						prevented: event.defaultPrevented,
						source: first.hasAttribute('data-vn-grabbed'),
						insert: second.getAttribute('data-vn-insert'),
						point: event instanceof MouseEvent ? [event.clientX, event.clientY] : [],
					})
				},
				{ signal: lifetime.signal },
			)
		}
		document.addEventListener('keydown', keys.handler, { signal: lifetime.signal })
		host.addEventListener(VENEER_DRAG_EVENTS.end, ends.handler)
		host.addEventListener('dragleave', (event) => {
			leaves.push({ retained: second.getAttribute('data-vn-insert'), related: event.relatedTarget })
		})
		const scope = createVeneer(root, { plugins: [createVeneerDragPlugin()] })
		const browser = await sendProtocol('Browser.getVersion')
		const escapeEnds = createRecorder<readonly [number]>()
		try {
			await userEvent.click(first)
			await userEvent.keyboard('{Escape}')
			expect(keys.calls.filter(([event]) => event.key === 'Escape')).toHaveLength(1)
			keys.clear()
			const points = [first, second, nested].map((element) => {
				return readProtocolPoint(element, { x: 10, y: element === second ? 45 : 10 })
			})
			await startNativeDrag(first)
			await moveNativeDrag(second, { x: 10, y: 45 })
			await waitForCondition('native drag reaches target', () =>
				second.hasAttribute('data-vn-insert'),
			)
			leaves.length = 0
			await moveNativeDrag(nested, { x: 10, y: 10 })
			await waitForCondition('native drag crosses nested child', () =>
				leaves.some((entry) => entry.related === nested),
			)
			expect(
				leaves.filter((entry) => entry.related === nested).map((entry) => entry.retained),
			).toEqual(['top'])
			expect(second.getAttribute('data-vn-insert')).toBe('top')
			await sendProtocol('Input.dispatchKeyEvent', {
				type: 'rawKeyDown',
				key: 'Escape',
				code: 'Escape',
				windowsVirtualKeyCode: 27,
			})
			await sendProtocol('Input.dispatchKeyEvent', {
				type: 'keyUp',
				key: 'Escape',
				code: 'Escape',
				windowsVirtualKeyCode: 27,
			})
			await waitForDelay(100)
			escapeEnds.handler(ends.count)
			expect(keys.calls.filter(([event]) => event.key === 'Escape')).toHaveLength(0)
			expect(escapeEnds.calls).toEqual([[0]])
			await sendProtocol('Input.dispatchDragEvent', {
				type: 'dragCancel',
				...requireValue(points[2]),
				data: { items: [], dragOperationsMask: 65535 },
			})
			await waitForCondition('native cancellation ends the drag', () => ends.count === 1)
			expect(host.firstElementChild).toBe(first)
			expect(ends.calls[0]?.[0]).toMatchObject({
				detail: { anchor: first, members: [first], outcome: 'unchanged' },
			})
			expect(second.hasAttribute('data-vn-insert')).toBe(false)
		} finally {
			await releaseNativeDrag()
			console.info(
				'Native drag Escape reading',
				JSON.stringify({
					browser: readCDPField(browser, ['product']),
					trace,
					escapeKeys: keys.calls.filter(([event]) => event.key === 'Escape').length,
					escapeEnds: escapeEnds.calls.map(([count]) => count),
					ends: ends.count,
				}),
			)
			lifetime.abort()
			scope.destroy()
			root.remove()
		}
	})

	it('writes active state only onto --fullscreen buttons', async () => {
		const root = render(
			'<section id="fullscreen-recipe"><button commandfor="fullscreen-recipe" command="--fullscreen">Fullscreen</button><button commandfor="fullscreen-recipe" command="--wake">Keep screen on</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(root.querySelector('button[command="--fullscreen"]'))
		const wake = requireValue(root.querySelector('button[command="--wake"]'))
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const scope = createVeneer(root, { plugins: [createVeneerFullscreenPlugin()] })
		const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
		try {
			await userEvent.click(button)
			await waitForCondition('fullscreen entry arrives', () => changes.count === 1)
			expect(fullscreen.active).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			expect(wake.hasAttribute('aria-pressed')).toBe(false)
			await userEvent.click(button)
			await waitForCondition('fullscreen exit arrives', () => changes.count === 2)
			expect(button.getAttribute('aria-pressed')).toBe('false')
			expect(wake.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			fullscreen.destroy()
			scope.destroy()
			const exited = document.fullscreenElement === null ? undefined : document.exitFullscreen()
			await exited
			root.remove()
		}
	})

	it('writes pressed state onto bound buttons and skips a bound button whose role is not button', async () => {
		const root = render(
			'<section id="fullscreen-roles"><button type="button" commandfor="fullscreen-roles" command="--fullscreen">Fullscreen</button><button type="button" role="button" commandfor="fullscreen-roles" command="--fullscreen">Role button</button><div role="listbox" aria-label="Actions"><button type="button" role="option" commandfor="fullscreen-roles" command="--fullscreen">Fullscreen option</button></div></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const buttons = Array.from(root.querySelectorAll('button'))
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const scope = createVeneer(root, { plugins: [createVeneerFullscreenPlugin()] })
		const fullscreen = createVeneerFullscreen(host, { on: { change: changes.handler } })
		try {
			await userEvent.click(requireValue(buttons[0]))
			await waitForCondition('fullscreen entry arrives', () => changes.count === 1)
			expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
				'true',
				'true',
				null,
			])
			await userEvent.click(requireValue(buttons[2]))
			await waitForCondition('fullscreen exit arrives', () => changes.count === 2)
			expect(fullscreen.active).toBe(false)
			expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
				'false',
				'false',
				null,
			])
		} finally {
			fullscreen.destroy()
			scope.destroy()
			const exited = document.fullscreenElement === null ? undefined : document.exitFullscreen()
			await exited
			root.remove()
		}
	})

	it('routes real clicks through commandForElement and updates every button at change time', async () => {
		const root = render(
			'<section id="fullscreen-host"><button type="button" commandfor="fullscreen-host" command="--fullscreen" aria-pressed="false">Fullscreen</button></section><button type="button" commandfor="fullscreen-host" command="--fullscreen" aria-pressed="false">Outside toggle</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(host.querySelector('button'))
		const events: string[] = []
		const changes = createRecorder<readonly [VeneerFullscreenEventMap['change']]>()
		const native = createRecorder<readonly [CommandEvent]>()
		host.addEventListener('command', (event) => {
			if (event instanceof CommandEvent) native.handler(event)
		})
		const scope = createVeneer(root, { plugins: [createVeneerFullscreenPlugin()] })
		const fullscreen = createVeneerFullscreen(host, {
			on: {
				enter: () => events.push('enter'),
				exit: () => events.push('exit'),
				change: (event) => {
					events.push('change')
					changes.handler(event)
				},
			},
		})
		try {
			await userEvent.click(button)
			await waitForCondition('entry reaches all buttons', () =>
				Array.from(root.querySelectorAll('button')).every(
					(bound) => bound.getAttribute('aria-pressed') === 'true',
				),
			)
			expect(document.fullscreenElement).toBe(host)
			expect(host.matches(':fullscreen')).toBe(true)
			expect(events).toEqual(['enter', 'change'])
			expect(changes.calls[0]?.[0].detail).toEqual({ active: true })
			expect(native.calls[0]?.[0].command).toBe('--fullscreen')
			expect(native.calls[0]?.[0].source).toBe(button)
			const added = button.cloneNode(true)
			root.append(added)
			await userEvent.click(button)
			await waitForCondition(
				'exit reaches added button',
				() => added instanceof Element && added.getAttribute('aria-pressed') === 'false',
			)
			expect(document.fullscreenElement).toBeNull()
			expect(events).toEqual(['enter', 'change', 'exit', 'change'])
			expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
			expect(
				Array.from(root.querySelectorAll('button'), (bound) => bound.getAttribute('aria-pressed')),
			).toEqual(['false', 'false', 'false'])
			expect(native.count).toBe(2)
			// A press and the method make the same moves.
			await userEvent.click(button)
			await waitForCondition('the second session shows', () => changes.count === 3)
			await fullscreen.toggle()
			expect(events.slice(4)).toEqual(['enter', 'change', 'exit', 'change'])
			console.log(
				'fullscreen-toggle',
				JSON.stringify({
					browser: navigator.userAgent,
					events,
					pressed: ['false', 'false', 'false'],
					native: native.count,
				}),
			)
		} finally {
			fullscreen.destroy()
			scope.destroy()
			const exited = document.fullscreenElement === null ? undefined : document.exitFullscreen()
			await exited
			root.remove()
		}
	})

	it('ignores other commands and a nested blank scope', async () => {
		const root = render(
			'<div><button type="button" commandfor="nested-fullscreen" command="--fullscreen">Nested</button><section id="nested-fullscreen"></section></div><button type="button" commandfor="other-fullscreen" command="--other">Other</button><section id="other-fullscreen"></section>',
		)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerFullscreenPlugin()] })
		const nested = createVeneer(requireValue(root.querySelector('div')))
		try {
			for (const button of root.querySelectorAll('button')) await userEvent.click(button)
			for (const host of root.querySelectorAll('section'))
				expect(
					new VeneerRegistry(document).component(createVeneerFullscreenPlugin(), host),
				).toBeUndefined()
			expect(document.fullscreenElement).toBeNull()
		} finally {
			nested.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('adds no platform listeners without composition and releases the composed controller listeners', async () => {
		const root = render(
			'<section><button type="button" command="--fullscreen">Fullscreen</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		host.id = crypto.randomUUID()
		const button = requireValue(host.querySelector('button'))
		button.setAttribute('commandfor', host.id)
		await sendProtocol('DOM.getDocument', { depth: -1, pierce: true })
		const search = await sendProtocol('DOM.performSearch', {
			query: `[id="${host.id}"]`,
			includeUserAgentShadowDOM: true,
		})
		const searchId = readCDPField(search, ['searchId'])
		if (typeof searchId !== 'string') throw new Error('Missing search id')
		const nodes = await sendProtocol('DOM.getSearchResults', { searchId, fromIndex: 0, toIndex: 1 })
		const ids = readCDPField(nodes, ['nodeIds'])
		const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
		if (typeof nodeId !== 'number') throw new Error('Missing node id')
		const resolved = await sendProtocol('DOM.resolveNode', { nodeId })
		const hostId = readCDPField(resolved, ['object', 'objectId'])
		if (typeof hostId !== 'string') throw new Error('Missing host object')
		const owner = await sendProtocol('Runtime.callFunctionOn', {
			objectId: hostId,
			functionDeclaration: 'function () { return this.ownerDocument }',
		})
		const objectId = readCDPField(owner, ['result', 'objectId'])
		if (typeof objectId !== 'string') throw new Error('Missing document object')
		const before = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		const blank = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			await userEvent.click(button)
			const idle = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			for (const name of ['fullscreenchange', 'fullscreenerror'])
				expect(countCDPListeners(idle, name)).toBe(countCDPListeners(before, name))
			expect(
				new VeneerRegistry(document).component(createVeneerFullscreenPlugin(), host),
			).toBeUndefined()
			blank.destroy()
			const composed = createVeneer(root, { plugins: [createVeneerFullscreenPlugin()] })
			host.addEventListener(VENEER_FULLSCREEN_EVENTS.enter, (event) => event.preventDefault(), {
				once: true,
			})
			try {
				await userEvent.click(button)
				const active = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
				for (const name of ['fullscreenchange', 'fullscreenerror'])
					expect(countCDPListeners(active, name)).toBe(countCDPListeners(before, name) + 1)
			} finally {
				composed.destroy()
			}
			const after = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			for (const name of ['fullscreenchange', 'fullscreenerror'])
				expect(countCDPListeners(after, name)).toBe(countCDPListeners(before, name))
		} finally {
			blank.destroy()
			await sendProtocol('Runtime.releaseObject', { objectId })
			await sendProtocol('Runtime.releaseObject', { objectId: hostId })
			await sendProtocol('DOM.discardSearchResults', { searchId })
			root.remove()
		}
	})

	it('boots marked forms only and discovers inserted hosts on interaction', async () => {
		const root = render(
			'<form data-vn-form><input name="title" value="Dispatch"></form><form><input name="other"></form>',
		)
		document.body.append(root)
		const plugin = createVeneerFormPlugin({ document: () => createAdapterFormDocument() })
		const registry = new VeneerRegistry(document)
		const host = requireValue(root.querySelector('form'))
		const plain = requireValue(root.querySelector<HTMLFormElement>('form:not([data-vn-form])'))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(registry.component(plugin, host)?.document.dirty).toBe(false)
			expect(registry.component(plugin, plain)).toBeUndefined()
			const added = document.createElement('form')
			added.setAttribute('data-vn-form', '')
			const input = document.createElement('input')
			input.name = 'title'
			added.append(input)
			root.append(added)
			await waitForDelay()
			expect(registry.component(plugin, added)).toBeUndefined()
			await userEvent.type(input, 'Oslo')
			expect(registry.component(plugin, added)?.document.dirty).toBe(true)
			scope.destroy()
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(registry.component(plugin, added)).toBeUndefined()
			const event = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('keeps bootstrap-only and nested blank scopes unguarded', async () => {
		const root = render('<div><form data-vn-form><input name="title"></form></div>')
		document.body.append(root)
		const host = requireValue(root.querySelector('form'))
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerFormPlugin({ document: () => createAdapterFormDocument() })
		const blank = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			await userEvent.type(requireValue(host.querySelector('input')), 'Dispatch')
			expect(registry.component(plugin, host)).toBeUndefined()
			const event = new Event('beforeunload', { cancelable: true })
			window.dispatchEvent(event)
			expect(event.defaultPrevented).toBe(false)
			blank.destroy()
			const nested = createVeneer(requireValue(root.querySelector('div')))
			const scope = createVeneer(root, { plugins: [plugin] })
			try {
				await userEvent.type(requireValue(host.querySelector('input')), ' revised')
				expect(registry.component(plugin, host)).toBeUndefined()
			} finally {
				scope.destroy()
				nested.destroy()
			}
		} finally {
			blank.destroy()
			root.remove()
		}
	})

	it('skips a refused schema at boot and on interaction while binding other hosts', async () => {
		const root = render(
			'<form data-vn-form></form><form data-vn-form><input name="title" value="Dispatch"></form>',
		)
		document.body.append(root)
		const refused = requireValue(root.querySelector('form'))
		refused.append(
			...Array.from({ length: 513 }, (_, index) => {
				const control = document.createElement('input')
				control.name = `field${index}`
				return control
			}),
		)
		const accepted = requireValue(root.querySelector<HTMLFormElement>('form:last-child'))
		const plugin = createVeneerFormPlugin({
			document: (element) => {
				if (element === refused)
					throw new FormError('SCHEMA', 'The application refused this schema')
				return createAdapterFormDocument()
			},
		})
		const registry = new VeneerRegistry(document)
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(registry.component(plugin, refused)).toBeUndefined()
			expect(registry.component(plugin, accepted)?.document.dirty).toBe(false)
			await userEvent.type(requireValue(refused.querySelector('input')), 'ignored')
			expect(registry.component(plugin, refused)).toBeUndefined()
			await userEvent.type(requireValue(accepted.querySelector('input')), 'tracked')
			expect(registry.component(plugin, accepted)?.document.dirty).toBe(true)
			expect(errors.count).toBe(0)
		} finally {
			scope.destroy()
			stop()
			root.remove()
		}
	})

	it('refuses a form or table plugin host that is not its native element with its family code through creation, boot, and routes', () => {
		const host = document.createElement('div')
		const registry = new VeneerRegistry(document)
		const form = createVeneerFormPlugin({
			document: () => {
				throw new Error('The form resolver ran before the host check')
			},
		})
		const table = createVeneerTablePlugin(() => {
			throw new Error('The table resolver ran before the host check')
		})
		const refusals: ReadonlyArray<{
			readonly plugin: PluginInterface
			readonly error: Readonly<Record<string, string>>
		}> = [
			{
				plugin: form,
				error: { code: 'FORM_HOST', message: 'The form host must be a native form' },
			},
			{
				plugin: table,
				error: { code: 'TABLE_HOST', message: 'The table host must be a native table' },
			},
		]
		for (const { plugin, error } of refusals) {
			expect(() => plugin.create(host, registry)).toThrow(expect.objectContaining(error))
			expect(() => requireValue(plugin.boot).execute({ trigger: host, registry })).toThrow(
				expect.objectContaining(error),
			)
			for (const route of plugin.routes)
				expect(() =>
					route.execute({ trigger: host, event: new Event(route.event), registry }),
				).toThrow(expect.objectContaining(error))
			expect(registry.component(plugin, host)).toBeUndefined()
		}
	})

	it('keeps a table binding read from a boot render hook inside the binding error handler', () => {
		const root = render(
			'<table class="table" data-vn-table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		const registry = new VeneerRegistry(document)
		const surfaced = createRecorder<readonly [unknown, string]>()
		const errors = createRecorder<readonly [unknown]>()
		const plugin: PluginInterface<VeneerTableInterface> = createVeneerTablePlugin(() => model, {
			binding: {
				on: { render: () => registry.component(plugin, host)?.binding },
				error: (error, event) => surfaced.handler(error, event),
			},
		})
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(surfaced.calls).toEqual([
				[
					expect.objectContaining({
						code: 'TABLE_BINDING',
						message: 'The native table binding is initializing',
					}),
					'render',
				],
			])
			expect(errors.count).toBe(0)
			expect(registry.component(plugin, host)?.binding.destroyed).toBe(false)
		} finally {
			scope.destroy()
			stop()
			model.destroy()
			root.remove()
		}
	})

	it('boots marked tables and discovers inserted hosts on their first real click', async () => {
		const root = render(
			'<table class="table table-striped table-hover" data-vn-table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table><table class="table"><thead><tr><th><button>Plain</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		document.body.append(root)
		const documents = new Map<HTMLTableElement, GridInterface>()
		const plugin = createVeneerTablePlugin((element) => {
			const existing = documents.get(element)
			if (existing !== undefined) return existing
			const model = createAdapterTableDocument(element)
			documents.set(element, model)
			return model
		})
		const registry = new VeneerRegistry(document)
		const host = requireValue(root.querySelector('table'))
		const plain = requireValue(root.querySelector<HTMLTableElement>('table:not([data-vn-table])'))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(registry.component(plugin, host)).toBeDefined()
			expect(registry.component(plugin, plain)).toBeUndefined()
			const added = host.cloneNode(true)
			root.append(added)
			expect(added).toBeInstanceOf(HTMLTableElement)
			if (!(added instanceof HTMLTableElement)) throw new Error('The table clone is not a table')
			await waitForDelay()
			expect(registry.component(plugin, added)).toBeUndefined()
			await userEvent.click(requireValue(added.querySelector('button')))
			expect(registry.component(plugin, added)?.document.sort.orders()[0]).toEqual({
				column: '0',
				direction: 'ascending',
			})
			expect(Array.from(requireValue(added.tBodies[0]).rows, (row) => row.textContent)).toEqual([
				'A',
				'B',
			])
			await userEvent.click(requireValue(plain.querySelector('button')))
			expect(registry.component(plugin, plain)).toBeUndefined()
			scope.destroy()
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(registry.component(plugin, added)).toBeUndefined()
		} finally {
			scope.destroy()
			for (const model of documents.values()) model.destroy()
			root.remove()
		}
	})

	it('skips refused structures and package cells while binding the valid table', async () => {
		const root = render('<div></div>')
		document.body.append(root)
		const hosts: HTMLTableElement[] = []
		for (const markup of [
			'<thead><tr><th><button>Bodies</button></th></tr></thead><tbody></tbody><tbody></tbody>',
			`<thead><tr><th><button>Long cell</button></th></tr></thead><tbody><tr><td>${'x'.repeat(STRING_LIMIT + 1)}</td></tr></tbody>`,
			'<thead><tr><th><button>Valid</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody>',
		]) {
			const host = document.createElement('table')
			host.className = 'table'
			host.setAttribute('data-vn-table', '')
			host.innerHTML = markup
			root.append(host)
			hosts.push(host)
		}
		const documents = new Map<HTMLTableElement, GridInterface>()
		const plugin = createVeneerTablePlugin((element) => {
			const existing = documents.get(element)
			if (existing !== undefined) return existing
			const model = createAdapterTableDocument(element)
			documents.set(element, model)
			return model
		})
		const registry = new VeneerRegistry(document)
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			for (const host of hosts.slice(0, -1)) {
				expect(registry.component(plugin, host)).toBeUndefined()
				await userEvent.click(requireValue(host.querySelector('button')))
				expect(registry.component(plugin, host)).toBeUndefined()
			}
			const valid = requireValue(hosts.at(-1))
			expect(registry.component(plugin, valid)).toBeDefined()
			await userEvent.click(requireValue(valid.querySelector('button')))
			expect(registry.component(plugin, valid)?.document.sort.orders()[0]?.direction).toBe(
				'ascending',
			)
		} finally {
			scope.destroy()
			for (const model of documents.values()) model.destroy()
			root.remove()
		}
	})

	it('leaves a table that its model does not match unbound at boot and at a click, and reports nothing', async () => {
		const root = render(
			'<table class="table" data-vn-table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td>B</td></tr><tr><td>A</td></tr></tbody></table>',
		)
		const host = requireValue(root.querySelector('table'))
		const model = createAdapterTableDocument(host)
		model.rows.remove('row-1')
		const plugin = createVeneerTablePlugin(() => model)
		const registry = new VeneerRegistry(document)
		const errors = createRecorder<readonly [unknown]>()
		const stop = recordWindowErrors(window, (event) => errors.handler(event.error))
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			expect(registry.component(plugin, host)).toBeUndefined()
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(registry.component(plugin, host)).toBeUndefined()
			expect(errors.calls).toStrictEqual([])
		} finally {
			scope.destroy()
			stop()
			model.destroy()
			root.remove()
		}
	})

	it('leaves Bootstrap-only pages and nested blank scopes unbound', async () => {
		const root = render(
			'<div><table class="table" data-vn-table><thead><tr><th><button>Value</button></th></tr></thead><tbody><tr><td>2</td></tr><tr><td>1</td></tr></tbody></table></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('table'))
		const registry = new VeneerRegistry(document)
		const documents = new Map<HTMLTableElement, GridInterface>()
		const plugin = createVeneerTablePlugin((element) => {
			const existing = documents.get(element)
			if (existing !== undefined) return existing
			const model = createAdapterTableDocument(element)
			documents.set(element, model)
			return model
		})
		const bootstrap = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			await userEvent.click(requireValue(host.querySelector('button')))
			expect(registry.component(plugin, host)).toBeUndefined()
			bootstrap.destroy()
			const nested = createVeneer(requireValue(root.querySelector('div')))
			const scope = createVeneer(root, { plugins: [plugin] })
			try {
				await userEvent.click(requireValue(host.querySelector('button')))
				expect(registry.component(plugin, host)).toBeUndefined()
			} finally {
				scope.destroy()
				nested.destroy()
			}
		} finally {
			bootstrap.destroy()
			root.remove()
		}
	})

	it('boots time hosts and leaves unmarked time elements untouched', async () => {
		const root = document.createElement('section')
		root.innerHTML =
			'<time datetime="2020-01-01T00:00:00Z" data-vn-time></time><time datetime="2020-01-01T00:00:00Z">Author date</time>'
		document.body.append(root)
		const changes = createRecorder<readonly [Event]>()
		root.addEventListener(VENEER_TIME_EVENTS.change, changes.handler)
		const plugin = createVeneerTimePlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			await waitForCondition('boot writes relative time', () => changes.count === 1)
			const marked = requireValue(root.querySelector<HTMLTimeElement>('time[data-vn-time]'))
			const unmarked = requireValue(root.querySelector<HTMLTimeElement>('time:not([data-vn-time])'))
			expect(new VeneerRegistry(document).component(plugin, marked)?.active).toBe(true)
			expect(new VeneerRegistry(document).component(plugin, unmarked)).toBeUndefined()
			expect(unmarked.textContent).toBe('Author date')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots each editor from its attribute alone, and lets the markup of a host name another heading level than the plugin', () => {
		const region = '<div contenteditable="true" data-vn-editor-region><p>Seal</p></div>'
		const root = render(
			`<div data-vn-editor>${region}</div><div data-vn-editor data-vn-editor-level="5">${region}</div><div data-vn-editor data-vn-editor-level="9">${region}</div><div>${region}</div>`,
		)
		const plugin = createVeneerEditorPlugin({ level: 3 })
		const scope = createVeneer(root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		try {
			const values = [...root.querySelectorAll<HTMLElement>(':scope > div')].map((host) => {
				const editor = registry.component(plugin, host)
				editor?.region.focus()
				return editor?.apply('--heading') === true ? editor.value : undefined
			})
			expect(values).toStrictEqual(['<h3>Seal</h3>', '<h5>Seal</h5>', '<h3>Seal</h3>', undefined])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots each group and each row that folds from its attribute alone, and lets a group wrap from its markup or from the plugin', async () => {
		const root = render(
			'<div role="toolbar" data-vn-rove data-vn-rove-wrap><button>First</button><button>Last</button></div><div role="toolbar" data-vn-rove><button>First</button><button>Last</button></div><div role="toolbar"><button>First</button></div><div data-vn-overflow><div data-vn-overflow-more hidden><button data-bs-toggle="dropdown">More</button><div class="dropdown-menu"></div></div></div>',
		)
		const [wrapped, plain, bare] = [...root.querySelectorAll<HTMLElement>('[role="toolbar"]')]
		const row = requireValue(root.querySelector<HTMLElement>('[data-vn-overflow]'))
		const rove = createVeneerRovePlugin()
		const overflow = createVeneerOverflowPlugin()
		const scope = createVeneer(root, { plugins: [rove, overflow] })
		const registry = new VeneerRegistry(document)
		try {
			expect(registry.component(rove, requireValue(bare))).toBeUndefined()
			expect(registry.component(overflow, row)?.element).toBe(row)
			for (const host of [wrapped, plain]) {
				requireValue(host?.querySelectorAll('button')[1]).focus()
				await pressKeys('{ArrowRight}')
			}
			expect([
				registry.component(rove, requireValue(wrapped))?.current?.textContent,
				registry.component(rove, requireValue(plain))?.current?.textContent,
			]).toStrictEqual(['First', 'Last'])
		} finally {
			scope.destroy()
		}
		const wide = createVeneerRovePlugin({ wrap: true }).create(
			requireValue(plain),
			new VeneerRegistry(document),
		)
		try {
			requireValue(plain?.querySelectorAll('button')[1]).focus()
			await pressKeys('{ArrowRight}')
			expect(wide.current?.textContent).toBe('First')
		} finally {
			wide.destroy()
			root.remove()
		}
	})

	it('boots clocks and timers from their attributes alone, over the leaves the plugins carry', () => {
		const root = render(
			'<time lang="en-GB" data-vn-clock data-vn-clock-unit="minute"></time><time lang="en-GB" data-vn-clock></time><div data-vn-timer data-vn-timer-duration="5000"></div><div data-vn-timer></div><div data-part></div>',
		)
		const clocks = createVeneerClockPlugin({ unit: 'second' })
		const timers = createVeneerTimerPlugin({ duration: 9000 })
		const scope = createVeneer(root, { plugins: [clocks, timers] })
		const registry = new VeneerRegistry(document)
		try {
			expect(
				[...root.querySelectorAll('time')].map(({ textContent }) =>
					textContent.replaceAll(/\d/gu, '0'),
				),
			).toStrictEqual(['00:00', '00:00:00'])
			expect(
				[...root.querySelectorAll('div')].map((host) => {
					const component = registry.component(timers, host)
					return [component?.phase, component?.time]
				}),
			).toStrictEqual([
				['idle', 5000],
				['idle', 9000],
				[undefined, undefined],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots password fields from their attributes alone, with the words the plugin carries', () => {
		const root = render(
			'<div data-vn-password><input type="password" value="freight"><p data-vn-password-rule="lower">A lower-case letter <span data-vn-password-word></span></p></div><div data-part></div>',
		)
		const passwords = createVeneerPasswordPlugin({ describe: ({ reason }) => `fact: ${reason}` })
		const scope = createVeneer(root, { plugins: [passwords] })
		const registry = new VeneerRegistry(document)
		try {
			expect(
				[...root.querySelectorAll('div')].map(
					(host) => registry.component(passwords, host)?.state.level,
				),
			).toStrictEqual([1, undefined])
			expect(root.querySelector('[data-vn-password-word]')?.textContent).toBe('fact: met')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots calendars from their attributes alone, over the leaves the plugin carries', () => {
		const root = render(
			'<div lang="en-GB" data-vn-calendar data-vn-calendar-month="2027-03" data-vn-calendar-min="2027-03-05"></div><div lang="en-GB" data-vn-calendar></div><div data-part></div>',
		)
		const calendars = createVeneerCalendarPlugin({
			month: '2027-04',
			min: '2027-04-10',
			marks: new Map([['2027-04-05', 1]]),
		})
		const scope = createVeneer(root, { plugins: [calendars] })
		try {
			expect(
				[...root.querySelectorAll('div')].map((host) => [
					host.querySelector('caption')?.textContent,
					readCalendarDays(host, '[aria-disabled="true"]').at(-1),
					readCalendarDays(host, '.calendar-day-marked'),
				]),
			).toStrictEqual([
				['March 2027', '2027-03-04', ['2027-04-05']],
				['April 2027', '2027-04-09', ['2027-04-05']],
				[undefined, undefined, []],
			])
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots wizards from their attribute alone, with the wording the plugin carries', () => {
		const root = render(
			'<form data-vn-wizard><p data-vn-wizard-status></p><fieldset data-vn-wizard-step><legend>Parcel</legend></fieldset><fieldset data-vn-wizard-step><legend>Pickup</legend></fieldset></form><form><fieldset data-vn-wizard-step><legend>Parcel</legend></fieldset><fieldset data-vn-wizard-step><legend>Pickup</legend></fieldset></form>',
		)
		const wizards = createVeneerWizardPlugin({
			describe: ({ label, position }) => `${label}, ${position}`,
		})
		const scope = createVeneer(root, { plugins: [wizards] })
		try {
			expect([...root.querySelectorAll('fieldset')].map(({ hidden }) => hidden)).toStrictEqual([
				false,
				true,
				false,
				false,
			])
			expect(root.querySelector('p')?.textContent).toBe('Parcel, 1')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots players from their attribute alone, and turns exclusive on from the plugin or from the attribute', async () => {
		const root = render(
			`<section data-vn-player data-vn-player-exclusive><audio controls src="${buildSilence(20)}"></audio></section><section data-vn-player><audio controls src="${buildSilence(21)}"></audio></section><section><audio controls></audio></section><button>Press</button>`,
		)
		const sounds = [...root.querySelectorAll('audio')]
		const scope = createVeneer(root, { plugins: [createVeneerPlayerPlugin()] })
		try {
			expect(sounds.map(({ controls }) => controls)).toStrictEqual([false, false, true])
			await userEvent.click(requireValue(root.querySelector('button')))
			await sounds[0]?.play()
			await sounds[1]?.play()
			await waitForCondition('the exclusive player gives way', () => sounds[0]?.paused === true)
			await sounds[0]?.play()
			expect(sounds.map(({ paused }) => paused)).toStrictEqual([false, false, true])
		} finally {
			scope.destroy()
		}
		const shared = createVeneer(root, {
			plugins: [createVeneerPlayerPlugin({ exclusive: true })],
		})
		try {
			await sounds[0]?.play()
			sounds[0]?.pause()
			await sounds[0]?.play()
			await waitForCondition('the other player gives way', () => sounds[1]?.paused === true)
		} finally {
			for (const sound of sounds) sound.pause()
			shared.destroy()
			root.remove()
		}
	})

	it('boots a small window from its button alone, and hides the button of a framed page that has none for its host', () => {
		const root = render(
			'<video id="popout-clip"></video><section id="popout-host"></section><button commandfor="popout-clip" command="--popout">Clip</button><button commandfor="popout-host" command="--popout">Section</button>',
		)
		const buttons = [...root.querySelectorAll('button')]
		const scope = createVeneer(root, { plugins: [createVeneerPopoutPlugin()] })
		try {
			expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([false, true])
		} finally {
			scope.destroy()
			root.remove()
		}
		expect(buttons.map(({ hidden }) => hidden)).toStrictEqual([false, false])
	})

	it('writes pressed intent only onto --wake buttons on a host that other commands target', async () => {
		const root = render(
			'<dialog id="wake-recipe"><button commandfor="wake-recipe" command="close">Close</button></dialog><button commandfor="wake-recipe" command="show-modal">Show recipe</button><button commandfor="wake-recipe" command="--wake">Keep screen on</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('dialog'))
		const button = requireValue(root.querySelector('button[command="--wake"]'))
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const scope = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
		const wake = createVeneerWake(host, { on: { change: changes.handler } })
		const browserContextId = readCDPField(await sendProtocol('Target.getTargetInfo'), [
			'targetInfo',
			'browserContextId',
		])
		try {
			await sendProtocol('Browser.grantPermissions', {
				permissions: ['wakeLockScreen'],
				origin: location.origin,
				browserContextId,
			})
			await userEvent.click(button)
			await waitForCondition('acquisition arrives', () => changes.count === 1)
			expect(button.getAttribute('aria-pressed')).toBe('true')
			for (const other of root.querySelectorAll('button:not([command="--wake"])'))
				expect(other.hasAttribute('aria-pressed')).toBe(false)
			await userEvent.click(button)
			await waitForCondition('release arrives', () => changes.count === 2)
			expect(button.getAttribute('aria-pressed')).toBe('false')
			for (const other of root.querySelectorAll('button:not([command="--wake"])'))
				expect(other.hasAttribute('aria-pressed')).toBe(false)
		} finally {
			wake.destroy()
			scope.destroy()
			root.remove()
			await sendProtocol('Browser.resetPermissions', { browserContextId })
		}
	})

	it('routes real clicks through commandForElement and updates every bound button at change time', async () => {
		const root = render(
			'<section id="wake-host"><button type="button" commandfor="wake-host" command="--wake" aria-pressed="false">Wake</button></section><button type="button" commandfor="wake-host" command="--wake" aria-pressed="false">Outside toggle</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(host.querySelector('button'))
		const events: string[] = []
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const native = createRecorder<readonly [CommandEvent]>()
		host.addEventListener('command', (event) => {
			if (event instanceof CommandEvent) native.handler(event)
		})
		const scope = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
		const wake = createVeneerWake(host, {
			on: {
				acquire: () => events.push('acquire'),
				release: () => events.push('release'),
				change: (event) => {
					events.push('change')
					changes.handler(event)
				},
			},
		})
		const grant = {
			permissions: ['wakeLockScreen'],
			origin: location.origin,
			browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
				'targetInfo',
				'browserContextId',
			]),
		}
		try {
			await sendProtocol('Browser.grantPermissions', grant)
			console.log(
				'wake-grant',
				JSON.stringify({
					browser: navigator.userAgent,
					command: 'Browser.grantPermissions',
					version: readCDPField(await sendProtocol('Browser.getVersion'), ['product']),
					...grant,
				}),
			)
			await userEvent.click(button)
			await waitForCondition('acquisition arrives', () => changes.count === 1)
			expect(wake.active).toBe(true)
			expect(events).toEqual(['acquire', 'change'])
			expect(changes.calls[0]?.[0].detail.active).toBe(true)
			expect(
				Array.from(root.querySelectorAll('button'), (bound) => bound.getAttribute('aria-pressed')),
			).toEqual(['true', 'true'])
			expect(native.calls[0]?.[0].command).toBe('--wake')
			expect(native.calls[0]?.[0].source).toBe(button)
			const added = button.cloneNode(true)
			root.append(added)
			await userEvent.click(button)
			await waitForCondition('release arrives', () => changes.count === 2)
			expect(wake.active).toBe(false)
			expect(events).toEqual(['acquire', 'change', 'release', 'change'])
			expect(changes.calls.map(([event]) => event.detail.active)).toEqual([true, false])
			expect(
				Array.from(root.querySelectorAll('button'), (bound) => bound.getAttribute('aria-pressed')),
			).toEqual(['false', 'false', 'false'])
			expect(native.count).toBe(2)
			// A press and the method make the same moves.
			await userEvent.click(button)
			await waitForCondition('the second lock begins', () => changes.count === 3)
			await wake.toggle()
			expect(events.slice(4)).toEqual(['acquire', 'change', 'release', 'change'])
			console.log(
				'wake-toggle',
				JSON.stringify({
					browser: navigator.userAgent,
					events,
					changes: [true, false],
					pressed: ['false', 'false', 'false'],
					native: native.count,
				}),
			)
		} finally {
			wake.destroy()
			scope.destroy()
			root.remove()
			await sendProtocol('Browser.resetPermissions', {
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
			})
		}
	})

	it('projects retained intent onto a button inserted after acquisition when the platform releases the sentinel', async () => {
		const root = render('<section><button command="--wake">Keep screen on</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		host.id = crypto.randomUUID()
		const button = requireValue(host.querySelector('button'))
		button.setAttribute('commandfor', host.id)
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const scope = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
		const wake = createVeneerWake(host, { on: { change: changes.handler } })
		const browserContextId = readCDPField(await sendProtocol('Target.getTargetInfo'), [
			'targetInfo',
			'browserContextId',
		])
		const objectGroup = crypto.randomUUID()
		try {
			await sendProtocol('Browser.grantPermissions', {
				permissions: ['wakeLockScreen'],
				origin: location.origin,
				browserContextId,
			})
			await userEvent.click(button)
			await waitForCondition('acquisition arrives', () => changes.count === 1)
			expect(wake.active).toBe(true)
			const added = document.createElement('button')
			added.setAttribute('command', '--wake')
			added.setAttribute('commandfor', host.id)
			added.setAttribute('aria-pressed', 'false')
			added.textContent = 'Keep screen on outside'
			root.append(added)
			expect(added.getAttribute('aria-pressed')).toBe('false')
			await sendProtocol('DOM.getDocument', { depth: -1, pierce: true })
			const search = await sendProtocol('DOM.performSearch', { query: `[id="${host.id}"]` })
			const searchId = readCDPField(search, ['searchId'])
			if (typeof searchId !== 'string') throw new Error('Missing search id')
			try {
				const nodes = await sendProtocol('DOM.getSearchResults', {
					searchId,
					fromIndex: 0,
					toIndex: 1,
				})
				const ids = readCDPField(nodes, ['nodeIds'])
				const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
				if (typeof nodeId !== 'number') throw new Error('Missing node id')
				const resolved = await sendProtocol('DOM.resolveNode', { nodeId, objectGroup })
				const hostId = readCDPField(resolved, ['object', 'objectId'])
				if (typeof hostId !== 'string') throw new Error('Missing host object')
				const prototype = await sendProtocol('Runtime.callFunctionOn', {
					objectId: hostId,
					objectGroup,
					functionDeclaration:
						'function () { return this.ownerDocument.defaultView.WakeLockSentinel.prototype }',
				})
				const prototypeObjectId = readCDPField(prototype, ['result', 'objectId'])
				if (typeof prototypeObjectId !== 'string') throw new Error('Missing sentinel prototype')
				const sentinels = await sendProtocol('Runtime.queryObjects', {
					prototypeObjectId,
					objectGroup,
				})
				const objectId = readCDPField(sentinels, ['objects', 'objectId'])
				if (typeof objectId !== 'string') throw new Error('Missing sentinel references')
				const released = await sendProtocol('Runtime.callFunctionOn', {
					objectId,
					functionDeclaration:
						'async function () { const live = this.filter(sentinel => !sentinel.released); await Promise.all(live.map(sentinel => sentinel.release())); return live.length }',
					awaitPromise: true,
					returnByValue: true,
				})
				expect(readCDPField(released, ['result', 'value'])).toBe(1)
			} finally {
				await sendProtocol('DOM.discardSearchResults', { searchId })
			}
			await waitForCondition('platform release arrives', () => changes.count === 2)
			expect(wake.requested).toBe(true)
			expect(wake.active).toBe(false)
			expect(added.getAttribute('aria-pressed')).toBe('true')
		} finally {
			wake.destroy()
			scope.destroy()
			root.remove()
			await sendProtocol('Runtime.releaseObjectGroup', { objectGroup })
			await sendProtocol('Browser.resetPermissions', { browserContextId })
		}
	})

	it('records acquisition under the harness default permission without a wake grant', async () => {
		const root = render(
			'<section id="wake-refused"><button type="button" commandfor="wake-refused" command="--wake" aria-pressed="false">Wake</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(host.querySelector('button'))
		const errors = createRecorder<readonly [VeneerWakeEventMap['error']]>()
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const requests = createRecorder<readonly [Event]>()
		const wake = createVeneerWake(host, {
			on: { acquire: requests.handler, error: errors.handler, change: changes.handler },
		})
		const scope = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
		try {
			await sendProtocol('Browser.resetPermissions', {
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
			})
			await userEvent.click(button)
			console.log(
				'wake-ungranted-reading',
				JSON.stringify({
					active: wake.active,
					pressed: wake.requested,
					errors: errors.count,
					changes: changes.count,
					permission: (await navigator.permissions.query({ name: 'screen-wake-lock' })).state,
				}),
			)

			await waitForCondition('default permission acquires', () => changes.count === 1)
			expect(requests.count).toBe(1)
			expect(errors.count).toBe(0)
			expect(wake.active).toBe(true)
			expect(wake.requested).toBe(true)
			expect(button.getAttribute('aria-pressed')).toBe('true')
		} finally {
			wake.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('ignores other commands and a nested blank scope for the wake plugin', async () => {
		const root = render(
			'<div><button type="button" commandfor="wake-nested" command="--wake">Nested</button><section id="wake-nested"></section></div><button type="button" commandfor="wake-other" command="--other">Other</button><section id="wake-other"></section>',
		)
		document.body.append(root)
		const scope = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
		const nested = createVeneer(requireValue(root.querySelector('div')))
		try {
			for (const button of root.querySelectorAll('button')) await userEvent.click(button)
			for (const host of root.querySelectorAll('section'))
				expect(
					new VeneerRegistry(document).component(createVeneerWakePlugin(), host),
				).toBeUndefined()
		} finally {
			nested.destroy()
			scope.destroy()
			root.remove()
		}
	})

	it('adds no platform listeners without composition and releases the composed wake controller listeners', async () => {
		const root = render('<section><button type="button" command="--wake">Wake</button></section>')
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		host.id = crypto.randomUUID()
		const button = requireValue(host.querySelector('button'))
		button.setAttribute('commandfor', host.id)
		await sendProtocol('DOM.getDocument', { depth: -1, pierce: true })
		const search = await sendProtocol('DOM.performSearch', {
			query: `[id="${host.id}"]`,
			includeUserAgentShadowDOM: true,
		})
		const searchId = readCDPField(search, ['searchId'])
		if (typeof searchId !== 'string') throw new Error('Missing search id')
		const nodes = await sendProtocol('DOM.getSearchResults', { searchId, fromIndex: 0, toIndex: 1 })
		const ids = readCDPField(nodes, ['nodeIds'])
		const nodeId: unknown = Array.isArray(ids) ? ids[0] : undefined
		if (typeof nodeId !== 'number') throw new Error('Missing node id')
		const resolved = await sendProtocol('DOM.resolveNode', { nodeId })
		const hostId = readCDPField(resolved, ['object', 'objectId'])
		if (typeof hostId !== 'string') throw new Error('Missing host object')
		const owner = await sendProtocol('Runtime.callFunctionOn', {
			objectId: hostId,
			functionDeclaration: 'function () { return this.ownerDocument }',
		})
		const objectId = readCDPField(owner, ['result', 'objectId'])
		if (typeof objectId !== 'string') throw new Error('Missing document object')
		const before = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
		const blank = createVeneer(root, { plugins: createBootstrapPlugins() })
		try {
			await userEvent.click(button)
			const idle = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			for (const name of ['visibilitychange'])
				expect(countCDPListeners(idle, name)).toBe(countCDPListeners(before, name))
			expect(new VeneerRegistry(document).component(createVeneerWakePlugin(), host)).toBeUndefined()
			blank.destroy()
			const composed = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
			host.addEventListener(VENEER_WAKE_EVENTS.acquire, (event) => event.preventDefault(), {
				once: true,
			})
			try {
				await userEvent.click(button)
				const active = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
				for (const name of ['visibilitychange'])
					expect(countCDPListeners(active, name)).toBe(countCDPListeners(before, name) + 1)
			} finally {
				composed.destroy()
			}
			const after = await sendProtocol('DOMDebugger.getEventListeners', { objectId })
			for (const name of ['visibilitychange'])
				expect(countCDPListeners(after, name)).toBe(countCDPListeners(before, name))
		} finally {
			blank.destroy()
			await sendProtocol('Runtime.releaseObject', { objectId })
			await sendProtocol('Runtime.releaseObject', { objectId: hostId })
			await sendProtocol('DOM.discardSearchResults', { searchId })
			root.remove()
		}
	})

	it('relays a denied platform rejection unchanged and clears the pressed intent', async () => {
		const root = render(
			'<section id="wake-refused"><button type="button" commandfor="wake-refused" command="--wake" aria-pressed="false">Wake</button></section>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector('section'))
		const button = requireValue(host.querySelector('button'))
		const errors = createRecorder<readonly [VeneerWakeEventMap['error']]>()
		const changes = createRecorder<readonly [VeneerWakeEventMap['change']]>()
		const requests = createRecorder<readonly [Event]>()
		const wake = createVeneerWake(host, {
			on: { acquire: requests.handler, error: errors.handler, change: changes.handler },
		})
		const scope = createVeneer(root, { plugins: [createVeneerWakePlugin()] })
		try {
			await sendProtocol('Browser.setPermission', {
				permission: { name: 'screen-wake-lock' },
				setting: 'denied',
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
				origin: location.origin,
			})
			await userEvent.click(button)
			console.log(
				'wake-denied-reading',
				JSON.stringify({
					active: wake.active,
					pressed: wake.requested,
					errors: errors.count,
					changes: changes.count,
					permission: (await navigator.permissions.query({ name: 'screen-wake-lock' })).state,
				}),
			)
			await waitForCondition('request is refused', () => errors.count === 1)
			const error = errors.calls[0]?.[0].detail.error
			const realm = requireValue(host.ownerDocument.defaultView)
			expect(error).toBeInstanceOf(realm.DOMException)
			if (!(error instanceof realm.DOMException)) throw new Error('Missing platform rejection')
			expect(error.name).toBe('NotAllowedError')
			console.log(
				'wake-refusal',
				JSON.stringify({
					browser: navigator.userAgent,
					name: error.name,
					message: error.message,
					errors: errors.count,
					requests: requests.count,
					changes: changes.count,
					active: wake.active,
					pressed: button.getAttribute('aria-pressed'),
				}),
			)
			expect(requests.count).toBe(1)
			expect(changes.count).toBe(0)
			expect(wake.active).toBe(false)
			expect(wake.requested).toBe(false)
			expect(button.getAttribute('aria-pressed')).toBe('false')
			const pending = wake.acquire()
			wake.destroy()
			await pending
			expect(errors.count).toBe(1)
			expect(changes.count).toBe(0)
			console.log(
				'wake-pending-refusal-teardown',
				JSON.stringify({
					browser: navigator.userAgent,
					errors: errors.count,
					changes: changes.count,
				}),
			)
		} finally {
			wake.destroy()
			scope.destroy()
			root.remove()
			await sendProtocol('Browser.resetPermissions', {
				browserContextId: readCDPField(await sendProtocol('Target.getTargetInfo'), [
					'targetInfo',
					'browserContextId',
				]),
			})
		}
	})

	it('boots marked autocomplete hosts and reports a refused anatomy without stopping boot', () => {
		const valid = renderListboxFixture()
		const refused = renderListboxFixture()
		refused.input.removeAttribute('autocomplete')
		const root = document.createElement('section')
		root.append(refused.root, valid.root)
		document.body.append(root)
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('LISTBOX_ANATOMY', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const scope = createVeneer(root, { plugins: [createVeneerAutocompletePlugin()] })
		try {
			expect(errors.count).toBe(1)
			const component = new VeneerRegistry(document).component(
				createVeneerAutocompletePlugin(),
				valid.host,
			)
			expect(component?.input).toBe(valid.input)
			expect(valid.input.getAttribute('role')).toBe('combobox')
			expect(
				new VeneerRegistry(document).component(createVeneerAutocompletePlugin(), refused.host),
			).toBeUndefined()
			expect(refused.input.hasAttribute('role')).toBe(false)
			const late = renderListboxFixture()
			root.append(late.root)
			expect(
				new VeneerRegistry(document).component(createVeneerAutocompletePlugin(), late.host),
			).toBeUndefined()
			expect(late.input.hasAttribute('role')).toBe(false)
			scope.destroy()
			expect(component?.destroyed).toBe(true)
			expect(valid.input.hasAttribute('role')).toBe(false)
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			root.remove()
		}
	})

	it('boots marked combobox hosts and reports a refused select without stopping boot', () => {
		const valid = renderComboboxFixture()
		const refused = renderComboboxFixture()
		refused.control.multiple = true
		const root = document.createElement('section')
		root.append(refused.root, valid.root)
		document.body.append(root)
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('COMBOBOX_CONTROL', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const scope = createVeneer(root, { plugins: [createVeneerComboboxPlugin()] })
		try {
			expect(errors.count).toBe(1)
			const registry = new VeneerRegistry(document)
			const component = registry.component(createVeneerComboboxPlugin(), valid.host)
			expect(component?.control).toBe(valid.control)
			expect(valid.input.hidden).toBe(false)
			expect(registry.component(createVeneerComboboxPlugin(), refused.host)).toBeUndefined()
			expect(refused.input.hidden).toBe(true)
			expect(refused.listbox.children).toHaveLength(0)
			const late = renderComboboxFixture()
			root.append(late.root)
			expect(registry.component(createVeneerComboboxPlugin(), late.host)).toBeUndefined()
			expect(late.input.hidden).toBe(true)
			scope.destroy()
			expect(component?.destroyed).toBe(true)
			expect(valid.input.hidden).toBe(true)
			expect(valid.listbox.children).toHaveLength(0)
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			root.remove()
		}
	})

	it.each(['form-first', 'combobox-first'] as const)(
		'shows a document fill in a combobox that a scope boots beside its form, plugins %s',
		(order) => {
			const fixture = renderComboboxFixture({ form: true })
			fixture.root.setAttribute(ATTRIBUTE_NAMES.veneer.form.host, '')
			const root = document.createElement('section')
			root.append(fixture.root)
			document.body.append(root)
			const model = createPortFormDocument({ default: 'gdansk' })
			const form = createVeneerFormPlugin({ document: () => model, guarded: false })
			const combobox = createVeneerComboboxPlugin()
			const scope = createVeneer(root, {
				plugins: order === 'form-first' ? [form, combobox] : [combobox, form],
			})
			try {
				expect([fixture.control.value, fixture.input.value]).toEqual(['gdansk', 'Gdańsk'])
				model.fill('port', 'riga')
				expect([fixture.control.value, fixture.input.value]).toEqual(['riga', 'Rīga'])
			} finally {
				scope.destroy()
				model.destroy()
				root.remove()
			}
		},
	)

	it('boots marked palette hosts over their modals, and boots a second one without the shortcut it reports as claimed', () => {
		const first = renderPaletteFixture()
		const second = renderPaletteFixture()
		const unmarked = renderPaletteFixture()
		unmarked.host.removeAttribute('data-vn-palette')
		const root = document.createElement('section')
		const malformed = renderPaletteFixture()
		malformed.host.setAttribute('data-vn-shortcut', 'kk')
		root.append(first.root, second.root, unmarked.root, malformed.root)
		document.body.append(root)
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('PALETTE_KEY', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const scope = createVeneer(root, { plugins: [createVeneerPalettePlugin({ shortcut: 'k' })] })
		try {
			expect(errors.count).toBe(2)
			const registry = new VeneerRegistry(document)
			const keyless = registry.component(createVeneerPalettePlugin(), malformed.host)
			expect(malformed.input.hasAttribute('aria-keyshortcuts')).toBe(false)
			keyless?.modal.show()
			expect(keyless?.modal.phase).toBe('shown')
			keyless?.modal.hide()
			const component = registry.component(createVeneerPalettePlugin(), first.host)
			expect(component?.input).toBe(first.input)
			expect(component?.modal).toBe(registry.component(createBootstrapModalPlugin(), first.host))
			expect(first.input.getAttribute('aria-keyshortcuts')).toBe('Control+K Meta+K')
			const other = registry.component(createVeneerPalettePlugin(), second.host)
			expect(second.input.hasAttribute('aria-keyshortcuts')).toBe(false)
			other?.modal.show()
			expect(other?.modal.phase).toBe('shown')
			other?.modal.hide()
			second.input.dispatchEvent(
				createKeyboardEvent('keydown', { key: 'k', code: 'KeyK', ctrlKey: true }),
			)
			expect([component?.modal.phase, other?.modal.phase]).toEqual(['shown', 'hidden'])
			component?.modal.hide()
			expect(registry.component(createVeneerPalettePlugin(), unmarked.host)).toBeUndefined()
			expect(registry.component(createBootstrapModalPlugin(), unmarked.host)).toBeUndefined()
			expect(unmarked.input.hasAttribute('role')).toBe(false)
			const late = renderPaletteFixture()
			root.append(late.root)
			expect(registry.component(createVeneerPalettePlugin(), late.host)).toBeUndefined()
			scope.destroy()
			expect(component?.destroyed).toBe(true)
			expect(component?.modal.isDisposed()).toBe(true)
			expect(first.input.hasAttribute('aria-keyshortcuts')).toBe(false)
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			root.remove()
		}
	})

	it('takes no option in a Bootstrap plugin beside boot in the one of a Popover and of a Tooltip', () => {
		expectTypeOf<
			| Parameters<typeof createBootstrapAlertPlugin>
			| Parameters<typeof createBootstrapButtonPlugin>
			| Parameters<typeof createBootstrapCarouselPlugin>
			| Parameters<typeof createBootstrapCollapsePlugin>
			| Parameters<typeof createBootstrapDropdownPlugin>
			| Parameters<typeof createBootstrapModalPlugin>
			| Parameters<typeof createBootstrapOffcanvasPlugin>
			| Parameters<typeof createBootstrapScrollspyPlugin>
			| Parameters<typeof createBootstrapTabPlugin>
			| Parameters<typeof createBootstrapToastPlugin>
		>().toEqualTypeOf<[]>()
		expectTypeOf(createBootstrapPopoverPlugin)
			.parameter(0)
			.toEqualTypeOf<{ readonly boot?: boolean } | undefined>()
		expectTypeOf(createBootstrapTooltipPlugin)
			.parameter(0)
			.toEqualTypeOf<{ readonly boot?: boolean } | undefined>()
	})

	it('exposes each custom plugin through its public engine interface', () => {
		expectTypeOf<ReturnType<typeof createVeneerAutocompletePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerAutocompleteInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerComboboxPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerComboboxInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerConfirmPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerConfirmInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerCopierPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerCopierInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerDragPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerDragInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerFollowPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerFollowInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerStickyPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerStickyInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerFormPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerFormInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerFullscreenPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerFullscreenInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerModePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerModeInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerIntakePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerIntakeInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerAttachPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerAttachInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerPalettePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerPaletteInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerResizerPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerResizerInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerSplitterPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerSplitterInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerFloaterPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerFloaterInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerIntervalPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerIntervalInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerTablePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerTableInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerTaggerPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerTaggerInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerClockPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerClockInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerTimePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerTimeInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerTimerPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerTimerInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerPasswordPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerPasswordInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerCalendarPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerCalendarInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerWizardPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerWizardInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerPlayerPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerPlayerInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerPopoutPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerPopoutInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerRovePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerRoveInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerOverflowPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerOverflowInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerEditorPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerEditorInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerToasterPlugin>>().toEqualTypeOf<
			PluginInterface<VeneerToasterInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerTreePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerTreeInterface>
		>()
		expectTypeOf<ReturnType<typeof createVeneerWakePlugin>>().toEqualTypeOf<
			PluginInterface<VeneerWakeInterface>
		>()
	})

	it('infers interface lookup and refuses incompatible registration types', () => {
		const registry = new VeneerRegistry(document)
		const plugin = createVeneerConfirmPlugin()
		const context = registry.context(plugin)
		const host = document.createElement('button')
		const component = registry.component(plugin, host)
		expectTypeOf(plugin.create).returns.toEqualTypeOf<VeneerConfirmInterface>()
		expectTypeOf(component).toEqualTypeOf<VeneerConfirmInterface | undefined>()
		expectTypeOf(context.component).returns.toEqualTypeOf<VeneerConfirmInterface | undefined>()
		expectTypeOf(context.own).parameter(0).toEqualTypeOf<VeneerConfirmInterface>()
		expectTypeOf(context.release).parameter(0).toEqualTypeOf<VeneerConfirmInterface>()
		expectTypeOf<VeneerCopierInterface>().not.toMatchTypeOf<Parameters<typeof context.own>[0]>()
		expectTypeOf<VeneerCopierInterface>().not.toMatchTypeOf<Parameters<typeof context.release>[0]>()
		expect(component).toBeUndefined()
	})

	it('takes hooks alone in the options of a Button and of a Tab, and a focus return without a target beside them in those of an Alert', () => {
		expectTypeOf<
			| readonly ['Button', keyof BootstrapButtonOptions]
			| readonly ['Tab', keyof BootstrapTabOptions]
			| readonly ['Alert', keyof BootstrapAlertOptions]
		>().toEqualTypeOf<
			readonly ['Button', 'on'] | readonly ['Tab', 'on'] | readonly ['Alert', 'on' | 'returnFocus']
		>()
		expectTypeOf<keyof NonNullable<BootstrapAlertOptions['returnFocus']>>().toEqualTypeOf<
			'fallback' | 'preventScroll'
		>()
	})
	it('exposes each Bootstrap plugin and constructor through its public engine interface', () => {
		expectTypeOf<ReturnType<typeof createBootstrapAlertPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapAlertInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapButtonPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapButtonInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapCarouselPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapCarouselInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapCollapsePlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapCollapseInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapDropdownPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapDropdownInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapModalPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapModalInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapOffcanvasPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapOffcanvasInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapScrollspyPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapScrollspyInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapTabPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapTabInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapToastPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapToastInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapTooltipPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapTooltipInterface>
		>()
		expectTypeOf<ReturnType<typeof createBootstrapPopoverPlugin>>().toEqualTypeOf<
			PluginInterface<BootstrapPopoverInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapAlert>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapAlertInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapButton>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapButtonInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapCarousel>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapCarouselInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapCollapse>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapCollapseInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapDropdown>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapDropdownInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapModal>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapModalInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapOffcanvas>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapOffcanvasInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapScrollspy>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapScrollspyInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapTab>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapTabInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapToast>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapToastInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapTooltip>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapTooltipInterface>
		>()
		expectTypeOf<ConstructorParameters<typeof BootstrapPopover>[1]>().toEqualTypeOf<
			ComponentContext<BootstrapPopoverInterface>
		>()
	})

	it('infers Bootstrap context ownership and refuses a different engine family', () => {
		const registry = new VeneerRegistry(document)
		const plugin = createBootstrapButtonPlugin()
		const context = registry.context(plugin)
		const host = document.createElement('button')
		const component = registry.component(plugin, host)
		expectTypeOf(plugin.create).returns.toEqualTypeOf<BootstrapButtonInterface>()
		expectTypeOf(component).toEqualTypeOf<BootstrapButtonInterface | undefined>()
		expectTypeOf(context).toEqualTypeOf<ConstructorParameters<typeof BootstrapButton>[1]>()
		expectTypeOf(context.component).returns.toEqualTypeOf<BootstrapButtonInterface | undefined>()
		expectTypeOf(context.own).parameter(0).toEqualTypeOf<BootstrapButtonInterface>()
		expectTypeOf(context.release).parameter(0).toEqualTypeOf<BootstrapButtonInterface>()
		expectTypeOf<BootstrapAlertInterface>().not.toMatchTypeOf<Parameters<typeof context.own>[0]>()
		expectTypeOf<BootstrapAlertInterface>().not.toMatchTypeOf<
			Parameters<typeof context.release>[0]
		>()
		expect(component).toBeUndefined()
	})

	it('keeps tooltip and popover ownership separate through inferred contexts', () => {
		const registry = new VeneerRegistry(document)
		const tooltip = registry.context(createBootstrapTooltipPlugin())
		const popover = registry.context(createBootstrapPopoverPlugin())
		expectTypeOf(tooltip).toEqualTypeOf<ConstructorParameters<typeof BootstrapTooltip>[1]>()
		expectTypeOf(popover).toEqualTypeOf<ConstructorParameters<typeof BootstrapPopover>[1]>()
		expectTypeOf(tooltip.own).parameter(0).toEqualTypeOf<BootstrapTooltipInterface>()
		expectTypeOf(popover.own).parameter(0).toEqualTypeOf<BootstrapPopoverInterface>()
		const host = document.createElement('button')
		expect(tooltip.component(host)).toBeUndefined()
		expect(popover.component(host)).toBeUndefined()
	})

	it('routes --mode command clicks through createVeneerModePlugin, skips disabled buttons, and ignores unknown values without constructing', async () => {
		const root = render(
			'<section id="mode-route-host"></section>' +
				'<section id="mode-unbooted-host"></section>' +
				'<button type="button" command="--mode" commandfor="mode-route-host" value="dark">Dark</button>' +
				'<button type="button" command="--mode" commandfor="mode-route-host" value="light" disabled>Disabled</button>' +
				'<button type="button" command="--mode" commandfor="mode-route-host" value="system" aria-disabled="true">Aria disabled</button>' +
				'<button type="button" command="--mode" commandfor="mode-route-host">Bare</button>' +
				'<button type="button" command="--mode" commandfor="mode-unbooted-host" value="sepia">Sepia</button>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLElement>('#mode-route-host'))
		const unbooted = requireValue(root.querySelector<HTMLElement>('#mode-unbooted-host'))
		const dark = requireValue(root.querySelector<HTMLButtonElement>('[value="dark"]'))
		const disabled = requireValue(root.querySelector<HTMLButtonElement>('[value="light"]'))
		const ariaDisabled = requireValue(root.querySelector<HTMLButtonElement>('[value="system"]'))
		const bare = requireValue(
			root.querySelector<HTMLButtonElement>('[command="--mode"]:not([value])'),
		)
		const unknown = requireValue(root.querySelector<HTMLButtonElement>('[value="sepia"]'))
		const plugin = createVeneerModePlugin()
		const scope = createVeneer(root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		try {
			await userEvent.click(unknown)
			expect([
				unbooted.hasAttribute('data-bs-theme'),
				registry.component(plugin, unbooted),
			]).toStrictEqual([false, undefined])
			await userEvent.click(bare)
			expect([host.hasAttribute('data-bs-theme'), registry.component(plugin, host)]).toStrictEqual([
				false,
				undefined,
			])
			await userEvent.click(dark)
			expect([
				host.getAttribute('data-bs-theme'),
				registry.component(plugin, host)?.choice,
				dark.getAttribute('aria-pressed'),
				dark.classList.contains('active'),
			]).toStrictEqual(['dark', 'dark', 'true', true])
			disabled.click()
			ariaDisabled.click()
			expect(registry.component(plugin, host)?.choice).toBe('dark')
		} finally {
			scope.destroy()
			root.remove()
		}
	})

	it('boots markup forms without a document, borrows where the handler returns one, and reports refused markup once per host leaving native checks intact', async () => {
		const root = render(
			'<form id="borrowed-form" data-vn-form><input name="title" value="Dispatch"></form>' +
				'<form id="markup-form" data-vn-form data-vn-reserved><input name="email" type="email" required><div data-vn-feedback="email"></div><button type="submit">Send</button></form>' +
				'<form id="bad-boot" data-vn-form><input type="month" name="period" required><button type="submit">Go</button></form>',
		)
		document.body.append(root)
		const borrowedHost = requireValue(root.querySelector<HTMLFormElement>('#borrowed-form'))
		const markupHost = requireValue(root.querySelector<HTMLFormElement>('#markup-form'))
		const badBoot = requireValue(root.querySelector<HTMLFormElement>('#bad-boot'))
		const borrowed = createAdapterFormDocument()
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('FORM_MARKUP', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const plugin = createVeneerFormPlugin({
			document: (element) => (element === borrowedHost ? borrowed : undefined),
			reserved: false,
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		const registry = new VeneerRegistry(document)
		try {
			const borrowedAdapter = requireValue(registry.component(plugin, borrowedHost))
			const markupAdapter = requireValue(registry.component(plugin, markupHost))
			const markupDocument = markupAdapter.document
			expect(borrowedAdapter.document).toBe(borrowed)
			expect(markupDocument.field('email')?.rule?.required).toBe(true)
			// Host data-vn-reserved wins over plugin reserved: false.
			expect(
				requireValue(markupHost.querySelector('[data-vn-feedback="email"]')).classList.contains(
					'min-lh-1',
				),
			).toBe(true)
			// Refused markup at boot reported once, unbound, keeps native check (no novalidate).
			expect([
				errors.count,
				registry.component(plugin, badBoot),
				badBoot.hasAttribute('novalidate'),
			]).toStrictEqual([1, undefined, false])
			// Subsequent routed events on badBoot must NOT report a second time, and native validation still refuses.
			const badInput = requireValue(badBoot.querySelector('input'))
			await userEvent.click(badInput)
			badInput.dispatchEvent(new Event('input', { bubbles: true }))
			badInput.dispatchEvent(new Event('change', { bubbles: true }))
			expect(badBoot.checkValidity()).toBe(false)
			badBoot.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
			expect(errors.count).toBe(1)

			// Refused markup inserted after boot reports once on its first routed interaction, then stays quiet.
			const badLate = document.createElement('form')
			badLate.setAttribute('data-vn-form', '')
			badLate.innerHTML = '<input type="week" name="wk" required>'
			root.append(badLate)
			const lateInput = requireValue(badLate.querySelector('input'))
			await userEvent.click(lateInput)
			lateInput.dispatchEvent(new Event('input', { bubbles: true }))
			lateInput.dispatchEvent(new Event('change', { bubbles: true }))
			expect([
				errors.count,
				registry.component(plugin, badLate),
				badLate.hasAttribute('novalidate'),
			]).toStrictEqual([2, undefined, false])

			scope.destroy()
			expect([borrowed.status, markupDocument.status]).toStrictEqual(['editing', 'abandoned'])
		} finally {
			scope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			borrowed.destroy()
			root.remove()
		}
	})

	it('reports FORM_OPTIONS once per host on bad plugin rules or bad binding leaves without deferring or repeating on routed events', async () => {
		const root = render(
			'<form id="bad-rules" data-vn-form><input name="query" required></form>' +
				'<form id="bad-binding" data-vn-form><input name="a"></form>',
		)
		document.body.append(root)
		const badRules = requireValue(root.querySelector<HTMLFormElement>('#bad-rules'))
		const badBinding = requireValue(root.querySelector<HTMLFormElement>('#bad-binding'))
		const errors = createRecorder<readonly [ErrorEvent]>()
		const listener = createCodeErrorListener('FORM_OPTIONS', errors.handler)
		window.addEventListener('error', listener, { capture: true })
		const rulesScope = createVeneer(badRules, {
			plugins: [createVeneerFormPlugin({ rules: { email: { email: true } } })],
		})
		const bindingScope = createVeneer(badBinding, {
			plugins: [createVeneerFormPlugin(JSON.parse('{"binding":{"summary":"bad"}}'))],
		})
		try {
			expect([
				errors.count,
				badRules.hasAttribute('novalidate'),
				badBinding.hasAttribute('novalidate'),
			]).toStrictEqual([2, false, false])
			for (const form of [badRules, badBinding]) {
				const input = requireValue(form.querySelector('input'))
				await userEvent.click(input)
				input.dispatchEvent(new Event('input', { bubbles: true }))
				input.dispatchEvent(new Event('change', { bubbles: true }))
				form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
			}
			expect(errors.count).toBe(2)
		} finally {
			rulesScope.destroy()
			bindingScope.destroy()
			window.removeEventListener('error', listener, { capture: true })
			root.remove()
		}
	})

	it('lets host data-vn-summary and data-vn-feedback beat plugin binding options on boot while direct factory options win over host markup', () => {
		const root = render(
			'<form id="host" data-vn-form>' +
				'<div id="m-sum" data-vn-summary hidden></div>' +
				'<input name="a" required>' +
				'<div id="m-fb-a" data-vn-feedback="a"></div>' +
				'<input name="b" required>' +
				'<button type="submit">Go</button>' +
				'</form>' +
				'<div id="p-sum" hidden></div><div id="p-fb-a"></div><div id="p-fb-b"></div>' +
				'<div id="c-sum" hidden></div><div id="c-fb-a"></div>',
		)
		document.body.append(root)
		const host = requireValue(root.querySelector<HTMLFormElement>('#host'))
		const mSum = requireValue(root.querySelector<HTMLElement>('#m-sum'))
		const mFbA = requireValue(root.querySelector<HTMLElement>('#m-fb-a'))
		const pSum = requireValue(root.querySelector<HTMLElement>('#p-sum'))
		const pFbA = requireValue(root.querySelector<HTMLElement>('#p-fb-a'))
		const pFbB = requireValue(root.querySelector<HTMLElement>('#p-fb-b'))
		const cSum = requireValue(root.querySelector<HTMLElement>('#c-sum'))
		const cFbA = requireValue(root.querySelector<HTMLElement>('#c-fb-a'))
		const plugin = createVeneerFormPlugin({
			guarded: false,
			binding: {
				summary: pSum,
				feedback: new Map([
					['a', pFbA],
					['b', pFbB],
				]),
			},
		})
		const scope = createVeneer(root, { plugins: [plugin] })
		try {
			host.requestSubmit()
			expect([
				mSum.hidden,
				pSum.hidden,
				mFbA.querySelector('[data-form-feedback="a"]') !== null,
				pFbA.querySelector('[data-form-feedback="a"]') !== null,
				pFbB.querySelector('[data-form-feedback="b"]') !== null,
			]).toStrictEqual([false, true, true, false, true])

			// Direct factory call keeps its options over the host markup.
			const direct = createVeneerForm(host, {
				guarded: false,
				binding: {
					summary: cSum,
					feedback: new Map([['a', cFbA]]),
				},
			})
			try {
				host.requestSubmit()
				expect([
					cSum.hidden,
					mSum.hidden,
					cFbA.querySelector('[data-form-feedback="a"]') !== null,
					mFbA.querySelector('[data-form-feedback="a"]') !== null,
				]).toStrictEqual([false, true, true, false])
			} finally {
				direct.destroy()
			}
		} finally {
			scope.destroy()
			root.remove()
		}
	})
})
