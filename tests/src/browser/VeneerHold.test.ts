import { VeneerHold } from '@src/browser'
import { build } from '@orkestrel/test/browser'
import { describe, expect, it } from 'vitest'

describe('counted DOM holds', () => {
	it.each(['ROLE', 'role'])('coalesces HTML attribute aliases: %s', (name) => {
		const element = build('div')
		element.setAttribute('role', 'region')
		const first = new VeneerHold()
		const second = new VeneerHold()
		try {
			first.attributes.acquire(element, name)
			element.setAttribute('role', 'dialog')
			second.attributes.acquire(element, 'role')
			element.setAttribute('role', 'tab')
			first.release()
			expect(element.getAttribute('role')).toBe('tab')
			second.release()
			expect(element.getAttribute('role')).toBe('region')
		} finally {
			first.release()
			second.release()
		}
	})
	it('keeps XHTML attribute names case sensitive', () => {
		const root = document.implementation.createDocument('http://www.w3.org/1999/xhtml', 'html')
		const element = root.createElementNS('http://www.w3.org/1999/xhtml', 'div')
		element.setAttribute('ROLE', 'upper')
		element.setAttribute('role', 'lower')
		const first = new VeneerHold()
		const second = new VeneerHold()
		try {
			first.attributes.acquire(element, 'ROLE')
			element.setAttribute('ROLE', 'dialog')
			second.attributes.acquire(element, 'role')
			element.setAttribute('role', 'tab')
			first.release()
			expect(element.getAttribute('ROLE')).toBe('upper')
			expect(element.getAttribute('role')).toBe('tab')
			second.release()
			expect(element.getAttribute('role')).toBe('lower')
		} finally {
			first.release()
			second.release()
		}
	})
	it('records the first value for every shape and writes only on the last release', () => {
		const element = build('div')
		element.setAttribute('role', 'region')
		element.classList.add('show')
		element.style.setProperty('height', '12px', 'important')
		const first = new VeneerHold()
		const second = new VeneerHold()
		const observer = new MutationObserver(() => undefined)
		observer.observe(element, { attributes: true })
		try {
			first.attributes.acquire(element, 'role')
			first.classes.acquire(element, 'show')
			first.styles.acquire(element, 'height')
			element.setAttribute('role', 'tabpanel')
			element.classList.remove('show')
			element.style.height = '24px'
			second.attributes.acquire(element, 'role')
			second.classes.acquire(element, 'show')
			second.styles.acquire(element, 'height')
			first.attributes.acquire(element, 'role')
			first.classes.acquire(element, 'show')
			first.styles.acquire(element, 'height')
			element.setAttribute('role', 'dialog')
			element.classList.add('author')
			element.style.width = '31px'
			observer.takeRecords()
			first.release()
			expect(observer.takeRecords()).toEqual([])
			expect(element.getAttribute('role')).toBe('dialog')
			expect(element.classList.contains('show')).toBe(false)
			expect(element.style.height).toBe('24px')
			second.release()
			expect(element.getAttribute('role')).toBe('region')
			expect(element.classList.contains('show')).toBe(true)
			expect(element.classList.contains('author')).toBe(true)
			expect(element.style.height).toBe('12px')
			expect(element.style.getPropertyPriority('height')).toBe('important')
			expect(element.style.width).toBe('31px')
		} finally {
			observer.disconnect()
			first.release()
			second.release()
		}
	})
	it('keeps empty attributes and removes absent attributes, absent classes, and empty styles', () => {
		const element = build('div')
		element.setAttribute('aria-label', '')
		const hold = new VeneerHold()
		hold.attributes.acquire(element, 'aria-label')
		hold.attributes.acquire(element, 'role')
		hold.classes.acquire(element, 'active')
		hold.styles.acquire(element, 'height')
		element.setAttribute('aria-label', 'Changed')
		element.setAttribute('role', 'dialog')
		element.classList.add('active', 'author')
		element.style.height = '20px'
		hold.release()
		expect(element.getAttribute('aria-label')).toBe('')
		expect(element.hasAttribute('role')).toBe(false)
		expect(element.className).toBe('author')
		expect(element.style.height).toBe('')
	})
	it('removes the class attribute with the last held token of an element that had no class', () => {
		for (const held of [true, false]) {
			const element = build('div')
			const hold = new VeneerHold()
			hold.classes.acquire(element, 'active')
			element.classList.add('active')
			element.classList.toggle('active', held)
			expect(element.hasAttribute('class')).toBe(true)
			hold.release()
			expect(element.hasAttribute('class')).toBe(false)
		}
	})
	it('restores in acquisition order across shapes and reacquires after an idempotent release', () => {
		const element = build('div')
		const hold = new VeneerHold()
		const observer = new MutationObserver(() => undefined)
		observer.observe(element, { attributes: true })
		try {
			hold.styles.acquire(element, 'height')
			hold.attributes.acquire(element, 'role')
			hold.classes.acquire(element, 'active')
			hold.attributes.acquire(element, 'aria-label')
			element.style.height = '20px'
			element.setAttribute('role', 'tab')
			element.classList.add('active')
			element.setAttribute('aria-label', 'Tab')
			observer.takeRecords()
			hold.release()
			expect(observer.takeRecords().map((record) => record.attributeName)).toEqual([
				'style',
				'role',
				'class',
				'aria-label',
			])
			hold.release()
			expect(observer.takeRecords()).toEqual([])
			element.setAttribute('role', 'region')
			element.classList.add('active')
			element.style.height = '35px'
			hold.attributes.acquire(element, 'role')
			hold.classes.acquire(element, 'active')
			hold.styles.acquire(element, 'height')
			element.setAttribute('role', 'dialog')
			element.classList.remove('active')
			element.style.height = '40px'
			hold.release()
			expect(element.getAttribute('role')).toBe('region')
			expect(element.classList.contains('active')).toBe(true)
			expect(element.style.height).toBe('35px')
		} finally {
			observer.disconnect()
			hold.release()
		}
	})
	it('keeps elements independent and follows a held element adopted into another document', () => {
		const first = build('div')
		const second = build('div')
		const hold = new VeneerHold()
		const joining = new VeneerHold()
		hold.attributes.acquire(first, 'role')
		first.setAttribute('role', 'tab')
		const other = document.implementation.createHTMLDocument()
		other.adoptNode(first)
		joining.attributes.acquire(first, 'role')
		joining.attributes.acquire(second, 'role')
		second.setAttribute('role', 'dialog')
		hold.release()
		expect(first.getAttribute('role')).toBe('tab')
		expect(second.getAttribute('role')).toBe('dialog')
		joining.release()
		expect(first.hasAttribute('role')).toBe(false)
		expect(second.hasAttribute('role')).toBe(false)
	})
})
