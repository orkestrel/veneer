import type { EngineInterface } from './types.js'
import { Engine } from './Engine.js'

/**
 * Boots one Bootstrap data API scope per root and returns the existing live scope on repeat calls.
 * @param root - Document or subtree to boot. Default: document.
 * @returns The owning scope; destroy tears down only its owned instances.
 * @example
 * const engine = createEngine(document)
 * engine.destroy()
 */
export function createEngine(root: Document | HTMLElement = document): EngineInterface {
	return Engine.resolve(root)
}
