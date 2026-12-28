import type { PageViewInterface } from './types.js'
import { VeneerHold, VeneerRegistry, createBootstrapDropdownPlugin, placeNode } from '@src/browser'
import { PAGE_SECTIONS } from './constants.js'

/**
 * Shows one Harborline page alone in the window and drives the shell's full-view floater.
 * @example
 * const view = new PageView(shell)
 * view.route('mail')
 * view.show()
 * view.destroy()
 */
export class PageView implements PageViewInterface {
	readonly #root: HTMLElement
	readonly #status: HTMLElement | null
	readonly #lifetime = new AbortController()
	readonly #shellHold = new VeneerHold()
	readonly #stageHold = new VeneerHold()
	#active = false
	#pageId: string | undefined
	#statusOrigin: { readonly parent: Element; readonly before: ChildNode | null } | undefined

	/**
	 * Binds the Full view and Close full view buttons inside the showcase shell.
	 * @param root - The showcase shell returned by `createShell`.
	 */
	constructor(root: HTMLElement) {
		this.#root = root
		this.#status = root.querySelector('[role="status"][aria-label="Showcase state"]')
		root.addEventListener('click', (event) => this.#press(event), {
			signal: this.#lifetime.signal,
		})
	}

	/** Reports whether a Harborline page is shown in full view. */
	get active(): boolean {
		return this.#active
	}

	/** Enters full view for the active Harborline page, hides showcase chrome, focuses Close, and announces the page. */
	show(): void {
		if (this.#lifetime.signal.aborted || this.#active) return
		const id = this.#resolvePageId()
		if (id === undefined) return
		this.#active = true
		this.#pageId = id
		this.#enterShell()
		this.#enterStage(id)
		this.#syncFloater(id)
		const floater = this.#root.querySelector<HTMLElement>('[data-workbench-floater]')
		floater?.querySelector<HTMLButtonElement>('[data-workbench-close]')?.focus()
		const section = PAGE_SECTIONS.find((entry) => entry.id === id)
		if (this.#status !== null && section !== undefined)
			this.#status.textContent = `Full view of ${section.title}.`
	}

	/** Exits full view, restores showcase chrome, scrolls the page's header into view, and returns focus to Full view. */
	hide(): void {
		this.#leave(true)
	}

	/**
	 * Answers a route change from `Showcase`, keeping full view across Harborline pages and ending it elsewhere.
	 * @param id - The newly active destination id.
	 */
	route(id: string): void {
		if (this.#lifetime.signal.aborted) return
		const isPage = PAGE_SECTIONS.some((entry) => entry.id === id)
		if (!isPage) {
			this.#pageId = undefined
			this.#leave(false)
			return
		}
		this.#pageId = id
		if (!this.#active) return
		this.#closeMenu()
		this.#stageHold.release()
		this.#enterStage(id)
		this.#syncFloater(id)
	}

	/** Ends full view if active, restores every held attribute and class, and releases listeners. */
	destroy(): void {
		if (this.#lifetime.signal.aborted) return
		this.#leave(false)
		this.#lifetime.abort()
		this.#pageId = undefined
	}

	#press(event: Event): void {
		if (!(event.target instanceof Element)) return
		if (event.target.closest('button[data-workbench-full]') !== null) {
			this.show()
			return
		}
		if (event.target.closest('button[data-workbench-close]') !== null) this.hide()
	}

	#resolvePageId(): string | undefined {
		if (this.#pageId !== undefined && PAGE_SECTIONS.some((entry) => entry.id === this.#pageId))
			return this.#pageId
		const visible = this.#root.querySelector<HTMLElement>('[data-workbench-screen]:not([hidden])')
		const id = visible?.dataset.workbenchScreen
		return id !== undefined && PAGE_SECTIONS.some((entry) => entry.id === id) ? id : undefined
	}

	#enterShell(): void {
		const hold = this.#shellHold
		const banner = this.#root.querySelector<HTMLElement>('[data-workbench-banner]')
		const floater = this.#root.querySelector<HTMLElement>('[data-workbench-floater]')
		const navigation = this.#root.querySelector<HTMLElement>('[data-workbench-pages]')
		const body = this.#root.querySelector<HTMLElement>('[data-workbench-body]')
		const row = body?.querySelector<HTMLElement>(':scope > .row') ?? null
		const footer = this.#root.querySelector<HTMLElement>(':scope > footer')

		// Move the shell live region out of the hidden banner so screen readers still hear announcements.
		const parent = this.#status?.parentElement ?? null
		if (this.#status !== null && floater !== null && parent !== null) {
			this.#statusOrigin = Object.freeze({
				parent,
				before: this.#status.nextSibling,
			})
			placeNode(this.#root, this.#status, floater.nextSibling)
		}
		// The page's own background fills the window under a short page.
		hold.attributes.acquire(this.#root, 'class')
		this.#root.classList.add('min-vh-100', 'bg-body', 'pb-5')
		if (banner !== null) {
			hold.attributes.acquire(banner, 'hidden')
			banner.hidden = true
		}
		if (navigation !== null) {
			hold.attributes.acquire(navigation, 'hidden')
			navigation.hidden = true
		}
		if (footer !== null) {
			hold.attributes.acquire(footer, 'hidden')
			footer.hidden = true
		}
		if (body !== null) {
			hold.attributes.acquire(body, 'class')
			body.classList.remove('container-xxl', 'px-3', 'px-lg-4', 'py-4')
			body.classList.add('pb-5')
		}
		if (row !== null) {
			hold.attributes.acquire(row, 'class')
			row.classList.remove('gx-4', 'gx-xl-5')
			row.classList.add('g-0')
		}
		if (floater !== null) {
			hold.attributes.acquire(floater, 'hidden')
			floater.hidden = false
		}
	}

	#enterStage(id: string): void {
		const hold = this.#stageHold
		const screen = this.#root.querySelector<HTMLElement>(
			`[data-workbench-screen="${CSS.escape(id)}"]`,
		)
		const stage = screen?.querySelector<HTMLElement>('[data-workbench-stage]') ?? null
		if (stage === null) return
		const headerRow = stage.firstElementChild
		if (headerRow instanceof HTMLElement) {
			hold.attributes.acquire(headerRow, 'class')
			headerRow.classList.remove('mb-4', 'mb-lg-3')
			for (const part of headerRow.children) {
				if (!(part instanceof HTMLElement)) continue
				if (part.localName === 'h1') {
					hold.attributes.acquire(part, 'class')
					part.classList.add('visually-hidden')
				} else {
					hold.attributes.acquire(part, 'hidden')
					part.hidden = true
				}
			}
		}
		const frame = stage.querySelector<HTMLElement>('[data-workbench-frame]')
		if (frame !== null) {
			hold.attributes.acquire(frame, 'class')
			frame.classList.remove('border', 'rounded-3', 'shadow-sm')
			for (const toasts of frame.querySelectorAll<HTMLElement>('.toast-container.bottom-0')) {
				hold.attributes.acquire(toasts, 'class')
				toasts.classList.add('mb-5', 'pb-4')
			}
		}
	}

	#syncFloater(id: string): void {
		const floater = this.#root.querySelector<HTMLElement>('[data-workbench-floater]')
		if (floater === null) return
		const index = PAGE_SECTIONS.findIndex((entry) => entry.id === id)
		const previousSection = index > 0 ? PAGE_SECTIONS[index - 1] : undefined
		const nextSection =
			index >= 0 && index < PAGE_SECTIONS.length - 1 ? PAGE_SECTIONS[index + 1] : undefined
		const previous = floater.querySelector<HTMLAnchorElement>('[data-workbench-previous]')
		if (previous !== null) this.#writeStep(previous, 'Previous page', previousSection)
		const next = floater.querySelector<HTMLAnchorElement>('[data-workbench-next]')
		if (next !== null) this.#writeStep(next, 'Next page', nextSection)
		for (const link of floater.querySelectorAll<HTMLAnchorElement>(
			'.dropdown-menu a.dropdown-item',
		)) {
			if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'page')
			else link.removeAttribute('aria-current')
		}
	}

	#writeStep(
		link: HTMLAnchorElement,
		prefix: 'Previous page' | 'Next page',
		target: (typeof PAGE_SECTIONS)[number] | undefined,
	): void {
		if (target !== undefined) {
			const label = `${prefix}: ${target.title}`
			link.href = `#${target.id}`
			link.classList.remove('disabled')
			link.removeAttribute('aria-disabled')
			link.setAttribute('aria-label', label)
			link.title = label
			return
		}
		link.removeAttribute('href')
		link.classList.add('disabled')
		link.setAttribute('aria-disabled', 'true')
		link.setAttribute('tabindex', '-1')
		link.setAttribute('aria-label', prefix)
		link.title = prefix
	}

	#closeMenu(): void {
		const toggle = this.#root.querySelector<HTMLElement>(
			'[data-workbench-floater] [data-bs-toggle="dropdown"]',
		)
		if (toggle === null) return
		const dropdown = new VeneerRegistry(this.#root.ownerDocument).component(
			createBootstrapDropdownPlugin(),
			toggle,
		)
		if (dropdown?.isShown() === true) dropdown.hide()
	}

	#leave(restoreFocus: boolean): void {
		if (!this.#active) return
		this.#closeMenu()
		const id = this.#pageId
		this.#active = false
		this.#stageHold.release()
		this.#shellHold.release()
		if (this.#status !== null && this.#statusOrigin !== undefined)
			placeNode(this.#statusOrigin.parent, this.#status, this.#statusOrigin.before)
		this.#statusOrigin = undefined
		if (!restoreFocus || id === undefined) return
		const stage = this.#root.querySelector<HTMLElement>(
			`[data-workbench-screen="${CSS.escape(id)}"] [data-workbench-stage]`,
		)
		const headerRow = stage?.firstElementChild
		const button = stage?.querySelector<HTMLButtonElement>('button[data-workbench-full]')
		const realm = this.#root.ownerDocument.defaultView
		if (headerRow instanceof HTMLElement && realm !== null) {
			const bannerHeight =
				this.#root.querySelector<HTMLElement>('[data-workbench-banner]')?.getBoundingClientRect()
					.height ?? 0
			realm.scrollTo({
				top: Math.max(0, headerRow.getBoundingClientRect().top + realm.scrollY - bannerHeight - 16),
				behavior: 'instant',
			})
		}
		button?.focus({ preventScroll: true })
	}
}
