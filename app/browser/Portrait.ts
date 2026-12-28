import type { VeneerIntakeInterface, VeneerIntakeIssue } from '@src/browser'
import type { PortraitInterface } from './types.js'
import { createVeneerIntake, returnFocus, writeStatus } from '@src/browser'
import { deriveInitials } from './helpers.js'

/**
 * Owns the workspace picture avatar, its file intake, decode verification, object URL lifecycle,
 * and polite status line.
 *
 * @remarks
 * Uses `createVeneerIntake` for Browse selection, drag-and-drop, MIME type checks, and the 1 MB
 * size limit, and forwards clipboard file pastes through the same native file input because
 * `VeneerIntake` handles picker and drop events alone.
 */
export class Portrait implements PortraitInterface {
	readonly #element: HTMLElement
	readonly #initials: HTMLElement
	readonly #image: HTMLImageElement
	readonly #browse: HTMLButtonElement
	readonly #remove: HTMLButtonElement
	readonly #input: HTMLInputElement
	readonly #strip: HTMLElement
	readonly #intake: VeneerIntakeInterface
	readonly #lifetime = new AbortController()
	#url: string | undefined
	#revision = 0
	#name: string

	/**
	 * Binds the picture group's intake, paste forwarding, Remove action, and page-leave URL cleanup.
	 * @param element - Section carrying `data-vn-intake`, the avatar pair, controls, and status line.
	 * @param name - Saved workspace display name for initial letters and image `alt`. Default: `'My workspace'`.
	 * @throws An `Error` when the picture markup lacks a required control or status node.
	 */
	constructor(element: HTMLElement, name = 'My workspace') {
		const initials = element.querySelector('[data-portrait-initials]')
		const image = element.querySelector('[data-portrait-image]')
		const browse = element.querySelector('[data-portrait-browse]')
		const remove = element.querySelector('[data-portrait-remove]')
		const input = element.querySelector('[data-portrait-input]')
		const strip = element.querySelector('[data-portrait-strip]')
		if (
			!(initials instanceof HTMLElement) ||
			!(image instanceof HTMLImageElement) ||
			!(browse instanceof HTMLButtonElement) ||
			!(remove instanceof HTMLButtonElement) ||
			!(input instanceof HTMLInputElement) ||
			!(strip instanceof HTMLElement)
		)
			throw new Error('Portrait template is incomplete')
		this.#element = element
		this.#initials = initials
		this.#image = image
		this.#browse = browse
		this.#remove = remove
		this.#input = input
		this.#strip = strip
		this.#name = name
		this.rename(name)
		const realm = element.ownerDocument.defaultView ?? window
		const signal = this.#lifetime.signal
		this.#intake = createVeneerIntake(element, {
			on: {
				accept: (event) => void this.#load(event.detail.files),
				refuse: (event) => this.#refuse(event.detail.issues),
			},
		})
		remove.addEventListener('click', () => this.#clear(), { signal })
		// VeneerIntake listens to picker change and drop events alone, so paste routes through its input.
		element.addEventListener('paste', (event) => this.#paste(event), { signal })
		realm.addEventListener(
			'pagehide',
			(event) => {
				if (!(event instanceof realm.PageTransitionEvent && event.persisted)) this.#revoke()
			},
			{ signal },
		)
	}

	/** Returns the picture group host. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Returns the active blob object URL while a custom picture shows, or `undefined` at rest. */
	get url(): string | undefined {
		return this.#url
	}

	/** Reports whether listeners, intake, and any active object URL have been released. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/**
	 * Updates the avatar initials, accessible label, and image `alt` from the saved workspace name.
	 * @param name - Saved workspace display name.
	 */
	rename(name: string): void {
		const trimmed = name.trim() === '' ? 'My workspace' : name.trim()
		this.#name = trimmed
		this.#initials.textContent = deriveInitials(trimmed)
		this.#initials.setAttribute('aria-label', trimmed)
		this.#image.alt = trimmed
	}

	/** Releases listeners, intake ownership, and any active object URL. */
	destroy(): void {
		if (this.destroyed) return
		this.#lifetime.abort()
		this.#intake.destroy()
		this.#revoke()
	}

	#paste(event: Event): void {
		const realm = this.#element.ownerDocument.defaultView ?? window
		if (this.destroyed || !(event instanceof realm.ClipboardEvent) || event.clipboardData === null)
			return
		const files = Array.from(event.clipboardData.files)
		if (files.length === 0) return
		event.preventDefault()
		const transfer = new realm.DataTransfer()
		for (const file of files) transfer.items.add(file)
		this.#input.files = transfer.files
		this.#input.dispatchEvent(new realm.Event('change', { bubbles: true }))
	}

	async #load(files: readonly File[]): Promise<void> {
		const file = files[0]
		if (this.destroyed || file === undefined) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		const revision = ++this.#revision
		const url = realm.URL.createObjectURL(file)
		const probe = new realm.Image()
		probe.src = url
		try {
			await probe.decode()
			if (this.destroyed || revision !== this.#revision) {
				realm.URL.revokeObjectURL(url)
				return
			}
			const prior = this.#url
			this.#url = url
			this.#image.alt = this.#name
			this.#image.src = url
			this.#image.classList.remove('d-none')
			this.#initials.classList.add('d-none')
			this.#remove.disabled = false
			if (prior !== undefined) realm.URL.revokeObjectURL(prior)
			writeStatus(this.#strip, 'Picture added.', 'success')
		} catch {
			realm.URL.revokeObjectURL(url)
			if (this.destroyed || revision !== this.#revision) return
			writeStatus(this.#strip, `${file.name} did not open as an image.`, 'danger')
		}
	}

	#refuse(issues: readonly VeneerIntakeIssue[]): void {
		if (this.destroyed) return
		const messages = issues.map((issue) => {
			const name = issue.file?.name ?? 'File'
			if (issue.reason === 'size') return `${name} is over 1 MB.`
			if (issue.reason === 'format') return `${name} is not a PNG, JPEG, or WebP image.`
			if (issue.reason === 'count') return 'Choose one image.'
			return `${name} did not open as an image.`
		})
		writeStatus(this.#strip, [...new Set(messages)].join(' '), 'danger')
	}

	#clear(): void {
		if (this.destroyed || this.#url === undefined) return
		this.#revision++
		const active = this.#element.ownerDocument.activeElement
		this.#revoke()
		this.#image.classList.add('d-none')
		this.#image.removeAttribute('src')
		this.#initials.classList.remove('d-none')
		this.#remove.disabled = true
		writeStatus(this.#strip, 'Picture removed.', 'secondary')
		if (active === this.#remove) returnFocus(this.#remove, this.#browse, { preventScroll: true })
	}

	#revoke(): void {
		if (this.#url === undefined) return
		const realm = this.#element.ownerDocument.defaultView ?? window
		const url = this.#url
		this.#url = undefined
		realm.URL.revokeObjectURL(url)
	}
}
