import type { PluginInterface } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { buildPlugin } from '../helpers.js'
import { Time } from './Time.js'

/**
 * Creates the relative-time plugin without registering components or listeners.
 * @returns The frozen relative-time plugin.
 * @example
 * createTimePlugin()
 */
export function createTimePlugin(): PluginInterface<Time> {
	return buildPlugin<Time>({
		name: 'time',
		is: (value): value is Time => isInstance(value, Time),
		create: (element, context) => new Time(element, context),
		boot: { selector: 'time[data-vn-time]' },
	})
}
