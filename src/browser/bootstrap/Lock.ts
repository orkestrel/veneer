import type { LockContext, LockInterface, LockTarget } from '../types.js'
import { Hold } from '../Hold.js'
import { LOCK_SELECTORS } from '../constants.js'

/**
 * Shares Bootstrap body and fixed-content scrollbar compensation across overlapping owners.
 * @example
 * const lock = new Lock(document)
 * lock.acquire()
 * lock.release()
 */
export class Lock implements LockInterface {
	static #documents = new WeakMap<Document, LockContext>()
	#document: Document
	#lifetime = new AbortController()
	#hold = new Hold()

	/**
	 * Configures a lock without changing document styles.
	 * @param root - Document whose body is compensated. Default: document.
	 */
	constructor(root: Document = document) {
		this.#document = root
	}
	/** Reports whether this lifetime holds the shared lock. */
	get active(): boolean {
		return Lock.#documents.get(this.#document)?.owners.has(this) ?? false
	}
	/** Returns the first owner's measurement while locked, or the current scrollbar width. */
	get width(): number {
		return (
			Lock.#documents.get(this.#document)?.width ??
			Math.abs(
				(this.#document.defaultView?.innerWidth ?? this.#document.documentElement.clientWidth) -
					this.#document.documentElement.clientWidth,
			)
		)
	}
	/** Reports whether teardown ran. */
	get destroyed(): boolean {
		return this.#lifetime.signal.aborted
	}

	/** Acquires compensation without remeasuring or double-padding an already locked document. */
	acquire(): void {
		if (this.destroyed || this.active) return
		const existing = Lock.#documents.get(this.#document)
		if (existing) {
			for (const { element, property } of existing.targets) {
				this.#hold.attributes.acquire(element, `data-bs-${property}`)
				this.#hold.styles.acquire(element, property)
			}
			Lock.#documents.set(this.#document, {
				...existing,
				owners: new Set([...existing.owners, this]),
			})
			return
		}
		const width = this.width
		const targets: LockTarget[] = []
		const body = this.#document.body
		this.#write(body, 'overflow', 'hidden', targets)
		const scrollbar = this.width
		for (const element of [
			body,
			...this.#document.querySelectorAll<HTMLElement>(LOCK_SELECTORS.fixed),
		]) {
			if (
				element !== body &&
				(this.#document.defaultView?.innerWidth ?? 0) > element.clientWidth + scrollbar
			)
				continue
			this.#write(
				element,
				'padding-right',
				`${Number.parseFloat(getComputedStyle(element).paddingRight) + width}px`,
				targets,
			)
		}
		for (const element of this.#document.querySelectorAll<HTMLElement>(LOCK_SELECTORS.sticky)) {
			if ((this.#document.defaultView?.innerWidth ?? 0) > element.clientWidth + scrollbar) continue
			this.#write(
				element,
				'margin-right',
				`${Number.parseFloat(getComputedStyle(element).marginRight) - width}px`,
				targets,
			)
		}
		Lock.#documents.set(this.#document, { width, targets, owners: new Set([this]) })
	}

	/** Restores the original inline values and saved attributes after the final owner releases. */
	release(): void {
		const context = Lock.#documents.get(this.#document)
		if (!context?.owners.has(this)) return
		const owners = new Set(context.owners)
		owners.delete(this)
		this.#hold.release()
		if (owners.size > 0) {
			Lock.#documents.set(this.#document, { ...context, owners })
			return
		}
		Lock.#documents.delete(this.#document)
	}

	/** Releases the acquisition and permanently ends the lifetime. */
	destroy(): void {
		this.release()
		this.#lifetime.abort()
	}

	#write(element: HTMLElement, property: string, value: string, targets: LockTarget[]): void {
		const original = element.style.getPropertyValue(property)
		const attribute = `data-bs-${property}`
		targets.push({ element, property })
		this.#hold.attributes.acquire(element, attribute)
		this.#hold.styles.acquire(element, property)
		if (original) element.setAttribute(attribute, original)
		element.style.setProperty(property, value)
	}
}
