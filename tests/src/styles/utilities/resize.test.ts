import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_resize.scss?inline'
import { requireValue } from '@orkestrel/test'
import {
	adoptSheet,
	paintImage,
	readStyle,
	releasePointer,
	render,
	waitForAnimations,
} from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { flattenRules, readAtPlacement, readPlacement } from '../../../setupStyles.js'

describe('resize utilities', () => {
	it('writes the resize utility partial in one utilities block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer utilities', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
					declarations: flattenRules(adopted.sheet).map(({ selector, declarations }) => ({
						selector,
						declarations,
					})),
				}
			} finally {
				adopted.release()
			}
		})
		const declarations = [
			['.resize-none', 'resize', 'none'],
			['.resize-y', 'resize', 'vertical'],
			['.field-sizing-content', 'field-sizing', 'content'],
			['.appearance-textfield', 'appearance', 'textfield'],
			['.appearance-textfield::-webkit-inner-spin-button', 'appearance', 'none'],
		].map(([selector, property, value]) => ({
			selector,
			declarations: [{ property, value, important: false }],
		}))
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'utilities', layer: undefined }],
				layers: ['utilities'],
				declarations,
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
				declarations,
			},
		])
	})

	it("takes a textarea's resize handle away with resize-none and gives a block its vertical handle with resize-y, where Reboot alone leaves the textarea vertical and the block fixed", () => {
		expect(CLASS_NAMES.veneer.utilities.resize).toEqual({ none: 'resize-none', y: 'resize-y' })
		const markup =
			'<textarea aria-label="Note" data-resize="textarea"></textarea>' +
			'<textarea aria-label="Fixed" class="resize-none" data-resize="textarea resize-none"></textarea>' +
			'<textarea aria-label="Tall" class="resize-y" data-resize="textarea resize-y"></textarea>' +
			'<div class="overflow-auto" data-resize="div"></div>' +
			'<div class="overflow-auto resize-y" data-resize="div resize-y"></div>' +
			'<div class="overflow-auto resize-none" data-resize="div resize-none"></div>'
		const readings = [[bootstrap], [bootstrap, styles]].map((texts) => {
			const sheets = texts.map((text) => adoptSheet(text))
			const fixture = render(markup)
			try {
				return Array.from(fixture.querySelectorAll('[data-resize]'), (element) => [
					element.getAttribute('data-resize'),
					readStyle(element, 'resize'),
				])
			} finally {
				fixture.remove()
				for (const adopted of sheets) adopted.release()
			}
		})
		// The control: Bootstrap alone leaves the textarea vertical and the block unresizable, whatever
		// the class.
		expect(readings[0]).toEqual([
			['textarea', 'vertical'],
			['textarea resize-none', 'vertical'],
			['textarea resize-y', 'vertical'],
			['div', 'none'],
			['div resize-y', 'none'],
			['div resize-none', 'none'],
		])
		expect(readings[1]).toEqual([
			['textarea', 'vertical'],
			['textarea resize-none', 'none'],
			['textarea resize-y', 'vertical'],
			['div', 'none'],
			['div resize-y', 'vertical'],
			['div resize-none', 'none'],
		])
	})

	it('grows a text area with its text from two lines to a cap of six and then scrolls it with field-sizing-content, where a text area without the class keeps the height of its rows', () => {
		expect(CLASS_NAMES.veneer.utilities.field.sizing).toEqual({ content: 'field-sizing-content' })
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		const field = 'd-block w-100 p-0 border-0'
		// A fixed line height keeps every reading a whole multiple of it.
		const fixture = render(
			`<div style="inline-size: 300px; line-height: 24px">${[
				`${field} min-lh-2 max-lh-6 field-sizing-content`,
				`${field} min-lh-2 max-lh-6`,
				`${field} min-h-0 max-lh-6 field-sizing-content`,
				'form-control max-lh-6 field-sizing-content',
			]
				.map((name) => `<textarea aria-label="Note" rows="2" class="${name}"></textarea>`)
				.join('')}</div>`,
		)
		try {
			const areas = Array.from(fixture.querySelectorAll('textarea'))
			// A form-control sets its own line height and adds its padding and border to its text.
			const control = areas.at(-1)
			if (control === undefined) throw new Error('The fixture holds no form-control text area')
			control.style.lineHeight = '24px'
			const chrome = control.offsetHeight - 24
			expect(chrome).toBeGreaterThan(0)
			const readings = [0, 6, 12].map((count) =>
				areas.map((area) => {
					area.value = Array.from({ length: count }, (_, index) => `Line ${index + 1}`).join('\n')
					return [area.getBoundingClientRect().height, area.scrollHeight > area.clientHeight]
				}),
			)
			expect(readings.map((row) => row[0])).toEqual([
				[48, false],
				[144, false],
				[144, true],
			])
			// The control: without the class, the field keeps its two rows and scrolls from the third line.
			expect(readings.map((row) => row[1])).toEqual([
				[48, false],
				[48, true],
				[48, true],
			])
			// The class sets the `rows` attribute aside, so an empty field with no reservation holds one line.
			expect(readings.map((row) => row[2]?.[0])).toEqual([24, 144, 144])
			// The cap counts the padding and the border of a form-control, so its sixth line scrolls.
			expect(readings.map((row) => row[3])).toEqual([
				[24 + chrome, false],
				[144, true],
				[144, true],
			])
		} finally {
			fixture.remove()
			for (const adopted of sheets) adopted.release()
		}
	})

	it('paints no arrow in the pressed field and takes no step from a press where one stands with appearance-textfield, where a number field without the class paints and steps', async () => {
		expect(CLASS_NAMES.veneer.utilities.appearance).toEqual({ textfield: 'appearance-textfield' })
		const sheets = [bootstrap, styles].map((text) => adoptSheet(text))
		const fixture = render(
			'<input type="number" class="form-control" value="12" aria-label="Stock">' +
				'<input type="number" class="form-control appearance-textfield" value="12" aria-label="Stepped">' +
				'<input type="text" class="form-control" value="12" aria-label="Words">',
		)
		try {
			const readings = []
			for (const field of fixture.querySelectorAll('input')) {
				const box = field.getBoundingClientRect()
				await page.elementLocator(field).click()
				await waitForAnimations(field)
				const shot = requireValue(
					await paintImage(await page.screenshot({ element: field, save: false })),
				)
				// The arrows stand 21 px from the end of the field, inside a strip that holds no border.
				const { width, height } = shot.canvas
				const strip = shot.getImageData(
					Math.round(width * (1 - 32 / box.width)),
					Math.round(height * 0.2),
					Math.round((width * 22) / box.width),
					Math.round(height * 0.6),
				)
				const inks = new Set(new Uint32Array(strip.data.buffer))
				await page
					.elementLocator(field)
					.click({ position: { x: box.width - 21, y: box.height * 0.35 } })
				readings.push([field.ariaLabel, inks.size > 1, field.value])
			}
			expect(readings).toEqual([
				['Stock', true, '13'],
				['Stepped', false, '12'],
				['Words', false, '12'],
			])
		} finally {
			await releasePointer()
			fixture.remove()
			for (const adopted of sheets) adopted.release()
		}
	})
})
