import type { SorterInterface, SorterOptions } from './types.js'
import { Registry } from '../Registry.js'
import { Sorter } from './Sorter.js'
import { SORTER_DEFAULTS } from './constants.js'
import { createSorterPlugin } from './plugins.js'

/**
 * Creates or returns the registered column sorting controller for a table.
 * @param element - Table whose direct rows supply the document.
 * @param options - Initial hooks and table error reporting.
 * @returns The table's live column sorting controller.
 * @throws Thrown when the host structure or the table package refuses the document.
 * @example
 * const sorter = createSorter(table)
 * sorter.sort(0, 'ascending')
 */
export function createSorter(
	element: HTMLTableElement,
	options: SorterOptions = SORTER_DEFAULTS,
): SorterInterface {
	const registry = new Registry(element.ownerDocument)
	return registry.settle(
		createSorterPlugin(),
		element,
		options,
		(context) => new Sorter(element, context, options),
	)
}
