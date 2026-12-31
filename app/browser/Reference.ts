import {
	Alerts,
	Apps,
	Badge,
	Blocks,
	ButtonStates,
	Buttons,
	Calendar,
	Cards,
	Cart,
	Charts,
	Choices,
	Clock,
	ColorModes,
	CommandPalette,
	Conversation,
	Entry,
	Events,
	Fields,
	FileDrop,
	Floater,
	FlushControls,
	FormState,
	Fullscreen,
	InputGroup,
	Layout,
	ListGroup,
	LogTail,
	Media,
	Menus,
	Modals,
	Navbar,
	Navs,
	Offers,
	Options,
	Passwords,
	Pictures,
	Placeholders,
	Planner,
	Player,
	Popovers,
	Print,
	Progress,
	Questionnaire,
	Ranges,
	RelativeTimes,
	RichText,
	Rove,
	ScreenLock,
	Scrollspy,
	Search,
	Sortable,
	Spinners,
	Splitter,
	Tables,
	Timeline,
	ToastQueue,
	Toasts,
	Tooltips,
	Tree,
	Typography,
	Wizard,
	createRemotePlugin,
} from './sections/index.js'
import type { Owner } from './types.js'
import type { BootstrapCarouselInterface, PluginInterface } from '@src/browser'
import { createHTML, renderHTML } from '@orkestrel/html'
import { MARKDOWN_ATTRIBUTES, MARKDOWN_ELEMENTS } from '@orkestrel/markdown'
import {
	createVeneer,
	createVeneerConfirmPlugin,
	createVeneerAutocompletePlugin,
	createVeneerComboboxPlugin,
	createVeneerTaggerPlugin,
	createVeneerWakePlugin,
	createBootstrapPlugins,
	createBootstrapTooltipPlugin,
	createBootstrapPopoverPlugin,
	createVeneerCopierPlugin,
	createVeneerDragPlugin,
	createVeneerFloaterPlugin,
	createVeneerFollowPlugin,
	createVeneerToasterPlugin,
	createVeneerFullscreenPlugin,
	createVeneerPalettePlugin,
	createVeneerMenuPlugin,
	createVeneerClockPlugin,
	createVeneerTimePlugin,
	createVeneerTimerPlugin,
	createVeneerPasswordPlugin,
	createVeneerCalendarPlugin,
	createVeneerWizardPlugin,
	createVeneerPlayerPlugin,
	createVeneerPopoutPlugin,
	createVeneerRovePlugin,
	createVeneerOverflowPlugin,
	createVeneerEditorPlugin,
	createVeneerResizerPlugin,
	BOOTSTRAP_ALERT_EVENTS,
	VeneerRegistry,
	createBootstrapCarouselPlugin,
	createBootstrapScrollspyPlugin,
	createVeneerTreePlugin,
	createVeneerAttachPlugin,
	createVeneerIntakePlugin,
	createVeneerIntervalPlugin,
	createVeneerSplitterPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES, CLASS_NAMES, TOKEN_NAMES } from '@src/core'
import { FRAGMENTS, OWNERSHIP, SECTIONS, SPECIMEN_HOSTS } from './constants.js'
import { createScreen } from './factories.js'
import { Playground } from './Playground.js'
import {
	buildElement,
	collectFamilies,
	collectNames,
	describeColor,
	inferSection,
	scanFragments,
} from './helpers.js'

