import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/utilities/_resize.scss?inline'
import { adoptSheet, readStyle, render } from '@orkestrel/test/browser'
import { CLASS_NAMES } from '@src/core'
import { describe, expect, it } from 'vitest'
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
			['.resize-none', 'none'],
			['.resize-y', 'vertical'],
		].map(([selector, value]) => ({
			selector,
			declarations: [{ property: 'resize', value, important: false }],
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
})
