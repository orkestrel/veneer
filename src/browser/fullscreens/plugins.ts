import type { PluginInterface } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { buildPlugin } from '../helpers.js'
import { Fullscreen } from './Fullscreen.js'
import { FULLSCREEN_EVENTS } from './constants.js'

/**
 * Creates the fullscreen plugin without registering components or listeners.
 * @remarks
 * Routes a --fullscreen button through commandForElement, preserves its native command event,
 * and discovers every bound button in the host document after each change.
 * @returns The frozen fullscreen plugin.
 * @example
 * createFullscreenPlugin()
 */
export function createFullscreenPlugin(): PluginInterface<Fullscreen> {
	return buildPlugin<Fullscreen>({
		name: 'fullscreen',
		is: (value): value is Fullscreen => isInstance(value, Fullscreen),
		create: (element, context) => new Fullscreen(element, context),
		routes: [
			{
				event: 'click',
				selector: 'button[command="--fullscreen"][commandfor]',
				hosts: (trigger) => {
					const host = trigger instanceof HTMLButtonElement ? trigger.commandForElement : null
					return host instanceof HTMLElement ? [host] : []
				},
				execute: (component) => {
					void component.toggle()
				},
			},
		],
		clear: {
			events: [FULLSCREEN_EVENTS.change],
			execute: (event, context) => {
				const host = event.target
				if (!(host instanceof HTMLElement)) return
				const component = context.component(host)
				if (component === undefined) return
				for (const button of host.ownerDocument.querySelectorAll(
					'button[command="--fullscreen"][commandfor]',
				)) {
					if (button instanceof HTMLButtonElement && button.commandForElement === host)
						button.setAttribute('aria-pressed', String(component.active))
				}
			},
		},
	})
}
