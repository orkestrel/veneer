import bootstrap from '../../../../dist/src/bootstrap/index.css?raw'
import styles from '../../../../dist/src/styles/index.css?raw'
import partial from '../../../../src/styles/composables/_clear.scss?inline'
import { createTeardown, requireValue } from '@orkestrel/test'
import { adoptSheet, readStyle, render, waitForFrame } from '@orkestrel/test/browser'
import { afterEach, describe, expect, it } from 'vitest'
import { readAtPlacement, readPlacement } from '../../../setupStyles.js'

const teardown = createTeardown()

describe('clear composables', () => {
	afterEach(() => teardown.destroy())

	it('writes the clear composable partial in one composables block, beside a planted bootstrap control', () => {
		const control = partial.replace('@layer composables', '@layer bootstrap')
		expect(control).not.toBe(partial)
		const readings = [partial, control].map((text) => {
			const adopted = adoptSheet(text)
			try {
				return {
					blocks: readAtPlacement(adopted.sheet),
					layers: [...new Set(readPlacement(adopted.sheet).map(({ layer }) => layer))],
				}
			} finally {
				adopted.release()
			}
		})
		expect(readings).toEqual([
			{
				blocks: [{ keyword: '@layer', name: 'composables', layer: undefined }],
				layers: ['composables'],
			},
			{
				blocks: [{ keyword: '@layer', name: 'bootstrap', layer: undefined }],
				layers: ['bootstrap'],
			},
		])
	})

	it('hides a close clear button while its sibling field shows a placeholder, keeps its box, shows it once the field has text, and leaves text clear buttons and buttons outside the field visible', () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			[
				'<div class="form-control tags flex-nowrap" data-case="text"><input id="clear-text" type="text" class="tags-input" placeholder="Search routes"><button type="button" class="btn-close" command="--clear" commandfor="clear-text" aria-label="Clear routes"></button></div>',
				'<div class="form-control tags flex-nowrap" data-case="search"><input id="clear-search" type="search" class="tags-input" placeholder="Filter ports"><button type="button" class="btn-close" command="--clear" commandfor="clear-search" aria-label="Clear ports"></button></div>',
				'<div class="form-control tags flex-nowrap" data-case="no-placeholder"><input id="clear-plain" type="text" class="tags-input"><button type="button" class="btn-close" command="--clear" commandfor="clear-plain" aria-label="Clear plain"></button></div>',
				'<div class="form-control tags flex-nowrap" data-case="empty-placeholder"><input id="clear-empty" type="text" class="tags-input" placeholder=""><button type="button" class="btn-close" command="--clear" commandfor="clear-empty" aria-label="Clear empty"></button></div>',
				'<div class="form-control tags flex-nowrap" data-case="disabled"><input id="clear-disabled" type="text" class="tags-input" placeholder="Locked" disabled><button type="button" class="btn-close" command="--clear" commandfor="clear-disabled" aria-label="Clear locked"></button></div>',
				'<div class="form-control tags flex-nowrap" data-case="readonly"><input id="clear-readonly" type="text" class="tags-input" placeholder="Fixed" readonly><button type="button" class="btn-close" command="--clear" commandfor="clear-readonly" aria-label="Clear fixed"></button></div>',
				'<div class="input-group" data-case="word"><input id="clear-word" type="search" class="form-control" placeholder="Type a port"><button type="button" class="btn btn-body" command="--clear" commandfor="clear-word" aria-label="Clear port">Clear</button></div>',
				'<div class="d-flex gap-2" data-case="outside"><div><input id="clear-outside" type="text" class="form-control" placeholder="Port"></div><button type="button" class="btn-close" command="--clear" commandfor="clear-outside" aria-label="Clear outside"></button></div>',
			].join(''),
		)
		teardown.add(() => fixture.remove())
		for (const name of ['text', 'search', 'empty-placeholder', 'disabled', 'readonly']) {
			const group = requireValue(fixture.querySelector(`[data-case="${name}"]`))
			const input = requireValue(group.querySelector<HTMLInputElement>('input'))
			const button = requireValue(group.querySelector<HTMLButtonElement>('button'))
			const restInput = input.getBoundingClientRect()
			const restButton = button.getBoundingClientRect()
			expect(readStyle(button, 'visibility'), `${name} empty`).toBe('hidden')
			expect(button.checkVisibility({ visibilityProperty: true }), `${name} hidden`).toBe(false)
			expect(restButton.width, `${name} box`).toBeGreaterThan(0)
			for (const value of ['Gdańsk', ' ']) {
				input.value = value
				expect(readStyle(button, 'visibility'), `${name} ${JSON.stringify(value)}`).toBe('visible')
				expect(button.checkVisibility({ visibilityProperty: true })).toBe(true)
				expect(input.getBoundingClientRect().width, `${name} input width`).toBe(restInput.width)
				expect(button.getBoundingClientRect().left, `${name} button left`).toBe(restButton.left)
			}
			input.value = ''
			expect(readStyle(button, 'visibility'), `${name} cleared`).toBe('hidden')
		}
		for (const name of ['no-placeholder', 'word', 'outside']) {
			const button = requireValue(
				fixture.querySelector<HTMLButtonElement>(`[data-case="${name}"] button`),
			)
			expect(readStyle(button, 'visibility'), `${name} stays visible`).toBe('visible')
			expect(button.checkVisibility({ visibilityProperty: true })).toBe(true)
		}
		// Control: dropping the close-button class requirement hides the text Clear button too.
		const unguarded = styles.replace(
			/\[class~=["']?btn-close["']?\]\[command=["']?--clear["']?\]/u,
			'[command="--clear"]',
		)
		expect(unguarded).not.toBe(styles)
		const planted = adoptSheet(unguarded)
		teardown.add(() => planted.release())
		const word = requireValue(fixture.querySelector<HTMLButtonElement>('[data-case="word"] button'))
		expect(readStyle(word, 'visibility')).toBe('hidden')
	})

	it('records where focus stands when another route empties a field while its close clear button holds focus', async () => {
		for (const text of [bootstrap, styles]) {
			const adopted = adoptSheet(text)
			teardown.add(() => adopted.release())
		}
		const fixture = render(
			'<div class="form-control tags flex-nowrap"><input id="clear-focus" type="text" class="tags-input" placeholder="Search routes" value="Gdańsk"><button type="button" class="btn-close" command="--clear" commandfor="clear-focus" aria-label="Clear routes"></button></div>',
		)
		teardown.add(() => fixture.remove())
		const input = requireValue(fixture.querySelector<HTMLInputElement>('input'))
		const button = requireValue(fixture.querySelector<HTMLButtonElement>('button'))
		button.focus()
		expect(readStyle(button, 'visibility')).toBe('visible')
		expect(document.activeElement).toBe(button)
		input.value = ''
		await waitForFrame()
		await waitForFrame()
		expect(readStyle(button, 'visibility')).toBe('hidden')
		expect(document.activeElement).toBe(document.body)
		expect(button.matches(':focus')).toBe(false)
	})
})
