import type { SpecimenTone, WakeReading } from './types.js'
import { Alerts } from './sections/Alerts.js'
import { Apps } from './sections/Apps.js'
import { Badge } from './sections/Badge.js'
import { Blocks } from './sections/Blocks.js'
import { ButtonStates } from './sections/ButtonStates.js'
import { Buttons } from './sections/Buttons.js'
import { Calendar } from './sections/Calendar.js'
import { Cards } from './sections/Cards.js'
import { Cart } from './sections/Cart.js'
import { Charts } from './sections/Charts.js'
import { Choices } from './sections/Choices.js'
import { Clock } from './sections/Clock.js'
import { CommandPalette } from './sections/CommandPalette.js'
import { Conversation } from './sections/Conversation.js'
import { Entry } from './sections/Entry.js'
import { Fields } from './sections/Fields.js'
import { FileDrop } from './sections/FileDrop.js'
import { FormState } from './sections/FormState.js'
import { InputGroup } from './sections/InputGroup.js'
import { Layout } from './sections/Layout.js'
import { ListGroup } from './sections/ListGroup.js'
import { Media } from './sections/Media.js'
import { Menus } from './sections/Menus.js'
import { Modals } from './sections/Modals.js'
import { Navbar } from './sections/Navbar.js'
import { Navs } from './sections/Navs.js'
import { Offers } from './sections/Offers.js'
import { Passwords } from './sections/Passwords.js'
import { Pictures } from './sections/Pictures.js'
import { Placeholders } from './sections/Placeholders.js'
import { Planning } from './sections/Planning.js'
import { Player } from './sections/Player.js'
import { Popovers } from './sections/Popovers.js'
import { Print } from './sections/Print.js'
import { Progress } from './sections/Progress.js'
import { Questionnaire } from './sections/Questionnaire.js'
import { Options } from './sections/Options.js'
import { Search } from './sections/Search.js'
import { Rove } from './sections/Rove.js'
import { Sortable } from './sections/Sortable.js'
import { Spinners } from './sections/Spinners.js'
import { Tables } from './sections/Tables.js'
import { Timeline } from './sections/Timeline.js'
import { ToastQueue } from './sections/ToastQueue.js'
import { Toasts } from './sections/Toasts.js'
import { Tooltips } from './sections/Tooltips.js'
import { Typography } from './sections/Typography.js'
import { Wizard } from './sections/Wizard.js'
import { createRemotePlugin } from './sections/plugins.js'
import type {
	BootstrapCarouselInterface,
	VeneerIntakeBatch,
	VeneerIntakeIssue,
	VeneerModeChange,
} from '@src/browser'
import {
	createVeneer,
	createVeneerConfirm,
	createVeneerConfirmPlugin,
	createVeneerAutocompletePlugin,
	createVeneerComboboxPlugin,
	createVeneerTagger,
	createVeneerTaggerPlugin,
	describeTaggerNotice,
	createVeneerWake,
	createVeneerWakePlugin,
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createVeneerCopierPlugin,
	createVeneerDragPlugin,
	createVeneerFollowPlugin,
	createVeneerToasterPlugin,
	createVeneerFullscreen,
	createVeneerFullscreenPlugin,
	createVeneerMode,
	createVeneerPalettePlugin,
	createVeneerMenuPlugin,
	createVeneerForm,
	createVeneerTimePlugin,
	createVeneerTimerPlugin,
	createVeneerPasswordPlugin,
	createVeneerCalendarPlugin,
	createVeneerWizardPlugin,
	createVeneerPlayerPlugin,
	createVeneerPopoutPlugin,
	createVeneerRovePlugin,
	createVeneerOverflowPlugin,
	createVeneerTable,
	createVeneerResizer,
	createVeneerResizerPlugin,
	VENEER_MODE_CHOICES,
	BOOTSTRAP_ALERT_EVENTS,
	VENEER_TIME_EVENTS,
	VeneerRegistry,
	createBootstrapCarouselPlugin,
	createBootstrapScrollspyPlugin,
	createVeneerTreePlugin,
	createBootstrapScrollspy,
	createVeneerAttachPlugin,
	createVeneerIntakePlugin,
	createVeneerSplitterPlugin,
	readAttachMarkup,
	VENEER_SPLITTER_EVENTS,
	createBootstrapDropdown,
	createBootstrapModal,
} from '@src/browser'
import { ATTRIBUTE_NAMES, TOKEN_NAMES } from '@src/core'
import { isFunction, isObject } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import { createGrid } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import {
	BERTH_SCHEMA,
	CONTACT_MESSAGES,
	CONTACT_SCHEMA,
	DISPATCH_SCHEMA,
	EVENT_ROWS,
	FILE_KINDS,
	FULLSCREEN_STATUS,
	TREE_FOLDERS,
	WAKE_STATUS,
} from './constants.js'
import { Playground } from './Playground.js'
import { createIcon } from './factories.js'
import {
	buildElement,
	collectNames,
	createTreeRows,
	describeColor,
	describeConsignments,
	describeFileRefusal,
	describeFileSize,
	describeWakeRefusal,
	holdButton,
	renderWakeReading,
	writeState,
	writeTreeStatus,
} from './helpers.js'

/** Composes the retained reference specimens through their production controllers. */
export class Reference {
	readonly #lifetime = new AbortController()
	readonly #root: HTMLElement
	readonly #cycling = new Set<BootstrapCarouselInterface>()
	readonly #absent = new WeakMap<HTMLElement, string>()
	readonly #counts = new WeakMap<HTMLElement, number>()
	readonly #timers = new WeakMap<HTMLElement, number>()
	readonly #visibilities = new WeakMap<HTMLElement, DocumentVisibilityState>()
	readonly #refusals = new WeakMap<HTMLElement, object>()
	readonly #playground: Playground
	readonly #editing = new WeakMap<HTMLElement, HTMLElement>()

