import type {
	VeneerHoldInterface,
	BootstrapLockEntry,
	BootstrapLockInterface,
	BootstrapLockTarget,
} from '../types.js'
import { VeneerHold } from '../VeneerHold.js'
import { BOOTSTRAP_LOCK_SELECTORS } from '../constants.js'
import { readScrollbar } from '../helpers.js'

/**
 * Shares Bootstrap body and fixed-content scrollbar compensation across overlapping owners.
 * @example
 * const lock = new BootstrapLock(document)
 * lock.acquire()
 * lock.release()
 */
export class BootstrapLock implements BootstrapLockInterface {
	static #documents = new WeakMap<Document, BootstrapLockEntry>()
	#document: Document
	#lifetime = new AbortController()
	#hold: VeneerHoldInterface = new VeneerHold()

	/**
	 * Configures a lock without changing document styles.
	 * @param root - Document whose body is compensated. Default: document.
	 */
	constructor(root: Document = document) {
		this.#document = root
	}
	/** Returns the DOM restoration owner. Present from construction and retained after release or destruction; the parent owns its lifetime. */
	get hold(): VeneerHoldInterface {
		return this.#hold
	}

	/** Reports whether this lifetime holds the shared lock. */
	isActive(): boolean {
		return BootstrapLock.#documents.get(this.#document)?.owners.has(this) ?? false
	}
	/** Returns the first owner's measurement while locked, or the current scrollbar width. */
	get width(): number {
		return BootstrapLock.#documents.get(this.#document)?.width ?? readScrollbar(this.#document)
	}
	/** Reports whether teardown ran. */
	isDisposed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Acquires compensation without remeasuring or double-padding an already locked document. */
	acquire(): void {
		if (this.isDisposed() || this.isActive()) return
		const incumbent = BootstrapLock.#documents.get(this.#document)
		if (incumbent) {
			for (const { element, property } of incumbent.targets) {
				this.#hold.attributes.acquire(element, `data-bs-${property}`)
				this.#hold.styles.acquire(element, property)
			}
			BootstrapLock.#documents.set(this.#document, {
				...incumbent,
				owners: new Set([...incumbent.owners, this]),
			})
			return
		}
		const width = this.width
		const targets: BootstrapLockTarget[] = []
		const body = this.#document.body
		this.#write(body, 'overflow', 'hidden', targets)
		const limit = (this.#document.defaultView?.innerWidth ?? 0) - this.width
		this.#write(
			body,
			'padding-right',
			`${Number.parseFloat(getComputedStyle(body).paddingRight) + width}px`,
			targets,
		)
		const { fixed, sticky } = BOOTSTRAP_LOCK_SELECTORS
		for (const [selector, property, offset] of [
			[fixed, 'padding-right', width],
			[sticky, 'margin-right', -width],
		] as const)
			this.#compensate(
				Array.from(this.#document.querySelectorAll<HTMLElement>(selector)),
				{ selector, property, offset, limit },
				targets,
			)
		BootstrapLock.#documents.set(this.#document, { width, targets, owners: new Set([this]) })
	}

	/** Restores the original inline values and saved attributes after the final owner releases. */
	release(): void {
		const context = BootstrapLock.#documents.get(this.#document)
		if (!context?.owners.has(this)) return
		const owners = new Set(context.owners)
		owners.delete(this)
		this.#hold.release()
		if (owners.size > 0) {
			BootstrapLock.#documents.set(this.#document, { ...context, owners })
			return
		}
		BootstrapLock.#documents.delete(this.#document)
	}

	/** Releases the acquisition and permanently ends the lifetime. */
	dispose(): void {
		this.release()
		this.#lifetime.abort()
	}

	// Reads every element before it writes one, so the group costs one layout. An element inside
	// another one waits for the next round, because the outer write changes its width.
	#compensate(
		elements: readonly HTMLElement[],
		group: {
			readonly selector: string
			readonly property: 'padding-right' | 'margin-right'
			readonly offset: number
			readonly limit: number
		},
		targets: BootstrapLockTarget[],
	): void {
		if (elements.length === 0) return
		const { selector, property, offset, limit } = group
		const members = new Set<Element | null | undefined>(elements)
		const inner = elements.filter((element) =>
			members.has(element.parentElement?.closest(selector)),
		)
		const nested = new Set(inner)
		const writes = elements
			.filter((element) => !nested.has(element) && element.clientWidth >= limit)
			.map((element) => ({
				element,
				value: Number.parseFloat(getComputedStyle(element).getPropertyValue(property)) + offset,
			}))
		for (const { element, value } of writes) this.#write(element, property, `${value}px`, targets)
		this.#compensate(inner, group, targets)
	}

	#write(
		element: HTMLElement,
		property: string,
		value: string,
		targets: BootstrapLockTarget[],
	): void {
		const original = element.style.getPropertyValue(property)
		const attribute = `data-bs-${property}`
		targets.push({ element, property })
		this.#hold.attributes.acquire(element, attribute)
		this.#hold.styles.acquire(element, property)
		if (original) element.setAttribute(attribute, original)
		element.style.setProperty(property, value)
	}
}
