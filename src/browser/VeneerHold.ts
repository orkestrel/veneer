import type {
	VeneerHoldEntry,
	VeneerHoldInterface,
	VeneerHoldRecord,
	VeneerHoldSlotInterface,
	VeneerHoldGroup,
} from './types.js'

/**
 * Restores single-valued DOM slots when their last owner releases them.
 * @example
 * const hold = new VeneerHold()
 * hold.classes.acquire(element, 'show')
 * element.classList.add('show')
 * hold.release()
 */
export class VeneerHold implements VeneerHoldInterface {
	static #elements = new WeakMap<HTMLElement, VeneerHoldGroup>()
	#records: VeneerHoldRecord[] = []
	#attributes: VeneerHoldSlotInterface
	#classes: VeneerHoldSlotInterface
	#styles: VeneerHoldSlotInterface

	/** Creates one owner sharing the element-keyed restoration store. */
	constructor() {
		this.#attributes = Object.freeze({
			acquire: (element: HTMLElement, name: string): void => {
				const attribute =
					element.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
					element.ownerDocument.contentType === 'text/html'
						? name.replace(/[A-Z]/gu, (letter) => letter.toLowerCase())
						: name
				const slots = this.#slots(element)
				VeneerHold.#elements.set(element, {
					...slots,
					attributes: this.#retain(
						element,
						attribute,
						'attributes',
						slots.attributes,
						element.getAttribute(attribute) ?? undefined,
					),
				})
			},
		})
		this.#classes = Object.freeze({
			acquire: (element: HTMLElement, name: string): void => {
				const slots = this.#slots(element)
				VeneerHold.#elements.set(element, {
					...slots,
					classes: this.#retain(
						element,
						name,
						'classes',
						slots.classes,
						element.classList.contains(name),
					),
				})
			},
		})
		this.#styles = Object.freeze({
			acquire: (element: HTMLElement, name: string): void => {
				const slots = this.#slots(element)
				VeneerHold.#elements.set(element, {
					...slots,
					styles: this.#retain(element, name, 'styles', slots.styles, {
						value: element.style.getPropertyValue(name),
						priority: element.style.getPropertyPriority(name),
					}),
				})
			},
		})
	}

	/** Returns this owner's attribute acquisitions. */
	get attributes(): VeneerHoldSlotInterface {
		return this.#attributes
	}
	/** Returns this owner's class-token acquisitions. */
	get classes(): VeneerHoldSlotInterface {
		return this.#classes
	}
	/** Returns this owner's inline-property acquisitions. */
	get styles(): VeneerHoldSlotInterface {
		return this.#styles
	}

	/** Releases acquisitions in order and restores each slot whose final owner this was. */
	release(): void {
		for (const { element, shape, name } of this.#records) {
			const slots = VeneerHold.#elements.get(element)
			if (!slots) continue
			if (shape === 'attributes') {
				VeneerHold.#elements.set(element, {
					...slots,
					attributes: this.#drop(slots.attributes, name, (original) => {
						if (original === undefined) element.removeAttribute(name)
						else element.setAttribute(name, original)
					}),
				})
			} else if (shape === 'classes') {
				VeneerHold.#elements.set(element, {
					...slots,
					classes: this.#drop(slots.classes, name, (original) => {
						// The last token leaves with its attribute, so an element that had no class has none again.
						if (original || [...element.classList].some((token) => token !== name))
							element.classList.toggle(name, original)
						else element.removeAttribute('class')
					}),
				})
			} else {
				VeneerHold.#elements.set(element, {
					...slots,
					styles: this.#drop(slots.styles, name, (original) => {
						if (original.value) element.style.setProperty(name, original.value, original.priority)
						else element.style.removeProperty(name)
					}),
				})
			}
			const remaining = VeneerHold.#elements.get(element)
			if (
				remaining &&
				!remaining.attributes.size &&
				!remaining.classes.size &&
				!remaining.styles.size
			)
				VeneerHold.#elements.delete(element)
		}
		this.#records = []
	}

	#slots(element: HTMLElement): VeneerHoldGroup {
		return (
			VeneerHold.#elements.get(element) ?? {
				attributes: new Map(),
				classes: new Map(),
				styles: new Map(),
			}
		)
	}
	#retain<V>(
		element: HTMLElement,
		name: string,
		shape: keyof VeneerHoldGroup,
		slots: ReadonlyMap<string, VeneerHoldEntry<V>>,
		original: V,
	): ReadonlyMap<string, VeneerHoldEntry<V>> {
		const entry = slots.get(name)
		if (entry?.owners.has(this)) return slots
		this.#records.push({ element, shape, name })
		return new Map(slots).set(name, {
			original: entry ? entry.original : original,
			owners: new Set([...(entry?.owners ?? []), this]),
		})
	}
	#drop<V>(
		slots: ReadonlyMap<string, VeneerHoldEntry<V>>,
		name: string,
		restore: (original: V) => void,
	): ReadonlyMap<string, VeneerHoldEntry<V>> {
		const entry = slots.get(name)
		if (!entry?.owners.has(this)) return slots
		const owners = new Set(entry.owners)
		owners.delete(this)
		const remaining = new Map(slots)
		if (owners.size) remaining.set(name, { ...entry, owners })
		else {
			restore(entry.original)
			remaining.delete(name)
		}
		return remaining
	}
}
