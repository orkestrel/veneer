import type { FormSubmission } from '@orkestrel/form'
import type { VeneerInterface } from '@src/browser'
import bootstrapSheet from '../../../dist/src/bootstrap/index.css?raw'
import stylesSheet from '../../../dist/src/styles/index.css?raw'
import { createVeneer, createBootstrapPlugins, createVeneerAutocompletePlugin } from '@src/browser'
import { createRecorder, requireValue } from '@orkestrel/test'
import { adoptSheet, clickAccessible, mount } from '@orkestrel/test/browser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { Documents } from '../../../app/browser/Documents.js'
import { FixtureHolder } from '../../setup.js'
import { readTreeLines } from '../../setupBrowser.js'

const documents = new FixtureHolder<Documents>()
const host = new FixtureHolder<HTMLElement>()
const sheet = new FixtureHolder<ReturnType<typeof adoptSheet>>()
const scope = new FixtureHolder<VeneerInterface>()

describe('Documents', () => {
	beforeEach(() => {
		sheet.hold(adoptSheet(bootstrapSheet + stylesSheet))
		const section = mount(document.createElement('section'))
		section.className = 'p-3'
		host.hold(section)
		documents.hold(new Documents(section))
		scope.hold(
			createVeneer(section, {
				plugins: [...createBootstrapPlugins(), createVeneerAutocompletePlugin()],
			}),
		)
	})

	afterEach(() => {
		documents.value?.destroy()
		scope.value?.destroy()
		host.value?.remove()
		sheet.value?.release()
		documents.clear()
		host.clear()
		sheet.clear()
		scope.clear()
	})

	it('lists the documents as one labelled group of buttons that press, and not as a navigation landmark', async () => {
		expect(readTreeLines(requireValue(host.value))).toContain('group "Documents"')
		expect(readTreeLines(requireValue(host.value))).toContain(
			'button "release-notes.txt" [pressed=true]',
		)
		expect(readTreeLines(requireValue(host.value))).toContain(
			'button "accessibility-checklist.txt" [pressed=false]',
		)
		expect(
			readTreeLines(requireValue(host.value)).filter((line) => line.startsWith('navigation')),
		).toStrictEqual([])
		expect(
			requireValue(host.value).querySelectorAll('[data-documents-list] [aria-current]'),
		).toHaveLength(0)
		await clickAccessible('button', 'accessibility-checklist.txt')
		expect(readTreeLines(requireValue(host.value))).toContain(
			'button "release-notes.txt" [pressed=false]',
		)
		expect(readTreeLines(requireValue(host.value))).toContain(
			'button "accessibility-checklist.txt" [pressed=true]',
		)
		// Control: the reading names a navigation landmark when one is planted.
		const planted = document.createElement('nav')
		planted.setAttribute('aria-label', 'Planted')
		requireValue(host.value).append(planted)
		try {
			expect(readTreeLines(requireValue(host.value))).toContain('navigation "Planted"')
		} finally {
			planted.remove()
		}
	})

	it('acknowledges exact receipts repeatedly and discards to the accepted baseline, including empty text', async () => {
		const composition = requireValue(documents.value)
		const form = requireValue(composition.document)
		const receipts = createRecorder<readonly [FormSubmission]>()
		form.emitter.on('prepare', receipts.handler)
		const editor = page.getByRole('textbox', { name: 'Document text', exact: true })
		await editor.fill('First accepted text')
		await clickAccessible('button', 'Save')
		expect(receipts.count).toBe(1)
		expect(receipts.calls[0]?.[0].values.text).toBe('First accepted text')
		expect(composition.workspace?.read('release-notes.txt')).toBe('First accepted text')
		expect(form.baseline.text).toBe('First accepted text')
		expect(form.dirty).toBe(false)
		expect(form.pending).toBeUndefined()
		await editor.fill('Second accepted text')
		await clickAccessible('button', 'Save')
		await editor.fill('Unacknowledged text')
		await clickAccessible('button', 'Discard')
		await clickAccessible('button', 'Confirm discard')
		expect(form.values.text).toBe('Second accepted text')
		expect(form.baseline.text).toBe('Second accepted text')
		expect(form.dirty).toBe(false)
		await editor.fill('')
		await clickAccessible('button', 'Save')
		expect(composition.workspace?.read('release-notes.txt')).toBe('')
		expect(form.dirty).toBe(false)
		await editor.fill('Temporary')
		await clickAccessible('button', 'Discard')
		await clickAccessible('button', 'Confirm discard')
		expect(editor.element()).toHaveProperty('value', '')
		expect(form.dirty).toBe(false)
		expect(form.status).toBe('editing')
	})
})
