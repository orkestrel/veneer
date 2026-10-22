import {
	isBrowserButton,
	isBrowserElement,
	isBrowserForm,
	isBrowserInput,
	isBrowserTable,
	isRealmDocument,
	isRealmElement,
	isRealmKeyboardEvent,
	isBrowserRecord,
	isFloatingPlacement,
	isFloatingSide,
	isInputAllowlist,
	isVisible,
	isDisabled,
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
	it('refuses a fabricated Element realm', () => {
		expect(isRealmElement({ ownerDocument: { defaultView: { Element: Object } } })).toBe(false)
	})
	it('refuses a fabricated HTMLElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLElement: Object } } }
		expect(isBrowserElement(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLButtonElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLButtonElement: Object } } }
		expect(isBrowserButton(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLFormElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLFormElement: Object } } }
		expect(isBrowserForm(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLTableElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLTableElement: Object } } }
		expect(isBrowserTable(candidate)).toBe(false)
	})
	it('refuses a fabricated HTMLInputElement realm', () => {
		const candidate = { ownerDocument: { defaultView: { HTMLInputElement: Object } } }
		expect(isBrowserInput(candidate)).toBe(false)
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
				expect(isBrowserElement(html)).toBe(true)
				expect(isBrowserElement(svg)).toBe(false)
				expect(isBrowserElement(math)).toBe(false)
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
				expect(isVisible(candidate)).toBe(expected)
				candidate.style.display = 'none'
				expect(isVisible(candidate)).toBe(false)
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
				expect(isDisabled(candidate)).toBe(oracleHost.classList.contains('show'))
				expect(host.className).toBe(oracleHost.className)
				candidate.removeAttribute('disabled')
				expected.removeAttribute('disabled')
				expect(isDisabled(candidate)).toBe(false)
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
		expect(isBrowserRecord({ keyboard: true })).toBe(true)
		expect(isBrowserRecord(null)).toBe(false)
		expect(isBrowserRecord([])).toBe(false)
		expect(
			isBrowserRecord({
				get keyboard() {
					throw new Error('accessor')
				},
			}),
		).toBe(false)
		expect(
			isBrowserRecord(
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
		expect(isBrowserRecord(revoked.proxy)).toBe(false)
		expect(isBrowserElement(revoked.proxy)).toBe(false)
		expect(isBrowserElement({})).toBe(false)
		expect(isBrowserElement(document.body)).toBe(true)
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
			expect(isBrowserButton(button)).toBe(true)
			expect(isBrowserButton(outside)).toBe(true)
			expect(isRealmDocument(root)).toBe(true)
			expect(isRealmDocument(document)).toBe(true)
			expect(isRealmKeyboardEvent(keydown)).toBe(true)
			expect(isRealmKeyboardEvent(keyup)).toBe(true)
			expect(isRealmKeyboardEvent(new KeyboardEvent('keydown'))).toBe(true)
			expect(isBrowserButton({ tagName: 'BUTTON', ownerDocument: root })).toBe(false)
			expect(isBrowserButton(root.createElement('div'))).toBe(false)
			expect(isBrowserButton(root.createElement('a'))).toBe(false)
			expect(isRealmDocument({ nodeType: 9, defaultView: realm })).toBe(false)
			expect(isRealmDocument(root.body)).toBe(false)
			expect(isRealmDocument(window)).toBe(false)
			expect(isRealmKeyboardEvent({ key: 'Escape', view: realm, target: button })).toBe(false)
			expect(isRealmKeyboardEvent(new realm.MouseEvent('click', { view: realm }))).toBe(false)
			expect(isRealmKeyboardEvent(new realm.Event('keydown'))).toBe(false)
			for (const guard of [isBrowserButton, isRealmDocument, isRealmKeyboardEvent]) {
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
				{ guard: isBrowserForm, tag: 'form', other: 'div' },
				{ guard: isBrowserTable, tag: 'table', other: 'div' },
				{ guard: isBrowserInput, tag: 'input', other: 'textarea' },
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
		expect(isFloatingSide('auto')).toBe(true)
		expect(isFloatingSide('bottom-end')).toBe(false)
		expect(isFloatingPlacement('bottom-end')).toBe(true)
		expect(isFloatingPlacement('auto-end')).toBe(false)
		expect(isFloatingPlacement({})).toBe(false)
		expect(isInputAllowlist({ a: ['href'] })).toBe(true)
		expect(isInputAllowlist({ a: [() => 'href'] })).toBe(false)
		expect(isInputAllowlist({ a: 'href' })).toBe(false)
	})
	it('reads visibility, disabled states, and anchor tags from real DOM', () => {
		const details = build('details')
		const summary = build('summary', { text: 'Summary' })
		const button = build('button', { text: 'Child' })
		details.append(summary, button)
		document.body.append(details)
		try {
			expect(isVisible(summary)).toBe(true)
			expect(isVisible(button)).toBe(false)
			details.open = true
			expect(isVisible(button)).toBe(true)
			button.style.visibility = 'hidden'
			expect(isVisible(button)).toBe(false)
			button.disabled = true
			expect(isDisabled(button)).toBe(true)
			expect(isDisabled(summary)).toBe(false)
			summary.setAttribute('disabled', 'false')
			expect(isDisabled(summary)).toBe(false)
			summary.classList.add('disabled')
			expect(isDisabled(summary)).toBe(true)
		} finally {
			details.remove()
		}
	})
})
