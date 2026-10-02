import type {
	ComponentInterface,
	EngineAdapter,
	EngineInteraction,
	EngineScopeInterface,
} from '../../../src/browser/types.js'
import { createRecorder } from '@orkestrel/test'

/** Builds a real abortable DOM lifetime at the plugin factory boundary.
 * @param element - Host whose listeners the lifetime owns.
 * @returns A component contract that releases its native event listener on destroy.
 */
export function buildComponentLifetime(element: HTMLElement): ComponentInterface {
	const controller = new AbortController()
	element.addEventListener('mechanics-lifetime', (event) => event.preventDefault(), {
		signal: controller.signal,
	})
	return {
		element,
		get destroyed() {
			return controller.signal.aborted
		},
		destroy() {
			controller.abort()
		},
	}
}

/** Builds a factory-boundary recorder without implementing plugin behavior.
 * @returns The adapter and records of creation, dispatch, and dropdown clearing.
 */
export function buildEngineAdapter() {
	const creations = createRecorder<readonly [HTMLElement, EngineScopeInterface]>()
	const dispatches = createRecorder<readonly [ComponentInterface, EngineInteraction]>()
	const clears = createRecorder<readonly [Event, EngineScopeInterface]>()
	const adapter = Object.freeze<EngineAdapter>({
		create(element, owner) {
			creations.handler(element, owner)
			return buildComponentLifetime(element)
		},
		dispatch: dispatches.handler,
		clear: clears.handler,
	})
	return { adapter, creations, dispatches, clears }
}
