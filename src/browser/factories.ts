import type { CollapseInterface, CollapseOptions, EngineInterface } from './types.js'
import { Collapse } from './Collapse.js'
import { Engine } from './Engine.js'
import { readInput, resolveCollapseOptions } from './helpers.js'

/**
 * Boots one Bootstrap data API scope per root and returns the existing live scope on repeat calls.
 * @param root - Document or subtree to boot. Default: document.
 * @returns The owning scope; destroy tears down only its owned instances.
 * @example
 * const engine = createEngine(document)
 * engine.destroy()
 */
export function createEngine(root: Document | HTMLElement = document): EngineInterface {
	Engine.install('collapse', {
		create: (element, owner) =>
			new Collapse(
				element,
				resolveCollapseOptions(
					readInput(element, 'collapse'),
					{ toggle: false },
					element.ownerDocument,
				),
				owner,
			),
		dispatch: (component) => {
			if (component instanceof Collapse) component.toggle()
		},
	})
	return Engine.resolve(root)
}

/**
 * Creates or returns the panel's registered disclosure with resolved markup and typed options.
 * @param element - Bootstrap collapse panel.
 * @param options - Explicit options overriding markup on first creation.
 * @returns The live disclosure registered for this panel.
 * @example
 * const collapse = createCollapse(document.body, { toggle: false })
 * collapse.show()
 */
export function createCollapse(
	element: HTMLElement,
	options: CollapseOptions = {},
): CollapseInterface {
	const owner = Engine.resolve(element.ownerDocument)
	const existing = owner.component(element, 'collapse')
	if (existing instanceof Collapse) return existing
	return new Collapse(
		element,
		resolveCollapseOptions(readInput(element, 'collapse'), options, element.ownerDocument),
		owner,
	)
}
