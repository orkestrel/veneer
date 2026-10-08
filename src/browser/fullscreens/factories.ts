import type { FullscreenInterface, FullscreenOptions } from './types.js'
import { Registry } from '../Registry.js'
import { Fullscreen } from './Fullscreen.js'
import { FULLSCREEN_DEFAULTS } from './constants.js'
import { createFullscreenPlugin } from './plugins.js'

/**
 * Creates or returns the registered fullscreen controller for a host.
 * @param element - Fullscreen host.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live fullscreen controller.
 * @example
 * const fullscreen = createFullscreen(document.createElement('section'))
 * fullscreen.active // false
 */
export function createFullscreen(
	element: HTMLElement,
	options: FullscreenOptions = FULLSCREEN_DEFAULTS,
): FullscreenInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createFullscreenPlugin(),
		element,
		options,
		(context) => new Fullscreen(element, context, options),
	)
}
