import type { VeneerComponentInterface, VeneerTreeEventMap, VeneerTreeRequest } from '@src/browser'
import { VENEER_TREE_EVENTS } from '@src/browser'
import { TREE_FOLDERS } from '../constants.js'
import { createTreeRows, writeTreeStatus } from '../helpers.js'

/** Answers the lazy folders of the archive and says the count of the checked lanes. */
export class Tree implements VeneerComponentInterface {
	readonly #element: HTMLElement
	readonly #lifetime = new AbortController()

	/** Binds the archive and the checked outline inside the host.
	 * @param element - The element that holds the trees.
	 */
	constructor(element: HTMLElement) {
		this.#element = element
		this.#archive()
		this.#lanes()
	}

	/** Returns the element that holds the trees. */
	get element(): HTMLElement {
		return this.#element
	}

	/** Reports whether the specimens have released their listeners. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Releases every listener and component. */
	destroy(): void {
		this.#lifetime.abort()
	}

	// Answers for the archive: a known folder opens after the answer, and an unknown one is offline.
	#archive(): void {
		const settings = { signal: this.#lifetime.signal }
		for (const host of this.#element.querySelectorAll('[data-vn-tree]:has([data-folder-source])')) {
			host.addEventListener(
				VENEER_TREE_EVENTS.request,
				(event) => {
					if (!(event instanceof CustomEvent)) return
					const { node, respond }: VeneerTreeRequest = event.detail
					const labels = TREE_FOLDERS[node.dataset.folderSource ?? '']
					const level = Number.parseInt(node.getAttribute('aria-level') ?? '1', 10) + 1
					respond(
						labels === undefined
							? Promise.reject(new Error('The archive is offline'))
							: Promise.resolve(createTreeRows(host.ownerDocument, level, labels)),
					)
				},
				settings,
			)
			host.addEventListener(
				VENEER_TREE_EVENTS.load,
				(event) => {
					if (!(event instanceof CustomEvent)) return
					const { children, node }: VeneerTreeEventMap['load']['detail'] = event.detail
					writeTreeStatus(node, `${children.length} folders opened`, 'secondary')
				},
				settings,
			)
			host.addEventListener(
				VENEER_TREE_EVENTS.error,
				(event) => {
					if (!(event instanceof CustomEvent)) return
					const { node }: VeneerTreeEventMap['error']['detail'] = event.detail
					writeTreeStatus(node, 'The archive is offline. Open it to retry.', 'danger')
				},
				settings,
			)
		}
	}

	#lanes(): void {
		for (const host of this.#element.querySelectorAll('[data-vn-tree][data-vn-checkable]'))
			host.addEventListener(
				VENEER_TREE_EVENTS.change,
				(event) => {
					if (!(event instanceof CustomEvent)) return
					const detail: VeneerTreeEventMap['change']['detail'] = event.detail
					if (!('leaves' in detail)) return
					const { length } = detail.leaves
					writeTreeStatus(
						detail.node,
						`${length === 0 ? 'No' : length} ${length === 1 ? 'lane' : 'lanes'} selected`,
						'secondary',
					)
				},
				{ signal: this.#lifetime.signal },
			)
	}
}
