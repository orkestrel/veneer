import type {
	VeneerAttachInterface,
	VeneerConfirmInterface,
	VeneerIntakeInterface,
	VeneerSplitterInterface,
} from '@src/browser'
import type { FileTone } from './types.js'
import {
	createVeneerAttach,
	createVeneerConfirm,
	createVeneerIntake,
	createVeneerSplitter,
} from '@src/browser'
import { ATTRIBUTE_NAMES } from '@src/core'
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
 * Composes retained page-session files over Intake, Attach, Confirm, and responsive Splitter lifetimes.
 *
 * @remarks
 * `VeneerAttach` owns the held files, their limit of 10, the list rows, removal, input sync, and
 * post-removal focus; the page renders each row's details button and keeps only the chosen `File`.
 * Reset confirms with a second press while files are held and acts at once when empty. Under `md`
 * the panes stack without a Splitter, and Hide writes the list's own `hidden`.
 */
export class Files {
	readonly #host: HTMLElement
	readonly #nodes: readonly Node[]
	readonly #list: HTMLUListElement
	readonly #status: HTMLOutputElement
	readonly #strip: HTMLElement
	readonly #panes: HTMLElement
	readonly #primary: HTMLElement
	readonly #intake: VeneerIntakeInterface
	readonly #attach: VeneerAttachInterface
	readonly #confirm: VeneerConfirmInterface
	readonly #media: MediaQueryList
	readonly #observer: ResizeObserver
	readonly #lifetime = new AbortController()
	// Present only while the panes stand side by side.
	#splitter: VeneerSplitterInterface | undefined
	#expanded: number = FILE_PANES.size
	#previous: readonly File[] = []
	#selected: File | undefined

