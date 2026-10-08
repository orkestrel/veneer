import type { PluginBootInterface, PluginInterface } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { isTableError } from '@orkestrel/table'
import { isVeneerError, VeneerError } from '../../core/errors.js'
import { buildPlugin } from '../helpers.js'
import { isBrowserElement } from '../validators.js'
import { Sorter } from './Sorter.js'

/**
 * Creates the column sorting plugin without registering components or listeners.
 * @returns The frozen column sorting plugin.
 * @example
 * createSorterPlugin()
 */
export function createSorterPlugin(): PluginInterface<Sorter> {
	const plugin = buildPlugin<Sorter>({
		name: 'sorter',
		is: (value): value is Sorter => isInstance(value, Sorter),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLTableElement))
				throw new VeneerError('REGISTRY_COMPONENT', 'The sorter host must be a table')
			return new Sorter(element, context)
		},
	})
	const boot = Object.freeze<PluginBootInterface>({
		selector: 'table.table[data-vn-sort]',
		execute: (interaction) => {
			if (interaction.signal?.aborted || !isBrowserElement(interaction.trigger)) return
			try {
				if (interaction.registry.component(plugin, interaction.trigger) === undefined)
					plugin.create(interaction.trigger, interaction.registry)
			} catch (error) {
				if (!isTableError(error) && !(isVeneerError(error) && error.code === 'REGISTRY_COMPONENT'))
					throw error
			}
		},
	})
	return Object.freeze({
		...plugin,
		boot,
		routes: Object.freeze([
			Object.freeze({ event: 'click', selector: boot.selector, execute: boot.execute }),
		]),
	})
}