/** Composes the reference specimens through their production controllers, each screen from its first visit. */
export class Reference {
	static readonly #tokens = [
		'[data-resize-offset] { --vn-svh-offset: 80svh; --vn-svh-min: 8rem; }',
		'[data-tokens-progress-instant] { --vn-progress-transition: none; }',
	].join('\n')
	static readonly #types = Object.freeze({
		Alerts,
		Apps,
		Badge,
		Blocks,
		ButtonStates,
		Buttons,
		Calendar,
		Cards,
		Cart,
		Charts,
		Choices,
		Clock,
		ColorModes,
		CommandPalette,
		Conversation,
		Entry,
		Events,
		Fields,
		FileDrop,
		Floater,
		FlushControls,
		FormState,
		Fullscreen,
		InputGroup,
		Layout,
		ListGroup,
		LogTail,
		Media,
		Menus,
		Modals,
		Navbar,
		Navs,
		Offers,
		Options,
		Passwords,
		Pictures,
		Placeholders,
		Planner,
		Player,
		Popovers,
		Print,
		Progress,
		Questionnaire,
		Ranges,
		RelativeTimes,
		RichText,
		Rove,
		ScreenLock,
		Scrollspy,
		Search,
		Sortable,
		Spinners,
		Splitter,
		Tables,
		Timeline,
		ToastQueue,
		Toasts,
		Tooltips,
		Tree,
		Typography,
		Wizard,
	})
	readonly #lifetime = new AbortController()
	readonly #root: HTMLElement
	readonly #carousels = new Set<BootstrapCarouselInterface>()
	readonly #absent = new WeakMap<HTMLElement, string>()
	readonly #plugins: readonly PluginInterface[] = [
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
		createVeneerFloaterPlugin(),
		createVeneerFollowPlugin(),
		createVeneerToasterPlugin(),
		createVeneerFullscreenPlugin(),
		createVeneerTimePlugin(),
		createVeneerClockPlugin(),
		createVeneerTimerPlugin(),
		createVeneerPasswordPlugin(),
		createVeneerCalendarPlugin(),
		createVeneerWizardPlugin(),
		createVeneerPlayerPlugin(),
		createVeneerPopoutPlugin(),
		createVeneerRovePlugin(),
		createVeneerOverflowPlugin(),
		createVeneerEditorPlugin({
			sanitize: (html) =>
				renderHTML(
					createHTML(html).sanitize({
						elements: MARKDOWN_ELEMENTS,
						attributes: MARKDOWN_ATTRIBUTES,
					}).document,
				),
		}),
		createVeneerWakePlugin(),
		createVeneerTreePlugin(),
		createVeneerSplitterPlugin(),
		createVeneerIntakePlugin(),
		createVeneerIntervalPlugin(),
		createVeneerAttachPlugin(),
	]
	// The page creates these two by itself, with words of its own, so its scopes leave them out.
	readonly #playground = new Playground({
		plugins: [...this.#plugins, createVeneerConfirmPlugin(), createVeneerResizerPlugin()],
	})
	// Holds each screen that stands empty until `mount` fills it, under the id of its section.
	readonly #screens: ReadonlyMap<string, HTMLElement>
	// The first call of `mount` that needs one of these builds it, so an opening page pays for neither.
	#families: ReadonlyMap<Owner, readonly string[]> | undefined
	#index: ReadonlyMap<string, string> | undefined

	/** Binds the reference within its owned page scope and leaves each empty screen to `mount`.
	 * @param root - The mounted showcase page.
	 */
	constructor(root: HTMLElement) {
		this.#root = root
		const { signal } = this.#lifetime
		const document = root.ownerDocument
		const Sheet = document.defaultView?.CSSStyleSheet ?? CSSStyleSheet
		const sheet = new Sheet()
		sheet.replaceSync(Reference.#tokens)
		document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
		signal.addEventListener(
			'abort',
			() => {
				document.adoptedStyleSheets = document.adoptedStyleSheets.filter((entry) => entry !== sheet)
			},
			{ once: true },
		)
		this.#screens = new Map(
			Array.from(
				root.querySelectorAll<HTMLElement>('[data-workbench-screen]:empty'),
				(screen): [string, HTMLElement] => [screen.dataset.workbenchScreen ?? '', screen],
			),
		)
		// A color mode or a pack changes what every reading resolves, so each change rereads them.
		const modes = new MutationObserver(() => this.#read(root))
		modes.observe(root.ownerDocument.documentElement, {
			attributes: true,
			attributeFilter: ['data-bs-theme', ATTRIBUTE_NAMES.veneer.theme],
		})
		signal.addEventListener('abort', () => modes.disconnect(), { once: true })
		// The engine writes no focus when an alert leaves, so the figure takes the focus that the alert held.
		root.addEventListener(
			BOOTSTRAP_ALERT_EVENTS.close,
			({ defaultPrevented, target }) => {
				if (defaultPrevented || !(target instanceof HTMLElement)) return
				if (target.contains(root.ownerDocument.activeElement))
					target.closest('figure')?.focus({ preventScroll: true })
			},
			{ signal },
		)
		this.#start(root, signal)
		window.addEventListener(
			'pagehide',
			(event) => {
				if (!event.persisted) this.#lifetime.abort()
			},
			{ signal },
		)
	}

	/** Fills the empty screen that holds an id and starts its specimens, in one synchronous step.
	 * @remarks
	 * A filled screen stays until `destroy`, so it keeps its state through every later departure.
	 * @param id - The id of a section, or of any element of its screen.
	 * @returns True if the call filled a screen; false when the id stands in the page already, when no
	 * section holds it, or after teardown.
	 * @throws What a specimen throws while it starts. The screen is empty again, so a later call tries anew.
	 */
	mount(id: string): boolean {
		if (this.#lifetime.signal.aborted) return false
		if (this.#root.querySelector(`#${CSS.escape(id)}`) !== null) return false
		const section =
			SECTIONS.find((entry) => entry.id === id) ??
			inferSection(id, (this.#index ??= scanFragments(FRAGMENTS)), SECTIONS)
		const screen = this.#screens.get(section?.id ?? '')
		if (section === undefined || screen === undefined || screen.hasChildNodes()) return false
		// The reference shows Veneer's own utilities beside Bootstrap's classes; Veneer's component
		// names repeat Bootstrap names the Bootstrap registry already routes.
		this.#families ??= collectFamilies(
			[...collectNames(CLASS_NAMES.bootstrap), ...collectNames(CLASS_NAMES.veneer.utilities)],
			OWNERSHIP,
		)
		const lifetime = new AbortController()
		try {
			screen.append(createScreen(screen.ownerDocument, section, this.#families))
			this.#start(screen, lifetime.signal)
		} catch (error) {
			lifetime.abort()
			screen.replaceChildren()
			throw error
		}
		this.#lifetime.signal.addEventListener('abort', () => lifetime.abort(), { once: true })
		return true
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
			if (carousel !== undefined && this.#carousels.delete(carousel)) carousel.cycle()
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
			if (wake !== undefined && (wake.active || wake.requested)) {
				await wake.release()
				const toggle = element.querySelector<HTMLInputElement>('#dispatch-screen-lock')
				if (toggle !== null) toggle.checked = wake.requested
				if (wake.active || wake.requested) return false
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
			if (carousel?.isCycling()) {
				this.#carousels.add(carousel)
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
			if (wake !== undefined && (wake.active || wake.requested)) void wake.release()
		}
		this.#playground.destroy()
		this.#lifetime.abort()
		this.#carousels.clear()
	}

	// Starts the readings, the scope, and the specimens of the page or of one screen. The signal ends
	// the specimens first and the scope after them.
	#start(root: HTMLElement, signal: AbortSignal): void {
		for (const section of root.querySelectorAll<HTMLElement>('#tokens')) this.#catalog(section)
		this.#read(root)
		// The boundary reading follows a check.
		for (const section of root.querySelectorAll<HTMLElement>('#contrast'))
			section.addEventListener('change', () => this.#read(section), { signal })
		for (const button of root.querySelectorAll<HTMLElement>('[data-tokens-progress-move]')) {
			const figure = button.closest('figure')
			if (figure === null) continue
			button.addEventListener(
				'click',
				() => {
					const bars = [...figure.querySelectorAll<HTMLElement>('.progress-bar[data-vn-share]')]
					const next = bars[0]?.dataset.vnShare === '75' ? '25' : '75'
					for (const bar of bars) {
						bar.dataset.vnShare = next
						bar.parentElement?.setAttribute('aria-valuenow', next)
					}
				},
				{ signal },
			)
		}
		const scope = createVeneer(root, { plugins: this.#plugins })
		try {
			for (const [name, selector] of SPECIMEN_HOSTS)
				for (const host of root.querySelectorAll<HTMLElement>(selector)) {
					const specimen = new Reference.#types[name](host)
					signal.addEventListener('abort', () => specimen.destroy(), { once: true })
				}
		} finally {
			signal.addEventListener('abort', () => scope.destroy(), { once: true })
		}
		const registry = new VeneerRegistry(root.ownerDocument)
		for (const element of root.querySelectorAll<HTMLElement>('.carousel')) {
			const carousel = registry.component(createBootstrapCarouselPlugin(), element)
			if (carousel?.isCycling() && element.closest('[hidden]') !== null) {
				this.#carousels.add(carousel)
				carousel.pause()
			}
		}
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
				const readout = buildElement(document, 'code', 'text-break', 'Not resolved on this page')
				readout.dataset.workbenchRead = name
				if (rule !== undefined) readout.dataset.workbenchProbe = rule.selectorText
				const resolved = buildElement(document, 'td')
				resolved.append(readout)
				row.append(token, value, resolved)
				body.append(row)
			}
		}
	}

	// Records the first rule that gives each Veneer token a value, through every layer and condition.
	// A rule that clears a token to `initial` resolves to nothing, so the search passes it.
	#declare(rules: CSSRuleList, declared: Map<string, CSSStyleRule>): void {
		for (const rule of rules) {
			// A pseudo-element rule matches no element a readout could resolve on.
			if (rule instanceof CSSStyleRule && !rule.selectorText.includes('::'))
				for (const property of rule.style)
					if (
						property.startsWith('--vn-') &&
						!declared.has(property) &&
						rule.style.getPropertyValue(property).trim() !== 'initial'
					)
						declared.set(property, rule)
			if (rule instanceof CSSGroupingRule) this.#declare(rule.cssRules, declared)
		}
	}

	// Writes each readout's resolved value: the property named by `data-workbench-read` on the first
	// element `data-workbench-probe` matches in the readout's section, on the root element, or in the
	// page outside every other screen that `mount` fills, or on the readout itself. So a readout holds
	// one value whichever screens stand filled. A color prints as hex, and a readout with no value keeps
	// the text it was authored with.
	#read(scope: ParentNode): void {
		const document = this.#root.ownerDocument
		for (const readout of scope.querySelectorAll<HTMLElement>('[data-workbench-read]')) {
			const absent = this.#absent.get(readout) ?? readout.textContent
			this.#absent.set(readout, absent)
			const selector = readout.dataset.workbenchProbe
			const screen = readout.closest('[data-workbench-screen]')
			const probe =
				selector === undefined
					? readout
					: (readout.closest('section')?.querySelector(selector) ??
						(document.documentElement.matches(selector)
							? document.documentElement
							: [...this.#root.querySelectorAll(selector)].find((element) => {
									const holder = element.closest<HTMLElement>('[data-workbench-screen]')
									const name = holder?.dataset.workbenchScreen ?? ''
									return holder === screen || !this.#screens.has(name)
								})))
			const value =
				probe === undefined
					? ''
					: getComputedStyle(probe)
							.getPropertyValue(readout.dataset.workbenchRead ?? '')
							.trim()
			readout.textContent = value === '' ? absent : describeColor(value)
		}
	}
}
