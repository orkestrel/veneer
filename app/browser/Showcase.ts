import type {
	BootstrapToastInterface,
	BootstrapOffcanvasInterface,
	BootstrapModalInterface,
	VeneerModeChange,
	VeneerModeInterface,
	VeneerPaletteInterface,
	VeneerStickyInterface,
	BootstrapTooltipInterface,
	VeneerTreeInterface,
} from '@src/browser'
import type { Pack, PageInterface, ShowcaseOptions } from './types.js'
import { Board } from './Board.js'
import { Reference } from './Reference.js'
import { Records } from './Records.js'
import { Prices } from './Prices.js'
import { Files } from './Files.js'
import { Documents } from './Documents.js'
import { Settings } from './Settings.js'
import { isObject } from '@orkestrel/contract'
import bootstrap from '../../dist/src/bootstrap/index.css?raw'
import styles from '../../dist/src/styles/index.css?raw'
import themes from '../../dist/src/styles/themes/index.css?raw'
import onehalf from '../../dist/src/onehalf/index.css?raw'
import {
	BOOTSTRAP_MODAL_EVENTS,
	BOOTSTRAP_OFFCANVAS_EVENTS,
	BOOTSTRAP_TOAST_EVENTS,
	BOOTSTRAP_POPOVER_EVENTS,
	BOOTSTRAP_TOOLTIP_EVENTS,
	VENEER_MODE_CHOICES,
	VENEER_TREE_EVENTS,
	VeneerRegistry,
	computeMatch,
	createBootstrapModalPlugin,
	createBootstrapOffcanvasPlugin,
	createBootstrapDropdownPlugin,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createVeneerTree,
	createBootstrapOffcanvas,
	createVeneerMode,
	createVeneerPalette,
	createVeneerSticky,
	createBootstrapToast,
	createBootstrapToastPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES } from '@src/core'
import {
	DIALOG_STATUS,
	EXAMPLE_SECTIONS,
	PACK_STORAGE,
	PAGE_SECTIONS,
	TITLE,
	THEME_STORAGE,
} from './constants.js'
import { createPages, createShell } from './factories.js'
import { bindSubmission, describeSections, describeState, resolvePack } from './helpers.js'

/** Mounts the workbench, reference controllers, and persisted color mode and theme pack.
 * Owns one responsive Offcanvas navigation scope and releases every child on departure.
 */
export class Showcase {
	readonly #document: Document
	readonly #bootstrap: HTMLStyleElement
	readonly #styles: HTMLStyleElement
	readonly #themes: HTMLStyleElement
	readonly #onehalf: HTMLStyleElement
	readonly #options: ShowcaseOptions
	#pages: ReadonlyMap<string, PageInterface> = new Map()
	#banner: HTMLElement | undefined
	#board: Board | undefined
	#reference: Reference | undefined
	#records: Records | undefined
	#prices: Prices | undefined
	#files: Files | undefined
	#documents: Documents | undefined
	#settings: Settings | undefined

	#navigation: BootstrapOffcanvasInterface | undefined
	#palette: VeneerPaletteInterface | undefined
	#sticky: VeneerStickyInterface | undefined
	#contents: readonly HTMLElement[] = []
	#tree: VeneerTreeInterface | undefined
	#arrival: AbortController | undefined
	#location = ''
	#page: HTMLElement | undefined
	#controller: AbortController | undefined
	readonly #toasts = new Set<BootstrapToastInterface>()
	#title = ''
	#mode: VeneerModeInterface | undefined
	#packAttribute: string | undefined
	#style: string | undefined
	#surface: string | undefined

	/**
	 * Prepares a showcase for one document without changing it.
	 *
	 * @param document - The document the showcase mounts into.
	 * @param options - The stores handed to its screens; a screen handed none creates its own.
	 */
	constructor(document: Document, options: ShowcaseOptions = {}) {
		this.#document = document
		this.#options = options
		this.#bootstrap = document.createElement('style')
		this.#bootstrap.id = 'veneer-bootstrap'
		this.#bootstrap.textContent = bootstrap
		this.#styles = document.createElement('style')
		this.#styles.id = 'veneer-styles'
		this.#styles.textContent = styles
		this.#themes = document.createElement('style')
		this.#themes.id = 'veneer-themes'
		this.#themes.textContent = themes
		this.#onehalf = document.createElement('style')
		this.#onehalf.id = 'veneer-onehalf'
		this.#onehalf.textContent = onehalf
	}

	/** Settles when the current device preferences have loaded or reported their load error. */
	get ready(): Promise<void> {
		return this.#settings?.ready ?? Promise.resolve()
	}

