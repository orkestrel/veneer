import type {
	VeneerComponentInterface,
	VeneerConfirmInterface,
	VeneerIntakeBatch,
} from '@src/browser'
import type { SpecimenTone, SpecimenUpload, SpecimenUploadWord } from '../types.js'
import { ATTRIBUTE_NAMES } from '@src/core'
import {
	createVeneerAttach,
	createVeneerConfirm,
	createVeneerIntake,
	readAttachMarkup,
} from '@src/browser'
import { FILE_KINDS } from '../constants.js'
import { createIcon } from '../factories.js'
import {
	buildElement,
	delayAnswer,
	describeFileRefusal,
	describeFileSize,
	fillReset,
	holdButton,
	paintState,
	writeState,
} from '../helpers.js'

/** Runs the page-wide drop, the upload queue, the picture frames, the folder field, and the drop
 * overlay from their own controls; nothing starts on load. */
export class FileDrop implements VeneerComponentInterface {
	// The name, the type, and the size in KiB of each sample, then the one whose first connection closes.
	static readonly #samples = Object.freeze([
		['rate-sheet.txt', 'text/plain', 36],
		['customs-form.pdf', 'application/pdf', 640],
		['dock-photo.png', 'image/png', 1229],
	] as const)
	static readonly #fragile = 'customs-form.pdf'
	static readonly #states: Readonly<
		Record<
			SpecimenUploadWord,
			{
				readonly tone: SpecimenTone
				readonly action: string
				readonly glyph: string
				readonly reason: string
			}
		>
	> = Object.freeze({
		Uploading: Object.freeze({ tone: 'primary', action: 'Stop', glyph: 'x-lg', reason: '' }),
		Uploaded: Object.freeze({ tone: 'success', action: 'Remove', glyph: 'trash', reason: '' }),
		Failed: Object.freeze({
			tone: 'danger',
			action: 'Retry',
			glyph: 'arrow-clockwise',
			reason: 'Connection closed',
		}),
		Stopped: Object.freeze({
			tone: 'warning',
			action: 'Retry',
			glyph: 'arrow-clockwise',
			reason: '',
		}),
	})
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()
	readonly #uploads = new Map<HTMLLIElement, SpecimenUpload>()
	readonly #confirms = new Map<HTMLLIElement, VeneerConfirmInterface>()
	// The object URL each frame shows, and the decode that can replace it.
	readonly #urls = new Map<HTMLImageElement, string>()
	readonly #loads = new Map<HTMLImageElement, HTMLImageElement>()
	// Whether the one connection that closes has closed.
	#closed = false
	// How many papers the page took, and how many rate sheets the covered one took.
	#papers = 0
	#sheets = 0

	/** Binds every file drop specimen that a script drives inside the host.
	 * @param element - The element that holds the file drop specimens.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#page()
		this.#queue()
		this.#picture()
		this.#folder()
		this.#overlay()
		this.#area()
		this.#attach()
	}

	/** Returns the element that holds the file drop specimens. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners, engines, runs, and object URLs. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Stops every run and releases every listener, engine, and object URL. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		for (const confirm of this.#confirms.values()) confirm.destroy()
		this.#confirms.clear()
		this.#uploads.clear()
		for (const image of [...this.#urls.keys()]) this.#release(image)
		this.#loads.clear()
	}

	// Sends every accepted file of the queue through one timed run, which stands in for a request.
	#queue(): void {
		const card = this.#element.querySelector<HTMLElement>('[data-file-drop-queue]')
		const host = card?.querySelector<HTMLElement>('[data-vn-intake]')
		const input = host?.querySelector('input')
		const line = card?.querySelector<HTMLElement>('[data-tone]')
		const list = card?.querySelector('ul')
		const samples = card?.querySelector('[data-file-drop-samples]')
		if (!host || !input || !line || !list || !samples) return
		this.#own(
			createVeneerIntake(host, input, {
				on: {
					accept: (event) => {
						if (this.#uploads.size === 0) list.replaceChildren()
						for (const file of event.detail.files)
							this.#start(this.#add(file, list, line, input), line)
						this.#count(line)
					},
					refuse: (event) => {
						const [issue] = event.detail.issues
						if (!issue) return
						const reason = describeFileRefusal(issue, event.detail.files, 'Upload files')
						writeState(line, `Refused. ${reason}`, 'danger')
					},
				},
			}),
		)
		samples.addEventListener(
			'click',
			() => {
				const transfer = new DataTransfer()
				for (const [name, type, size] of FileDrop.#samples)
					transfer.items.add(new File([new Uint8Array(size * 1024)], name, { type }))
				input.files = transfer.files
				input.dispatchEvent(new Event('change', { bubbles: true }))
			},
			{ signal: this.#lifetime.signal },
		)
	}

	// Builds the row of one file. One button holds its place and the focus through every state.
	#add(file: File, list: HTMLElement, line: HTMLElement, input: HTMLElement): HTMLLIElement {
		const document = list.ownerDocument
		const row = buildElement(document, 'li', 'list-group-item')
		const head = buildElement(document, 'div', 'd-flex align-items-center gap-2')
		const name = buildElement(
			document,
			'p',
			'flex-grow-1 min-w-0 fw-semibold text-break mb-0',
			file.name,
		)
		const facts = buildElement(document, 'p', 'd-flex align-items-center gap-2 small mt-1 mb-0')
		const state = buildElement(
			document,
			'span',
			'd-inline-flex align-items-center gap-2 rounded-pill px-2',
		)
		const note = buildElement(document, 'span', 'min-w-0 text-body-secondary text-break')
		const track = buildElement(document, 'div', 'progress mt-2')
		const button = buildElement(document, 'button', 'btn btn-sm btn-body flex-shrink-0')
		state.append(
			buildElement(document, 'span', 'status-dot flex-shrink-0'),
			buildElement(document, 'span'),
		)
		facts.append(state, note)
		button.type = 'button'
		head.append(name, button)
		track.role = 'progressbar'
		track.ariaLabel = file.name
		track.ariaValueMin = '0'
		track.ariaValueMax = '100'
		track.append(buildElement(document, 'div', 'progress-bar'))
		row.append(head, facts, track)
		list.append(row)
		this.#uploads.set(row, { file, state, note, track, button, step: 0 })
		button.addEventListener(
			'click',
			() => {
				const upload = this.#uploads.get(row)
				if (upload?.word === 'Uploaded') this.#drop(row, list, input)
				else if (upload?.word === 'Uploading') this.#show(row, 'Stopped', upload.step)
				else this.#start(row, line)
				this.#count(line)
			},
			{ signal: this.#lifetime.signal },
		)
		this.#confirms.set(
			row,
			createVeneerConfirm(button, {
				kept: true,
				when: () => this.#uploads.get(row)?.word === 'Uploaded',
				on: {
					arm: () => {
						button.classList.replace('btn-body', 'btn-danger')
						writeState(line, `Press Remove again to remove ${file.name}.`, 'warning')
					},
					disarm: () => {
						button.classList.replace('btn-danger', 'btn-body')
						this.#count(line)
					},
				},
			}),
		)
		return row
	}

	#start(row: HTMLLIElement, line: HTMLElement): void {
		const run = new AbortController()
		this.#show(row, 'Uploading', 0, run)
		this.#advance(row, line, run)
	}

	// A larger file takes more steps, so the files of one batch finish apart and each is counted alone.
	#advance(row: HTMLLIElement, line: HTMLElement, run: AbortController): void {
		delayAnswer(AbortSignal.any([this.#lifetime.signal, run.signal]), () => {
			const upload = this.#uploads.get(row)
			if (!upload) return
			const { name, size } = upload.file
			const step = upload.step + 12 / Math.min(4, 2 + Math.floor(size / (512 * 1024)))
			if (name === FileDrop.#fragile && !this.#closed && step > 4) {
				this.#closed = true
				this.#show(row, 'Failed', step)
			} else if (step >= 12) this.#show(row, 'Uploaded', step)
			else {
				this.#show(row, 'Uploading', step, run)
				this.#advance(row, line, run)
				return
			}
			this.#count(line)
		})
	}

	// Writes one state to a row. A state that carries no run ends the one that stands.
	#show(row: HTMLLIElement, word: SpecimenUploadWord, step: number, run?: AbortController): void {
		const upload = this.#uploads.get(row)
		if (!upload) return
		const { file, state, note, track, button } = upload
		const { tone, action, glyph, reason } = FileDrop.#states[word]
		const [mark, text] = state.children
		const [bar] = track.children
		if (!run) upload.run?.abort()
		this.#uploads.set(row, {
			file,
			state,
			note,
			track,
			button,
			step,
			word,
			...(run ? { run } : {}),
		})
		if (mark) paintState(state, mark, tone, word === 'Uploading')
		if (text) text.textContent = word
		note.textContent = [reason, this.#weigh(file)].filter((part) => part !== '').join(', ')
		track.ariaValueNow = String(Math.round((step / 12) * 100))
		track.ariaValueText = `${word}, ${track.ariaValueNow}%`
		if (bar) bar.className = `progress-bar${step > 0 ? ` col-${step}` : ''}`
		bar?.classList.toggle('bg-danger', word === 'Failed')
		bar?.classList.toggle('bg-success', word === 'Uploaded')
		if (upload.word === word) return
		button.ariaLabel = `${action} ${file.name}`
		button.title = button.ariaLabel
		button.replaceChildren(createIcon(button.ownerDocument, glyph))
	}

	// Removes a finished row and leaves the focus on the row that takes its place.
	#drop(row: HTMLLIElement, list: HTMLElement, input: HTMLElement): void {
		const heir = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector('button')
		this.#uploads.delete(row)
		this.#confirms.get(row)?.destroy()
		this.#confirms.delete(row)
		;(heir ?? input).focus()
		row.remove()
		if (this.#uploads.size === 0)
			list.append(
				buildElement(
					list.ownerDocument,
					'li',
					'list-group-item small text-body-secondary',
					'None yet',
				),
			)
	}

	#count(line: HTMLElement): void {
		const words = [...this.#uploads.values()].map(({ word }) => word)
		const [done, failed, stopped, running] = (
			['Uploaded', 'Failed', 'Stopped', 'Uploading'] as const
		).map((name) => words.filter((word) => word === name).length)
		const parts = [
			words.length === 0
				? 'No files uploaded'
				: `${done} of ${words.length} ${words.length === 1 ? 'file' : 'files'} uploaded`,
			...(failed ? [`${failed} failed`] : []),
			...(stopped ? [`${stopped} stopped`] : []),
		]
		writeState(
			line,
			`${parts.join(', ')}.`,
			failed ? 'danger' : running ? 'primary' : done ? 'success' : 'secondary',
			!failed && Boolean(running),
		)
	}

	#weigh(file: File): string {
		const kibibytes = file.size / 1024
		return kibibytes < 1024
			? `${Math.max(1, Math.round(kibibytes))} KiB`
			: `${Number((kibibytes / 1024).toFixed(1))} MiB`
	}

	// Shows the picture of each frame through an object URL that this class alone holds.
	#picture(): void {
		const card = this.#element.querySelector<HTMLElement>('[data-file-drop-pictures]')
		const line = card?.querySelector<HTMLElement>('[data-tone]')
		if (!card || !line) return
		for (const host of card.querySelectorAll<HTMLElement>('[data-file-drop-picture]')) {
			const input = host.querySelector('input')
			const image = host.querySelector('img')
			const choose = host.querySelector<HTMLButtonElement>('[data-file-drop-choose]')
			const remove = host.querySelector<HTMLButtonElement>('[data-file-drop-remove]')
			const name = host.dataset.fileDropPicture
			if (!input || !image || !choose || !remove || !name) continue
			this.#own(
				createVeneerIntake(host, input, {
					on: {
						accept: (event) => {
							const [file] = event.detail.files
							if (file)
								void this.#frame(image, file).then((shown) => {
									if (shown === undefined) return
									if (!shown) {
										writeState(line, `${file.name} could not be shown.`, 'danger')
										return
									}
									choose.textContent = 'Replace'
									choose.ariaLabel = `Replace ${name.toLowerCase()}`
									holdButton(remove, false)
									writeState(line, `${name} shows ${file.name}.`, 'success')
								})
						},
						refuse: (event) => {
							const [issue] = event.detail.issues
							const file = event.detail.files[issue?.index ?? 0]
							writeState(
								line,
								issue?.reason === 'format' && file
									? `${file.name} is not a picture.`
									: issue?.reason === 'count'
										? `${name} takes one picture.`
										: 'An entry could not be read as a file.',
								'danger',
							)
						},
					},
				}),
			)
			this.#own(
				createVeneerConfirm(remove, {
					kept: true,
					on: {
						arm: () => {
							remove.classList.replace('btn-body', 'btn-danger')
							writeState(line, `Press Remove again to remove ${name.toLowerCase()}.`, 'warning')
						},
						disarm: () => {
							remove.classList.replace('btn-danger', 'btn-body')
							writeState(line, `${name} shows ${image.alt}.`, 'success')
						},
					},
				}),
			)
			choose.addEventListener('click', () => input.click(), { signal: this.#lifetime.signal })
			remove.addEventListener(
				'click',
				() => {
					this.#release(image)
					choose.textContent = 'Choose'
					choose.ariaLabel = `Choose ${name.toLowerCase()}`
					holdButton(remove, true, choose)
					writeState(line, `${name} removed.`, 'secondary')
				},
				{ signal: this.#lifetime.signal },
			)
		}
	}

	// Decodes a file before its frame takes it, so a file that holds no picture leaves the frame as it
	// stands. Undefined says that a later file or a removal overtook this one.
	async #frame(image: HTMLImageElement, file: File): Promise<boolean | undefined> {
		const url = URL.createObjectURL(file)
		const probe = new Image()
		this.#loads.set(image, probe)
		probe.src = url
		const shown = await probe.decode().then(
			() => true,
			() => false,
		)
		const current = this.#loads.get(image) === probe
		if (!shown || !current) {
			URL.revokeObjectURL(url)
			return current ? false : undefined
		}
		this.#release(image)
		this.#urls.set(image, url)
		image.src = url
		image.alt = file.name
		image.classList.remove('d-none')
		image.previousElementSibling?.classList.add('invisible')
		return true
	}

	#release(image: HTMLImageElement): void {
		const url = this.#urls.get(image)
		this.#urls.delete(image)
		this.#loads.delete(image)
		if (url === undefined) return
		URL.revokeObjectURL(url)
		image.removeAttribute('src')
		image.alt = ''
		image.classList.add('d-none')
		image.previousElementSibling?.classList.remove('invisible')
	}

	#folder(): void {
		const card = this.#element.querySelector<HTMLElement>('[data-file-drop-folder]')
		const host = card?.querySelector<HTMLElement>('[data-vn-intake]')
		const input = host?.querySelector('input')
		const line = card?.querySelector<HTMLElement>('[data-tone]')
		const list = card?.querySelector('ul')
		if (!host || !input || !line || !list) return
		this.#own(
			createVeneerIntake(host, input, {
				on: {
					accept: (event) => {
						const { files } = event.detail
						list.replaceChildren(
							...files.map((file) => {
								const row = buildElement(
									list.ownerDocument,
									'li',
									'list-group-item d-flex justify-content-between gap-2 small',
								)
								row.append(
									buildElement(list.ownerDocument, 'span', 'min-w-0 text-break', file.name),
									buildElement(
										list.ownerDocument,
										'span',
										'flex-shrink-0 font-monospace text-body-secondary',
										this.#weigh(file),
									),
								)
								return row
							}),
						)
						writeState(
							line,
							`Read ${files.length} ${files.length === 1 ? 'file' : 'files'} from the folder.`,
							'success',
						)
					},
					refuse: (event) => {
						const [issue] = event.detail.issues
						if (!issue) return
						const file = issue.index === undefined ? undefined : event.detail.files[issue.index]
						const reasons = {
							count: 'The folder holds more than 10 files.',
							size: `${file?.name ?? 'A file'} exceeds 5 MiB.`,
							format: `${file?.name ?? 'A file'} has a format this area does not take.`,
							payload:
								issue.index === undefined
									? 'The folder holds no file.'
									: 'An entry of the folder could not be read.',
						}
						writeState(line, `Refused. ${reasons[issue.reason]}`, 'danger')
					},
				},
			}),
		)
	}

	// Covers the frame while a drag stands over it, then while the dropped files are in work. The
	// intake reports the drag as an attribute and sends no event for it, so an observer reads it.
	#overlay(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-file-drop-overlay]')
		const input = host?.querySelector('input')
		const line = host?.querySelector<HTMLElement>('[data-tone]')
		const browse = host?.querySelector<HTMLElement>('[data-file-drop-browse]')
		const panel = host?.querySelector<HTMLElement>('[data-file-drop-panel]')
		const words = panel?.querySelector('[data-file-drop-words]')
		if (!host || !input || !line || !browse || !panel || !words) return
		const work: string[] = []
		const intake = createVeneerIntake(host, input, {
			on: {
				accept: (event) => {
					const { files } = event.detail
					const name = files.length === 1 ? (files[0]?.name ?? '') : `${files.length} files`
					work.push(name)
					this.#cover(panel, words, intake.over, work)
					writeState(line, `Processing ${name}`, 'primary', true)
					delayAnswer(this.#lifetime.signal, () => {
						work.shift()
						this.#sheets += files.length
						this.#cover(panel, words, intake.over, work)
						writeState(line, `Added ${name}. ${this.#sheets} held on this page.`, 'success')
					})
				},
				refuse: (event) => {
					const [issue] = event.detail.issues
					if (!issue) return
					const reason =
						issue.reason === 'payload'
							? 'An entry could not be read as a file.'
							: describeFileRefusal(issue, event.detail.files)
					writeState(line, `Refused. ${reason}`, 'danger')
				},
			},
		})
		const observer = new MutationObserver(() => this.#cover(panel, words, intake.over, work))
		observer.observe(host, { attributeFilter: [ATTRIBUTE_NAMES.veneer.intake.over] })
		this.#lifetime.signal.addEventListener('abort', () => observer.disconnect(), { once: true })
		this.#own(intake)
		browse.addEventListener('click', () => input.click(), { signal: this.#lifetime.signal })
	}

	#cover(panel: HTMLElement, words: Element, over: boolean, work: readonly string[]): void {
		const busy = !over && work.length > 0
		panel.classList.toggle('d-none', !over && !busy)
		panel.querySelector('[data-file-drop-glyph]')?.classList.toggle('d-none', busy)
		panel.querySelector('[data-file-drop-spinner]')?.classList.toggle('d-none', !busy)
		words.textContent = busy ? `Processing ${work[0]}` : 'Release to add the files'
	}

	// Ends an engine with the specimens.
	#own(engine: VeneerComponentInterface): void {
		this.#lifetime.signal.addEventListener('abort', () => engine.destroy(), { once: true })
	}

	#page(): void {
		const host = this.#element.querySelector<HTMLElement>('[data-file-drop-page]')
		const input = host?.querySelector('input')
		const line = host?.querySelector<HTMLElement>('[data-tone]')
		const browse = host?.querySelector<HTMLElement>('[data-file-drop-browse]')
		if (!host || !input || !line || !browse) return
		const intake = createVeneerIntake(host, input, {
			on: {
				accept: (event) => {
					const { files } = event.detail
					this.#papers += files.length
					const added = files.length === 1 ? files[0]?.name : `${files.length} files`
					// The count changes with each batch, so an equal batch still changes the line.
					writeState(line, `Added ${added}. ${this.#papers} held on this page.`, 'success')
				},
				refuse: (event) => {
					const { files, issues } = event.detail
					const [issue] = issues
					if (!issue) return
					// The unreadable-entry sentence runs past the two lines the status reserves on a phone.
					const reason =
						issue.reason === 'payload'
							? 'An entry could not be read as a file.'
							: describeFileRefusal(issue, files)
					writeState(line, `Refused. ${reason}`, 'danger')
				},
			},
		})
		this.#lifetime.signal.addEventListener('abort', () => intake.destroy(), { once: true })
		browse.addEventListener('click', () => input.click(), { signal: this.#lifetime.signal })
	}

	// Names the files of each accepted batch in one list, and the reason of each refusal in the other.
	#area(): void {
		const accepted = this.#element.querySelector('#file-drop-accepted')
		const refused = this.#element.querySelector('#file-drop-refused')
		const host = accepted?.closest<HTMLElement>('[data-vn-intake]')
		const input = host?.querySelector('input')
		const line = host?.querySelector<HTMLElement>('[data-tone]')
		if (!accepted || !refused || !host || !input || !line) return
		this.#own(
			createVeneerIntake(host, input, {
				on: {
					accept: ({ detail }) => {
						const count = detail.files.length
						writeState(
							line,
							`${count} ${count === 1 ? 'file' : 'files'} accepted from ${this.#source(detail)}.`,
							'success',
						)
						accepted.replaceChildren(...detail.files.map((file) => this.#paper(file, accepted)))
						refused.replaceChildren(this.#blank(refused))
					},
					refuse: ({ detail }) => {
						// An entry that the browser cannot read breaks the match between the issues and the
						// files, so no reason names a file then.
						const files = detail.issues.some(
							({ index, reason }) => reason === 'payload' && index !== undefined,
						)
							? []
							: detail.files
						writeState(line, `No files accepted from ${this.#source(detail)}.`, 'danger')
						refused.replaceChildren(
							...detail.issues.map((issue) =>
								this.#reason(describeFileRefusal(issue, files), refused),
							),
						)
						accepted.replaceChildren(this.#blank(accepted))
					},
				},
			}),
		)
	}

	#source({ by }: VeneerIntakeBatch): string {
		return by === 'drop' ? 'the drop' : 'the file picker'
	}

	#paper(file: File, list: Element): HTMLElement {
		const document = list.ownerDocument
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
	}

	#reason(text: string, list: Element): HTMLElement {
		const document = list.ownerDocument
		const row = buildElement(
			document,
			'li',
			'list-group-item list-group-item-danger d-flex align-items-start gap-2 small',
		)
		const glyph = createIcon(document, 'exclamation-octagon-fill')
		glyph.classList.add('flex-shrink-0', 'mt-1')
		row.append(glyph, buildElement(document, 'span', '', text))
		return row
	}

	#blank(list: Element): HTMLElement {
		return buildElement(
			list.ownerDocument,
			'li',
			'list-group-item small text-body-secondary',
			'None yet',
		)
	}

	// Submit reads the form's own data, so the line names exactly the files that the form sends.
	#attach(): void {
		const { signal } = this.#lifetime
		for (const host of this.#element.querySelectorAll<HTMLElement>('[data-vn-attach]')) {
			const form = host.closest('form')
			const input = host.querySelector('input')
			const line = form?.querySelector<HTMLElement>('[data-tone]')
			const reset = form?.querySelector<HTMLButtonElement>('button[type="reset"]')
			if (!form || !input || !line || !reset) continue
			this.#own(
				createVeneerIntake(host, input, {
					on: {
						refuse: ({ detail }) =>
							writeState(
								line,
								[
									'Nothing attached.',
									...detail.issues.map((issue) =>
										describeFileRefusal(issue, detail.files, 'Attach files'),
									),
								].join(' '),
								'danger',
							),
					},
				}),
			)
			this.#own(
				createVeneerAttach(host, {
					on: {
						change: ({ detail }) => this.#attached(line, detail.files.length),
						refuse: ({ detail }) =>
							writeState(
								line,
								detail.reason === 'limit'
									? `Nothing attached. This form holds up to ${readAttachMarkup(host).limit} files; remove one to attach another.`
									: 'Nothing changed. The browser refused the new file list.',
								'danger',
							),
					},
				}),
			)
			form.addEventListener('submit', () => this.#send(form, input.name, line), { signal })
			// A reset of an empty form changes no list, so no attach event reports it.
			form.addEventListener('reset', () => this.#attached(line, 0), { signal })
			const warning = 'Press Reset again to remove every attached file.'
			this.#own(
				createVeneerConfirm(reset, {
					kept: true,
					when: () => (input.files?.length ?? 0) > 0,
					on: {
						arm: () => {
							fillReset(reset, true)
							writeState(line, warning, 'warning')
						},
						disarm: () => {
							fillReset(reset, false)
							if (line.children[1]?.textContent === warning)
								this.#attached(line, input.files?.length ?? 0)
						},
					},
				}),
			)
		}
	}

	// An empty file input sends one entry without a name, which names no file.
	#send(form: HTMLFormElement, name: string, line: HTMLElement): void {
		const names = new FormData(form)
			.getAll(name)
			.flatMap((entry) => (entry instanceof File && entry.name !== '' ? [entry.name] : []))
		if (names.length === 0) writeState(line, 'Submitted no files.', 'secondary')
		else
			writeState(
				line,
				`Submitted ${names.length} ${names.length === 1 ? 'file' : 'files'}: ${names.join(', ')}.`,
				'success',
			)
	}

	#attached(line: HTMLElement, count: number): void {
		if (count === 0) writeState(line, 'No files attached.', 'secondary')
		else writeState(line, `${count} ${count === 1 ? 'file' : 'files'} attached.`, 'success')
	}
}
