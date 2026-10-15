import { isInstance } from '@orkestrel/contract'
import { buildPlugin } from '@src/browser'
import type { PluginInterface } from '@src/browser'
import { Remote } from './Remote.js'

/** Creates the remote-suggestion specimen's source plugin.
 * @returns The plugin booting the marked specimen.
 * @example
 * ```ts
 * const plugin = createRemotePlugin()
 * ```
 */
export function createRemotePlugin(): PluginInterface<Remote> {
	return buildPlugin({
		name: 'remote',
		is: (value): value is Remote => isInstance(value, Remote),
		create: (element, context) => new Remote(element, context),
		boot: { selector: '[data-remote-suggestions]' },
	})
}
