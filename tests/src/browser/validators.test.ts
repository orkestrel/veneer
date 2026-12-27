import * as browser from '@src/browser'
import { isFunction } from '@orkestrel/contract'
import { createForm } from '@orkestrel/form'
import {
	isFormBindingOptions,
	isFormDocument,
	isFormMessages,
	isFormRules,
	isHTMLButtonElement,
	isHTMLElement,
	isHTMLFormElement,
	isHTMLInputElement,
	isHTMLTableElement,
	isRealmDocument,
	isRealmElement,
	isRealmKeyboardEvent,
	isInputRecord,
	isCalendarDay,
	isRealmVTTCue,
	isHTMLVideoElement,
	isComponentHandler,
	isComponentHooks,
	isPopoutOpener,
	isPopperPlacement,
	isCloseRequestWatcher,
	isPopperSide,
	isTrustedMarkupFactory,
	matchesVisibleElement,
	matchesDisabledElement,
	createVeneer,
	createBootstrapToastPlugin,
} from '@src/browser'
import { requireValue } from '@orkestrel/test'
import { build, render } from '@orkestrel/test/browser'
import {
	BROWSER_VISIBILITY_SCENARIOS,
	BROWSER_DISABLED_ATTRIBUTES,
	createOracle,
} from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

describe('browser input guards', () => {
	it('`isRealmNode` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmNode')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmNode')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createTextNode('Text')
				expect(guard(candidate)).toBe(true)
				expect(guard(root)).toBe(true)
				expect(guard(root.createElement('div'))).toBe(true)
				expect(guard(root.createDocumentFragment())).toBe(true)
				expect(guard(new realm.Event('event'))).toBe(false)
				expect(guard(Object.create(realm.Node.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { Node: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get nodeType() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLTextAreaElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLTextAreaElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLTextAreaElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('textarea')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('input'))).toBe(false)
				expect(guard(Object.create(realm.HTMLTextAreaElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLTextAreaElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get value() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLSelectElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLSelectElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLSelectElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('select')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('input'))).toBe(false)
				expect(guard(Object.create(realm.HTMLSelectElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLSelectElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get options() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLOptionElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLOptionElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLOptionElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('option')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('optgroup'))).toBe(false)
				expect(guard(Object.create(realm.HTMLOptionElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLOptionElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get selected() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLOptGroupElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLOptGroupElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLOptGroupElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('optgroup')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('option'))).toBe(false)
				expect(guard(Object.create(realm.HTMLOptGroupElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLOptGroupElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get label() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLUListElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLUListElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLUListElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('ul')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('ol'))).toBe(false)
				expect(guard(Object.create(realm.HTMLUListElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLUListElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get compact() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLTemplateElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLTemplateElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLTemplateElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('template')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('div'))).toBe(false)
				expect(guard(Object.create(realm.HTMLTemplateElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLTemplateElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get content() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLAnchorElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLAnchorElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLAnchorElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('a')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('area'))).toBe(false)
				expect(guard(Object.create(realm.HTMLAnchorElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLAnchorElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get download() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isHTMLAreaElement` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isHTMLAreaElement')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isHTMLAreaElement')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createElement('area')
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('a'))).toBe(false)
				expect(guard(Object.create(realm.HTMLAreaElement.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { HTMLAreaElement: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get alt() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmDocumentFragment` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmDocumentFragment')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmDocumentFragment')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = root.createDocumentFragment()
				expect(guard(candidate)).toBe(true)
				expect(guard(root.createElement('div').attachShadow({ mode: 'open' }))).toBe(true)
				expect(guard(root)).toBe(false)
				expect(guard(root.createElement('div'))).toBe(false)
				expect(guard(Object.create(realm.DocumentFragment.prototype))).toBe(false)
			}
			expect(guard({ ownerDocument: { defaultView: { DocumentFragment: Object } } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get childElementCount() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmPointerEvent` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmPointerEvent')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmPointerEvent')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.PointerEvent('pointerdown')
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.MouseEvent('mousedown'))).toBe(false)
				expect(guard(Object.create(realm.PointerEvent.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { PointerEvent: Object },
					defaultView: { PointerEvent: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get pointerId() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmMouseEvent` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmMouseEvent')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmMouseEvent')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.MouseEvent('mousedown')
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.PointerEvent('pointerdown'))).toBe(true)
				expect(guard(new realm.DragEvent('dragstart'))).toBe(true)
				expect(guard(new realm.KeyboardEvent('keydown'))).toBe(false)
				expect(guard(Object.create(realm.MouseEvent.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { MouseEvent: Object },
					defaultView: { MouseEvent: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get button() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmInputEvent` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmInputEvent')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmInputEvent')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.InputEvent('input')
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.Event('input'))).toBe(false)
				expect(guard(Object.create(realm.InputEvent.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { InputEvent: Object },
					defaultView: { InputEvent: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get inputType() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmFocusEvent` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmFocusEvent')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmFocusEvent')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.FocusEvent('focus')
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.Event('focus'))).toBe(false)
				expect(guard(Object.create(realm.FocusEvent.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { FocusEvent: Object },
					defaultView: { FocusEvent: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get relatedTarget() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmDragEvent` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmDragEvent')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmDragEvent')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.DragEvent('dragstart')
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.MouseEvent('mousedown'))).toBe(false)
				expect(guard(Object.create(realm.DragEvent.prototype))).toBe(false)
			}
			expect(guard({ view: { DragEvent: Object }, defaultView: { DragEvent: Object } })).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get dataTransfer() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmDOMException` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmDOMException')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmDOMException')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.DOMException('Denied', 'NotAllowedError')
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.Error('Denied'))).toBe(false)
				expect(guard(Object.create(realm.DOMException.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { DOMException: Object },
					defaultView: { DOMException: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get name() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmKeyframeEffect` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmKeyframeEffect')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmKeyframeEffect')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const candidate = new realm.KeyframeEffect(root.body, [], { duration: 1 })
				expect(guard(candidate)).toBe(true)
				expect(guard(new realm.Animation())).toBe(false)
				expect(guard(Object.create(realm.KeyframeEffect.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { KeyframeEffect: Object },
					defaultView: { KeyframeEffect: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get target() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('`isRealmCSSTransition` accepts native values across realms and refuses forged or hostile values', () => {
		const guard: unknown = Reflect.get(browser, 'isRealmCSSTransition')
		expect(guard).toBeTypeOf('function')
		if (!isFunction(guard)) throw new Error('Missing isRealmCSSTransition')
		const frame = build('iframe')
		document.body.append(frame)
		try {
			for (const root of [document, requireValue(frame.contentDocument)]) {
				const realm = requireValue(root.defaultView)
				const host = root.createElement('div')
				host.style.transition = 'opacity 100s linear'
				host.style.opacity = '1'
				root.body.append(host)
				try {
					expect(realm.getComputedStyle(host).opacity).toBe('1')
					host.style.opacity = '0'
					const candidate = requireValue(
						host.getAnimations().find((animation) => animation instanceof realm.CSSTransition),
					)
					candidate.pause()
					expect(guard(candidate)).toBe(true)
				} finally {
					for (const animation of host.getAnimations()) animation.cancel()
					host.remove()
				}
				expect(guard(new realm.Animation())).toBe(false)
				expect(guard(Object.create(realm.CSSTransition.prototype))).toBe(false)
			}
			expect(
				guard({
					view: { CSSTransition: Object },
					defaultView: { CSSTransition: Object },
				}),
			).toBe(false)
			expect(guard({})).toBe(false)
			expect(guard(null)).toBe(false)
			expect(guard(undefined)).toBe(false)
			expect(
				guard({
					get transitionProperty() {
						throw new Error('getter')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(guard(revoked.proxy)).toBe(false)
		} finally {
			frame.remove()
		}
	})
	it('refuses a fabricated Element realm', () => {
		expect(isRealmElement({ ownerDocument: { defaultView: { Element: Object } } })).toBe(false)
	})
	it('refuses a fabricated HTMLElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLElement: Object } } }
		expect(isHTMLElement(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLButtonElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLButtonElement: Object } } }
		expect(isHTMLButtonElement(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLFormElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLFormElement: Object } } }
		expect(isHTMLFormElement(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLTableElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLTableElement: Object } } }
		expect(isHTMLTableElement(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLInputElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLInputElement: Object } } }
		expect(isHTMLInputElement(candidate)).toBe(false)
	})
	it('refuses a fabricated Document realm', () => {
		expect(isRealmDocument({ defaultView: { Document: Object } })).toBe(false)
	})
	it('refuses a fabricated KeyboardEvent realm', () => {
		expect(isRealmKeyboardEvent({ view: { KeyboardEvent: Object } })).toBe(false)
	})
	it('accepts a view-less child-frame keyboard event before and after document dispatch', () => {
		const frame = build('iframe')
		document.body.append(frame)
		try {
			const root = requireValue(frame.contentDocument)
			const realm = requireValue(root.defaultView)
			const event = new realm.KeyboardEvent('keydown')
			expect(event.view).toBeNull()
			expect(isRealmKeyboardEvent(event)).toBe(true)
			root.dispatchEvent(event)
			expect(isRealmKeyboardEvent(event)).toBe(true)
		} finally {
			frame.remove()
		}
	})
	it('accepts a detached child-frame document without a window', () => {
		const frame = build('iframe')
		document.body.append(frame)
		try {
			const source = requireValue(frame.contentDocument)
			const root = source.implementation.createHTMLDocument('Detached')
			expect(root.defaultView).toBeNull()
			expect(isRealmDocument(root)).toBe(true)
		} finally {
			frame.remove()
		}
	})
	it('accepts elements across namespaces and realms while keeping hosts HTML-only', async () => {
		const oracle = await createOracle({ plugin: 'Toast', markup: '<div></div>' })
		try {
			for (const realm of [document, oracle.document]) {
				const html = realm.createElement('div')
				const svg = realm.createElementNS('http://www.w3.org/2000/svg', 'rect')
				const math = realm.createElementNS('http://www.w3.org/1998/Math/MathML', 'mi')
				expect(isRealmElement(html)).toBe(true)
				expect(isRealmElement(svg)).toBe(true)
				expect(isRealmElement(math)).toBe(true)
				expect(isHTMLElement(html)).toBe(true)
				expect(isHTMLElement(svg)).toBe(false)
				expect(isHTMLElement(math)).toBe(false)
				expect(isRealmElement(realm)).toBe(false)
				expect(isRealmElement(realm.createTextNode('Text'))).toBe(false)
			}
			expect(isRealmElement(null)).toBe(false)
			expect(isRealmElement(undefined)).toBe(false)
			expect(isRealmElement({})).toBe(false)
			expect(isRealmElement({ ownerDocument: {} })).toBe(false)
			expect(isRealmElement({ ownerDocument: { defaultView: { Element: 'invalid' } } })).toBe(false)
			expect(
				isRealmElement({
					get ownerDocument() {
						throw new Error('owner')
					},
				}),
			).toBe(false)
			const revoked = Proxy.revocable({}, {})
			revoked.revoke()
			expect(isRealmElement(revoked.proxy)).toBe(false)
		} finally {
			oracle.destroy()
		}
	})
	it.each(BROWSER_VISIBILITY_SCENARIOS)(
		'matches Bootstrap visibility for $name',
		async ({ markup, visible }) => {
			const root = render(
				`<div class="dropdown"><button id="toggle" data-bs-toggle="dropdown">Menu</button><div class="dropdown-menu show">${markup}</div></div>`,
			)
			const oracle = await createOracle({ plugin: 'Dropdown', markup: root.innerHTML })
			try {
				const toggle = requireValue(oracle.root.querySelector<HTMLElement>('#toggle'))
				toggle.focus()
				oracle.call(toggle, '_selectMenuItem', [{ key: 'ArrowDown', target: toggle }])
				const expected = oracle.document.activeElement?.id === 'candidate'
				const candidate = requireValue(root.querySelector<HTMLElement>('#candidate'))
				expect(expected).toBe(visible)
				expect(matchesVisibleElement(candidate)).toBe(expected)
				candidate.style.display = 'none'
				expect(matchesVisibleElement(candidate)).toBe(false)
			} finally {
				oracle.destroy()
				root.remove()
			}
		},
	)
	it.each(BROWSER_DISABLED_ATTRIBUTES)(
		'matches Bootstrap disabled div dismissal with disabled="%s"',
		async (attribute) => {
			const root = render(
				`<div class="toast show" data-bs-animation="false" data-bs-autohide="false"><div id="dismiss" data-bs-dismiss="toast" disabled="${attribute}">Dismiss</div></div>`,
			)
			const oracle = await createOracle({ plugin: 'Toast', markup: root.innerHTML })
			const scope = createVeneer(root, { plugins: [createBootstrapToastPlugin()] })
			try {
				const candidate = requireValue(root.querySelector<HTMLElement>('#dismiss'))
				const expected = requireValue(oracle.root.querySelector<HTMLElement>('#dismiss'))
				expected.click()
				candidate.click()
				const oracleHost = requireValue(oracle.root.querySelector('.toast'))
				const host = requireValue(root.querySelector('.toast'))
				expect(oracleHost.classList.contains('show')).toBe(true)
				expect(matchesDisabledElement(candidate)).toBe(oracleHost.classList.contains('show'))
				expect(host.className).toBe(oracleHost.className)
				candidate.removeAttribute('disabled')
				expected.removeAttribute('disabled')
				expect(matchesDisabledElement(candidate)).toBe(false)
				expected.click()
				candidate.click()
				expect(oracleHost.classList.contains('show')).toBe(false)
				expect(host.className).toBe(oracleHost.className)
			} finally {
				scope.destroy()
				oracle.destroy()
				root.remove()
			}
		},
	)
	it('accepts data records and refuses off-shape and hostile inputs without throwing', () => {
		expect(isInputRecord({ keyboard: true })).toBe(true)
		expect(isInputRecord(null)).toBe(false)
		expect(isInputRecord([])).toBe(false)
		expect(
			isInputRecord({
				get keyboard() {
					throw new Error('accessor')
				},
			}),
		).toBe(false)
		expect(
			isInputRecord(
				new Proxy(
					{},
					{
						getPrototypeOf() {
							throw new Error('prototype')
						},
					},
				),
			),
		).toBe(false)
		const revoked = Proxy.revocable({}, {})
		revoked.revoke()
		expect(isInputRecord(revoked.proxy)).toBe(false)
		expect(isHTMLElement(revoked.proxy)).toBe(false)
		expect(isHTMLElement({})).toBe(false)
		expect(isHTMLElement(document.body)).toBe(true)
	})
	it('accepts buttons, documents, and keyboard events of their own realm and refuses look-alikes', () => {
		const frame = build('iframe')
		document.body.append(frame)
		try {
			const root = requireValue(frame.contentDocument)
			const realm = requireValue(root.defaultView)
			const button = root.createElement('button')
			const outside = document.createElement('button')
			const keydown = new realm.KeyboardEvent('keydown', { key: 'Escape', view: realm })
			const keyup = new realm.KeyboardEvent('keyup', { key: 'Tab' })
			button.dispatchEvent(keyup)
			expect(isHTMLButtonElement(button)).toBe(true)
			expect(isHTMLButtonElement(outside)).toBe(true)
			expect(isRealmDocument(root)).toBe(true)
			expect(isRealmDocument(document)).toBe(true)
			expect(isRealmKeyboardEvent(keydown)).toBe(true)
			expect(isRealmKeyboardEvent(keyup)).toBe(true)
			expect(isRealmKeyboardEvent(new KeyboardEvent('keydown'))).toBe(true)
			expect(isHTMLButtonElement({ tagName: 'BUTTON', ownerDocument: root })).toBe(false)
			expect(isHTMLButtonElement(root.createElement('div'))).toBe(false)
			expect(isHTMLButtonElement(root.createElement('a'))).toBe(false)
			expect(isRealmDocument({ nodeType: 9, defaultView: realm })).toBe(false)
			expect(isRealmDocument(root.body)).toBe(false)
			expect(isRealmDocument(window)).toBe(false)
			expect(isRealmKeyboardEvent({ key: 'Escape', view: realm, target: button })).toBe(false)
			expect(isRealmKeyboardEvent(new realm.MouseEvent('click', { view: realm }))).toBe(false)
			expect(isRealmKeyboardEvent(new realm.Event('keydown'))).toBe(false)
			for (const guard of [isHTMLButtonElement, isRealmDocument, isRealmKeyboardEvent]) {
				expect(guard({})).toBe(false)
				expect(guard(null)).toBe(false)
				expect(guard(undefined)).toBe(false)
				expect(guard('button')).toBe(false)
				expect(
					guard({
						get ownerDocument() {
							throw new Error('owner')
						},
						get defaultView() {
							throw new Error('view')
						},
						get target() {
							throw new Error('target')
						},
					}),
				).toBe(false)
				const revoked = Proxy.revocable({}, {})
				revoked.revoke()
				expect(guard(revoked.proxy)).toBe(false)
			}
		} finally {
			frame.remove()
		}
	})
	it('accepts forms, tables, and inputs of their own realm and refuses look-alikes', () => {
		const frame = build('iframe')
		document.body.append(frame)
		try {
			const root = requireValue(frame.contentDocument)
			const cases = [
				{ guard: isHTMLFormElement, tag: 'form', other: 'div' },
				{ guard: isHTMLTableElement, tag: 'table', other: 'div' },
				{ guard: isHTMLInputElement, tag: 'input', other: 'textarea' },
			] as const
			for (const { guard, tag, other } of cases) {
				expect(guard(document.createElement(tag))).toBe(true)
				expect(guard(root.createElement(tag))).toBe(true)
				expect(guard(root.createElement(other))).toBe(false)
				expect(guard(document.createElement(other))).toBe(false)
				expect(guard({ tagName: tag.toUpperCase(), ownerDocument: root })).toBe(false)
				expect(guard({})).toBe(false)
				expect(guard(null)).toBe(false)
				expect(guard(undefined)).toBe(false)
				expect(guard('x')).toBe(false)
				expect(
					guard({
						get ownerDocument() {
							throw new Error('owner')
						},
					}),
				).toBe(false)
				const revoked = Proxy.revocable({}, {})
				revoked.revoke()
				expect(guard(revoked.proxy)).toBe(false)
			}
		} finally {
			frame.remove()
		}
	})
	it('distinguishes sides from aligned placements and unrelated strings', () => {
		expect(isTrustedMarkupFactory({ createPolicy: () => undefined })).toBe(true)
		expect(isTrustedMarkupFactory({ createPolicy: 'veneer' })).toBe(false)
		expect(isTrustedMarkupFactory(undefined)).toBe(false)
		const watcher: unknown = Reflect.construct(Reflect.get(window, 'CloseWatcher'), [])
		expect(isCloseRequestWatcher(watcher)).toBe(true)
		expect(isCloseRequestWatcher(document)).toBe(false)
		for (const guard of [isTrustedMarkupFactory, isCloseRequestWatcher])
			expect(
				guard(
					new Proxy(
						{},
						{
							get() {
								throw new Error('unreadable')
							},
						},
					),
				),
			).toBe(false)
		expect(isPopperSide('auto')).toBe(true)
		expect(isPopperSide('bottom-end')).toBe(false)
		expect(isPopperPlacement('bottom-end')).toBe(true)
		expect(isPopperPlacement('auto-end')).toBe(false)
		expect(isPopperPlacement({})).toBe(false)
	})
	it('accepts a native video and a native cue across realms, and refuses other values', () => {
		const frame = build('iframe')
		document.body.append(frame)
		try {
			const root = requireValue(frame.contentDocument)
			const { VTTCue: ForeignCue } = requireValue(root.defaultView)
			expect(
				[document, root].map((owner) => isHTMLVideoElement(owner.createElement('video'))),
			).toStrictEqual([true, true])
			expect([new VTTCue(0, 1, 'Dock'), new ForeignCue(0, 1, 'Dock')].map(isRealmVTTCue)).toEqual([
				true,
				true,
			])
			const others = [root.createElement('audio'), { videoWidth: 1, text: 'Dock' }, null, 'x']
			expect(others.map(isHTMLVideoElement)).toStrictEqual([false, false, false, false])
			expect(others.map(isRealmVTTCue)).toStrictEqual([false, false, false, false])
		} finally {
			frame.remove()
		}
	})
	it('accepts what opens a small window, by its method, and refuses a value that throws or holds none', () => {
		const { proxy, revoke } = Proxy.revocable({}, {})
		revoke()
		expect(
			[{ requestWindow: Date.now }, proxy, { requestWindow: 1 }, document, null].map(
				isPopoutOpener,
			),
		).toStrictEqual([true, false, false, false, false])
	})
	it('accepts a day that exists as YYYY-MM-DD, and refuses every other form', () => {
		expect(['0000-01-01', '2027-03-31', '2028-02-29', '9999-12-31'].map(isCalendarDay)).toEqual(
			Array.from({ length: 4 }, () => true),
		)
		expect(
			[
				'2027-02-29',
				'2027-02-30',
				'2027-13-01',
				'2027-00-10',
				'2027-3-1',
				'2027-03-01T00:00',
				' 2027-03-01',
				'2027-03',
				'',
				20_270_301,
				new Date(),
				null,
			].filter(isCalendarDay),
		).toStrictEqual([])
	})
	it('admits a plain record as hooks and a function as a handler, and reads no hook', () => {
		const hooks = Object.defineProperty({}, 'change', {
			enumerable: true,
			get: () => {
				throw new Error('read')
			},
		})
		expect([hooks, [], null, isComponentHooks, 'change'].map(isComponentHooks)).toStrictEqual([
			true,
			false,
			false,
			false,
			false,
		])
		expect([isComponentHooks, {}, null, 'change'].map(isComponentHandler)).toStrictEqual([
			true,
			false,
			false,
			false,
		])
	})
	it('reads visibility, disabled states, and anchor tags from real DOM', () => {
		const details = build('details')
		const summary = build('summary', { text: 'Summary' })
		const button = build('button', { text: 'Child' })
		details.append(summary, button)
		document.body.append(details)
		try {
			expect(matchesVisibleElement(summary)).toBe(true)
			expect(matchesVisibleElement(button)).toBe(false)
			details.open = true
			expect(matchesVisibleElement(button)).toBe(true)
			button.style.visibility = 'hidden'
			expect(matchesVisibleElement(button)).toBe(false)
			button.disabled = true
			expect(matchesDisabledElement(button)).toBe(true)
			expect(matchesDisabledElement(summary)).toBe(false)
			summary.setAttribute('disabled', 'false')
			expect(matchesDisabledElement(summary)).toBe(false)
			summary.classList.add('disabled')
			expect(matchesDisabledElement(summary)).toBe(true)
		} finally {
			details.remove()
		}
	})
	it('exports isFormDocument, isFormMessages, isFormRules, and isFormBindingOptions and validates each contract', () => {
		const doc = createForm({ fields: [{ name: 'title', control: 'text' }] })
		const input = build('input')
		const slot = build('div')
		const throwing = Object.defineProperty({}, 'summary', {
			enumerable: true,
			get: () => {
				throw new Error('boom')
			},
		})
		try {
			expect([isFormDocument(doc), isFormDocument({}), isFormDocument(null)]).toStrictEqual([
				true,
				false,
				false,
			])
			expect([
				isFormMessages({ required: 'Enter a value.' }),
				isFormMessages({ required: undefined }),
				isFormMessages({ unknown: 'Bad' }),
				isFormMessages({ required: 1 }),
				isFormMessages(null),
			]).toStrictEqual([true, true, false, false, false])
			expect([
				isFormRules({ title: { required: true } }),
				isFormRules({ title: { unknown: true } }),
				isFormRules({ title: 'bad' }),
				isFormRules(null),
			]).toStrictEqual([true, false, false, false])
			expect([
				isFormBindingOptions({}),
				isFormBindingOptions({
					feedback: new Map([['title', slot]]),
					summary: slot,
					presentations: new Map([[input, slot]]),
					defer: true,
					reveal: () => undefined,
					on: { render: () => undefined, submit: () => undefined },
					error: () => undefined,
				}),
				isFormBindingOptions({ summary: 'bad' }),
				isFormBindingOptions({ feedback: {} }),
				isFormBindingOptions({ feedback: new Map([[1, slot]]) }),
				isFormBindingOptions({ feedback: new Map([['title', 'bad']]) }),
				isFormBindingOptions({ presentations: new Map([[slot, slot]]) }),
				isFormBindingOptions({ defer: 'yes' }),
				isFormBindingOptions({ reveal: 'bad' }),
				isFormBindingOptions({ on: { unknown: () => undefined } }),
				isFormBindingOptions({ on: { submit: 'bad' } }),
				isFormBindingOptions({ error: 'bad' }),
				isFormBindingOptions({ extra: true }),
				isFormBindingOptions(throwing),
				isFormBindingOptions(null),
			]).toStrictEqual([
				true,
				true,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
				false,
			])
		} finally {
			doc.destroy()
		}
	})
})
