import type { PluginInterface, PluginRouteInput } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { buildPlugin } from '../helpers.js'
import { isBrowserElement } from '../validators.js'
import { Drag } from './Drag.js'

/**
 * Creates the sortable-list plugin without registering components or listeners.
 * @returns The frozen sortable-list plugin.
 * @example
 * createDragPlugin()
 */
export function createDragPlugin(): PluginInterface<Drag> {
	return buildPlugin<Drag>({
		name: 'drag',
		is: (value): value is Drag => isInstance(value, Drag),
		create: (element, context) => new Drag(element, context),
		boot: { selector: '[data-vn-drag]' },
		routes: [
			{
				event: 'click',
				selector: 'button[command][commandfor]',
				hosts: (trigger) => {
					const realm = trigger.ownerDocument.defaultView ?? window
					if (!(trigger instanceof realm.HTMLButtonElement)) return []
					const host = Reflect.has(trigger, 'commandForElement')
						? trigger.commandForElement
						: trigger.ownerDocument.getElementById(trigger.getAttribute('commandfor') ?? '')
					if (!(host instanceof realm.HTMLElement) || !host.matches('[data-vn-drag]')) return []
					// A transfer leaves the button naming the host the item left, so any host of the
					// named group that holds the button's item serves the command.
					const group = host.getAttribute('data-vn-drag')
					let item = trigger.parentElement
					while (item?.parentElement && !item.parentElement.matches('[data-vn-drag]'))
						item = item.parentElement
					const holder = item?.parentElement
					return group &&
						holder instanceof realm.HTMLElement &&
						holder.getAttribute('data-vn-drag') === group
						? [holder]
						: [host]
				},
				execute: (component, interaction) => {
					let item = interaction.trigger.parentElement
					while (item && item.parentElement !== component.element) item = item.parentElement
					if (interaction.event && isBrowserElement(item))
						component.receive(interaction.event, item)
				},
			},
			...[
				'pointerdown',
				'dragstart',
				'dragenter',
				'dragover',
				'dragleave',
				'drop',
				'dragend',
				'keydown',
			].map<PluginRouteInput<Drag>>((event) => ({
				event,
				selector: ['dragenter', 'dragover', 'dragleave', 'drop'].includes(event)
					? '[data-vn-drag], [data-vn-drag] > *'
					: '[data-vn-drag] > *',
				hosts: (trigger) => {
					const host = trigger.matches('[data-vn-drag]') ? trigger : trigger.parentElement
					return isBrowserElement(host) ? [host] : []
				},
				execute: (component, interaction) => {
					if (interaction.event)
						component.receive(
							interaction.event,
							isBrowserElement(interaction.trigger) ? interaction.trigger : component.element,
						)
				},
			})),
		],
		clear: {
			events: ['drop', 'dragend', 'keydown'],
			execute: (event, context) => {
				if (
					event.type === 'keydown' &&
					(!(event instanceof KeyboardEvent) || event.key !== 'Escape')
				)
					return
				const target = event.target
				const document =
					target instanceof Node
						? (target.ownerDocument ?? (target instanceof Document ? target : undefined))
						: undefined
				for (const host of document?.querySelectorAll<HTMLElement>('[data-vn-drag]') ?? [])
					context.component(host)?.end(event.type !== 'keydown')
			},
		},
	})
}
