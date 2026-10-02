import { createRecorder, requireValue } from '@orkestrel/test'
import { build, createPointerEvent } from '@orkestrel/test/browser'
import { Backdrop } from '../../../src/browser/Backdrop.js'
import { buildModal, createOracle, recordTranscript } from '../../setupBrowser.js'
import { describe, expect, it } from 'vitest'
import 'bootstrap/dist/css/bootstrap.css'

describe('backdrop', () => {
	it('matches the Bootstrap modal backdrop classes and handles only mousedown while appended', async () => {
		const { markup } = buildModal()
		const oracle = await createOracle({ markup, plugin: 'Modal' })
		const root = build('section')
		document.body.append(root)
		const clicked = createRecorder<readonly [MouseEvent]>()
		const backdrop = new Backdrop({ root, click: clicked.handler })
		try {
			oracle.call(requireValue(oracle.root.querySelector('.modal')), 'show')
			const transcript = await recordTranscript(root, async (checkpoint) => {
				await backdrop.show()
				checkpoint('shown')
			})
			expect(
				transcript[0]?.readings.some(
					(reading) =>
						reading.property === 'class' && reading.value === '["modal-backdrop","show"]',
				),
			).toBe(true)
			const node = requireValue(backdrop.element)
			expect(node.className).toBe(oracle.root.querySelector('.modal-backdrop')?.className)
			node.dispatchEvent(createPointerEvent('click'))
			expect(clicked.count).toBe(0)
			node.dispatchEvent(createPointerEvent('mousedown'))
			expect(clicked.count).toBe(1)
			await backdrop.hide()
			expect(node.isConnected).toBe(false)
			node.dispatchEvent(createPointerEvent('mousedown'))
			expect(clicked.count).toBe(1)
			await backdrop.show()
			node.dispatchEvent(createPointerEvent('mousedown'))
			expect(clicked.count).toBe(2)
		} finally {
			backdrop.destroy()
			root.remove()
			oracle.destroy()
		}
	})
	it('aborts stale hides and removes pending animated work on destroy', async () => {
		const backdrop = new Backdrop({ animation: true })
		try {
			await backdrop.show()
			const hiding = backdrop.hide()
			const showing = backdrop.show()
			await Promise.all([hiding, showing])
			expect(backdrop.element?.isConnected).toBe(true)
			expect(backdrop.element?.classList.contains('show')).toBe(true)
			const pending = backdrop.hide()
			backdrop.destroy()
			await pending
			await backdrop.show()
			expect(backdrop.element?.isConnected).toBe(false)
		} finally {
			backdrop.destroy()
		}
		const absent = new Backdrop({ visible: false })
		try {
			await absent.show()
			expect(absent.element).toBeUndefined()
		} finally {
			absent.destroy()
		}
	})
})
