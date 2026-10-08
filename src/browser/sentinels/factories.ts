import type { SentinelInterface, SentinelOptions } from './types.js'
import { Registry } from '../Registry.js'
import { Sentinel } from './Sentinel.js'
import { SENTINEL_DEFAULTS } from './constants.js'
import { createSentinelPlugin } from './plugins.js'

/**
 * Creates or returns the registered unsaved-changes controller for a form.
 * @param element - Form whose controls supply the baseline.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The form's live unsaved-changes controller.
 * @throws Thrown when the form package refuses the host's schema.
 * @example
 * const sentinel = createSentinel(document.createElement('form'))
 * sentinel.dirty // false
 */
export function createSentinel(
	element: HTMLFormElement,
	options: SentinelOptions = SENTINEL_DEFAULTS,
): SentinelInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createSentinelPlugin(),
		element,
		options,
		(context) => new Sentinel(element, context, options),
	)
}
