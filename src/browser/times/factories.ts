import type { TimeInterface, TimeOptions } from './types.js'
import { Registry } from '../Registry.js'
import { Time } from './Time.js'
import { TIME_DEFAULTS } from './constants.js'
import { createTimePlugin } from './plugins.js'

/**
 * Creates or returns the registered relative-time controller for a host.
 * @param element - Time host carrying an ISO datetime attribute.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live relative-time controller.
 * @example
 * const time = createTime(document.createElement('time'))
 * time.destroy()
 */
export function createTime(
	element: HTMLElement,
	options: TimeOptions = TIME_DEFAULTS,
): TimeInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createTimePlugin(),
		element,
		options,
		(context) => new Time(element, context, options),
	)
}
