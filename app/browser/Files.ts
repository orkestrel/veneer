import type { IntakeInterface, SplitterInterface } from '@src/browser'
import type { Attachment } from './types.js'
import { createIntake, createSplitter } from '@src/browser'
import { FILE_LIMITS, FILE_PANES } from './constants.js'
import { createIcon } from './factories.js'
import { buildElement, describeFileRefusal, describeFileSize } from './helpers.js'
import { FILES_TEMPLATE } from './templates.js'

/** Composes page-session attachments over native Intake and responsive Splitter lifetimes. */
export class Files {
	readonly #host: HTMLElement
	readonly #nodes: readonly Node[]
	readonly #input: HTMLInputElement
	readonly #frame: HTMLElement
	readonly #panes: HTMLElement
	readonly #intake: IntakeInterface
	readonly #media: MediaQueryList
	readonly #observer: ResizeObserver
	readonly #lifetime = new AbortController()
	#splitter: SplitterInterface | undefined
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
		const intake = host.querySelector<HTMLElement>('[data-vn-intake]')
		const frame = host.querySelector<HTMLElement>('[data-files-frame]')
		const panes = frame?.querySelector<HTMLElement>('[data-vn-splitter]') ?? null
		if (input === null || intake === null || frame === null || panes === null)
			throw new Error('Files template is incomplete')
		this.#input = input
		this.#frame = frame
		this.#panes = panes
		this.#media = (host.ownerDocument.defaultView ?? window).matchMedia('(max-width: 767.98px)')
		this.#vertical = this.#media.matches
		this.#intake = createIntake(intake, input, {
			limit: { size: FILE_LIMITS.size, count: FILE_LIMITS.count },
			on: {
				intake: (event) => {
					if (this.#entries.length + event.detail.files.length > FILE_LIMITS.held) {
						event.preventDefault()
						this.#announce(
							'No files added. Hold up to 10 files on this page. Remove files or reset to make room.',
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
					this.#announce(
						`No files added. ${event.detail.issues.map((issue) => describeFileRefusal(issue, files)).join(' ')}`,
					)
				},
			},
		})
		this.#shape()
		this.#compose()
		// The input's box follows visibility and width but never the frame ratio, so the swap made
		// while reconciling cannot resize an observed box inside the observer's own delivery.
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
		this.#shape()
		this.#compose()
		if (collapsed) this.#splitter?.collapse()
		this.#refresh()
	}

	/** Releases borrowed files and engine, observer, and listener ownership. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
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

	// The ratio frame gives the splitter host a definite block size that a gesture cannot change.
	// It swaps only between engine teardown and recreation, because a host extent change cancels a
	// live gesture and would discard the dragged ratio.
	#shape(): void {
		this.#frame.classList.toggle('ratio-1x1', this.#vertical)
		this.#frame.classList.toggle('ratio-21x9', !this.#vertical)
	}

	#compose(): void {
		this.#splitter = createSplitter(this.#panes, {
			...FILE_PANES,
			size: this.#expanded,
			vertical: this.#vertical,
			collapsible: true,
			on: {
				start: () => queueMicrotask(() => this.#refresh()),
				change: (event) => {
					if (event.detail.to > 0) this.#expanded = event.detail.to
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

	#render(): void {
		const document = this.#host.ownerDocument
		const list = this.#host.querySelector('[data-files-list]')
		if (list === null) return
		const retained = new Map(
			Array.from(list.children).map((node) => [node.getAttribute('data-files-entry'), node]),
		)
		for (const entry of this.#entries) {
			let row = retained.get(entry.id)
			if (row === undefined) {
				row = buildElement(document, 'li', 'border-bottom py-2')
				row.setAttribute('data-files-entry', entry.id)
				const selector = buildElement(document, 'button', 'btn w-100 text-start text-break')
				selector.type = 'button'
				selector.setAttribute('data-files-select', entry.id)
				selector.setAttribute('aria-label', `Select ${entry.file.name}, ${entry.id}`)
				const name = buildElement(document, 'span', 'd-flex align-items-center gap-2')
				name.append(createIcon(document, 'file-earmark-text'), entry.file.name)
				selector.append(name, buildElement(document, 'span', 'd-block small', entry.id))
				const remove = buildElement(document, 'button', 'btn btn-sm btn-link mt-2', 'Remove')
				remove.type = 'button'
				remove.setAttribute('data-files-remove', entry.id)
				remove.setAttribute('aria-label', `Remove ${entry.file.name}, ${entry.id}`)
				row.append(selector, remove)
				list.append(row)
			}
			// The stock active shade marks too little, so selection swaps the button variant instead.
			const pressed = entry.id === this.#selected
			const selector = row.querySelector('button')
			selector?.setAttribute('aria-pressed', String(pressed))
			selector?.classList.toggle('btn-primary', pressed)
			selector?.classList.toggle('btn-secondary', !pressed)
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
			if (entry === undefined)
				details.replaceChildren(
					buildElement(
						document,
						'p',
						'text-body-secondary mb-0',
						'Select a file to review its details.',
					),
				)
			else {
				const values = buildElement(document, 'dl', 'mb-0')
				for (const [name, value] of [
					['Name', entry.file.name],
					['Declared type', entry.file.type || 'Unknown'],
					['Size', describeFileSize(entry.file.size)],
					['Last modified', new Date(entry.file.lastModified).toLocaleString('en-US')],
				])
					values.append(
						buildElement(document, 'dt', '', name),
						buildElement(document, 'dd', '', value),
					)
				details.replaceChildren(values)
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

	#announce(message: string): void {
		const output = this.#host.querySelector<HTMLOutputElement>('output[aria-label="Files status"]')
		if (output !== null) output.value = message
	}
}
