import type {
	VeneerHoldInterface,
	BootstrapLockContext,
	BootstrapLockInterface,
	BootstrapLockTarget,
} from '../types.js'
import { VeneerHold } from '../VeneerHold.js'
import { BOOTSTRAP_LOCK_SELECTORS } from '../constants.js'

/**
 * Shares Bootstrap body and fixed-content scrollbar compensation across overlapping owners.
 * @example
 * const lock = new BootstrapLock(document)
 * lock.acquire()
 * lock.release()
 */
export class BootstrapLock implements BootstrapLockInterface {
	static #documents = new WeakMap<Document, BootstrapLockContext>()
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
	get active(): boolean {
		return BootstrapLock.#documents.get(this.#document)?.owners.has(this) ?? false
	}
	/** Returns the first owner's measurement while locked, or the current scrollbar width. */
	get width(): number {
		return (
			BootstrapLock.#documents.get(this.#document)?.width ??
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
		const existing = BootstrapLock.#documents.get(this.#document)
		if (existing) {
			for (const { element, property } of existing.targets) {
				this.#hold.attributes.acquire(element, `data-bs-${property}`)
				this.#hold.styles.acquire(element, property)
			}
			BootstrapLock.#documents.set(this.#document, {
				...existing,
				owners: new Set([...existing.owners, this]),
			})
			return
		}
		const width = this.width
		const targets: BootstrapLockTarget[] = []
		const body = this.#document.body
		this.#write(body, 'overflow', 'hidden', targets)
		const scrollbar = this.width
		for (const element of [
			body,
			...this.#document.querySelectorAll<HTMLElement>(BOOTSTRAP_LOCK_SELECTORS.fixed),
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
		for (const element of this.#document.querySelectorAll<HTMLElement>(
			BOOTSTRAP_LOCK_SELECTORS.sticky,
		)) {
			if ((this.#document.defaultView?.innerWidth ?? 0) > element.clientWidth + scrollbar) continue
			this.#write(
				element,
				'margin-right',
				`${Number.parseFloat(getComputedStyle(element).marginRight) - width}px`,
				targets,
			)
		}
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
	destroy(): void {
		this.release()
		this.#lifetime.abort()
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
