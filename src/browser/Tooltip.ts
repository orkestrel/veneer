import type { EngineRegistryInterface, TooltipInterface, TooltipOptions } from './types.js'
import { Engine } from './Engine.js'
import { Tip } from './Tip.js'

/** Owns a tooltip's title, generated panel, hover and focus triggers, and cancellable visibility. */
export class Tooltip extends Tip implements TooltipInterface {
	/** Selects the tooltip profile for a registered tip lifetime.
	 * @param element - Tooltip trigger.
	 * @param owner - Registry owning this lifetime.
	 * @param options - Explicit tooltip leaves and hooks.
	 */
	constructor(element: HTMLElement, owner: EngineRegistryInterface, options: TooltipOptions = {}) {
		super(element, owner, options, 'tooltip')
	}
	static {
		Engine.install('tooltip', {
			create: (element, owner) => new Tooltip(element, owner),
			dispatch: () => {},
		})
	}
}
