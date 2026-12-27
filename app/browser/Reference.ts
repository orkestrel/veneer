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
	Planning,
	Player,
	Popovers,
	Print,
	Progress,
	Questionnaire,
	Ranges,
	RelativeTimes,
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
import type { BootstrapCarouselInterface } from '@src/browser'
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
	createVeneerFollowPlugin,
	createVeneerToasterPlugin,
	createVeneerFullscreenPlugin,
	createVeneerPalettePlugin,
	createVeneerMenuPlugin,
	createVeneerTimePlugin,
	createVeneerTimerPlugin,
	createVeneerPasswordPlugin,
	createVeneerCalendarPlugin,
	createVeneerWizardPlugin,
	createVeneerPlayerPlugin,
	createVeneerPopoutPlugin,
	createVeneerRovePlugin,
	createVeneerOverflowPlugin,
	createVeneerResizerPlugin,
	BOOTSTRAP_ALERT_EVENTS,
	VeneerRegistry,
	createBootstrapCarouselPlugin,
	createBootstrapScrollspyPlugin,
	createVeneerTreePlugin,
	createVeneerAttachPlugin,
	createVeneerIntakePlugin,
	createVeneerSplitterPlugin,
} from '@src/browser'
import { ATTRIBUTE_NAMES, TOKEN_NAMES } from '@src/core'
import { SPECIMEN_HOSTS } from './constants.js'
import { Playground } from './Playground.js'
import { buildElement, collectNames, describeColor } from './helpers.js'

/** Composes the retained reference specimens through their production controllers. */
export class Reference {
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
		Planning,
		Player,
		Popovers,
		Print,
		Progress,
		Questionnaire,
		Ranges,
		RelativeTimes,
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
	readonly #cycling = new Set<BootstrapCarouselInterface>()
	readonly #absent = new WeakMap<HTMLElement, string>()
	readonly #playground: Playground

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
			createVeneerTreePlugin(),
			createVeneerSplitterPlugin(),
			createVeneerIntakePlugin(),
			createVeneerAttachPlugin(),
		]
		createVeneer(root, { plugins })
		// The page creates these two by itself, with words of its own, so its scope leaves them out.
		this.#playground = new Playground({
			plugins: [...plugins, createVeneerConfirmPlugin(), createVeneerResizerPlugin()],
		})
		for (const [name, selector] of SPECIMEN_HOSTS)
			for (const host of root.querySelectorAll<HTMLElement>(selector)) {
				const specimen = new Reference.#types[name](host)
				lifetime.signal.addEventListener('abort', () => specimen.destroy(), { once: true })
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
