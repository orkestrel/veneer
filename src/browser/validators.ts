import type { FloatingPlacement, FloatingSide } from './types.js'
import { CLASS_NAMES } from '../core/constants.js'

/**
 * Checks whether a value is an HTML element in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes an HTML element; false otherwise.
 * @example
 * isBrowserElement(document.body) // true
 */
export function isBrowserElement(value: unknown): value is HTMLElement {
	try {
		if (value instanceof HTMLElement) return true
		if (typeof value !== 'object' || value === null) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (typeof owner !== 'object' || owner === null) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (typeof realm !== 'object' || realm === null) return false
		const constructor: unknown = Reflect.get(realm, 'HTMLElement')
		return typeof constructor === 'function' && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a readable Bootstrap input record with own data properties.
 * @param value - Untrusted input.
 * @returns True if the value is a plain record without accessors; false otherwise.
 * @example
 * isBrowserRecord({ keyboard: true }) // true
 */
export function isBrowserRecord(value: unknown): value is Readonly<Record<string, unknown>> {
	try {
		if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
		const prototype: unknown = Object.getPrototypeOf(value)
		return (
			(prototype === null || prototype === Object.prototype) &&
			Object.values(Object.getOwnPropertyDescriptors(value)).every((entry) => 'value' in entry)
		)
	} catch {
		return false
	}
}

/**
 * Checks whether a Bootstrap input allowlist maps tags to serializable attribute names.
 * @param value - Untrusted allowlist input.
 * @returns True if every tag maps to an array of strings; false otherwise.
 * @example
 * isInputAllowlist({ a: ['href'] }) // true
 */
export function isInputAllowlist(
	value: unknown,
): value is Readonly<Record<string, readonly string[]>> {
	try {
		return (
			isBrowserRecord(value) &&
			Object.values(value).every(
				(attributes) =>
					Array.isArray(attributes) &&
					attributes.every((attribute: unknown) => typeof attribute === 'string'),
			)
		)
	} catch {
		return false
	}
}

/**
 * Checks whether a value names a Bootstrap floating side.
 * @param value - Untrusted side.
 * @returns True if the value is auto or a physical side; false otherwise.
 * @example
 * isFloatingSide('bottom') // true
 */
export function isFloatingSide(value: unknown): value is 'auto' | FloatingSide {
	return (
		value === 'auto' ||
		value === 'top' ||
		value === 'right' ||
		value === 'bottom' ||
		value === 'left'
	)
}

/**
 * Checks whether a value names a supported Popper placement.
 * @param value - Untrusted placement.
 * @returns True if the value is a side, auto, or an aligned physical side; false otherwise.
 * @example
 * isFloatingPlacement('bottom-end') // true
 */
export function isFloatingPlacement(value: unknown): value is FloatingPlacement {
	return (
		typeof value === 'string' && /^(?:auto|(?:top|right|bottom|left)(?:-start|-end)?)$/u.test(value)
	)
}

/**
 * Checks whether an element occupies visible layout outside a closed details body.
 * @param value - Candidate DOM value.
 * @returns True if Bootstrap considers the element visible; false otherwise.
 * @example
 * isVisible(document.body)
 */
export function isVisible(value: unknown): value is HTMLElement {
	try {
		if (!isBrowserElement(value) || value.getClientRects().length === 0) return false
		if (getComputedStyle(value).visibility !== 'visible') return false
		const closed = value.closest('details:not([open])')
		if (!closed) return true
		if (closed === value) return true
		const summary = value.closest('summary')
		return summary !== null && summary.parentNode === closed
	} catch {
		return false
	}
}

/**
 * Checks whether a DOM candidate has Bootstrap's disabled state.
 * @param value - Candidate DOM value.
 * @returns True if missing, not an element, or disabled; false otherwise.
 * @example
 * isDisabled(undefined) // true
 */
export function isDisabled(value: unknown): boolean {
	try {
		if (!isBrowserElement(value)) return true
		if (value.classList.contains(CLASS_NAMES.bootstrap.components.disabled)) return true
		if ('disabled' in value && typeof value.disabled === 'boolean') return value.disabled
		return value.hasAttribute('disabled') && value.getAttribute('disabled') !== 'false'
	} catch {
		return true
	}
}

/**
 * Checks whether an element has the tag selected by a data API trigger rule.
 * @param value - Candidate DOM value.
 * @param tag - Uppercase DOM tag name, such as A or AREA.
 * @returns True if the candidate has that tag; false otherwise.
 * @example
 * isTrigger(document.body, 'A') // false
 */
export function isTrigger(value: unknown, tag: string): value is HTMLElement {
	try {
		return isBrowserElement(value) && value.tagName === tag
	} catch {
		return false
	}
}
