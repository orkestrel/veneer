import type {
	BootstrapPopoverInterface,
	BootstrapPopoverOptions,
	ComponentContext,
	ComponentKey,
} from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { VeneerRegistry } from '../VeneerRegistry.js'
import { BootstrapTooltip } from './BootstrapTooltip.js'

/** Owns a popover: a tooltip with a header and a body, a click trigger, and an optional dialog role. */
export class BootstrapPopover extends BootstrapTooltip implements BootstrapPopoverInterface {
	static #key: ComponentKey<BootstrapPopoverInterface> = Object.freeze({
		name: 'popover',
		is: (value: unknown): value is BootstrapPopover => isInstance(value, BootstrapPopover),
	})

	/** Resolves the popover's options and binds the trigger and modal listeners.
	 * @param element - Trigger hosting the tip lifetime.
	 * @param context - Context for lookup and ownership of this kind.
	 * @param options - Explicit options overriding markup.
	 */
	constructor(
		element: HTMLElement,
		context: ComponentContext<BootstrapPopoverInterface>,
		options: BootstrapPopoverOptions = {},
	) {
		super(element, context, options, 'popover')
	}

	/**
	 * Returns the live component of a host.
	 * @param element - Host, or a selector of the global document.
	 * @returns The live component, or null when the host has none.
	 */
	static override getInstance(element: string | Element): BootstrapPopoverInterface | null {
		return VeneerRegistry.find(BootstrapPopover.#key, element) ?? null
	}

	/**
	 * Returns the live component of a host, and creates it when the host has none.
	 * @param element - Host, or a selector of the global document.
	 * @param config - Options of a created component; a live component keeps its own.
	 * @returns The live component.
	 * @throws Thrown when no HTML element matches: VeneerError with code COMPONENT_ELEMENT.
	 */
	static override getOrCreateInstance(
		element: string | Element,
		config: BootstrapPopoverOptions = {},
	): BootstrapPopoverInterface {
		return VeneerRegistry.resolve(
			BootstrapPopover.#key,
			element,
			config,
			(host, context) => new BootstrapPopover(host, context, config),
		)
	}
}
