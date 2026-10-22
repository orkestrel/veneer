import type { FloatingPlacement, FloatingSide } from './types.js'
import { isObject, isFunction, isString, isArray, isInstance } from '@orkestrel/contract'

/**
 * Checks whether a value is an element of any namespace in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes an element; false otherwise.
 * @example
 * isRealmElement(document.createElementNS('http://www.w3.org/2000/svg', 'rect')) // true
 */
export function isRealmElement(value: unknown): value is Element {
	try {
		if (isInstance(value, Element)) return true
		if (!isObject(value)) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (!isObject(owner)) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'Element')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an HTML element in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes an HTML element; false otherwise.
 * @example
 * isBrowserElement(document.body) // true
 */
export function isBrowserElement(value: unknown): value is HTMLElement {
	try {
		if (isInstance(value, HTMLElement)) return true
		if (!isObject(value)) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (!isObject(owner)) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'HTMLElement')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a button element in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes a button element; false otherwise.
 * @example
 * isBrowserButton(document.createElement('button')) // true
 */
export function isBrowserButton(value: unknown): value is HTMLButtonElement {
	try {
		if (isInstance(value, HTMLButtonElement)) return true
		if (!isObject(value)) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (!isObject(owner)) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'HTMLButtonElement')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a form element in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes a form element; false otherwise.
 * @example
 * isBrowserForm(document.createElement('form')) // true
 */
export function isBrowserForm(value: unknown): value is HTMLFormElement {
	try {
		if (isInstance(value, HTMLFormElement)) return true
		if (!isObject(value)) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (!isObject(owner)) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'HTMLFormElement')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a table element in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes a table element; false otherwise.
 * @example
 * isBrowserTable(document.createElement('table')) // true
 */
export function isBrowserTable(value: unknown): value is HTMLTableElement {
	try {
		if (isInstance(value, HTMLTableElement)) return true
		if (!isObject(value)) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (!isObject(owner)) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'HTMLTableElement')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an input element in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the owning window recognizes an input element; false otherwise.
 * @example
 * isBrowserInput(document.createElement('input')) // true
 */
export function isBrowserInput(value: unknown): value is HTMLInputElement {
	try {
		if (isInstance(value, HTMLInputElement)) return true
		if (!isObject(value)) return false
		const owner: unknown = Reflect.get(value, 'ownerDocument')
		if (!isObject(owner)) return false
		const realm: unknown = Reflect.get(owner, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'HTMLInputElement')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a document in its own browser realm.
 * @param value - Untrusted DOM candidate.
 * @returns True if the document's own window recognizes a document; false otherwise, including a document with no browsing context from another realm.
 * @example
 * isRealmDocument(document) // true
 */
export function isRealmDocument(value: unknown): value is Document {
	try {
		if (isInstance(value, Document)) return true
		if (!isObject(value)) return false
		const realm: unknown = Reflect.get(value, 'defaultView')
		if (!isObject(realm)) return false
		const constructor: unknown = Reflect.get(realm, 'Document')
		return isFunction(constructor) && value instanceof constructor
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a keyboard event in its own browser realm.
 * @param value - Untrusted event candidate.
 * @returns True if the event's view or its target's window recognizes a keyboard event; false otherwise.
 * @example
 * isRealmKeyboardEvent(new KeyboardEvent('keydown')) // true
 */
export function isRealmKeyboardEvent(value: unknown): value is KeyboardEvent {
	try {
		if (isInstance(value, KeyboardEvent)) return true
		if (!isObject(value)) return false
		const target: unknown = Reflect.get(value, 'target')
		const owner: unknown = isObject(target) ? Reflect.get(target, 'ownerDocument') : undefined
		const sources: readonly unknown[] = [
			Reflect.get(value, 'view'),
			isObject(owner) ? Reflect.get(owner, 'defaultView') : undefined,
		]
		return sources.some((realm) => {
			if (!isObject(realm)) return false
			const constructor: unknown = Reflect.get(realm, 'KeyboardEvent')
			return isFunction(constructor) && value instanceof constructor
		})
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
