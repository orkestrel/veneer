/**
 * Provides browser guards across realms.
 * @remarks
 * `isHTML*` brand-checks an HTML element kind; `isRealm*` brand-checks any other DOM or event
 * interface. `isInputRecord` is a plain-record guard for Bootstrap input, not a DOM brand check.
 * @module
 */
import type { FieldRule, FieldRuleName, FormInterface } from '@orkestrel/form'
import type { FormBindingOptions } from '@orkestrel/form/browser'
import type {
	CloseRequestWatcher,
	ComponentHooks,
	PopperPlacement,
	PopperSide,
	TrustedMarkupFactory,
	VeneerPopoutOpener,
} from './types.js'
import type { Guard } from '@orkestrel/contract'
import { isFieldRule, RULE_MESSAGES } from '@orkestrel/form'
import { isFormControl } from '@orkestrel/form/browser'
import {
	isBoolean,
	isString,
	isFunction,
	isObject,
	isRecord,
	literalOf,
	mapOf,
	optionalOf,
	recordOf,
} from '@orkestrel/contract'

/**
 * Checks whether a value can carry the initial hooks of an engine, without a read of any hook.
 * @param value - Untrusted `on` option.
 * @returns True if the value is a plain record; false otherwise.
 * @remarks
 * `bindEventMap` reads each hook one time and refuses an unknown key or a value that is no function, so a getter that throws reaches the caller from there.
 * @example
 * isComponentHooks({ change: () => undefined }) // true
 */
export function isComponentHooks<TMap>(value: unknown): value is ComponentHooks<TMap> {
	return isRecord(value)
}

/**
 * Checks whether a value can serve as a handler option.
 * @param value - Untrusted option.
 * @returns True if the value is a function; false otherwise.
 * @remarks
 * A function shows neither its parameters nor its result, so the type of the option states them.
 * @example
 * isComponentHandler(() => 'Remove now') // true
 */
export function isComponentHandler<THandler extends (...values: never[]) => unknown>(
	value: unknown,
): value is THandler {
	return isFunction(value)
}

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
 * isHTMLElement(document.body) // true
 */
