import type { FloatingPlacement, FloatingSide } from './types.js'
import { isString, isArray } from '@orkestrel/contract'

/**
 * Checks whether a value is an element of any namespace through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native Element getter accepts the value; false otherwise.
 * @example
 * isRealmElement(document.createElementNS('http://www.w3.org/2000/svg', 'rect')) // true
 */
export function isRealmElement(value: unknown): value is Element {
	try {
		Reflect.get(Element.prototype, 'tagName', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an HTML element through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native HTMLElement getter accepts the value; false otherwise.
 * @example
 * isBrowserElement(document.body) // true
 */
export function isBrowserElement(value: unknown): value is HTMLElement {
	try {
		Reflect.get(HTMLElement.prototype, 'title', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a button element through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native HTMLButtonElement getter accepts the value; false otherwise.
 * @example
 * isBrowserButton(document.createElement('button')) // true
 */
export function isBrowserButton(value: unknown): value is HTMLButtonElement {
	try {
		Reflect.get(HTMLButtonElement.prototype, 'form', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a form element through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native HTMLFormElement getter accepts the value; false otherwise.
 * @example
 * isBrowserForm(document.createElement('form')) // true
 */
export function isBrowserForm(value: unknown): value is HTMLFormElement {
	try {
		Reflect.get(HTMLFormElement.prototype, 'elements', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a table element through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native HTMLTableElement getter accepts the value; false otherwise.
 * @example
 * isBrowserTable(document.createElement('table')) // true
 */
export function isBrowserTable(value: unknown): value is HTMLTableElement {
	try {
		Reflect.get(HTMLTableElement.prototype, 'rows', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an input element through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native HTMLInputElement getter accepts the value; false otherwise.
 * @example
 * isBrowserInput(document.createElement('input')) // true
 */
export function isBrowserInput(value: unknown): value is HTMLInputElement {
	try {
		Reflect.get(HTMLInputElement.prototype, 'value', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a document through a native brand check across browser realms.
 * @param value - Untrusted DOM candidate.
 * @returns True if the native Document getter accepts the value, including a document with no window; false otherwise.
 * @example
 * isRealmDocument(document) // true
 */
export function isRealmDocument(value: unknown): value is Document {
	try {
		Reflect.get(Document.prototype, 'URL', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a keyboard event through a native brand check across browser realms.
 * @param value - Untrusted event candidate.
 * @returns True if the native KeyboardEvent getter accepts the value, including an event with no view or target; false otherwise.
 * @example
 * isRealmKeyboardEvent(new KeyboardEvent('keydown')) // true
 */
export function isRealmKeyboardEvent(value: unknown): value is KeyboardEvent {
	try {
		Reflect.get(KeyboardEvent.prototype, 'key', value)
		return true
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
		if (typeof value !== 'object' || value === null || isArray(value)) return false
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
					isArray(attributes) && attributes.every((attribute: unknown) => isString(attribute)),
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
	return isString(value) && /^(?:auto|(?:top|right|bottom|left)(?:-start|-end)?)$/u.test(value)
}
