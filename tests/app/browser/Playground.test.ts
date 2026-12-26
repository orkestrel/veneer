import { requireValue, waitForCondition } from '@orkestrel/test'
import { createBootstrapPlugins, createVeneer, createVeneerCopierPlugin } from '@src/browser'
import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { SECTIONS } from '../../../app/browser/constants.js'
import { createSection } from '../../../app/browser/factories.js'
import { readLabelFindings } from '../../setupBrowser.js'
import { Playground } from '../../../app/browser/Playground.js'

describe('Playground', () => {
	it('shows an edit in the example, starts its components, and returns the authored nodes on Reset', async () => {
		const section = createSection(
			document,
			requireValue(SECTIONS.find(({ id }) => id === 'collapse')),
			new Map(),
		)
		const screen = document.createElement('main')
		screen.append(section)
		document.body.append(screen)
		const plugins = [...createBootstrapPlugins(), createVeneerCopierPlugin()]
		const scope = createVeneer(section, { plugins })
		const playground = new Playground({ plugins })
		try {
			playground.reveal(screen)
			playground.reveal(screen)
			const figure = requireValue(section.querySelector('figure.card'))
			const toggles = figure.querySelectorAll<HTMLElement>('[aria-label="Edit code"]')
			expect(toggles).toHaveLength(1)
			for (const caption of section.querySelectorAll('figcaption'))
				expect(readLabelFindings(caption)).toStrictEqual([])
			const specimen = requireValue(figure.querySelector<HTMLElement>('.card-body'))
			const authored = [...specimen.childNodes]
			await userEvent.click(requireValue(toggles[0]))
			const editor = requireValue(figure.querySelector('textarea'))
			const state = requireValue(figure.querySelector('output[for$="-editor"]'))
			const reset = requireValue(figure.querySelector('[aria-label="Reset"]'))
			expect(editor.value).not.toBe('')
			editor.focus()
			editor.select()
			await userEvent.keyboard('<div>')
			await waitForCondition('the open tag is named', () => state.textContent.startsWith('Line 1'))
			expect([...specimen.childNodes]).toStrictEqual(authored)
			editor.select()
			document.execCommand(
				'insertText',
				false,
				'<div>\n  <button type="button" class="btn btn-body" data-bs-toggle="collapse" data-bs-target="#lane" onclick="location.reload()">Lane</button>\n  <div class="collapse" id="lane">North</div>\n</div>',
			)
			await waitForCondition('the edit shows', () => specimen.querySelector('#lane') !== null)
			const button = requireValue(specimen.querySelector('button'))
			expect(button.hasAttribute('onclick')).toBe(false)
			expect(state.textContent).toBe('Scripts and inline handlers do not run here.')
			await userEvent.click(button)
			await waitForCondition(
				'the edited collapse opens',
				() => specimen.querySelector('#lane.collapse.show') !== null,
			)
			expect(figure.querySelector('pre')?.textContent).toBe(editor.value)
			await userEvent.click(reset)
			expect([...specimen.childNodes]).toStrictEqual(authored)
			expect(figure.querySelector('pre')?.textContent).not.toContain('lane')
		} finally {
			playground.destroy()
			scope.destroy()
			screen.remove()
		}
	})
})