	/**
	 * Mounts the page under its remembered color mode and theme pack, restarting a mounted page.
	 *
	 * @remarks
	 * Appends the Bootstrap sheet, the styles sheet, the themes sheet, and the One Half sheet to the head, sets the
	 * document title and the root theme pack, gives the body `bg-page` and `form-touch`, appends the page to the
	 * body, and listens to the header's buttons, to clicks and submissions in the main region, and to
	 * the example dialog's open and close events. Copier owns its authored result outputs.
	 * `VeneerMode` paints the root's color mode from the remembered choice, or from `system` when none
	 * is remembered, before this call returns, and each later choice is remembered from its `change`
	 * event.
	 * Composes real Offcanvas navigation, the Go to palette with its Control+K and Meta+K shortcut,
	 * and the example and reference controllers. Each reference section stands as an empty screen that
	 * its first arrival fills. A `pagehide` event on the
	 * document's window destroys the mount only when `persisted` is false.
	 * Every Contents group starts collapsed; each arrival opens the group that holds the destination
	 * and leaves the others as the reader left them. A Contents query opens every group that holds a
	 * match and starts the list at the first one, and a blank field gives the groups back as they stood
	 * before the query. An arrival brings a current row outside the list's view to its middle.
	 * The first arrival scrolls the current destination into view and moves no focus, so a fresh
	 * load leaves focus on the body; every later arrival focuses the destination's heading.
	 * The title, the root element's `data-bs-theme`, `data-vn-theme`, and inline style, and the
	 * body's class in place before the first start are what `destroy` restores.
	 *
	 * @example
	 * ```ts
	 * new Showcase(document).start()
	 * document.documentElement.dataset.bsTheme // 'light' under a light system preference
	 * ```
	 */
	start(): void {
		this.destroy()
		const document = this.#document
		this.#title = document.title

		this.#packAttribute =
			document.documentElement.getAttribute(ATTRIBUTE_NAMES.veneer.theme) ?? undefined
		this.#style = document.documentElement.getAttribute('style') ?? undefined
		this.#surface = document.body.getAttribute('class') ?? undefined
		document.head.append(this.#bootstrap, this.#styles, this.#themes, this.#onehalf)
		document.title = TITLE
		// Each key is read on its own, so a refused or unknown value costs only its own choice.
		const stored = this.#recall(THEME_STORAGE)
		const pack = resolvePack(this.#recall(PACK_STORAGE))
		this.#mode = createVeneerMode(document.documentElement, {
			choice: VENEER_MODE_CHOICES.find((choice) => choice === stored) ?? 'system',
			on: { change: (event) => this.#keep(event) },
		})
		this.#write(pack)
		document.body.classList.add(
			CLASS_NAMES.veneer.utilities.bg.page,
			CLASS_NAMES.veneer.components.form.touch,
		)
		const page = createShell(document, this.#mode.mode, pack)
		const controller = new AbortController()
		const signal = controller.signal
		page.addEventListener('click', (event) => this.#follow(event), { signal })
		this.#banner = page.querySelector<HTMLElement>('[data-workbench-banner]') ?? undefined
		this.#banner?.addEventListener('click', (event) => this.#select(event.target), {
			signal,
		})
		this.#paint(true)
		const main = page.querySelector('main')
		main?.addEventListener('click', (event) => this.#guard(event), { signal })
		main?.addEventListener('click', (event) => this.#notify(event.target), { signal })
		main?.addEventListener('submit', (event) => event.preventDefault(), { signal })
		for (const name of [BOOTSTRAP_MODAL_EVENTS.shown, BOOTSTRAP_MODAL_EVENTS.hidden])
			page.addEventListener(name, (event) => this.#report(event), { signal })
		const panel = page.querySelector<HTMLElement>('#contents-panel')
		const search = page.querySelector<HTMLInputElement>('#contents-search')
		search?.addEventListener('input', () => this.#search(), { signal })
		search?.addEventListener('keydown', (event) => this.#advance(event), { signal })
		search?.addEventListener(
			'command',
			(event) => {
				if (
					!('command' in event) ||
					event.command !== '--clear' ||
					search.disabled ||
					search.readOnly
				)
					return
				search.value = ''
				search.dispatchEvent(
					new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }),
				)
				search.dispatchEvent(new Event('change', { bubbles: true }))
				search.focus()
			},
			{ signal },
		)
		const tree = page.querySelector<HTMLElement>('#contents-panel [data-vn-tree]')
		this.#contents = [...(tree?.querySelectorAll<HTMLElement>(':scope > [role="treeitem"]') ?? [])]
		tree?.addEventListener(VENEER_TREE_EVENTS.filter, (event) => this.#count(event), { signal })
		tree?.addEventListener(
			'click',
			(event) => {
				if (event.target instanceof HTMLElement && event.target.parentElement === tree)
					event.target.querySelector<HTMLAnchorElement>('a')?.click()
			},
			{ signal },
		)
		// Search Enter focuses the native link; route its keys through the owning Tree row too.
		tree?.addEventListener(
			'keydown',
			(event) => {
				if (!(event instanceof KeyboardEvent) || !(event.target instanceof HTMLAnchorElement))
					return
				const row = event.target.parentElement
				if (row?.parentElement === tree && !row.dispatchEvent(new KeyboardEvent('keydown', event)))
					event.preventDefault()
			},
			{ signal },
		)
		document.defaultView?.addEventListener('hashchange', () => this.#locate(), { signal })
		document.defaultView?.addEventListener(
			'pagehide',
			(event) => {
				if (!event.persisted) this.destroy()
			},
			{ signal },
		)
		document.body.append(page)
		// A preview that opens this file in a sandboxed frame can hold every form back.
		bindSubmission(document.body, signal)
		this.#page = page
		this.#controller = controller
		// The banner's height reaches the root in the same task that mounts it, before the first paint
		// and before the browser's own fragment scroll on a fresh load.
		if (this.#banner !== undefined) this.#sticky = createVeneerSticky(this.#banner)
		if (panel !== null) {
			this.#navigation = createBootstrapOffcanvas(panel)
			for (const name of [BOOTSTRAP_OFFCANVAS_EVENTS.shown, BOOTSTRAP_OFFCANVAS_EVENTS.hidden])
				panel.addEventListener(
					name,
					() => {
						const trigger = page.querySelector(
							'[data-bs-toggle="offcanvas"][data-bs-target="#contents-panel"]',
						)
						trigger?.setAttribute('aria-expanded', String(this.#navigation?.isShown() ?? false))
						trigger?.classList.toggle('active', this.#navigation?.isShown() ?? false)
					},
					{ signal },
				)
			// A change of width to lg closes the drawer and hides the button that would take focus back,
			// while the same panel stays beside the page, so the panel keeps the focus it held.
			panel.addEventListener(
				BOOTSTRAP_OFFCANVAS_EVENTS.hidden,
				() => {
					if (
						document.activeElement === document.body &&
						panel.checkVisibility({ visibilityProperty: true })
					)
						panel.focus({ preventScroll: true })
				},
				{ signal },
			)
		}
		// The palette exists before the reference scope boots, so the scope keeps it and its key.
		const jump = page.querySelector<HTMLElement>('#go-to')
		if (jump !== null)
			this.#palette = createVeneerPalette(jump, { shortcut: 'k', describe: describeSections })
		// The Contents tree also exists before the scope boots, so the scope keeps it. Its search counts
		// destinations, so only a row whose link matches is a match, and a group row shows only as the
		// holder of one. Go to filters through the same `computeMatch`, so both find the same
		// destinations for one query.
		if (tree !== null)
			this.#tree = createVeneerTree(tree, {
				match: (node, query) => {
					const link = node.querySelector('a')
					return link !== null && computeMatch(link.textContent, query) !== undefined
				},
			})
		const board = page.querySelector<HTMLElement>('#board')
		if (board !== null) this.#board = new Board(board)
		const records = page.querySelector<HTMLElement>('#records')
		if (records !== null) this.#records = new Records(records)
		const prices = page.querySelector<HTMLElement>('#prices')
		if (prices !== null) this.#prices = new Prices(prices)
		const files = page.querySelector<HTMLElement>('#files')
		if (files !== null) this.#files = new Files(files)
		const workspace = page.querySelector<HTMLElement>('#workspace')
		if (workspace !== null) this.#documents = new Documents(workspace, this.#options.documents)
		const settings = page.querySelector<HTMLElement>('#settings')
		if (settings !== null) this.#settings = new Settings(settings)
		for (const screen of page.querySelectorAll<HTMLElement>('[data-workbench-screen]'))
			screen.hidden = true
		this.#location = document.defaultView?.location.hash ?? ''
		this.#pages = createPages(document, page)
		this.#reference = new Reference(page)
		this.#locate(true)
		// On a fresh load the entry script runs before the document finishes loading, and the browser
		// then scrolls to the fragment on its own, over this arrival. That scroll clears the banner but
		// lands the fragment's own element, not the carrier above it, such as an example's switcher.
		// The arrival runs once more in the frame after `load`, behind the browser's scroll, so the
		// carrier lands where the content starts at rest.
		const realm = document.defaultView
		if (realm !== null)
			realm.addEventListener(
				'load',
				() =>
					realm.requestAnimationFrame(() =>
						realm.requestAnimationFrame(() => {
							if (!signal.aborted) this.#locate(true)
						}),
					),
				{ once: true, signal },
			)
	}

	/**
	 * Removes the page and its sheets, and restores the title, root theme, inline style, and body class.
	 *
	 * @remarks
	 * Destroys page controllers, the Go to palette, and factory-created toasts.
	 * Does nothing when the showcase is not mounted.
	 * A later `start` mounts the page again.
	 *
	 * @example
	 * ```ts
	 * const showcase = new Showcase(document)
	 * showcase.start()
	 * showcase.destroy()
	 * document.getElementById('veneer-bootstrap') // null
	 * ```
	 */
	destroy(): void {
		const page = this.#page
		if (page === undefined) return
		this.#controller?.abort()
		this.#arrival?.abort()
		this.#arrival = undefined
		this.#controller = undefined
		for (const controller of this.#pages.values()) controller.destroy()
		this.#pages = new Map()
		this.#banner = undefined
		this.#reference?.destroy()
		this.#reference = undefined
		this.#tree?.destroy()
		this.#tree = undefined
		this.#contents = []
		this.#board?.destroy()
		this.#board = undefined
		this.#records?.destroy()
		this.#records = undefined
		this.#prices?.destroy()
		this.#prices = undefined
		this.#files?.destroy()
		this.#files = undefined
		this.#documents?.destroy()
		this.#documents = undefined
		this.#settings?.destroy()
		this.#settings = undefined
		this.#navigation?.dispose()
		this.#navigation = undefined
		this.#palette?.destroy()
		this.#palette = undefined
		this.#sticky?.destroy()
		this.#sticky = undefined
		// Factory-created components belong to their creator rather than the boot scope.
		for (const toast of this.#toasts) toast.dispose()
		this.#toasts.clear()
		page.remove()
		this.#page = undefined
		this.#bootstrap.remove()
		this.#styles.remove()
		this.#themes.remove()
		this.#onehalf.remove()
		const document = this.#document
		document.title = this.#title
		this.#mode?.destroy()
		this.#mode = undefined
		if (this.#packAttribute === undefined)
			document.documentElement.removeAttribute(ATTRIBUTE_NAMES.veneer.theme)
		else document.documentElement.setAttribute(ATTRIBUTE_NAMES.veneer.theme, this.#packAttribute)
		if (this.#style === undefined) document.documentElement.removeAttribute('style')
		else document.documentElement.setAttribute('style', this.#style)
		if (this.#surface === undefined) document.body.removeAttribute('class')
		else document.body.setAttribute('class', this.#surface)
	}

	#arrive(destination: HTMLElement, carrier: HTMLElement = destination, initial = false): boolean {
		if (
			this.#controller?.signal.aborted !== false ||
			!destination.isConnected ||
			!destination.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
			destination.closest('[hidden], [aria-hidden="true"], [inert]') !== null ||
			destination.matches(':disabled, [aria-disabled="true"]')
		)
			return false
		const box = destination.getBoundingClientRect()
		if (box.width === 0 || box.height === 0) return false
		if (!initial) {
			destination.tabIndex = -1
			destination.focus({ preventScroll: true })
			if (this.#document.activeElement !== destination) return false
		}
		// The root's scroll padding clears the banner and the nearest arrival target's scroll margin
		// keeps the gap the body shows at rest, so the carrier lands where the content starts before any
		// scroll. A carrier that is itself a target takes the start alignment `scrollIntoView` would; a
		// descendant heading takes the gap of the target that holds it. Focus alone scrolls nothing into
		// a screen shown in this task. The window scrolls through `scrollTo`: in Chromium a
		// `scrollIntoView` arrival left a later fullscreen request refused as "not granted".
		const realm = this.#document.defaultView
		if (realm === null) return true
		const padding = Number.parseFloat(
			realm.getComputedStyle(this.#document.documentElement).scrollPaddingTop,
		)
		const target =
			carrier.closest<HTMLElement>(`.${CLASS_NAMES.veneer.modifiers.sticky.target}`) ?? carrier
		const margin = Number.parseFloat(realm.getComputedStyle(target).scrollMarginTop)
		const clearance =
			(Number.isFinite(padding) ? padding : 0) + (Number.isFinite(margin) ? margin : 0)
		realm.scrollTo({
			top: Math.max(0, carrier.getBoundingClientRect().top + realm.scrollY - clearance),
		})
		return true
	}

	// The Tree filters the rows, opens each group that holds a match, and gives the groups back when
	// the field is blank. The list keeps its scroll offset through a filter, so a query starts it at
	// its first match, and a blank field returns it to the current row.
	#search(): void {
		const input = this.#page?.querySelector<HTMLInputElement>('#contents-search')
		if (input === undefined || input === null) return
		this.#tree?.filter(input.value)
		if (input.value.trim() !== '') {
			input.closest('#contents-panel')?.querySelector('.offcanvas-body')?.scrollTo({ top: 0 })
			return
		}
		const current = this.#contents.find((row) => row.hasAttribute('aria-current'))
		if (current !== undefined) this.#center(current)
	}

	// Each Tree projection sets the field's Clear, its empty state, and its count sentence.
	#count(event: Event): void {
		const page = this.#page
		const detail: unknown = event instanceof CustomEvent ? event.detail : undefined
		if (
			page === undefined ||
			!isObject(detail) ||
			!('query' in detail) ||
			typeof detail.query !== 'string' ||
			!('count' in detail) ||
			typeof detail.count !== 'number'
		)
			return
		const query = detail.query
		const count = detail.count
		const blank = query.trim() === ''
		const clear = page.querySelector<HTMLButtonElement>('#contents-clear')
		if (clear !== null) clear.classList.toggle('invisible', blank)
		const empty = page.querySelector<HTMLElement>('#contents-empty')
		if (empty !== null) empty.hidden = blank || count !== 0
		const output = page.querySelector<HTMLOutputElement>('#contents-results')
		if (output !== null) output.value = describeSections(count, query)
	}

	// Enter takes focus to the first visible match, so a phone's keyboard closes over the results.
	#advance(event: KeyboardEvent): void {
		if (
			event.key !== 'Enter' ||
			event.isComposing ||
			event.defaultPrevented ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey
		)
			return
		const link = Array.from(
			this.#page?.querySelectorAll<HTMLAnchorElement>('#contents-panel nav a') ?? [],
		).find((candidate) => candidate.closest('[hidden]') === null)
		if (link === undefined) return
		event.preventDefault()
		link.focus()
	}

	// Opens the Contents group that holds a current row and leaves every other group as the reader
	// left it. During a search the Tree keeps the group open for the cleared field.
	#unfold(row: HTMLElement): void {
		if (this.#tree?.reveal(row) === true) this.#center(row)
	}

	// A row outside the list's scroller moves to its middle, and a row in view stays where it is. The
	// list scrolls on its own offset, because a `scrollIntoView` moves the page too.
	#center(row: HTMLElement): void {
		const scroller = row.closest<HTMLElement>('.offcanvas-body')
		if (scroller === null || row.hidden) return
		const frame = scroller.getBoundingClientRect()
		const box = row.getBoundingClientRect()
		if (box.top >= frame.top && box.bottom <= frame.bottom) return
		scroller.scrollTop += box.top + box.height / 2 - (frame.top + frame.height / 2)
	}

	#locate(initial = false): void {
		this.#arrival?.abort()
		const arrival = new AbortController()
		this.#arrival = arrival
		void this.#navigate(this.#document.defaultView?.location.hash ?? '', arrival.signal, initial)
	}

	#follow(event: MouseEvent): void {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return
		if (!(event.target instanceof Element)) return
		const link = event.target.closest('a[href]')
		if (
			!(link instanceof HTMLAnchorElement) ||
			link.hasAttribute('download') ||
			(link.target !== '' && link.target !== '_self')
		)
			return
		if (link.matches('[data-bs-toggle], [data-bs-dismiss], [data-bs-slide], [data-bs-slide-to]'))
			return
		const realm = this.#document.defaultView
		if (
			realm === null ||
			link.origin !== realm.location.origin ||
			link.pathname !== realm.location.pathname ||
			link.search !== realm.location.search
		)
			return
		if (link.getAttribute('href') === '#') {
			event.preventDefault()
			return
		}
		if (link.hash === '#content') {
			event.preventDefault()
			const main = this.#page?.querySelector<HTMLElement>('#content')
			if (main !== undefined && main !== null) this.#arrive(main)
			return
		}
		if (link.hash === '') return
		if (link.hash === realm.location.hash) {
			event.preventDefault()
			this.#locate()
		}
	}

	async #navigate(hash: string, signal: AbortSignal, initial = false): Promise<void> {
		const page = this.#page
		if (page === undefined) return
		const requested = this.#decode(hash)
		if (
			requested === 'content' &&
			page.querySelector('[data-workbench-screen]:not([hidden])') !== null
		) {
			this.#document.defaultView?.history.replaceState(
				null,
				'',
				this.#location ||
					this.#document.defaultView.location.pathname + this.#document.defaultView.location.search,
			)
			const main = page.querySelector<HTMLElement>('#content')
			if (main !== null) this.#arrive(main, main, initial)
			return
		}
		const id = requested === 'content' ? 'overview' : requested
		const anchor = id === 'overview' ? 'board' : id
		// The target of a first visit stands in the page only after its screen fills.
		this.#reference?.mount(anchor)
		const target = this.#document.getElementById(anchor)
		const intro = page.querySelector<HTMLElement>('[data-workbench-overview]')
		const overview = id === 'overview' || (target !== null && intro?.contains(target) === true)
		const screen =
			(overview
				? page.querySelector<HTMLElement>('[data-workbench-screen="board"]')
				: target !== null && page.contains(target)
					? target.closest<HTMLElement>('[data-workbench-screen]')
					: null) ?? page.querySelector<HTMLElement>('[data-workbench-screen="missing"]')
		if (screen === null) return
		const current = page.querySelector<HTMLElement>('[data-workbench-screen]:not([hidden])')
		if (current !== null && current !== screen && !(await this.#leave(current, signal))) {
			if (!signal.aborted && this.#document.defaultView?.location.hash === hash) this.#restore()
			return
		}
		if (signal.aborted || this.#document.defaultView?.location.hash !== hash) return
		if (
			this.#navigation !== undefined &&
			this.#navigation.phase !== 'hidden' &&
			!(await this.#dismiss(
				this.#navigation,
				BOOTSTRAP_OFFCANVAS_EVENTS.shown,
				BOOTSTRAP_OFFCANVAS_EVENTS.hidden,
				signal,
			))
		) {
			if (!signal.aborted && this.#document.defaultView?.location.hash === hash) this.#restore()
			return
		}
		if (signal.aborted || this.#document.defaultView?.location.hash !== hash) return
		const name = screen.dataset.workbenchScreen ?? 'missing'
		for (const entry of page.querySelectorAll<HTMLElement>('[data-workbench-screen]'))
			entry.hidden = entry !== screen
		if (intro !== null) intro.hidden = !overview
		const stage = this.#document.getElementById('board-title')
		if (stage !== null) this.#level(stage, overview ? 'h2' : 'h1')
		const examples = EXAMPLE_SECTIONS.some((entry) => entry.id === name)
		const pages = PAGE_SECTIONS.some((entry) => entry.id === name)
		page.dataset.workbenchArea =
			name === 'missing' ? 'missing' : examples ? 'examples' : pages ? 'pages' : 'reference'
		const navigation = page.querySelector<HTMLElement>('[data-workbench-examples]')
		if (navigation !== null) navigation.hidden = !examples
		const pageNavigation = page.querySelector<HTMLElement>('[data-workbench-pages]')
		if (pageNavigation !== null) pageNavigation.hidden = !pages
		const reference = page.dataset.workbenchArea === 'reference'
		page.querySelector('#contents')?.classList.toggle('d-lg-none', !reference)
		page.querySelector('#content')?.classList.toggle('col-lg-9', reference)
		this.#location = hash
		this.#document.title = overview
			? `Overview · ${TITLE}`
			: `${screen.dataset.workbenchTitle ?? name} · ${TITLE}`
		// The exact destination link reads "location"; the header link of the area that holds the
		// destination reads "true", so a person inside Examples or Reference still sees where they are.
		const location = `#${overview ? 'overview' : name}`
		const area = overview
			? undefined
			: examples
				? '#board'
				: pages
					? '#dispatch'
					: reference
						? '#reference'
						: undefined
		for (const link of [
			...page.querySelectorAll<HTMLAnchorElement>(
				'[data-workbench-banner] a, [data-workbench-examples] a, [data-workbench-pages] a',
			),
			...this.#contents.flatMap((row) => [...row.querySelectorAll('a')]),
		]) {
			if (link.hash === location) link.setAttribute('aria-current', 'location')
			else if (
				overview &&
				link.hash === '#board' &&
				link.closest('[data-workbench-examples]') !== null
			)
				link.setAttribute('aria-current', 'true')
			else if (link.hash === area && link.closest('[data-workbench-primary]') !== null)
				link.setAttribute('aria-current', 'true')
			else link.removeAttribute('aria-current')
			if (link.closest('[data-workbench-primary]') !== null)
				link.classList.toggle('active', link.hasAttribute('aria-current'))
			// An idle pill takes the body link ink, which reads 4.5:1 on the page color; the current one
			// drops it, because it would override the pill's own ink.
			if (link.closest('[data-workbench-examples], [data-workbench-pages]') !== null) {
				const here = link.hasAttribute('aria-current')
				link.classList.toggle('active', here)
				link.classList.toggle('link-body-emphasis', !here)
			}
			// The current Contents link is Bootstrap's active pill inside its row and keeps its weight.
			if (link.parentElement?.matches('[role="treeitem"]')) {
				const here = link.hash === location
				link.classList.toggle('active', here)
				if (here) {
					link.parentElement.setAttribute('aria-current', 'location')
					this.#unfold(link.parentElement)
				} else link.parentElement.removeAttribute('aria-current')
			}
		}
		this.#pages.get(name)?.reveal()
		this.#reference?.reveal(screen)
		if (name === 'files') this.#files?.reveal()
		if (
			target !== null &&
			target.id !== name &&
			(screen.contains(target) || (overview && intro?.contains(target) === true)) &&
			this.#arrive(target, target, initial)
		) {
			return
		}
		const heading = this.#document.getElementById(`${overview ? 'overview' : name}-title`)
		if (heading !== null)
			this.#arrive(
				heading,
				overview && intro !== null
					? intro
					: examples && navigation !== null
						? navigation
						: pages && pageNavigation !== null
							? pageNavigation
							: screen,
				initial,
			)
	}

	// Beside the Overview opening, whose headline is the page's h1, the Board heads a section of that
	// page, so its heading is an h2; the Board alone is the page, so its heading is the h1.
	#level(heading: HTMLElement, name: 'h1' | 'h2'): void {
		if (heading.localName === name) return
		const replacement = heading.ownerDocument.createElement(name)
		for (const attribute of heading.attributes)
			replacement.setAttribute(attribute.name, attribute.value)
		replacement.append(...heading.childNodes)
		heading.replaceWith(replacement)
	}

	#restore(): void {
		const realm = this.#document.defaultView
		if (realm !== null)
			realm.history.replaceState(
				null,
				'',
				this.#location || realm.location.pathname + realm.location.search,
			)
	}

	async #leave(screen: HTMLElement, signal: AbortSignal): Promise<boolean> {
		// The shell's Go to palette lives beside the screens, so a departure the palette did not
		// start (Back, Forward, a typed hash) dismisses it before the arriving heading takes focus.
		if (
			this.#palette !== undefined &&
			!(await this.#dismiss(
				this.#palette.modal,
				BOOTSTRAP_MODAL_EVENTS.shown,
				BOOTSTRAP_MODAL_EVENTS.hidden,
				signal,
			))
		)
			return false
		const registry = new VeneerRegistry(this.#document)
		for (const element of screen.querySelectorAll<HTMLElement>('*')) {
			const dropdown = registry.component(createBootstrapDropdownPlugin(), element)
			if (dropdown?.isShown()) {
				dropdown.hide()
				if (dropdown.isShown()) return false
			}
			for (const entry of [
				{
					component: registry.component(createBootstrapModalPlugin(), element),
					events: BOOTSTRAP_MODAL_EVENTS,
				},
				{
					component: registry.component(createBootstrapOffcanvasPlugin(), element),
					events: BOOTSTRAP_OFFCANVAS_EVENTS,
				},
				{
					component: registry.component(createBootstrapToastPlugin(), element),
					events: BOOTSTRAP_TOAST_EVENTS,
				},
				{
					component: registry.component(createBootstrapTooltipPlugin(), element),
					events: BOOTSTRAP_TOOLTIP_EVENTS,
				},
				{
					component: registry.component(createBootstrapPopoverPlugin(), element),
					events: BOOTSTRAP_POPOVER_EVENTS,
				},
			]) {
				if (signal.aborted) return false
				if (
					entry.component !== undefined &&
					entry.component.phase !== 'hidden' &&
					!(await this.#dismiss(entry.component, entry.events.shown, entry.events.hidden, signal))
				)
					return false
			}
		}
		return !signal.aborted && ((await this.#reference?.depart(screen, signal)) ?? true)
	}

	async #dismiss(
		component:
			| BootstrapModalInterface
			| BootstrapOffcanvasInterface
			| BootstrapToastInterface
			| BootstrapTooltipInterface,
		open: string,
		close: string,
		signal: AbortSignal,
	): Promise<boolean> {
		if (component.phase === 'showing' && !(await this.#wait(component.element, open, signal)))
			return false
		if (signal.aborted) return false
		if (component.phase === 'shown') component.hide()
		if (component.phase === 'hidden') return true
		if (component.phase !== 'hiding') return false
		return (await this.#wait(component.element, close, signal)) && !component.isShown()
	}

	#wait(element: HTMLElement, name: string, signal: AbortSignal): Promise<boolean> {
		return new Promise((resolve) => {
			if (signal.aborted) {
				resolve(false)
				return
			}
			const lifetime = new AbortController()
			element.addEventListener(
				name,
				(event) => {
					if (event.target !== element) return
					lifetime.abort()
					resolve(true)
				},
				{ signal: lifetime.signal },
			)
			signal.addEventListener(
				'abort',
				() => {
					lifetime.abort()
					resolve(false)
				},
				{ signal: lifetime.signal, once: true },
			)
		})
	}

	// A placeholder href would jump to the top and rewrite the URL; Bootstrap's docs stop both.
	#guard(event: Event): void {
		const target = event.target
		if (target instanceof Element && target.closest('a')?.getAttribute('href') === '#')
			event.preventDefault()
	}

	// Bootstrap's data API has no route that shows a toast, so the button that controls one does.
	#notify(target: EventTarget | null): void {
		if (!(target instanceof Element)) return
		const controls = target.closest('button[aria-controls]')?.getAttribute('aria-controls')
		if (controls === undefined || controls === null) return
		const toast = this.#page?.querySelector(`#${CSS.escape(controls)}`)
		if (
			!(toast instanceof HTMLElement) ||
			!toast.classList.contains(CLASS_NAMES.bootstrap.components.toast.base)
		)
			return
		const incumbent = new VeneerRegistry(this.#document).component(
			createBootstrapToastPlugin(),
			toast,
		)
		const component = incumbent ?? createBootstrapToast(toast)
		if (incumbent === undefined) this.#toasts.add(component)
		component.show()
	}

	// Writes the dialog status sentence after the example dialog opens or closes.
	#report(event: Event): void {
		if (!(event.target instanceof Element) || event.target.id !== 'example-modal') return
		const status = this.#page?.querySelector('#dialog-status')
		if (status)
			status.textContent =
				event.type === BOOTSTRAP_MODAL_EVENTS.shown ? DIALOG_STATUS.open : DIALOG_STATUS.close
	}

	// A Color mode button hands its choice to the engine and keeps the pack, and the pack button
	// toggles data-vn-theme and keeps the mode. Each choice is remembered under its own key.
	#select(target: EventTarget | null): void {
		const banner = this.#banner
		if (banner === undefined || !(target instanceof Element) || !banner.contains(target)) return
		const button = target.closest('button')
		if (button === null) return
		const choice = VENEER_MODE_CHOICES.find((candidate) => candidate === button.value)
		if (choice !== undefined) {
			this.#mode?.select(choice)
			return
		}
		const pressed = resolvePack(button.value)
		if (pressed === undefined) return
		const realm = this.#document.defaultView
		const applied = this.#document.documentElement.getAttribute(ATTRIBUTE_NAMES.veneer.theme)
		const pack = resolvePack(applied) === pressed ? undefined : pressed
		const remembered = this.#remember(() => {
			if (pack === undefined) realm?.localStorage.removeItem(PACK_STORAGE)
			else realm?.localStorage.setItem(PACK_STORAGE, pack)
		})
		this.#write(pack)
		this.#paint(remembered)
	}

	// The Color modes specimen runs its own engine, whose change event bubbles to the root, so only
	// the root's own change is the page's choice. A preference change keeps the choice, so it stores
	// nothing: an absent key already reads as `system`.
	#keep(event: CustomEvent<VeneerModeChange>): void {
		if (event.target !== this.#document.documentElement) return
		const { choice } = event.detail
		const kept = choice === (this.#recall(THEME_STORAGE) ?? 'system')
		this.#paint(
			kept ||
				this.#remember(() =>
					this.#document.defaultView?.localStorage.setItem(THEME_STORAGE, choice),
				),
		)
	}

	// Runs a storage write and answers whether storage took it; a refusal leaves the choice unremembered.
	#remember(save: () => void): boolean {
		try {
			save()
			return true
		} catch {
			return false
		}
	}

	// Reads one stored choice, or null when none is stored or storage refuses the read.
	#recall(key: string): string | null {
		try {
			return this.#document.defaultView?.localStorage.getItem(key) ?? null
		} catch {
			return null
		}
	}

	// Reads the destination id a hash names; a malformed hash names the missing screen.
	#decode(hash: string): string {
		try {
			return decodeURIComponent(hash.slice(1)) || 'overview'
		} catch {
			return 'missing'
		}
	}

	#write(pack: Pack | undefined): void {
		const root = this.#document.documentElement
		if (pack === undefined) root.removeAttribute(ATTRIBUTE_NAMES.veneer.theme)
		else root.setAttribute(ATTRIBUTE_NAMES.veneer.theme, pack)
	}

	// Presses the choices in force and names the look they resolve to. Only a toggle wears the outline
	// variant of the mode; every other header button wears the neutral `btn-body` in both.
	#paint(remembered: boolean): void {
		const banner = this.#banner
		const engine = this.#mode
		if (banner === undefined || engine === undefined) return
		const { choice, mode } = engine
		const pack = resolvePack(
			this.#document.documentElement.getAttribute(ATTRIBUTE_NAMES.veneer.theme),
		)
		for (const button of banner.querySelectorAll<HTMLButtonElement>('button[value]')) {
			const pressed = button.value === choice || button.value === pack
			button.classList.toggle('btn-outline-dark', mode === 'light')
			button.classList.toggle('btn-outline-light', mode === 'dark')
			button.classList.toggle('active', pressed)
			button.setAttribute('aria-pressed', String(pressed))
		}
		const status = banner.querySelector('[role="status"]')
		if (status !== null)
			status.textContent = remembered
				? describeState(mode, pack)
				: `${describeState(mode, pack)}. This browser could not remember the choice.`
	}
}
