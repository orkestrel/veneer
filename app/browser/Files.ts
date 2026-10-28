import type {
	VeneerConfirmInterface,
	VeneerIntakeInterface,
	VeneerSplitterInterface,
} from '@src/browser'
import type { Attachment } from './types.js'
import { createVeneerConfirm, createVeneerIntake, createVeneerSplitter } from '@src/browser'
import { FILE_KINDS, FILE_LIMITS, FILE_PANES } from './constants.js'
import { createIcon } from './factories.js'
import {
	buildElement,
	describeDate,
	describeFileRefusal,
	describeFileRow,
	describeFileSize,
} from './helpers.js'
import { FILES_TEMPLATE } from './templates.js'

/**
 * Composes page-session attachments over native Intake and responsive Splitter lifetimes.
 *
 * @remarks
 * Reset drops every held file, which takes more than one act to restore, so while files are held
 * it confirms with a second press and the status names the consequence while it is armed. With no
 * file held it only restores the list size and acts at once.
 */
export class Files {
	readonly #host: HTMLElement
	readonly #nodes: readonly Node[]
	readonly #input: HTMLInputElement
	readonly #status: HTMLOutputElement
	readonly #panes: HTMLElement
	readonly #intake: VeneerIntakeInterface
	readonly #confirm: VeneerConfirmInterface
	readonly #media: MediaQueryList
	readonly #observer: ResizeObserver
	readonly #lifetime = new AbortController()
	#splitter: VeneerSplitterInterface | undefined
	#vertical: boolean
	#expanded: number = FILE_PANES.size
	#entries: readonly Attachment[] = []
	#selected: string | undefined
	#serial = 0

	/** Mounts real file admission and pane controls without reading or uploading contents.
	 * @param host - The mounted Files destination.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		const previous = host.childNodes.length
		host.insertAdjacentHTML('beforeend', FILES_TEMPLATE)
		this.#nodes = Array.from(host.childNodes).slice(previous)
		const input = host.querySelector<HTMLInputElement>('#files-input')
		const status = host.querySelector<HTMLOutputElement>('output[aria-label="Files status"]')
		const intake = host.querySelector<HTMLElement>('[data-vn-intake]')
		const frame = host.querySelector<HTMLElement>('[data-files-frame]')
		const panes = frame?.querySelector<HTMLElement>('[data-vn-splitter]') ?? null
		const reset = host.querySelector<HTMLButtonElement>('button[data-files-reset]')
		if (
			input === null ||
			status === null ||
			intake === null ||
			frame === null ||
			panes === null ||
			reset === null
		)
			throw new Error('Files template is incomplete')
		this.#input = input
		this.#status = status
		this.#panes = panes
		this.#media = (host.ownerDocument.defaultView ?? window).matchMedia('(max-width: 767.98px)')
		this.#vertical = this.#media.matches
		this.#intake = createVeneerIntake(intake, input, {
			limit: { size: FILE_LIMITS.size, count: FILE_LIMITS.count },
			on: {
				intake: (event) => {
					if (this.#entries.length + event.detail.files.length > FILE_LIMITS.held) {
						event.preventDefault()
						this.#announce(
							'No files added. Hold up to 10 files on this page. Remove files or Reset to make room.',
							true,
						)
					}
				},
				accept: (event) => {
					const entries = event.detail.files.map((file) => ({ id: `file-${++this.#serial}`, file }))
					this.#entries = [...this.#entries, ...entries]
					this.#selected ??= entries[0]?.id
					this.#render()
					this.#announce(
						`${entries.length} ${entries.length === 1 ? 'file' : 'files'} added. ${this.#entries.length} held on this page.`,
					)
				},
				refuse: (event) => {
					const files = event.detail.issues.some(
						(issue) => issue.reason === 'payload' && issue.index !== undefined,
					)
						? []
						: event.detail.files
					const issues = event.detail.issues
					this.#announce(
						issues.length > 1
							? issues.map((issue) => describeFileRow(issue, files))
							: `No files added. ${issues.map((issue) => describeFileRefusal(issue, files)).join(' ')}`,
						true,
					)
				},
			},
		})
		this.#compose()
		const warning =
			'Reset removes every held file and restores the list size. Choose Confirm to reset.'
		this.#confirm = createVeneerConfirm(reset, {
			when: () => this.#entries.length > 0,
			on: {
				arm: () => this.#announce(warning),
				disarm: () => {
					if (this.#status.value === warning) this.#announce(this.#tally())
				},
			},
		})
		// The input's box follows visibility and width but never the splitter, so reconciling inside
		// the observer's own delivery can't resize the observed box.
		this.#observer = new ResizeObserver(() => this.reveal())
		this.#observer.observe(input)
		const settings = { signal: this.#lifetime.signal }
		this.#media.addEventListener('change', () => this.reveal(), settings)
		host.addEventListener('click', (event) => this.#act(event), settings)
		this.#render()
	}

	/** Reconciles an axis change only when the mounted destination has visible geometry. */
	reveal(): void {
		if (
			this.#lifetime.signal.aborted ||
			this.#vertical === this.#media.matches ||
			this.#panes.getClientRects().length === 0
		)
			return
		const collapsed = this.#splitter?.collapsed ?? false
		this.#splitter?.destroy()
		this.#vertical = this.#media.matches
		this.#compose()
		if (collapsed) this.#splitter?.collapse()
		this.#refresh()
	}

