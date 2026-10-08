import type { PluginBootInterface, PluginInterface } from '../types.js'
import { isInstance } from '@orkestrel/contract'
import { isFormError } from '@orkestrel/form'
import { VeneerError } from '../../core/errors.js'
import { buildPlugin } from '../helpers.js'
import { isBrowserElement } from '../validators.js'
import { Sentinel } from './Sentinel.js'

/**
 * Creates the unsaved-changes plugin without registering components or listeners.
 * @returns The frozen unsaved-changes plugin.
 * @example
 * createSentinelPlugin()
 */
export function createSentinelPlugin(): PluginInterface<Sentinel> {
	const plugin = buildPlugin<Sentinel>({
		name: 'sentinel',
		is: (value): value is Sentinel => isInstance(value, Sentinel),
		create: (element, context) => {
			const realm = element.ownerDocument.defaultView ?? window
			if (!(element instanceof realm.HTMLFormElement))
				throw new VeneerError('REGISTRY_COMPONENT', 'The sentinel host must be a form')
			return new Sentinel(element, context)
		},
	})
	const boot = Object.freeze<PluginBootInterface>({
		selector: 'form[data-vn-sentinel]',
		execute: (interaction) => {
			if (interaction.signal?.aborted || !isBrowserElement(interaction.trigger)) return
			try {
				if (interaction.registry.component(plugin, interaction.trigger) === undefined)
					plugin.create(interaction.trigger, interaction.registry)
			} catch (error) {
				if (!isFormError(error)) throw error
			}
		},
	})
	return Object.freeze({
		...plugin,
		boot,
		routes: Object.freeze(
			['focusin', 'pointerdown', 'beforeinput', 'input', 'change', 'reset', 'submit'].map((event) =>
				Object.freeze({ event, selector: boot.selector, execute: boot.execute }),
			),
		),
	})
}