export function isHTMLElement(value: unknown): value is HTMLElement {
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
 * isHTMLButtonElement(document.createElement('button')) // true
 */
export function isHTMLButtonElement(value: unknown): value is HTMLButtonElement {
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
 * isHTMLFormElement(document.createElement('form')) // true
 */
export function isHTMLFormElement(value: unknown): value is HTMLFormElement {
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
 * isHTMLTableElement(document.createElement('table')) // true
 */
export function isHTMLTableElement(value: unknown): value is HTMLTableElement {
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
 * isHTMLInputElement(document.createElement('input')) // true
 */
export function isHTMLInputElement(value: unknown): value is HTMLInputElement {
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
 * Checks whether a value is a node through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native Node getter accepts the value; false otherwise.
 * @example
 * isRealmNode(document.createTextNode('Text')) // true
 */
export function isRealmNode(value: unknown): value is Node {
	try {
		Reflect.get(Node.prototype, 'nodeType', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a textarea element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLTextAreaElement getter accepts the value; false otherwise.
 * @example
 * isHTMLTextAreaElement(document.createElement('textarea')) // true
 */
export function isHTMLTextAreaElement(value: unknown): value is HTMLTextAreaElement {
	try {
		Reflect.get(HTMLTextAreaElement.prototype, 'value', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a select element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLSelectElement getter accepts the value; false otherwise.
 * @example
 * isHTMLSelectElement(document.createElement('select')) // true
 */
export function isHTMLSelectElement(value: unknown): value is HTMLSelectElement {
	try {
		Reflect.get(HTMLSelectElement.prototype, 'options', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an option element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLOptionElement getter accepts the value; false otherwise.
 * @example
 * isHTMLOptionElement(document.createElement('option')) // true
 */
export function isHTMLOptionElement(value: unknown): value is HTMLOptionElement {
	try {
		Reflect.get(HTMLOptionElement.prototype, 'selected', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an optgroup element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLOptGroupElement getter accepts the value; false otherwise.
 * @example
 * isHTMLOptGroupElement(document.createElement('optgroup')) // true
 */
export function isHTMLOptGroupElement(value: unknown): value is HTMLOptGroupElement {
	try {
		Reflect.get(HTMLOptGroupElement.prototype, 'label', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an unordered list element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLUListElement getter accepts the value; false otherwise.
 * @example
 * isHTMLUListElement(document.createElement('ul')) // true
 */
export function isHTMLUListElement(value: unknown): value is HTMLUListElement {
	try {
		Reflect.get(HTMLUListElement.prototype, 'compact', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a video element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLVideoElement getter accepts the value; false otherwise.
 * @example
 * isHTMLVideoElement(document.createElement('video')) // true
 */
export function isHTMLVideoElement(value: unknown): value is HTMLVideoElement {
	try {
		Reflect.get(HTMLVideoElement.prototype, 'videoWidth', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a WebVTT cue through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native VTTCue getter accepts the value; false otherwise.
 * @example
 * isRealmVTTCue(new VTTCue(0, 2, 'Dock 4 is free.')) // true
 */
export function isRealmVTTCue(value: unknown): value is VTTCue {
	try {
		Reflect.get(VTTCue.prototype, 'text', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a template element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLTemplateElement getter accepts the value; false otherwise.
 * @example
 * isHTMLTemplateElement(document.createElement('template')) // true
 */
export function isHTMLTemplateElement(value: unknown): value is HTMLTemplateElement {
	try {
		Reflect.get(HTMLTemplateElement.prototype, 'content', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an anchor element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLAnchorElement getter accepts the value; false otherwise.
 * @example
 * isHTMLAnchorElement(document.createElement('a')) // true
 */
export function isHTMLAnchorElement(value: unknown): value is HTMLAnchorElement {
	try {
		Reflect.get(HTMLAnchorElement.prototype, 'download', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an area element through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native HTMLAreaElement getter accepts the value; false otherwise.
 * @example
 * isHTMLAreaElement(document.createElement('area')) // true
 */
export function isHTMLAreaElement(value: unknown): value is HTMLAreaElement {
	try {
		Reflect.get(HTMLAreaElement.prototype, 'alt', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a document fragment through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native DocumentFragment getter accepts the value; false otherwise.
 * @example
 * isRealmDocumentFragment(document.createDocumentFragment()) // true
 */
export function isRealmDocumentFragment(value: unknown): value is DocumentFragment {
	try {
		Reflect.get(DocumentFragment.prototype, 'childElementCount', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a pointer event through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native PointerEvent getter accepts the value; false otherwise.
 * @example
 * isRealmPointerEvent(new PointerEvent('pointerdown')) // true
 */
export function isRealmPointerEvent(value: unknown): value is PointerEvent {
	try {
		Reflect.get(PointerEvent.prototype, 'pointerId', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a mouse event through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native MouseEvent getter accepts the value; false otherwise.
 * @example
 * isRealmMouseEvent(new MouseEvent('mousedown')) // true
 */
export function isRealmMouseEvent(value: unknown): value is MouseEvent {
	try {
		Reflect.get(MouseEvent.prototype, 'button', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is an input event through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native InputEvent getter accepts the value; false otherwise.
 * @example
 * isRealmInputEvent(new InputEvent('input')) // true
 */
export function isRealmInputEvent(value: unknown): value is InputEvent {
	try {
		Reflect.get(InputEvent.prototype, 'inputType', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a focus event through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native FocusEvent getter accepts the value; false otherwise.
 * @example
 * isRealmFocusEvent(new FocusEvent('focus')) // true
 */
export function isRealmFocusEvent(value: unknown): value is FocusEvent {
	try {
		Reflect.get(FocusEvent.prototype, 'relatedTarget', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a drag event through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native DragEvent getter accepts the value; false otherwise.
 * @example
 * isRealmDragEvent(new DragEvent('dragstart')) // true
 */
export function isRealmDragEvent(value: unknown): value is DragEvent {
	try {
		Reflect.get(DragEvent.prototype, 'dataTransfer', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a DOM exception through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native DOMException getter accepts the value; false otherwise.
 * @example
 * isRealmDOMException(new DOMException('Denied', 'NotAllowedError')) // true
 */
export function isRealmDOMException(value: unknown): value is DOMException {
	try {
		Reflect.get(DOMException.prototype, 'name', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a keyframe effect through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native KeyframeEffect getter accepts the value; false otherwise.
 * @example
 * isRealmKeyframeEffect(new KeyframeEffect(document.body, [], { duration: 1 })) // true
 */
export function isRealmKeyframeEffect(value: unknown): value is KeyframeEffect {
	try {
		Reflect.get(KeyframeEffect.prototype, 'target', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a CSS transition through a native brand check across browser realms.
 * @param value - Untrusted browser candidate.
 * @returns True if the native CSSTransition getter accepts the value; false otherwise.
 * @example
 * isRealmCSSTransition(document.getAnimations()[0])
 */
export function isRealmCSSTransition(value: unknown): value is CSSTransition {
	try {
		Reflect.get(CSSTransition.prototype, 'transitionProperty', value)
		return true
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a readable Bootstrap input record with own data properties.
 * @param value - Untrusted input.
 * @returns True if the value is a plain record without accessors, including a plain record from
 * another realm; false otherwise.
 * @example
 * isInputRecord({ keyboard: true }) // true
 */
export function isInputRecord(value: unknown): value is Readonly<Record<string, unknown>> {
	try {
		return (
			isRecord(value) &&
			Object.values(Object.getOwnPropertyDescriptors(value)).every((entry) => 'value' in entry)
		)
	} catch {
		return false
	}
}

/**
 * Checks whether a value is a watcher of the platform's close requests, by its listener and request methods.
 * @param value - Untrusted browser candidate.
 * @returns True if the value holds the methods a layer calls; false otherwise.
 * @example
 * isCloseRequestWatcher(document) // false
 */
export function isCloseRequestWatcher(value: unknown): value is CloseRequestWatcher {
	try {
		return (
			isObject(value) &&
			['addEventListener', 'requestClose', 'destroy'].every((name) =>
				isFunction(Reflect.get(value, name)),
			)
		)
	} catch {
		return false
	}
}

/**
 * Checks whether a value is the browser's `trustedTypes` object, by its `createPolicy` method.
 * @param value - Untrusted browser candidate.
 * @returns True if the value holds a `createPolicy` function; false otherwise.
 * @example
 * isTrustedMarkupFactory(undefined) // false
 */
export function isTrustedMarkupFactory(value: unknown): value is TrustedMarkupFactory {
	try {
		return isObject(value) && isFunction(Reflect.get(value, 'createPolicy'))
	} catch {
		return false
	}
}

/**
 * Checks whether a value is the browser's `documentPictureInPicture` object, by its `requestWindow` method.
 * @param value - Untrusted browser candidate.
 * @returns True if the value holds a `requestWindow` function; false otherwise.
 * @example
 * isPopoutOpener(document) // false
 */
export function isPopoutOpener(value: unknown): value is VeneerPopoutOpener {
	try {
		return isObject(value) && isFunction(Reflect.get(value, 'requestWindow'))
	} catch {
		return false
	}
}

/**
 * Checks whether a value names a Bootstrap floating side.
 * @param value - Untrusted side.
 * @returns True if the value is auto or a physical side; false otherwise.
 * @example
 * isPopperSide('bottom') // true
 */
export const isPopperSide: Guard<'auto' | PopperSide> = literalOf(
	'auto',
	'top',
	'right',
	'bottom',
	'left',
)

/**
 * Checks whether a value names a supported Popper placement.
 * @param value - Untrusted placement.
 * @returns True if the value is a side, auto, or an aligned physical side; false otherwise.
 * @example
 * isPopperPlacement('bottom-end') // true
 */
export function isPopperPlacement(value: unknown): value is PopperPlacement {
	return isString(value) && /^(?:auto|(?:top|right|bottom|left)(?:-start|-end)?)$/u.test(value)
}

/**
 * Checks whether a value names a day of the Gregorian calendar as `YYYY-MM-DD`.
 * @param value - Untrusted day.
 * @returns True if the value has that form and the day exists; false otherwise.
 * @example
 * isCalendarDay('2027-02-30') // false
 */
export function isCalendarDay(value: unknown): value is string {
	if (!isString(value) || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false
	const date = new Date(`${value}T00:00:00Z`)
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/**
 * Checks whether a value implements the form document contract required by `VeneerForm`.
 * @param value - Untrusted `document` option or resolver result.
 * @returns True if the value exposes the document methods, schema, and emitter; false otherwise.
 * @example
 * isFormDocument(null) // false
 */
export function isFormDocument(value: unknown): value is FormInterface {
	try {
		return (
			isObject(value) &&
			isFunction(Reflect.get(value, 'field')) &&
			isFunction(Reflect.get(value, 'fill')) &&
			isFunction(Reflect.get(value, 'prepare')) &&
			isFunction(Reflect.get(value, 'destroy')) &&
			isObject(Reflect.get(value, 'schema')) &&
			isObject(Reflect.get(value, 'emitter'))
		)
	} catch {
		return false
	}
}

/**
 * Checks whether a value maps known form rule names to replacement failure messages.
 * @param value - Untrusted `messages` option.
 * @returns True if the value is a plain record whose keys are declared rule names with string or undefined values; false otherwise.
 * @example
 * isFormMessages({ required: 'Enter a value.' }) // true
 */
export function isFormMessages(
	value: unknown,
): value is Readonly<Partial<Record<FieldRuleName, string>>> {
	try {
		return (
			isRecord(value) &&
			Object.entries(value).every(
				([key, entry]) =>
					Object.hasOwn(RULE_MESSAGES, key) && (entry === undefined || isString(entry)),
			)
		)
	} catch {
		return false
	}
}

/**
 * Checks whether a value maps field names to valid form field rules.
 * @param value - Untrusted `rules` option.
 * @returns True if the value is a plain record whose values satisfy `isFieldRule`; false otherwise.
 * @example
 * isFormRules({ title: { required: true } }) // true
 */
export function isFormRules(value: unknown): value is Readonly<Record<string, FieldRule>> {
	try {
		return isRecord(value) && Object.values(value).every((rule) => isFieldRule(rule))
	} catch {
		return false
	}
}

/**
 * Checks whether a value conforms to the `FormBindingOptions` contract leaf by leaf.
 * @param value - Untrusted `binding` option.
 * @returns True if every key is declared by `FormBindingOptions` and every leaf matches its type; false otherwise.
 * @example
 * isFormBindingOptions({ defer: true }) // true
 */
export function isFormBindingOptions(value: unknown): value is FormBindingOptions {
	const handler = optionalOf(isFunction)
	return recordOf(
		{
			feedback: optionalOf(mapOf(isString, isHTMLElement)),
			summary: optionalOf(isHTMLElement),
			presentations: optionalOf(mapOf(isFormControl, isHTMLElement)),
			defer: optionalOf(isBoolean),
			reveal: handler,
			on: optionalOf(
				recordOf({ render: handler, write: handler, submit: handler, error: handler }, true),
			),
			error: handler,
		},
		true,
	)(value)
}