	/** Mounts real file admission, retained selection, and pane controls without reading or uploading contents.
	 * @param host - The mounted Files destination.
	 */
	constructor(host: HTMLElement) {
		this.#host = host
		const previous = host.childNodes.length
		host.insertAdjacentHTML('beforeend', FILES_TEMPLATE)
		this.#nodes = Array.from(host.childNodes).slice(previous)
		const list = host.querySelector<HTMLUListElement>(`ul[${ATTRIBUTE_NAMES.veneer.attach.files}]`)
		const status = host.querySelector<HTMLOutputElement>('output[aria-label="Files status"]')
		const strip = host.querySelector<HTMLElement>('[data-files-strip]')
		const intake = host.querySelector<HTMLElement>('[data-vn-intake]')
		const panes = host.querySelector<HTMLElement>('[data-files-frame] [data-files-panes]')
		const primary = host.querySelector<HTMLElement>('#files-primary')
		const reset = host.querySelector<HTMLButtonElement>('button[data-files-reset]')
		if (
			list === null ||
			status === null ||
			strip === null ||
			intake === null ||
			panes === null ||
			primary === null ||
			reset === null
		)
			throw new Error('Files template is incomplete')
		this.#list = list
		this.#status = status
		this.#strip = strip
		this.#panes = panes
		this.#primary = primary
		this.#media = (host.ownerDocument.defaultView ?? window).matchMedia('(min-width: 768px)')
		this.#intake = createVeneerIntake(intake, {
			on: {
				refuse: ({ detail: { issues } }) =>
					this.#announce(
						issues.length > 1
							? issues.map((issue) => describeFileRow(issue))
							: `No files added. ${issues.map((issue) => describeFileRefusal(issue)).join(' ')}`,
						'danger',
					),
			},
		})
		this.#attach = createVeneerAttach(intake, {
			limit: FILE_LIMITS.held,
			render: (file) => this.#row(file),
			describe: (file) => `Remove ${file.name}, ${describeFileSize(file.size)}`,
			on: {
				change: ({ detail }) => this.#sync(detail.files),
				refuse: ({ detail }) =>
					this.#announce(
						detail.reason === 'limit'
							? `No files added. Hold up to ${FILE_LIMITS.held} files on this page. Remove files or Reset to make room.`
							: 'No files changed. The browser refused the file list.',
						'danger',
					),
			},
		})
		if (this.#media.matches) this.#compose()
		const warning = 'Press Reset again to remove every held file.'
		this.#confirm = createVeneerConfirm(reset, {
			kept: true,
			when: () => this.#attach.files.length > 0,
			on: {
				arm: () => this.#announce(warning, 'warning'),
				disarm: () => {
					if (this.#status.value === warning) this.#announce(this.#tally())
				},
			},
		})
		// The input's box follows visibility and width but never the splitter, so reconciling inside
		// the observer's own delivery can't resize the observed box.
		this.#observer = new ResizeObserver(() => this.reveal())
		this.#observer.observe(this.#intake.input)
		const listenerOptions = { signal: this.#lifetime.signal }
		this.#media.addEventListener('change', () => this.reveal(), listenerOptions)
		host.addEventListener('click', (event) => this.#act(event), listenerOptions)
		this.#render()
	}

	/** Adds the Splitter where the panes stand side by side and drops it where they stack, only when the mounted destination has visible geometry. */
	reveal(): void {
		if (
			this.#lifetime.signal.aborted ||
			(this.#splitter !== undefined) === this.#media.matches ||
			this.#panes.getClientRects().length === 0
		)
			return
		const hidden = this.#primary.hidden
		this.#release()
		// The engine restores at its end what it found, so it finds a shown list.
		this.#primary.hidden = false
		if (this.#media.matches) this.#compose()
		if (hidden) this.#fold(true)
		this.#refresh()
	}

	/** Releases borrowed files and engine, confirmation, observer, and listener ownership. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#lifetime.abort()
		this.#confirm.destroy()
		this.#observer.disconnect()
		this.#attach.destroy()
		this.#intake.destroy()
		this.#release()
		this.#previous = []
		this.#selected = undefined
		this.#intake.input.value = ''
		for (const node of this.#nodes) node.parentNode?.removeChild(node)
	}

	// Ends the engine and takes its marker off in one step, so no Splitter plugin of an enclosing
	// scope adopts the stacked panes.
	#release(): void {
		this.#splitter?.destroy()
		this.#splitter = undefined
		this.#panes.removeAttribute(ATTRIBUTE_NAMES.veneer.splitter.host)
	}

	#compose(): void {
		this.#panes.setAttribute(ATTRIBUTE_NAMES.veneer.splitter.host, '')
		this.#splitter = createVeneerSplitter(this.#panes, {
			...FILE_PANES,
			size: this.#expanded,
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

	// Hides or shows the list, through the engine while it holds the panes.
	#fold(hidden: boolean): void {
		if (this.#splitter === undefined) this.#primary.hidden = hidden
		else if (hidden) this.#splitter.collapse()
		else this.#splitter.expand()
	}

	#act(event: MouseEvent): void {
		const button = event.target instanceof Element ? event.target.closest('button') : null
		if (button === null || button.disabled || button.getAttribute('aria-disabled') === 'true')
			return
		this.#settle()
		if (button.hasAttribute('data-files-smaller'))
			this.#splitter?.resize(this.#expanded - FILE_PANES.step)
		else if (button.hasAttribute('data-files-larger'))
			this.#splitter?.resize(this.#expanded + FILE_PANES.step)
		else if (button.hasAttribute('data-files-collapse')) this.#fold(!this.#primary.hidden)
		else if (button.hasAttribute('data-files-reset')) {
			if (this.#splitter?.captured) {
				this.#splitter.destroy()
				this.#expanded = FILE_PANES.size
				this.#compose()
			}
			this.#attach.clear()
			this.#selected = undefined
			this.#fold(false)
			this.#splitter?.resize(FILE_PANES.size)
			this.#expanded = FILE_PANES.size
			this.#render()
			this.#announce('Files reset. No files added.', 'success')
			this.#intake.input.focus()
		}
		this.#refresh()
	}

	#sync(files: readonly File[]): void {
		const previous = this.#previous
		const delta = files.length - previous.length
		this.#previous = files
		if (delta > 0) {
			this.#selected ??= files[0]
			this.#render()
			this.#announce(
				`${delta} ${delta === 1 ? 'file' : 'files'} added. ${files.length} held on this page.`,
				'success',
			)
			return
		}
		const index = previous.findIndex((file, position) => files[position] !== file)
		const removed = index >= 0 ? previous[index] : undefined
		if (this.#selected === undefined || !files.includes(this.#selected))
			this.#selected = files[Math.min(Math.max(index, 0), files.length - 1)]
		this.#render()
		if (delta < 0)
			this.#announce(
				`${removed?.name ?? 'File'} removed. ${files.length} ${files.length === 1 ? 'file remains' : 'files remain'}.`,
				'success',
			)
	}

	#row(file: File): HTMLButtonElement {
		const document = this.#host.ownerDocument
		const kind = FILE_KINDS.types[file.type] ?? FILE_KINDS.unknown
		const selector = buildElement(
			document,
			'button',
			'btn flex-grow-1 min-w-0 text-start text-break text-reset bg-transparent border-0 d-flex align-items-start gap-2 p-1',
		)
		selector.type = 'button'
		selector.setAttribute('aria-label', `Select ${file.name}`)
		const glyph = buildElement(document, 'span', 'fs-5 lh-1 flex-shrink-0')
		glyph.append(createIcon(document, kind.icon))
		const facts = buildElement(document, 'span', 'd-block small', `${kind.label} · `)
		facts.append(buildElement(document, 'span', 'font-monospace', describeFileSize(file.size)))
		const text = buildElement(document, 'span', 'd-block')
		text.append(buildElement(document, 'span', 'd-block fw-semibold', file.name), facts)
		selector.append(glyph, text)
		selector.addEventListener(
			'click',
			() => {
				this.#settle()
				this.#selected = file
				this.#render()
			},
			{ signal: this.#lifetime.signal },
		)
		return selector
	}

	#render(): void {
		const document = this.#host.ownerDocument
		const files = this.#attach.files
		const selected = this.#selected === undefined ? -1 : files.indexOf(this.#selected)
		for (const [index, row] of Array.from(this.#list.children).entries()) {
			const current = index === selected
			row.classList.add('p-2')
			row.classList.toggle('active', current)
			const [selector, remove] = row.querySelectorAll('button')
			if (current) selector?.setAttribute('aria-current', 'true')
			else selector?.removeAttribute('aria-current')
			remove?.classList.add('flex-shrink-0')
			remove?.classList.toggle('btn-close-white', current)
		}
		const count = this.#host.querySelector('[data-files-count]')
		if (count !== null)
			count.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'}`
		const empty = this.#host.querySelector<HTMLElement>('[data-files-empty]')
		if (empty !== null) empty.hidden = files.length > 0
		const details = this.#host.querySelector('[data-files-details]')
		const file = selected >= 0 ? files[selected] : undefined
		if (details !== null && file === undefined) {
			const glyph = buildElement(document, 'span', 'd-block fs-1 lh-1 mb-2 text-body-secondary')
			glyph.setAttribute('aria-hidden', 'true')
			glyph.append(createIcon(document, 'file-earmark-text'))
			const content = buildElement(document, 'div')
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
			const placeholder = buildElement(
				document,
				'div',
				'd-flex flex-column align-items-center justify-content-center text-center py-5 h-100',
			)
			placeholder.append(content)
			details.replaceChildren(placeholder)
		} else if (details !== null && file !== undefined) {
			const kind = FILE_KINDS.types[file.type] ?? FILE_KINDS.unknown
			const size = describeFileSize(file.size)
			const tile = buildElement(
				document,
				'span',
				'd-inline-flex flex-shrink-0 rounded-3 bg-body-tertiary text-body-secondary p-3 fs-2 lh-1',
			)
			tile.append(createIcon(document, kind.icon))
			const facts = buildElement(
				document,
				'p',
				'small text-body-secondary mb-0',
				`${kind.label} · `,
			)
			facts.append(buildElement(document, 'span', 'font-monospace', size))
			const summary = buildElement(document, 'div')
			summary.append(buildElement(document, 'p', 'fw-semibold mb-0', file.name), facts)
			const header = buildElement(document, 'div', 'd-flex align-items-center gap-3 mb-3')
			header.append(tile, summary)
			// The header names the file, so the list holds what the header does not. A stacked list
			// holds at every pane width; viewport-keyed `dl.row` columns would crush the values in a
			// narrow pane.
			const values = buildElement(document, 'dl', 'mb-0')
			const pairs: ReadonlyArray<readonly [string, string]> = [
				['Declared type', file.type || 'Unknown'],
				['Size', size],
				['Last modified', describeDate(file.lastModified, true)],
			]
			for (const [index, [name, value]] of pairs.entries())
				values.append(
					buildElement(document, 'dt', 'small fw-normal text-body-secondary', name),
					buildElement(
						document,
						'dd',
						`font-monospace ${index === pairs.length - 1 ? 'mb-0' : 'mb-2'}`,
						value,
					),
				)
			details.replaceChildren(header, values)
		}
		this.#refresh()
	}

	#refresh(): void {
		const collapse = this.#host.querySelector('button[data-files-collapse]')
		if (collapse !== null) {
			collapse.textContent = this.#primary.hidden ? 'Show' : 'Hide'
			collapse.setAttribute('aria-expanded', String(!this.#primary.hidden))
		}
		const splitter = this.#splitter
		if (splitter === undefined) return
		// ARIA disabling retains native focus when the clicked button reaches its bound.
		const locked = splitter.collapsed || splitter.captured
		const controls: ReadonlyArray<readonly [string, boolean]> = [
			['[data-files-smaller]', locked || splitter.size <= FILE_PANES.min],
			['[data-files-larger]', locked || splitter.size >= FILE_PANES.max],
		]
		for (const [selector, disabled] of controls) {
			const control = this.#host.querySelector<HTMLButtonElement>(selector)
			control?.setAttribute('aria-disabled', String(disabled))
			control?.classList.toggle('disabled', disabled)
		}
	}

	// The first action that admits no file returns a refusal to the count of held files, because the
	// refusal described the batch and not the list a person now works on.
	#settle(): void {
		if (this.#status.hasAttribute('data-files-refused')) this.#announce(this.#tally())
	}

	// Counts the held files, the sentence a refusal or a disarmed Reset returns to.
	#tally(): string {
		const held = this.#attach.files.length
		return held === 0
			? 'No files added.'
			: `${held} ${held === 1 ? 'file' : 'files'} held on this page.`
	}

	// Writes the status sentence, or one row a message, and gives the strip the tone's tint and glyph.
	// The neutral tone keeps its glyph and takes no fill, so the line the status reserves reads as space.
	#announce(message: string | readonly string[], tone: FileTone = 'secondary'): void {
		const output = this.#status
		output.toggleAttribute('data-files-refused', tone === 'danger')
		for (const glyph of this.#strip.querySelectorAll<HTMLElement>('[data-files-tone]')) {
			const name = glyph.dataset.filesTone
			glyph.hidden = name !== tone
			this.#strip.classList.toggle(`bg-${name}-subtle`, name === tone && tone !== 'secondary')
			this.#strip.classList.toggle(`text-${name}-emphasis`, name === tone)
		}
		if (typeof message === 'string') {
			output.value = message
			return
		}
		const document = this.#host.ownerDocument
		const list = buildElement(document, 'ul', 'list-unstyled mb-0')
		list.append(...message.map((row) => buildElement(document, 'li', '', row)))
		output.replaceChildren(list)
	}
}
