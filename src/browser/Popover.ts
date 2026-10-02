import type { EngineScopeInterface, PopoverInterface, PopoverOptions } from './types.js'
import { Tip } from './Tip.js'

/** Owns a popover's header, body, generated panel, click trigger, and cancellable visibility. */
export class Popover extends Tip implements PopoverInterface {
	/** Selects the popover profile for a registered tip lifetime.
	 * @param element - Popover trigger.
	 * @param owner - Registry owning this lifetime.
	 * @param options - Explicit popover leaves and hooks.
	 */
	constructor(element: HTMLElement, owner: EngineScopeInterface, options: PopoverOptions = {}) {
		super(element, owner, options, 'popover')
	}
}
