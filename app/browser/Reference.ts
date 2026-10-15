import type { WakeReading } from './types.js'
import { createRemotePlugin } from './sections/plugins.js'
import type { CarouselInterface, IntakeBatch, IntakeIssue } from '@src/browser'
import {
	createVeneer,
	createAutocomplete,
	createAutocompletePlugin,
	createComboboxPlugin,
	createTagsPlugin,
	createWake,
	createWakePlugin,
	createBootstrapPlugins,
	createTooltipPlugin,
	createPopoverPlugin,
	createCopierPlugin,
	createDragPlugin,
	createFollowPlugin,
	createToaster,
	createToasterPlugin,
	createFullscreen,
	createFullscreenPlugin,
	createPalettePlugin,
	createVeneerForm,
	createTimePlugin,
	createVeneerTable,
	DRAG_EVENTS,
	TIME_EVENTS,
	Registry,
	createCarouselPlugin,
	createScrollspyPlugin,
	createTreePlugin,
	createScrollspy,
	createIntakePlugin,
	createSplitter,
	createSplitterPlugin,
	SPLITTER_EVENTS,
} from '@src/browser'
import { isFunction, isObject } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import { createTable } from '@orkestrel/table'
import { readTable } from '@orkestrel/table/browser'
import { DISPATCH_SCHEMA, FILE_KINDS, FILE_LIMITS, WAKE_STATUS } from './constants.js'
import { createIcon } from './factories.js'
import {
	buildElement,
	describeFileRefusal,
	describeFileSize,
	describeWakeRefusal,
	holdButton,
	renderWakeReading,
	syncCommands,
} from './helpers.js'

/** Composes the retained reference specimens through their production controllers. */
export class Reference {
	readonly #lifetime = new AbortController()
	readonly #root: HTMLElement
	readonly #cycling = new Set<CarouselInterface>()

