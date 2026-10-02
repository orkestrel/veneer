import { build } from '@orkestrel/test/browser'
import { createRecorder, waitForCondition } from '@orkestrel/test'
import { createEngine, createModal, createOffcanvas } from '@src/browser'
import { describe, expect, it } from 'vitest'

describe('engine boot factory', () => {
	it.each(['modal', 'offcanvas'] as const)(
		'owns the %s lifetime, merges typed leaves, and binds cancellable hooks',
		async (plugin) => {
			const element = build('div', {
				classes: plugin === 'modal' ? 'modal' : 'offcanvas offcanvas-start',
				attributes: { tabindex: '-1', 'data-bs-backdrop': 'true', 'data-bs-keyboard': 'false' },
			})
			element.innerHTML =
				plugin === 'modal'
					? '<div class="modal-dialog"><div class="modal-content"></div></div>'
					: ''
			const opener = build('button', { text: 'Open' })
			document.body.append(opener, element)
			const engine = createEngine(document)
			const factory = plugin === 'modal' ? createModal : createOffcanvas
			const open = createRecorder<readonly [Event]>()
			let veto = true
			const component = factory(element, {
				dismiss: { backdrop: false, escape: true },
				on: {
					show: (event) => {
						expect(event.relatedTarget).toBe(opener)
						expect(event.detail.related).toBe(opener)
					},
					open: open.handler,
					hide: (event) => {
						if (veto) event.preventDefault()
					},
				},
			})
			try {
				expect(factory(element)).toBe(component)
				expect(component.element).toBe(element)
				component.show(opener)
				component.show(opener)
				await waitForCondition('overlay shown', () => component.phase === 'shown')
				expect(component.visible).toBe(true)
				expect(open.count).toBe(1)
				expect(document.querySelector(`.${plugin}-backdrop`)).toBeNull()
				component.hide()
				expect(component.phase).toBe('shown')
				veto = false
				component.toggle()
				await waitForCondition('overlay hidden', () => component.phase === 'hidden')
				expect(component.visible).toBe(false)
				engine.destroy()
				expect(component.destroyed).toBe(false)
				component.destroy()
				expect(component.destroyed).toBe(true)
				component.show(opener)
				expect(open.count).toBe(1)
			} finally {
				component.destroy()
				engine.destroy()
				element.remove()
				opener.remove()
				document.body.classList.remove('modal-open')
			}
		},
	)

	it('returns one scope per root and replaces a destroyed scope', () => {
		const root = build('section')
		const first = createEngine(root)
		const outside = createEngine(build('section'))
		try {
			expect(createEngine(root)).toBe(first)
			expect(outside).not.toBe(first)
			expect(first.root).toBe(root)
		} finally {
			first.destroy()
			outside.destroy()
		}
		expect(first.destroyed).toBe(true)
		const second = createEngine(root)
		try {
			expect(second).not.toBe(first)
		} finally {
			second.destroy()
		}
	})
})