	/** Binds the reference within its owned page scope.
	 * @param root - The mounted showcase page.
	 */
	constructor(root: HTMLElement) {
		this.#root = root
		const document = root.ownerDocument
		const lifetime = this.#lifetime
		for (const section of root.querySelectorAll<HTMLElement>('#tokens')) this.#catalog(section)
		this.#read(root)
		// A color mode or a pack changes what every reading resolves, so each change rereads them.
		const modes = new MutationObserver(() => this.#read(root))
		modes.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-bs-theme', ATTRIBUTE_NAMES.veneer.theme],
		})
		lifetime.signal.addEventListener('abort', () => modes.disconnect(), { once: true })
		// The boundary reading follows a check.
		for (const section of root.querySelectorAll<HTMLElement>('#contrast'))
			section.addEventListener('change', () => this.#read(section), { signal: lifetime.signal })
		// The engine writes no focus when an alert leaves, so the figure takes the focus that the alert held.
		root.addEventListener(
			BOOTSTRAP_ALERT_EVENTS.close,
			({ defaultPrevented, target }) => {
				if (defaultPrevented || !(target instanceof HTMLElement)) return
				if (target.contains(root.ownerDocument.activeElement))
					target.closest('figure')?.focus({ preventScroll: true })
			},
			{ signal: lifetime.signal },
		)
		// The Scrollspy section's voyage log passes the script-only edges option and reports each mark.
		for (const host of root.querySelectorAll<HTMLElement>('#scrollspy-voyage')) {
			const output = host.closest('.card-body')?.querySelector<HTMLOutputElement>(':scope > output')
			const spy = createBootstrapScrollspy(host, {
				edges: true,
				on: {
					activate: (event) => {
						if (output !== null && output !== undefined)
							output.value = event.detail.related?.textContent.trim() ?? ''
					},
				},
			})
			lifetime.signal.addEventListener('abort', () => spy.destroy(), { once: true })
		}
		for (const input of root.querySelectorAll<HTMLInputElement>('#range input[type="range"]')) {
			const output = input.nextElementSibling
			if (!(output instanceof HTMLOutputElement)) continue
			output.value = input.value
			input.addEventListener(
				'input',
				() => {
					output.value = input.value
				},
				{ signal: lifetime.signal },
			)
		}
		for (const section of root.querySelectorAll<HTMLElement>('#relative-time')) {
			section.addEventListener(
				VENEER_TIME_EVENTS.change,
				() => {
					const count = this.#tally(section)
					const output = section.querySelector('output')
					if (output !== null) output.value = `${count} changes`
				},
				{ signal: lifetime.signal },
			)
		}
		for (const host of root.querySelectorAll<HTMLElement>('#splitter-horizontal-host')) {
			const output = host.parentElement?.querySelector(':scope > output')
			if (!(output instanceof HTMLOutputElement)) continue
			for (const name of Object.values(VENEER_SPLITTER_EVENTS))
				host.addEventListener(
					name,
					(event) => {
						const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
						// A dragged share carries the pointer's full fraction, so the readout keeps one decimal.
						output.value = `${event.type} ${JSON.stringify(detail, (_, value: unknown) =>
							typeof value === 'number' ? Math.round(value * 10) / 10 : value,
						)}`
					},
					{ signal: lifetime.signal },
				)
		}
		const plugins = [
			...createBootstrapPlugins(),
			createBootstrapTooltipPlugin({ boot: true }),
			createBootstrapPopoverPlugin({ boot: true }),
			createVeneerCopierPlugin(),
			createRemotePlugin(),
			createVeneerAutocompletePlugin(),
			createVeneerComboboxPlugin(),
			createVeneerTaggerPlugin(),
			createVeneerPalettePlugin(),
			createVeneerMenuPlugin(),
			createVeneerDragPlugin(),
			createVeneerFollowPlugin(),
			createVeneerToasterPlugin(),
			createVeneerFullscreenPlugin(),
			createVeneerTimePlugin(),
			createVeneerTimerPlugin(),
			createVeneerPasswordPlugin(),
			createVeneerCalendarPlugin(),
			createVeneerWizardPlugin(),
			createVeneerPlayerPlugin(),
			createVeneerPopoutPlugin(),
			createVeneerRovePlugin(),
			createVeneerOverflowPlugin(),
			createVeneerWakePlugin(),
			createVeneerTreePlugin({
				on: {
					request: (event) => {
						const { node } = event.detail
						const labels = TREE_FOLDERS[node.dataset.folderSource ?? '']
						const level = Number.parseInt(node.getAttribute('aria-level') ?? '1', 10) + 1
						event.detail.respond(
							labels === undefined
								? Promise.reject(new Error('The archive is offline'))
								: Promise.resolve(createTreeRows(document, level, labels)),
						)
					},
					load: (event) => {
						const { children, node } = event.detail
						writeTreeStatus(node, `${children.length} folders opened`, 'secondary')
					},
					error: (event) => {
						writeTreeStatus(
							event.detail.node,
							'The archive is offline. Open it to retry.',
							'danger',
						)
					},
					change: ({ detail }) => {
						// A moved section carries no leaves, and its outline words the move itself.
						if (!('leaves' in detail)) return
						const { length } = detail.leaves
						const count = length === 0 ? 'No' : String(length)
						writeTreeStatus(
							detail.node,
							`${count} ${length === 1 ? 'lane' : 'lanes'} selected`,
							'secondary',
						)
					},
				},
			}),
			createVeneerSplitterPlugin(),
			createVeneerIntakePlugin({
				on: {
					accept: (event) => {
						if (event.target instanceof HTMLElement) this.#settle(event.target, event.detail)
					},
					refuse: (event) => {
						if (event.target instanceof HTMLElement)
							this.#settle(event.target, event.detail, event.detail.issues)
					},
				},
			}),
			// The Attachments form's status sits beside its host, so each hook writes to its form's output.
			createVeneerAttachPlugin({
				on: {
					change: (event) => {
						const output =
							event.target instanceof HTMLElement
								? event.target.closest('form')?.querySelector('output')
								: undefined
						if (output !== null && output !== undefined)
							this.#attached(output, event.detail.files.length)
					},
					error: (event) => {
						const host = event.target instanceof HTMLElement ? event.target : undefined
						const output = host?.closest('form')?.querySelector('output')
						if (host === undefined || output === null || output === undefined) return
						this.#say(
							output,
							event.detail.reason === 'limit'
								? `Nothing attached. This form holds up to ${readAttachMarkup(host).limit} files; remove one to attach another.`
								: 'Nothing changed. The browser refused the new file list.',
							'danger',
						)
					},
				},
			}),
		]
		createVeneer(root, { plugins })
		// The page creates these two by itself, with words of its own, so its scope leaves them out.
		this.#playground = new Playground({
			plugins: [...plugins, createVeneerConfirmPlugin(), createVeneerResizerPlugin()],
		})
		for (const host of root.querySelectorAll<HTMLElement>('#tags-input [data-tags-maximum]')) {
			const maximum = Number.parseInt(host.dataset.tagsMaximum ?? '', 10)
			const tags = createVeneerTagger(host, {
				maximum,
				describe: (notice) =>
					notice.reason === 'maximum'
						? `Only ${maximum} reviewers fit here.`
						: describeTaggerNotice(notice),
			})
			lifetime.signal.addEventListener('abort', () => tags.destroy(), { once: true })
		}
		for (const reset of root.querySelectorAll<HTMLButtonElement>(
			'#tags-input button[data-tags-reset]',
		)) {
			const select = reset.form?.querySelector('select')
			const output = reset.form?.querySelector<HTMLOutputElement>('output[data-tags-warning]')
			if (select === null || select === undefined || output === null || output === undefined)
				continue
			// The engine removes the options it created and restores the authored selection on reset, so
			// Reset loses work only while the options differ from the ones the markup authored.
			const authored = new Set(select.options)
			const rest = output.value
			const warning = 'Press Reset again to return the recipients to Harbor desk.'
			const confirm = createVeneerConfirm(reset, {
				keep: true,
				when: () =>
					Array.from(select.options).some(
						(option) => !authored.has(option) || option.selected !== option.defaultSelected,
					),
				on: {
					arm: () => {
						this.#fill(reset, true)
						this.#say(output, warning, 'warning')
					},
					disarm: () => {
						this.#fill(reset, false)
						this.#say(output, rest, 'secondary')
					},
				},
			})
			lifetime.signal.addEventListener('abort', () => confirm.destroy(), { once: true })
		}
		const log = root.querySelector<HTMLElement>('#follow-activity')
		const stream = root.querySelector<HTMLButtonElement>('[data-follow-start]')
		const end = log?.lastElementChild
		if (log !== null && stream !== null && end instanceof HTMLElement) {
			stream.addEventListener(
				'click',
				() => {
					if (this.#timers.has(stream)) return
					const entry = buildElement(document, 'article', 'border-bottom py-2')
					const title = buildElement(document, 'h3', 'h6 mb-1', 'Dispatch update')
					const text = buildElement(document, 'p', 'small text-body-secondary mb-0')
					entry.append(title, text)
					end.before(entry)
					log.setAttribute('aria-busy', 'true')
					holdButton(stream, true, log)
					const words =
						'The loading team confirmed that every container is secured. The vessel is ready to depart from the north terminal.'.split(
							' ',
						)
					this.#timers.set(
						stream,
						window.setInterval(() => {
							text.append(`${text.textContent.length === 0 ? '' : ' '}${words.shift() ?? ''}`)
							if (words.length > 0) return
							window.clearInterval(this.#timers.get(stream))
							this.#timers.delete(stream)
							log.removeAttribute('aria-busy')
							holdButton(stream, false)
						}, 80),
					)
				},
				{ signal: lifetime.signal },
			)
			lifetime.signal.addEventListener(
				'abort',
				() => {
					window.clearInterval(this.#timers.get(stream))
					log.removeAttribute('aria-busy')
					holdButton(stream, false)
				},
				{ once: true },
			)
		}
		for (const host of root.querySelectorAll<HTMLElement>('#dispatch-checklist')) {
			const toggle = host.querySelector<HTMLInputElement>('#dispatch-screen-lock')
			// A release clears the visibility read at acquisition, so an error that follows reads as a
			// failed release rather than a refusal.
			const wake = createVeneerWake(host, {
				on: {
					acquire: () => {
						this.#visibilities.set(host, document.visibilityState)
					},
					release: () => {
						this.#visibilities.delete(host)
					},
					change: (event) => {
						if (toggle !== null) toggle.checked = wake.pressed
						this.#refusals.delete(host)
						const output = host.querySelector('output')
						if (output !== null)
							if (event.detail.active) this.#say(output, WAKE_STATUS.active, 'success')
							else this.#say(output, WAKE_STATUS.idle, 'secondary')
						const disclosure = host.querySelector('details')
						if (disclosure !== null) {
							disclosure.classList.add('d-none')
							disclosure.open = false
						}
						host.querySelector('#dispatch-checklist-detail')?.replaceChildren()
					},
					error: (event) => {
						if (toggle !== null) toggle.checked = wake.pressed
						const output = host.querySelector('output')
						const detail = host.querySelector('#dispatch-checklist-detail')
						if (output === null || !(detail instanceof HTMLElement)) return
						const started = this.#visibilities.get(host)
						if (started === undefined) {
							this.#say(output, WAKE_STATUS.release, 'danger')
							return
						}
						const policy: unknown = 'featurePolicy' in document ? document.featurePolicy : undefined
						const answer: unknown =
							isObject(policy) && 'allowsFeature' in policy && isFunction(policy.allowsFeature)
								? policy.allowsFeature('screen-wake-lock')
								: undefined
						const reading: WakeReading = {
							error: event.detail.error,
							protocol: location.protocol,
							secure: isSecureContext,
							missing: navigator.wakeLock === undefined,
							framed: self !== top,
							allowed: typeof answer === 'boolean' ? answer : undefined,
							visibility: started,
							agent: navigator.userAgent,
							permission: undefined,
						}
						this.#say(output, describeWakeRefusal(reading), 'danger')
						const token = {}
						this.#refusals.set(host, token)
						detail.replaceChildren(
							...renderWakeReading(reading).map((line) => buildElement(document, 'li', '', line)),
						)
						detail.closest('details')?.classList.remove('d-none')
						if (navigator.permissions === undefined) return
						void navigator.permissions.query({ name: 'screen-wake-lock' }).then(
							(status) => {
								if (this.#refusals.get(host) === token)
									detail.replaceChildren(
										...renderWakeReading({ ...reading, permission: status.state }).map((line) =>
											buildElement(document, 'li', '', line),
										),
									)
							},
							() => undefined,
						)
					},
				},
			})
			toggle?.addEventListener(
				'change',
				async () => {
					await wake.toggle()
					toggle.checked = wake.pressed
				},
				{ signal: lifetime.signal },
			)
			lifetime.signal.addEventListener('abort', () => wake.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('#fullscreen-preview')) {
			const fullscreen = createVeneerFullscreen(host, {
				on: {
					change: (event) => {
						const output = host.querySelector('output')
						if (output !== null)
							if (event.detail.active) this.#say(output, 'Fullscreen', 'success')
							else this.#say(output, 'Windowed', 'secondary')
					},
					// A refused request leaves the preview windowed, and the status names the refusal.
					error: () => {
						const output = host.querySelector('output')
						if (output !== null) this.#say(output, FULLSCREEN_STATUS.refused, 'danger')
					},
				},
			})
			lifetime.signal.addEventListener('abort', () => fullscreen.destroy(), { once: true })
		}
		// The Color modes specimen paints its own frame, so the page keeps the header's mode.
		for (const host of root.querySelectorAll<HTMLElement>('#color-modes [data-vn-mode]')) {
			const mode = createVeneerMode(host, {
				on: { change: (event) => this.#tone(host, event.detail) },
			})
			this.#tone(host, mode)
			for (const button of host.querySelectorAll<HTMLButtonElement>('button[value]')) {
				const choice = VENEER_MODE_CHOICES.find((candidate) => candidate === button.value)
				if (choice !== undefined)
					button.addEventListener('click', () => mode.choose(choice), { signal: lifetime.signal })
			}
			lifetime.signal.addEventListener('abort', () => mode.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLFormElement>('#form-state form[data-vn-form]')) {
			const model = createForm(DISPATCH_SCHEMA)
			// Save and Reset have nothing to do while the form is clean, and a press that leaves them so
			// hands focus to the field the person was editing.
			const actions = [
				...host.querySelectorAll<HTMLButtonElement>('button[type="submit"], button[type="reset"]'),
			]
			host.addEventListener(
				'focusin',
				(event) => {
					if (
						event.target instanceof HTMLElement &&
						event.target.matches('input, select, textarea')
					)
						this.#editing.set(host, event.target)
				},
				{ signal: lifetime.signal },
			)
			for (const action of actions) holdButton(action, true)
			// Reset is held while the form is clean, so every press that reaches it would drop edits; the
			// save status names what the second press loses while it is armed.
			const output = host.querySelector('output')
			const reset = host.querySelector<HTMLButtonElement>('button[type="reset"]')
			const warning =
				'Press Reset again to return the dispatch preferences to their last saved values.'
			const confirm =
				reset === null
					? undefined
					: createVeneerConfirm(reset, {
							keep: true,
							on: {
								arm: () => {
									this.#fill(reset, true)
									if (output !== null) this.#say(output, warning, 'warning')
								},
								disarm: () => {
									this.#fill(reset, false)
									if (output !== null && output.value === warning)
										this.#say(output, 'Unsaved changes', 'warning')
								},
							},
						})
			const form = createVeneerForm(host, model, {
				on: {
					dirty: () => {
						if (output !== null) this.#say(output, 'Unsaved changes', 'warning')
						for (const action of actions) holdButton(action, false)
					},
					clean: () => {
						if (output !== null) this.#say(output, 'All changes saved', 'success')
						const heir =
							this.#editing.get(host) ?? host.querySelector<HTMLElement>('input, select, textarea')
						for (const action of actions) holdButton(action, true, heir)
					},
				},
			})
			form.binding.emitter.on('submit', (submission) => model.accept(submission))
			lifetime.signal.addEventListener(
				'abort',
				() => {
					confirm?.destroy()
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
		// The Flush controls specimen saves its booking when Enter submits it, as the Form state form saves
		// on Save, so a changed field's mark clears on acceptance. It is a specimen, so leaving the page
		// asks nothing.
		for (const host of root.querySelectorAll<HTMLFormElement>(
			'#flush-controls form[data-vn-form]',
		)) {
			const model = createForm(BERTH_SCHEMA)
			const form = createVeneerForm(host, model, { guard: false })
			form.binding.emitter.on('submit', (submission) => model.accept(submission))
			lifetime.signal.addEventListener(
				'abort',
				() => {
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
		for (const host of root.querySelectorAll<HTMLFormElement>(
			'#form-state form[data-form-validation]',
		)) {
			const output = host.querySelector('output')
			const feedback = new Map<string, HTMLElement>()
			for (const destination of host.querySelectorAll<HTMLElement>('[data-form-feedback]')) {
				const name = destination.dataset.formFeedback
				if (name !== undefined) feedback.set(name, destination)
			}
			const model = createForm(CONTACT_SCHEMA, { messages: CONTACT_MESSAGES })
			// The feedback line is reserved, so the render count under the field keeps its place.
			const form = createVeneerForm(host, model, {
				binding: { feedback },
				reserve: true,
				on: {
					render: () => {
						const renders = this.#tally(host)
						if (output !== null)
							output.value = `Rendered ${renders} ${renders === 1 ? 'time' : 'times'}`
					},
				},
			})
			lifetime.signal.addEventListener(
				'abort',
				() => {
					form.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
		for (const host of root.querySelectorAll<HTMLTableElement>(
			'#data-tables table[data-vn-table]',
		)) {
			const scope = host.closest<HTMLElement>('[data-table-scope]') ?? undefined
			const projection = readTable(host)
			const model = createGrid(projection.schema, {
				rows: projection.rows,
				...(scope === undefined ? {} : { limit: 3 }),
				on: {
					sort: (orders) => {
						const output = host.closest('section')?.querySelector('output')
						const order = orders[0]
						const column = projection.schema.columns.find(
							(item) => item.key === order?.column,
						)?.label
						if (output !== null && output !== undefined)
							output.value =
								order === undefined ? 'Unsorted' : `Sorted by ${column}, ${order.direction}`
					},
					select: () => {
						const output = scope?.querySelector<HTMLOutputElement>(
							'output[aria-label="Consignment selection"]',
						)
						if (output === null || output === undefined) return
						const count = model.selection.keys.size
						output.value =
							count === 0
								? 'No consignment selected'
								: `${count} ${count === 1 ? 'consignment' : 'consignments'} selected`
					},
				},
			})
			const table = createVeneerTable(
				host,
				model,
				scope === undefined
					? {}
					: { binding: { scope, describe: { range: describeConsignments } } },
			)
			if (scope !== undefined) {
				const find = scope.querySelector<HTMLInputElement>('input[type="search"]')
				find?.addEventListener(
					'input',
					() => {
						model.filter.remove()
						if (find.value.trim() !== '')
							model.filter.set({
								column: 'reference',
								operator: 'contains',
								text: find.value.trim(),
							})
						model.pagination.move(1)
					},
					{ signal: lifetime.signal },
				)
			}
			// The sortable reference table also resizes its columns from the separators ending its headers.
			const resizer = host.hasAttribute('data-vn-resizer') ? createVeneerResizer(host) : undefined
			lifetime.signal.addEventListener(
				'abort',
				() => {
					resizer?.destroy()
					table.destroy()
					model.destroy()
				},
				{ once: true },
			)
		}
		// The script source of the Options merge order sits over the markup sources the toggle carries.
		for (const toggle of root.querySelectorAll<HTMLElement>('#options-script')) {
			const dropdown = createBootstrapDropdown(toggle, { dismiss: { inside: false } })
			lifetime.signal.addEventListener('abort', () => dropdown.destroy(), { once: true })
		}
		for (const section of root.querySelectorAll<HTMLElement>('#events')) {
			const body = section.querySelector('#events-table > tbody')
			for (const row of EVENT_ROWS)
				for (const [hook, name] of Object.entries(row.events)) {
					const line = buildElement(document, 'tr')
					const component = buildElement(document, 'th', '', row.component)
					component.setAttribute('scope', 'row')
					const key = buildElement(document, 'td')
					key.append(buildElement(document, 'code', '', hook))
					const wire = buildElement(document, 'td')
					wire.append(buildElement(document, 'code', 'text-nowrap', name))
					line.append(
						component,
						key,
						wire,
						buildElement(document, 'td', '', row.payload[hook] ?? ''),
						buildElement(document, 'td', '', row.cancelable.includes(hook) ? 'Yes' : 'No'),
					)
					body?.append(line)
				}
			const entries = section.querySelector('#events-entries')
			const empty = section.querySelector<HTMLElement>('[data-events-empty]')
			const cancel = section.querySelector<HTMLInputElement>('#events-cancel')
			for (const name of new Set(EVENT_ROWS.flatMap((row) => Object.values(row.events)))) {
				// The capture phase cancels before the component reads the event, and the bubble phase then
				// logs the outcome the component acted on.
				section.addEventListener(
					name,
					(event) => {
						if (cancel?.checked === true && name.startsWith('show.')) event.preventDefault()
					},
					{ capture: true, signal: lifetime.signal },
				)
				section.addEventListener(
					name,
					(event) => {
						entries?.append(
							buildElement(document, 'li', '', event.defaultPrevented ? `${name} canceled` : name),
						)
						if (empty !== null) empty.hidden = true
					},
					{ signal: lifetime.signal },
				)
			}
			section.querySelector('[data-events-clear]')?.addEventListener(
				'click',
				() => {
					entries?.replaceChildren()
					if (empty !== null) empty.hidden = false
				},
				{ signal: lifetime.signal },
			)
			const locked = section.querySelector<HTMLElement>('#events-locked')
			const status = section.querySelector<HTMLOutputElement>(
				'output[aria-label="Locked dialog status"]',
			)
			if (locked !== null && status !== null) {
				const modal = createBootstrapModal(locked, {
					on: {
						prevent: () => {
							status.value = 'The dialog stayed open.'
						},
						close: () => {
							status.value = 'Released.'
						},
					},
				})
				lifetime.signal.addEventListener('abort', () => modal.destroy(), { once: true })
			}
		}
		// The Attachments form's Submit reads the form's own data, so it names exactly the files the
		// form sends. An empty file input sends one unnamed entry, which names no file.
		for (const form of root.querySelectorAll<HTMLFormElement>('#file-drop form')) {
			const input = form.querySelector<HTMLInputElement>('input[type="file"]')
			const output = form.querySelector('output')
			const reset = form.querySelector<HTMLButtonElement>('button[type="reset"]')
			if (input === null || output === null || reset === null) continue
			form.addEventListener(
				'submit',
				() => {
					const names = new FormData(form)
						.getAll(input.name)
						.flatMap((entry) => (entry instanceof File && entry.name !== '' ? [entry.name] : []))
					if (names.length === 0) this.#say(output, 'Submitted no files.', 'secondary')
					else
						this.#say(
							output,
							`Submitted ${names.length} ${names.length === 1 ? 'file' : 'files'}: ${names.join(', ')}.`,
							'success',
						)
				},
				{ signal: lifetime.signal },
			)
			// A reset of an empty form changes no list, so no attach event reports it.
			form.addEventListener('reset', () => this.#attached(output, 0), { signal: lifetime.signal })
			// Reset drops every attached file, so it arms while the input holds one.
			const warning = 'Press Reset again to remove every attached file.'
			const confirm = createVeneerConfirm(reset, {
				keep: true,
				when: () => (input.files?.length ?? 0) > 0,
				on: {
					arm: () => {
						this.#fill(reset, true)
						this.#say(output, warning, 'warning')
					},
					disarm: () => {
						this.#fill(reset, false)
						if (output.value === warning) this.#attached(output, input.files?.length ?? 0)
					},
				},
			})
			lifetime.signal.addEventListener('abort', () => confirm.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-options]')) {
			const options = new Options(host)
			lifetime.signal.addEventListener('abort', () => options.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-cards]')) {
			const cards = new Cards(host)
			lifetime.signal.addEventListener('abort', () => cards.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-cart]')) {
			const cart = new Cart(host)
			lifetime.signal.addEventListener('abort', () => cart.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-typography]')) {
			const typography = new Typography(host)
			lifetime.signal.addEventListener('abort', () => typography.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-questionnaire]')) {
			const questionnaire = new Questionnaire(host)
			lifetime.signal.addEventListener('abort', () => questionnaire.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-conversation]')) {
			const conversation = new Conversation(host)
			lifetime.signal.addEventListener('abort', () => conversation.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-fields]')) {
			const fields = new Fields(host)
			lifetime.signal.addEventListener('abort', () => fields.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-navbar]')) {
			const navbar = new Navbar(host)
			lifetime.signal.addEventListener('abort', () => navbar.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-command-palette]')) {
			const palettes = new CommandPalette(host)
			lifetime.signal.addEventListener('abort', () => palettes.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-search]')) {
			const search = new Search(host)
			lifetime.signal.addEventListener('abort', () => search.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-list-group]')) {
			const rows = new ListGroup(host)
			lifetime.signal.addEventListener('abort', () => rows.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-input-group]')) {
			const notes = new InputGroup(host)
			lifetime.signal.addEventListener('abort', () => notes.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-file-drop]')) {
			const papers = new FileDrop(host)
			lifetime.signal.addEventListener('abort', () => papers.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-sortable]')) {
			const sortable = new Sortable(host)
			lifetime.signal.addEventListener('abort', () => sortable.destroy(), { once: true })
		}
		// The scope boots its lists at `load`, behind this constructor on a fresh page.
		if (document.readyState === 'complete') this.#space(root)
		else
			document.defaultView?.addEventListener('load', () => this.#space(root), {
				once: true,
				signal: lifetime.signal,
			})
		for (const host of root.querySelectorAll<HTMLElement>('[data-spinners]')) {
			const spinners = new Spinners(host)
			lifetime.signal.addEventListener('abort', () => spinners.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-toasts]')) {
			const toasts = new Toasts(host)
			lifetime.signal.addEventListener('abort', () => toasts.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-toast-queue]')) {
			const receipts = new ToastQueue(host)
			lifetime.signal.addEventListener('abort', () => receipts.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-popovers]')) {
			const popovers = new Popovers(host)
			lifetime.signal.addEventListener('abort', () => popovers.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-tooltips]')) {
			const tooltips = new Tooltips(host)
			lifetime.signal.addEventListener('abort', () => tooltips.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-button-states]')) {
			const states = new ButtonStates(host)
			lifetime.signal.addEventListener('abort', () => states.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-alerts]')) {
			const alerts = new Alerts(host)
			lifetime.signal.addEventListener('abort', () => alerts.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-badge]')) {
			const counts = new Badge(host)
			lifetime.signal.addEventListener('abort', () => counts.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-blocks]')) {
			const blocks = new Blocks(host)
			lifetime.signal.addEventListener('abort', () => blocks.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-offers]')) {
			const offers = new Offers(host)
			lifetime.signal.addEventListener('abort', () => offers.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-placeholders]')) {
			const placeholders = new Placeholders(host)
			lifetime.signal.addEventListener('abort', () => placeholders.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-progress]')) {
			const progress = new Progress(host)
			lifetime.signal.addEventListener('abort', () => progress.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-entry]')) {
			const entry = new Entry(host)
			lifetime.signal.addEventListener('abort', () => entry.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-clock]')) {
			const clock = new Clock(host)
			lifetime.signal.addEventListener('abort', () => clock.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-apps]')) {
			const apps = new Apps(host)
			lifetime.signal.addEventListener('abort', () => apps.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-charts]')) {
			const charts = new Charts(host)
			lifetime.signal.addEventListener('abort', () => charts.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-planning]')) {
			const planning = new Planning(host)
			lifetime.signal.addEventListener('abort', () => planning.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-passwords]')) {
			const passwords = new Passwords(host)
			lifetime.signal.addEventListener('abort', () => passwords.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-calendar]')) {
			const calendar = new Calendar(host)
			lifetime.signal.addEventListener('abort', () => calendar.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-wizard]')) {
			const wizard = new Wizard(host)
			lifetime.signal.addEventListener('abort', () => wizard.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-player]')) {
			const player = new Player(host)
			lifetime.signal.addEventListener('abort', () => player.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-rove]')) {
			const rove = new Rove(host)
			lifetime.signal.addEventListener('abort', () => rove.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-form-state]')) {
			const forms = new FormState(host)
			lifetime.signal.addEventListener('abort', () => forms.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-buttons]')) {
			const actions = new Buttons(host)
			lifetime.signal.addEventListener('abort', () => actions.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-navs]')) {
			const navs = new Navs(host)
			lifetime.signal.addEventListener('abort', () => navs.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-choices]')) {
			const choices = new Choices(host)
			lifetime.signal.addEventListener('abort', () => choices.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-tables]')) {
			const tables = new Tables(host)
			lifetime.signal.addEventListener('abort', () => tables.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-media]')) {
			const media = new Media(host)
			lifetime.signal.addEventListener('abort', () => media.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-pictures]')) {
			const pictures = new Pictures(host)
			lifetime.signal.addEventListener('abort', () => pictures.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-print]')) {
			const sheet = new Print(host)
			lifetime.signal.addEventListener('abort', () => sheet.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-menus]')) {
			const menus = new Menus(host)
			lifetime.signal.addEventListener('abort', () => menus.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-modals]')) {
			const modals = new Modals(host)
			lifetime.signal.addEventListener('abort', () => modals.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-layout]')) {
			const layout = new Layout(host)
			lifetime.signal.addEventListener('abort', () => layout.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('[data-timeline]')) {
			const timeline = new Timeline(host)
			lifetime.signal.addEventListener('abort', () => timeline.destroy(), { once: true })
		}
		lifetime.signal.addEventListener('abort', () => createVeneer(root).destroy(), {
			once: true,
		})
		window.addEventListener(
			'pagehide',
			(event) => {
				if (!event.persisted) lifetime.abort()
			},
			{ signal: lifetime.signal },
		)
		const registry = new VeneerRegistry(document)
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createBootstrapCarouselPlugin(), element)
			if (carousel?.cycling && element.closest('[hidden]') !== null) {
				this.#cycling.add(carousel)
				carousel.pause()
			}
		}
	}

	/** Reports one batch a reference intake settled: its status, then its files or its reasons. An
	 * Attachments form host reports only a refusal, in its form's status.
	 * @param host - The intake host that reported the batch.
	 * @param batch - The batch's files and the path they arrived by.
	 * @param issues - The refusal's issues; absent for an accepted batch.
	 */
	#settle(
		host: HTMLElement,
		batch: VeneerIntakeBatch,
		issues?: readonly VeneerIntakeIssue[],
	): void {
		const document = host.ownerDocument
		// An unreadable dropped entry breaks the match between issue indexes and files, so no reason
		// names a file then.
		const files = issues?.some((issue) => issue.reason === 'payload' && issue.index !== undefined)
			? []
			: batch.files
		// The Attachments form reports a refused batch in its own status; its change hook reports an
		// accepted one.
		const form = host.closest('#file-drop form')
		if (form !== null) {
			const output = form.querySelector('output')
			if (output !== null && issues !== undefined)
				this.#say(
					output,
					[
						'Nothing attached.',
						...issues.map((issue) => describeFileRefusal(issue, files, 'Attach files')),
					].join(' '),
					'danger',
				)
			return
		}
		const status = host.querySelector('output')
		const accepted = host.querySelector('#file-drop-accepted')
		const refused = host.querySelector('#file-drop-refused')
		if (status === null || accepted === null || refused === null) return
		const source = batch.by === 'drop' ? 'the drop' : 'the file picker'
		const count = batch.files.length
		if (issues === undefined)
			this.#say(
				status,
				`${count} ${count === 1 ? 'file' : 'files'} accepted from ${source}.`,
				'success',
			)
		else this.#say(status, `No files accepted from ${source}.`, 'danger')
		const rows =
			issues === undefined
				? batch.files.map((file) => {
						const kind = FILE_KINDS.types[file.type] ?? FILE_KINDS.unknown
						const row = buildElement(
							document,
							'li',
							'list-group-item d-flex align-items-center gap-2 small',
						)
						const glyph = createIcon(document, kind.icon)
						glyph.classList.add('flex-shrink-0')
						row.append(
							glyph,
							buildElement(document, 'span', 'fw-semibold text-break min-w-0', file.name),
							' ',
							buildElement(
								document,
								'span',
								'ms-auto text-body-secondary text-nowrap',
								`${kind.label} · ${describeFileSize(file.size)}`,
							),
						)
						return row
					})
				: issues.map((issue) => {
						const row = buildElement(
							document,
							'li',
							'list-group-item list-group-item-danger d-flex align-items-start gap-2 small',
						)
						const glyph = createIcon(document, 'exclamation-octagon-fill')
						glyph.classList.add('flex-shrink-0', 'mt-1')
						row.append(glyph, buildElement(document, 'span', '', describeFileRefusal(issue, files)))
						return row
					})
		const [filled, emptied] = issues === undefined ? [accepted, refused] : [refused, accepted]
		filled.replaceChildren(...rows)
		emptied.replaceChildren(
			buildElement(document, 'li', 'list-group-item small text-body-secondary', 'None yet'),
		)
	}

	/** Refreshes visibility-sensitive engines for example, page, and reference destinations.
	 * @param root - The revealed destination wrapper.
	 */
	reveal(root: HTMLElement): void {
		if (this.#lifetime.signal.aborted) return
		this.#playground.reveal(root)
		const registry = new VeneerRegistry(root.ownerDocument)
		for (const element of root.querySelectorAll<HTMLElement>('[data-bs-spy="scroll"]'))
			registry.component(createBootstrapScrollspyPlugin(), element)?.refresh()
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createBootstrapCarouselPlugin(), element)
			if (carousel !== undefined && this.#cycling.delete(carousel)) carousel.start()
		}
	}

	/** Releases acquired platform resources before their destination becomes hidden.
	 * @param root - The departing destination wrapper.
	 * @param signal - Cancellation for a superseded arrival.
	 * @returns True if resources were released; false if a release was refused or teardown ran.
	 */
	async depart(root: HTMLElement, signal: AbortSignal): Promise<boolean> {
		const registry = new VeneerRegistry(root.ownerDocument)
		for (const element of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
			if (this.#lifetime.signal.aborted || signal.aborted) return false
			const wake = registry.component(createVeneerWakePlugin(), element)
			if (wake !== undefined && (wake.active || wake.pressed)) {
				await wake.release()
				const toggle = element.querySelector<HTMLInputElement>('#dispatch-screen-lock')
				if (toggle !== null) toggle.checked = wake.pressed
				if (wake.active || wake.pressed) return false
			}
			const fullscreen = registry.component(createVeneerFullscreenPlugin(), element)
			if (fullscreen?.active) {
				await fullscreen.exit()
				if (fullscreen.active) return false
			}
		}
		if (this.#lifetime.signal.aborted || signal.aborted) return false
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createBootstrapCarouselPlugin(), element)
			if (carousel?.cycling) {
				this.#cycling.add(carousel)
				carousel.pause()
			}
		}
		return !this.#lifetime.signal.aborted
	}

	/** Releases every reference controller and listener. */
	destroy(): void {
		const registry = new VeneerRegistry(this.#root.ownerDocument)
		for (const element of [this.#root, ...this.#root.querySelectorAll<HTMLElement>('*')]) {
			const fullscreen = registry.component(createVeneerFullscreenPlugin(), element)
			if (fullscreen?.active) void fullscreen.exit()
			const wake = registry.component(createVeneerWakePlugin(), element)
			if (wake !== undefined && (wake.active || wake.pressed)) void wake.release()
		}
		this.#playground.destroy()
		this.#lifetime.abort()
		this.#cycling.clear()
	}

	#tone(host: HTMLElement, change: VeneerModeChange): void {
		for (const button of host.querySelectorAll<HTMLButtonElement>('button[value]')) {
			const pressed = button.value === change.choice
			button.classList.toggle('active', pressed)
			button.setAttribute('aria-pressed', String(pressed))
		}
		const output = host.querySelector('output')
		if (output !== null) output.value = `Choice: ${change.choice}. Mode: ${change.mode}.`
	}

	// Swaps a gated Reset between its resting class and the danger fill.
	#fill(reset: HTMLButtonElement, armed: boolean): void {
		reset.classList.toggle('btn-danger', armed)
		reset.classList.toggle('btn-body', !armed)
	}

	// Writes the words of an output and paints the state line that holds it.
	#say(output: HTMLOutputElement, text: string, tone: SpecimenTone): void {
		if (output.parentElement !== null) writeState(output.parentElement, text, tone)
	}

	// The sentence a Sortable list speaks wears no class of its own; the line keeps its height while it
	// is empty, so a move leaves the page in place.
	#space(root: HTMLElement): void {
		for (const host of root.querySelectorAll('[data-sortable] :is(ul, tbody)[data-vn-drag]')) {
			const output = (host.closest('table') ?? host).nextElementSibling
			if (output?.localName === 'output')
				output.classList.add('d-block', 'small', 'mt-2', 'min-lh-1', 'text-secondary-emphasis')
		}
	}

	// Writes the Attachments form's count sentence: how many files its list and its input hold.
	#attached(output: HTMLOutputElement, count: number): void {
		if (count === 0) this.#say(output, 'No files attached.', 'secondary')
		else this.#say(output, `${count} ${count === 1 ? 'file' : 'files'} attached.`, 'success')
	}

	// Counts one more event for the host and answers how many it has now seen.
	#tally(host: HTMLElement): number {
		const count = (this.#counts.get(host) ?? 0) + 1
		this.#counts.set(host, count)
		return count
	}

	// Lists each Veneer token in its component's figure with the first styles rule that declares it,
	// and marks its resolved cell to read the token on the first element that rule matches.
	#catalog(section: HTMLElement): void {
		const document = section.ownerDocument
		const declared = new Map<string, CSSStyleRule>()
		const sheet = document.getElementById('veneer-styles')
		if (sheet instanceof HTMLStyleElement && sheet.sheet !== null)
			this.#declare(sheet.sheet.cssRules, declared)
		for (const [key, group] of Object.entries(TOKEN_NAMES.veneer)) {
			// The catalog is the figure's last table; a probe table can precede it.
			const body = section.querySelector(`#tokens-${key} .card-body > table:last-child > tbody`)
			if (body === null) continue
			for (const name of collectNames(group)) {
				const rule = declared.get(name)
				const row = buildElement(document, 'tr')
				const token = buildElement(document, 'th', 'fw-normal')
				token.scope = 'row'
				const scope = buildElement(document, 'span', 'd-block text-body-secondary', 'on ')
				scope.append(
					buildElement(
						document,
						'code',
						'text-break',
						rule?.selectorText.split(',')[0]?.trim() ?? 'no rule of the styles sheet',
					),
				)
				token.append(buildElement(document, 'code', 'text-break', name), scope)
				const value = buildElement(document, 'td')
				value.append(
					buildElement(
						document,
						'code',
						'text-break',
						describeColor(rule?.style.getPropertyValue(name).trim() ?? 'Not declared'),
					),
				)
				const reading = buildElement(document, 'code', 'text-break', 'Not resolved on this page')
				reading.dataset.workbenchRead = name
				if (rule !== undefined) reading.dataset.workbenchProbe = rule.selectorText
				const resolved = buildElement(document, 'td')
				resolved.append(reading)
				row.append(token, value, resolved)
				body.append(row)
			}
		}
	}

	// Records the first rule that declares each Veneer token, through every layer and condition.
	#declare(rules: CSSRuleList, declared: Map<string, CSSStyleRule>): void {
		for (const rule of rules) {
			// A pseudo-element rule matches no element a reading could resolve on.
			if (rule instanceof CSSStyleRule && !rule.selectorText.includes('::'))
				for (const property of rule.style)
					if (property.startsWith('--vn-') && !declared.has(property)) declared.set(property, rule)
			if (rule instanceof CSSGroupingRule) this.#declare(rule.cssRules, declared)
		}
	}

	// Writes each reading's resolved value: the property named by `data-workbench-read` on the first
	// element `data-workbench-probe` matches in the reading's section, on the root, in the page, or in
	// the document, or on the reading itself. A color prints as hex, and a reading with no value keeps the text it was
	// authored with.
	#read(scope: ParentNode): void {
		const document = this.#root.ownerDocument
		for (const reading of scope.querySelectorAll<HTMLElement>('[data-workbench-read]')) {
			const absent = this.#absent.get(reading) ?? reading.textContent
			this.#absent.set(reading, absent)
			const selector = reading.dataset.workbenchProbe
			const probe =
				selector === undefined
					? reading
					: (reading.closest('section')?.querySelector(selector) ??
						(document.documentElement.matches(selector)
							? document.documentElement
							: this.#root.querySelector(selector)) ??
						document.querySelector(selector))
			const value =
				probe === null
					? ''
					: getComputedStyle(probe)
							.getPropertyValue(reading.dataset.workbenchRead ?? '')
							.trim()
			reading.textContent = value === '' ? absent : describeColor(value)
		}
	}
}
