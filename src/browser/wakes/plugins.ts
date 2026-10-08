import type { PluginInterface } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { buildPlugin } from '../helpers.js'
import { isBrowserElement } from '../validators.js'
import { Wake } from './Wake.js'
import { WAKE_EVENTS } from './constants.js'

/**
 * Creates the screen wake lock plugin without registering components or listeners.
 * @remarks
 * Routes --wake clicks through commandForElement and preserves native command delivery.
 * @returns The frozen screen wake lock plugin.
 * @example
 * createWakePlugin()
 */
export function createWakePlugin(): PluginInterface<Wake> {
	return buildPlugin<Wake>({
		name: 'wake',
		is: (value): value is Wake => isInstance(value, Wake),
		create: (element, context) => new Wake(element, context),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--wake"][commandfor]',
				hosts: (trigger) => {
					if (!isBrowserElement(trigger)) return []
					const realm = trigger.ownerDocument.defaultView ?? window
					const host = trigger instanceof realm.HTMLButtonElement ? trigger.commandForElement : null
					return isBrowserElement(host) ? [host] : []
				},
				execute: (component) => {
					void component.toggle()
				},
			},
		],
		clear: {
			events: [WAKE_EVENTS.change, WAKE_EVENTS.error],
			execute: (event, context) => {
				const host = event.target
				if (!isBrowserElement(host)) return
				const component = context.component(host)
				if (component === undefined) return
				const realm = host.ownerDocument.defaultView ?? window
				for (const button of host.ownerDocument.querySelectorAll(
					'button[command="--wake"][commandfor]',
				)) {
					if (button instanceof realm.HTMLButtonElement && button.commandForElement === host)
						button.setAttribute('aria-pressed', String(component.pressed))
				}
			},
		},
	})
}