	/** Binds the reference within its owned page scope.
	 * @param root - The mounted showcase page.
	 */
	constructor(root: HTMLElement) {
		this.#root = root
		const document = root.ownerDocument
		const lifetime = this.#lifetime
		for (const host of root.querySelectorAll<HTMLElement>('#engine-demo')) {
			const spy = createScrollspy(host, { edges: true })
			lifetime.signal.addEventListener('abort', () => spy.destroy(), { once: true })
		}
		// The Scrollspy section's voyage log passes the script-only edges option and reports each mark.
		for (const host of root.querySelectorAll<HTMLElement>('#scrollspy-voyage')) {
			const output = host.closest('.card-body')?.querySelector<HTMLOutputElement>(':scope > output')
			const spy = createScrollspy(host, {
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
			let count = 0
			section.addEventListener(
				TIME_EVENTS.change,
				() => {
					count += 1
					const output = section.querySelector('output')
					if (output !== null) output.value = `${count} changes`
				},
				{ signal: lifetime.signal },
			)
		}
		// The scope's plugin boots every splitter with one set of options, because markup carries none
		// (library gap 53), so the stacked specimen is composed first with its own axis and bounds, and
		// the boot keeps it.
		for (const host of root.querySelectorAll<HTMLElement>('#splitter-vertical-host')) {
			const splitter = createSplitter(host, {
				vertical: true,
				size: 40,
				min: 25,
				max: 75,
				step: 10,
			})
			lifetime.signal.addEventListener('abort', () => splitter.destroy(), { once: true })
		}
		for (const host of root.querySelectorAll<HTMLElement>('#splitter-horizontal-host')) {
			const output = host.parentElement?.querySelector(':scope > output')
			if (!(output instanceof HTMLOutputElement)) continue
			for (const name of Object.values(SPLITTER_EVENTS))
				host.addEventListener(
					name,
					(event) => {
						const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
						output.value = `${event.type} ${JSON.stringify(detail)}`
					},
					{ signal: lifetime.signal },
				)
		}
		createVeneer(root, {
			plugins: [
				...createBootstrapPlugins(),
				createTooltipPlugin({ boot: true }),
				createPopoverPlugin({ boot: true }),
				createCopierPlugin(),
				createRemotePlugin(),
				createAutocompletePlugin(),
				createComboboxPlugin(),
				createTagsPlugin(),
				createPalettePlugin(),
				createDragPlugin(),
				createFollowPlugin(),
				createToasterPlugin(),
				createFullscreenPlugin(),
				createTimePlugin(),
				createWakePlugin(),
				createTreePlugin(),
				createSplitterPlugin({ collapsible: true }),
				createIntakePlugin({
					limit: { size: FILE_LIMITS.size, count: FILE_LIMITS.count },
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
			],
		})
		const stack = root.querySelector<HTMLElement>('#toaster-stack')
		if (stack !== null) {
			const toaster = createToaster(stack)
			for (const button of root.querySelectorAll<HTMLButtonElement>('button[data-toaster-push]'))
				button.addEventListener(
					'click',
					() => {
						toaster.push({
							text: button.getAttribute('data-toaster-push') ?? '',
							severity: button.getAttribute('data-vn-severity') === 'alert' ? 'alert' : 'status',
							silent: button.hasAttribute('data-vn-silent'),
						})
					},
					{ signal: lifetime.signal },
				)
		}
		const log = root.querySelector<HTMLElement>('#follow-activity')
		const stream = root.querySelector<HTMLButtonElement>('[data-follow-start]')
		const end = log?.lastElementChild
		if (log !== null && stream !== null && end instanceof HTMLElement) {
			let timer: number | undefined
			stream.addEventListener(
				'click',
				() => {
					if (timer !== undefined) return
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
					timer = window.setInterval(() => {
						text.append(`${text.textContent.length === 0 ? '' : ' '}${words.shift() ?? ''}`)
						if (words.length > 0) return
						window.clearInterval(timer)
						timer = undefined
						log.removeAttribute('aria-busy')
						holdButton(stream, false)
					}, 80)
				},
				{ signal: lifetime.signal },
			)
			lifetime.signal.addEventListener(
				'abort',
				() => {
					window.clearInterval(timer)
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
			let started: DocumentVisibilityState | undefined
			let refusal: object | undefined
			const wake = createWake(host, {
				on: {
					acquire: () => {
						started = document.visibilityState
					},
					release: () => {
						started = undefined
					},
					change: (event) => {
						if (toggle !== null) toggle.checked = wake.pressed
						refusal = undefined
						const output = host.querySelector('output')
						if (output !== null)
							output.value = event.detail.active ? WAKE_STATUS.active : WAKE_STATUS.idle
						const detail = host.querySelector('#dispatch-checklist-detail')
						if (detail instanceof HTMLElement) {
							detail.classList.remove('mt-2')
							detail.replaceChildren()
						}
					},
					error: (event) => {
						if (toggle !== null) toggle.checked = wake.pressed
						const output = host.querySelector('output')
						const detail = host.querySelector('#dispatch-checklist-detail')
						if (output === null || !(detail instanceof HTMLElement)) return
						if (started === undefined) {
							output.value = WAKE_STATUS.release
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
						output.value = describeWakeRefusal(reading)
						const token = {}
						refusal = token
						detail.replaceChildren(
							...renderWakeReading(reading).map((line) => buildElement(document, 'li', '', line)),
						)
						detail.classList.add('mt-2')
						if (navigator.permissions === undefined) return
						void navigator.permissions.query({ name: 'screen-wake-lock' }).then(
							(status) => {
								if (refusal === token)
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
		for (const host of root.querySelectorAll<HTMLElement>('#autocomplete [data-vn-autocomplete]')) {
			// The engine's own status output sits inside the host, so the readout is the host's sibling.
			const output = host.parentElement?.querySelector<HTMLOutputElement>(':scope > output') ?? null
			const autocomplete = createAutocomplete(host, {
				on: {
					change: (event) => {
						if (output !== null) output.value = `Picked: ${event.detail.label}`
					},
				},
			})
			// A typed edit replaces a pick, so the readout never names a port the field no longer holds.
			host.addEventListener(
				'input',
				(event) => {
					if (
						output !== null &&
						event instanceof InputEvent &&
						event.inputType !== 'insertReplacementText'
					)
						output.value = ''
				},
				{ signal: lifetime.signal },
			)
			lifetime.signal.addEventListener('abort', () => autocomplete.destroy(), { once: true })
		}
		for (const form of root.querySelectorAll<HTMLFormElement>('#combobox form')) {
			// The engine's own status output sits inside the host, so the readout is the form's child.
			const output = form.querySelector<HTMLOutputElement>(':scope > output')
			const select = form.querySelector<HTMLSelectElement>('select')
			if (output === null || select === null) continue
			// The form stays unvalidated natively so Check can report the field's own message. A refused
			// check marks the select, and the combobox mirrors the mark onto the field the person sees.
			form.addEventListener(
				'submit',
				(event) => {
					event.preventDefault()
					const valid = form.checkValidity()
					output.value = valid
						? `Port: ${select.selectedOptions[0]?.label ?? ''}`
						: select.validationMessage
					select.classList.toggle('is-invalid', !valid)
					if (valid) select.removeAttribute('aria-invalid')
					else select.setAttribute('aria-invalid', 'true')
				},
				{ signal: lifetime.signal },
			)
			// A typed edit and a pick both dispatch input, so the readout and the mark never describe a
			// field that has since changed.
			form.addEventListener(
				'input',
				() => {
					output.value = ''
					select.classList.remove('is-invalid')
					select.removeAttribute('aria-invalid')
				},
				{ signal: lifetime.signal },
			)
		}
		// The command palette specimen's preview reports its full-screen state the same way.
		for (const host of root.querySelectorAll<HTMLElement>(
			'#fullscreen-preview, #command-palette-preview',
		)) {
			const fullscreen = createFullscreen(host, {
				on: {
					change: (event) => {
						const output = host.querySelector('output')
						if (output !== null) output.value = event.detail.active ? 'Fullscreen' : 'Windowed'
					},
				},
			})
			lifetime.signal.addEventListener('abort', () => fullscreen.destroy(), { once: true })
		}
		// A move with nowhere to go is disabled, as the Board's own edge moves are.
		for (const section of root.querySelectorAll<HTMLElement>('#sortable-list')) {
			syncCommands(section)
			section.addEventListener(DRAG_EVENTS.end, () => syncCommands(section), {
				signal: lifetime.signal,
			})
		}
		for (const host of root.querySelectorAll<HTMLFormElement>(
			'#unsaved-changes form[data-vn-form]',
		)) {
			const model = createForm(DISPATCH_SCHEMA)
			// Save and Reset have nothing to do while the form is clean, and a press that leaves them so
			// hands focus to the field the person was editing.
			const actions = [
				...host.querySelectorAll<HTMLButtonElement>('button[type="submit"], button[type="reset"]'),
			]
			let editing: HTMLElement | undefined
			host.addEventListener(
				'focusin',
				(event) => {
					if (
						event.target instanceof HTMLElement &&
						event.target.matches('input, select, textarea')
					)
						editing = event.target
				},
				{ signal: lifetime.signal },
			)
			for (const action of actions) holdButton(action, true)
			const form = createVeneerForm(host, model, {
				on: {
					dirty: () => {
						const output = host.querySelector('output')
						if (output !== null) output.value = 'Unsaved changes'
						for (const action of actions) holdButton(action, false)
					},
					clean: () => {
						const output = host.querySelector('output')
						if (output !== null) output.value = 'All changes saved'
						const heir = editing ?? host.querySelector<HTMLElement>('input, select, textarea')
						for (const action of actions) holdButton(action, true, heir)
					},
				},
			})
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
		for (const host of root.querySelectorAll<HTMLTableElement>(
			'#column-sort table[data-vn-table]',
		)) {
			const projection = readTable(host)
			const model = createTable(projection.schema, {
				rows: projection.rows,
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
				},
			})
			const table = createVeneerTable(host, model)
			lifetime.signal.addEventListener(
				'abort',
				() => {
					table.destroy()
					model.destroy()
				},
				{ once: true },
			)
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
		const registry = new Registry(document)
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createCarouselPlugin(), element)
			if (carousel?.cycling && element.closest('[hidden]') !== null) {
				this.#cycling.add(carousel)
				carousel.pause()
			}
		}
	}

	/** Reports one batch a reference intake settled: its status, then its files or its reasons.
	 * @param host - The intake host that reported the batch.
	 * @param batch - The batch's files and the path they arrived by.
	 * @param issues - The refusal's issues; absent for an accepted batch.
	 */
	#settle(host: HTMLElement, batch: IntakeBatch, issues?: readonly IntakeIssue[]): void {
		const document = host.ownerDocument
		const status = host.querySelector('output')
		const accepted = host.querySelector('#file-drop-accepted')
		const refused = host.querySelector('#file-drop-refused')
		if (status === null || accepted === null || refused === null) return
		const source = batch.by === 'drop' ? 'the drop' : 'the file picker'
		const count = batch.files.length
		status.value =
			issues === undefined
				? `${count} ${count === 1 ? 'file' : 'files'} accepted from ${source}.`
				: `No files accepted from ${source}.`
		// An unreadable dropped entry breaks the match between issue indexes and files, so no reason
		// names a file then.
		const files = issues?.some((issue) => issue.reason === 'payload' && issue.index !== undefined)
			? []
			: batch.files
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
		const registry = new Registry(root.ownerDocument)
		for (const element of root.querySelectorAll<HTMLElement>('[data-bs-spy="scroll"]'))
			registry.component(createScrollspyPlugin(), element)?.refresh()
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createCarouselPlugin(), element)
			if (carousel !== undefined && this.#cycling.delete(carousel)) carousel.start()
		}
	}

	/** Releases acquired platform resources before their destination becomes hidden.
	 * @param root - The departing destination wrapper.
	 * @param signal - Cancellation for a superseded arrival.
	 * @returns True if resources were released; false if a release was refused or teardown ran.
	 */
	async depart(root: HTMLElement, signal: AbortSignal): Promise<boolean> {
		const registry = new Registry(root.ownerDocument)
		for (const element of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
			if (this.#lifetime.signal.aborted || signal.aborted) return false
			const wake = registry.component(createWakePlugin(), element)
			if (wake !== undefined && (wake.active || wake.pressed)) {
				await wake.release()
				const toggle = element.querySelector<HTMLInputElement>('#dispatch-screen-lock')
				if (toggle !== null) toggle.checked = wake.pressed
				if (wake.active || wake.pressed) return false
			}
			const fullscreen = registry.component(createFullscreenPlugin(), element)
			if (fullscreen?.active) {
				await fullscreen.exit()
				if (fullscreen.active) return false
			}
		}
		if (this.#lifetime.signal.aborted || signal.aborted) return false
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createCarouselPlugin(), element)
			if (carousel?.cycling) {
				this.#cycling.add(carousel)
				carousel.pause()
			}
		}
		return !this.#lifetime.signal.aborted
	}

	/** Releases every reference controller and listener. */
	destroy(): void {
		const registry = new Registry(this.#root.ownerDocument)
		for (const element of [this.#root, ...this.#root.querySelectorAll<HTMLElement>('*')]) {
			const fullscreen = registry.component(createFullscreenPlugin(), element)
			if (fullscreen?.active) void fullscreen.exit()
			const wake = registry.component(createWakePlugin(), element)
			if (wake !== undefined && (wake.active || wake.pressed)) void wake.release()
		}
		this.#lifetime.abort()
		this.#cycling.clear()
	}
}
