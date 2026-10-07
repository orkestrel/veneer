import type { CopierInterface, CopierOptions } from './types.js'
import { Registry } from '../Registry.js'
import { Copier } from './Copier.js'
import { COPIER_DEFAULTS } from './constants.js'
import { createCopierPlugin } from './plugins.js'

/**
 * Creates or returns the registered copy controller for a text host.
 * @param element - Host whose value or trimmed text is copied.
 * @param options - Initial hooks, applied when configuring the lifetime.
 * @returns The host's live copy controller.
 * @example
 * const copier = createCopier(document.createElement('pre'))
 * await copier.copy()
 */
export function createCopier(
	element: HTMLElement,
	options: CopierOptions = COPIER_DEFAULTS,
): CopierInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createCopierPlugin(),
		element,
		options,
		(context) => new Copier(element, context, options),
	)
}