	/** Releases borrowed files and engine, confirmation, observer, and listener ownership. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#observer.disconnect()
		this.#intake.destroy()
		this.#splitter?.destroy()
		this.#splitter = undefined
		this.#entries = []
		this.#selected = undefined
		this.#render()
		this.#input.value = ''
		for (const node of this.#nodes) node.parentNode?.removeChild(node)
	}

	#compose(): void {
		this.#splitter = createVeneerSplitter(this.#panes, {
			...FILE_PANES,
			size: this.#expanded,
			vertical: this.#vertical,
			collapsible: true,
			on: {
				start: () => queueMicrotask(() => this.#refresh()),
				change: (event) => {
					if (event.detail.to > 0) this.#expanded = event.detail.to
					this.#settle()
					this.#refresh()
				},
				end: () => this.#refresh(),
			},
		})
	}

	#act(event: MouseEvent): void {
		if (!(event.target instanceof Element)) return
		const button = event.target.closest('button')
		if (button === null || button.disabled || button.getAttribute('aria-disabled') === 'true')
			return
		this.#settle()
		const selected = button.getAttribute('data-files-select')
		const removed = button.getAttribute('data-files-remove')
		if (selected !== null) {
			this.#selected = selected
			this.#render()
		} else if (removed !== null) this.#remove(removed)
		else if (button.hasAttribute('data-files-smaller'))
			this.#splitter?.resize(this.#expanded - FILE_PANES.step)
		else if (button.hasAttribute('data-files-larger'))
			this.#splitter?.resize(this.#expanded + FILE_PANES.step)
		else if (button.hasAttribute('data-files-collapse')) {
			if (this.#splitter?.collapsed) this.#splitter.expand()
			else this.#splitter?.collapse()
		} else if (button.hasAttribute('data-files-reset')) {
			if (this.#splitter?.resizing) {
				this.#splitter.destroy()
				this.#expanded = FILE_PANES.size
				this.#compose()
			}
			this.#entries = []
			this.#selected = undefined
			this.#splitter?.expand()
			this.#splitter?.resize(FILE_PANES.size)
			this.#render()
			this.#announce('Files reset. No files added.')
			this.#input.focus()
		}
		this.#refresh()
	}

	#remove(id: string): void {
		const index = this.#entries.findIndex((entry) => entry.id === id)
		const removed = this.#entries[index]
		if (removed === undefined) return
		this.#entries = this.#entries.filter((entry) => entry.id !== id)
		if (this.#selected === id)
			this.#selected = this.#entries[Math.min(index, this.#entries.length - 1)]?.id
		this.#render()
		this.#announce(
			`${removed.file.name} removed. ${this.#entries.length} ${this.#entries.length === 1 ? 'file remains' : 'files remain'}.`,
		)
		if (this.#entries.length === 0) this.#input.focus()
		else
			this.#host
				.querySelector<HTMLButtonElement>(`[data-files-select="${this.#selected}"]`)
				?.focus()
	}

	// Builds one file's row, with its select and remove buttons, and appends it to the list.
	#build(document: Document, list: Element, entry: Attachment): HTMLElement {
		const kind = FILE_KINDS.types[entry.file.type] ?? FILE_KINDS.unknown
		const row = buildElement(document, 'li', 'list-group-item d-flex align-items-center gap-2 p-2')
		row.setAttribute('data-files-entry', entry.id)
		const selector = buildElement(
			document,
			'button',
			'btn flex-grow-1 min-w-0 text-start text-break text-reset bg-transparent border-0 d-flex align-items-start gap-2 p-1',
		)
		selector.type = 'button'
		selector.setAttribute('data-files-select', entry.id)
		selector.setAttribute('aria-label', `Select ${entry.file.name}, ${entry.id}`)
		const glyph = buildElement(document, 'span', 'fs-5 lh-1 flex-shrink-0')
		glyph.append(createIcon(document, kind.icon))
		const text = buildElement(document, 'span', 'd-block')
		text.append(
			buildElement(document, 'span', 'd-block fw-semibold', entry.file.name),
			buildElement(
				document,
				'span',
				'd-block small',
				`${kind.label} · ${describeFileSize(entry.file.size)} · ${entry.id}`,
			),
		)
		selector.append(glyph, text)
		const remove = buildElement(document, 'button', 'btn btn-sm btn-outline-danger flex-shrink-0')
		remove.type = 'button'
		remove.setAttribute('data-files-remove', entry.id)
		remove.setAttribute('aria-label', `Remove ${entry.file.name}, ${entry.id}`)
		remove.append(createIcon(document, 'x-lg'))
		row.append(selector, remove)
		list.append(row)
		return row
	}

	#render(): void {
		const document = this.#host.ownerDocument
		const list = this.#host.querySelector('[data-files-list]')
		if (list === null) return
		const retained = new Map(
			Array.from(list.children).map((node) => [node.getAttribute('data-files-entry'), node]),
		)
		for (const entry of this.#entries) {
			const row = retained.get(entry.id) ?? this.#build(document, list, entry)
			const pressed = entry.id === this.#selected
			const selector = row.querySelector('[data-files-select]')
			selector?.setAttribute('aria-pressed', String(pressed))
			row.classList.toggle('active', pressed)
			// On the selected row's solid primary fill the danger outline reads under 3:1, so Remove takes
			// the light outline Bootstrap pairs with a dark or primary surface.
			const remove = row.querySelector('[data-files-remove]')
			remove?.classList.toggle('btn-outline-danger', !pressed)
			remove?.classList.toggle('btn-outline-light', pressed)
			retained.delete(entry.id)
		}
		for (const node of retained.values()) node.remove()
		const count = this.#host.querySelector('[data-files-count]')
		if (count !== null)
			count.textContent = `${this.#entries.length} ${this.#entries.length === 1 ? 'file' : 'files'}`
		const empty = this.#host.querySelector<HTMLElement>('[data-files-empty]')
		if (empty !== null) empty.hidden = this.#entries.length > 0
		const details = this.#host.querySelector('[data-files-details]')
		const entry = this.#entries.find((attachment) => attachment.id === this.#selected)
		if (details !== null) {
			if (entry === undefined) {
				const placeholder = buildElement(
					document,
					'div',
					'd-flex flex-column align-items-center justify-content-center text-center py-5 h-100',
				)
				const content = buildElement(document, 'div')
				const glyph = buildElement(document, 'span', 'd-block fs-1 lh-1 mb-2 text-body-secondary')
				glyph.setAttribute('aria-hidden', 'true')
				glyph.append(createIcon(document, 'file-earmark-text'))
				content.append(
					glyph,
					buildElement(document, 'h3', 'h6 mb-1', 'No file selected'),
					buildElement(
						document,
						'p',
						'small text-body-secondary mb-0',
						'Add a file to see its details.',
					),
				)
				placeholder.append(content)
				details.replaceChildren(placeholder)
			} else {
				const kind = FILE_KINDS.types[entry.file.type] ?? FILE_KINDS.unknown
				const size = describeFileSize(entry.file.size)
				const tile = buildElement(
					document,
					'span',
					'd-inline-flex flex-shrink-0 rounded-3 bg-body-tertiary text-body-secondary p-3 fs-2 lh-1',
				)
				tile.append(createIcon(document, kind.icon))
				const summary = buildElement(document, 'div')
				summary.append(
					buildElement(document, 'p', 'fw-semibold mb-0', entry.file.name),
					buildElement(document, 'p', 'small text-body-secondary mb-0', `${kind.label} · ${size}`),
				)
				const header = buildElement(document, 'div', 'd-flex align-items-center gap-3 mb-3')
				header.append(tile, summary)
				// The header names the file, so the list holds what the header does not. A stacked list
				// holds at every pane width; viewport-keyed `dl.row` columns would crush the values in a
				// narrow pane.
				const values = buildElement(document, 'dl', 'mb-0')
				const pairs: ReadonlyArray<readonly [string, string]> = [
					['Declared type', entry.file.type || 'Unknown'],
					['Size', size],
					['Last modified', describeDate(entry.file.lastModified, true)],
				]
				for (const [index, [name, value]] of pairs.entries())
					values.append(
						buildElement(document, 'dt', 'small fw-normal text-body-secondary', name),
						buildElement(document, 'dd', index === pairs.length - 1 ? 'mb-0' : 'mb-2', value),
					)
				details.replaceChildren(header, values)
			}
		}
		this.#refresh()
	}

	#refresh(): void {
		const splitter = this.#splitter
		if (splitter === undefined) return
		const smaller = this.#host.querySelector<HTMLButtonElement>('[data-files-smaller]')
		const larger = this.#host.querySelector<HTMLButtonElement>('[data-files-larger]')
		// ARIA disabling retains native focus when the clicked button reaches its bound.
		if (smaller !== null) {
			const disabled = splitter.collapsed || splitter.resizing || splitter.size <= FILE_PANES.min
			smaller.setAttribute('aria-disabled', String(disabled))
			smaller.classList.toggle('disabled', disabled)
		}
		if (larger !== null) {
			const disabled = splitter.collapsed || splitter.resizing || splitter.size >= FILE_PANES.max
			larger.setAttribute('aria-disabled', String(disabled))
			larger.classList.toggle('disabled', disabled)
		}
		const collapse = this.#host.querySelector('button[data-files-collapse]')
		if (collapse !== null) {
			collapse.textContent = splitter.collapsed ? 'Show list' : 'Hide list'
			collapse.setAttribute('aria-expanded', String(!splitter.collapsed))
		}
	}

	// The first action that admits no file returns a refusal to the count of held files, because the
	// refusal described the batch and not the list a person now works on.
	#settle(): void {
		if (this.#status.hasAttribute('data-files-refused')) this.#announce(this.#tally())
	}

	// Counts the held files, the sentence a refusal or a disarmed Reset returns to.
	#tally(): string {
		const held = this.#entries.length
		return held === 0
			? 'No files added.'
			: `${held} ${held === 1 ? 'file' : 'files'} held on this page.`
	}

	#announce(message: string | readonly string[], refused = false): void {
		const output = this.#status
		output.toggleAttribute('data-files-refused', refused)
		for (const token of ['alert', 'alert-danger', 'd-flex', 'align-items-center', 'gap-2', 'mb-0'])
			output.classList.toggle(token, refused)
		output.classList.toggle('text-body-secondary', !refused)
		if (!refused) {
			output.value = typeof message === 'string' ? message : message.join(' ')
			return
		}
		const document = this.#host.ownerDocument
		const glyph = createIcon(document, 'exclamation-octagon-fill')
		glyph.classList.add('flex-shrink-0')
		if (typeof message === 'string') {
			output.replaceChildren(glyph, message)
			return
		}
		const list = buildElement(document, 'ul', 'list-unstyled mb-0')
		list.append(...message.map((row) => buildElement(document, 'li', '', row)))
		output.replaceChildren(glyph, list)
	}
}
