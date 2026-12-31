import type {
	BootstrapMode,
	ComponentContext,
	VeneerHoldInterface,
	VeneerModeChoice,
	VeneerModeInterface,
	VeneerModeOptions,
	VeneerModeEventMap,
} from './types.js'
import {
	attempt,
	optionalOption,
	resolveOptions,
	pickDefined,
	defaultOption,
	literalOf,
} from '@orkestrel/contract'
import { VENEER_MODE_CHOICES, VENEER_MODE_DEFAULTS, VENEER_MODE_EVENTS } from './constants.js'
import {
	bindEventMap,
	collectCommandButtons,
	emitVeneerEvent,
	executeCleanup,
	projectPressed,
	buildVeneerError,
	readModeMarkup,
} from './helpers.js'
import { VeneerHold } from './VeneerHold.js'
import { isComponentHooks, isRealmCSSTransition } from './validators.js'

/**
 * Resolves a host's color mode from a choice and the system's preference and paints it as `data-bs-theme`.
 * @example
 * const mode = new VeneerMode(document.documentElement, context, { choice: 'dark' })
 * mode.mode // 'dark'
 */
export class VeneerMode implements VeneerModeInterface {
	#element: HTMLElement
	#context: ComponentContext<VeneerModeInterface>
	#lifetime = new AbortController()
	#unbind: (() => void) | undefined
	readonly #holds = new Map<HTMLButtonElement, VeneerHoldInterface>()
	#query: MediaQueryList
	#choice: VeneerModeChoice
	// Retains the resolved mode, which tells a preference change from a repeat.
	#mode: BootstrapMode
	// Holds the print mode from beforeprint to afterprint, when the host carries it in place of the resolved mode.
	#held: BootstrapMode | undefined
	#authored: string | undefined

	/**
	 * Registers a host and paints the mode its first choice resolves to before it returns.
	 * @param element - Host that carries the mode, such as the document element.
	 * @param context - Registry ownership for this component kind.
	 * @param options - First choice, print mode, and initial hooks; the choice overrides the host's `data-vn-mode`, and the print mode its `data-vn-mode-print`.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<VeneerModeInterface>,
		options: VeneerModeOptions = {},
	) {
		const resolved = resolveOptions(
			{ ...readModeMarkup(element), ...pickDefined(options) },
			{
				choice: defaultOption(literalOf(VENEER_MODE_CHOICES), VENEER_MODE_DEFAULTS.choice),
				print: optionalOption(literalOf('light', 'dark')),
				on: optionalOption(isComponentHooks<VeneerModeEventMap>),
			},
			{ refuse: (fault) => buildVeneerError(fault, 'VeneerMode', 'MODE_OPTIONS') },
		)
		const realm = element.ownerDocument.defaultView ?? window
		this.#element = element
		this.#context = context
		this.#query = realm.matchMedia('(prefers-color-scheme: dark)')
		this.#choice = resolved.choice
		this.#mode = this.#resolve(resolved.choice)
		this.#authored = element.getAttribute('data-bs-theme') ?? undefined
		context.own(this)
		try {
			this.#unbind = bindEventMap(element, VENEER_MODE_EVENTS, resolved.on, (fault) =>
				buildVeneerError(fault, 'VeneerMode', 'MODE_OPTIONS'),
			)
			this.#query.addEventListener('change', () => this.#follow(), {
				signal: this.#lifetime.signal,
			})
			if (resolved.print !== undefined) {
				realm.addEventListener('beforeprint', () => this.#hold(resolved.print), {
					signal: this.#lifetime.signal,
				})
				realm.addEventListener('afterprint', () => this.#hold(undefined), {
					signal: this.#lifetime.signal,
				})
			}
			this.#paint(this.#mode)
			if (!this.destroyed) this.#project()
		} catch (error) {
			attempt(() => this.destroy())
			throw error
		}
	}

	/** Returns the host that carries the mode. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Returns the choice in force. */
	get choice(): VeneerModeChoice {
		return this.#choice
	}

	/** Returns the mode the choice resolves to, which the host carries in `data-bs-theme` outside a print. */
	get mode(): BootstrapMode {
		return this.#mode
	}

