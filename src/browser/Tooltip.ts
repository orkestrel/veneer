import type { EngineScopeInterface, TooltipInterface, TooltipOptions } from './types.js'
import { Tip } from './Tip.js'

/** Owns a tooltip's title, generated panel, hover and focus triggers, and cancellable visibility. */
export class Tooltip extends Tip implements TooltipInterface {
	/** Selects the tooltip profile for a registered tip lifetime.
	 * @param element - Tooltip trigger.
	 * @param owner - Registry owning this lifetime.
	 * @param options - Explicit tooltip leaves and hooks.
	 */
	constructor(element: HTMLElement, owner: EngineScopeInterface, options: TooltipOptions = {}) {
		super(element, owner, options, 'tooltip')
	}
}
