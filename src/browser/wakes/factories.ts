import type { WakeInterface, WakeOptions } from './types.js'
import { Registry } from '../Registry.js'
import { Wake } from './Wake.js'
import { WAKE_DEFAULTS } from './constants.js'
import { createWakePlugin } from './plugins.js'

/**
 * Creates or returns the registered screen wake lock controller for a host.
 * @param element - Wake host.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live screen wake lock controller.
 * @example
 * const wake = createWake(document.createElement('section'))
 * wake.active // false
 */
export function createWake(
	element: HTMLElement,
	options: WakeOptions = WAKE_DEFAULTS,
): WakeInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createWakePlugin(),
		element,
		options,
		(context) => new Wake(element, context, options),
	)
}