	/**
	 * Takes a choice and paints the mode it resolves to; returns true if the choice changed.
	 * @remarks Each write of `data-bs-theme` that changes the mode ends transitions it starts in the host's tree so controls paint at once. The change notification precedes the return, and the engine stores nothing. While a page with a print mode prints, the paint waits for `afterprint`.
	 * @param choice - A Bootstrap mode, or `system` to follow the system's preference.
	 * @returns True if the choice changed; false when the choice is already in force or teardown ran.
	 */
	select(choice: VeneerModeChoice): boolean {
		if (this.destroyed || choice === this.#choice) return false
		this.#change(choice)
		return true
	}

	/**
	 * Projects the choice in force onto each `--mode` button that the page added since, and reports no change.
	 * @remarks A teardown before the call leaves the buttons alone.
	 */
	refresh(): void {
		if (!this.destroyed) this.#project()
	}

	/** Stops following the preference, restores projected `--mode` buttons and the authored `data-bs-theme` while the host carries the engine's last write, and releases registry ownership last. */
	destroy(): void {
		if (this.destroyed) return
		executeCleanup([
			() => this.#lifetime.abort(),
			() => this.#unbind?.(),
			() => {
				const holds = [...this.#holds.values()]
				this.#holds.clear()
				for (const hold of holds) hold.release()
			},
			() => {
				if (this.#element.getAttribute('data-bs-theme') === (this.#held ?? this.#mode)) {
					this.#paint(this.#authored)
				}
			},
			() => this.#context.release(this),
		])
	}

	#resolve(choice: VeneerModeChoice): BootstrapMode {
		if (choice !== 'system') return choice
		return this.#query.matches ? 'dark' : 'light'
	}

	#follow(): void {
		if (this.#resolve(this.#choice) !== this.#mode) this.#change(this.#choice)
	}

	#hold(print: BootstrapMode | undefined): void {
		this.#held = print
		this.#paint(print ?? this.#mode)
	}

	#change(choice: VeneerModeChoice): void {
		const mode = this.#resolve(choice)
		this.#choice = choice
		this.#mode = mode
		if (this.#held === undefined) this.#paint(mode)
		// An attribute reaction can destroy the engine or take another choice, which reports itself.
		if (this.destroyed || this.#choice !== choice || this.#mode !== mode) return
		this.#project()
		if (this.destroyed || this.#choice !== choice || this.#mode !== mode) return
		emitVeneerEvent(this.#element, VENEER_MODE_EVENTS.change, { choice, mode }, false)
		if (!this.destroyed) this.#project()
	}

	#paint(mode: string | undefined): void {
		const current = this.#element.getAttribute('data-bs-theme') ?? undefined
		if (current === mode) return
		const prior = new Set(
			this.#element.getAnimations({ subtree: true }).filter(isRealmCSSTransition),
		)
		const owner = this.#element.ownerDocument
		const view = owner.defaultView
		const sheet = view === null ? undefined : new view.CSSStyleSheet()
		if (sheet !== undefined) {
			// Suppress transitions on file input buttons, which getAnimations does not expose.
			sheet.replaceSync('::file-selector-button { transition: none !important; }')
			owner.adoptedStyleSheets = [...owner.adoptedStyleSheets, sheet]
		}
		try {
			if (mode === undefined) this.#element.removeAttribute('data-bs-theme')
			else this.#element.setAttribute('data-bs-theme', mode)
			for (;;) {
				const started = this.#element
					.getAnimations({ subtree: true })
					.filter((animation) => isRealmCSSTransition(animation) && !prior.has(animation))
				if (started.length === 0) break
				for (const animation of started) animation.cancel()
			}
		} finally {
			if (sheet !== undefined) {
				owner.adoptedStyleSheets = owner.adoptedStyleSheets.filter((entry) => entry !== sheet)
			}
		}
	}

	#project(): void {
		const buttons = collectCommandButtons(this.#element, '--mode').filter((button) =>
			VENEER_MODE_CHOICES.some((candidate) => candidate === button.value),
		)
		const active = new Set(buttons)
		for (const [button, hold] of [...this.#holds]) {
			if (active.has(button)) continue
			this.#holds.delete(button)
			hold.release()
			if (this.#lifetime.signal.aborted) return
		}
		for (const button of buttons) {
			if (this.#lifetime.signal.aborted) return
			const hold = this.#holds.get(button) ?? new VeneerHold()
			this.#holds.set(button, hold)
			projectPressed([button], hold, () => button.value === this.#choice, this.#lifetime.signal)
		}
	}
}
