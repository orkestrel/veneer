import type { PluginInterface } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { buildPlugin } from '../helpers.js'
import { Copier } from './Copier.js'

/**
 * Creates the copy plugin without registering components or listeners.
 * @remarks
 * Routes the click of a `--copy` button to the element its `commandfor` attribute names, so a host
 * that receives any other command gains no copier; the browser still dispatches the native
 * `command` event on the host for the page's own listeners.
 * @returns The frozen copy plugin.
 * @example
 * createCopierPlugin()
 */
export function createCopierPlugin(): PluginInterface<Copier> {
	return buildPlugin<Copier>({
		name: 'copier',
		is: (value): value is Copier => isInstance(value, Copier),
		create: (element, context) => new Copier(element, context),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--copy"][commandfor]',
				hosts: (trigger) => {
					const host = trigger instanceof HTMLButtonElement ? trigger.commandForElement : null
					return host instanceof HTMLElement ? [host] : []
				},
				execute: (component) => {
					void component.copy()
				},
			},
		],
	})
}
