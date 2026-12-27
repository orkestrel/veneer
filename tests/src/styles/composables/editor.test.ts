import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import partial from '../../../../src/styles/composables/_editor.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()
describe('editor composables', () => {
	afterEach(() => teardown.destroy())

	it('places only the parts of an editor region in composables', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		const rules = readPlacement(adopted.sheet)
		expect(rules.length).toBeGreaterThan(0)
		expect(
			rules.every(
				({ layer, selector }) =>
					layer === 'composables' && selector.startsWith('[data-vn-editor-region]'),
			),
		).toBe(true)
	})

	it('paints the text that an address takes in the colors of a selection, in an editor region alone', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		const fixture = render('<p data-vn-editor-region><b>Load</b></p><p><b>Load</b></p>')
		teardown.add(() => fixture.remove())
		const [held, plain] = Array.from(fixture.querySelectorAll('b'), (word) =>
			getComputedStyle(word, '::highlight(vn-selection)'),
		)
		const probe = render('<i style="color: HighlightText; background-color: Highlight">Load</i>')
		teardown.add(() => probe.remove())
		const system = getComputedStyle(requireValue(probe.querySelector('i')))
		expect([held?.color, held?.backgroundColor]).toStrictEqual([
			system.color,
			system.backgroundColor,
		])
		expect(plain?.backgroundColor).toBe('rgba(0, 0, 0, 0)')
	})

	it('keeps the glyph of a refused region at its first line, as Bootstrap keeps the one of a textarea', () => {
		for (const text of [bootstrap, partial]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="form-control is-invalid" data-vn-editor-region>Load</div><textarea class="form-control is-invalid" aria-label="Note"></textarea><div class="form-control is-invalid">Load</div>',
		)
		teardown.add(() => fixture.remove())
		const [region, field, plain] = Array.from(fixture.children, (part) =>
			readStyle(part, 'background-position'),
		)
		expect(region).toBe(field)
		expect(plain).not.toBe(field)
	})

	it('lets a press through the box of a task to its item in an editor region, and in no other list', () => {
		const adopted = adoptSheet(partial)
		teardown.add(() => adopted.release())
		const task =
			'<ul><li><input type="checkbox" disabled aria-label="Load the crates"> Load the crates</li></ul>'
		const fixture = render(
			`<div class="prose" data-vn-editor-region>${task}</div><div class="prose">${task}</div>`,
		)
		teardown.add(() => fixture.remove())
		const [held, plain] = Array.from(fixture.querySelectorAll('input'))
		expect(readStyle(requireValue(held), 'pointer-events')).toBe('none')
		expect(readStyle(requireValue(plain), 'pointer-events')).toBe('auto')
		const box = requireValue(held).getBoundingClientRect()
		const pressed = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
		expect(pressed?.closest('[data-vn-editor-region]')).not.toBeNull()
		expect(pressed?.localName).not.toBe('input')
	})
})
